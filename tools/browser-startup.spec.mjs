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
