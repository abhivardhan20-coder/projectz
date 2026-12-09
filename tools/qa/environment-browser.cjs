/* Smoke and instrument the exact distributed page, without a debug renderer. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]??'dist'),hasWave=process.argv[3]!=='baseline';
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png'};
const summary=a=>{
 if(!a.length)return null;
 const sorted=a.toSorted((x,y)=>x-y),q=p=>sorted[Math.floor((sorted.length-1)*p)];
 return {samples:a.length,mean:+(a.reduce((a,b)=>a+b,0)/a.length).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99)};
};
const server=createServer(async(req,res)=>{try{
 const src=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));
 if(!src.startsWith(root+path.sep))throw Error();
 res.setHeader('Content-Type',types[path.extname(src)]??'application/octet-stream');
 res.end(await fs.readFile(src));
 }catch{res.statusCode=404;res.end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1}),errors=[],badResources=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(!r.ok())badResources.push([r.status(),r.url()]);});
  await page.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype;
   let draw=0,tri=0,last=0;
   const buffer=[];
   for(const [name,ci,ii] of [['drawArrays',2,null],['drawElements',1,null],['drawArraysInstanced',2,3],['drawElementsInstanced',1,4]]){
    const original=proto[name];
    proto[name]=function(...args){draw++;if(args[0]===this.TRIANGLES)tri+=Math.floor(args[ci]/3)*(ii===null?1:args[ii]);return original.apply(this,args);};
   }
   function collect(t){
    if(last&&draw){buffer.push({ms:t-last,draw,tri});if(buffer.length>1024)buffer.shift();}
    last=t;draw=tri=0;requestAnimationFrame(collect);
   }
   requestAnimationFrame(collect);
   window.readEnvironmentBench=()=>buffer.splice(0);
  });
  const waitReady=async()=>{await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');};
  const save=async()=>{await page.locator('#pause').click();await page.getByRole('button',{name:'Save game'}).click();await page.getByText('Saved to IndexedDB',{exact:true}).waitFor();};
  const resume=()=>page.locator('#close').click();
  const measure=async(ms)=>{await page.evaluate(()=>window.readEnvironmentBench());await page.waitForTimeout(ms);const arr=await page.evaluate(()=>window.readEnvironmentBench());
   const stats=summary(arr.map(x=>x.ms));
   const diagnostics=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics?.()??null);
   return {diagnostics,fps:stats?+(1000/stats.mean).toFixed(2):null,frameMs:stats,drawCalls:summary(arr.map(x=>x.draw)),triangles:summary(arr.map(x=>x.tri))};
  };
  const idb=async (initial=null)=>page.evaluate(initial=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('projectz-hillview-alpha-v1',1);req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('saves',initial?'readwrite':'readonly'),store=tx.objectStore('saves');
    const get=store.get('current');let record;get.onsuccess=()=>{record=get.result;if(initial){record.player.position=initial;record.player.yaw=-Math.PI/2;store.put(record,'current');}};
    tx.oncomplete=()=>{db.close();resolve(record);};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
   };
  }),initial);
  const url='http://127.0.0.1:'+server.address().port,report={width:800,height:450,scenarios:{},mode:hasWave?'environment':'baseline'};
  await page.goto(url+'/?envDiagnostics=1&weather=clear');const start=Date.now();
  await page.getByRole('button',{name:'New game'}).click();await waitReady();
  report.startMs=Date.now()-start;
  report.renderer=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);});
  assert.ok(report.renderer);
  await page.waitForTimeout(8000);report.scenarios.a01=await measure(9000);await save();
  async function stage(position,weather='clear'){
   await idb(position);await page.goto(url+'/?envDiagnostics=1&weather='+weather);
   await page.getByRole('button',{name:'Continue saved game'}).click();await waitReady();await page.waitForTimeout(5000);
  }
  await stage([282,-.60,75]);
  if(hasWave)await page.getByText(/Wading/).waitFor({timeout:30000});
  report.scenarios.estuaryShallow=await measure(8500);await save();
  const initial=[292,-2.8,75];await stage(initial,'storm');
  if(hasWave)await page.getByText(/Swimming/).waitFor({timeout:30000});
  report.scenarios.estuaryDeepStorm=await measure(9000);
  if(hasWave&&process.env.PZ_ENV_SCREENSHOT)await page.screenshot({path:process.env.PZ_ENV_SCREENSHOT});
  await page.keyboard.down('KeyW');await page.waitForTimeout(7500);await page.keyboard.up('KeyW');await save();const result=await idb();
  assert.ok(result.player.position[0]>initial[0]+.2);
  if(hasWave){assert.ok(result.player.position[1]>-1.5);assert.equal(result.world.environment?.version,1);assert.ok(result.world.environment.water);}
  await page.reload();await page.getByRole('button',{name:'Continue saved game'}).click();await waitReady();
  if(hasWave)await page.getByText(/Swimming/).waitFor({timeout:30000});
  await save();const loaded=await idb();assert.ok(Math.abs(loaded.player.position[0]-result.player.position[0])<1);
  assert.deepEqual(errors,[]);assert.deepEqual(badResources,[]);
  report.playerBeforeReload=result.player.position;report.playerAfterReload=loaded.player.position;
  console.log(JSON.stringify(report,null,2));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
