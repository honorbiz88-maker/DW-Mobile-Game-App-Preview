// Identity lifecycle coordinator. Authentication and career resolution are injected.
export function createIdentityManager({auth, checkpoint, resolveCareer, activate, deactivate}) {
  let generation=0, active=null, ready=false, operation=null, tail=Promise.resolve();
  function serialize(fn) {
    const result=tail.then(fn);
    tail=result.catch(()=>{});
    return result;
  }
  function observe(user) {
    const uid=user?.uid ?? null;
    const ticket=++generation;
    ready=false;
    return serialize(async()=>{
      if(ticket!==generation) return false;
      await deactivate();
      if(ticket!==generation) return false;
      const intent=operation?.uid===uid ? operation.kind : "resume";
      const career=await resolveCareer(uid,intent);
      if(ticket!==generation) return false;
      await activate(uid,career);
      if(ticket!==generation) { await deactivate(); return false; }
      active=uid; ready=true;
      return true;
    });
  }
  async function transition(kind, credentials) {
    if(operation) throw new Error("Account operation already in progress");
    if(!ready) throw new Error("Career identity is not ready");
    if(kind==="register" && active!==null) throw new Error("Registration requires a guest session");
    const op={kind,uid:undefined};
    operation=op;
    ready=false;
    ++generation;
    try {
      await serialize(async()=>{await checkpoint(active);await deactivate();});
      // Adapter returns the authenticated identity. Observer notifications during
      // this operation are deferred by the adapter until the operation settles.
      const user=await auth[kind](credentials);
      op.uid=user?.uid ?? null;
      return await observe(user);
    } catch(error) {
      // Never resume the old identity by assumption after an auth failure.
      // Caller must resolve the actual Firebase identity again.
      ready=false;
      throw error;
    } finally { if(operation===op) operation=null; }
  }
  return Object.freeze({observe,register:c=>transition("register",c),
    signIn:c=>transition("signIn",c),signOut:()=>transition("signOut"),
    status:()=>({active,ready,busy:!!operation})});
}
