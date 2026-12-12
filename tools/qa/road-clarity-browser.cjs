/* Capture the reported shallow-angle residential street in the public game.
 * This fixture writes only its isolated test browser's save database. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve('dist'),out=path.resolve('qa-artifacts/road-clarity'),timeout=90000;
const server=createServer(require('./public-http.cjs').servePublic(root));
const {projectLine,measureLine}=require('./road-line.cjs');
async function roadViews(){
 const {createModularRoadSystem}=await import('../../game/src/world/modular-roads.mjs');
 const {roadNodes,scale}=await import('../../game/src/world/layout.mjs');
 const {makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs'),{installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs'),{groundAt,canOccupy}=await import('../../game/src/player/navigation.mjs'),{newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let site,apartment,roads,views=[];
 try{
  roads=createModularRoadSystem({});
  const axis=roadNodes.WR[1]*scale,arterial=roadNodes.MR[0]*scale;
  site=lib.instantiate('A01');const e=site.entry,p=e.position,d=e.direction,world={modularRoads:roads,stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
  for(const distance of [1.5,5]){
   const x=p[0]+d[0]*distance,z=p[2]+d[2]*distance,y=groundAt(world,x,z,heightAt(x,z)+.35),position=[x,y,z];
   if(!canOccupy(world,position))throw Error('Blocked authored residential capture position '+distance);
   const state=newGame(position);state.player.yaw=Math.atan2(-d[0],-d[2]);state.world.time=8*3600+4*60;
   views.push({name:distance===1.5?'residential-doorway':'residential-front-yard',state});
  }
  for(const v of views){
   const [x,y,z]=v.state.player.position;
   v.projection=projectLine([x,y+1.62,z],axis,roads.heightAt);
   v.site='A01';
  }
  function add(name,position,target,requiredSite){
   assert.ok(canOccupy(world,position),name);
   const state=newGame(position);state.world.time=views[0].state.world.time;
   state.player.yaw=Math.atan2(position[0]-target[0],position[2]-target[1]);
   views.push({name,state,site:requiredSite});
  }
  for(const [name,x,z,tx,tz] of [
   ['road-level',p[0],axis-2,p[0],axis],
   ['across-road',p[0],axis+5.2,p[0],p[2]],
   ['along-road',p[0],axis-1.4,arterial,axis-1.4],
   ['junction-approach',arterial-16,axis-1.4,arterial,axis]
  ]) add(name,[x,groundAt(world,x,z,heightAt(x,z)+.35),z],[tx,tz]);
  apartment=lib.instantiate('B01');world.stream.activeBuildings=()=>[apartment];
  const n=apartment.group.model.nodes.find(n=>n.id==='F02_AP04_BALCONY_NODE');
  add('apartment-balcony',apartment.localToWorld([n.x,n.y,n.z]),[arterial,axis],'B01');
  return views;
 }finally{roads?.dispose();apartment?.dispose();site?.dispose();lib.dispose();reset();}
}
module.exports={roadViews};
if(require.main===module)(async()=>{
 const views=await roadViews();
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
    await page.waitForFunction(site=>{const d=window.hillviewEnvironmentDiagnostics();return d?.renderer?.calls>0&&d?.modularRoads?.paintAtlas?.mode==='mipmapped-coverage'&&(!site||d.activeSites.some(s=>s.id===site));},view.site??null,{timeout});
    // The ordinary camera now defaults to the shoulder. Select the real
    // first-person view before measuring paint against the eye projection.
    const initial=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().survivor);
    assert.equal(initial.eyeView,false);
    await page.keyboard.press('KeyO');
    await page.waitForFunction(()=>{const s=window.hillviewEnvironmentDiagnostics().survivor;return s.eyeView&&s.reach===0&&!s.visible;},null,{timeout});
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Paused',null,{timeout});
    const image=await page.evaluate(()=>window.hillviewWildlifeCapture('eye'));
    assert.ok(image?.startsWith('data:image/jpeg;base64,'));await fs.writeFile(path.join(out,view.name+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
    row.capture=await page.evaluate(async url=>{const img=new Image();img.src=url;await img.decode();return {width:img.width,height:img.height};},image);
    row.camera=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().cameraProjection);
    if(view.projection){
     const {world,projection,fov,aspect}=row.camera;
     const [x,y,z]=view.state.player.position;
     assert.equal(fov,66);assert.equal(aspect,16/9);
     const expected=[-1,0,0,0,0,1,0,0,0,0,-1,0,x,y+1.62,z,1];
     assert.ok(expected.every((v,i)=>Math.abs(world[i]-v)<.001),'A01 eye world matrix changed');
     assert.ok(Math.abs(projection[5]-1/Math.tan(33*Math.PI/180))<1e-6&&
      Math.abs(projection[0]*aspect-projection[5])<1e-6&&projection[8]===0&&projection[9]===0,'Unregistered lens');
     const pixels=await page.evaluate(async url=>{
      const img=new Image();img.src=url;await img.decode();
      const ctx=new OffscreenCanvas(1920,1080).getContext('2d');
      ctx.drawImage(img,0,0);
      return new Uint8Array(ctx.getImageData(0,560,1920,140).data.buffer).toBase64();
     },image);
     row.line=measureLine(Buffer.from(pixels,'base64'),view.projection.map(y=>y-560));
     assert.ok(row.line.passed,JSON.stringify(row.line));
    }
    row.diagnostics=await page.evaluate(()=>{const d=window.hillviewEnvironmentDiagnostics();return {position:d.cameraPosition,renderer:d.renderer,framebuffer:d.framebuffer,roads:d.modularRoads,graphicsContextLost:d.graphicsContextLost};});
    assert.deepEqual(row.capture,{width:1920,height:1080});assert.equal(row.diagnostics.framebuffer.compliant,true);assert.equal(row.diagnostics.graphicsContextLost,false);
    assert.equal(row.diagnostics.roads.paintAtlas.modules,156);assert.ok(row.diagnostics.roads.paintAtlas.partialTexels>0);assert.ok(row.diagnostics.roads.paintCoverage>.97);if(view.name==='along-road'){
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>document.querySelector('#overlay').hidden,null,{timeout});
     const start=view.state.player.position[0];row.motion=[];
     await page.keyboard.down('KeyW');
     try{
      for(let i=1;i<=6;i++){
       await page.waitForFunction(x=>window.hillviewEnvironmentDiagnostics().position[0]>=x,start+i*.22,{timeout});
       const {frame,position}=await page.evaluate(()=>({frame:window.hillviewWildlifeCapture('eye'),position:window.hillviewEnvironmentDiagnostics().cameraPosition}));
       assert.ok(frame.startsWith('data:image/jpeg;base64,'));
       await fs.writeFile(path.join(out,'motion-'+i+'.jpg'),Buffer.from(frame.split(',')[1],'base64'));
       row.motion.push(position);
      }
     }finally{await page.keyboard.up('KeyW');}
     assert.ok(row.motion.at(-1)[0]>row.motion[0][0]);
    }
    assert.equal(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().graphicsRecovery.incidents),0);
    assert.deepEqual(errors,[]);row.passed=true;
   }catch(e){row.error=e.stack??String(e);process.exitCode=1;}finally{await page.close();console.log(JSON.stringify(row));}
  }
 }finally{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
