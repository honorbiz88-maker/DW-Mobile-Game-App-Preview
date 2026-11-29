import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirestoreAdapter} from '../firestore-adapter.mjs';
import {createRevisionTransport} from '../revision-transport.mjs';
function fixture(){
 const auth={currentUser:{uid:'A'}},docs=new Map();
 const snapshot=key=>({exists:()=>docs.has(key),data:()=>docs.get(key),metadata:{fromCache:false,hasPendingWrites:false}});
 const sdk={auth,db:{},doc:(_,...parts)=>parts.join('/'),getDocFromServer:async key=>snapshot(key),runTransaction:async(_,fn)=>fn({get:async key=>snapshot(key),set:(key,value)=>docs.set(key,value)})};
 return {auth,sdk,docs,adapter:createFirestoreAdapter(sdk)};
}
test('adapter connects revision transport to account document',async()=>{
 const {adapter,docs}=fixture();const transport=createRevisionTransport({transact:adapter.transact,sessionId:'s',deviceId:'d',serverTimestamp:()=>123});
 await transport.create('A',{cash:100},'first');
 await transport.upload('A',{baseRevision:1,checkpointId:'second',payload:{cash:250}});
 assert.equal((await adapter.read('A')).payload.cash,250);assert.equal(docs.size,1);
 await assert.rejects(adapter.read('B'),/identity-changed/);
});
test('cached or pending snapshots cannot authorize career selection',async()=>{
 const {sdk}=fixture();sdk.getDocFromServer=async()=>({metadata:{fromCache:true},exists:()=>true,data:()=>({})});
 await assert.rejects(createFirestoreAdapter(sdk).read('A'),/unconfirmed/);
});
test('identity changes during server read reject stale result',async()=>{
 const {sdk,auth}=fixture();sdk.getDocFromServer=async()=>{auth.currentUser={uid:'B'};return {exists:()=>false};};
 await assert.rejects(createFirestoreAdapter(sdk).read('A'),/identity-changed/);
});
