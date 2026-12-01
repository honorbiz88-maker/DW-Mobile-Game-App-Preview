// Career selection policy. Server reads must be confirmed, never cached.
import {classifyCareer} from "./revision-transport.mjs";
export function createCareerResolver({store,readRemote,transport,newId,starter,validPayload,equalPayload}){
 const fail=code=>{throw Object.assign(Error(code),{code});};
 function checked(payload){if(!validPayload(payload))fail("save/invalid-career");return payload;}
 function install(uid,remote){
   return store.write(uid,{version:2,uid,payload:checked(remote.payload),baseRevision:remote.revision,checkpointId:remote.checkpointId||newId(),dirty:false});
 }
 function matchesExceptIdleSurgeTimer(payload,confirmed){
   if(!payload||payload.surgeCharges!==3||confirmed.surgeCharges!==3)return false;
   const {lastSurgeRechargeAt:localTime,...localCareer}=payload;
   const {lastSurgeRechargeAt:cloudTime,...cloudCareer}=confirmed;
   return Number.isFinite(localTime)&&Number.isFinite(cloudTime)&&equalPayload(localCareer,cloudCareer);
 }
 async function resolve(uid,intent="resume",options={}){
   let local=store.read(uid)||store.migrate(uid);
   if(local)checked(local.payload);
   if(uid===null)return local||store.write(null,{version:2,uid:null,payload:checked(starter()),baseRevision:0,checkpointId:newId(),dirty:false});
   const remote=options.remote??await readRemote(uid);
   const accept=async action=>{if(options.beforeInstall)await options.beforeInstall();return action();};
   if(remote){checked(remote.payload);if(!Number.isSafeInteger(remote.revision)||remote.revision<1)fail("save/invalid-revision");}
   if(!remote){
     // Persist registration snapshot under the new UID before attempting creation.
     // Ordinary sign-in must not adopt the guest or recreate a missing cloud save.
     if(!local && intent==="register"){
       const guest=store.read(null)||store.migrate(null);
       local=store.write(uid,{version:2,uid,payload:checked(guest?.payload??starter()),baseRevision:0,checkpointId:newId(),dirty:true,registrationPending:true});
     }
     if(!local?.registrationPending)fail("save/remote-missing");
     const ack=await transport.create(uid,local.payload,local.checkpointId);
     if(ack.revision!==1||ack.checkpointId!==local.checkpointId)fail("save/invalid-ack");
     return install(uid,{...local,revision:1});
   }
   if(local?.registrationPending){
     if(remote.checkpointId!==local.checkpointId||!equalPayload(remote.payload,local.payload))fail("save/registration-diverged");
     return accept(()=>install(uid,remote));
   }
   if(local?.migrationNeedsReview){
     const snapshots=[local.payload];
     if(local.legacyPendingPayload)snapshots.push(checked(local.legacyPendingPayload));
     const candidates=snapshots.filter(payload=>!equalPayload(payload,remote.payload)
       && (!local.legacyBaseline||!equalPayload(payload,local.legacyBaseline)));
     if(candidates.length===0)return accept(()=>install(uid,remote));
     if(local.legacyBaseline && equalPayload(remote.payload,local.legacyBaseline)
        && candidates.every(payload=>equalPayload(payload,candidates[0]))){
       const {legacyPendingPayload,legacyBaseline,...record}=local;
       return accept(()=>store.write(uid,{...record,payload:candidates[0],baseRevision:remote.revision,checkpointId:newId(),migrationNeedsReview:false,dirty:true}));
     }
     fail("save/migration-review");
   }
   switch(classifyCareer(local,remote)){
     case "restore":return accept(()=>install(uid,remote));
     case "unchanged":
       if(!equalPayload(local.payload,remote.payload))fail("save/diverged");
       return accept(()=>local);
     case "upload":return accept(()=>local);
     case "acknowledge-pending":{
       if(!equalPayload(local.pendingUpload.payload,remote.payload))fail("save/diverged");
       return accept(()=>store.write(uid,{...local,baseRevision:remote.revision,pendingUpload:null,dirty:local.checkpointId!==remote.checkpointId}));
     }
     case "diverged":
       // At full capacity the next charge use starts a fresh timer.
       // Verify both local snapshots before letting the cloud supersede either.
       if(local.pendingUpload?.baseRevision===local.baseRevision
          && matchesExceptIdleSurgeTimer(local.payload,remote.payload)
          && matchesExceptIdleSurgeTimer(local.pendingUpload.payload,remote.payload)){
         return accept(()=>install(uid,remote));
       }
       return fail("save/diverged");
     default:fail("save/diverged");
   }
 }
 return Object.freeze({resolve});
}
