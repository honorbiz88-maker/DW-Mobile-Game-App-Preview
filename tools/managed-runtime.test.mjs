import test from "node:test";
import assert from "node:assert/strict";
import {createManagedRuntime} from "../managed-runtime.mjs";
function fixture({data=new Map(),remote=new Map(),identity=null,device="device"}={}){
 const events=new EventTarget(),auth={currentUser:identity};
 let observer,seq=0,payload,checkpoint,diagnostic,visible=false;
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const game={starter:()=>({cash:140}),stop(){checkpoint=null;},initialize(p,cb){payload=structuredClone(p);checkpoint=cb;},snapshot:()=>structuredClone(payload)};
 const snapshot=k=>({exists:()=>remote.has(k),data:()=>structuredClone(remote.get(k)),metadata:{}});
 const sdk={doc:(_,...p)=>p.join("/"),getDocFromServer:async k=>snapshot(k),runTransaction:async(_,fn)=>fn({get:async k=>snapshot(k),set:(k,v)=>remote.set(k,structuredClone(v))}),serverTimestamp:()=>1,
 onAuthStateChanged:(_,cb)=>{observer=cb;queueMicrotask(cb);return()=>{};},
 createUserWithEmailAndPassword:async()=>{auth.currentUser={uid:"A"};observer();return {user:auth.currentUser};},
 signInWithEmailAndPassword:async(_,email)=>{auth.currentUser={uid:email==="b"?"B":"A"};observer();return {user:auth.currentUser};},
 signOut:async()=>{auth.currentUser=null;observer();}};
 const runtime=createManagedRuntime({auth,db:{},sdk,storage,game,events,view:{show(){visible=true;},hide(){visible=false;},error(){visible=true;},diagnostic(message){diagnostic=message;}},newId:()=>device+":"+String(++seq),deviceId:device,isWriter:()=>true,validPayload:p=>Number.isFinite(p.cash),equalPayload:(a,b)=>JSON.stringify(a)===JSON.stringify(b)});
 return {runtime,remote,data,game,diagnostic:()=>diagnostic,visible:()=>visible,save:()=>checkpoint(payload,"app-background"),earn:n=>{payload.cash+=n;checkpoint(payload,"purchase");}};
}
test("guest startup and local checkpoint do not write cloud",async()=>{
 const f=fixture();assert.equal(await f.runtime.start(),true);assert.equal(f.visible(),false);f.earn(50);assert.equal(f.remote.size,0);assert.equal(JSON.parse(f.data.get("delwin_career_v2:guest")).payload.cash,190);await f.runtime.close();
});
test("registration transfers guest progress and sign-out preserves guest career",async()=>{
 const f=fixture();await f.runtime.start();f.earn(50);assert.equal(await f.runtime.register({email:"a",password:"password"}),true);assert.equal(f.remote.get("users/A/saves/current").payload.cash,190);f.earn(10);assert.equal(await f.runtime.signOut(),true);assert.equal(f.game.snapshot().cash,190);assert.equal(f.remote.get("users/A/saves/current").payload.cash,200);await f.runtime.close();
});
test("existing account restores remote without replacing unrelated guest",async()=>{
 const f=fixture();f.remote.set("users/A/saves/current",{schemaVersion:1,payload:{cash:900},revision:4,checkpointId:"old",sessionId:"other",deviceId:"other",updatedAt:1});await f.runtime.start();f.earn(20);assert.equal(await f.runtime.signIn({email:"a",password:"password"}),true);assert.equal(f.game.snapshot().cash,900);assert.equal(JSON.parse(f.data.get("delwin_career_v2:guest")).payload.cash,160);await f.runtime.close();
});

const accountKey="users/A/saves/current",localKey="delwin_career_v2:account:A";
async function settled(predicate){
 for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}
 assert.fail("Checkpoint did not settle");
}
test("unchanged background checkpoint does not dirty or advance a confirmed career",async()=>{
 const f=fixture();
 try{
 await f.runtime.start();await f.runtime.register({email:"a",password:"password"});
 const before=structuredClone(f.remote.get(accountKey));
 const local=JSON.parse(f.data.get(localKey));
 f.save();
 await settled(()=>!JSON.parse(f.data.get(localKey)).dirty);
 assert.deepEqual(f.remote.get(accountKey),before);
 assert.equal(JSON.parse(f.data.get(localKey)).checkpointId,local.checkpointId);
 }finally{await f.runtime.close();}
});
test("ordinary device return after unchanged displaced save restores newer career without recovery prompt",async()=>{
 const a=fixture({device:"A"}),b=fixture({device:"B",remote:a.remote});
 let reopened;
 try{
 await a.runtime.start();await a.runtime.register({email:"a",password:"password"});
 await b.runtime.start();await b.runtime.signIn({email:"a",password:"password"});
 b.earn(191);await settled(()=>b.remote.get(accountKey).payload.cash===331&&!JSON.parse(b.data.get(localKey)).dirty);
 a.save();
 await new Promise(r=>setTimeout(r,30));
 assert.equal(a.remote.get(accountKey).payload.cash,331);
 await a.runtime.close();
 reopened=fixture({device:"A-reopened",remote:a.remote,data:a.data,identity:{uid:"A"}});
 assert.equal(await reopened.runtime.start(),true);
 assert.equal(reopened.visible(),false);
 assert.equal(reopened.game.snapshot().cash,331);
 assert.equal(a.remote.get(accountKey).payload.cash,331);
 }finally{await a.runtime.close();await b.runtime.close();await reopened?.runtime.close();}
});

test("divergence diagnostics show field names and preserve both career records",async()=>{
 const local={version:2,uid:"A",baseRevision:216,checkpointId:"local",dirty:true,
   payload:{cash:682,privateField:"local detail"},
   pendingUpload:{baseRevision:216,checkpointId:"pending",payload:{cash:683,privateField:"pending detail"}}};
 const cloud={schemaVersion:1,revision:221,checkpointId:"cloud",payload:{cash:695,privateField:"cloud detail"}};
 const f=fixture({identity:{uid:"A"},data:new Map([[localKey,JSON.stringify(local)]]),remote:new Map([[accountKey,cloud]])});
 try{
   assert.equal(await f.runtime.start(),false);
   await settled(()=>f.diagnostic()?.includes("Local vs cloud fields"));
   assert.match(f.diagnostic(),/Code: save\/diverged.+Local revision: 216.+Cloud revision: 221/);
   assert.match(f.diagnostic(),/Local vs cloud fields: cash, 1 unlisted \| Pending vs cloud fields: cash, 1 unlisted \| Local vs pending fields: cash, 1 unlisted$/);
   assert.doesNotMatch(f.diagnostic(),/682|683|695|privateField|detail/);
   assert.deepEqual(JSON.parse(f.data.get(localKey)),local);
   assert.deepEqual(f.remote.get(accountKey),cloud);
 }finally{await f.runtime.close();}
});

test("switching managed accounts preserves outgoing career and activates only incoming career",async()=>{
 const f=fixture();
 try{
  await f.runtime.start();
  await f.runtime.register({email:"a",password:"password"});
  f.earn(25);
  await settled(()=>f.remote.get(accountKey)?.payload.cash===165);
  f.remote.set("users/B/saves/current",{schemaVersion:1,payload:{cash:900},revision:4,checkpointId:"b-old",sessionId:"b-other",deviceId:"other",updatedAt:1});
  assert.equal(await f.runtime.signIn({email:"b",password:"password"}),true);
  assert.equal(f.game.snapshot().cash,900);
  assert.equal(JSON.parse(f.data.get(localKey)).payload.cash,165);
  assert.equal(f.remote.get(accountKey).payload.cash,165);
  assert.equal(await f.runtime.signIn({email:"a",password:"password"}),true);
  assert.equal(f.game.snapshot().cash,165);
  assert.equal(f.remote.get("users/B/saves/current").payload.cash,900);
 }finally{await f.runtime.close();}
});
