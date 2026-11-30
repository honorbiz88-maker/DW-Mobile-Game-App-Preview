import {readFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";

test("Preview root preserves the default Auth app, legacy guest save and writer lock",async({context,page})=>{
 const root="https://honorbiz88-maker.github.io/DW-Mobile-Game-App-Preview/";
 let app;
 await context.exposeBinding("recordFirebaseApp",(_,project,name)=>{app={project,name};});
 await context.route(root+"**",async route=>{
   const path=new URL(route.request().url()).pathname.slice(new URL(root).pathname.length)||"index.html";
   if(!/^[\w-]+\.(?:html|css|m?js)$/.test(path)){await route.abort();return;}
   const body=await readFile(new URL("../"+path,import.meta.url));
   const contentType=path.endsWith(".html")?"text/html":path.endsWith(".css")?"text/css":"application/javascript";
   await route.fulfill({body,contentType});
 });
 await context.route("https://www.gstatic.com/firebasejs/13.4.0/**",async route=>{
   const url=route.request().url();
   const body=url.endsWith("firebase-app.js")?'export function initializeApp(config,name){void window.recordFirebaseApp(config.projectId,name??null);return {};}'
    :url.endsWith("firebase-auth.js")?'export const getAuth=()=>({currentUser:null});export const onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(null));return ()=>{};};'
    :'export const getFirestore=()=>({});export const doc=()=>({});export const getDocFromServer=()=>{throw Error("Unexpected cloud read");};export const runTransaction=()=>{throw Error("Unexpected cloud write");};export const serverTimestamp=()=>0;';
   await route.fulfill({body,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});
 });
 await page.goto(root);
 await expect.poll(()=>app).toEqual({project:"delwin-mobile-game-overhaul",name:null});
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem("delwin_career_v2:guest"))).not.toBeNull();
 const starter=await page.evaluate(()=>JSON.parse(localStorage.getItem("delwin_career_v2:guest")).payload);
 await page.close();
 await context.addInitScript(({root,starter})=>{
   if(!location.href.startsWith(root)||localStorage.getItem("delwin_v4_save"))return;
   localStorage.removeItem("delwin_career_v2:guest");
   localStorage.setItem("delwin_v4_save",JSON.stringify({...starter,cash:333}));
 },{root,starter});
 const migrated=await context.newPage();
 await migrated.goto(root);
 await expect.poll(()=>migrated.evaluate(()=>window.DelWinGameLifecycle.snapshot().cash)).toBe(333);
 expect(await migrated.evaluate(()=>JSON.parse(localStorage.getItem("delwin_v4_save")).cash)).toBe(333);
 const second=await context.newPage();
 await second.goto(root);
 await expect(second.locator("#save-tab-lock")).toBeVisible();
 await expect(second.locator("#save-tab-lock-title")).toHaveText("Career already open");
});
