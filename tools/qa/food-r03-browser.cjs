/* Actual playable world, fixed seeds and camera locations across builds.
 * npm run build:public && node tools/qa/food-r03-browser.cjs /path/to/baseline-dist */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
(async()=>{
 const {newGame,items}=await import('../../game/src/gameplay/survival-state.mjs');
 const {makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs');
 const {createHomeFurnisher}=await import('../../game/src/world/home-furnishings.mjs');
 const {planMarketStock}=await import('../../game/src/world/interior-detail.mjs');
 const {preservedFood}=await import('../../game/src/assets/equipment/food-equipment.mjs');
 const {installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),d=lib.instantiate('D01'),h=createHomeFurnisher(null,{useConverted:false}),a=lib.instantiate('A01');
 await h.furnish(a);
 const r=planMarketStock(d.group,preservedFood.definitions,Infinity).find(r=>r.native.record.shelving),f=a.furnishings.find(f=>f.id.endsWith(':pantry'));
 const [x,y,z]=f.localPosition;
 const targets=[{site:'D01',position:d.localToWorld(r.native.record.approach),target:d.localToWorld([r.native.record.asset.position.x,1.5,r.native.record.approach[2]]),container:r.id,item:r.item,initial:r.native.record.container.loot[r.item]},{site:'A01',position:a.localToWorld([x+1.05,y,z]),target:a.localToWorld([x,y+1.3,z]),container:f.id,item:'beans',initial:f.loot.beans}];
 a.dispose();h.dispose();d.dispose();lib.dispose();reset();
 const output='qa-artifacts/food-r03',report=[];await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{for(const [build,root] of [...(process.argv[2]?[['before',path.resolve(process.argv[2])]]:[]),['after',path.resolve('dist')]]){
  const server=createServer(async(req,res)=>{try{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(f)]??'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{for(const t of targets){
   const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1}),errors=[],bad=[],result={build,...t,errors,bad};report.push(result);
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&infected=off&dressing=off');
    const s=newGame(t.position);s.player.yaw=Math.atan2(t.position[0]-t.target[0],t.position[2]-t.target[2]);s.world.time=12*3600;
    await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
    const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});
    assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');result.startMs=Date.now()-start;
    await page.waitForFunction(({site,build})=>{const d=window.hillviewEnvironmentDiagnostics();return d.activeSites.some(a=>a.id===site)&&(site==='D01'?d.interiors?.marketSlots>=(build==='after'?927:12):build==='after'?d.interiors?.foodEquipmentPlacements?.some(p=>p.site===site):d.interiors?.models?.includes('PRES_CannedSoup'));},{site:t.site,build},{timeout:65000,polling:300});
    const frames=await page.evaluate(()=>new Promise(resolve=>{const a=[];let prev=performance.now();function next(now){a.push(now-prev);prev=now;if(a.length>=13)resolve(a.slice(1));else requestAnimationFrame(next);}requestAnimationFrame(next);}));
    const sorted=frames.slice().sort((a,b)=>a-b);result.frameMedianMs=sorted[Math.floor(sorted.length/2)];result.frameP95Ms=sorted[Math.ceil(sorted.length*.95)-1];
    const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());result.interiors=diag.interiors;result.renderer=diag.renderer??diag.renderStats??null;
    await page.screenshot({path:output+'/'+t.site+'-'+build+'.jpg',type:'jpeg',quality:85,timeout:40000});
    if(build==='after'&&t.site==='D01'){
     const name=items[t.item].name;
     await page.keyboard.press('KeyR');await page.waitForFunction(()=>document.querySelector('#overlay-title').textContent==='Search container',null,{timeout:12000});
     await page.locator('#overlay-content .row').filter({has:page.getByText(name+' × '+t.initial,{exact:true})}).getByRole('button',{name:'Take',exact:true}).click({timeout:12000});
     await page.getByText(name+' × '+(t.initial-1),{exact:true}).waitFor({timeout:12000});
     await page.screenshot({path:output+'/D01-transfer.jpg',type:'jpeg',quality:80,timeout:40000});
     await page.locator('#close').click();await page.keyboard.press('KeyI');
     await page.locator('#overlay-content .row').filter({has:page.getByText(name+' × 1',{exact:true})}).getByRole('button',{name:'Use',exact:true}).click({timeout:12000});
     await page.locator('#close').click();
     await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().interiors?.consumedFeedback!=null,null,{timeout:6000,polling:50}).catch(()=>{});
     await page.screenshot({path:output+'/D01-consume.jpg',type:'jpeg',quality:80,timeout:40000});
     await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save game',exact:true}).click({timeout:20000});
     await page.waitForFunction(()=>document.querySelector('#overlay-content').textContent.includes('Saved to IndexedDB'),null,{timeout:20000});
     const saved=await page.evaluate(async()=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const st=createSaveStore(),s=await st.load();await st.close();return s;});
     assert.equal(saved.world.containers[t.container][t.item],t.initial-1);assert.equal(saved.player.inventory[t.item],undefined);result.gameplay='take one, consume one, saved exact stock depletion and empty carried item';
     await page.reload({waitUntil:'domcontentloaded',timeout:90000});await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');
     await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().interiors?.marketSlots>=927,null,{timeout:65000,polling:300});
     await page.keyboard.press('KeyR');await page.getByText(name+' × '+(t.initial-1),{exact:true}).waitFor({timeout:20000});result.gameplay+='; reload and search verifies stock';
    }
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);result.ok=true;
   }catch(e){result.error=e.message;console.error('FOOD_FAIL',build,t.site,e.message);try{await page.screenshot({path:output+'/'+t.site+'-'+build+'-error.jpg',type:'jpeg',quality:75,timeout:10000});}catch{}}
   finally{await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));console.log('FOOD_RESULT',build,t.site,JSON.stringify({...result,interiors:result.interiors?{marketSlots:result.interiors.marketSlots,foodTextureBudget:result.interiors.foodTextureBudget}:null}));await page.close();}
  }}finally{await new Promise(r=>server.close(r));}
 }}finally{await browser.close();}
 if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

