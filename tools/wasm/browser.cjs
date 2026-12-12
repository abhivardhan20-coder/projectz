// Run against the actual public output and Vercel CSP. No mock WebAssembly.
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const server=createServer(require('../qa/public-http.cjs').servePublic(resolve(process.argv[2]??'dist')));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined});
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto('http://127.0.0.1:'+server.address().port+'/');
  assert.match(response.headers()['content-security-policy'],/script-src 'self' 'wasm-unsafe-eval';/);
  const result=await page.evaluate(async()=>{
   const {acceleration:a}=await import('./game/src/wasm/runtime.mjs');
   const {makeCivilChunk:chunk,terrainHeightfield:field}=await import('./game/src/world/civil-mesh.mjs');
   const {createTerrainJobs}=await import('./game/src/wasm/terrain-jobs.mjs');
   function workload(){
    const times=[],values=[];
    for(let pass=0;pass<10;pass++){
     const start=performance.now();
     for(let k=0;k<100;k++){
      const d=chunk(k%10,Math.floor(k/10));
      if(pass===9)values.push(...d.position,...d.normal);
     }
     if(pass>=2&&pass<9)times.push(performance.now()-start);
    }
    return {values,ms:times.sort((a,b)=>a-b)[3]};
   }
   const js=workload(),expected=field(7,8,256).values;
   if(!await a.start(['terrain']))throw Error(a.stats().reason);
   const wasm=workload();
   if(wasm.values.length!==js.values.length||!wasm.values.every((v,i)=>Object.is(v,js.values[i])))throw Error('Browser terrain mismatch');
   const jobs=createTerrainJobs({current:()=>true});
   const transfers=[];
   try{
    for(let tick=0;tick<10;tick++){
     const start=performance.now();
     const r=await jobs.request({i:7,j:8,resolution:256,generation:1,revision:0,tick});
     transfers.push(performance.now()-start);
     if(r?.backend!=='wasm'||!r.values.every((v,i)=>Object.is(v,expected[i])))throw Error('Worker parity');
    }
   }finally{jobs.close();}
   const stats=a.stats();a.dispose();
   return {js100ms:js.ms,wasm100ms:wasm.ms,stats,worker256ms:transfers};
  });
  assert.equal(result.stats.state,'ready');assert.equal(result.stats.calls,1000);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({chromium:browser.version(),...result}));
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
