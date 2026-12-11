/* Actual public game before/after, same authored saves and quality. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const after=path.resolve('dist'),before=process.argv[2]?path.resolve(process.argv[2]):null,output=process.env.QA_OUTPUT??'qa-artifacts/wildlife-native';
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
async function run(){
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{createFarm}=await import('../../game/src/world/district-extensions.mjs'),{heightAt,shorelineAt}=await import('../../game/src/world/civil-mesh.mjs'),{installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),farm=await createFarm(),p=farm.localToWorld([0,.04,-4]),q=farm.localToWorld([0,0,1]);farm.dispose();reset();
 const seed=(name,p,q)=>{const s=newGame(p);s.world.time=12*3600;s.player.yaw=Math.atan2(-(q[0]-p[0]),-(q[2]-p[2]));return {name,s};};
 const x=shorelineAt(150)-3.5,scenes=[seed('G01',p,q),seed('I01',[x,heightAt(x,150),150],[x+10,0,150]),seed('I01-road',[259,heightAt(259,150),150],[280,0,150])];
 if(process.env.QA_SITE==='A01')scenes.push(seed('A01',[64.5,0,75],[64.5,0,72]));
 const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://local'),prefix=url.pathname.split('/')[1],root=prefix==='before'?before:after;if(!root)throw Error();const rel=url.pathname.slice(prefix.length+1),src=path.resolve(root,'.'+(rel==='/'?'/index.html':rel));if(!src.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(src)]??'application/octet-stream');res.end(await fs.readFile(src));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}),report=[];
 try{
  for(const t of scenes.filter(v=>!process.env.QA_SITE||v.name===process.env.QA_SITE))for(const build of before?['before','after']:['after']){
   const page=await browser.newPage({viewport:{width:800,height:560},deviceScaleFactor:1}),errors=[],bad=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200));});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
   try{
    // The game uses absolute asset paths, so use a separate root server for each build.
    const dir=build==='before'?before:after,http=createServer(async(req,res)=>{try{const rel=new URL(req.url,'http://local').pathname,src=path.resolve(dir,'.'+(rel==='/'?'/index.html':rel));if(!src.startsWith(dir+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(src)]??'application/octet-stream');res.end(await fs.readFile(src));}catch{res.statusCode=404;res.end();}});
    await new Promise(r=>http.listen(0,'127.0.0.1',r));
    try{
     await page.goto('http://127.0.0.1:'+http.address().port+'/?envDiagnostics=1&weather=clear&quality='+(process.env.QA_QUALITY??'low')+'&infected=off');
     await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},t.s);
     const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
     await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});
     assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');const startMs=Date.now()-start;
     if(t.name==='G01')await page.waitForFunction(n=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.id==='G01'&&a.wildlife===n),build==='after'?5:4,{timeout:60000});
     if(t.name.startsWith('I01'))await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().wildlife?.active===1,null,{timeout:60000});
     if(build==='after'&&t.name==='I01'&&process.env.QA_QUALITY==='high')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().wildlife?.atlasStatus==='ready',null,{timeout:60000});
     await page.waitForTimeout(1200);
     const benchmark=await page.evaluate(()=>new Promise(resolve=>{let last=null,a=[];function f(t){if(last!==null)a.push(t-last);last=t;if(a.length>=16){a.sort((a,b)=>a-b);resolve({frames:a.length,p50Ms:a[Math.floor(a.length*.5)],p95Ms:a[Math.ceil(a.length*.95)-1]});}else requestAnimationFrame(f);}requestAnimationFrame(f);}));
     const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
     const entry={scene:t.name,build,startMs,benchmark,framebuffer:d.framebuffer,render:d.renderer,health:d.health,position:d.position,renderMode:d.renderMode,wildlife:d.wildlife,hen:d.activeSites.find(a=>a.id==='G01')?.hens??null,roads:d.modularRoads,errors,bad};report.push(entry);console.log('WILDLIFE',JSON.stringify(entry));assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.equal(d.renderMode,'webgl2');assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});
     // Direct canvas snapshot avoids compositor screenshot timeout on SwiftShader.
     try{const img=build==='after'?await page.evaluate(()=>window.hillviewWildlifeCapture('eye')):null;if(img)await fs.writeFile(output+'/'+t.name+'-'+build+'.jpg',Buffer.from(img.split(',')[1],'base64'));
      if(build==='after'&&t.name!=='A01'){const overhead=await page.evaluate(id=>window.hillviewWildlifeCapture(id),t.name);if(overhead)await fs.writeFile(output+'/'+t.name+'-overhead.jpg',Buffer.from(overhead.split(',')[1],'base64'));}}
     catch(e){entry.captureError=String(e);console.log('CAPTURE_ERROR',t.name,e.message);}
     if(build==='after'&&t.name==='G01'){await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.find(a=>a.id==='G01')?.hens?.records.length===5,null,{timeout:20000});await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save game',exact:true}).click();await page.waitForTimeout(400);await page.reload();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.hens?.records.length===5),null,{timeout:90000});entry.reload=true;}
    }finally{http.close();}
   }finally{await page.close();await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));}
  }
 }finally{await browser.close();server.close();}
}
run().catch(e=>{console.error('WILDLIFE_FAIL',e);process.exitCode=1;});
