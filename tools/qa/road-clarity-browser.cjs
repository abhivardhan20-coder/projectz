/* Capture the reported shallow-angle residential street in the public game.
 * This fixture writes only its isolated test browser's save database. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve('dist'),out=path.resolve('qa-artifacts/road-clarity'),timeout=90000;
const server=createServer(require('./public-http.cjs').servePublic(root));
(async()=>{
 const {makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs'),{installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs'),{groundAt,canOccupy}=await import('../../game/src/player/navigation.mjs'),{newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let site,views=[];
 try{
  site=lib.instantiate('A01');const e=site.entry,p=e.position,d=e.direction,world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
  for(const distance of [1.5,5]){
   const x=p[0]+d[0]*distance,z=p[2]+d[2]*distance,y=groundAt(world,x,z,heightAt(x,z)+.35),position=[x,y,z];
   if(!canOccupy(world,position))throw Error('Blocked authored residential capture position '+distance);
   const state=newGame(position);state.player.yaw=Math.atan2(-d[0],-d[2]);state.world.time=8*3600+4*60;
   views.push({name:distance===1.5?'residential-doorway':'residential-front-yard',state});
  }
 }finally{site?.dispose();lib.dispose();reset();}
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const report=[];
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const view of views){
   const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1}),errors=[],row={view:view.name,errors};
   report.push(row);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=auto&weather=clear&infected=off',{waitUntil:'domcontentloaded',timeout});
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},view.state);
    await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});
    assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());
    await page.waitForFunction(()=>{const d=window.hillviewEnvironmentDiagnostics();return d?.renderer?.calls>0&&d?.modularRoads?.paintAtlas?.mode==='mipmapped-coverage'&&d.activeSites.some(s=>s.id==='A01');},null,{timeout});
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Paused',null,{timeout});
    const image=await page.evaluate(()=>window.hillviewWildlifeCapture('eye'));
    assert.ok(image?.startsWith('data:image/jpeg;base64,'));await fs.writeFile(path.join(out,view.name+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
    row.capture=await page.evaluate(async url=>{const img=new Image();img.src=url;await img.decode();return {width:img.width,height:img.height};},image);
    row.diagnostics=await page.evaluate(()=>{const d=window.hillviewEnvironmentDiagnostics();return {position:d.cameraPosition,renderer:d.renderer,framebuffer:d.framebuffer,roads:d.modularRoads,graphicsContextLost:d.graphicsContextLost};});
    assert.deepEqual(row.capture,{width:1920,height:1080});assert.equal(row.diagnostics.framebuffer.compliant,true);assert.equal(row.diagnostics.graphicsContextLost,false);
    assert.equal(row.diagnostics.roads.paintAtlas.modules,156);assert.ok(row.diagnostics.roads.paintAtlas.partialTexels>0);assert.ok(row.diagnostics.roads.paintCoverage>.97);assert.deepEqual(errors,[]);row.passed=true;
   }catch(e){row.error=e.stack??String(e);process.exitCode=1;}finally{await page.close();console.log(JSON.stringify(row));}
  }
 }finally{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
