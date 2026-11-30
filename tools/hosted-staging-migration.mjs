import {chromium} from 'playwright';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const url='https://honorbiz88-maker.github.io/DW-Mobile-Game-App-Preview/preview-staging/';
const prefix='delwin_preview_staging:';
const browser=await chromium.launch({args:['--no-sandbox']});
async function open(seed={}){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 await page.addInitScript(seed=>{for(const [k,v] of Object.entries(seed))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);},seed);
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('#delwin-startup-overlay').waitFor({state:'hidden',timeout:30000});
 return {context,page};
}
const email='browser-migration-'+randomUUID()+'@example.invalid', password=randomUUID();
async function auth(page,operation){
 await page.getByRole('button',{name:'☰',exact:true}).click();
 await page.locator('#cloud-email').fill(email);
 await page.locator('#cloud-password').fill(password);
 await page.locator('#cloud-'+operation).click();
 await page.locator('#cloud-signed-in:not([hidden])').waitFor({state:'attached',timeout:25000});
 await page.locator('#delwin-startup-overlay').waitFor({state:'hidden',timeout:25000});
}
try{
 const first=await open();
 const starter=await first.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).payload,prefix+'delwin_career_v2:guest');
 await first.context.close();
 const legacy={...starter,cash:195};
 const setup=await open({[prefix+'delwin_v4_save']:JSON.stringify(legacy)});
 assert.equal(await setup.page.evaluate(()=>window.DelWinGameLifecycle.snapshot().cash),195);
 assert.equal(await setup.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).cash,prefix+'delwin_v4_save'),195);
 await auth(setup.page,'create');
 const findRecord=(prefix)=>Object.keys(localStorage).filter(k=>k.startsWith(prefix+'delwin_career_v2:account:')&&!k.includes(':legacy-backup')).map(k=>JSON.parse(localStorage.getItem(k))).find(r=>r?.uid&&!r.dirty&&r.baseRevision>=1);
 await setup.page.waitForFunction(findRecord,prefix,{timeout:25000});
 const baseline=await setup.page.evaluate(findRecord,prefix);
 assert.equal(baseline.payload.cash,195);
 await setup.context.close();
 const pending={...baseline.payload,cash:245};
 const seed={
  [prefix+'delwin_cloud_owner_uid']:baseline.uid,
  [prefix+'delwin_v4_save']:JSON.stringify(baseline.payload),
  [prefix+'delwin_cloud_revision']:String(baseline.baseRevision),
  [prefix+'delwin_cloud_synced_snapshot']:JSON.stringify(baseline.payload),
  [prefix+'delwin_cloud_pending_outbox_v1']:JSON.stringify({uid:baseline.uid,payload:pending})
 };
 const upgrade=await open(seed);
 await auth(upgrade.page,'signin');
 assert.equal(await upgrade.page.evaluate(()=>window.DelWinGameLifecycle.snapshot().cash),245);
 const accountKey=prefix+'delwin_career_v2:account:'+encodeURIComponent(baseline.uid);
 await upgrade.page.waitForFunction(key=>{const r=JSON.parse(localStorage.getItem(key));return r?.payload.cash===245&&!r.dirty;},accountKey,{timeout:25000});
 assert.equal(await upgrade.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).payload.cash,prefix+'delwin_cloud_pending_outbox_v1'),245);
 await upgrade.context.close();
 const fresh=await open();
 await auth(fresh.page,'signin');
 assert.equal(await fresh.page.evaluate(()=>window.DelWinGameLifecycle.snapshot().cash),245);
 console.log('PASS hosted browser: legacy guest migrated, preserved legacy source, pending legacy account save backed up, fresh browser restored it');
}finally{await browser.close();}
