import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareerStore } from '../career-store.mjs';
function fixture(entries = []) {
  const data = new Map(entries);
  const storage = {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
  return {data,storage,store:createCareerStore(storage)};
}
test('guest migration preserves entire payload and legacy source',()=>{
  const raw=JSON.stringify({cash:140,jobs:[{id:1}],tools:{jack:{level:2}}});
  const {store,data}=fixture([['delwin_v4_save',raw]]);
  const record=store.migrate(null);
  assert.deepEqual(record.payload,JSON.parse(raw));
  assert.equal(data.get('delwin_v4_save'),raw);
  assert.deepEqual(store.migrate(null),record);
  assert.equal(store.migrate('B'),null);
});
test('active and archived account careers never mix',()=>{
  const {store}=fixture([['delwin_cloud_owner_uid','A'],['delwin_v4_save','{"cash":900}'],['delwin_cloud_revision','7'],['delwin_account_B_career','{"cash":200}']]);
  assert.equal(store.migrate(null),null);
  assert.equal(store.migrate('A').payload.cash,900);
  assert.equal(store.migrate('B').payload.cash,200);
  assert.equal(store.read('A').baseRevision,7);
  assert.equal(store.read('A').migrationNeedsReview,true);
  assert.equal(store.read('B').dirty,true);
});
test('invalid legacy data is preserved and rejected',()=>{
  const {store,data}=fixture([['delwin_v4_save','broken']]);
  assert.throws(()=>store.migrate(null));
  assert.equal(data.get('delwin_v4_save'),'broken');
  assert.equal(store.read(null),null);
});
test('storage failure never removes legacy career',()=>{
  const {storage,data}=fixture([['delwin_v4_save','{"cash":42}']]);
  storage.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>createCareerStore(storage).migrate(null),/quota/);
  assert.equal(data.get('delwin_v4_save'),'{"cash":42}');
});
test('record identity mismatch is rejected',()=>{
  const {store}=fixture();
  assert.throws(()=>store.write('A',{version:2,uid:'B',payload:{},baseRevision:0,dirty:true,checkpointId:'x'}));
});

test('active and archived pending backups migrate only to their owner',()=>{
  const pending = JSON.stringify({uid:'A',payload:{cash:230}});
  const archived = JSON.stringify({uid:'B',payload:{cash:430}});
  const {store,data}=fixture([
    ['delwin_cloud_owner_uid','A'],['delwin_v4_save','{"cash":200}'],
    ['delwin_cloud_pending_outbox_v1',pending],['delwin_account_B_outbox',archived],
    ['delwin_account_C_outbox',archived],
  ]);
  assert.equal(store.migrate(null),null);
  assert.deepEqual(store.migrate('A').legacyPendingPayload,{cash:230});
  assert.deepEqual(store.migrate('B').payload,{cash:430});
  assert.equal(data.get('delwin_cloud_pending_outbox_v1'),pending);
  assert.equal(data.get('delwin_account_B_outbox'),archived);
  assert.throws(()=>store.migrate('C'),{code:'save/migration-review'});
  assert.equal(data.get('delwin_account_C_outbox'),archived);
});
