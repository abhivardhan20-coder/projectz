/* Actual browser IndexedDB and session lifecycle checks; disposable origin. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.env.PZ_DIST??'dist'),renderer='webgl2',timeout=90000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs');
 const original=newGame([154,heightAt(154,125),125]),report={renderer,storage:{},cycles:[],errors:[],failed:[]};
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const ctx=await browser.newContext({viewport:{width:800,height:560}}),url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&dressing=off&infected=off&environment=off';
  const a=await ctx.newPage(),b=await ctx.newPage();
  for(const p of [a,b]){p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)report.failed.push(r.status()+' '+r.url());});await p.goto(url,{waitUntil:'domcontentloaded',timeout});}
  // Deliberately emulate the original version-one DB and raw legacy writes.
  const raw=(p,key,value,write=false)=>p.evaluate(({key,value,write})=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('projectz-hillview-alpha-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves',write?'readwrite':'readonly'),s=tx.objectStore('saves'),r=write?s.put(value,key):s.get(key);tx.oncomplete=()=>{db.close();resolve(r.result);};tx.onabort=()=>{db.close();reject(tx.error);};};
  }),{key,value,write});
  await raw(a,'current',original,true);assert.equal(await raw(a,'revision'),undefined);
  const open=p=>p.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');window.qaStore=createSaveStore();return qaStore.load();});
  assert.deepEqual(await open(a),original);assert.deepEqual(await open(b),original);
  const next=structuredClone(original);next.player.health=75;
  const write=(p,state)=>p.evaluate(async s=>{try{await qaStore.save(s);return {ok:true};}catch(e){return {ok:false,name:e.name,message:e.message};}},state);
  assert.deepEqual(await write(a,next),{ok:true});assert.equal((await write(b,original)).name,'SaveConflictError');assert.deepEqual(await raw(a,'current'),next);assert.deepEqual(await raw(a,'previous'),original);
  report.storage.staleTabRejected=true;
  const malformed={version:1,player:{}};await raw(a,'current',malformed,true);
  assert.deepEqual(await a.evaluate(()=>qaStore.load()),original);assert.equal(await a.evaluate(()=>qaStore.recovered),true);assert.deepEqual(await raw(a,'current'),malformed);
  // A synchronous quota exception after the backup put is queued must abort
  // the entire real IndexedDB readwrite transaction, not just the last put.
  await a.evaluate(()=>{const put=IDBObjectStore.prototype.put;window.restoreQaPut=()=>IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.put=function(value,key){if(key==='current')throw new DOMException('Injected quota exhaustion','QuotaExceededError');return put.call(this,value,key);};});
  const quota=await write(a,next);assert.equal(quota.name,'QuotaExceededError');await a.evaluate(()=>restoreQaPut());
  assert.deepEqual(await raw(a,'current'),malformed);assert.deepEqual(await raw(a,'previous'),original);assert.equal(await raw(a,'revision'),1);
  report.storage.quotaRollback=true;report.storage.recoveredWithoutRewrite=true;
  await a.evaluate(()=>qaStore.close());await b.evaluate(()=>qaStore.close());await b.close();await a.bringToFront();
  const diag=()=>a.evaluate(()=>window.hillviewEnvironmentDiagnostics());
  const start=async(selector)=>{await a.locator(selector).click({timeout});if(selector==='#new'){await a.locator('#new-game-confirmation').waitFor({state:'visible',timeout});await a.locator('#confirm-new-game').click({timeout});}await a.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await a.locator('#menu').isHidden(),await a.locator('#status').textContent());};
  const pause=async()=>{await a.keyboard.press('Escape');await a.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});};
  const menu=async(save)=>{if(!save)a.once('dialog',d=>d.accept());await a.getByRole('button',{name:save?'Save and return to main menu':'Return to main menu',exact:true}).click({timeout});await a.waitForFunction(()=>!document.querySelector('#menu').hidden&&!document.querySelector('#new').disabled,null,{timeout});const d=await diag();assert.equal(d.sessionActive,false);assert.equal(d.nativeLibrary,null);assert.deepEqual(d.activeSites,[]);return d.renderer;};
  const unrepaired=await Promise.all(['current','previous','revision'].map(key=>raw(a,key)));
  await a.locator('#continue').click({timeout});await a.locator('#save-recovery-confirmation').waitFor({state:'visible',timeout});assert.equal(await a.locator('#cancel-save-recovery').evaluate(n=>n===document.activeElement),true);await a.locator('#cancel-save-recovery').click({timeout});await a.waitForFunction(()=>!document.querySelector('#continue').disabled,null,{timeout});assert.deepEqual(await Promise.all(['current','previous','revision'].map(key=>raw(a,key))),unrepaired);assert.ok(await a.locator('#menu').isVisible());report.storage.recoveryCancelPreservesRecords=true;
  await a.locator('#continue').click({timeout});await a.locator('#save-recovery-confirmation').waitFor({state:'visible',timeout});await a.locator('#confirm-save-recovery').click({timeout});await a.waitForFunction(()=>document.querySelector('#menu').hidden&&!document.querySelector('#hud').hidden,null,{timeout});let d=await diag();assert.equal(d.persistence.autosave,false);assert.match(d.persistence.notice,/Recovered previous/);assert.deepEqual(await Promise.all(['current','previous','revision'].map(key=>raw(a,key))),unrepaired);
  await pause();const retired=await menu(true);assert.ok((await raw(a,'current')).player.health>99);assert.equal(await raw(a,'revision'),2);
  report.storage.manualRecovery=true;
  // Cancel a destructive new-game request; it must neither start nor write.
  const preserved=await Promise.all(['current','previous','revision'].map(key=>raw(a,key)));await a.locator('#new').click({timeout});await a.locator('#new-game-confirmation').waitFor({state:'visible',timeout});await a.locator('#cancel-new-game').click({timeout});await a.waitForFunction(()=>!document.querySelector('#new').disabled,null,{timeout});assert.equal(await a.locator('#menu').isHidden(),false);assert.equal(await raw(a,'revision'),2);assert.deepEqual(await Promise.all(['current','previous','revision'].map(key=>raw(a,key))),preserved);report.storage.cancelPreservesSave=true;
  const cycles=Number(process.env.PZ_SESSION_CYCLES??3);
  assert.ok(Number.isSafeInteger(cycles)&&cycles>=3&&cycles<=100);
  report.baselineRetired=retired;
  for(let i=0;i<cycles;i++){
   await start('#new');d=await diag();assert.equal(d.persistence.autosave,false);assert.equal(await raw(a,'revision'),2);assert.deepEqual(await Promise.all(['current','previous','revision'].map(key=>raw(a,key))),preserved);
   await a.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.length>0,null,{timeout});
   const before=(await diag()).renderer;
   await pause();const after=await menu(false);assert.equal(await raw(a,'revision'),2);report.cycles.push({before,after});
   console.log('Retired session',i+1,JSON.stringify({retired,after}));
  }
  for(const c of report.cycles){assert.ok(c.after.geometries<=retired.geometries+5,'retired geometry growth');assert.ok(c.after.textures<=retired.textures+5,'retired texture growth');}
  if(process.env.PZ_RELIABILITY_AUTOSAVE==='1'){
   await start('#continue');assert.equal((await diag()).persistence.autosave,true);
   const begin=Date.now();await a.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().persistence.notice==='Autosaved',null,{timeout:240000});
   assert.equal(await raw(a,'revision'),3);report.autosave={elapsedMs:Date.now()-begin,revision:3};await pause();await menu(false);
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.failed,[]);
  console.log(JSON.stringify(report));if(process.env.PZ_RELIABILITY_REPORT)await fs.writeFile(process.env.PZ_RELIABILITY_REPORT,JSON.stringify(report,null,2)+'\n');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
