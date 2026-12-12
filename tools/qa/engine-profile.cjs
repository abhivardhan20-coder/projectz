/* Playable-build CPU / frame interval profiling, not a GPU certification.
 * npm run build:public && node tools/qa/engine-profile.cjs [build-dir]
 * PZ_SOFTWARE_GL=0 selects the normal browser GPU instead of SwiftShader.
 * Use PZ_PROFILE_SITES, PZ_PROFILE_FRAMES, PZ_PROFILE_WARMUP to limit a run.
 * A fresh browser context and isolated IndexedDB are used for each district.
 */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),os=require('node:os'),{performance}=require('node:perf_hooks'),{chromium}=require('playwright');
const {scenarios}=require('./district-tour.cjs');
const root=path.resolve(process.argv[2]??'dist'),types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
const count=(name,fallback,min)=>{const n=Number(process.env[name]??fallback);if(!Number.isSafeInteger(n)||n<min||n>10000)throw Error('Invalid '+name);return n;};
const metric=(report,k)=>report.metrics.find(x=>x.name===k)?.value??null;
const duration=(a,b,k)=>{const x=metric(a,k),y=metric(b,k);return x==null||y==null?null:(y-x)*1000;};
function summarizeProfile(profile){
 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map(),self=new Map(),inclusive=new Map();
 for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
 const label=n=>{const f=n.callFrame;return (f.functionName||'(anonymous)')+' '+f.url.split('/').at(-1)+':'+(f.lineNumber+1);};
 const categories={renderSubmission:/^render three\.mjs:/,ai:/^(stepInfected|perceiveInfected|clearSight) /,terrain:/^(makeCivilChunk|heightAt|normalAt) /,vegetation:/^advance interactive-vegetation/,water:/ (donor-v100|flood-domain|water-system)\.mjs:/,simulation:/^simulate game\.mjs:/,worldUpdate:/^update world-stream\.mjs:/,collision:/^(canOccupy|movePlayer|groundAt|clipPortableRange) /,interaction:/^(nearestDoor|nearestFurnishingLoot|currentInteraction) /,webGLShader:/^(getProgramInfoLog|getShaderInfoLog|compileShader|linkProgram) /,gc:/^\(garbage collector\) /};
 const totals=Object.fromEntries(Object.keys(categories).map(k=>[k,0]));
 for(let i=0;i<profile.samples.length;i++){
  const id=profile.samples[i],n=nodes.get(id),ms=(profile.timeDeltas[i]??0)/1000;if(!n)continue;
  const k=label(n);self.set(k,(self.get(k)??0)+ms);
  const seen=new Set();for(let p=id;p!==undefined;p=parent.get(p)){const f=nodes.get(p);if(f)seen.add(label(f));}
  for(const l of seen)inclusive.set(l,(inclusive.get(l)??0)+ms);
  for(const [name,pattern] of Object.entries(categories))if([...seen].some(l=>pattern.test(l)))totals[name]+=ms;
 }
 const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,20);
 return {sampledMs:profile.timeDeltas.reduce((a,n)=>a+n,0)/1000,self:top(self),inclusive:top(inclusive),categories:totals};
}
const quantiles=samples=>{const sorted=samples.slice().sort((a,b)=>a-b),q=p=>sorted[Math.ceil(p*sorted.length)-1];return {frames:samples.length,p50:q(.50),p95:q(.95),p99:q(.99),max:sorted.at(-1),mean:samples.reduce((a,n)=>a+n,0)/samples.length};};
(async()=>{
 const names=['starting-residence','apartment-b01-floor-1','clinic','supermarket','workshop-night','utility-compound','farm','woodland','estuary-wildlife'];
 const wanted=(process.env.PZ_PROFILE_SITES??names.join(',')).split(',');
 const frames=count('PZ_PROFILE_FRAMES',60,8),warmup=count('PZ_PROFILE_WARMUP',15,0),width=count('PZ_PROFILE_WIDTH',960,320),height=count('PZ_PROFILE_HEIGHT',540,240),software=process.env.PZ_SOFTWARE_GL!=='0';
 const query=process.env.PZ_PROFILE_QUERY??'',quality=process.env.PZ_PROFILE_QUALITY??'low';assert.ok(['low','high','auto'].includes(quality));
 const cases=[{name:'starting-residence',state:null,site:'A01'},...await scenarios({includeUtility:true})];
 const selected=wanted.map(name=>{const s=cases.find(x=>x.name===name);if(!s)throw Error('Unknown scene '+name);return s;});
 const report={schema:1,conditions:{build:root,software,width,height,quality,query,frames,warmup,node:process.version,platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,availableParallelism:os.availableParallelism(),memory:os.totalmem()},scenes:[]};
 const output=process.env.PZ_PROFILE_OUTPUT??'qa-artifacts/engine-profile.json';
 await fs.mkdir(path.dirname(output),{recursive:true});
 const url=await new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port)));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:software?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:['--disable-dev-shm-usage']});
  report.conditions.browser=browser.version();
  for(const scenario of selected){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1}),page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],failed=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(!r.ok())failed.push(r.status()+' '+r.url());});
   const row={scene:scenario.name,errors,failed};report.scenes.push(row);
   try{
    await cdp.send('Performance.enable');await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await page.addInitScript(()=>{
     window.profileLongTasks=[];
     if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
      new PerformanceObserver(list=>{
       for(const entry of list.getEntries())if(window.profileLongTasks.length<10000)window.profileLongTasks.push(entry.duration);
      }).observe({type:'longtask',buffered:true});
     }
    });
    const m0=await cdp.send('Performance.getMetrics'),nav=performance.now();
    await page.goto(url+'/?envDiagnostics=1&quality='+quality+'&weather=clear'+query);
    row.navigationMs=performance.now()-nav;
    if(scenario.state)await page.evaluate(async state=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},scenario.state);
    const start=performance.now();await page.locator(scenario.state?'#continue':'#new').click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});
    assert.equal(await page.locator('#menu').isHidden(),true,await page.locator('#status').textContent());
    row.initializedMs=performance.now()-start;
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    row.twoRafMs=performance.now()-start;
    const m1=await cdp.send('Performance.getMetrics');
    row.startup={taskMs:duration(m0,m1,'TaskDuration'),scriptMs:duration(m0,m1,'ScriptDuration'),v8CompileMs:duration(m0,m1,'V8CompileDuration')};
    row.rendererInfo=await page.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2'),debug=gl?.getExtension('WEBGL_debug_renderer_info');return {vendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):null,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,parallelCompile:!!gl?.getExtension('KHR_parallel_shader_compile'),gpuTimerAvailable:!!gl?.getExtension('EXT_disjoint_timer_query_webgl2')};});
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
    const sample=await page.evaluate(async({frames,warmup})=>{
     const next=()=>new Promise(requestAnimationFrame),collect=async n=>{let previous=await next();const times=[];for(let i=0;i<n;i++){const now=await next();times.push(now-previous);previous=now;}return times;};
     // Optional elapsed GPU intervals between browser frames. Read only
     // available queries and discard disjoint samples. Never wait on the GPU.
     const gpu=[],gl=document.querySelector('#view').getContext('webgl2');
     const ext=location.search.includes('gpuProfile=1')&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
     let active=null,queued=[],alive=!!ext;
     const poll=()=>{
      if(!alive||gl.isContextLost())return;
      if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);queued.push(active);active=null;}
      if(gl.getParameter(ext.GPU_DISJOINT_EXT)){queued.forEach(q=>gl.deleteQuery(q));queued=[];}
      while(queued.length&&gl.getQueryParameter(queued[0],gl.QUERY_RESULT_AVAILABLE)){
       const q=queued.shift();gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);
      }
      if(queued.length<4&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
       active=gl.createQuery();if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active);
      }
      requestAnimationFrame(poll);
     };
     if(ext)requestAnimationFrame(poll);
     const initial=await collect(frames),before=window.hillviewEnvironmentDiagnostics();
     for(let i=0;i<warmup;i++)await next();
     const stable=await collect(frames),after=window.hillviewEnvironmentDiagnostics(),resource=performance.getEntriesByType('resource');
     alive=false;
     if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(active);}
     queued.forEach(q=>gl.deleteQuery(q));
     return {initial,stable,before,after,gpu,longTasks:window.profileLongTasks,resources:{requests:resource.length,transferBytes:resource.reduce((a,r)=>a+r.transferSize,0),encodedBytes:resource.reduce((a,r)=>a+r.encodedBodySize,0),moduleBytes:resource.filter(r=>r.name.endsWith('.mjs')).reduce((a,r)=>a+r.encodedBodySize,0)}};
    },{frames,warmup});
    const {profile}=await cdp.send('Profiler.stop'),m2=await cdp.send('Performance.getMetrics');
    row.initial=quantiles(sample.initial);row.afterWarmup=quantiles(sample.stable);row.resources=sample.resources;
    row.gpuIntervalsMs=sample.gpu.length?quantiles(sample.gpu):null;
    row.longTasksMs=sample.longTasks.length?quantiles(sample.longTasks):null;
    row.acceleration=sample.after.acceleration;
    if(new URLSearchParams(query).get('kernels')?.split(',').includes('terrain')){
     assert.equal(row.acceleration?.state,'ready',row.acceleration?.reason);
     assert.ok(row.acceleration.calls>0,'Terrain profiling must execute accelerated batches');
    }
    row.profile=summarizeProfile(profile);row.sample={taskMs:duration(m1,m2,'TaskDuration'),scriptMs:duration(m1,m2,'ScriptDuration'),v8CompileMs:duration(m1,m2,'V8CompileDuration'),heapBefore:metric(m1,'JSHeapUsedSize'),heapAfter:metric(m2,'JSHeapUsedSize')};
    const compact=d=>({renderer:d.renderer,mode:d.renderMode,ratio:d.renderBudget.ratio,framebuffer:d.framebuffer,sites:d.activeSites.map(a=>a.id),light:d.flashlight&&{active:d.flashlight.active,spots:d.flashlight.spots,points:d.flashlight.points,shadows:d.flashlight.shadows},renderActivity:d.renderActivity});
    row.before=compact(sample.before);row.after=compact(sample.after);if(scenario.site)assert.ok(row.after.sites.includes(scenario.site),'expected site not mounted');
    // Check real keyboard/UI readiness independently of the timed frame sample.
    await page.keyboard.press('KeyI');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Inventory',null,{timeout:10000});
    await page.locator('#close').click();row.inventoryInputVerified=true;
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
   }catch(e){row.error=e.message;process.exitCode=1;}finally{await context.close();}
   console.log(JSON.stringify({scene:row.scene,initializedMs:row.initializedMs,twoRafMs:row.twoRafMs,initial:row.initial,afterWarmup:row.afterWarmup,renderer:row.after?.renderer,light:row.after?.light,error:row.error}));
   await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');
  }
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
