import {createCareerStore} from "./career-store.mjs?v=preview-cutover-1";
import {createFirestoreAdapter} from "./firestore-adapter.mjs";
import {createRevisionTransport} from "./revision-transport.mjs";
import {createCareerResolver} from "./career-resolver.mjs?v=preview-cutover-1";
import {createGameplaySync} from "./gameplay-sync.mjs?v=preview-cutover-1";
import {createAuthBridge} from "./auth-bridge.mjs";

// Composition root. No side effects until explicitly constructed and started.
export function createManagedRuntime({auth,db,sdk,storage,game,events,view,newId,deviceId,isWriter,validPayload,equalPayload,onStatus=()=>{},onRecoveryExport}){
 const store=createCareerStore(storage);
 const adapter=createFirestoreAdapter({auth,db,doc:sdk.doc,getDocFromServer:sdk.getDocFromServer,runTransaction:sdk.runTransaction});
 const transport=createRevisionTransport({transact:adapter.transact,sessionId:newId(),deviceId,serverTimestamp:sdk.serverTimestamp});
 let bridge,recovering=false,recoveryBusy=false,diagnosticEpoch=0;
 function describeFieldDifferences(left,right,knownFields){
   if(!left||!right)return "unavailable";
   const fields=[...new Set([...Object.keys(left),...Object.keys(right)])].sort();
   const changed=fields.filter(field=>!equalPayload(left[field],right[field]));
   const names=changed.filter(field=>knownFields.has(field));
   const otherCount=changed.length-names.length;
   if(otherCount)names.push(`${otherCount} unlisted`);
   return names.join(", ")||"none";
 }
 // Test-only diagnostics: read metadata without claiming or writing a career.
 async function diagnostic(error,epoch){
   const uid=auth.currentUser?.uid;
   if(!uid)return;
   let local,remote;
   try{local=store.read(uid);}catch{}
   try{remote=await adapter.read(uid);}catch{}
   if(epoch!==diagnosticEpoch||auth.currentUser?.uid!==uid)return;
   const rev=v=>Number.isSafeInteger(v)?String(v):"unknown";
   const same=local&&remote?equalPayload(local.payload,remote.payload):null;
   const knownFields=new Set(Object.keys(game.starter()));
   const localDifferences=describeFieldDifferences(local?.payload,remote?.payload,knownFields);
   const pendingDifferences=describeFieldDifferences(local?.pendingUpload?.payload,remote?.payload,knownFields);
   const changesAfterQueue=describeFieldDifferences(local?.payload,local?.pendingUpload?.payload,knownFields);
   return `Code: ${error?.code||"unknown"} | Local revision: ${rev(local?.baseRevision)} | Cloud revision: ${rev(remote?.revision)} | Dirty: ${local?String(local.dirty):"unknown"} | Pending upload: ${local?String(!!local.pendingUpload):"unknown"} | Payload match: ${same===null?"unknown":String(same)} | Local vs cloud fields: ${localDifferences} | Pending vs cloud fields: ${pendingDifferences} | Local vs pending fields: ${changesAfterQueue}`;
 }
 async function recoveryAction(action){if(recoveryBusy)return false;recoveryBusy=true;try{return await action();}catch(error){fail(error);return false;}finally{recoveryBusy=false;}}
 async function safeExit(){return recoveryAction(async()=>{sync.deactivate();await sdk.signOut(auth);return bridge.retry();});}
 function exportRecovery(){
   const uid=auth.currentUser?.uid;
   if(!uid)return false;
   const backup=store.exportRecovery(uid);
   if(!backup)return false;
   onRecoveryExport(backup);
   return true;
 }
 const fail=error=>{const epoch=++diagnosticEpoch;if(["save/session-lost","save/revision-conflict","save/diverged","save/session-changed"].includes(error?.code))recovering=true;view.error(recovering?"Account session changed. Your saved progress is protected. Continue with the latest backed-up career or sign out.":"Unable to prepare your career. Your saved progress is protected.",recovering?()=>recoveryAction(retry):()=>retry(),{label:recovering?"CONTINUE ON THIS DEVICE":"RETRY",exit:auth.currentUser?safeExit:undefined,exportRecovery:auth.currentUser&&onRecoveryExport?exportRecovery:undefined});view.diagnostic?.("Code: "+(error?.code||"unknown")+" | Metadata loading…");onStatus("error",error);void diagnostic(error,epoch).then(message=>{if(message&&epoch===diagnosticEpoch)view.diagnostic?.(message);}).catch(()=>{});};
 const sync=createGameplaySync({store,transport,newId,game,events,isWriter,onStatus,onConflict:fail});
 const resolver=createCareerResolver({store,readRemote:adapter.read,transport,newId,starter:()=>game.starter(),validPayload,equalPayload});
 async function resolveCareer(uid,intent){
   ++diagnosticEpoch;view.show("Preparing your career…");
   if(!isWriter())throw Error("save/writer-unavailable");
   if(uid!==null){
     const remote=await adapter.read(uid);
     if(remote){
       if(recovering){
         const local=store.read(uid);
         if(local?.dirty && remote.revision>local.baseRevision && !(local.pendingUpload?.checkpointId===remote.checkpointId && local.pendingUpload?.baseRevision+1===remote.revision)){
           if(!validPayload(remote.payload))throw Error("save/invalid-career");
           const backupKey="delwin_career_v2:account:"+encodeURIComponent(uid)+":recovery:"+newId();
           const raw=JSON.stringify(local);
           storage.setItem(backupKey,raw);
           if(storage.getItem(backupKey)!==raw)throw Error("Recovery backup verification failed");
           // Keep the active record untouched until the claim succeeds.
           await transport.claim(uid,remote.sessionId??null,{revision:remote.revision,checkpointId:remote.checkpointId,payload:remote.payload,equalPayload});
           const confirmed=remote;
           return store.write(uid,{version:2,uid,payload:confirmed.payload,baseRevision:confirmed.revision,checkpointId:confirmed.checkpointId,dirty:false});
         }
       }
       return resolver.resolve(uid,intent,{remote,beforeInstall:()=>transport.claim(uid,remote.sessionId??null,{revision:remote.revision,checkpointId:remote.checkpointId,payload:remote.payload,equalPayload})});
     }
   }
   return resolver.resolve(uid,intent);
 }
 bridge=createAuthBridge({auth,sdk,resolveCareer,
   checkpoint:async()=>{
     const record=sync.checkpoint(game.snapshot(),"account-switch");
     if(record.uid!==null){
       let timer,expired=false;
       try{
         const drain=async()=>{
           while(store.read(record.uid)?.dirty){
             const acknowledged=await sync.flush();
             if(!acknowledged)return false;
             if(expired)return false;
           }
           return true;
         };
         await Promise.race([drain(),new Promise(resolve=>{timer=setTimeout(()=>{expired=true;resolve(false);},3500);})]);
       }finally{expired=true;clearTimeout(timer);}
       if(store.read(record.uid)?.dirty)throw Error("save/account-switch-pending");
     }
   },
   deactivate:()=>{view.show("Preparing your career…");sync.deactivate();},
   activate:(uid,career)=>{++diagnosticEpoch;sync.activate(uid,career);recovering=false;view.hide();},
   onError:fail});
 async function retry(){view.show("Preparing your career…");try{return await bridge.retry();}catch(error){fail(error);return false;}}
 async function start(){view.show("Identifying player…");game.stop();try{return await bridge.start();}catch(error){fail(error);return false;}}
 return Object.freeze({start,retry,register:bridge.register,signIn:bridge.signIn,signOut:bridge.signOut,reset:bridge.reset,status:bridge.status,close:async()=>{sync.close();await bridge.close();}});
}
