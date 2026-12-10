/* Actual playable browser checks at the audited Pack 17 supports.
 * npm run build:public && QA_SITE=A01 node tools/qa/portable-light-r01-browser.cjs [baseline-dist]
 * Repeat with QA_ORDER=after-first when comparing builds to expose order bias. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const {makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs');
 const {createClinic}=await import('../../game/src/world/district-extensions.mjs');
 const {createHomeFurnisher}=await import('../../game/src/world/home-furnishings.mjs');
 const {lightPlans}=await import('../../game/src/world/portable-light-layout.mjs');
 const {installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),f=createHomeFurnisher(null,{useConverted:false,useWave:false}),targets=[];
 function add(a){const p=lightPlans(a).find(r=>a.id==='E01'?r.id==='light:E01:work':true);assert.ok(p,a.id);targets.push({site:a.id,id:p.id,position:a.localToWorld(p.approach),target:a.localToWorld([p.center[0],p.center[1]+.05,p.center[2]])});}
 for(const id of ['A01','E01','F01','G01-HOUSE']){const a=lib.instantiate(id);if(a.group.userData.houseModel)await f.furnish(a);if(!process.env.QA_SITE||process.env.QA_SITE===id)add(a);a.dispose();}f.dispose();lib.dispose();reset();if(!process.env.QA_SITE||process.env.QA_SITE==='C01'){const c=await createClinic();add(c);c.dispose();}
 const frameCount=Number(process.env.QA_FRAMES??60),warmupFrames=Number(process.env.QA_WARMUP_FRAMES??15);
 if(!Number.isInteger(frameCount)||frameCount<20||frameCount>600||!Number.isInteger(warmupFrames)||warmupFrames<5||warmupFrames>120)throw Error('Invalid frame sample configuration');
 const output=process.env.QA_OUTPUT??'qa-artifacts/portable-light-r01',report=[];await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const builds=[['after',path.resolve('dist')],...(process.argv[2]?[['before',path.resolve(process.argv[2])]]:[])];if(process.env.QA_ORDER!=='after-first')builds.reverse();
 try{for(const [build,root] of builds){
  const server=createServer(async(req,res)=>{try{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(f)]??'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{for(const t of targets.filter(t=>!process.env.QA_SITE||t.site===process.env.QA_SITE)){
   const page=await browser.newPage({viewport:{width:800,height:560},deviceScaleFactor:1}),errors=[],bad=[],result={build,...t,errors,bad};report.push(result);
   page.on('pageerror',e=>errors.push(e.stack??String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&infected=off&dressing=off');
    const s=newGame(t.position);s.player.yaw=Math.atan2(t.position[0]-t.target[0],t.position[2]-t.target[2]);s.world.time=0;s.world.power=true;
    await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
    const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});
    assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');result.startMs=Date.now()-start;
    await page.waitForFunction(({site,id,build})=>{const d=window.hillviewEnvironmentDiagnostics();return d.activeSites.some(a=>a.id===site)&&(build==='before'||d.flashlight?.visible.some(a=>a.id===id));},{...t,build},{timeout:35000,polling:300});
    await page.mouse.click(400,280);await page.waitForTimeout(250);
    const aim=Math.atan2((t.position[1]+1.65)-t.target[1],Math.hypot(t.position[0]-t.target[0],t.position[2]-t.target[2]));
    result.pointerLock=await page.evaluate(y=>{if(document.pointerLockElement){document.dispatchEvent(new MouseEvent('mousemove',{movementX:0,movementY:Math.round(y/.0023)}));return true;}return false;},aim);
    await page.waitForTimeout(350);
    const frames=await page.evaluate(({warmupFrames,frameCount})=>new Promise((resolve,reject)=>{const a=[];let prev=null,seen=0;const timer=setTimeout(()=>reject(Error('Frame sampling timed out')),180000);function next(now){if(prev!==null&&seen++>=warmupFrames)a.push(now-prev);prev=now;if(a.length>=frameCount){clearTimeout(timer);resolve(a);}else requestAnimationFrame(next);}requestAnimationFrame(next);}),{warmupFrames,frameCount});
    const sorted=frames.slice().sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);result.frameMedianMs=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;result.frameP95Ms=sorted[Math.ceil(sorted.length*.95)-1];result.frameSample={warmupFrames,frameCount,intervalsMs:frames,order:builds.map(([name])=>name),renderer:'Chromium SwiftShader'};
    const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());result.lighting=diag.flashlight??null;result.renderer=diag.renderer;result.renderBudget=diag.renderBudget??null;
    console.log('LIGHT_READY',build,t.site,result.startMs,result.frameMedianMs);if(process.env.QA_CAPTURE==='1')try{await page.screenshot({path:output+'/'+t.site+'-'+build+'.jpg',type:'jpeg',quality:76,timeout:10000});}catch(e){result.captureError=e.message;}
    if(build==='after'){
     await page.keyboard.press('KeyL');await page.getByRole('button',{name:'Take lamp',exact:true}).first().waitFor({timeout:10000});
     console.log('LIGHT_TAKE_PROMPT',t.site);
     if(t.site==='A01'){
      await page.getByRole('button',{name:'Take lamp',exact:true}).first().click();
      await page.getByRole('button',{name:'Mount hand',exact:true}).click();
      await page.getByRole('button',{name:'Power high',exact:true}).click();
      await page.locator('#close').click();
      await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().flashlight?.on,null,{timeout:15000});
      result.powered=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().flashlight);
      console.log('LIGHT_POWERED',JSON.stringify(result.powered));if(process.env.QA_CAPTURE==='1')try{await page.screenshot({path:output+'/A01-powered.jpg',type:'jpeg',quality:76,timeout:10000});}catch(e){result.captureError=e.message;}
      await page.keyboard.press('KeyF');await page.waitForFunction(()=>!window.hillviewEnvironmentDiagnostics().flashlight?.on);
      await page.keyboard.press('KeyL');await page.getByRole('button',{name:'Open battery',exact:true}).click();
      await page.getByRole('button',{name:'Close battery',exact:true}).click();
      await page.getByRole('button',{name:'Drop lamp',exact:true}).click();console.log('LIGHT_DROP');
      await page.locator('#close').click();
      await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().flashlight.visible.some(x=>x.id===id),t.id,{timeout:15000});
      await page.keyboard.press('KeyL');await page.getByRole('button',{name:'Take lamp',exact:true}).first().click({timeout:10000});
      await page.getByRole('button',{name:'Mount hand',exact:true}).click();
      await page.locator('#close').click();await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save game',exact:true}).click();
      await page.waitForTimeout(500);await page.reload({waitUntil:'domcontentloaded',timeout:90000});await page.getByRole('button',{name:'Continue saved game'}).click();
      await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().flashlight?.carried.some(x=>x.id===id&&x.mount==='hand'),t.id,{timeout:65000,polling:300});
      result.gameplay='Take, mount, switch, battery door, drop, recover, save/reload';
     }else result.gameplay='Reachable take prompt verified';
    }
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);result.ok=true;
   }catch(e){result.error=e.message;console.error('LIGHT_FAIL',build,t.site,e.message);try{await page.screenshot({path:output+'/'+t.site+'-'+build+'-error.jpg',type:'jpeg',quality:75,timeout:10000});}catch{}}
   finally{await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));console.log('LIGHT_RESULT',build,t.site,JSON.stringify({ok:result.ok,error:result.error,startMs:result.startMs,frameMedianMs:result.frameMedianMs,frameP95Ms:result.frameP95Ms,renderer:result.renderer,gameplay:result.gameplay,errors,bad}));await page.close();}
  }}finally{await new Promise(r=>server.close(r));}
 }}finally{await browser.close();}
 if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
