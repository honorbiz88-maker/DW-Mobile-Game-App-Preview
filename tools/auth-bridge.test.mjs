import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuthBridge} from '../auth-bridge.mjs';
function fixture(initial=null){
 const auth={currentUser:initial},events=[];let listener;
 const change=user=>{auth.currentUser=user;listener?.(user);};
 const sdk={onAuthStateChanged:(_,cb)=>{listener=cb;queueMicrotask(()=>cb(auth.currentUser));return ()=>{listener=null;};},createUserWithEmailAndPassword:async()=>{change({uid:'new'});return {user:auth.currentUser};},signInWithEmailAndPassword:async()=>{change({uid:'B'});return {user:auth.currentUser};},signOut:async()=>change(null),sendPasswordResetEmail:async()=>{}};
 const bridge=createAuthBridge({auth,sdk,checkpoint:async uid=>events.push(['save',uid]),resolveCareer:async(uid,intent)=>{events.push(['resolve',uid,intent]);return {uid};},activate:async(uid)=>events.push(['activate',uid]),deactivate:async()=>events.push(['stop'])});
 return {bridge,events,change};
}
test('persistent Firebase identity resolves before activation',async()=>{
 const {bridge,events}=fixture({uid:'A'});await bridge.start();assert.deepEqual(events,[['stop'],['resolve','A','resume'],['activate','A']]);
});
test('registration notification does not compete with registration intent',async()=>{
 const {bridge,events}=fixture();await bridge.start();events.length=0;await bridge.register({email:'test@example.com',password:'example'});
 assert.deepEqual(events.filter(e=>e[0]==='resolve'),[['resolve','new','register']]);assert.equal(bridge.status().active,'new');
});
test('sign in and sign out resolve only intended careers',async()=>{
 const {bridge,events}=fixture({uid:'A'});await bridge.start();events.length=0;await bridge.signIn({});await bridge.signOut();
 assert.deepEqual(events.filter(e=>e[0]==='resolve'),[['resolve','B','signIn'],['resolve',null,'signOut']]);
 assert.deepEqual(events.filter(e=>e[0]==='save'),[['save','A'],['save','B']]);
});
test('duplicate observer event does not restart ready career',async()=>{
 const {bridge,events,change}=fixture({uid:'A'});await bridge.start();events.length=0;change({uid:'A'});await Promise.resolve();assert.deepEqual(events,[]);
});
