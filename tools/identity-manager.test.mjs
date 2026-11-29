import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdentityManager} from '../identity-manager.mjs';
function fixture(overrides={}) {
 const events=[];
 const manager=createIdentityManager({auth:{register:async()=>({uid:'new'}),signIn:async()=>({uid:'B'}),signOut:async()=>null},checkpoint:async uid=>events.push(['save',uid]),deactivate:async()=>events.push(['stop']),resolveCareer:async(uid,intent)=>{events.push(['resolve',uid,intent]);return {uid};},activate:async(uid,career)=>{assert.equal(uid,career.uid);events.push(['activate',uid]);},...overrides});
 return {manager,events};
}
test('registration checkpoints guest before resolving new account with explicit intent',async()=>{
 const {manager,events}=fixture();await manager.observe(null);events.length=0;
 await manager.register({});
 assert.deepEqual(events,[['save',null],['stop'],['stop'],['resolve','new','register'],['activate','new']]);
 assert.deepEqual(manager.status(),{active:'new',ready:true,busy:false});
});
test('sign in and sign out select independent identities',async()=>{
 const {manager,events}=fixture();await manager.observe({uid:'A'});await manager.signIn({});await manager.signOut();
 assert.ok(events.some(e=>e[0]==='save'&&e[1]==='A'));
 assert.ok(events.some(e=>e[0]==='resolve'&&e[1]==='B'&&e[2]==='signIn'));
 assert.equal(manager.status().active,null);
});
test('failed authentication leaves gameplay inactive until actual identity resolves',async()=>{
 const {manager}=fixture({auth:{signIn:async()=>{throw Error('network');}}});await manager.observe(null);
 await assert.rejects(manager.signIn({}),/network/);assert.equal(manager.status().ready,false);
 await manager.observe(null);assert.equal(manager.status().ready,true);
});
test('stale identity resolution cannot activate old account',async()=>{
 let release,started;const entered=new Promise(r=>started=r);
 const {manager,events}=fixture({resolveCareer:async uid=>{if(uid==='A'){started();await new Promise(r=>release=r);}return {uid};}});
 const a=manager.observe({uid:'A'});await entered;const b=manager.observe({uid:'B'});release();
 assert.equal(await a,false);assert.equal(await b,true);
 assert.deepEqual(events.filter(e=>e[0]==='activate'),[['activate','B']]);
});
test('registration from registered career is rejected',async()=>{
 const {manager}=fixture();await manager.observe({uid:'A'});await assert.rejects(manager.register({}),/guest/);
});
