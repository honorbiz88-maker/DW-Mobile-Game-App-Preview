import test from 'node:test';
import assert from 'node:assert/strict';
import {createStartupGate} from '../startup-gate.mjs';
function fixture(overrides={}) {
 const events=[];
 const gate=createStartupGate({prepareServices:async()=>events.push('services'),identify:async()=>{events.push('identity');return 'A';},resolveCareer:async uid=>{events.push('career');return {uid};},initialize:async(uid,career)=>{assert.equal(uid,career.uid);events.push('gameplay');},stop:async()=>events.push('stop'),view:{show:()=>{},hide:()=>events.push('hide'),error:()=>events.push('error')},...overrides});
 return {gate,events};
}
test('startup orders services identity career gameplay and dismissal',async()=>{
 const {gate,events}=fixture();assert.equal(await gate.start(),true);
 assert.deepEqual(events,['stop','services','identity','career','gameplay','hide']);
 assert.equal(gate.status(),'ready');await gate.start();assert.equal(events.length,6);
});
test('unresolved identity never starts gameplay',async()=>{
 const {gate,events}=fixture({identify:async()=>undefined});assert.equal(await gate.start(),false);
 assert.equal(gate.status(),'error');assert.ok(!events.includes('gameplay'));assert.ok(!events.includes('hide'));
});
test('missing career blocks gameplay and permits retry',async()=>{
 let available=false;const {gate,events}=fixture({resolveCareer:async()=>available?{uid:'A'}:null});
 assert.equal(await gate.start(),false);available=true;assert.equal(await gate.start(),true);
 assert.equal(events.filter(e=>e==='gameplay').length,1);
});
test('concurrent startup requests share one initialization',async()=>{
 const {gate,events}=fixture();const a=gate.start(),b=gate.start();assert.equal(a,b);await a;
 assert.equal(events.filter(e=>e==='gameplay').length,1);
});
test('guest identity is valid',async()=>{
 const {gate}=fixture({identify:async()=>null,resolveCareer:async uid=>({uid})});assert.equal(await gate.start(),true);
});
test('initialization failure stops gameplay and retains error state',async()=>{
 const {gate,events}=fixture({initialize:async()=>{throw Error('init');}});assert.equal(await gate.start(),false);
 assert.equal(events.filter(e=>e==='stop').length,2);assert.ok(!events.includes('hide'));
});
