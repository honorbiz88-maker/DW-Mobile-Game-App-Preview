import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareerStore} from '../career-store.mjs';
import {createSyncManager} from '../sync-manager.mjs';
function fixture(upload){
 const data=new Map(),store=createCareerStore({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
 for(const uid of ['A','B',null])store.write(uid,{version:2,uid,payload:{cash:0},baseRevision:0,checkpointId:'initial',dirty:false});
 let id=0;const manager=createSyncManager({store,upload,newId:()=>String(++id),schedule:()=>1,cancel:()=>{}});
 manager.activate('A');return {manager,store};
}
const ack=s=>({checkpointId:s.checkpointId,revision:s.baseRevision+1});
test('critical checkpoint persists before upload and acknowledges exact revision',async()=>{
 const {manager,store}=fixture(async(uid,s)=>{assert.equal(store.read(uid).payload.cash,150);assert.deepEqual(store.read(uid).pendingUpload,s);return ack(s);});
 manager.checkpoint({cash:150},{critical:true});assert.equal(await manager.flush(),true);assert.equal(store.read('A').dirty,false);
});
test('offline failure retains exact pending snapshot for reconnect',async()=>{
 let online=false;const {manager,store}=fixture(async(uid,s)=>{if(!online)throw Error('offline');return ack(s);});
 manager.checkpoint({cash:150});assert.equal(await manager.flush(),false);assert.equal(store.read('A').dirty,true);
 online=true;assert.equal(await manager.reconnect(),true);assert.equal(store.read('A').dirty,false);
});
test('newer local checkpoint survives older acknowledgement',async()=>{
 let release,entered;const started=new Promise(r=>entered=r);
 const {manager,store}=fixture(async(uid,s)=>{entered();await new Promise(r=>release=r);return ack(s);});
 manager.checkpoint({cash:150});const first=manager.flush();await started;manager.checkpoint({cash:300});release();await first;
 assert.equal(store.read('A').payload.cash,300);assert.equal(store.read('A').dirty,true);assert.equal(store.read('A').baseRevision,1);
});
test('account switch prevents stale acknowledgement modifying incoming career',async()=>{
 let release,entered;const started=new Promise(r=>entered=r);
 const {manager,store}=fixture(async(uid,s)=>{entered();await new Promise(r=>release=r);return ack(s);});
 manager.checkpoint({cash:150});const first=manager.flush();await started;manager.activate('B');release();await first;
 assert.equal(store.read('B').payload.cash,0);assert.equal(store.read('A').dirty,true);
});
test('guest never uploads and migration review blocks uploads',async()=>{
 const {manager,store}=fixture(async()=>{throw Error('unexpected upload');});
 manager.activate(null);manager.checkpoint({cash:50});assert.equal(await manager.flush(),false);
 manager.activate('A');store.write('A',{...store.read('A'),migrationNeedsReview:true});manager.checkpoint({cash:60});assert.equal(await manager.flush(),false);assert.equal(store.read('A').pendingUpload,undefined);
});
test('invalid acknowledgement preserves pending progress',async()=>{
 const {manager,store}=fixture(async()=>({revision:9,checkpointId:'wrong'}));manager.checkpoint({cash:10});assert.equal(await manager.flush(),false);assert.equal(store.read('A').dirty,true);
});
