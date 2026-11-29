import {createCareerStore} from "./career-store.mjs";
import {createFirestoreAdapter} from "./firestore-adapter.mjs";
import {createRevisionTransport} from "./revision-transport.mjs";
import {createCareerResolver} from "./career-resolver.mjs";
import {createGameplaySync} from "./gameplay-sync.mjs";
import {createAuthBridge} from "./auth-bridge.mjs";

// Composition root. No side effects until explicitly constructed and started.
export function createManagedRuntime({auth,db,sdk,storage,game,events,view,newId,deviceId,isWriter,validPayload,equalPayload,onStatus=()=>{}}){
 const store=createCareerStore(storage);
 const adapter=createFirestoreAdapter({auth,db,doc:sdk.doc,getDocFromServer:sdk.getDocFromServer,runTransaction:sdk.runTransaction});
 const transport=createRevisionTransport({transact:adapter.transact,sessionId:newId(),deviceId,serverTimestamp:sdk.serverTimestamp});
 let bridge,recovering=false,recoveryBusy=false;
 async function recoveryAction(action){if(recoveryBusy)return false;recoveryBusy=true;try{return await action();}catch(error){fail(error);return false;}finally{recoveryBusy=false;}}
 async function safeExit(){return recoveryAction(async()=>{sync.deactivate();await sdk.signOut(auth);return bridge.retry();});}
 const fail=error=>{if(["save/session-lost","save/revision-conflict","save/diverged","save/session-changed"].includes(error?.code))recovering=true;view.error(recovering?"Account session changed. Your saved progress is protected. Continue with the latest backed-up career or sign out.":"Unable to prepare your career. Your saved progress is protected.",recovering?()=>recoveryAction(retry):()=>retry(),{label:recovering?"CONTINUE ON THIS DEVICE":"RETRY",exit:auth.currentUser?safeExit:undefined});onStatus("error",error);};
 const sync=createGameplaySync({store,transport,newId,game,events,isWriter,onStatus,onConflict:fail});
 const resolver=createCareerResolver({store,readRemote:adapter.read,transport,newId,starter:()=>game.starter(),validPayload,equalPayload});
 async function resolveCareer(uid,intent){
   view.show("Preparing your career…");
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
           await transport.claim(uid,remote.sessionId??null);
           const confirmed=await adapter.read(uid);
           if(!confirmed || confirmed.revision!==remote.revision || confirmed.checkpointId!==remote.checkpointId || !equalPayload(confirmed.payload,remote.payload))throw Object.assign(Error("save/session-changed"),{code:"save/session-changed"});
           return store.write(uid,{version:2,uid,payload:confirmed.payload,baseRevision:confirmed.revision,checkpointId:confirmed.checkpointId,dirty:false});
         }
         // Resolve compatibility before attempting a session claim.
         await resolver.resolve(uid,intent);
       }
       await transport.claim(uid,remote.sessionId??null);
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
   activate:(uid,career)=>{sync.activate(uid,career);recovering=false;view.hide();},
   onError:fail});
 async function retry(){view.show("Preparing your career…");try{return await bridge.retry();}catch(error){fail(error);return false;}}
 async function start(){view.show("Identifying player…");game.stop();try{return await bridge.start();}catch(error){fail(error);return false;}}
 return Object.freeze({start,retry,register:bridge.register,signIn:bridge.signIn,signOut:bridge.signOut,reset:bridge.reset,status:bridge.status,close:async()=>{sync.close();await bridge.close();}});
}
