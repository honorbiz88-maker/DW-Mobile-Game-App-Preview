// Local-first synchronization. Transport must implement idempotent revision CAS.
// One manager per active writer; session fencing is supplied by the transport.
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value && typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
  return value;
}
function equalPayload(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));}
export function createSyncManager({store,upload,newId,delay=250,schedule=setTimeout,cancel=clearTimeout,onStatus=()=>{}}) {
  let uid, generation=0, timer=null, flight=null, enabled=false;
  function report(status,error){try{onStatus(status,error);}catch{}}
  function clear(){if(timer!==null){cancel(timer);timer=null;}}
  function arm(ms){clear();timer=schedule(()=>{timer=null;void flush();},ms);}
  function activate(identity){clear();generation++;uid=identity;enabled=true;}
  function deactivate(){clear();generation++;enabled=false;uid=undefined;}
  function checkpoint(payload,{critical=false}={}){
    if(!enabled) throw Error("No active career");
    const old=store.read(uid);
    if(!old) throw Error("Career not initialized");
    // Unchanged snapshots must not manufacture unsynced progress. Existing dirty
    // records still follow the normal retry path, preserving pending uploads.
    const record=equalPayload(old.payload,payload)?old:store.write(uid,{...old,payload,checkpointId:newId(),dirty:uid!==null});
    if(uid!==null && record.dirty && !record.migrationNeedsReview){report("pending");if(critical){clear();void flush();}else arm(delay);}
    return record;
  }
  function flush(){
    if(flight) return flight;
    if(!enabled || uid===null) return Promise.resolve(false);
    clear();
    const owner=uid,ticket=generation;
    flight=Promise.resolve().then(async()=>{
      if(!enabled || generation!==ticket) return false;
      const record=store.read(owner);
      if(!record || !record.dirty || record.migrationNeedsReview) return false;
      // Persist the exact in-flight snapshot before networking, including across reloads.
      const sent=record.pendingUpload || {checkpointId:record.checkpointId,baseRevision:record.baseRevision,payload:record.payload};
      if(!record.pendingUpload) store.write(owner,{...record,pendingUpload:sent});
      report("syncing");
      const ack=await upload(owner,sent);
      if(!ack || ack.checkpointId!==sent.checkpointId || ack.revision!==sent.baseRevision+1) throw Error("Invalid cloud acknowledgement");
      if(!enabled || generation!==ticket) return false;
      const latest=store.read(owner);
      if(!latest || latest.pendingUpload?.checkpointId!==sent.checkpointId) throw Error("Pending checkpoint changed");
      const dirty=latest.checkpointId!==sent.checkpointId;
      store.write(owner,{...latest,baseRevision:ack.revision,dirty,pendingUpload:null});
      report(dirty?"pending":"synced");
      if(dirty) arm(0);
      return true;
    }).catch(error=>{if(enabled && generation===ticket)report("pending",error);return false;}).finally(()=>{
      flight=null;
      if(enabled && generation!==ticket && uid!==null)arm(0);
    });
    return flight;
  }
  return Object.freeze({activate,deactivate,checkpoint,flush,reconnect:flush});
}
