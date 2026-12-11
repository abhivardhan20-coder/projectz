/* Actual pinned native runtime browser evidence, not Adventurer retargeting.
 * Serve the audited dist from a disposable local QA server; never ship this UI. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/clothing-r01-browser',serve=servePublic(path.resolve('dist')),errors=[],report={method:'Chromium SwiftShader; native renderer.info and completed render wall times; not a hardware benchmark or clipping certification',inspection:[],infected:[],errors};
const server=createServer((req,res)=>{if(req.url==='/qa-clothing'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#20282d;color:#f1f0e9;font:16px Arial}header{height:40px;display:flex;align-items:center;justify-content:center}canvas{display:block}</style></head><body><header id="label">Civilian Clothing R01</header></body></html>');return;}return serve(req,res);});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1280,height:760},deviceScaleFactor:1});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/qa-clothing');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),C=await import('/game/src/assets/characters/clothing/clothing-r01/index.mjs'),{makeInfectedModel}=await import('/game/src/world/infected-view.mjs');
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1280,720);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;document.body.append(renderer.domElement);
   const scene=new T.Scene();scene.background=new T.Color(0x20282d);scene.add(new T.HemisphereLight(0xf5f0dc,0x787f87,2.1));
   const key=new T.DirectionalLight(0xfff0d6,2.5);key.position.set(4,5,6);scene.add(key);
   const fill=new T.DirectionalLight(0xd1e3fa,1.7);fill.position.set(-4,3,-3);scene.add(fill);
   const camera=new T.OrthographicCamera(-4.5,4.5,4.5*720/1280,-4.5*720/1280,.05,60);
   const pool=C.createMaterialPool(T),outfits=[],infected=[];
   const recipes=[['TF-04','SH-01','SN-03','CP-02'],['LS-01','HD-03','CT-02','JN-05','BT-06','BN-05','SC-03','GL-03'],['TF-06','TR-04','BT-02','GL-02','BL-02'],['LS-01','HD-02',{id:'RJ-02',hood:'up'},'JN-04','GL-02','BT-01','CP-02','SC-03','BL-03']];
   for(let i=0;i<recipes.length;i++){const outfit=C.createInspectionOutfit(T,recipes[i],{pool,lod:2,condition:i===3?{dirt:.4,wetness:.65,wear:.3}:{}});outfit.group.position.x=(i-1.5)*1.7;scene.add(outfit.group);outfits.push(outfit);}
   function view(side){camera.position.set(side?4.1:0,side?2.6:2.05,9.5);camera.lookAt(0,.94,0);}
   function measure(){let samples=[];for(let i=0;i<4;i++){const start=performance.now();renderer.render(scene,camera);renderer.getContext().finish();samples.push(performance.now()-start);}samples.sort((a,b)=>a-b);const result={drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:(samples[1]+samples[2])/2};if(!result.drawCalls||!result.triangles||!Number.isFinite(result.medianCompletedRenderMs))throw Error('Invalid clothing renderer metrics');return result;}
   window.renderInspection=(pose,lod,side=false,phase=.31)=>{view(side);for(const outfit of outfits){outfit.setLOD(lod);outfit.setPose(pose,phase);C.assertLegacyRig(T,outfit.rig);}document.querySelector('#label').textContent='Legacy inspection · Summer / Winter / Work / Layered rain · '+pose+' · LOD'+lod+(side?' · oblique':' · front');const metrics=measure();return {pose,lod,side,phase,...metrics,slots:outfits.map(o=>o.outfit.garments.map(g=>g.variant.slot)),outfitStats:outfits.map(o=>o.stats())};};
   window.beginInfected=()=>{for(const o of outfits)o.dispose();outfits.length=0;for(let i=0;i<6;i++){const m=makeInfectedModel(i,pool);scene.add(m.root);infected.push(m);}};
   window.renderInfected=(mode,phase=.39)=>{view(mode==='dead');for(let i=0;i<infected.length;i++){const m=infected[i];m.pose({mode,position:[(i-2.5)*1.4,0,0],yaw:0,phase,elapsed:.45});C.assertLegacyRig(T,m.rig);}document.querySelector('#label').textContent='Existing native infected · six authored outfits · '+mode+' · LOD2';return {mode,phase,...measure(),actorCount:infected.length};};
   window.finishClothing=()=>{for(const o of outfits)o.dispose();for(const a of infected)a.dispose();pool.dispose();renderer.dispose();return pool.stats();};
   window.clothingInfo={threeRevision:T.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  });
  report.renderer=await page.evaluate(()=>window.clothingInfo);
  for(const lod of [0,1,2])for(const pose of ['rest','idle','walk','run','crouch','reach','carry']){
   const result=await page.evaluate(({pose,lod})=>window.renderInspection(pose,lod,false,.31),{pose,lod});report.inspection.push(result);
   if(lod!==1)await page.screenshot({path:out+'/inspection-lod'+lod+'-'+pose+'.png',timeout:30000});
  }
  for(const pose of ['walk','crouch','reach','carry']){const result=await page.evaluate(pose=>window.renderInspection(pose,0,true,.67),pose);report.inspection.push(result);await page.screenshot({path:out+'/inspection-oblique-'+pose+'.png',timeout:30000});}
  await page.evaluate(()=>window.beginInfected());
  for(const mode of ['idle','walk','chase','strike','stagger','dead']){const result=await page.evaluate(mode=>window.renderInfected(mode),mode);report.infected.push(result);await page.screenshot({path:out+'/infected-'+mode+'.png',timeout:30000});}
  assert.deepEqual(await page.evaluate(()=>window.finishClothing()),{materials:0,textures:0});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({renderer:report.renderer,inspectionSamples:report.inspection.length,infectedSamples:report.infected.length,inspection:report.inspection.map(({pose,lod,drawCalls,triangles,medianCompletedRenderMs})=>({pose,lod,drawCalls,triangles,medianCompletedRenderMs})),infected:report.infected},null,2));await page.close();
 }catch(error){report.failure=String(error);throw error;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
