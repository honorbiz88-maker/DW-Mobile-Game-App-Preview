import test from 'node:test';
import assert from 'node:assert/strict';
import {createRevisionTransport,classifyCareer} from '../revision-transport.mjs';
function fixture(){
 const docs=new Map();
 const transact=async(uid,decide)=>{const d=decide(docs.get(uid));if(d.write)docs.set(uid,d.write);return d.result;};
 const make=sessionId=>createRevisionTransport({transact,sessionId,deviceId:sessionId,serverTimestamp:()=>123});
 return {docs,a:make('A'),b:make('B')};
}
const sent={baseRevision:1,checkpointId:'job1',payload:{cash:150}};
test('revision advances once even after lost acknowledgement',async()=>{
 const {a,docs}=fixture();await a.create('u',{cash:0},'initial');const first=await a.upload('u',sent);assert.deepEqual(await a.upload('u',sent),first);assert.equal(docs.get('u').revision,2);
});
test('stale revision cannot overwrite confirmed career',async()=>{
 const {a,docs}=fixture();await a.create('u',{cash:0},'initial');await a.upload('u',sent);await assert.rejects(a.upload('u',{...sent,checkpointId:'other'}),/revision-conflict/);assert.equal(docs.get('u').payload.cash,150);
});
test('session takeover preserves career and fences previous session',async()=>{
 const {a,b,docs}=fixture();await a.create('u',{cash:0},'initial');await a.upload('u',sent);await b.claim('u','A');await assert.rejects(a.upload('u',{...sent,baseRevision:2,checkpointId:'job2'}),/session-lost/);assert.equal(docs.get('u').revision,2);assert.equal(docs.get('u').payload.cash,150);await assert.rejects(a.claim('u','A'),/session-changed/);
});
test('existing account cannot be recreated',async()=>{const {a,b}=fixture();await a.create('u',{},'initial');await assert.rejects(b.create('u',{},'other'),/already-exists/);});
test('career classification protects divergence and migration',()=>{
 const local={baseRevision:2,dirty:true};assert.equal(classifyCareer(local,{revision:3}),'diverged');assert.equal(classifyCareer({...local,dirty:false},{revision:3}),'restore');assert.equal(classifyCareer(local,{revision:2}),'upload');assert.equal(classifyCareer(local,{revision:1}),'remote-stale');assert.equal(classifyCareer({...local,migrationNeedsReview:true},{revision:2}),'migration-review');assert.equal(classifyCareer({...local,pendingUpload:{baseRevision:2,checkpointId:'x'}},{revision:3,checkpointId:'x'}),'acknowledge-pending');
});
