/* Actual game QA; run only against dist-oak-qa on a local, isolated origin. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve('dist-oak-qa'),db='projectz-hillview-oak-qa-v1';
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const p=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!p.startsWith(root+path.sep))throw Error('outside QA root');res.setHeader('Content-Type',types[path.extname(p)]??'application/octet-stream');res.end(await fs.readFile(p));}catch{res.statusCode=404;res.end();}});
async function seed(){
 const T=await import('../../game/src/vendor/three.mjs'),{makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs'),{createHomeFurnisher}=await import('../../game/src/world/home-furnishings.mjs'),{createOakKitchenLibrary}=await import('../../game/src/assets/interiors/oak-kitchen/index.mjs'),{newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),sites=makeSiteLibrary({textureSize:64}),f=createHomeFurnisher(null,{useConverted:false,oakLibrary:createOakKitchenLibrary(T)}),a=sites.instantiate('A01');
 try{await f.furnish(a);const fridge=a.furnishings.find(x=>x.oak&&x.id.endsWith(':fridge')),p=a.localToWorld(fridge.approach),q=a.localToWorld(fridge.localPosition),state=newGame(p);state.player.yaw=Math.atan2(p[0]-q[0],p[2]-q[2]);state.world.time=12*3600;return {id:fridge.id,state};}
 finally{a.dispose();await f.dispose();sites.dispose();reset();}
}
(async()=>{
 const {id,state}=await seed(),errors=[],failed=[];let browser;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url());});
  const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&weather=clear&dressing=off&environment=off&infected=off&nativeFurnishings=off&shadows=off';
  await p.goto(url);await p.evaluate(async({state,db})=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore({name:db});await store.save(state);await store.close();},{state,db});
  const start=Date.now();await p.getByRole('button',{name:'Continue saved game'}).click();await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});
  assert.equal(await p.locator('#menu').isHidden(),true,await p.locator('#status').textContent());
  const boot=Date.now()-start,diag=()=>p.evaluate(()=>window.hillviewEnvironmentDiagnostics()),d=await diag();
  assert.equal(d.renderMode,'webgl2');assert.equal(d.activeSites.find(s=>s.id==='A01').oakKitchen.fixtures.length,4);
  const readFixture=async()=> (await diag()).activeSites.find(s=>s.id==='A01').oakKitchen.fixtures.find(f=>f.id===id);
  assert.ok((await readFixture()).articulations.every(x=>x.target===0));
  await p.keyboard.press('KeyK');await p.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.find(s=>s.id==='A01').oakKitchen.fixtures.find(f=>f.id===id).articulations.every(x=>x.target===1),id,{timeout:15000});
  await p.keyboard.press('KeyR');await p.getByRole('heading',{name:'Search container'}).waitFor();assert.ok(await p.getByText('Water × 1',{exact:true}).isVisible());await p.getByRole('button',{name:'Take',exact:true}).first().click();await p.getByRole('button',{name:'Return to game'}).click();
  await p.locator('#pause').click();await p.getByRole('button',{name:/save/i}).click();await p.getByText('Saved to IndexedDB',{exact:true}).waitFor();
  const saved=await p.evaluate(async db=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore({name:db});try{return await store.load();}finally{await store.close();}},db);
  assert.deepEqual(saved.world.containers[id],{});assert.ok(saved.world.sites.A01.oakKitchen[id].every(s=>Object.values(s.targets).every(v=>v===1)));
  await p.reload();await p.getByRole('button',{name:'Continue saved game'}).click();await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});assert.equal(await p.locator('#menu').isHidden(),true,await p.locator('#status').textContent());
  assert.ok((await readFixture()).articulations.every(x=>x.target===1));await p.keyboard.press('KeyR');await p.getByText('Empty',{exact:true}).waitFor();await p.getByRole('button',{name:'Return to game'}).click();
  await p.keyboard.press('KeyK');await p.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.find(s=>s.id==='A01').oakKitchen.fixtures.find(f=>f.id===id).articulations.every(x=>x.target===0),id,{timeout:15000});
  await fs.mkdir('qa-artifacts',{recursive:true});await p.screenshot({path:'qa-artifacts/oak-kitchen-a01.png',timeout:30000});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  console.log(JSON.stringify({site:'A01',bootMs:boot,renderMode:d.renderMode,renderer:d.renderer,fixture:id,articulation:'open/save/reload/close',depletedLoot:'preserved',errors,failed}));
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
