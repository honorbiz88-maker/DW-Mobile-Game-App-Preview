// Startup gate: dependencies are injected; no automatic gameplay side effects.
export function createStartupGate({prepareServices, identify, resolveCareer, initialize, view, stop}) {
  let pending=null, phase="idle";
  function start() {
    if(pending) return pending;
    if(phase==="ready") return Promise.resolve(true);
    pending=Promise.resolve().then(async()=>{
      try {
        phase="services"; view.show("Preparing game services…");
        await stop();
        await prepareServices();
        phase="identity"; view.show("Identifying player…");
        const identity=await identify();
        if(identity===undefined) throw new Error("Player identity unresolved");
        phase="career"; view.show("Preparing your career…");
        const career=await resolveCareer(identity);
        if(!career || typeof career!=="object") throw new Error("Career unavailable");
        phase="gameplay"; view.show("Getting you ready for the road…");
        await initialize(identity,career);
        view.hide(); phase="ready";
        return true;
      } catch(error) {
        phase="error";
        await stop();
        view.error("Unable to prepare your career. Please retry.",start);
        return false;
      } finally {pending=null;}
    });
    return pending;
  }
  return Object.freeze({start,status:()=>phase});
}
// Create a full-screen, accessible overlay only when explicitly mounted.
export function createLoadingView(document,{livePreview=false}={}) {
  const overlay=document.getElementById("delwin-startup-overlay") || document.createElement("section");
  overlay.replaceChildren();
  overlay.setAttribute("role","dialog");
  overlay.setAttribute("aria-modal","true");
  overlay.setAttribute("aria-label","DelWin loading");
  overlay.style.cssText="position:fixed;inset:0;z-index:100000;background:#101719;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;font-family:system-ui,sans-serif";
  const heading=document.createElement("h1");heading.textContent="DELWIN";heading.style.color="#e9b85c";
  const subtitle=document.createElement("p");subtitle.textContent=livePreview?"MOBILE TIRE & ROADSIDE":"MOBILE TIRE & ROADSIDE · TEST BUILD D4";
  const status=document.createElement("p");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  const retry=document.createElement("button");retry.textContent="RETRY";retry.type="button";retry.style.cssText="padding:14px 32px;font-weight:bold";
  const exit=document.createElement("button");exit.type="button";exit.textContent="SIGN OUT";exit.style.cssText="padding:14px 32px;font-weight:bold";exit.hidden=true;
  const exportButton=document.createElement("button");
  exportButton.type="button";exportButton.textContent="DOWNLOAD DEVICE SAVE";exportButton.hidden=true;
  const exportStatus=document.createElement("p");exportStatus.setAttribute("role","status");exportStatus.hidden=true;
  const spinner=document.createElement("span");
  spinner.setAttribute("aria-hidden","true");
  spinner.style.cssText="width:36px;height:36px;border:4px solid #354247;border-top-color:#e9b85c;border-radius:50%;animation:delwin-loading-spin 1s linear infinite";
  const diagnostic=document.createElement("p");diagnostic.id="delwin-save-diagnostic";diagnostic.hidden=true;diagnostic.style.cssText="font-size:12px;line-height:1.4;overflow-wrap:anywhere;max-width:100%;margin:0";
  overlay.append(heading,subtitle,spinner,status,diagnostic,retry,exit,exportButton,exportStatus);
  let blocked=[];
  function mount() {
    if(!overlay.isConnected || overlay.hidden) {
      blocked=Array.from(document.body.children).filter(el=>el!==overlay && !el.inert && !["SCRIPT","STYLE"].includes(el.tagName));
      blocked.forEach(el=>{el.inert=true;});
      overlay.hidden=false;
      overlay.style.display="flex";
      document.body.append(overlay);
    }
  }
  return Object.freeze({
    diagnostic(message){if(overlay.isConnected&&!retry.hidden){diagnostic.textContent=message;diagnostic.hidden=false;}},
    show(message){exportButton.hidden=true;exportButton.onclick=null;exportStatus.hidden=true;diagnostic.hidden=true;diagnostic.textContent="";mount();spinner.hidden=false;status.textContent=message;retry.hidden=true;retry.onclick=null;exit.hidden=true;exit.onclick=null;},
    error(message,action,options={}){
      exportStatus.hidden=true;
      exportButton.hidden=!options.exportRecovery;
      exportButton.onclick=options.exportRecovery?()=>{
        try{exportStatus.textContent=options.exportRecovery()?"Recovery download requested.":"No device save is available for this account.";}
        catch{exportStatus.textContent="Unable to download your device save.";}
        exportStatus.hidden=false;
      }:null;
      diagnostic.hidden=true;diagnostic.textContent="";mount();spinner.hidden=true;status.textContent=message;retry.hidden=false;retry.textContent=options.label||"RETRY";exit.hidden=!options.exit;exit.onclick=options.exit?()=>{exit.disabled=true;Promise.resolve().then(options.exit).catch(()=>{}).finally(()=>{exit.disabled=false;});}:null;retry.onclick=()=>{retry.disabled=true;Promise.resolve().then(action).catch(()=>{}).finally(()=>{retry.disabled=false;});};retry.focus();},
    hide(){overlay.remove();blocked.forEach(el=>{el.inert=false;});blocked=[];}
  });
}
