import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameplaySync} from '../gameplay-sync.mjs';
function fixture(){
 const records=new Map([['A',{uid:'A',payload:{cash:100},baseRevision:1,checkpointId:'initial',dirty:false}]]);
 const store={read:u=>records.get(u),write:(u,r)=>{records.set(u,structuredClone(r));return records.get(u);}};
 let id=0,stops=0,checkpoint,uploads=0,conflicts=0;
 const transport={upload:async(uid,sent)=>{uploads++;return {checkpointId:sent.checkpointId,revision:sent.baseRevision+1};}};
 const events=new EventTarget();
 const bridge=createGameplaySync({store,transport,newId:()=>String(++id),events,game:{stop(){stops++;},initialize(p,save){checkpoint=save;}},onConflict:()=>conflicts++});
 return {bridge,store,transport,events,save:(...args)=>checkpoint(...args),stats:()=>({stops,uploads,conflicts})};
}
test('gameplay checkpoint persists locally before upload and acknowledges revision',async()=>{
 const f=fixture();f.bridge.activate('A',f.store.read('A'));f.save({cash:250},'purchase');assert.equal(f.store.read('A').payload.cash,250);assert.equal(f.stats().uploads,0);await f.bridge.flush();assert.equal(f.store.read('A').baseRevision,2);assert.equal(f.store.read('A').dirty,false);f.bridge.close();
});
test('session loss stops gameplay and preserves pending checkpoint',async()=>{
 const f=fixture();f.transport.upload=async()=>{throw Object.assign(Error('lost'),{code:'save/session-lost'});};f.bridge.activate('A',f.store.read('A'));f.save({cash:300},'job-complete');await f.bridge.flush();assert.equal(f.stats().conflicts,1);assert.equal(f.store.read('A').dirty,true);assert.equal(f.store.read('A').payload.cash,300);assert.throws(()=>f.save({cash:400},'purchase'),/writer-unavailable/);f.bridge.close();
});
test('reconnect retries pending upload without reinitializing gameplay',async()=>{
 const f=fixture();const upload=f.transport.upload;f.transport.upload=async()=>{throw Error('offline');};f.bridge.activate('A',f.store.read('A'));f.save({cash:300},'purchase');await f.bridge.flush();const stops=f.stats().stops;f.transport.upload=upload;f.events.dispatchEvent(new Event('online'));await f.bridge.flush();assert.equal(f.store.read('A').dirty,false);assert.equal(f.stats().stops,stops);f.bridge.close();
});
