// Test-only barriers inside the unminified host. The separate presentation
// gate runs the unchanged public host, including failed registry requests.
const fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http');
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{headers,servePublic}=require('./public-http.cjs');
const viewports=[[1280,720],[1366,768],[1920,1080],[2048,1152],[2560,1440],[3840,2160],[3440,1440],[1920,1200],[360,640],[800,420]];
const out='qa-artifacts/live-loading';
async function matrix(page,screen){
 const art={initial:'art',continue:'continue-art','world-streaming':'world-art','native-assets':'native-art'}[screen];
 await page.locator('#session-loading-'+art).evaluate(i=>i.decode());
 for(const [width,height] of viewports){
  await page.setViewportSize({width,height});
  const issues=await page.evaluate(async screen=>{
   await document.fonts.ready;
   const layer=document.querySelector('#session-loading'),bad=[];
   for(const sel of ['.session-loading-brand','#session-loading-heading','#session-loading-progress-slot','#status','#loading-count','#session-loading-location']){
    const el=layer.querySelector(sel);if(!el.getClientRects().length)continue;
    const r=el.getBoundingClientRect();
    if(r.left<-.5||r.top<-.5||r.right>innerWidth+1||r.bottom>innerHeight+1||r.width<=0||r.height<=0)bad.push([sel,r.toJSON()]);
   }
   const brand=layer.querySelector('.session-loading-brand').getBoundingClientRect(),heading=layer.querySelector('h2').getBoundingClientRect();
   if(brand.bottom>heading.top)bad.push('overlap');
   if(layer.dataset.screen!==screen||layer.scrollWidth>innerWidth||layer.scrollHeight>innerHeight)bad.push('screen/overflow');
   if(!document.fonts.check('20px "Bebas Neue"'))bad.push('font');
   return bad;
  },screen);
  assert.deepEqual(issues,[],screen+' '+width+' '+JSON.stringify(issues));
  if(width===1920&&height===1080||width===360)await page.screenshot({path:out+'/'+screen+'-'+width+'.png'});
 }
 await page.setViewportSize({width:1920,height:1080});
}
async function run(){
 await fs.mkdir(out,{recursive:true});
 const serve=servePublic(path.resolve('dist')),host='/game/src/host/game.mjs';
 let source=await fs.readFile('.'+host,'utf8');
 const hold=(anchor,name,condition='true')=>{
  assert.ok(source.includes(anchor),anchor);
  source=source.replace(anchor,'if('+condition+')await window.hold("'+name+'");\n '+anchor);
 };
 hold('setupRenderer(graphicsOptions);','initial');
 hold("const res=await fetch('game/data/native-registry.json')",'registry');
 hold('const construction=buildNativeWorld','resources');
 hold('state=saved??newGame','restore','saved');
 hold('await submitInitialFrame','frame');
 hold('if(overBudget){','tiles',"measurement?.label==='Terrain tiles'&&measurement.completed>=measurement.total/2&&measurement.completed<measurement.total&&overBudget");
 source=source.replace('inspect:()=>saveStore.inspect(message=>','inspect:async()=>{await window.hold("inspect");return saveStore.inspect(message=>')
  .replace('stage(generation,message)),confirm:', 'stage(generation,message));},confirm:')
  .replace("beforeSites:async()=>{","beforeSites:async()=>{await window.hold('stream');");
 const server=createServer((req,res)=>{
  if(req.url!==host)return serve(req,res);
  res.writeHead(200,{...headers,'Content-Type':'text/javascript'});res.end(source);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'}),errors=[];
  page.setDefaultTimeout(100000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.addInitScript(()=>{
   window.events=[];window.holds=new Set();window.flashes=0;
   window.addEventListener('hillview-loading',e=>events.push(e.detail));
   window.hold=name=>{if(holds.has(name))return;holds.add(name);window.barrier=name;return new Promise(resolve=>window.release=()=>{window.barrier=null;resolve();});};
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&weather=clear&infected=off');
  await page.evaluate(async()=>{
   const {newGame}=await import('/game/src/gameplay/survival-state.mjs'),{heightAt}=await import('/game/src/world/civil-mesh.mjs'),{createSaveStore}=await import('/game/src/persistence/save-store.mjs');
   const store=createSaveStore();await store.save(newGame([53,heightAt(53,100.5),100.5]));await store.close();
   const layer=document.querySelector('#session-loading');
   new MutationObserver(()=>{if(layer.hidden&&!document.querySelector('#menu').hidden)window.flashes++;}).observe(layer,{attributes:true,attributeFilter:['hidden']});
  });
  await page.click('#continue');
  const states=[];
  for(const [name,screen,text,capture] of [
   ['inspect','continue','Restoring saved game',true],['initial','initial','Initializing native renderer',true],
   ['registry','native-assets','Checking native asset registry'],['resources','native-assets','Preparing required world resources'],
   ['tiles','native-assets','Building distant terrain',true],['restore','continue','Restoring saved world state'],
   ['stream','world-streaming','Preparing terrain',true],['frame','world-streaming','Submitting first native 3D frame']
  ]){
   await page.waitForFunction(()=>window.barrier);
   const read=()=>page.evaluate(()=>{
    const el=id=>document.getElementById(id),p=el('loading-progress');
    return {name:window.barrier,screen:el('session-loading').dataset.screen,status:el('status').textContent,
     hidden:el('session-loading').hidden,blocked:el('menu').inert&&el('new').disabled&&el('continue').disabled&&el('hud').hidden,
     position:p.position,event:events.at(-1),length:events.length,flashes:window.flashes};
   });
   const snapshot=await read();console.log(name,snapshot.status,snapshot.position);
   assert.equal(snapshot.name,name);assert.equal(snapshot.screen,screen);assert.ok(snapshot.status.startsWith(text));
   assert.equal(snapshot.hidden,false);assert.equal(snapshot.blocked,true);assert.equal(snapshot.flashes,0);
   const e=snapshot.event;assert.equal(e.status,'running');
   assert.equal(snapshot.position,e.total===null?-1:e.completed/e.total);
   if(capture)await matrix(page,screen);
   await page.waitForTimeout(100);assert.deepEqual(await read(),snapshot);
   states.push(snapshot);await page.evaluate(()=>window.release());
  }
  await page.waitForFunction(()=>document.querySelector('#menu').hidden&&!document.querySelector('#hud').hidden);
  const evidence=await page.evaluate(()=>({events:window.events,flashes:window.flashes,buffer:window.hillviewEnvironmentDiagnostics().framebuffer}));
  assert.equal(evidence.flashes,0);assert.equal(evidence.buffer.compliant,true);
  assert.equal(new Set(evidence.events.map(e=>e.generation)).size,1);assert.equal(evidence.events.at(-1).status,'completed');
  for(const unit of ['Registry records','Terrain tiles','Road modules','Terrain cells in batch','Sites in batch']){
   assert.ok(evidence.events.some(e=>e.unit===unit&&e.total>0&&e.completed===e.total&&e.status==='completed'),unit);
  }
  assert.deepEqual(errors,[]);await fs.writeFile(out+'/report.json',JSON.stringify({viewports,states,...evidence},null,2));
  console.log('PASS: eight held operations, four live loading layouts and one native handoff');
 }finally{await browser?.close();server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
