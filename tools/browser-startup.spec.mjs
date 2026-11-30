import {test,expect} from "@playwright/test";
test("managed guest startup loads training and persists career after reload",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 page.on("response",r=>{if(r.status()>=400)console.log("HTTP",r.status(),r.url());});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?'export const getAuth=()=>({currentUser:null});export const onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(null));return ()=>{};};':'export const getFirestore=()=>({});export const doc=()=>({});export const getDocFromServer=()=>{throw Error("Unexpected cloud read for guest")};export const runTransaction=()=>{throw Error("Unexpected guest upload")};export const serverTimestamp=()=>0;';
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(page.locator("#page-bay")).toBeVisible();
 const career=await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")));
 expect(career.payload.cash).toBe(140);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(page.locator("#page-bay")).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload.cash)).toBe(140);
 const completed=await page.evaluate(()=>{const record=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));record.payload.tutorialDone=true;record.payload.firstDispatchBriefingSeen=true;record.payload.activeJob=null;return record;});
 await page.addInitScript(record=>{localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(record));},completed);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(page.locator("#page-dispatch")).toBeVisible();
 expect(errors).toEqual([]);
});

test("account creation through UI transfers existing guest career",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const createUserWithEmailAndPassword=async(a,email,password)=>{a.currentUser={uid:"test-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 `:`
 const remote=new Map();window.__testRemote=remote;
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=k=>({exists:()=>remote.has(k),data:()=>structuredClone(remote.get(k)),metadata:{}});
 export const getDocFromServer=async k=>snapshot(k);
 export const runTransaction=async(_,fn)=>fn({get:async k=>snapshot(k),set:(k,v)=>remote.set(k,structuredClone(v))});
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 const progressed=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:475,tokens:11,parts:2,jobsCompleted:5,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 await page.addInitScript(record=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(record)),progressed);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill("browser-test@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-create").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 const expected={cash:475,tokens:11,parts:2,jobsCompleted:5};
 await expect.poll(()=>page.evaluate(()=>window.__testRemote.get("users/test-A/saves/current")?.payload)).toMatchObject(expected);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:account:test-A")).payload)).toMatchObject(expected);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload)).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("separate browser restores latest backed-up career through sign-in",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const expected={cash:875,tokens:14,parts:3,jobsCompleted:9};
 await start(a,expected);
 await login(a,"#cloud-create");
 const key="users/cross-device-A/saves/current";
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 // Close the first device after its confirmed backup.
 await contexts[0].close();
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 expect(await b.evaluate(()=>localStorage.getItem("delwin_save_testing:delwin_career_v2:account:cross-device-A"))).toBeNull();
 await login(b,"#cloud-signin");
 await expect.poll(()=>b.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(await b.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:account:cross-device-A")).payload)).toMatchObject(expected);
 expect(await b.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload.cash)).toBe(160);
 expect(remote.get(key).payload).toMatchObject(expected);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("two accounts on one browser retain independent careers and guest save",async({page})=>{
 const remote=new Map(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 async function logout(){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-signout").click();
 await expect(page.locator("#cloud-signed-out")).toBeVisible();
 await verify({cash:165});
 }
 await login("A");
 await logout();
 await login("B");
 await logout();
 await login("A");
 for(const uid of ["A","B"]){
 expect(await page.evaluate(uid=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:account:"+uid)).payload,uid)).toMatchObject(values[uid]);
 expect(remote.get("users/"+uid+"/saves/current").payload).toMatchObject(values[uid]);
 }
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload.cash)).toBe(165);
 expect(errors).toEqual([]);
});

test("offline purchase persists locally and reconnect uploads without duplicate debit",async({page})=>{
 const remote=new Map(),errors=[];let offline=false,attempts=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>{if(offline){attempts++;throw Error("simulated network unavailable");}return remote.get(k)??null;});
 await page.exposeBinding("testCloudWrite",(_,k,v)=>{if(offline)throw Error("simulated network unavailable");remote.set(k,structuredClone(v));});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const cost=await page.evaluate(()=>getStockPricing().stdCost);
 offline=true;
 await page.evaluate(()=>{window.dispatchEvent(new Event("offline"));goPage("shop");});
 // Ensure the seeded cargo has room before purchasing.
 expect(before.stdTires).toBeLessThan(await page.evaluate(()=>getActiveRigObj().capStd));
 await page.evaluate(()=>buyStock("std"));
 const expected={cash:before.cash-cost,stdTires:before.stdTires+1};
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await expect.poll(()=>attempts).toBeGreaterThan(0);
 expect(remote.get(key).payload.cash).toBe(before.cash);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(true);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 offline=false;
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("unavailable cloud at account startup protects dirty career and retry recovers",async({page})=>{
 const remote=new Map(),errors=[];let offline=false,attempts=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>{if(offline){attempts++;throw Error("simulated network unavailable");}return remote.get(k)??null;});
 await page.exposeBinding("testCloudWrite",(_,k,v)=>{if(offline)throw Error("simulated network unavailable");remote.set(k,structuredClone(v));});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:sessionStorage.getItem("test-auth")==="A"?{uid:"A",email:"a@example.invalid"}:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-auth",a.currentUser.uid);listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const cost=await page.evaluate(()=>getStockPricing().stdCost);
 offline=true;
 await page.evaluate(()=>{window.dispatchEvent(new Event("offline"));goPage("shop");});
 // Ensure the seeded cargo has room before purchasing.
 expect(before.stdTires).toBeLessThan(await page.evaluate(()=>getActiveRigObj().capStd));
 await page.evaluate(()=>buyStock("std"));
 const expected={cash:before.cash-cost,stdTires:before.stdTires+1};
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await expect.poll(()=>attempts).toBeGreaterThan(0);
 expect(remote.get(key).payload.cash).toBe(before.cash);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(true);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const protectedRecord=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toContainText("Unable to prepare your career",{timeout:15000});
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toMatchObject({payload:expected,dirty:true,baseRevision:protectedRecord.baseRevision});
 expect(remote.get(key).payload.cash).toBe(before.cash);
 offline=false;
 await page.locator("#delwin-startup-overlay").getByRole("button",{name:/retry/i}).click();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("slow upload and lost acknowledgement preserve consecutive purchases",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const cost=await page.evaluate(()=>getStockPricing().stdCost);
 hold=true;
 await page.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect.poll(()=>held).toBe(true);
 const first={cash:before.cash-cost,stdTires:before.stdTires+1};
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(first);
 expect(remote.get(key).payload.cash).toBe(before.cash);
 const cap=await page.evaluate(()=>getActiveRigObj().capStd);
 expect(cap).toBeGreaterThanOrEqual(2);
 await page.evaluate(()=>buyStock("std"));
 const expected={cash:before.cash-2*cost,stdTires:before.stdTires+2};
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 loseAck=true;
 release();
 await expect.poll(()=>lost).toBe(true);
 await expect.poll(()=>remote.get(key).payload).toMatchObject(first);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("tool breakthrough and maintenance persist across account reload without duplicate charges",async({page})=>{
 const remote=new Map(),errors=[];let offline=false,attempts=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>{if(offline){attempts++;throw Error("simulated network unavailable");}return remote.get(k)??null;});
 await page.exposeBinding("testCloudWrite",(_,k,v)=>{if(offline)throw Error("simulated network unavailable");remote.set(k,structuredClone(v));});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:sessionStorage.getItem("test-auth")==="A"?{uid:"A",email:"a@example.invalid"}:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-auth",a.currentUser.uid);listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:100000,tokens:14,parts:3,jobsCompleted:9,stdTires:0,rigCondition:96,rep:500},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid],tools:{...structuredClone(guest.payload.tools),impact:{...guest.payload.tools.impact,level:4}}}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const spec=await page.evaluate(()=>getToolUpgradeSpec("impact"));
 const serviceCost=await page.evaluate(()=>getRigServiceCost(96));
 expect(spec.gears).toBe(1);
 expect(before.tools.impact.level).toBe(4);
 await page.evaluate(()=>{goPage("garage");upgradeTool("impact");serviceActiveRig();});
 const expected={cash:before.cash-spec.cost-serviceCost,tokens:before.tokens,parts:before.parts-1,jobsCompleted:before.jobsCompleted,rep:before.rep,rigCondition:100,tools:{impact:{level:5}}};
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(remote.get(key).payload).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("job completion and tenth-call milestone survive reload without duplicate rewards",async({page})=>{
 const remote=new Map(),errors=[];let offline=false,attempts=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>{if(offline){attempts++;throw Error("simulated network unavailable");}return remote.get(k)??null;});
 await page.exposeBinding("testCloudWrite",(_,k,v)=>{if(offline)throw Error("simulated network unavailable");remote.set(k,structuredClone(v));});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:sessionStorage.getItem("test-auth")==="A"?{uid:"A",email:"a@example.invalid"}:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-auth",a.currentUser.uid);listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:100000,tokens:14,parts:3,jobsCompleted:9,stdTires:0,rigCondition:96,rep:500,streak:0,claimedCareerGearMilestones:[]},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid],tools:{...structuredClone(guest.payload.tools),impact:{...guest.payload.tools.impact,level:4}}}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const expected=await page.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const result={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null};
 completeJob();
 completeJob();
 return result;
 });
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 await page.evaluate(()=>completeJob());
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(remote.get(key).payload).toMatchObject(expected);
 expect(errors).toEqual([]);
});

test("two devices exchange latest earned progression and purchases",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await logout(a);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 await logout(b);
 await login(a,"#cloud-signin");
 await synced(a,latest);
 expect(await b.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload.cash)).toBe(160);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("second device takes over and stale session cannot overwrite its career",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // The winning session can continue without being blocked by A.
 await b.evaluate(()=>buyStock("std"));
 const final={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,final);
 await expect(b.locator("#delwin-startup-overlay")).toBeHidden();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toMatchObject({dirty:true,payload:latest});
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("displaced device can sign out without losing pending career or affecting active device",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 await a.locator("#delwin-startup-overlay").getByRole("button",{name:"SIGN OUT",exact:true}).click();
 await expect(a.locator("#cloud-signed-out")).toBeVisible();
 await expect(a.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>a.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(initial);
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(remote.get(key)).toEqual(confirmed);
 await b.evaluate(()=>buyStock("std"));
 const final={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,final);
 await expect(b.locator("#delwin-startup-overlay")).toBeHidden();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("displaced device explicitly resumes latest cloud career and continues gameplay",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // Advance B beyond the stale local purchase so restoration is distinguishable.
 await b.evaluate(()=>buyStock("std"));
 const newest={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,newest);
 const winningSession=remote.get(key).sessionId;
 await a.locator("#delwin-startup-overlay").getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true}).click();
 await expect(a.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await synced(a,newest);
 expect(remote.get(key).sessionId).not.toBe(winningSession);
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 const final={...newest,cash:newest.cash-cost,stdTires:3};
 await synced(a,final);
 await expect(a.locator("#delwin-startup-overlay")).toBeHidden();
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("divergent recovery archives exact account record and survives reload",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};sessionStorage.setItem("test-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;sessionStorage.removeItem("test-auth");listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // Advance B beyond the stale local purchase so restoration is distinguishable.
 await b.evaluate(()=>buyStock("std"));
 const newest={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,newest);
 const winningSession=remote.get(key).sessionId;
 await a.locator("#delwin-startup-overlay").getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true}).click();
 await expect(a.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await synced(a,newest);
 expect(remote.get(key).sessionId).not.toBe(winningSession);
 const archives=()=>a.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+":recovery:")).map(x=>({key:x,record:JSON.parse(localStorage.getItem(x))})),localKey);
 const saved=await archives();
 expect(saved).toHaveLength(1);
 expect(saved[0].record).toEqual(stale);
 expect(saved[0].record.uid).toBe("cross-device-A");
 expect(saved[0].record.dirty).toBe(true);
 expect(saved[0].record.payload.stdTires).toBe(1);
 expect(newest.stdTires).toBe(2);
 await a.reload();
 await expect(a.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await synced(a,newest);
 expect(await archives()).toEqual(saved);
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(newest);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("failed recovery preserves both careers and permits retry or exit",async({browser})=>{
 const remote=new Map(),errors=[]; let failRead=false, race=false, readFailures=0;
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};sessionStorage.setItem("test-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;sessionStorage.removeItem("test-auth");listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>{if(context===contexts[0]&&failRead){readFailures++;throw Error("Injected cloud outage");}return remote.get(k)??null;});
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // Advance B beyond the stale local purchase so restoration is distinguishable.
 await b.evaluate(()=>buyStock("std"));
 const newest={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,newest);
 const winningSession=remote.get(key).sessionId;
 const overlay=a.locator("#delwin-startup-overlay");
 const recover=()=>overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true}).click();
 const before=structuredClone(remote.get(key));
 await a.evaluate(()=>{const original=Storage.prototype.setItem;window.testBackupFailures=0;Storage.prototype.setItem=function(k,v){if(k.includes(":recovery:")){window.testBackupFailures++;throw Error("Injected backup failure");}return original.call(this,k,v);};window.restoreStorage=()=>{Storage.prototype.setItem=original;};});
 await recover();
 await expect.poll(()=>a.evaluate(()=>window.testBackupFailures)).toBeGreaterThan(0);
 await expect(overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true})).toBeEnabled();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(remote.get(key)).toEqual(before);
 await a.evaluate(()=>window.restoreStorage());
 failRead=true;
 await recover();
 await expect.poll(()=>readFailures).toBeGreaterThan(0);
 await expect(overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true})).toBeEnabled();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(remote.get(key)).toEqual(before);
 failRead=false;
 await b.evaluate(()=>buyStock("std"));
 const final={...newest,cash:newest.cash-cost,stdTires:3};
 await synced(b,final);
 await recover();
 await expect(overlay).toBeHidden({timeout:15000});
 await synced(a,final);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("recovery must not displace active device when cloud advances before claim",async({browser})=>{
 const remote=new Map(),errors=[];let race=false,raced=false;
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};sessionStorage.setItem("test-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;sessionStorage.removeItem("test-auth");listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>{const v=remote.get(k);if(context===contexts[0]&&race&&!raced&&v){raced=true;remote.set(k,{...structuredClone(v),revision:v.revision+1,checkpointId:"concurrent-checkpoint",payload:{...v.payload,cash:v.payload.cash+17}});}return v??null;});
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // Advance B beyond the stale local purchase so restoration is distinguishable.
 await b.evaluate(()=>buyStock("std"));
 const newest={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,newest);
 const winningSession=remote.get(key).sessionId;
 race=true;
 const overlay=a.locator("#delwin-startup-overlay");
 await overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true}).click();
 await expect.poll(()=>raced).toBe(true);
 await expect(overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true})).toBeEnabled();
 await expect(overlay).toBeVisible();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(remote.get(key).sessionId).toBe(winningSession);
 expect(remote.get(key).payload.cash).toBe(newest.cash+17);
 await overlay.getByRole("button",{name:"SIGN OUT",exact:true}).click();
 await expect(a.locator("#cloud-signed-out")).toBeVisible();
 await expect(overlay).toBeHidden({timeout:15000});
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("ordinary sign-in must validate divergent career before claiming active session",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};sessionStorage.setItem("test-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;sessionStorage.removeItem("test-auth");listeners.forEach(cb=>cb(null));};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const initial={cash:875,tokens:14,parts:3,jobsCompleted:9,rep:500,rigCondition:96,streak:0,claimedCareerGearMilestones:[],stdTires:0};
 const key="users/cross-device-A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:cross-device-A";
 async function synced(p,expected){
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect.poll(()=>p.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function logout(p){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-signout").click();
 await expect(p.locator("#cloud-signed-out")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 await start(a,initial);
 await login(a,"#cloud-create");
 await synced(a,initial);
 const earned=await a.evaluate(()=>{
 const job={...structuredClone(state.jobs[0]),isTutorial:false,step:5,torqueIdx:5,fixed:true,jackLowered:true,pay:200,surgeMultiplier:1,timeLimit:100,timeLeft:80,penalties:0,repPenalties:0,baseRep:24,veh:{...state.jobs[0].veh,heavy:false},penaltyLog:[]};
 state.activeJob=job;
 const expected={cash:state.cash+216-getFleetOverheadFee(job),tokens:state.tokens,parts:state.parts+1,jobsCompleted:10,rep:state.rep+30,rigCondition:94.5,streak:1,claimedCareerGearMilestones:[10],activeJob:null,stdTires:0};
 completeJob();closeModal();return expected;
 });
 await synced(a,earned);
 await start(b,{cash:160,tokens:8,parts:0,jobsCompleted:0});
 await login(b,"#cloud-signin");
 await synced(b,earned);
 const cost=await b.evaluate(()=>getStockPricing().stdCost);
 await b.evaluate(()=>{goPage("shop");buyStock("std");});
 const latest={...earned,cash:earned.cash-cost,stdTires:1};
 await synced(b,latest);
 const confirmed=structuredClone(remote.get(key));
 // The old device still has an open session. Its next purchase must not overwrite B.
 await a.evaluate(()=>{goPage("shop");buyStock("std");});
 await expect(a.locator("#delwin-startup-overlay")).toBeVisible({timeout:15000});
 await expect(a.locator("#delwin-startup-overlay")).toContainText("saved progress is protected");
 const stale=await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(stale.dirty).toBe(true);
 expect(stale.payload).toMatchObject(latest);
 expect(remote.get(key)).toEqual(confirmed);
 // Advance B beyond the stale local purchase so restoration is distinguishable.
 await b.evaluate(()=>buyStock("std"));
 const newest={...latest,cash:latest.cash-cost,stdTires:2};
 await synced(b,newest);
 const winningSession=remote.get(key).sessionId;
 const overlay=a.locator("#delwin-startup-overlay");
 await overlay.getByRole("button",{name:"SIGN OUT",exact:true}).click();
 await expect(a.locator("#cloud-signed-out")).toBeVisible();
 await expect(overlay).toBeHidden({timeout:15000});
 const before=structuredClone(remote.get(key));
 await a.evaluate(()=>toggleDrawer(true));
 await a.locator("#cloud-email").fill("cross-device@example.invalid");
 await a.locator("#cloud-password").fill("test-password");
 await a.locator("#cloud-signin").click();
 await expect(overlay).toContainText("saved progress is protected",{timeout:15000});
 await expect(overlay.getByRole("button",{name:"CONTINUE ON THIS DEVICE",exact:true})).toBeVisible();
 expect(await a.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey)).toEqual(stale);
 expect(remote.get(key)).toEqual(before);
 await b.evaluate(()=>buyStock("std"));
 const final={...newest,cash:newest.cash-cost,stdTires:3};
 await synced(b,final);
 await expect(b.locator("#delwin-startup-overlay")).toBeHidden();
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test("background backup never interrupts navigation or reveals startup overlay",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const cost=await page.evaluate(()=>getStockPricing().stdCost);
 await page.evaluate(()=>toggleDrawer(true));
 await page.getByRole("button",{name:"⚡ Dispatch Supply Shop",exact:true}).click();
 await expect(page.locator("#page-shop")).toBeVisible();
 await page.evaluate(()=>{
 window.testOverlayShows=0;
 window.testDispatchShows=0;
 const dispatch=document.getElementById("page-dispatch");
 if(!dispatch)throw Error("Dispatch page missing");
 const visible=e=>e&&e.isConnected&&!e.hidden&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden";
 window.testObserver=new MutationObserver(records=>{
 for(const r of records){
 if(r.type==="childList"){
 for(const node of r.addedNodes){
 if(node.nodeType===1&&(node.id==="delwin-startup-overlay"||node.querySelector("#delwin-startup-overlay")))window.testOverlayShows++;
 }
 }else if(r.target.id==="delwin-startup-overlay"&&visible(r.target))window.testOverlayShows++;
 else if(r.target===dispatch&&visible(dispatch))window.testDispatchShows++;
 }
 });
 window.testObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","style","class"]});
 });
 hold=true;
 await page.evaluate(()=>toggleDrawer(true));
 await page.getByRole("button",{name:"⚡ Dispatch Supply Shop",exact:true}).click();
 await expect(page.locator("#page-shop")).toBeVisible();
 await page.evaluate(()=>buyStock("std"));
 await expect.poll(()=>held).toBe(true);
 for(const name of ["garage","zones","league","shop"]){
 if(name==="shop"){
 await page.evaluate(()=>toggleDrawer(true));
 await page.getByRole("button",{name:"⚡ Dispatch Supply Shop",exact:true}).click();
 }else await page.locator("#nav-"+name).click();
 await expect(page.locator("#page-"+name)).toBeVisible();
 await expect(page.locator("#page-dispatch")).toBeHidden();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 }
 await page.locator("#nav-garage").click();
 await expect(page.locator("#page-garage")).toBeVisible();
 release();
 const expected={cash:before.cash-cost,stdTires:before.stdTires+1};
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect(page.locator("#page-garage")).toBeVisible();
 await expect(page.locator("#page-dispatch")).toBeHidden();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 expect(await page.evaluate(()=>({overlay:window.testOverlayShows,dispatch:window.testDispatchShows}))).toEqual({overlay:0,dispatch:0});
 expect(errors).toEqual([]);
});

test("repeated background saves preserve visible page and layout across lost acknowledgement",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const cost=await page.evaluate(()=>getStockPricing().stdCost);
 await page.evaluate(()=>toggleDrawer(true));
 await page.getByRole("button",{name:"⚡ Dispatch Supply Shop",exact:true}).click();
 await expect(page.locator("#page-shop")).toBeVisible();
 await page.evaluate(()=>{
 const shop=document.getElementById("page-shop"),nav=document.getElementById("nav-garage");
 const rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
 const baseline=[rect(shop),rect(nav)];
 const visible=e=>e.isConnected&&!e.hidden&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden";
 const monitor=window.testVisual={frames:0,violations:[],running:true};
 const check=()=>{
 if(!monitor.running)return;
 monitor.frames++;
 if(!visible(shop)||!visible(nav)||document.getElementById("delwin-startup-overlay"))monitor.violations.push("visibility");
 const current=[rect(shop),rect(nav)];
 if(current.some((r,i)=>r.some((v,j)=>Math.abs(v-baseline[i][j])>1)))monitor.violations.push("layout");
 requestAnimationFrame(check);
 };
 requestAnimationFrame(check);
 });
 hold=true;
 await page.evaluate(()=>buyStock("std"));
 await expect.poll(()=>held).toBe(true);
 const first={cash:before.cash-cost,stdTires:before.stdTires+1};
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(first);
 expect(remote.get(key).payload.cash).toBe(before.cash);
 const cap=await page.evaluate(()=>getActiveRigObj().capStd);
 expect(cap).toBeGreaterThanOrEqual(2);
 await page.evaluate(()=>buyStock("std"));
 const expected={cash:before.cash-2*cost,stdTires:before.stdTires+2};
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 loseAck=true;
 release();
 await expect.poll(()=>lost).toBe(true);
 await expect.poll(()=>remote.get(key).payload).toMatchObject(first);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(()=>window.testVisual.frames)).toBeGreaterThanOrEqual(12);
 const visual=await page.evaluate(()=>{window.testVisual.running=false;return window.testVisual;});
 expect(visual.violations).toEqual([]);
 await expect(page.locator("#page-shop")).toBeVisible();
 expect(errors).toEqual([]);
});


test("active repair advances during delayed backup and completes with exact earnings",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 const click=async action=>page.locator('button[onclick="'+action+'"]').click();
 await click("pumpJack()");
 await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.penalties)).toBe(10);
 await click("setCones()");
 await click("setChocks()");
 for(let i=0;i<10&&await page.evaluate(()=>state.activeJob.step===1);i++)await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(2);
 await expect.poll(()=>page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThan(120);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await page.evaluate(()=>{for(let i=1;i<=5;i++)tapLug(i);});
 await click("runScan()");
 await click("performRepair('plug')");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(4);
 await page.evaluate(()=>{applyPsiTick(state.activeJob.veh.targetPsi-state.activeJob.psi);lockPsi();});
 await page.evaluate(()=>{for(const i of [1,3,5,2,4])tapLug(i);});
 const expected=await page.evaluate(()=>{
 const j=state.activeJob;
 return {cash:state.cash+Math.max(0,j.pay*j.surgeMultiplier+(j.timeLeft>=Math.round(j.timeLimit*.45)?Math.round(j.pay*.08):0)-j.penalties-getFleetOverheadFee(j)),jobsCompleted:state.jobsCompleted+1,plugs:state.plugs,activeJob:null};
 });
 expect(expected.plugs).toBe(fixture.plugs-1);
 expect(expected.jobsCompleted).toBe(before.jobsCompleted+1);
 await click("lowerJackAndFinish()");
 await expect.poll(()=>page.evaluate(()=>state.activeJob)).toBeNull();
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject(expected);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 release();
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect(page.locator("#page-bay")).toBeVisible();
 expect(errors).toEqual([]);
});

for(const viewport of [{width:360,height:640},{width:390,height:844},{width:412,height:915}]){
 test("mobile repair controls at "+viewport.width+"x"+viewport.height,async({page})=>{
 await page.setViewportSize(viewport);
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const id=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);return j.id;
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),id);
 await expect.poll(()=>held).toBe(true);
 const measurements=[];
 async function control(action){
 const button=page.locator('button[onclick="'+action+'"]');
 await expect(button).toBeVisible();
 const m=await button.evaluate(e=>{const r=e.getBoundingClientRect(),n=document.querySelector(".bottom-nav").getBoundingClientRect();return {action:e.getAttribute("onclick"),width:r.width,height:r.height,top:r.top,bottom:r.bottom,navTop:n.top,viewport:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scrollNeeded:Math.max(0,r.bottom-Math.min(innerHeight,n.top))};});
 measurements.push(m);
 expect(m.overflow).toBeLessThanOrEqual(1);
 expect(m.width).toBeGreaterThanOrEqual(24);
 expect(m.height).toBeGreaterThanOrEqual(44);
 expect(m.scrollNeeded).toBeLessThanOrEqual(1);
 await button.scrollIntoViewIfNeeded();
 await button.click({timeout:5000});
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 }
 try{
 await control("setCones()");
 await control("setChocks()");
 for(let i=0;i<10&&await page.evaluate(()=>state.activeJob.step===1);i++)await control("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(2);
 await page.evaluate(()=>{for(let i=1;i<=5;i++)tapLug(i);});
 await control("runScan()");
 await control("performRepair('plug')");
 await page.evaluate(()=>{applyPsiTick(state.activeJob.veh.targetPsi-state.activeJob.psi);lockPsi();for(const i of [1,3,5,2,4])tapLug(i);});
 await control("lowerJackAndFinish()");
 await expect.poll(()=>page.evaluate(()=>state.activeJob)).toBeNull();
 }finally{console.log("MOBILE_LAYOUT "+JSON.stringify({viewport,measurements}));release();}
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await expect(page.locator(".bottom-nav")).toBeVisible();
 expect(errors).toEqual([]);
 });
}

test("refresh preserves active repair inventory penalties and timer while cloud is behind",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 const click=async action=>page.locator('button[onclick="'+action+'"]').click();
 await click("pumpJack()");
 await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.penalties)).toBe(10);
 await click("setCones()");
 await click("setChocks()");
 for(let i=0;i<10&&await page.evaluate(()=>state.activeJob.step===1);i++)await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(2);
 await expect.poll(()=>page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThan(120);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await page.evaluate(()=>{for(let i=1;i<=5;i++)tapLug(i);});
 await click("runScan()");
 await click("performRepair('plug')");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(4);
 const expected=await page.evaluate(()=>{
 const j=state.activeJob;
 return {cash:state.cash,tokens:state.tokens,parts:state.parts,jobsCompleted:state.jobsCompleted,plugs:state.plugs,activeJob:{id:j.id,step:j.step,conesSet:j.conesSet,chocked:j.chocked,liftPct:j.liftPct,lugsRemoved:j.lugsRemoved,scanned:j.scanned,fixed:j.fixed,psi:j.psi,penalties:j.penalties,repPenalties:j.repPenalties,penaltyLog:j.penaltyLog}};
 });
 expect(expected.plugs).toBe(fixture.plugs-1);
 expect(expected.activeJob.penalties).toBe(10);
 const remaining=await page.evaluate(()=>state.activeJob.timeLeft);
 // Release the earlier upload before navigation, leaving lifecycle checkpoint recovery to the real runtime.
 release();
 await expect.poll(()=>remote.get(key).payload.activeJob?.id).toBe(fixture.id);
 await page.reload();
 await verify(expected);
 await page.evaluate(()=>toggleDrawer(true));
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await expect(page.locator("#cloud-user-email")).toHaveText("a@example.invalid");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 await page.locator("#nav-bay").click();
 await expect(page.locator("#page-bay")).toBeVisible();
 expect(await page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThanOrEqual(remaining);
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(errors).toEqual([]);
});

test("pre-exit durable mid-repair checkpoint restores independently of lifecycle saves",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 const click=async action=>page.locator('button[onclick="'+action+'"]').click();
 await click("pumpJack()");
 await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.penalties)).toBe(10);
 await click("setCones()");
 await click("setChocks()");
 for(let i=0;i<10&&await page.evaluate(()=>state.activeJob.step===1);i++)await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(2);
 await expect.poll(()=>page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThan(120);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await page.evaluate(()=>{for(let i=1;i<=5;i++)tapLug(i);});
 await click("runScan()");
 await click("performRepair('plug')");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(4);
 const expected=await page.evaluate(()=>{
 const j=state.activeJob;
 return {cash:state.cash,tokens:state.tokens,parts:state.parts,jobsCompleted:state.jobsCompleted,plugs:state.plugs,activeJob:{id:j.id,step:j.step,conesSet:j.conesSet,chocked:j.chocked,liftPct:j.liftPct,lugsRemoved:j.lugsRemoved,scanned:j.scanned,fixed:j.fixed,psi:j.psi,penalties:j.penalties,repPenalties:j.repPenalties,penaltyLog:j.penaltyLog}};
 });
 expect(expected.plugs).toBe(fixture.plugs-1);
 expect(expected.activeJob.penalties).toBe(10);
 const durable=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(durable.payload).toMatchObject(expected);
 expect(durable.dirty).toBe(true);
 expect(remote.get(key).payload.activeJob).toBeNull();
 const remaining=durable.payload.activeJob.timeLeft;
 // Reinstall the exact pre-exit checkpoint before any application code runs.
 // This deliberately excludes any later lifecycle writes from the recovery input.
 await page.addInitScript(({key,record})=>localStorage.setItem(key,JSON.stringify(record)),{key:localKey,record:durable});
 release();
 await expect.poll(()=>remote.get(key).payload.activeJob?.id).toBe(fixture.id);
 await page.reload();
 await verify(expected);
 await page.evaluate(()=>toggleDrawer(true));
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await expect(page.locator("#cloud-user-email")).toHaveText("a@example.invalid");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 await page.locator("#nav-bay").click();
 await expect(page.locator("#page-bay")).toBeVisible();
 expect(await page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThanOrEqual(remaining);
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(errors).toEqual([]);
});

test("interrupted vehicle release restores final repair and pays exactly once",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 const click=async action=>page.locator('button[onclick="'+action+'"]').click();
 await click("pumpJack()");
 await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.penalties)).toBe(10);
 await click("setCones()");
 await click("setChocks()");
 for(let i=0;i<10&&await page.evaluate(()=>state.activeJob.step===1);i++)await click("pumpJack()");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(2);
 await expect.poll(()=>page.evaluate(()=>state.activeJob.timeLeft)).toBeLessThan(120);
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await page.evaluate(()=>{for(let i=1;i<=5;i++)tapLug(i);});
 await click("runScan()");
 await click("performRepair('plug')");
 expect(await page.evaluate(()=>state.activeJob.step)).toBe(4);
 await page.evaluate(()=>{applyPsiTick(state.activeJob.veh.targetPsi-state.activeJob.psi);lockPsi();for(const id of [1,3,5,2,4])tapLug(id);});
 const beforeRelease=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 expect(beforeRelease.activeJob.torqueIdx).toBe(5);
 // Capture the real release checkpoint while suppressing only its delayed completion callback.
 const durable=await page.evaluate(k=>{
 const original=window.setTimeout;
 window.setTimeout=(fn,ms,...args)=>ms===350?0:original(fn,ms,...args);
 try{lowerJackAndFinish();return JSON.parse(localStorage.getItem(k));}finally{window.setTimeout=original;}
 },localKey);
 expect(durable.payload.activeJob.jackLowered).toBe(true);
 expect(durable.payload.cash).toBe(beforeRelease.cash);
 expect(durable.payload.jobsCompleted).toBe(beforeRelease.jobsCompleted);
 expect(durable.payload.plugs).toBe(fixture.plugs-1);
 await page.addInitScript(({key,record})=>{if(!sessionStorage.getItem("release-checkpoint-injected")){localStorage.setItem(key,JSON.stringify(record));sessionStorage.setItem("release-checkpoint-injected","1");}},{key:localKey,record:durable});
 release();
 await expect.poll(()=>remote.get(key).payload.activeJob?.id).toBe(fixture.id);
 await page.reload();
 await verify({cash:beforeRelease.cash,jobsCompleted:beforeRelease.jobsCompleted,plugs:fixture.plugs-1,activeJob:{id:fixture.id,step:5,torqueIdx:5,fixed:true,jackLowered:false}});
 await page.locator("#nav-bay").click();
 const payout=await page.evaluate(()=>{const j=state.activeJob;return Math.max(0,j.pay*(Number.isFinite(j.surgeMultiplier)?j.surgeMultiplier:1)+(j.timeLeft>=Math.round(j.timeLimit*.45)?Math.round(j.pay*.08):0)-j.penalties-getFleetOverheadFee(j));});
 await click("lowerJackAndFinish()");
 await expect.poll(()=>page.evaluate(()=>state.activeJob)).toBeNull();
 const expected={cash:beforeRelease.cash+payout,jobsCompleted:beforeRelease.jobsCompleted+1,plugs:fixture.plugs-1,activeJob:null};
 await verify(expected);
 await page.evaluate(()=>completeJob());
 await verify(expected);
 await expect.poll(()=>remote.get(key).payload).toMatchObject(expected);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await page.reload();
 await verify(expected);
 await page.evaluate(()=>completeJob());
 await verify(expected);
 expect(errors).toEqual([]);
});

test("rapid repair actions persist latest state while cloud upload is blocked",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 // Run consecutive repair mutations in one browser task, with no cloud acknowledgement.
 const expected=await page.evaluate(()=>{
 pumpJack();pumpJack();setCones();setChocks();
 for(let i=0;i<10&&state.activeJob.step===1;i++)pumpJack();
 for(let i=1;i<=5;i++)tapLug(i);
 runScan();runScan();performRepair('plug');performRepair('plug');
 applyPsiTick(state.activeJob.veh.targetPsi-state.activeJob.psi);
 lockPsi();for(const id of [1,3,5,2,4])tapLug(id);
 return window.DelWinGameLifecycle.snapshot();
 });
 expect(expected.activeJob.step).toBe(5);
 expect(expected.activeJob.torqueIdx).toBe(5);
 expect(expected.activeJob.penalties).toBe(10);
 expect(expected.plugs).toBe(fixture.plugs-1);
 expect(expected.cash).toBe(before.cash);
 expect(expected.jobsCompleted).toBe(before.jobsCompleted);
 const durable=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(durable.payload).toEqual(expected);
 expect(durable.dirty).toBe(true);
 expect(remote.get(key).payload.activeJob).toBeNull();
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 release();
 const stable={cash:expected.cash,tokens:expected.tokens,parts:expected.parts,plugs:expected.plugs,jobsCompleted:expected.jobsCompleted,activeJob:{id:fixture.id,step:5,torqueIdx:5,fixed:true,psi:expected.activeJob.psi,penalties:10,penaltyLog:expected.activeJob.penaltyLog}};
 await expect.poll(()=>remote.get(key).payload).toMatchObject(stable);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 await verify(stable);
 await expect(page.locator("#page-bay")).toBeVisible();
 await page.reload();
 await verify(stable);
 expect(errors).toEqual([]);
});

test("account transitions isolate active repair and guest careers during delayed sync",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{sessionStorage.removeItem("test-refresh-auth");a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>{if(!sessionStorage.getItem("transition-guest-seeded")){localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r));sessionStorage.setItem("transition-guest-seeded","1");}},guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(uid==="A"&&remote.get("users/A/saves/current").payload.activeJob?{cash:values.A.cash}:values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 const before=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 const fixture=await page.evaluate(()=>{
 const j=state.jobs[0];
 Object.assign(j,{veh:VEHICLES[0],dmg:DAMAGES[0],weather:WEATHER_CONDITIONS[0],isRusted:false,hasWheelLock:false,vip:false,timeLimit:120,pay:200,baseRep:24});
 state.plugs=Math.max(1,state.plugs);
 return {id:j.id,plugs:state.plugs};
 });
 hold=true;
 await page.evaluate(id=>acceptJob(id),fixture.id);
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect.poll(()=>held).toBe(true);
 // Run consecutive repair mutations in one browser task, with no cloud acknowledgement.
 const expected=await page.evaluate(()=>{
 pumpJack();pumpJack();setCones();setChocks();
 for(let i=0;i<10&&state.activeJob.step===1;i++)pumpJack();
 for(let i=1;i<=5;i++)tapLug(i);
 runScan();runScan();performRepair('plug');performRepair('plug');
 applyPsiTick(state.activeJob.veh.targetPsi-state.activeJob.psi);
 lockPsi();for(const id of [1,3,5,2,4])tapLug(id);
 return window.DelWinGameLifecycle.snapshot();
 });
 expect(expected.activeJob.step).toBe(5);
 expect(expected.activeJob.torqueIdx).toBe(5);
 expect(expected.activeJob.penalties).toBe(10);
 expect(expected.plugs).toBe(fixture.plugs-1);
 expect(expected.cash).toBe(before.cash);
 expect(expected.jobsCompleted).toBe(before.jobsCompleted);
 const durable=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),localKey);
 expect(durable.payload).toEqual(expected);
 expect(durable.dirty).toBe(true);
 expect(remote.get(key).payload.activeJob).toBeNull();
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const stable={cash:expected.cash,tokens:expected.tokens,parts:expected.parts,plugs:expected.plugs,jobsCompleted:expected.jobsCompleted,activeJob:{id:fixture.id,step:5,torqueIdx:5,fixed:true,psi:expected.activeJob.psi,penalties:10}};
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-signout").click();
 release();
 await verify({cash:guest.payload.cash,activeJob:null,jobsCompleted:guest.payload.jobsCompleted});
 await page.evaluate(()=>toggleDrawer(true));
 await expect(page.locator("#cloud-signin")).toBeVisible();
 await expect.poll(()=>remote.get(key).payload).toMatchObject(stable);
 const savedA=structuredClone(remote.get(key));
 await login("B");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 await verify({...values.B,activeJob:null});
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:account:B")).dirty)).toBe(false);
 expect(remote.get(key)).toEqual(savedA);
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-signout").click();
 await verify({cash:guest.payload.cash,activeJob:null,jobsCompleted:guest.payload.jobsCompleted});
 await login("A");
 await verify(stable);
 await page.evaluate(()=>toggleDrawer(false));
 await page.locator("#nav-bay").click();
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 expect(remote.get("users/B/saves/current").payload).toMatchObject({...values.B,activeJob:null});
 expect(errors).toEqual([]);
});

test("testing guest ignores existing career and independent writer lock",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=(config,name)=>{if(config.projectId!=="delwin-save-testing"||name!=="delwin-save-testing")throw Error("Wrong Firebase identity");return {};};':url.endsWith("firebase-auth.js")?'export const getAuth=()=>({currentUser:null});export const onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(null));return ()=>{};};':'export const getFirestore=()=>({});';
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.addInitScript(()=>{
 localStorage.setItem("delwin_v4_save",JSON.stringify({cash:99999}));
 localStorage.setItem("delwin_career_v2:guest","existing-guest");
 localStorage.setItem("delwin_career_v2:account:A","existing-account");
 localStorage.setItem("delwin_active_save_tab_v1",JSON.stringify({id:"existing",expiresAt:Date.now()+60000}));
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(page.locator("#page-bay")).toBeVisible();
 await page.evaluate(()=>navigator.locks.request("delwin-mobile-game-career-writer",{ifAvailable:true},lock=>{if(!lock)throw Error("Existing lock blocked");}));
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload.cash)).toBe(140);
 expect(await page.evaluate(()=>[localStorage.getItem("delwin_v4_save"),localStorage.getItem("delwin_career_v2:guest"),localStorage.getItem("delwin_career_v2:account:A")])).toEqual([JSON.stringify({cash:99999}),"existing-guest","existing-account"]);
 expect(errors).toEqual([]);
});

test("restocking unlocks existing dispatch cards and saves exact inventory",async({page})=>{
 const remote=new Map(),errors=[];let hold=false,held=false,release,loseAck=false,lost=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await page.exposeBinding("testCloudWrite",async(_,k,v)=>{if(hold){hold=false;held=true;await new Promise(resolve=>{release=resolve;});}remote.set(k,structuredClone(v));if(loseAck){loseAck=false;lost=true;throw Error("simulated lost acknowledgement");}});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:JSON.parse(sessionStorage.getItem("test-refresh-auth")||"null")},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 export const signInWithEmailAndPassword=async(a,email)=>{a.currentUser={uid:email.startsWith("a@")?"A":"B",email};sessionStorage.setItem("test-refresh-auth",JSON.stringify(a.currentUser));listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const signOut=async a=>{sessionStorage.removeItem("test-refresh-auth");a.currentUser=null;listeners.forEach(cb=>cb(null));};
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await page.goto("http://127.0.0.1:8765/index.html");
 await expect(page.locator("#page-bay")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,{cash:165,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 const values={A:{cash:875,tokens:14,parts:3,jobsCompleted:9,stdTires:0},B:{cash:420,tokens:10,parts:1,jobsCompleted:4}};
 for(const uid of ["A","B"])remote.set("users/"+uid+"/saves/current",{schemaVersion:1,revision:4,checkpointId:"seed-"+uid,sessionId:"old-"+uid,deviceId:"old-device",updatedAt:1,payload:{...structuredClone(guest.payload),...values[uid]}});
 await page.addInitScript(r=>{if(!sessionStorage.getItem("transition-guest-seeded")){localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r));sessionStorage.setItem("transition-guest-seeded","1");}},guest);
 await page.reload();
 await expect(page.locator("#page-dispatch")).toBeVisible();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden();
 async function verify(expected){
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect.poll(()=>page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 }
 async function login(uid){
 await page.evaluate(()=>toggleDrawer(true));
 await page.locator("#cloud-email").fill(uid.toLowerCase()+"@example.invalid");
 await page.locator("#cloud-password").fill("test-password");
 await page.locator("#cloud-signin").click();
 await expect(page.locator("#cloud-signed-in")).toBeVisible();
 await verify(uid==="A"&&remote.get("users/A/saves/current").payload.activeJob?{cash:values.A.cash}:values[uid]);
 }
 await login("A");
 await page.evaluate(()=>toggleDrawer(false));
 await expect(page.locator("#drawer-backdrop")).toBeHidden();
 const key="users/A/saves/current",localKey="delwin_save_testing:delwin_career_v2:account:A";
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);

 const fixture=await page.evaluate(()=>{
   state.plugs=0;state.stdTires=0;state.hdTires=0;
   const seed=state.jobs[0];
   const light=VEHICLES.find(v=>!v.heavy),heavy=VEHICLES.find(v=>v.heavy);
   const plug=DAMAGES.find(d=>d.action==="plug"),swap=DAMAGES.find(d=>d.action==="swap");
   state.jobs=[{...seed,id:"stock-plug",veh:light,dmg:plug,vip:false},{...seed,id:"stock-std",veh:light,dmg:swap,vip:false},{...seed,id:"stock-hd",veh:heavy,dmg:swap,vip:false}];
   updateHUD();renderJobs();
   return {jobs:structuredClone(state.jobs),cash:state.cash,pricing:getStockPricing()};
 });
 let cash=fixture.cash;
 for(const [type,field,cost,qty] of [["std","stdTires",fixture.pricing.stdCost,1],["hd","hdTires",fixture.pricing.hdCost,1],["plug","plugs",fixture.pricing.plugPackCost,fixture.pricing.plugPackQty]]){
   const btn=page.locator('#job-list button[onclick="acceptJob(\'stock-'+type+'\')"]');
   await expect(btn).toBeDisabled();
   await page.locator('#delwin-stock-grid button[onclick="buyStock(\''+type+'\')"]').click();
   await expect(btn).toBeEnabled();
   cash-=cost;
   const expected=await page.evaluate(()=>window.DelWinGameLifecycle.snapshot());
   expect(expected.cash).toBe(cash);
   expect(expected[field]).toBe(qty);
   expect(expected.jobs).toEqual(fixture.jobs);
   expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).payload,localKey)).toMatchObject({cash,[field]:qty,jobs:fixture.jobs});
   await expect.poll(()=>remote.get(key).payload).toMatchObject({cash,[field]:qty,jobs:fixture.jobs});
   await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).dirty,localKey)).toBe(false);
 }
 expect(errors).toEqual([]);
});

test("fresh guest training disappears when established account signs in",async({browser})=>{
 const remote=new Map(),errors=[];
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try {
 for(const context of contexts){
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?`
 const auth={currentUser:null},listeners=[];
 export const getAuth=()=>auth;
 export const onAuthStateChanged=(a,cb)=>{listeners.push(cb);queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
 const login=async(a,email)=>{a.currentUser={uid:"cross-device-A",email};listeners.forEach(cb=>cb(a.currentUser));return {user:a.currentUser};};
 export const createUserWithEmailAndPassword=login;
 export const signInWithEmailAndPassword=login;
 `:`
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 const snapshot=async k=>{const v=await window.testCloudRead(k);return {exists:()=>v!==null,data:()=>v,metadata:{}};};
 export const getDocFromServer=snapshot;
 export const runTransaction=async(_,fn)=>{let write;const result=await fn({get:snapshot,set:(k,v)=>{write=[k,v];}});if(write)await window.testCloudWrite(...write);return result;};
 export const serverTimestamp=()=>Date.now();
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 await context.exposeBinding("testCloudRead",(_,k)=>remote.get(k)??null);
 await context.exposeBinding("testCloudWrite",(_,k,v)=>{remote.set(k,structuredClone(v));});
 }
 const a=await contexts[0].newPage(),b=await contexts[1].newPage();
 for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
 async function start(p,values){
 await p.goto("http://127.0.0.1:8765/index.html");
 await expect(p.locator("#page-bay")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 const record=await p.evaluate(values=>{const r=JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest"));Object.assign(r.payload,values,{tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;},values);
 await p.addInitScript(r=>localStorage.setItem("delwin_save_testing:delwin_career_v2:guest",JSON.stringify(r)),record);
 await p.reload();
 await expect(p.locator("#page-dispatch")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden();
 }
 async function login(p,id){
 await p.evaluate(()=>toggleDrawer(true));
 await p.locator("#cloud-email").fill("cross-device@example.invalid");
 await p.locator("#cloud-password").fill("test-password");
 await p.locator(id).click();
 await expect(p.locator("#cloud-signed-in")).toBeVisible();
 await expect(p.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 }
 const expected={cash:875,tokens:14,parts:3,jobsCompleted:9};
 await start(a,expected);
 await login(a,"#cloud-create");
 const key="users/cross-device-A/saves/current";
 await expect.poll(()=>remote.get(key)?.payload).toMatchObject(expected);
 // Close the first device after its confirmed backup.
 await contexts[0].close();
 await b.goto("http://127.0.0.1:8765/index.html");
 await expect(b.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(b.locator("#page-bay")).toBeVisible();
 await expect(b.locator("#tut-coach-box")).toBeVisible();
 const guestBefore=await b.evaluate(()=>window.DelWinGameLifecycle.snapshot());
 expect(guestBefore.tutorialDone).toBe(false);
 expect(guestBefore.activeJob.isTutorial).toBe(true);
 expect(await b.evaluate(()=>localStorage.getItem("delwin_save_testing:delwin_career_v2:account:cross-device-A"))).toBeNull();
 await login(b,"#cloud-signin");
 await expect.poll(()=>b.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(await b.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:account:cross-device-A")).payload)).toMatchObject(expected);
 expect(await b.evaluate(()=>JSON.parse(localStorage.getItem("delwin_save_testing:delwin_career_v2:guest")).payload)).toMatchObject({cash:guestBefore.cash,tokens:guestBefore.tokens,tutorialDone:false});
 expect(await b.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject({tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null,tokens:14});
 await expect(b.locator("#page-dispatch")).toBeVisible({timeout:5000});
 await expect(b.locator("#tut-coach-box")).toBeHidden();
 await b.evaluate(()=>goPage("bay"));
 await expect(b.locator("#bay-empty")).toBeVisible();
 await expect(b.locator("#bay-active")).toBeHidden();
 expect(await b.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject({tokens:14,activeJob:null});
 expect(remote.get(key).payload).toMatchObject(expected);
 expect(errors).toEqual([]);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});


for(const integration of [false,true])test(integration?"staging recovery downloads the untouched local checkpoint":"D4 recovery displays error code even when diagnostic cloud read stalls",async({page})=>{
 let reads=0;
 await page.exposeBinding("diagnosticRead",async()=>{if(++reads>1)return new Promise(()=>{});return {schemaVersion:1,revision:4,checkpointId:"remote",sessionId:"other",deviceId:"other",payload:{cash:900,tokens:20,parts:0,jobsCompleted:3}};});
 await page.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
 const url=route.request().url();
 const body=url.endsWith("firebase-app.js")?'export const initializeApp=()=>({});':url.endsWith("firebase-auth.js")?'const auth={currentUser:{uid:"A",email:"a@example.invalid"}};export const connectAuthEmulator=()=>{};export const getAuth=()=>auth;export const onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(a.currentUser));return ()=>{};};':`
 export const connectFirestoreEmulator=()=>{};
 export const getFirestore=()=>({});
 export const doc=(_,...p)=>p.join("/");
 export const getDocFromServer=async()=>{const v=await window.diagnosticRead();return {exists:()=>true,data:()=>v,metadata:{}};};
 export const runTransaction=async()=>{throw Error("Unexpected write");};
 export const serverTimestamp=()=>1;
 `;
 await route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body});
 });
 const key=(integration?"":"delwin_save_testing:")+"delwin_career_v2:account:A";
 const payload={cash:140,tokens:20,parts:0,jobsCompleted:0};
 const record={version:2,uid:"A",payload,baseRevision:1,checkpointId:"local",dirty:true,
   pendingUpload:{baseRevision:1,checkpointId:"queued",payload}};
 await page.addInitScript(([key,record])=>localStorage.setItem(key,JSON.stringify(record)),[key,record]);
 await page.goto("http://127.0.0.1:8765/index.html"+(integration?"?integration=emulator":""));
 await expect(page.locator("#delwin-startup-overlay")).toContainText("TEST BUILD D4");
 await expect(page.locator("#delwin-save-diagnostic")).toBeVisible();
 await expect(page.locator("#delwin-save-diagnostic")).toContainText("Code: save/diverged");
 await expect(page.getByRole("button",{name:"CONTINUE ON THIS DEVICE"})).toBeVisible();
 const exportButton=page.getByRole("button",{name:"DOWNLOAD DEVICE SAVE"});
 if(integration){
   const [download]=await Promise.all([page.waitForEvent("download"),exportButton.click()]);
   const {readFile}=await import("node:fs/promises");
   expect(download.suggestedFilename()).toBe("delwin-device-save.json");
   expect(JSON.parse(await readFile(await download.path(),"utf8"))).toEqual({format:"delwin-career-recovery",version:1,career:record});
 }else{
   await expect(exportButton).toBeHidden();
 }
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)).toEqual(record);
});
