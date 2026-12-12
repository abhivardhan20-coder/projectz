/* Isolated browser QA. Seeds only this test browser's local database with
 * valid, authored positions. Does not add a teleport feature to the game. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {selectSuite}=require('./district-tour-suites.cjs');
const root=path.resolve('dist'),types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=createServer(require('./public-http.cjs').servePublic(root));
function roadEncounter({x,z},heightAt){
 return {position:[x,heightAt(x,z-1.5),z-1.5],target:[x,heightAt(x,z),z]};
}
async function scenarios({includeUtility=process.argv.includes('--utility-only')}={}){
 const {heightAt}=await import('../../game/src/world/civil-mesh.mjs'),{makeSiteLibrary}=await import('../../game/src/world/native-sites.mjs'),{createClinic,createFarm}=await import('../../game/src/world/district-extensions.mjs'),{canOccupy,groundAt}=await import('../../game/src/player/navigation.mjs'),{planMarketStock,marketContainers}=await import('../../game/src/world/interior-detail.mjs'),{preservedFood}=await import('../../game/src/assets/equipment/food-equipment.mjs'),{installCanvasDouble}=await import('../../tests/fixtures/canvas-double.mjs');
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs');let reset=installCanvasDouble();const lib=makeSiteLibrary({textureSize:64}),all=[];
 const yaw=(p,q)=>Math.atan2(-(q[0]-p[0]),-(q[2]-p[2]));
 const seed=(name,p,q,site=null)=>{const s=newGame(p);s.player.yaw=yaw(p,q);s.world.time=12*3600;all.push({name,state:s,site});};
 const near=(site,target,radii)=>{
  const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
  for(const r of radii)for(let i=0;i<16;i++){const angle=i*Math.PI/8,x=target[0]+r*Math.sin(angle),z=target[2]+r*Math.cos(angle),y=groundAt(world,x,z,heightAt(x,z)+.23),p=[x,y,z];if(canOccupy(world,p))return p;}
  throw Error('No safe test position for '+site.id);
 };
 const {createHomeFurnisher}=await import('../../game/src/world/home-furnishings.mjs');const homes=createHomeFurnisher(null,{useConverted:false,useWave:true});let market,clinic,farm,workshop,house,compound;try{
  seed('residential-street',[53,heightAt(53,100.5),100.5],[135,0,103.8],'A01');
  const ba=lib.instantiate('B01'),bb=lib.instantiate('B02');try{const cp=[211.5,heightAt(211.5,70.5),70.5];seed('apartment-courtyard',cp,ba.entry.position,'B01');for(const a of [ba,bb]){const floor=a.id==='B01'?1:3,y=.3+3*floor,p=a.localToWorld([0,y,0]),q=a.localToWorld([-2.72,y,2.82]);seed('apartment-'+a.id.toLowerCase()+'-floor-'+floor,p,q,a.id);}}finally{ba.dispose();bb.dispose();}
  market=lib.instantiate('D01');const aisle=market.localToWorld([-6.9,.158,-6.25]),target=market.localToWorld([-6.9,.158,3.6]);seed('supermarket',near(market,aisle,[.01,.3,.6]),target,'D01');const exterior=market.localToWorld([-13,0,-15.4]);exterior[1]=heightAt(exterior[0],exterior[2]);seed('market-exterior',exterior,market.entry.position,'D01');const loading=market.localToWorld([19.4,.04,8.8]);seed('market-loading',loading,market.localToWorld([14.7,.15,8.8]),'D01');
  // Clinic's embedded texture loader needs the document-free Node path for geometry-only position selection.
  reset();reset=()=>{};clinic=await createClinic();const cp=clinic.localToWorld([0,.14,-2.7]),cq=clinic.localToWorld([-6.4,.14,-2.4]);seed('clinic',near(clinic,cp,[.01,.65,1.2]),cq,'C01');
  reset=installCanvasDouble();farm=await createFarm();const fp=farm.localToWorld([0,0,-3]),fq=farm.localToWorld([0,0,1.8]);seed('farm',near(farm,fp,[.01,.6,1.1]),fq,'G01');
  seed('woodland',[15,heightAt(15,142),142],[10,0,95]);
  workshop=lib.instantiate('E01');const bench=workshop.group.userData.utility.craftingAnchors.find(a=>a.id==='REPAIR_BENCH'),storage=workshop.furnishings.find(a=>a.id==='E01:BENCH_STORAGE'),targetBench=workshop.localToWorld(bench.localPosition),approach=workshop.localToWorld(storage.localPosition);
  seed('workshop-night',near(workshop,approach,[.01,.3,.6,.9]),targetBench,'E01');
  const night=all.at(-1).state;night.world.time=1*3600;night.player.inventory.flashlight=1;night.player.inventory.battery=1;night.player.flashlight={on:false,charge:54};
  if(includeUtility){const bay=workshop.localToWorld([8.4,.15,-6.0]);seed('utility-workshop',near(workshop,bay,[.01,.3,.7]),workshop.localToWorld([8.4,.15,9.5]),'E01');compound=lib.instantiate('F01');const gate=compound.localToWorld([0,0,-15.2]);seed('utility-compound',near(compound,gate,[.01,.3,.6]),compound.localToWorld([0,.06,5]),'F01');const p=farm.group.utilityRecords[0].asset.position.toArray(),shed=farm.localToWorld([p[0]+.6,0,p[2]-4.6]);seed('utility-shed',near(farm,shed,[.01,.3,.6]),farm.localToWorld(p),'G01');}
  // Stand on the dry bank outside the crocodile's attack corridor, looking east.
  seed('estuary-wildlife',[272,heightAt(272,150),150],[283,0,150]);
  const {infectedSites}=await import('../../game/src/gameplay/infected-state.mjs');
  const encounter=roadEncounter(infectedSites.find(a=>a.id==='infected:0'),heightAt);
  seed('infected-road',encounter.position,encounter.target);
  all.at(-1).state.player.inventory.tool=1;
  house=lib.instantiate('A01');await homes.furnish(house);const dining=house.furnishings.find(f=>f.asset==='FUR23'),range=house.furnishings.find(f=>f.asset==='FUR01');assert.ok(dining&&range,'A01 requires native kitchen and dining modules');const approachDining=house.localToWorld(dining.approach),table=house.localToWorld(dining.localPosition);seed('residential-kitchen',near(house,approachDining,[.01,.14,.3,.45]),table,'A01');
 }finally{house?.dispose();homes.dispose();compound?.dispose();workshop?.dispose();farm?.dispose();clinic?.dispose();market?.dispose();lib.dispose();reset();}
 return all;
}
module.exports={scenarios,roadEncounter};
if(require.main===module)(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;await fs.mkdir('qa-artifacts',{recursive:true});
 const report=[],suite=process.argv.find(a=>a.startsWith('--suite='))?.slice(8),utilityOnly=process.argv.includes('--utility-only');
 const fileName=suite&&/^[a-z]+$/.test(suite)?'qa-artifacts/district-'+suite+'.json':utilityOnly?'qa-artifacts/utility-tour.json':'qa-artifacts/district-tour.json';
 const writeReport=()=>fs.writeFile(fileName,JSON.stringify(report,null,2));
 try{
  if(suite!==undefined&&utilityOnly)throw Error('Choose only one district suite selector');
  const all=await scenarios({includeUtility:utilityOnly||suite==='utility'});
  const scenes=suite!==undefined?selectSuite(all,suite):all.filter(s=>!utilityOnly||s.name.startsWith('utility-'));const priority=s=>s.name==='supermarket'||s.name.startsWith('market-')?2:s.name.startsWith('apartment-')?1:0;scenes.sort((a,b)=>priority(b)-priority(a));browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const url='http://127.0.0.1:'+server.address().port;
  for(const scene of scenes){
   const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1}),errors=[],bad=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
   try{
    await page.goto(url+'/?envDiagnostics=1&weather=clear');await page.evaluate(async state=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(state);await store.close();},scene.state);
    const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');const startMs=Date.now()-start;
    if(scene.site)await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.some(s=>s.id===id),scene.site,{timeout:60000});
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().vista?.trees>15,null,{timeout:60000});
    if(scene.name==='residential-kitchen'){await page.waitForFunction(()=>{const d=window.hillviewEnvironmentDiagnostics(),h=d.activeSites.find(a=>a.id==='A01');return h?.extraFurnishings.some(f=>f.asset==='FUR01')&&h.extraFurnishings.some(f=>f.asset==='FUR23')&&d.interiors?.tableStock>=2;},null,{timeout:90000});console.log('NATIVE_KITCHEN',JSON.stringify(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().activeSites.find(a=>a.id==='A01').extraFurnishings)));}
    if(scene.name.startsWith('apartment-')&&scene.name.includes('-floor-'))await page.waitForFunction(id=>{const s=window.hillviewEnvironmentDiagnostics().activeSites.find(a=>a.id===id);return s?.apartment?.resident.length>0&&s.apartment.resident.length<=2;},scene.site,{timeout:60000});
    if(scene.name==='apartment-courtyard'){await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.filter(s=>s.apartment).length===2,null,{timeout:60000});const img=await page.evaluate(()=>window.hillviewApartmentCapture());assert.ok(img?.startsWith('data:image/png;base64,'));await fs.writeFile('qa-artifacts/apartment-B-roof-on.png',Buffer.from(img.split(',')[1],'base64'));}
    if(scene.name.startsWith('apartment-')&&scene.name.includes('-floor-')){const f=Number(scene.name.split('-').at(-1)),img=await page.evaluate(([id,f])=>window.hillviewApartmentCapture(id,f),[scene.site,f]);assert.ok(img?.startsWith('data:image/png;base64,'));await fs.writeFile('qa-artifacts/'+scene.name+'-plan.png',Buffer.from(img.split(',')[1],'base64'));}
    if(scene.name==='supermarket'){await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().interiors?.marketSlots>=12,null,{timeout:90000});const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(d.activeSites.find(s=>s.id==='D01').market.checkoutSockets,3);assert.equal(d.activeSites.find(s=>s.id==='D01').market.aisles,7);assert.equal(d.activeSites.find(s=>s.id==='D01').market.retail.checkouts,3);assert.equal(d.activeSites.find(s=>s.id==='D01').market.retail.shelves,33);const img=await page.evaluate(()=>window.hillviewMarketCapture(false));assert.ok(img?.startsWith('data:image/png;base64,'));await fs.writeFile('qa-artifacts/market-roof-off.png',Buffer.from(img.split(',')[1],'base64'));}
    if(scene.name.startsWith('utility-')){const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());const u=d.activeSites.find(s=>s.id===scene.site).utility;assert.equal(u.revision,6);const img=await page.evaluate(({id,roof})=>window.hillviewUtilityCapture(id,roof),{id:scene.site,roof:scene.site!=='E01'});assert.ok(img?.startsWith('data:image/png;base64,'));await fs.writeFile('qa-artifacts/'+scene.name+'-plan.png',Buffer.from(img.split(',')[1],'base64'));if(scene.site==='E01'){assert.equal(u.vehicleBays,2);assert.ok(u.props.some(p=>p.asset==='DESK-03'));}if(scene.site==='F01')assert.ok(u.props.some(p=>p.asset==='UTILITY_WoodenPole'));}
    if(scene.name==='market-exterior'){const img=await page.evaluate(()=>window.hillviewMarketCapture(true));assert.ok(img?.startsWith('data:image/png;base64,'));await fs.writeFile('qa-artifacts/market-roof-on-parking.png',Buffer.from(img.split(',')[1],'base64'));}
    if(scene.name==='estuary-wildlife'){await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().wildlife?.active>=1,null,{timeout:60000});const info=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.ok([512,2048].includes(info.wildlife.atlas));assert.equal(info.health,100);}
    if(scene.name==='infected-road'){await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().infected?.active>=1,null,{timeout:60000});const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.ok(d.infected.triangles>1000);const actor=d.infected.actors.find(a=>a.id==='infected:0');
     assert.equal(actor?.health,100);
     const dx=actor.x-d.position[0],dz=actor.z-d.position[2],distance=Math.hypot(dx,dz);
     assert.ok(distance>=.01&&distance<=1.95&&dz/distance>=.55,'tool target out of reach or facing cone: '+distance);
     await page.keyboard.press('KeyQ');await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().infected.actors.some(a=>a.id==='infected:0'&&a.health===54),null,{timeout:15000});console.log('INFECTED_MELEE',JSON.stringify(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().infected)));}
    if(scene.name==='farm')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(s=>s.id==='G01'&&s.wildlife===5),null,{timeout:60000});
    if(scene.name==='residential-street')await page.waitForFunction(()=>{const t=window.hillviewEnvironmentDiagnostics().town;return t?.placed>=5&&t.yardGrass>=180&&t.models.some(id=>id.startsWith('SW-'));},null,{timeout:90000});
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().shading?.patches>0,null,{timeout:60000});
    if(scene.name==='workshop-night'){
     const id='light:legacy:player:0';
      await page.waitForFunction(id=>{const d=window.hillviewEnvironmentDiagnostics();return d.workshop?.rows.some(r=>r.id==='E01:tool:drill'&&r.visible)&&d.workshop.rows.some(r=>r.id==='E01:tool:charger'&&r.visible)&&d.flashlight?.carried.some(r=>r.id===id&&r.charge===54&&r.mount==='stored');},id,{timeout:60000});
      await page.keyboard.press('KeyF');await page.waitForFunction(id=>{const f=window.hillviewEnvironmentDiagnostics().flashlight;return f?.on&&f.nativeModel&&f.active===1&&f.carried.some(r=>r.id===id&&r.mount==='hand'&&r.mode==='high'&&r.charge>0);},id,{timeout:30000});
      await page.screenshot({timeout:90000,path:'qa-artifacts/workshop-torch.png'});
      await page.keyboard.press('KeyF');await page.waitForFunction(()=>!window.hillviewEnvironmentDiagnostics().flashlight.on);
      await page.keyboard.press('KeyL');await page.getByRole('button',{name:'Open battery',exact:true}).click();await page.getByRole('button',{name:'Replace cells',exact:true}).click();
      const charged=await page.evaluate(id=>window.hillviewEnvironmentDiagnostics().flashlight.carried.find(r=>r.id===id),id);assert.equal(charged.charge,100);assert.equal(charged.mode,'off');
      await page.getByRole('button',{name:'Close battery',exact:true}).click();await page.locator('#close').click();await page.keyboard.press('KeyF');
      await page.waitForFunction(id=>{const f=window.hillviewEnvironmentDiagnostics().flashlight,r=f?.carried.find(r=>r.id===id);return f?.on&&r?.mode==='high'&&r.charge>99&&document.querySelector('#stats').textContent.includes('Torch 100% · high');},id,{timeout:30000});
    }
    await page.waitForTimeout(2500);
    const benchmark=await page.evaluate(()=>new Promise(resolve=>{let start=null,last=null,frames=0,samples=[];function next(){const t=performance.now();if(start===null)start=t;if(last!==null){samples.push(t-last);frames++;}last=t;if((t-start>=2500&&frames>=20)||t-start>=12000){const sorted=samples.slice().sort((a,b)=>a-b);resolve({fps:frames*1000/(t-start),p95Ms:sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]??null,maxMs:sorted.at(-1)??null,frames});}else requestAnimationFrame(next);}requestAnimationFrame(next);}));
    const diagnostics=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.ok(diagnostics.modularRoads?.modules>=100);assert.equal(diagnostics.modularRoads.connected,diagnostics.modularRoads.modules);assert.ok(diagnostics.modularRoads.materialMaps);assert.equal(diagnostics.terrain?.materials,1);assert.ok(diagnostics.terrain.atlasBytes>0);assert.ok(Number.isFinite(diagnostics.terrainSample?.height));assert.ok(diagnostics.sampling&&diagnostics.sampling.anisotropy>=1);assert.ok(diagnostics.cameraPosition?.every(Number.isFinite));await page.screenshot({timeout:90000,path:'qa-artifacts/'+scene.name+'.png'});const entry={scene:scene.name,startMs,benchmark,diagnostics,errors,bad};assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
    if(scene.name==='residential-street'){
     await page.locator('#pause').click();await page.getByRole('button',{name:'Change',exact:true}).click();await page.getByRole('button',{name:'Change',exact:true}).click();await page.locator('#close').click();
     await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().lighting?.directionalShadows===true,null,{timeout:60000});
     await page.screenshot({timeout:90000,path:'qa-artifacts/residential-high-shadows.png'});assert.deepEqual(errors,[]);console.log('HIGH_SHADOWS',JSON.stringify(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().lighting)));
    }
    report.push(entry);await writeReport();console.log('SCENE',JSON.stringify(entry));
   }catch(error){console.error('SCENE FAIL',scene.name,error.message,JSON.stringify({errors,bad,diagnostics:await page.evaluate(()=>window.hillviewEnvironmentDiagnostics?.()??null).catch(()=>null),status:await page.locator('#status').textContent().catch(()=>null)}));await page.screenshot({timeout:90000,path:'qa-artifacts/'+scene.name+'-failed.png'}).catch(()=>{});throw error;}finally{await page.close();}
  }
 }finally{await writeReport();await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
