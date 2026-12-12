/* Exact real-browser RGBA parity for the R03 host display optimization. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const {servePublic,headers}=require('./public-http.cjs'),serve=servePublic(path.resolve('dist'));
const server=createServer((req,res)=>{if(req.url==='/traffic-display-qa'){res.writeHead(200,{...headers,'Content-Type':'text/html'});res.end('<!doctype html><title>Traffic display byte equivalence</title>');}else return serve(req,res);});
(async()=>{
 let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/traffic-display-qa');
  const result=await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{createTrafficInfrastructureKit}=await import('/game/src/assets/infrastructure/traffic.mjs'),{createTrafficVisualClock,trafficVisualPatch,prepareTrafficDisplayVariants,trafficFixturePlan}=await import('/game/src/world/traffic-dressing.mjs');
   const kit=createTrafficInfrastructureKit({THREE:T}),clock=createTrafficVisualClock(),rows=[],keys=new Set();
   const digest=async canvas=>{const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;const hash=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');};
   const material=h=>{let mat=null;h.root.traverse(o=>{if(o.isMesh&&o.material?.name?.startsWith('graphic~ped_'))mat=o.material;});if(!mat?.map?.image)throw Error('Actual pedestrian display map missing');return mat;};
   try{
    // Count the exact 128x128 scratch-symbol readbacks on a fresh document
    // before any parity reference or game assembly has warmed the donor.
    const read=CanvasRenderingContext2D.prototype.getImageData;let readbacks=0,prepared=0,afterWarmup=0;
    CanvasRenderingContext2D.prototype.getImageData=function(x,y,w,h,...args){if(w===128&&h===128)readbacks++;return read.call(this,x,y,w,h,...args);};
    try{
     prepared=await prepareTrafficDisplayVariants(kit);
     if(kit.resources().instances!==0)throw Error('Temporary traffic instance retained');
     const initial=readbacks,real=[];
     try{
      for(const p of trafficFixturePlan().filter(p=>p.signal==='pedestrian')){
       const state=trafficVisualPatch('pedestrian',clock(0,false));
       real.push(kit.create(p.id,{...p.options,...state,instanceId:'warm:'+p.identity}));
      }
      if(real.length!==8)throw Error('Expected all eight canonical pedestrian fixtures');
      for(const power of [false,true])for(let i=0;i<45;i++){
       const patch=trafficVisualPatch('pedestrian',clock(i*48,power));
       for(const h of real)if(h.state.power!==patch.power||h.state.pedestrian!==patch.pedestrian||h.state.countdown!==patch.countdown){
        const result=h.command({type:'patch',patch});if(!result.ok)throw Error(result.reason);
       }
      }
      afterWarmup=readbacks-initial;
     }finally{for(const h of real)h.dispose();}
     if(prepared!==7||initial!==7||afterWarmup!==0)throw Error('Unexpected readbacks '+JSON.stringify({prepared,initial,afterWarmup}));
    }finally{CanvasRenderingContext2D.prototype.getImageData=read;}
    for(let i=0;i<45;i++){
     const s=clock(i*48,true),p=trafficVisualPatch('pedestrian',s),old={power:s.powered,pedestrian:s.pedestrian,countdown:s.countdown};
     const key=JSON.stringify([old,p]);if(keys.has(key))continue;keys.add(key);
     const opts={lod:1,condition:'weathered',wear:.35},a=kit.create('TRAFFIC_PedestrianSignal',{...opts,...old,instanceId:'original:'+i}),b=kit.create('TRAFFIC_PedestrianSignal',{...opts,...p,instanceId:'canonical:'+i});
     try{const ma=material(a),mb=material(b);rows.push({phase:s.pedestrian,countdown:s.countdown,canonical:p.countdown,originalHash:await digest(ma.map.image),canonicalHash:await digest(mb.map.image),originalEmission:ma.emissiveIntensity,canonicalEmission:mb.emissiveIntensity});}finally{a.dispose();b.dispose();}
    }
    return {rows,live:kit.resources().instances,prepared,afterWarmup};
   }finally{kit.dispose();}
  });
  assert.equal(result.live,0);assert.equal(result.prepared,7);assert.equal(result.afterWarmup,0);assert.equal(result.rows.length,12);assert.deepEqual(errors,[]);
  for(const row of result.rows){assert.equal(row.canonicalHash,row.originalHash,'Actual pixels changed: '+JSON.stringify(row));assert.equal(row.originalEmission,row.canonicalEmission);}
  const walk=result.rows.filter(r=>r.phase==='walk'),clearance=result.rows.filter(r=>r.phase==='clearance');
  assert.equal(walk.length,7);assert.equal(new Set(walk.map(r=>r.canonicalHash)).size,1);assert.equal(new Set(clearance.map(r=>r.canonicalHash)).size,4);
  await fs.mkdir('qa-artifacts',{recursive:true});await fs.writeFile('qa-artifacts/traffic-display-parity.json',JSON.stringify(result,null,2)+'\n');
  console.log('PASS: seven original display textures prepared; zero symbol readbacks over all eight actual fixtures and full phase cycles; native R03 pixel equivalence across all twelve powered visual keys');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
