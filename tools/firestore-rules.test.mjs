import {before,after,beforeEach,test} from 'node:test';
import assert from "node:assert/strict";
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,serverTimestamp,Timestamp} from 'firebase/firestore';
let env;
const path='users/A/saves/current';
const ref=(uid)=>doc(uid===null?env.unauthenticatedContext().firestore():env.authenticatedContext(uid).firestore(),path);
const save=()=>({schemaVersion:1,payload:{cash:100},revision:1,checkpointId:'first',sessionId:'s1',deviceId:'d1',updatedAt:serverTimestamp()});
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-delwin-rules',firestore:{rules:readFileSync('firestore.rules','utf8')}});});
after(async()=>{await env?.cleanup();});
beforeEach(async()=>{await env.clearFirestore();});
test('owner can create and read; other users and guests cannot read or write',async()=>{
 await assertSucceeds(setDoc(ref('A'),save()));
 await assertSucceeds(getDoc(ref('A')));
 for(const uid of ['B',null]){await assertFails(getDoc(ref(uid)));await assertFails(setDoc(ref(uid),save()));}
 await assertFails(deleteDoc(ref('A')));
});
test('create requires first revision, checkpoint, session and server timestamp',async()=>{
 for(const patch of [{revision:2},{checkpointId:''},{sessionId:''},{updatedAt:Timestamp.fromMillis(1)}])await assertFails(setDoc(ref('A'),{...save(),...patch}));
 await assertSucceeds(setDoc(ref('A'),save()));
});
test('career updates require next revision and a new checkpoint',async()=>{
 const r=ref('A');await assertSucceeds(setDoc(r,save()));
 for(const patch of [{revision:0},{revision:1},{revision:3},{checkpointId:'first'},{checkpointId:''},{sessionId:'s2'}]){
 await assertFails(updateDoc(r,{payload:{cash:200},revision:2,checkpointId:'second',updatedAt:serverTimestamp(),...patch}));}
 await assertSucceeds(updateDoc(r,{payload:{cash:200},revision:2,checkpointId:'second',updatedAt:serverTimestamp()}));
});
test('session claim cannot modify career and previous session write is rejected',async()=>{
 const r=ref('A');await assertSucceeds(setDoc(r,save()));
 await assertFails(updateDoc(r,{sessionId:'s2',payload:{cash:900},updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(r,{sessionId:'s2',deviceId:'d2',updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(r,{sessionId:'s1',revision:2,checkpointId:'second',payload:{cash:200},updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(r,{sessionId:'s2',revision:2,checkpointId:'second',payload:{cash:200},updatedAt:serverTimestamp()}));
});
test('legacy career without checkpoint or session can be claimed and advanced',async()=>{
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),{schemaVersion:1,payload:{cash:500},revision:8,deviceId:'old',updatedAt:Timestamp.fromMillis(1)});});
 const r=ref('A');await assertSucceeds(getDoc(r));
 await assertSucceeds(updateDoc(r,{sessionId:'s2',deviceId:'d2',updatedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(r,{revision:9,checkpointId:'migrated',payload:{cash:510},updatedAt:serverTimestamp()}));
});

test('rollback drill restores legacy writes and retains managed-only progress for recovery', async()=>{
 const {execFileSync}=await import('node:child_process');
 const {createCareerStore}=await import('../career-store.mjs');
 const {createCareerResolver}=await import('../career-resolver.mjs');
 const {initializeApp,deleteApp}=await import('firebase/app');
 const {getAuth,connectAuthEmulator,createUserWithEmailAndPassword}=await import('firebase/auth');
 const {getFirestore,connectFirestoreEmulator}=await import('firebase/firestore');
 const rules=execFileSync('git',['show','738f1aadf886ac156d4af4cd88488215afa78e7f:firestore.rules'],{encoding:'utf8'});
 const app=initializeApp({apiKey:'demo-delwin',projectId:'demo-delwin-rules'},'rollback-drill');
 const auth=getAuth(app);
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 const db=getFirestore(app);
 connectFirestoreEmulator(db,'127.0.0.1',8080);
 let legacy;
 try{
   const {user}=await createUserWithEmailAndPassword(auth,`rollback-${Date.now()}@example.invalid`,'test-password');
   const account=doc(db,'users',user.uid,'saves','current');
   const managed=save();
   await assertSucceeds(setDoc(account,managed));
   const {checkpointId,...legacyFields}=managed;
   const legacyWrite={...legacyFields,revision:2,payload:{cash:110},updatedAt:serverTimestamp()};
   await assertFails(setDoc(account,legacyWrite));

   const data=new Map([['delwin_v4_save','{"cash":100}'],['delwin_cloud_owner_uid',user.uid]]);
   const store=createCareerStore({getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)});
   const pending={version:2,uid:user.uid,baseRevision:1,checkpointId:'offline',dirty:true,payload:{cash:125},pendingUpload:{baseRevision:1,checkpointId:'queued',payload:{cash:120}}};
   store.write(user.uid,pending);

   legacy=await initializeTestEnvironment({projectId:'demo-delwin-rules',firestore:{rules}});
   await assertSucceeds(setDoc(account,legacyWrite));
   assert.equal((await getDoc(account)).data().payload.cash,110);
   assert.equal(data.get('delwin_v4_save'),'{"cash":100}');
   assert.deepEqual(store.read(user.uid),pending);
   const backup=JSON.parse(store.exportRecovery(user.uid));
   assert.deepEqual(backup,{format:'delwin-career-recovery',version:1,career:pending});
   assert.equal(store.exportRecovery('another-account'),null);
   const resolver=createCareerResolver({store,readRemote:async()=> (await getDoc(account)).data(),
     validPayload:p=>Number.isFinite(p.cash),equalPayload:(a,b)=>JSON.stringify(a)===JSON.stringify(b)});
   await assert.rejects(resolver.resolve(user.uid),{code:'save/diverged'});
   assert.deepEqual(store.read(user.uid),pending);
 }finally{
   await legacy?.cleanup();
   await deleteApp(app);
 }
});
