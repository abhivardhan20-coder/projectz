const {waitForManualSave}=require('./save-feedback.cjs');
/* Real-browser production and same-origin upgrade check. Each invocation uses
 * a new browser profile and writes only its disposable IndexedDB. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{performance}=require('node:perf_hooks'),{chromium}=require('playwright');
const root=path.resolve(process.env.PZ_DIST??'dist'),live='https://projectz-nine.vercel.app';
const mode=process.argv[2]??'candidate',loss=process.env.PZ_TEST_CONTEXT_LOSS,market=process.env.PZ_TEST_MARKET==='1';
if(!['candidate','production','upgrade'].includes(mode))throw Error('Choose candidate, production or upgrade');
if(loss&&(!['menu','inventory'].includes(loss)||mode==='upgrade'||market))throw Error('Choose menu or inventory context loss, separate from upgrade mode');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
function artifact(raw){
 const route=new URL(raw,'http://localhost').pathname,filename=path.resolve(root,'.'+(route==='/'?'/index.html':route));
 if(!filename.startsWith(root+path.sep))throw Error('Path outside release output');
 return {filename,contentType:types[path.extname(filename)]??'application/octet-stream'};
}
const server=createServer(require('./public-http.cjs').servePublic(root));
const timeout=80000,report={mode,traces:[],errors:[],failed:[]};
(async()=>{
 let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const proxy=mode!=='candidate'&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}:undefined;
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,proxy,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:1,ignoreHTTPSErrors:process.env.PZ_TEST_PROXY_TLS==='1'});
  const p=await ctx.newPage();
  if(process.env.PZ_TEST_FAIL_ASSET){
   if(mode!=='candidate')throw Error('Inject synthetic errors only into the local candidate');
   await p.addInitScript(asset=>{
    const fetchNative=window.fetch;window.__pzQaAsset={hits:0,success:0,file:null};
    window.fetch=async function(input,...args){
     const pathname=new URL(input?.url??input,location.href).pathname,qa=window.__pzQaAsset;
     if(asset==='first-native'&&!qa.file&&/\/assets\/native\/[A-Za-z0-9_-]+\.json$/.test(pathname))qa.file=pathname;
     if(asset==='first-native'?pathname===qa.file:pathname.endsWith('/'+asset)){
      if(++window.__pzQaAsset.hits===1)throw new TypeError('Synthetic transient transport failure');
      const result=await fetchNative.call(this,input,...args);if(result.ok)window.__pzQaAsset.success++;
      return result;
     }
     return fetchNative.call(this,input,...args);
    };
   },process.env.PZ_TEST_FAIL_ASSET);
  }
  p.on('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept();});p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400&&!/\/favicon\.ico$/.test(new URL(r.url()).pathname))report.failed.push([r.status(),r.url()]);});
  p.on('requestfailed',r=>{if(!/ERR_ABORTED/.test(r.failure()?.errorText??''))report.failed.push([r.failure()?.errorText,r.url()]);});
  const origin=mode==='candidate'?'http://127.0.0.1:'+server.address().port:live;
  const url=origin+'/?envDiagnostics=1&weather=clear'+(market?'&quality=low&infected=off':'')+(process.env.PZ_TEST_FAIL_ASSET?'&nativeFurnishings=on&quality=low':'');
  const read=()=>p.evaluate(async()=>{
   const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');
   const store=createSaveStore();try{return await store.load();}finally{await store.close();}
  });
  const save=async()=>{
   await p.keyboard.press('Escape');await p.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});await p.getByRole('button',{name:'Save game',exact:true}).click();
   await waitForManualSave(p,{timeout});
   return read();
  };
  const start=async(name,compatibility=false)=>{
   const at=performance.now();await p.getByRole('button',{name,exact:true}).click({timeout});
   await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});
   const status=await p.locator('#status').textContent();
   assert.equal(status,compatibility?'Playable compatibility scene initialized (2D)':'Playable development scene initialized');
   if(compatibility){report.traces.push({label:name,backend:'Canvas 2D',ms:Math.round(performance.now()-at)});return;}
   const gl=await p.evaluate(()=>{const c=document.getElementById('view'),g=c.getContext('webgl2');return g?{backend:g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??g.RENDERER),width:g.drawingBufferWidth,height:g.drawingBufferHeight}:null;});
   assert.ok(gl?.width&&gl?.height);const boot={label:name,ms:Math.round(performance.now()-at),...gl};
   report.traces.push(boot);console.log('START',JSON.stringify(boot));
   if(process.env.PZ_TEST_GROUND_CLUTTER==='1'){
    await p.waitForFunction(()=>window.hillviewEnvironmentDiagnostics()?.town?.models.some(id=>id.startsWith('GC-')),null,{timeout});
    boot.groundClutter=await p.evaluate(()=>window.hillviewEnvironmentDiagnostics().town.models.filter(id=>id.startsWith('GC-')));
   }
  };
  const fps=()=>p.evaluate(()=>new Promise(resolve=>{
   const rows=[];let begin=0,last=0;const pump=t=>{if(!begin)begin=t;if(last)rows.push(t-last);last=t;if(t-begin<2600)requestAnimationFrame(pump);else{
    const s=rows.sort((a,b)=>a-b),q=x=>s[Math.min(s.length-1,Math.floor(s.length*x))]??null;
    const d=window.hillviewEnvironmentDiagnostics?.();resolve({frames:s.length,p50ms:q(.5),p95ms:q(.95),maxMs:s.at(-1),buffer:[document.querySelector('#view').width,document.querySelector('#view').height],position:d?.position});}};
   requestAnimationFrame(pump);
  }));
  const finish=async()=>{
   assert.deepEqual(report.errors,[]);assert.deepEqual(report.failed,[]);
   console.log('PASS',JSON.stringify(report));
   if(process.env.PZ_REPORT)await fs.writeFile(process.env.PZ_REPORT,JSON.stringify(report,null,2)+'\n');
  };
  const candidateAtLiveOrigin=()=>ctx.route(live+'/**',async route=>{
   try{const a=artifact(route.request().url());await route.fulfill({path:a.filename,contentType:a.contentType});}
   catch{await route.fulfill({status:404,body:''});}
  });
  const boot=await p.goto(url,{waitUntil:'domcontentloaded',timeout});assert.equal(boot.status(),200);if(mode!=='candidate'&&typeof await p.evaluate(()=>window.hillviewEnvironmentDiagnostics)==='undefined')throw Error('Live release diagnostics are disabled; use the diagnostic-free public smoke gate for the public candidate.');
  if(market){
   // Seed only a position in this disposable profile. All stock transfers
   // and saves below go through the shipped player's ordinary controls.
   const id='D01:stock:AISLE_01_ENDCAP_FRONT';
   const initial=await p.evaluate(async()=>{
    const {newGame}=await import('/game/src/gameplay/survival-state.mjs');
    const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');
    const state=newGame([93.9,5.6797391304347835,216.48999980926513]);
    state.world.time=12*3600;
    const store=createSaveStore();try{await store.save(state);}finally{await store.close();}
    return state.player.inventory;
   });
   const openShelf=async()=>{
    await p.waitForFunction(id=>document.querySelector('#prompt').textContent.includes('Search '+id.split(':').at(-1)),id,{timeout});
    await p.keyboard.press('KeyE');
    await p.getByRole('heading',{name:'Search container',exact:true}).waitFor({timeout});
   };
   const take=p.getByRole('button',{name:'Take',exact:true});
   await start('Continue saved game');await openShelf();
   assert.equal(await take.count(),2);assert.ok(await p.getByText('Soft drink × 1',{exact:true}).isVisible());
   assert.ok(await p.getByText('Pickles × 2',{exact:true}).isVisible());
   for(let i=0;i<3;i++)await take.first().click();
   await p.getByText('Empty',{exact:true}).waitFor({timeout});
   assert.equal(await take.count(),0);
   await p.locator('#close').click();const depleted=await save();
   assert.deepEqual(depleted.world.containers[id],{});
   assert.deepEqual(depleted.player.inventory,{...initial,soda:1,pickles:2});
   if(mode==='upgrade')await candidateAtLiveOrigin();
   await p.reload({waitUntil:'domcontentloaded',timeout});await start('Continue saved game');
   await openShelf();await p.getByText('Empty',{exact:true}).waitFor({timeout});
   assert.equal(await take.count(),0);
   await p.locator('#close').click();
   await p.keyboard.down('KeyS');
   try{await p.waitForFunction(before=>window.hillviewEnvironmentDiagnostics().position[2]-before[2]>.2,depleted.player.position,{timeout});}
   finally{await p.keyboard.up('KeyS');}
   const recovered=await save();
   assert.deepEqual(recovered.world.containers[id],{});
   assert.deepEqual(recovered.player.inventory,depleted.player.inventory);
   report.verified={fixture:id,taken:3,stillEmpty:true,moved:true,sameOriginUpgrade:mode==='upgrade'};
   return await finish();
  }
  await start('New game');await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'),null,{timeout});
  if(process.env.PZ_TEST_FAIL_ASSET){
   await p.waitForFunction(()=>window.__pzQaAsset?.success>0,null,{timeout});
   report.assetRetry=await p.evaluate(()=>window.__pzQaAsset);assert.equal(report.assetRetry.hits,2);
  }
  if(process.env.PZ_TEST_WOODLAND==='1'){
   await p.waitForFunction(()=>window.hillviewEnvironmentDiagnostics?.()?.vista?.trees>0,null,{timeout});
   report.woodland=await p.evaluate(()=>window.hillviewEnvironmentDiagnostics().vista);
   assert.ok(report.woodland.draws>0);
  }
  report.startFrames=await fps();const first=await save();
  await p.locator('#close').click();await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'),null,{timeout});await p.keyboard.press('KeyE');
  await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'),null,{timeout});
  await p.keyboard.down('KeyW');
  try{await p.waitForFunction(pos=>{const d=window.hillviewEnvironmentDiagnostics?.();return d?.position&&Math.hypot(d.position[0]-pos[0],d.position[2]-pos[2])>.6;},first.player.position,{timeout});}
  finally{await p.keyboard.up('KeyW');}
  const second=await save();assert.ok(Math.hypot(second.player.position[0]-first.player.position[0],second.player.position[2]-first.player.position[2])>.5);
  const door=s=>s.world.sites.A01.components.find(row=>row.id==='FRONT_ENTRY').state.target;
  assert.equal(door(second),1);
  if(loss){
   if(loss==='menu')await p.getByRole('button',{name:'Return to main menu',exact:true}).click();
   else{
    await p.locator('#close').click();await p.keyboard.press('KeyI');
    await p.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});
   }
   await p.evaluate(()=>{
    const gl=document.querySelector('#view').getContext('webgl2');
    const extension=gl?.getExtension('WEBGL_lose_context');
    if(!extension)throw Error('Cannot exercise real context loss in this browser');
    extension.loseContext();
   });
   await p.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().renderMode==='compatibility-2d',null,{timeout});
   const current=()=>p.evaluate(()=>window.hillviewEnvironmentDiagnostics().position);
   if(loss==='menu'){
    assert.equal(await p.locator('#overlay').isVisible(),false,'GPU loss must not cover the main menu');
    await p.getByText(/New and continued games will use 2D compatibility mode/).waitFor({timeout});
    await start('Continue saved game',true);
    assert.deepEqual(await current(),second.player.position);
   }else{
    await p.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});
    await p.getByText(/Graphics context lost.*current game is preserved/).waitFor({timeout});
    await p.locator('#close').click();
   }
   // Read visible Canvas 2D pixels rather than relying on its status flag.
   await p.waitForFunction(()=>{
    const c=document.querySelector('#view'),g=c.getContext('2d'),x=Math.floor(c.width/2),y=Math.floor(c.height/2);
    if(!g||x<16||y<16)return false;
    const pixel=g.getImageData(x,y-4,1,1).data;
    const background=g.getImageData(x+14,y+14,1,1).data;
    return pixel[0]>200&&pixel[1]>180&&pixel[2]>120&&background[3]===255&&background[0]!==pixel[0];
   },null,{timeout});
   const before=await current();
   await p.keyboard.down('KeyW');
   try{await p.waitForFunction(pos=>{const d=window.hillviewEnvironmentDiagnostics();return Math.hypot(d.position[0]-pos[0],d.position[2]-pos[2])>.12;},before,{timeout});}
   finally{await p.keyboard.up('KeyW');}
   const recovered=await save();assert.equal(door(recovered),1);assert.deepEqual(recovered.player.inventory,second.player.inventory);
   await p.getByRole('button',{name:'Return to main menu',exact:true}).click();
   await start('Continue saved game',true);
   assert.deepEqual(await current(),recovered.player.position);
   report.verified={contextLoss:loss,paintedCanvas2d:true,movedAfterLoss:true,saveResumed:true,door:door(recovered),position:recovered.player.position};
  }else{
   if(mode==='upgrade'){
    // Keep the public origin and its test save, but serve the local candidate
    // bytes only inside this disposable context. No user data is read or sent.
    await candidateAtLiveOrigin();
   }
   await p.reload({waitUntil:'domcontentloaded',timeout});await start('Continue saved game');
   const third=await save();assert.deepEqual(third.player.position,second.player.position);assert.equal(door(third),1);
   assert.deepEqual(third.player.inventory,second.player.inventory);
   report.verified={door:door(third),position:third.player.position,saveResumed:true,sameOriginUpgrade:mode==='upgrade'};
  }
  await finish();
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error('RELEASE CHECK FAILED',e,JSON.stringify(report));process.exitCode=1;});
