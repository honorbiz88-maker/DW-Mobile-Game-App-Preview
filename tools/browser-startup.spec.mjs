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
 const career=await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_career_v2:guest")));
 expect(career.payload.cash).toBe(140);
 await page.reload();
 await expect(page.locator("#delwin-startup-overlay")).toBeHidden({timeout:15000});
 await expect(page.locator("#page-bay")).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_career_v2:guest")).payload.cash)).toBe(140);
 const completed=await page.evaluate(()=>{const record=JSON.parse(localStorage.getItem("delwin_career_v2:guest"));record.payload.tutorialDone=true;record.payload.firstDispatchBriefingSeen=true;record.payload.activeJob=null;return record;});
 await page.addInitScript(record=>{localStorage.setItem("delwin_career_v2:guest",JSON.stringify(record));},completed);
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
 const progressed=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem("delwin_career_v2:guest"));Object.assign(r.payload,{cash:475,tokens:11,parts:2,jobsCompleted:5,tutorialDone:true,firstDispatchBriefingSeen:true,activeJob:null});return r;});
 await page.addInitScript(record=>localStorage.setItem("delwin_career_v2:guest",JSON.stringify(record)),progressed);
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
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_career_v2:account:test-A")).payload)).toMatchObject(expected);
 expect(await page.evaluate(()=>window.DelWinGameLifecycle.snapshot())).toMatchObject(expected);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_career_v2:guest")).payload)).toMatchObject(expected);
 expect(errors).toEqual([]);
});
