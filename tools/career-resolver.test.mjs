import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareerResolver} from '../career-resolver.mjs';
function fixture(){
 const records=new Map(),cloud=new Map();let id=0;
 const store={read:u=>records.get(u),migrate:()=>null,write:(u,r)=>{records.set(u,structuredClone(r));return records.get(u);}};
 const transport={create:async(u,payload,checkpointId)=>{if(cloud.has(u))throw Error('exists');cloud.set(u,{payload,checkpointId,revision:1});return {checkpointId,revision:1};}};
 const resolver=createCareerResolver({store,transport,readRemote:async u=>cloud.get(u),newId:()=>String(++id),starter:()=>({cash:140}),validPayload:p=>Number.isFinite(p?.cash),equalPayload:(a,b)=>JSON.stringify(a)===JSON.stringify(b)});
 return {store,cloud,transport,resolver};
}
test('registration copies guest career without deleting guest backup',async()=>{
 const {store,resolver}=fixture();await resolver.resolve(null);store.write(null,{...store.read(null),payload:{cash:900}});assert.equal((await resolver.resolve('A','register')).payload.cash,900);assert.equal(store.read(null).payload.cash,900);
});
test('existing sign in restores own cloud and leaves guest intact',async()=>{
 const {store,cloud,resolver}=fixture();await resolver.resolve(null);cloud.set('B',{payload:{cash:700},revision:4});assert.equal((await resolver.resolve('B','signIn')).payload.cash,700);assert.equal(store.read(null).payload.cash,140);
 await assert.rejects(resolver.resolve('C','signIn'),/remote-missing/);
});
test('registration recovers after lost creation acknowledgement',async()=>{
 const {transport,resolver}=fixture();const create=transport.create;transport.create=async(...args)=>{await create(...args);throw Error('offline');};
 await assert.rejects(resolver.resolve('A','register'),/offline/);assert.equal((await resolver.resolve('A')).baseRevision,1);
});
test('migration accepts only matching or one-sided baseline changes',async()=>{
 const {store,cloud,resolver}=fixture();cloud.set('A',{payload:{cash:500},revision:4});store.write('A',{payload:{cash:600},migrationNeedsReview:true,legacyBaseline:{cash:500}});
 assert.equal((await resolver.resolve('A')).dirty,true);
 store.write('A',{payload:{cash:600},migrationNeedsReview:true,legacyBaseline:{cash:400}});await assert.rejects(resolver.resolve('A'),/migration-review/);assert.equal(store.read('A').payload.cash,600);
});
test('dirty divergent career is not overwritten',async()=>{
 const {store,cloud,resolver}=fixture();store.write('A',{payload:{cash:900},baseRevision:2,dirty:true});cloud.set('A',{payload:{cash:700},revision:3});await assert.rejects(resolver.resolve('A'),/diverged/);assert.equal(store.read('A').payload.cash,900);
});
