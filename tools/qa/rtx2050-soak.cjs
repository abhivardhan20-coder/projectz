/* Physical Windows RTX 2050 acceptance, not a software simulation.
 * Isolated browser profiles; authored save fixtures; no user-save access. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{execFileSync}=require('node:child_process');
const {performance}=require('node:perf_hooks');
const scenes=['residential-street','apartment-b01-floor-1','clinic','supermarket','workshop-night','utility-compound','farm','woodland','estuary-wildlife'];
const output=path.resolve('qa-artifacts/rtx2050-soak');
function deadline(p,ms,label){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' exceeded '+ms+' ms')),ms);})]).finally(()=>clearTimeout(timer));}
function stats(values){assert.ok(values.length>0);const sorted=values.slice().sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];return {samples:sorted.length,p50:q(.5),p95:q(.95),p99:q(.99),max:sorted.at(-1)};}
async function main(){
 assert.equal(process.platform,'win32','This gate requires physical Windows/Direct3D11; software CI cannot pass it');
 const seconds=Number(process.env.PZ_SOAK_SECONDS_PER_DISTRICT??120);
 assert.ok(Number.isInteger(seconds)&&seconds>=60&&seconds<=3600,'Invalid soak duration; minimum 60 seconds per district');
 const quality=process.env.PZ_SOAK_QUALITY??'auto';assert.ok(['auto','low','high'].includes(quality));
 const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 assert.equal(execFileSync('git',['status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim(),'','Tracked checkout must be clean');
 await fs.mkdir(output,{recursive:true});
 const manifest=path.join(output,'build-manifest.json');
 execFileSync(process.execPath,['tools/validation/audit-public-build.mjs','dist'],{stdio:'inherit',env:{...process.env,PZ_BUILD_MANIFEST:manifest}});
 const report={schema:1,commit,manifestSHA256:JSON.parse(await fs.readFile(manifest,'utf8')).manifestSHA256,scope:'nine independent active gameplay scenes; not a continuous interdistrict traversal',secondsPerDistrict:seconds,quality,browser:null,scenes:[],passed:false};
 const write=()=>fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 await write();
 const {chromium}=require('playwright'),{scenarios}=require('./district-tour.cjs'),{installGpuTrace}=require('./gpu-trace.cjs');
 const all=await scenarios({includeUtility:true});
 const server=createServer(require('./public-http.cjs').servePublic(path.resolve('dist')));
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 let browser;
 try{
  browser=await chromium.launch({headless:false,executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=d3d11']});
  report.browser=browser.version();
  const url='http://127.0.0.1:'+server.address().port;
  for(const name of scenes){
   const scenario=all.find(s=>s.name===name);assert.ok(scenario,'Missing authored scene '+name);
   const row={scene:name,passed:false,errors:[],failedRequests:[],samples:[]};report.scenes.push(row);
   const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});
   try{
    const page=await context.newPage();page.setDefaultTimeout(90000);
    page.on('pageerror',e=>row.errors.push(String(e)));page.on('crash',()=>row.errors.push('Browser page crashed'));
    page.on('console',m=>{if(m.type()==='error'||/shader error|context lost|gl_invalid/i.test(m.text()))row.errors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)row.failedRequests.push(r.status()+' '+new URL(r.url()).pathname);});
    page.on('requestfailed',r=>row.failedRequests.push(r.failure()?.errorText+' '+new URL(r.url()).pathname));
    await page.addInitScript(installGpuTrace);
    await page.goto(url+'/?envDiagnostics=1&quality='+quality+'&weather=clear');
    await page.evaluate(async state=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},scenario.state);
    await page.locator('#continue').click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'));
    assert.equal(await page.locator('#menu').isHidden(),true,await page.locator('#status').textContent());
    await page.bringToFront();
    const initial=await page.evaluate(()=>{const d=window.hillviewEnvironmentDiagnostics(),gl=document.querySelector('#view').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {backend:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,framebuffer:d.framebuffer,incidents:d.graphicsRecovery.incidents,context:d.graphicsContextLost,mode:d.renderMode,position:d.position};});
    assert.match(initial.backend??'',/NVIDIA.*RTX\s*2050/i,'Reference RTX 2050 not selected');
    assert.match(initial.backend,/Direct3D\s*11|D3D11/i);assert.doesNotMatch(initial.backend,/SwiftShader|Microsoft Basic|WARP|software/i);
    assert.deepEqual(initial.framebuffer,{width:1920,height:1080,compliant:true});assert.equal(initial.mode,'webgl2');assert.equal(initial.context,false);assert.equal(initial.incidents,0);
    row.initial=initial;console.log('PHYSICAL',name,initial.backend);
    const samples=[];const start=performance.now();
    for(let elapsed=0;elapsed<seconds*1000;elapsed=performance.now()-start){
     // Ordinary camera turns keep new surfaces visible without a debug teleport.
     // Do not count menu time as active play.
     const key=row.samples.length%2?'ArrowRight':'ArrowLeft';
     await page.keyboard.down(key);try{await page.waitForTimeout(240);}finally{await page.keyboard.up(key);}
     const result=await deadline(page.evaluate(async({incidents,duration})=>{
      const times=[],start=performance.now();let previous=null;
      const t0=window.__hillviewTrace().latest;
      while(performance.now()-start<duration){
       const now=await new Promise(requestAnimationFrame);
       const d=window.hillviewEnvironmentDiagnostics();
       if(document.hidden||!document.querySelector('#menu').hidden||!document.querySelector('#overlay').hidden||!d.sessionActive||d.health<=0||d.graphicsContextLost||d.graphicsRecovery.incidents!==incidents||!d.framebuffer?.compliant||d.framebuffer.width!==1920||d.framebuffer.height!==1080||d.renderer.calls<=0)throw Error('Active native gameplay interrupted');
       if(previous!==null)times.push(now-previous);previous=now;
      }
      const t=window.__hillviewTrace(),d=window.hillviewEnvironmentDiagnostics();
      if(t.errors||t.losses||t.latest.id!==t0.id||t.latest.submissions<=t0.submissions)throw Error('GPU trace failed or rendering stopped');
      return {times,elapsed:performance.now()-start,renderer:d.renderer,trace:t.latest,position:d.position};
     },{incidents:initial.incidents,duration:Math.min(10000,Math.max(1000,seconds*1000-elapsed))}),35000,name+' sample');
     samples.push(...result.times);delete result.times;row.samples.push(result);
     assert.deepEqual(row.errors,[]);assert.deepEqual(row.failedRequests,[]);
     await write();
    }
    row.elapsedMs=performance.now()-start;row.activeSampleMs=row.samples.reduce((n,s)=>n+s.elapsed,0);row.frames=stats(samples);
    assert.ok(row.activeSampleMs>=seconds*1000-10000,'Insufficient active gameplay observation');
    await page.keyboard.press('KeyI');await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor();
    await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelector('#overlay').hidden);
    const trace=await page.evaluate(()=>window.__hillviewTrace());assert.equal(trace.errors,0);assert.equal(trace.losses,0);
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.failedRequests,[]);
    row.trace=trace;row.passed=true;console.log('PASS',name,JSON.stringify(row.frames));
   }catch(e){row.failure=String(e?.stack??e);throw e;}finally{await context.close();await write();}
  }
  assert.equal(report.scenes.length,scenes.length);report.passed=report.scenes.every(s=>s.passed);await write();
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
