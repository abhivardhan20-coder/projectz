/* QA uses the actual public game and normal IndexedDB save path. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const fixtures=[['D01','D01:waste:R05',[80.5,5.521739130434783,195.94999980926514],Math.PI],['E01','E01:waste:DUMPSTER_LOOT',[203.18,2.5847826086956522,190.59],0],['B01','B:shared:waste:R05',[172.05499990463258,2.758695652173913,87.19],0]];
const shot=(page,name)=>page.screenshot({path:'qa-artifacts/dumpster-'+name+'.jpg',type:'jpeg',quality:55,timeout:30000});
const front=(p,yaw,x=-.45,z=1.12)=>[p[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,p[1],p[2]-Math.sin(yaw)*x+Math.cos(yaw)*z];
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 await fs.mkdir('qa-artifacts',{recursive:true});const report=[];
 try{
 for(const [name,root] of [['candidate',path.resolve('dist')],...(process.argv[2]?[['baseline',path.resolve(process.argv[2])]]:[])]){
  const server=createServer(async(req,res)=>{try{const n=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!n.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(n)]??'application/octet-stream');res.end(await fs.readFile(n));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{
   for(const [site,id,pos,yaw] of (name==='baseline'?fixtures.slice(0,1):fixtures)){
    const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1}),errors=[],bad=[];
    page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
    const row={name,site,errors,bad};report.push(row);
    try{
     const url='http://127.0.0.1:'+server.address().port;
     await page.goto(url+'/?envDiagnostics=1&weather=clear&quality=low');
     const s=newGame(front(pos,yaw));s.player.yaw=yaw;s.world.time=12*3600;
     await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
     const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
     await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});
     assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');row.startMs=Date.now()-start;
     await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.id===id),site,{timeout:45000,polling:300});
     if(name==='candidate')await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().waste?.fixtures.some(r=>r.id===id&&r.visible),id,{timeout:45000,polling:300});
     const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());row.renderer=diag.renderer;row.renderMode=diag.renderMode;row.waste=diag.waste;assert.equal(diag.renderMode,'webgl2');
     await shot(page,name+'-'+site+'-closed');console.log('R05_START',JSON.stringify(row));
     if(site==='D01'){
      const frames=await page.evaluate(()=>new Promise(resolve=>{const a=[];let prev=performance.now();function f(t){a.push(t-prev);prev=t;if(a.length===7)resolve(a.slice(1));else requestAnimationFrame(f);}requestAnimationFrame(f);}));
      const v=frames.slice().sort((a,b)=>a-b);row.p50Ms=(v[2]+v[3])/2;row.maxMs=v.at(-1);row.frames=frames;
     }
     if(name==='candidate'){
      await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open left dumpster lid'),null,{timeout:45000,polling:300});
      await page.keyboard.press('e');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('R: search'),null,{timeout:45000,polling:300});
      row.opened=true;await shot(page,name+'-'+site+'-open');
      if(site==='D01'){
       await page.keyboard.press('r');await page.waitForFunction(()=>document.querySelector('#overlay-title').textContent==='Search container',null,{timeout:20000,polling:300});
       const take=page.locator('#overlay-content').getByRole('button',{name:'Take'}).first();await take.click();row.lootTaken=true;await shot(page,name+'-'+site+'-loot');
       await page.locator('#close').click();await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save game'}).click();await page.getByText('Saved to IndexedDB').waitFor({timeout:20000});
       const saved=await page.evaluate(async()=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();const s=await store.load();await store.close();return s;});
       assert.equal(saved.world.waste[id].left,1);assert.equal(saved.world.waste[id].right,0);assert.equal(saved.world.containers[id].scrap,1);row.saved=true;
      }
     }
     assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);row.ok=true;
    }catch(e){row.error=e.message;console.error('R05_FAIL',site,e.message);try{await shot(page,name+'-'+site+'-failure');}catch{}}
    finally{console.log('R05_RESULT',JSON.stringify(row));await fs.writeFile('qa-artifacts/dumpster-browser-report.json',JSON.stringify(report,null,2));await page.close();}
   }
  }finally{await new Promise(r=>server.close(r));}
 }
 }finally{await browser.close();}
 if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
