// Local art department only. Extend the *same* game module in a disposable
// loopback response so no camera override or capture code ships to players.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{createServer}=require('node:http');
const {servePublic,headers}=require('./public-http.cjs'),{scenarios}=require('./district-tour.cjs');
const {chromium}=require('playwright');
const plans=[
 ['main-menu','residential-street',17.6,[50,7.92,104.4],[83,7.45,102.5],44],
 ['initial','residential-street',6.45,[40,7.48,98.2],[91,8.3,98],42],
 ['title','residential-street',19.3,[58,8,100.2],[107,7.4,100.8],41],
 ['native-assets','supermarket',10.5,[92.4,7.17,216.71],[91.8,6.9,205],65],
 ['continue','residential-kitchen',17.75,[67.78,7.84,71.96],[69,7.3,72.06],67],
 ['world-streaming','residential-street',16.85,[29,47,100.5],[92,13,100.5],51]
];
const sha=b=>createHash('sha256').update(b).digest('hex');
async function run(){
 const revision=process.env.GITHUB_SHA;assert.match(revision??'',/^[a-f0-9]{40}$/);
 const out='qa-artifacts/plates';await fs.mkdir(out,{recursive:true});
 const host='/game/src/host/game.mjs',source=require('node:child_process').execFileSync('git',['show',revision+':'+host.slice(1)],{encoding:'utf8'});
 const serve=servePublic(path.resolve(process.env.PZ_DIST??'dist')),server=createServer((req,res)=>{
  if(req.url!==host)return serve(req,res);
  res.writeHead(200,{...headers,'Content-Type':'text/javascript'});
  res.end(source+`
   new MutationObserver(()=>{if(menu.hidden){cancelAnimationFrame(frame);paused=true;}}).observe(menu,{attributes:true,attributeFilter:['hidden']});
   window.photograph=async({position,target,fov,hour})=>{
    cancelAnimationFrame(frame);paused=true;await streaming;
    const [x,,z]=state.player.position;
    let snapshot;
    for(let n=0;n<12;n++){snapshot=await world.update(x,z);if(snapshot.ready.length===snapshot.requested.length)break;}
    if(snapshot.ready.length!==snapshot.requested.length)throw Error('Unsettled stream');
    captureContainers();state.world.time=Math.round(hour*3600);
    renderer.setPixelRatio(1);renderer.setSize(3840,2160,false);
    camera.position.fromArray(position);camera.lookAt(...target);camera.fov=fov;camera.aspect=16/9;camera.updateProjectionMatrix();
    const {weather,day}=projectEnvironment(performance.now(),renderBudget.stats());
    const env=worldFrameEnvironment(weather,state,camera,'high',2160,day);
    // Drain incremental dressing in the real scheduler without submitting
    // hundreds of redundant 4K frames or advancing the player's save.
    const producers=[world.dressing,world.town,world.interiors,world.climbing,world.vista];
    for(let i=0;i<170;i++){
     world.tick(1/60,camera,env);
     await Promise.all(producers.map(p=>p?.whenIdle?.()));
    }
    world.tick(.16,camera,env);
    sampling.tune(scene);renderer.render(scene,camera);
    const gl=renderer.getContext(),png=canvas.toDataURL('image/png'),d=window.hillviewEnvironmentDiagnostics();
    if(gl.isContextLost()||!(gl instanceof WebGL2RenderingContext)||!d.shading?.patches)throw Error('Invalid scene');
    return {png,rotation:camera.rotation.toArray(),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:d.presentation.quality,
     sites:d.activeSites.map(s=>({id:s.id,variant:sites.find(v=>v.id===s.id)?.variant,furnishings:s.extraFurnishings?.map(f=>f.asset)})),
     town:d.town.models,grass:d.town.yardGrass,snapshot,renderer:d.renderer,weather,seconds:state.world.time,market:d.interiors?.marketSlots,table:d.interiors?.tableStock};
   };`);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const seeds=await scenarios({includeUtility:false});
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const [name,fixture,hour,position,target,fov] of plans){
   if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
   const seed=seeds.find(s=>s.name===fixture),state=structuredClone(seed.state);state.world.time=Math.round(hour*3600);
   if(name==='world-streaming'){
    const {heightAt}=await import('../../game/src/world/civil-mesh.mjs');
    state.player.position=[77,heightAt(77,100.5),100.5];
   }
   const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'}),errors=[];
   page.setDefaultTimeout(150000);console.log('Starting',name);
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&weather=clear&infected=off');
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs'),store=createSaveStore();await store.save(state);await store.close();},state);
    await page.click('#continue');
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'));
    assert.ok(await page.isHidden('#menu'),await page.textContent('#status'));
    const {png,...data}=await page.evaluate(options=>window.photograph(options),{position,target,hour,fov});
    const bytes=Buffer.from(png.split(',')[1],'base64');
    assert.equal(data.quality,'high');assert.deepEqual(data.resolution,[3840,2160]);assert.ok(data.renderer.calls>0&&data.renderer.triangles>0);
    assert.ok(data.sites.some(s=>s.id===seed.site));
    if(fixture==='supermarket')assert.ok(data.market>=12);
    if(fixture==='residential-kitchen')assert.ok(data.table>=2);
    assert.deepEqual(errors,[]);
    const meta={revision,name,fixture,district:seed.site[0],site:seed.site,position,target,fov,hour,seed:'Authored Hillview Alpha / district-tour newGame',spawn:state.player.position,engine:'Three.js WebGL2 / Chromium '+browser.version()+' SwiftShader',...data,bytes:bytes.length,sha256:sha(bytes)};
    await fs.writeFile(out+'/'+name+'.png',bytes);
    await fs.writeFile(out+'/'+name+'.json',JSON.stringify(meta,null,2)+'\n');console.log(name,bytes.length,data.sites.map(s=>s.id));
   }catch(e){console.error(name,e,errors);process.exitCode=1;}finally{await page.close();}
  }
 }finally{await browser?.close();server.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
