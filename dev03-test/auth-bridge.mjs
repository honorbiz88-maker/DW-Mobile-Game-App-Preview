// Firebase Auth lifecycle bridge. SDK injected; no automatic subscriptions on import.
import {createIdentityManager} from "./identity-manager.mjs";
export function createAuthBridge({auth,sdk,checkpoint,resolveCareer,activate,deactivate,onError=()=>{}}){
 let unsubscribe=null,closed=false,transitioning=false,started=false;
 const uid=user=>user?.uid??null;
 const manager=createIdentityManager({
   auth:{
     register:async({email,password})=>(await sdk.createUserWithEmailAndPassword(auth,email,password)).user,
     signIn:async({email,password})=>(await sdk.signInWithEmailAndPassword(auth,email,password)).user,
     signOut:async()=>{await sdk.signOut(auth);return null;}
   },checkpoint,resolveCareer,
   activate:async(identity,career)=>{
     if(closed || uid(auth.currentUser)!==identity)throw Error("Authentication changed before activation");
     await activate(identity,career);
     if(closed || uid(auth.currentUser)!==identity){await deactivate();throw Error("Authentication changed during activation");}
   },deactivate
 });
 function observeActual(){
   if(closed)return Promise.resolve(false);
   return manager.observe(auth.currentUser);
 }
 function start(){
   if(started)throw Error("Authentication bridge already started");
   started=true;
   return new Promise((resolve,reject)=>{
     let initial=true;
     unsubscribe=sdk.onAuthStateChanged(auth,()=>{
       if(closed || transitioning)return;
       if(manager.status().ready && manager.status().active===uid(auth.currentUser))return;
       observeActual().then(result=>{if(initial){initial=false;resolve(result);}}).catch(error=>{onError(error);if(initial){initial=false;reject(error);}});
     },error=>{onError(error);if(initial){initial=false;reject(error);}});
   });
 }
 async function run(kind,credentials){
   if(closed || transitioning || !started)throw Error("Authentication transition unavailable");
   transitioning=true;
   try {
     const result=await manager[kind](credentials);
     if(!result || manager.status().active!==uid(auth.currentUser))return await observeActual();
     return result;
   } catch(error){
     // A failed registration may still have created an account. Do not
     // retry as ordinary sign-in and accidentally discard registration intent.
     onError(error);
     throw error;
   } finally {transitioning=false;}
 }
 return Object.freeze({start,register:c=>run("register",c),signIn:c=>run("signIn",c),signOut:()=>run("signOut"),reset:email=>sdk.sendPasswordResetEmail(auth,email),status:manager.status,
   retry:()=>{if(transitioning)throw Error("Authentication transition in progress");return observeActual();},
   close:async()=>{closed=true;unsubscribe?.();await deactivate();}
 });
}
