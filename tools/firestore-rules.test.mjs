import {before,after,beforeEach,test} from 'node:test';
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
