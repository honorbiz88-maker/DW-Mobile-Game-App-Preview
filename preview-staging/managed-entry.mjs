import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import * as authSDK from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import * as firestoreSDK from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {createManagedRuntime} from "./managed-runtime.mjs?v=preview-staging-1";
import {createLoadingView} from "./startup-gate.mjs?v=preview-staging-1";
const firebaseConfig = {
  apiKey: "AIzaSyAFg1GZYW36HHjHL0DsMFygW0082nCecJw",
  authDomain: "delwin-preview-staging.firebaseapp.com",
  projectId: "delwin-preview-staging",
  storageBucket: "delwin-preview-staging.firebasestorage.app",
  messagingSenderId: "476418046162",
  appId: "1:476418046162:web:e9cfc0e3058a243e17150b"
};
const prefix="delwin_preview_staging:";
const testStorage={
 getItem:key=>localStorage.getItem(prefix+key),
 setItem:(key,value)=>localStorage.setItem(prefix+key,value),
 removeItem:key=>localStorage.removeItem(prefix+key)
};
const integration = location.hostname === "127.0.0.1"
 && new URLSearchParams(location.search).get("integration") === "emulator";
const app=integration
 ? initializeApp({apiKey:"demo-delwin",projectId:"demo-delwin-rules"})
 : initializeApp(firebaseConfig,"delwin-preview-staging");
const auth=authSDK.getAuth(app),db=firestoreSDK.getFirestore(app);
if(integration){
 authSDK.connectAuthEmulator(auth,"http://127.0.0.1:9099");
 firestoreSDK.connectFirestoreEmulator(db,"127.0.0.1",8080);
}
const view=createLoadingView(document);
const el=id=>document.getElementById(id);
const newId=()=>crypto.randomUUID();
const status=(message)=>{el("cloud-account-status").textContent=message;};
const refresh=()=>{
 const user=auth.currentUser;
 el("cloud-signed-out").hidden=!!user;
 el("cloud-signed-in").hidden=!user;
 el("cloud-user-email").textContent=user?.email||"";
};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
function downloadRecovery(backup){
 const url=URL.createObjectURL(new Blob([backup],{type:"application/json"}));
 const link=document.createElement("a");
 link.href=url;link.download="delwin-device-save.json";
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const runtime=createManagedRuntime({auth,db,sdk:{...authSDK,...firestoreSDK},storage:integration?localStorage:testStorage,game:window.DelWinGameLifecycle,events:window,view,newId,deviceId:newId(),isWriter:()=>window.__delwinWriterTab===true,
 validPayload:p=>!!p&&typeof p==="object"&&!Array.isArray(p)&&["cash","tokens","parts","jobsCompleted"].every(k=>Number.isFinite(p[k])&&p[k]>=0),
 onRecoveryExport:downloadRecovery,
 equalPayload:(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b)),
 onStatus:(s)=>status(({pending:"Saved on device · backup pending",syncing:"Backing up career…",synced:"Career backed up",error:"Career protected · retry required"})[s]||s)});
let busy=false;
const credentials=()=>({email:el("cloud-email").value.trim(),password:el("cloud-password").value});
function bind(id,action){el(id)?.addEventListener("click",async()=>{if(busy)return;busy=true;try{await action();refresh();}catch(e){status(e.message||"Account operation failed");}finally{busy=false;}});}
bind("cloud-create",()=>runtime.register(credentials()));
bind("cloud-signin",()=>runtime.signIn(credentials()));
bind("cloud-signout",()=>runtime.signOut());
bind("cloud-reset",async()=>{await runtime.reset(credentials().email);status("Password reset email requested.");});
el("cloud-diagnose")?.remove();
window.DelWinCloud=Object.freeze({hasAccount:()=>!!auth.currentUser,signOut:runtime.signOut,reportLocalSaveError:()=>{status("Device save failed. Progress is not confirmed.");view.error("Device save failed. Keep this page open and retry.",runtime.retry);}});
authSDK.onAuthStateChanged(auth,refresh);
view.show("Waiting for career access…");
let started=false;
function start(){if(started||window.__delwinWriterTab!==true)return;started=true;void runtime.start();}
window.addEventListener("delwin-save-writer-ready",start);
start();
