// Firestore adapter for the replacement transport. SDK functions injected for tests.
// Do not use cached reads to authorize a new writer or resolve a career.
export function createFirestoreAdapter({auth,db,doc,getDocFromServer,runTransaction}) {
 function ref(uid){
   if(typeof uid!=="string" || !uid || auth.currentUser?.uid!==uid)throw Error("save/identity-changed");
   return doc(db,"users",uid,"saves","current");
 }
 async function read(uid){
   const target=ref(uid);
   const snapshot=await getDocFromServer(target);
   ref(uid);
   if(snapshot.metadata?.fromCache || snapshot.metadata?.hasPendingWrites)throw Error("save/unconfirmed");
   return snapshot.exists()?snapshot.data():null;
 }
 async function transact(uid,decide){
   const target=ref(uid);
   return runTransaction(db,async tx=>{
     ref(uid);
     const snapshot=await tx.get(target);
     ref(uid);
     const decision=decide(snapshot.exists()?snapshot.data():null);
     if(decision.write)tx.set(target,decision.write);
     return decision.result;
   });
 }
 return Object.freeze({read,transact});
}
