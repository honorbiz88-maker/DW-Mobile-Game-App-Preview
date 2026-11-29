// Transaction policy. Adapter must execute read/decision/write atomically on server.
// Session claims never change career revision or payload.
export function createRevisionTransport({transact,sessionId,deviceId,serverTimestamp}) {
 if(typeof sessionId!=="string" || !sessionId || sessionId.length>128)throw Error("Invalid session");
 const conflict=code=>Object.assign(Error(code),{code});
 function claim(uid,expectedSession,expectedCareer){
   return transact(uid,current=>{
     if(!current)throw conflict("save/missing");
     if((current.sessionId??null)!==expectedSession)throw conflict("save/session-changed");
     if(expectedCareer && (current.revision!==expectedCareer.revision || current.checkpointId!==expectedCareer.checkpointId || !expectedCareer.equalPayload(current.payload,expectedCareer.payload)))throw conflict("save/session-changed");
     return {write:{...current,sessionId,deviceId,updatedAt:serverTimestamp()},result:{revision:current.revision,sessionId}};
   });
 }
 function upload(uid,sent){
   return transact(uid,current=>{
     if(!current || current.sessionId!==sessionId)throw conflict("save/session-lost");
     if(current.checkpointId===sent.checkpointId && current.revision===sent.baseRevision+1)
       return {result:{checkpointId:sent.checkpointId,revision:current.revision}};
     if(current.revision!==sent.baseRevision)throw conflict("save/revision-conflict");
     if(!Number.isSafeInteger(sent.baseRevision)||sent.baseRevision<1||sent.baseRevision>=Number.MAX_SAFE_INTEGER||typeof sent.checkpointId!=="string"||!sent.checkpointId||sent.checkpointId.length>128||!sent.payload||typeof sent.payload!=="object"||Array.isArray(sent.payload))throw conflict("save/invalid-checkpoint");
     const revision=sent.baseRevision+1;
     return {write:{...current,payload:sent.payload,revision,checkpointId:sent.checkpointId,updatedAt:serverTimestamp(),deviceId},result:{checkpointId:sent.checkpointId,revision}};
   });
 }
 function create(uid,payload,checkpointId){
   return transact(uid,current=>{
     if(current)throw conflict("save/already-exists");
     return {write:{schemaVersion:1,payload,revision:1,checkpointId,sessionId,deviceId,updatedAt:serverTimestamp()},result:{revision:1,checkpointId}};
   });
 }
 return Object.freeze({claim,upload,create});
}
// No timestamp-based guessing or field merging. Pending upload is recognized only
// when the server confirms the exact checkpoint and expected revision.
export function classifyCareer(local,remote){
 if(!remote)return local?"remote-missing":"new";
 if(!local)return "restore";
 if(local.migrationNeedsReview)return "migration-review";
 const pending=local.pendingUpload;
 if(pending && remote.checkpointId===pending.checkpointId && remote.revision===pending.baseRevision+1)return "acknowledge-pending";
 if(remote.revision<local.baseRevision)return "remote-stale";
 if(remote.revision===local.baseRevision)return local.dirty?"upload":"unchanged";
 return local.dirty?"diverged":"restore";
}
