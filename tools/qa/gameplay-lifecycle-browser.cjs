const {waitForManualSave}=require('./save-feedback.cjs');
/* Disposable playable-build tests. Seed state only through the actual save
 * store; movement, inventory, restart and persistence use real controls.
 * All gameplay cases must exercise the real Full HD WebGL2 renderer.
 */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.env.PZ_DIST??'dist'),renderer='webgl2';
assert.ok(!process.env.PZ_GAMEPLAY_RENDERER||process.env.PZ_GAMEPLAY_RENDERER===renderer,'Only native WebGL2 gameplay is supported');
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
const timeout=Number(process.env.PZ_GAMEPLAY_TIMEOUT??90000),report={renderer,cases:[]};
assert.ok(Number.isSafeInteger(timeout)&&timeout>=5000);
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs');
 const {infectedSites}=await import('../../game/src/gameplay/infected-state.mjs');
 const {createWaterSystem}=await import('../../game/src/systems/water/water-system.mjs');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 const base='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&dressing=off';
 const names=(process.env.PZ_GAMEPLAY_CASES??'death,death-continue,unsupported,rest,market,swim').split(',');
 assert.ok(names.length&&names.every(n=>['death','death-continue','unsupported','rest','market','swim','daylight-noon','daylight-night','infected-street','infected-new-game'].includes(n)),'Unknown gameplay case');
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  async function run(name,state,work,{environment=false,expectedError=false,infected=false,dressing=false}={}){
   if(!names.includes(name))return;
   const context=await browser.newContext({viewport:{width:800,height:560},deviceScaleFactor:1}),page=await context.newPage(),row={name,errors:[],failed:[]};report.cases.push(row);
   page.on('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept();});page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)row.failed.push(r.status()+' '+r.url());});
   const url=(dressing?base.replace('&dressing=off',''):base)+(environment?'':'&environment=off')+(infected?'':'&infected=off');
   const read=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{return await store.load();}finally{await store.close();}});
   const seed=s=>page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},s);
   const start=async(selector='#continue',error=false)=>{
    await page.locator(selector).click({timeout});
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});
    if(error){assert.equal(await page.locator('#menu').isHidden(),false);assert.match(await page.locator('#status').textContent(),/unsupported/);}
    else {assert.equal(await page.locator('#menu').isHidden(),true,await page.locator('#status').textContent());const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(d.renderMode,'webgl2');assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});}
   };
   const panel=async(title)=>{await page.waitForFunction(title=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent===title,title,{timeout});};
   const close=()=>page.locator('#close').click({timeout});
   const save=async()=>{
    if(await page.locator('#overlay').isHidden())await page.keyboard.press('Escape');await panel('Paused');
    await page.getByRole('button',{name:'Save game',exact:true}).click({timeout});await waitForManualSave(page,{timeout});return read();
   };
   const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
   try{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout});if(state)await seed(state);await start(state?'#continue':'#new',expectedError);
    row.result=await work({page,read,seed,start,panel,close,save,diag});assert.deepEqual(row.failed,[]);
    if(expectedError){assert.ok(row.errors.length>0);assert.ok(row.errors.every(e=>/unsupported/.test(e)));}else assert.deepEqual(row.errors,[]);
    row.pass=true;
   }catch(e){row.error=e.stack??String(e);row.ui=await page.evaluate(()=>({title:document.querySelector('#overlay-title')?.textContent,hidden:document.querySelector('#overlay')?.hidden,menu:document.querySelector('#menu')?.hidden,content:document.querySelector('#overlay-content')?.innerText,styles:[...document.querySelectorAll('#overlay,#overlay .panel,#overlay-content,#overlay-content p')].map(e=>({tag:e.tagName,id:e.id,hidden:e.hidden,css:[getComputedStyle(e).display,getComputedStyle(e).visibility,getComputedStyle(e).height,getComputedStyle(e).overflow],rect:e.getBoundingClientRect().toJSON()})),status:document.querySelector('#status')?.textContent,position:window.hillviewEnvironmentDiagnostics?.()?.position,player:window.hillviewEnvironmentDiagnostics?.()?.player})).catch(()=>null);process.exitCode=1;}
   finally{await context.close();console.log(JSON.stringify(row));if(process.env.PZ_GAMEPLAY_REPORT)await fs.writeFile(process.env.PZ_GAMEPLAY_REPORT,JSON.stringify(report,null,2)+'\n');}
  }
  const patrol=infectedSites[0],spawn=newGame([patrol.x,heightAt(patrol.x,patrol.z+1.1),patrol.z+1.1]);
  await run('infected-street',spawn,async({page,diag,save,start})=>{
   const readMarker=()=>page.evaluate(id=>window.hillviewEnvironmentDiagnostics().infected?.actors.find(actor=>actor.id===id),patrol.id);
   await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().infected?.actors.some(actor=>actor.id===id&&actor.mode==='strike'),patrol.id,{timeout});
   const warning=(await readMarker())?.mode??'transitioned';
   await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().health<100,null,{timeout});
   const before=(await diag()).health;
   await page.keyboard.press('KeyQ');
   await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().infected?.actors.some(actor=>actor.id===id&&actor.health===74),patrol.id,{timeout});
   const actor=await readMarker(),d=await diag();
   if(process.env.PZ_INFECTED_SCREENSHOT)await page.screenshot({path:process.env.PZ_INFECTED_SCREENSHOT,timeout});
   const saved=await save();assert.equal(saved.world.actors[patrol.id].health,74);
   await page.reload({waitUntil:'domcontentloaded',timeout});await start();
   await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().infected?.actors.some(actor=>actor.id===id&&actor.health===74),patrol.id,{timeout});
   return {warning,damageObserved:before<100,actor,restoredHealth:(await readMarker()).health,framebuffer:d.framebuffer,render:d.renderer,performance:d.renderBudget};
  },{infected:true});
  await run('infected-new-game',null,async({page,diag,save,start})=>{
   const pathPoints=[];
   const moveUntil=async(key,axis,limit,operator,sprint=false)=>{
    if(sprint)await page.keyboard.down('ShiftLeft');
    await page.keyboard.down(key);
    try{await page.waitForFunction(({axis,limit,operator})=>{const p=window.hillviewEnvironmentDiagnostics().position;return operator==='below'?p[axis]<limit:p[axis]>limit;},{axis,limit,operator},{timeout});}
    finally{await page.keyboard.up(key);if(sprint)await page.keyboard.up('ShiftLeft');}
    pathPoints.push((await diag()).position);
   };
   pathPoints.push((await diag()).position);
   await page.keyboard.press('KeyE');
   await moveUntil('KeyW',2,99.2,'above',true);
   await moveUntil('KeyA',0,84.0,'above',true);
   await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().infected?.actors.some(a=>['investigate','search','chase','strike'].includes(a.mode)),null,{timeout});
   const encounter=await diag(),actor=encounter.infected.actors.find(a=>['investigate','search','chase','strike'].includes(a.mode));assert.ok(actor);
   if(process.env.PZ_INFECTED_NEW_SCREENSHOT)await page.screenshot({path:process.env.PZ_INFECTED_NEW_SCREENSHOT,timeout});
   const snapshot=await save();assert.ok(snapshot.world.actors[actor.id]);
   await page.reload({waitUntil:'domcontentloaded',timeout});await start();
   await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().infected?.actors.some(a=>a.id===id),actor.id,{timeout});
   return {pathPoints,actor,framebuffer:encounter.framebuffer,render:encounter.renderer,restored:true};
  },{environment:true,infected:true,dressing:true});
  const street=[154,heightAt(154,125),125],dead=newGame(street);dead.player.health=.01;dead.player.bleeding=100;
  await run('death',dead,async({page,panel,diag,save,read})=>{
   await panel('You died');for(const key of ['KeyI','KeyM','Escape','KeyE','KeyB','KeyQ']){await page.keyboard.press(key);await panel('You died');}
   assert.ok(await page.locator('#close').isHidden());assert.equal(await page.getByRole('button',{name:'Save game',exact:true}).count(),0);
   assert.equal((await diag()).health,0);const savedBefore=await read(),newButton=page.locator('#overlay-content').getByRole('button',{name:'New game',exact:true});
   await newButton.click({timeout});await page.locator('#new-game-confirmation').waitFor({state:'visible',timeout});
   await page.keyboard.press('Escape');await page.locator('#new-game-confirmation').waitFor({state:'hidden',timeout});await panel('You died');assert.equal((await diag()).health,0);assert.deepEqual(await read(),savedBefore);
   await page.waitForFunction(()=>document.activeElement?.textContent==='New game',null,{timeout});
   await newButton.click({timeout});await page.locator('#new-game-confirmation').waitFor({state:'visible',timeout});await page.locator('#confirm-new-game').click({timeout});
   await page.waitForFunction(()=>document.querySelector('#menu').hidden&&document.querySelector('#overlay').hidden&&window.hillviewEnvironmentDiagnostics().health===100,null,{timeout});
   assert.deepEqual(await read(),savedBefore);const s=await save();assert.equal(s.player.health,100);assert.deepEqual(s.player.inventory,{water:1,beans:1,bandage:1});return {deathLocked:true,restartHealth:s.player.health,inventory:s.player.inventory};
  });
  const dying=newGame(street);dying.player.health=.01;dying.player.bleeding=100;
  await run('death-continue',dying,async({page,panel,diag,read})=>{
   await panel('You died');assert.equal((await diag()).health,0);
   const healthy=newGame(street);healthy.player.inventory.water=3;
   await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.inspect();await store.save(state);}finally{await store.close();}},healthy);
   const resume=page.locator('#overlay-content').getByRole('button',{name:'Continue',exact:true});await resume.click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden&&document.querySelector('#overlay').hidden&&!document.querySelector('#hud').hidden&&window.hillviewEnvironmentDiagnostics().health===100,null,{timeout});assert.deepEqual(await read(),healthy);assert.deepEqual((await diag()).position,healthy.player.position);return {restored:true,unchangedSave:true};
  });
  await run('unsupported',newGame([154,999,125]),async({read})=>{const s=await read();assert.deepEqual(s.player.position,[154,999,125]);return {savePreserved:true};},{expectedError:true});
  const resting=newGame(street);resting.player.stamina=20;resting.player.fatigue=50;
  await run('rest',resting,async({page,diag,panel,close,save})=>{
   const before=(await diag()).player;
   await page.keyboard.down('KeyR');try{await page.waitForFunction(before=>window.hillviewEnvironmentDiagnostics().player.fatigue<before.fatigue-.10,before,{timeout:15000});}finally{await page.keyboard.up('KeyR');}
   const after=(await diag()).player;assert.ok(after.stamina>before.stamina);assert.ok(await page.locator('#overlay').isHidden());
   await page.keyboard.press('KeyI');await panel('Inventory');await page.getByRole('button',{name:'Craft',exact:true}).first().click({timeout});await page.getByText('Cannot craft: need Cloth × 2; you have 0.',{exact:true}).waitFor({timeout:5000});if(process.env.PZ_SURVIVAL_SCREENSHOT)await page.screenshot({path:process.env.PZ_SURVIVAL_SCREENSHOT});
   await close();const s=await save();assert.equal(s.player.inventory.cloth,undefined);assert.equal(s.player.inventory.bandage,1);return {fatigueBefore:before.fatigue,fatigueAfter:after.fatigue,staminaBefore:before.stamina,staminaAfter:after.stamina,craftRejection:true};
  });
  const market=newGame([93.9,5.6797391304347835,216.48999980926513]);market.world.time=12*3600;market.player.health=70;market.player.bleeding=40;market.player.thirst=20;market.player.inventory.cloth=2;
  await run('market',market,async({page,panel,close,save,start})=>{
   const id='D01:stock:AISLE_01_ENDCAP_FRONT';
   const open=async()=>{await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Search AISLE_01_ENDCAP_FRONT'),null,{timeout});await page.keyboard.press('KeyR');await panel('Search container');};
   await open();
   for(const label of ['Soft drink × 1','Pickles × 2','Pickles × 1'])await page.getByText(label,{exact:true}).locator('..').getByRole('button',{name:'Take',exact:true}).click({timeout});
   await page.getByText('Empty',{exact:true}).waitFor({timeout});
   await page.getByText('Soft drink × 1',{exact:true}).locator('..').getByRole('button',{name:'Use',exact:true}).click({timeout});
   await page.getByText('Bandage × 1',{exact:true}).locator('..').getByRole('button',{name:'Use',exact:true}).click({timeout});
   await close();await page.keyboard.press('KeyI');await panel('Inventory');
   await page.getByText(/^Craft Bandage/).locator('..').getByRole('button',{name:'Craft',exact:true}).click({timeout});
   await close();const s=await save();assert.deepEqual(s.world.containers[id],{});assert.equal(s.player.inventory.pickles,2);assert.equal(s.player.inventory.soda,undefined);assert.equal(s.player.inventory.cloth,undefined);assert.equal(s.player.inventory.bandage,1);assert.ok(s.player.health>70&&s.player.bleeding<=10&&s.player.thirst>20);
   await page.reload({waitUntil:'domcontentloaded',timeout});await start();await open();await page.getByText('Empty',{exact:true}).waitFor({timeout});assert.equal(await page.getByRole('button',{name:'Take',exact:true}).count(),0);
   return {shelfDepleted:true,inventory:s.player.inventory,health:s.player.health,bleeding:s.player.bleeding,thirst:s.player.thirst,reloadDepletion:true};
  });
  for(const [name,hour,day] of [['daylight-noon',12,1],['daylight-night',0,0]]){
   if(!names.includes(name))continue;
   const sample=newGame(street);sample.world.time=86400+hour*3600;
   await run(name,sample,async({page,diag,save,start})=>{
    const first=await diag();
    assert.deepEqual(first.initialDaylight,{seconds:sample.world.time,hour,day});
    if(process.env.PZ_DAYLIGHT_DIR){
     await fs.mkdir(process.env.PZ_DAYLIGHT_DIR,{recursive:true});
     await page.screenshot({path:path.join(process.env.PZ_DAYLIGHT_DIR,name+'.jpg')});
    }
    const saved=await save();const paused=await save();
    assert.equal(paused.world.time,saved.world.time);
    await page.reload({waitUntil:'domcontentloaded',timeout});await start();
    assert.equal((await diag()).initialDaylight.seconds,saved.world.time);
    return {initialDaylight:first.initialDaylight,restoredTime:saved.world.time,framebuffer:first.framebuffer,drawCalls:first.renderer.calls,triangles:first.renderer.triangles,renderBudget:first.renderBudget};
   },{environment:true});
  }
  if(names.includes('swim')){
   const water=createWaterSystem({quality:'low'}),x=290,z=150,q=water.sample(x,z);water.dispose();
   const swimming=newGame([x,Math.max(q.ground,q.meanSurface-1.08),z]);swimming.player.yaw=Math.PI/2;
   await run('swim',swimming,async({page,diag,save,start})=>{
    const first=await diag();assert.equal(first.mode,'swim');assert.ok(first.water);
    await page.keyboard.down('KeyW');try{await page.waitForFunction(x=>window.hillviewEnvironmentDiagnostics().position[0]<x-.15,x,{timeout:30000});}finally{await page.keyboard.up('KeyW');}
    const s=await save();assert.ok(s.player.position[0]<x-.15);assert.equal(s.world.environment?.version,1);assert.ok(s.world.environment.water);
    await page.reload({waitUntil:'domcontentloaded',timeout});await start();assert.equal((await diag()).mode,'swim');return {modeAtStart:first.mode,position:s.player.position,reloadMode:(await diag()).mode};
   },{environment:true});
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
