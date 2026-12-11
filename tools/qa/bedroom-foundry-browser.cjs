/* Browser evidence: compare actual native revisions under identical lighting,
 * then capture the playable public build in real authored bedrooms.
 * The QA renderer is local to this test and never enters the public artifact. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const {servePublic}=require('./public-http.cjs');
const out='qa-artifacts/bedroom-browser',root=path.resolve('dist'),serve=servePublic(root),report={method:'Pinned Three.js, Chromium SwiftShader software rendering; renderer draw calls and completed render wall times, not hardware GPU benchmark',comparison:[],gameplay:[]},errors=[];
const server=createServer((req,res)=>{if(req.url==='/qa-bedroom'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#18212a;color:white;font:16px Arial}header{height:44px;display:flex;align-items:center;justify-content:space-around}canvas{display:block}</style></head><body><header><span>Foundry R02</span><span>Realistic R2</span></header></body></html>');return;}return serve(req,res);});
const observe=page=>{page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});};
async function targets(){
 const {installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs'),reset=installCanvasDouble(),{createNativeWorld}=await import('../../game/src/world/native-world.mjs'),{createHomeFurnisher}=await import('../../game/src/world/home-furnishings.mjs'),{canOccupy}=await import('../../game/src/player/navigation.mjs'),{sites,scale}=await import('../../game/src/world/layout.mjs'),{newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const f=createHomeFurnisher(null,{useConverted:false,useWave:true}),world=createNativeWorld({siteOptions:{textureSize:64},streamOptions:{radius:0,maxNewSites:8,maxNewTerrain:1,siteCache:0,terrainCache:0},decorateSite:a=>f.furnish(a)}),rows=[];
 try{for(const id of ['A01','A02']){
  const pos=sites.find(s=>s.id===id).center.map(x=>x*scale);for(let i=0;i<4;i++)await world.update(...pos);
  const a=world.stream.activeBuildings().find(s=>s.id===id);assert.ok(a);
  const bedrooms=a.group.userData.houseModel.recipe.rooms.filter(r=>/Bedroom/i.test(r.label));
  let selected;
  for(const room of bedrooms){
   const fs=a.furnishings.filter(x=>x.room===room.id&&x.bedroomPack);
   if(!fs.length)continue;
   const t=fs.find(x=>x.id.endsWith(':bed'))??fs[0],[x0,x1,z0,z1]=room.bounds,floor=t.localPosition[1];
   const points=[];for(let x=x0+.36;x<x1-.35;x+=.27)for(let z=z0+.36;z<z1-.35;z+=.27){const p=a.localToWorld([x,floor,z]);if(canOccupy(world,p))points.push({p,score:Math.hypot(x-t.localPosition[0],z-t.localPosition[2])});}
   points.sort((x,y)=>y.score-x.score);if(!points.length)continue;
   const p=points[0].p,target=a.localToWorld(t.collider.center),state=newGame(p);state.player.yaw=Math.atan2(p[0]-target[0],p[2]-target[2]);state.world.time=12*3600;
   selected={site:id,room:room.id,position:p,target,fixtures:fs.map(f=>({id:f.id,asset:f.asset,pack:f.bedroomPack})),state};break;
  }
  assert.ok(selected,'No reachable authored bedroom with native Foundry furniture: '+id);rows.push(selected);
 }}finally{await world.close();await f.dispose();reset();}
 return rows;
}
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:1200,height:704},deviceScaleFactor:1});observe(page);await page.goto(url+'/qa-bedroom');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{createWaveLibrary}=await import('/game/src/assets/native/hillview-wave-library.mjs'),lib=createWaveLibrary();
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1200,660);renderer.setPixelRatio(1);document.body.append(renderer.domElement);
   const scene=new T.Scene();scene.background=new T.Color(0x202a32);scene.add(new T.HemisphereLight(0xfaf6ef,0x90959e,2.0));const key=new T.DirectionalLight(0xfff1d9,2.2);key.position.set(3,6,5);scene.add(key);const fill=new T.DirectionalLight(0xe3eeff,1);fill.position.set(-3,2,-4);scene.add(fill);
   const camera=new T.OrthographicCamera(-3,3,2,-2,.05,80),retained=[];let mounted=[];
   function remove(){for(const h of mounted)h.group.removeFromParent();mounted=[];}
   function metrics(){const samples=[];for(let i=0;i<5;i++){const t=performance.now();renderer.render(scene,camera);renderer.getContext().finish();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:samples[2]};}
   window.compareBedroom=async id=>{
    remove();const result={id,lods:[]};
    for(const lod of [2,0]){
     const hs=await Promise.all(['bedroom-foundry-r02','bedroom-realistic-r02'].map(pack=>lib.create(pack,id,{lod,condition:'neat'})));retained.push(...hs);
     const boxes=hs.map(h=>new T.Box3().setFromObject(h.group,true)),sizes=boxes.map(b=>b.getSize(new T.Vector3())),w=Math.max(...sizes.map(v=>v.x)),height=Math.max(...sizes.map(v=>v.y)),depth=Math.max(...sizes.map(v=>v.z)),extent=Math.max(w,height,depth),offset=w*.65+.15;
     hs.forEach((h,i)=>{const c=boxes[i].getCenter(new T.Vector3());h.group.position.set((i===0?-offset:offset)-c.x,-boxes[i].min.y,-c.z);scene.add(h.group);});mounted=hs;
     const half=Math.max(height*.8,depth*.7,(offset+w*.65+depth*.35)/1.7,.35)*1.22;
     camera.left=-half*1200/660;camera.right=half*1200/660;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();camera.position.set(extent*.45,height*.5+extent*1.05,extent*2.7+2);camera.lookAt(0,height*.43,0);
     hs[1].group.visible=false;const foundry=metrics();hs[1].group.visible=true;hs[0].group.visible=false;const realistic=metrics();hs[0].group.visible=true;renderer.render(scene,camera);
     assertNoZero(foundry);assertNoZero(realistic);result.lods.push({lod,foundry,realistic});
     if(lod===2)remove();
    }
    return result;
   };
   function assertNoZero(m){if(!m.calls||!m.triangles||!Number.isFinite(m.medianCompletedRenderMs))throw Error('Invalid renderer metrics');}
   window.finishBedroomComparison=async()=>{remove();await lib.close();renderer.dispose();};
   window.bedroomRendererInfo={revision:T.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  });
  report.renderer=await page.evaluate(()=>window.bedroomRendererInfo);
  for(let family=1;family<=12;family++){const id='BR-'+String(family).padStart(2,'0')+'-01';const result=await page.evaluate(id=>window.compareBedroom(id),id);report.comparison.push(result);await page.screenshot({path:out+'/'+id+'-comparison.png',timeout:30000});}
  await page.evaluate(()=>window.finishBedroomComparison());await page.close();
  for(const t of await targets()){
   const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});observe(p);
   await p.goto(url+'/?envDiagnostics=1&quality=low&weather=clear&infected=off&nativeFurnishings=off&shadows=off');
   await p.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(state);await store.close();},t.state);
   const start=Date.now();await p.getByRole('button',{name:'Continue saved game'}).click();await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});
   assert.equal(await p.locator('#menu').isHidden(),true,await p.locator('#status').textContent());await p.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.some(x=>x.id===id),t.site,{timeout:60000});
   const frames=await p.evaluate(()=>new Promise(resolve=>{let prev=performance.now(),a=[];function frame(now){a.push(now-prev);prev=now;if(a.length>=13)resolve(a.slice(1));else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
   const diag=await p.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');const sorted=frames.slice().sort((a,b)=>a-b);
   const {state,...location}=t;report.gameplay.push({...location,bootMs:Date.now()-start,frameMedianMs:sorted[6],frameP95Ms:sorted[11],renderer:diag.renderer??diag.renderStats??null});
   await p.screenshot({path:out+'/'+t.site+'-playable.png',timeout:30000});await p.close();
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify(report,null,2));
 }catch(error){report.failure=String(error);throw error;}finally{report.errors=errors;await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
