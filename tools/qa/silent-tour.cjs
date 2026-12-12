// Local-only Playwright checkpoints. Use the same build and source revision.
// The additional control surface exists only on this disposable HTTP response.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{createServer}=require('node:http'),{execFileSync}=require('node:child_process');
const {servePublic,headers}=require('./public-http.cjs'),{scenarios}=require('./district-tour.cjs');
const {chromium}=require('playwright');
const plans=[
 ['crossing','residential-street',-.11,[148.8,170,151,127]],
 ['street','residential-street',-.11],['porch','residential-street',-.06,[64.5,97,64.5,75]],
 ['kitchen','residential-kitchen',-.43],['court','apartment-courtyard',.06],
 ['landing','apartment-b01-floor-1',-.15],['reception','clinic',-.19],
 ['clinic','clinic',-.07,[208,154,211,131]],['parking','market-exterior',-.07],
 ['aisle','supermarket',-.12],['garage','utility-workshop',-.12],
 ['gate','utility-compound',-.09],['farm','farm',-.21],['forest','woodland',-.14],
 ['bank','estuary-wildlife',-.26],['encounter','infected-road',-.23],
 ['rain','residential-street',-.11,[148.8,170,151,127],16.25,'rain'],
 ['night','residential-street',-.11,[148.8,170,151,127],22,'clear']
];
async function run(){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
 const revision=git('rev-parse','HEAD'),out=path.resolve(process.env.PZ_REPORT||'qa-artifacts/silent/current');
 await fs.mkdir(out,{recursive:true});
 const host='/game/src/host/game.mjs',source=await fs.readFile(host.slice(1),'utf8');
 const serve=servePublic(path.resolve(process.env.PZ_DIST??'dist')),server=createServer((req,res)=>{
  if(req.url!==host)return serve(req,res);
  res.writeHead(200,{...headers,'Content-Type':'text/javascript'});
  res.end(source+`
   new MutationObserver(()=>{if(menu.hidden){cancelAnimationFrame(frame);paused=true;}}).observe(menu,{attributes:true,attributeFilter:['hidden']});
   window.reviewScene=async(angle)=>{
    cancelAnimationFrame(frame);paused=true;await streaming;
    const [x,,z]=state.player.position;
    const began=performance.now();let snapshot;
    for(let n=0;n<12;n++){snapshot=await world.update(x,z);if(snapshot.ready.length===snapshot.requested.length)break;}
    if(snapshot.ready.length!==snapshot.requested.length)throw Error('Unsettled stream');
    const streamMs=performance.now()-began;captureContainers();pitch=angle;camera.rotation.x=pitch;adventurer?.project?.(camera,pitch,state.player.yaw);
    activateWildlife(x);activateInfected();await Promise.all([wildlifeLoading?.pending,infectedLoading?.pending]);
    const {weather,day}=projectEnvironment(performance.now(),renderBudget.stats());
    const env=worldFrameEnvironment(weather,state,camera,'high',1080,day);
    const producers=[world.dressing,world.town,world.interiors,world.climbing,world.vista];
    for(let i=0;i<170;i++){
     world.tick(1/60,camera,env);
     await Promise.all(producers.map(p=>p?.whenIdle?.()));
    }
    for(let i=0;i<10;i++){
     water?.tick(FIXED,{position:state.player.position,velocity:[0,0,0],weather:{...weather,daylight:day},camera});
     wildlife?.step(FIXED,state,water,0);infected?.tick(state,world,FIXED,0);
     for(const a of world.stream.activeBuildings())a.group.hens?.step(state,FIXED);
    }
    infected?.render(0);wildlife?.render(state,water,camera,FIXED,{quality:'high',viewportHeight:1080});
    world.tick(.16,camera,env);sampling.tune(scene);
    projectEnvironment(performance.now()+1000,renderBudget.stats());
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    const settleMs=performance.now()-began;
    const frames=[];
    for(let i=0;i<4;i++){
     const t=performance.now();renderer.render(scene,camera);const submit=performance.now()-t;
     gl.readPixels(960,540,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     frames.push({submit,total:performance.now()-t});
    }
    const png=canvas.toDataURL('image/png'),d=window.hillviewEnvironmentDiagnostics();
    if(gl.isContextLost()||!(gl instanceof WebGL2RenderingContext)||!d.shading?.patches)throw Error('Invalid scene');
    // CPU-side array sizes are a lower bound on the geometry payload.
    // Textures, frame buffers, shadows, programs and driver overhead excluded.
    const arrays=new Set(),geos=new Set();
    const add=a=>{const b=a?.array??a?.data?.array;if(b)arrays.add(b);};
    scene.traverseVisible(o=>{
     if(!o.geometry)return;
     const g=o.geometry;geos.add(g);
     add(g.index);Object.values(g.attributes).forEach(add);
     add(o.instanceMatrix);add(o.instanceColor);
    });
    const counters={streamMs,settleMs,visibleGraphGeometries:geos.size,geometryBytes:[...arrays].reduce((n,a)=>n+a.byteLength,0),
     longTasks:window.reviewLongTasks};
    return {png,counters,survivor:adventurer?.stats(),position:camera.position.toArray(),rotation:camera.rotation.toArray(),fov:camera.fov,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:d.presentation.quality,
     sites:d.activeSites.map(s=>s.id),town:d.town.models,grass:d.town.yardGrass,ready:snapshot.ready,renderer:d.renderer,weather,seconds:state.world.time,market:d.interiors?.marketSlots,table:d.interiors?.tableStock,
     infected:d.infected?.active,wildlife:d.wildlife?.active,lighting:lighting.stats(),memory:renderer.info.memory,heap:performance.memory?.usedJSHeapSize,frames};
   };`);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const seeds=await scenarios({includeUtility:true});
  const {heightAt}=await import('../../game/src/world/civil-mesh.mjs');
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info']});
  for(const [name,fixture,angle,point,hour=16.25,profile='auto'] of plans){
   if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
   const seed=seeds.find(s=>s.name===fixture),state=structuredClone(seed.state);state.world.time=Math.round(hour*3600);
   if(point){const [x,z,a,b]=point;state.player.position=[x,heightAt(x,z),z];state.player.yaw=Math.atan2(x-a,z-b);}
   const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'}),errors=[];
   page.setDefaultTimeout(150000);console.log('Starting',name,new Date().toISOString());
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   try{
    await page.addInitScript(()=>{
     window.reviewLongTasks=[];
     new PerformanceObserver(l=>window.reviewLongTasks.push(...l.getEntries().map(e=>[Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});
    });
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&weather='+profile);
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs'),store=createSaveStore();await store.save(state);await store.close();},state);
    const start=Date.now();await page.click('#continue');
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'));
    assert.ok(await page.isHidden('#menu'),await page.textContent('#status'));
    const startMs=Date.now()-start;
    const {png,...data}=await page.evaluate(a=>window.reviewScene(a),angle);
    const bytes=Buffer.from(png.split(',')[1],'base64');
    assert.equal(data.quality,'high');assert.deepEqual(data.resolution,[1920,1080]);assert.ok(data.renderer.calls>0&&data.renderer.triangles>0);
    if(seed.site&&!point)assert.ok(data.sites.includes(seed.site));
    if(fixture==='supermarket')assert.ok(data.market>=12);
    if(fixture==='residential-kitchen')assert.ok(data.table>=2);
    assert.deepEqual(errors,[]);
    const meta={revision,name,fixture,hour,seed:'Authored Hillview Alpha / district-tour newGame',spawn:state.player.position,engine:'Three.js WebGL2 / Chromium '+browser.version()+' SwiftShader',startMs,...data,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    await fs.writeFile(out+'/'+name+'.png',bytes);
    await fs.writeFile(out+'/'+name+'.json',JSON.stringify(meta,null,2)+'\n');console.log(name,bytes.length,data.sites,data.frames);
   }catch(e){console.error(name,e,errors);process.exitCode=1;}finally{await page.close();}
  }
 }finally{await browser?.close();server.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
