import {createSyncManager} from "./sync-manager.mjs";
const criticalTypes=new Set(["purchase","job-complete","upgrade","milestone","account-switch","account-link","session-end","session-background","app-background","page-hide","career-initialized"]);
// Lifecycle bridge; only the replacement entry point may activate it.
export function createGameplaySync({store,transport,newId,game,events,onStatus=()=>{},onConflict=()=>{},isWriter=()=>true}){
 let active=false,owner=null,blocked=false,closed=false;
 const manager=createSyncManager({store,newId,upload:async(uid,sent)=>{
   if(!active||blocked||!isWriter()||uid!==owner)throw Error("save/writer-unavailable");
   return transport.upload(uid,sent);
 },onStatus:(status,error)=>{
   if(error && ["save/session-lost","save/revision-conflict"].includes(error.code)){
     blocked=true;manager.deactivate();game.stop();onConflict(error);
   }
   onStatus(status,error);
 }});
 function checkpoint(payload,type){
   if(!active||blocked||!isWriter())throw Error("save/writer-unavailable");
   return manager.checkpoint(payload,{critical:criticalTypes.has(type)});
 }
 function deactivate(){active=false;manager.deactivate();game.stop();owner=null;}
 function activate(uid,career){
   if(closed||!isWriter()||career.uid!==uid)throw Error("save/writer-unavailable");
   deactivate();owner=uid;blocked=false;active=true;manager.activate(uid);
   try{game.initialize(career.payload,checkpoint);}
   catch(error){deactivate();throw error;}
 }
 function reconnect(){if(active&&!blocked&&isWriter())return manager.reconnect();return Promise.resolve(false);}
 events.addEventListener("online",reconnect);
 return Object.freeze({activate,deactivate,checkpoint,flush:reconnect,close(){closed=true;deactivate();events.removeEventListener("online",reconnect);}});
}
