// Local-only Playwright checkpoints. Use the same build and source revision.
// The additional control surface exists only on this disposable HTTP response.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{createServer}=require('node:http'),{execFileSync}=require('node:child_process');
const {servePublic,headers}=require('./public-http.cjs'),{scenarios}=require('./district-tour.cjs');
const {chromium}=require('playwright');
const plans=[
 ['crossing','residential-street',-.11,[148.8,170,151,127]],
 ['motion','infected-road',-.11],
 ['concrete','clinic',-.32,[208,154,211,131]],
 ['clinic-apron','clinic',-.064,[201.5,147,212,133]],
 ['hero-clinic','residential-street',-.045,[196,159,211.5,135.4]],
 ['stair','apartment-b01-floor-1',-.065],
 ['b02-stair','apartment-b02-floor-3',-.065],['b02-landing','apartment-b02-floor-3',-.15],
 ['b02-plan','apartment-b02-floor-3',-.15],
 ['wading','estuary-wildlife',-.27,[276.5,140,287,141]],
 ['serving','residential-kitchen',-.33],
 ['street','residential-street',-.11],['porch','residential-street',-.06,[64.5,97,64.5,75]],
 ['kitchen','residential-kitchen',-.43],['court','apartment-courtyard',.06],
 ['landing','apartment-b01-floor-1',-.15],['reception','clinic',-.19],
 ['clinic','clinic',-.07,[208,154,211,131]],['parking','market-exterior',-.07],
 ['aisle','supermarket',-.12],['garage','utility-workshop',-.12],
 ['gate','utility-compound',-.09],['farm','farm',-.21],['forest','woodland',-.14],
 ['bank','estuary-wildlife',-.26],['encounter','infected-road',-.23],
 ['rain','residential-street',-.11,[148.8,170,151,127],16.25,'rain'],
 ['night','residential-street',-.11,[148.8,170,151,127],22,'clear'],
 ['morning','residential-street',-.11,[148.8,170,151,127],6.6,'clear'],
 ['noon','residential-street',-.11,[148.8,170,151,127],12,'clear'],
 // Day four, 13:35: a naturally dry front. The previous 10:15 view
 // had no rain but retained more moisture than the post-rain comparison.
 ['overcast','residential-street',-.11,[148.8,170,151,127],85+35/60,'auto'],
 ['overview','residential-street',-.11,[148.8,170,151,127]],
 ['plan','residential-street',-.11,[148.8,170,151,127]],
 ['house-plan','residential-kitchen',-.22],['floor-plan','apartment-b01-floor-1',-.15],
 ['living','residential-kitchen',-.16],['residences','residential-street',-.1],
 ['asphalt','residential-street',-.65],['oak','residential-kitchen',-.63],
 ['steel','workshop-night',-.32],['shelves','supermarket',-.15],
 ['hero','residential-street',-.085,[148.8,176,149.6,116]],
 ['desk','clinic',-.08],['arrival','market-exterior',-.07],
 ['power','utility-compound',-.07],['service','utility-workshop',-.08],
 ['homestead','farm',-.13],['estate','apartment-courtyard',-.06],
 ['turn','residential-street',-.11,[148.8,170,151,127]],
 ['infected-study','infected-road',-.11],['trees','woodland',-.07],
 ['calm','estuary-wildlife',-.26,null,12,'clear'],
 ['squall','estuary-wildlife',-.26,null,16.25,'rain'],
 ['gusts','estuary-wildlife',-.26,null,12,'wind'],
 ['shallows','estuary-wildlife',-.32,[278,140,287,141]],
 ['outflow','estuary-wildlife',-.25,null,16.25,'rain'],['wildlife','estuary-wildlife',-.26]
];
// Obtain the host's lexical names without substituting a source build.
// Fail closed if even one emitted byte differs from the audited host.
async function appendReview(host,source){
 const {minify}=require('terser'),nameCache={};
 source=source.replace(/(oakQA|adventurerQA)\?\(await import\([^\n]+?\)\)\.[^(?:]+(?:\(T\))?:null/g,'null');
 const result=await minify(source,{nameCache,module:true,compress:false,mangle:{keep_fnames:true,keep_classnames:true}});
 assert.ok(result.code===host,'Public host does not match source and locked compiler');
 const bindings='T menu frame streaming state world camera adventurer renderer scene renderBudget water infected wildlife wildlifeLoading infectedLoading waterLoading sampling canvas FIXED worldFrameEnvironment lighting flashlightView keys simulate meleeIntent crouched consume locomotion'.split(' ');
 const ref=id=>nameCache.vars.props['$'+id]??id;
 const props=bindings.map(id=>'get '+id+'(){return '+ref(id)+'}');
 for(const id of ['pitch','paused'])props.push('set '+id+'(value){'+ref(id)+'=value}');
 return host+'\n;('+reviewBoot.toString()+')({'+props.join(',')+'});';
}
function reviewBoot(host){
   new MutationObserver(()=>{if(host.menu.hidden){cancelAnimationFrame(host.frame);host.paused=true;}}).observe(host.menu,{attributes:true,attributeFilter:['hidden']});
   window.reviewScene=async({name,angle,view})=>{
    const {state,world,T,camera,adventurer,renderer,scene,renderBudget,sampling,canvas,FIXED,worldFrameEnvironment,lighting}=host;
    cancelAnimationFrame(host.frame);host.paused=true;await host.streaming;
    const [x,,z]=state.player.position;
    const began=performance.now();let snapshot;
    for(let n=0;n<12;n++){snapshot=await world.update(x,z);if(snapshot.ready.length===snapshot.requested.length)break;}
    if(snapshot.ready.length!==snapshot.requested.length)throw Error('Unsettled stream');
    const streamMs=performance.now()-began;captureContainers();host.pitch=angle;camera.rotation.x=angle;adventurer?.project?.(camera,angle,state.player.yaw);
    const aerial=name==='plan'||name==='overview';
    await activateWater(aerial?270:x);activateWildlife(x);activateInfected();
    await Promise.all([host.wildlifeLoading?.pending,host.infectedLoading?.pending,host.waterLoading?.pending]);
    const {water,wildlife,infected}=host;
    const {weather,day}=projectEnvironment(performance.now(),renderBudget.stats());
    const env=worldFrameEnvironment(weather,state,camera,'high',1080,day);
    const producers=[world.dressing,world.town,world.interiors,world.climbing,world.vista];
    for(let i=0;i<170;i++){
     world.tick(1/60,camera,env);
     await Promise.all(producers.map(p=>p?.whenIdle?.()));
    }
    for(let i=0;i<(name==='wildlife'?85:name==='infected-study'?10+view*32:['shallows','squall','outflow'].includes(name)?60:10);i++){
     water?.tick(FIXED,{position:state.player.position,velocity:name==='shallows'?[.9,0,.1]:[0,0,0],weather:{...weather,daylight:day},camera});
     wildlife?.step(FIXED,state,water,0);infected?.tick(state,world,FIXED,name==='infected-study'&&view?1:0);
     for(const a of world.stream.activeBuildings())a.group.hens?.step(state,FIXED);
    }
    infected?.render(0);wildlife?.render(state,water,camera,FIXED,{quality:'high',viewportHeight:1080});
    world.tick(.16,camera,env);sampling.tune(scene);
    projectEnvironment(performance.now()+1000,renderBudget.stats());
    let lens=camera,subject=null;
    if(name==='workshop-torch'){
     const torch=host.flashlightView;
     if(!torch?.switch())throw Error('The authored night fixture cannot equip its torch');
     adventurer?.project?.(camera,angle,state.player.yaw);
     torch.update(state,.31);
     const stats=torch.stats();
     if(!stats.on||stats.active!==1||stats.spots!==1||stats.failed.length)throw Error('Expected one active handheld torch');
     const spot=scene.children.find(o=>o.isSpotLight&&o.visible&&o.intensity>0);
     if(!spot)throw Error('No real spot light');
     subject={...stats,range:spot.distance,angle:spot.angle,intensity:spot.intensity,penumbra:spot.penumbra};
    }
    const aim=(pos,target,fov=45)=>{
     lens=new T.PerspectiveCamera(fov,16/9,.035,1250);lens.position.fromArray(pos);lens.lookAt(...target);
    };
    const plan=(cx,cz,h,up=[0,0,-1])=>{
     const w=h*16/9;lens=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,900);
     lens.up.fromArray(up);lens.position.set(cx,380,cz);lens.lookAt(cx,0,cz);
    };
    const site=id=>world.stream.activeBuildings().find(a=>a.id===id);
    if(name==='plan'||name==='overview'||name==='residences'){
     scene.fog=null;
     if(name==='plan')plan(150,150,310);
     if(name==='overview')aim([150,392,358],[150,0,161],55);
     if(name==='residences')aim([96,72,164],[96,0,96],52);
    }
    if(aerial){
     water.tick(.10,{position:state.player.position,camera:lens,weather:{...weather,daylight:day}});
     if(scene.getObjectByName('Hillview water surfaces')?.children.length!==10)throw Error('Incomplete estuary');
    }
    if(name==='floor-plan'||name==='house-plan'||name==='b02-plan'){
     const apt=name!=='house-plan',floor=name==='b02-plan'?3:1,a=site(!apt?'A01':floor===3?'B02':'B01'),g=a.group;
     if(apt){
      Object.assign(g,{interior:true,furniture:true,isolate:true,planWalls:true,lod:0,explore:true,exploreFloor:floor});
      g.setActiveFloor(floor);g.setRoofVisible(false);g.refreshVisibility();
     }else{g.setLOD(0);g.setRoofVisible(false);g.setActiveFloor(0);}
     const c=a.localToWorld([0,0,0]),u=a.localToWorld([0,0,-1]);
     scene.fog=null;plan(c[0],c[2],apt?20:16,[u[0]-c[0],0,u[2]-c[2]]);
    }
    if(name==='exam-lit'||name==='exam-outage'){
     const a=site('C01');
     aim(a.localToWorld([.47,1.68,.76]),a.localToWorld([2.32,1.25,3.69]),58);
     const assets=a.group.medical.records.filter(r=>r.spec.room==='exam-1'&&r.root.visible).map(r=>r.spec.id);
     if(!assets.some(id=>id.endsWith('exam-bed-1')))throw Error('Exam room did not stream');
     subject={power:state.world.power,assets};
    }
    if(name==='desk'){const a=site('C01');aim(a.localToWorld([2.2,1.67,-3.24]),a.localToWorld([6.4,1.18,-2.4]),51);}
    if(name==='arrival')aim([116,9,236],[86,8,221],47);
    if(name==='power')aim([249,5.7,231],[238,3,207],51);
    if(name==='service')aim([178,5.35,230],[192,4.4,217],53);
    if(name==='homestead')aim([123,10.1,294],[87,6.9,275],48);
    if(name==='estate')aim([210,5.2,98],[211,5.5,69],61);
    if(name==='living'){
     const a=site('A01');aim(a.localToWorld([-2.1,1.64,-.3]),a.localToWorld([-6.45,1.05,-3.2]),58);
    }
    if(['asphalt','oak','steel','shelves'].includes(name)){
     lens=camera.clone();lens.fov=26;lens.updateProjectionMatrix();
     if(name==='asphalt')aim([53,state.player.position[1]+1,100.5],[55,state.player.position[1]-.06,101.92],38);
     if(name==='oak'){
      const a=site('A01');aim(a.localToWorld([-4,1.65,2.45]),a.localToWorld([-7.1,1.21,1.45]),32);
     }
     if(name==='steel'){
      const a=site('E01'),p=a.group.userData.utility.craftingAnchors.find(v=>v.id==='REPAIR_BENCH').localPosition;
      aim([x,state.player.position[1]+1.45,z],a.localToWorld([p[0],1.13,p[2]]),54);
     }
    }
    if(['turn','survivor-face','infected-study'].includes(name)){
     const turn=name==='turn',face=name==='survivor-face',actor=turn||face?adventurer?.root:scene.getObjectByName('Native infected patrols')?.children[0];
     if(!actor)throw Error('Study actor not mounted');
     const a=actor.rotation.y+(turn?view*Math.PI/4:face?-.48:.3),r=turn?3.1:face?.84:view===0?.96:3.3;
     const p=actor.position.toArray(),h=turn?.91:face?1.57:view===0?1.48:.9;
     subject={position:p,yaw:actor.rotation.y,angle:a};
     aim([p[0]+r*Math.sin(a),p[1]+h+.06,p[2]+r*Math.cos(a)],[p[0],p[1]+h,p[2]],37);
    }
    if(name==='trail-walk'){
     const p=state.player,start=p.position.slice(),frames=[];
     host.keys.press('KeyW','KeyW');
     try{
      for(let i=0;i<180;i++){
       host.simulate(FIXED);
       frames.push({position:p.position.slice(),mode:host.locomotion.mode});
       if((i+1)%60===0){
        camera.position.fromArray(p.position);camera.position.y+=1.62;
        adventurer.place(camera.position,p.yaw,1.62);
        adventurer.project(camera,angle,p.yaw,0);
        world.tick(FIXED,camera,env);
        await Promise.all(producers.map(q=>q?.whenIdle?.()));
        renderer.render(scene,camera);
        const image=canvas.toDataURL('image/png');
        await window.writeStudy(image,{name:String(i+1),position:camera.position.toArray(),actor:p.position.slice(),
         projection:camera.projectionMatrix.toArray(),world:camera.matrixWorld.toArray(),
         resolution:[canvas.width,canvas.height],renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}});
       }
      }
     }finally{host.keys.release('KeyW');}
     if(!(start[2]-p.position[2]>3))throw Error('No forward trail travel');
     subject={start,frames};
    }
    if(name==='stair'||name==='b02-stair'||name==='wading'){
     const p=state.player,start=p.position.slice(),frames=[];
     host.keys.press('KeyW','KeyW');
     try{
      for(let i=0;i<Math.round(.76/FIXED);i++){
       host.simulate(FIXED);
       frames.push({position:p.position.slice(),mode:host.locomotion.mode});
      }
     }finally{host.keys.release('KeyW');}
     camera.position.fromArray(p.position);camera.position.y+=1.62;
     adventurer.place(camera.position,p.yaw,1.62);
     adventurer.project(camera,angle,p.yaw,0);
     subject={start,frames};
     if((name==='stair'||name==='b02-stair')&&p.position[1]-start[1]<.28)throw Error('Did not ascend '+JSON.stringify(subject));
     if(name==='wading'&&(!frames.some(f=>f.mode==='wade')||p.position[0]-start[0]<.2))throw Error('No displacement in shallows');
    }
    if(name==='serving'){
     const before=state.player.inventory.beans;
     if(!host.consume(state,'beans')||!await world.interiors.showConsumed('beans',camera))throw Error('Serving unavailable');
     world.interiors.tickConsumed(.12);
     subject={item:'beans',before,after:state.player.inventory.beans??0};
    }
    if(name==='concrete'){
     const a=site('C01');
     aim(a.localToWorld([1.3,.75,-6.19]),a.localToWorld([.87,.14,-5.41]),43);
    }
    if(name==='motion'){
     // Capture the real equipped actor, with the same fixed-step simulation,
     // melee controller and accepted displacement as the public host.
     const actor=adventurer.root,gl=renderer.getContext();
     let skin;actor.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
     const b=skin.skeleton.bones,frames=[];
     async function take(id,ticks,held,point,azimuth,distance,angle){
      for(const code of held)host.keys.press(code,code);
      if(id==='strike')host.meleeIntent.request();
      for(let i=0;i<ticks;i++)host.simulate(FIXED);
      for(const code of held)host.keys.release(code);
      const height=host.crouched?1.07:1.62;
      const p=state.player;
      camera.position.fromArray(p.position);camera.position.y+=height;
      adventurer.place(camera.position,p.yaw,height);
      adventurer.project(camera,-.07,p.yaw,0);actor.updateMatrixWorld(true);
      infected?.render(0);
      if(!actor.visible)throw Error('Survivor hidden in '+id);
      const focus=typeof point==='number'?b[point].getWorldPosition(new T.Vector3()):
       actor.localToWorld(new T.Vector3(...point));
      if(point===4)focus.y+=.046;
      if(point===10)focus.y-=.05;
      const yaw=actor.rotation.y+azimuth;
      aim([focus.x+distance*Math.sin(yaw),focus.y+.022,focus.z+distance*Math.cos(yaw)],focus.toArray(),angle);
      const t=performance.now();renderer.render(scene,lens);
      const shot=canvas.toDataURL('image/png');
      if(gl.isContextLost()||gl.drawingBufferWidth!==1920||gl.drawingBufferHeight!==1080)throw Error('Invalid study');
      const meta={name:id,cameraKind:'diagnostic',quality:'high',resolution:[canvas.width,canvas.height],weather,renderer:{...renderer.info.memory,programs:renderer.info.programs.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles},simulationSteps:ticks,held,seconds:state.world.time,position:p.position.slice(),yaw:p.yaw,
       view:lens.matrixWorld.toArray(),projection:lens.projectionMatrix.toArray(),draws:renderer.info.render.calls,
       triangles:renderer.info.render.triangles,ms:performance.now()-t,meleeCooldown:p.meleeCooldown,
       crouch:host.crouched,joints:b.map(j=>[j.name,...j.getWorldPosition(new T.Vector3()).toArray()])};
      frames.push(meta);await window.writeStudy(shot,meta);
     }
     await take('face',0,[],4,.33,.65,28);
     await take('hand',0,[],10,1.29,.48,29);
     await take('cargo',0,[],[0,.78,0],1.1,.99,29);
     await take('shoes',0,[],[0,.096,.05],.83,.73,29);
     await take('pack',0,[],[0,1.26,-.14],3.48,1.19,34);
     await take('strike',5,[],[0,.92,0],.82,3.6,33);
     await take('recover',12,[],[0,.92,0],.82,3.6,33);
     for(const [id,ticks,held] of [
      ['walk-a',7,['KeyS']],['walk-b',6,['KeyS']],['walk-c',6,['KeyS']],
      ['turning',9,['ArrowLeft']],['walk-forward',8,['KeyW']],
      ['sprint-a',7,['KeyW','ShiftLeft']],['sprint-b',6,['KeyW','ShiftLeft']],
      ['crouch',10,['KeyC']],['lateral-left',10,['KeyA']],['lateral-right',10,['KeyD']]]){
      await take(id,ticks,held,[0,.92,0],1.24,3.6,33);
     }
     lens=camera;subject={frames};
    }
    if(name==='trees'){
     const tree=scene.getObjectByName('Hillview Pine V1 C1-02');
     if(!tree)throw Error('No native pine');
     const p=tree.getWorldPosition(new T.Vector3()),r=[6,15,27][view];
     aim([p.x+.52,p.y+1.7,p.z+r],[p.x,p.y+4.65,p.z],58);
     for(let i=0;i<12;i++){world.tick(1/60,lens,env);await world.dressing.whenIdle();}
     subject={position:p.toArray(),distance:r,parts:tree.children.map(o=>[o.name,o.geometry.index.count/3])};
    }
    if(name==='outflow')aim([282,1.38,167],[277,.24,163.87],45);
    if(name==='wildlife')aim([276,4,157],[284,0,149],43);
    if(lens!==camera&&!['turn','survivor-face'].includes(name)&&adventurer)adventurer.root.visible=false;
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    const settleMs=performance.now()-began;
    const frames=[];
    for(let i=0;i<3;i++){
     const t=performance.now();renderer.render(scene,lens);const submit=performance.now()-t;
     gl.readPixels(960,540,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     frames.push({submit,total:performance.now()-t});
    }
    const png=canvas.toDataURL('image/png'),d=window.hillviewEnvironmentDiagnostics();
    if(gl.isContextLost()||!(gl instanceof WebGL2RenderingContext)||!d.shading?.patches)throw Error('Invalid scene');
    // CPU-side array sizes are a lower bound on the geometry payload.
    // Textures, frame buffers, shadows, programs and driver overhead excluded.
    const arrays=new Set(),geos=new Set();
    const add=a=>{const b=a?.array??a?.data?.array;if(b)arrays.add(b);};
    scene.traverseVisible(o=>{
     if(!o.geometry)return;
     const g=o.geometry;geos.add(g);
     add(g.index);Object.values(g.attributes).forEach(add);
     add(o.instanceMatrix);add(o.instanceColor);
    });
    const counters={streamMs,settleMs,visibleGraphGeometries:geos.size,geometryBytes:[...arrays].reduce((n,a)=>n+a.byteLength,0),
     longTasks:window.reviewLongTasks};
    return {png,counters,survivor:adventurer?.stats(),cameraKind:lens===camera?(adventurer?.stats()?.visible?'gameplay-shoulder':'gameplay-eye'):'diagnostic',subject,position:lens.position.toArray(),rotation:lens.rotation.toArray(),projection:lens.projectionMatrix.toArray(),fov:lens.fov??null,horizontalFov:lens.fov?2*Math.atan(Math.tan(lens.fov*Math.PI/360)*lens.aspect)*180/Math.PI:null,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:d.presentation.quality,
     sites:d.activeSites.map(s=>s.id),town:d.town.models,grass:d.town.yardGrass,ready:snapshot.ready,renderer:d.renderer,weather,seconds:state.world.time,market:d.interiors?.marketSlots,table:d.interiors?.tableStock,
     infected:d.infected?.active,wildlife:d.wildlife?.active,water:d.water,actors:d.infected,lighting:lighting.stats(),memory:renderer.info.memory,heap:performance.memory?.usedJSHeapSize,frames};
   };
}
// Optional local close-ups are not part of the fixed archival CI matrix.
const localPlans=[
 ['exam-lit','clinic',-.12,null,22,'clear'],['exam-outage','clinic',-.12,null,22,'clear'],
 ['trail-walk','woodland',-.14],
 ['workshop-torch','workshop-night',0,null,1,'clear'],['survivor-face','residential-street',-.11,[148.8,170,151,127]]];
async function run(){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
 const revision=git('rev-parse','HEAD'),out=path.resolve(process.env.PZ_REPORT||'qa-artifacts/silent/current');
 await fs.mkdir(out,{recursive:true});
 const host='/game/src/host/game.mjs',source=await fs.readFile(host.slice(1),'utf8');
 const root=path.resolve(process.env.PZ_DIST??'dist'),raw=await fs.readFile(path.join(root,host),'utf8');
 const payload=await appendReview(raw,source),digest=x=>createHash('sha256').update(x).digest('hex');
 const serve=servePublic(root),server=createServer((req,res)=>{
  if(req.url!==host)return serve(req,res);
  res.writeHead(200,{...headers,'Content-Type':'text/javascript'});
  res.end(payload);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const names=process.argv.slice(2),views=names.length?[...plans,...localPlans]:plans;
  for(const name of names)assert.ok(views.some(p=>p[0]===name),'Unknown view '+name);
  const seeds=await scenarios({includeUtility:true});
  const {heightAt}=await import('../../game/src/world/civil-mesh.mjs');
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info']});
  for(const [name,fixture,angle,point,hour=16.25,profile='auto'] of views){
   if(names.length&&!names.includes(name))continue;
   for(let view=0;view<({turn:8,'infected-study':3,trees:3}[name]??1);view++){
   const shot=['turn','infected-study','trees'].includes(name)?name+'-'+view:name;
   const seed=seeds.find(s=>s.name===fixture),state=structuredClone(seed.state);state.world.time=Math.round(hour*3600);
   if(point){const [x,z,a,b]=point;state.player.position=[x,heightAt(x,z),z];state.player.yaw=Math.atan2(x-a,z-b);}
   if(name==='stair'){
    // Same lower B01 flight used by the bidirectional navigation test.
    state.player.position=[183.14999990463258,2.908695652173913,67.78];state.player.yaw=Math.PI;
   }
   if(name==='b02-stair'){
    // Same local lower-flight start (-2.72, .30, 2.825) in the west-facing block.
    state.player.position=[239.85000009536742,1.4304347826086954,73.22];state.player.yaw=0;
   }
   if(name==='exam-outage'||name==='exam-lit'){
    // Player and lens both in exam 1. The medical system uses the
    // player's room on the far side of the closed reception partition.
    state.world.power=name==='exam-lit';
    state.player.position=[210.98,2.009565217391305,129.74];
    state.player.yaw=Math.atan2(1.8,2.93);
   }
   if(name==='serving')state.player.hunger=56;
   const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'}),errors=[];
   page.setDefaultTimeout(150000);console.log('Starting',name,new Date().toISOString());
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   try{
    if(['motion','trail-walk'].includes(name))await page.exposeFunction('writeStudy',async(image,data)=>{
     const bytes=Buffer.from(image.split(',')[1],'base64');
     const stem=path.join(out,name+'-'+data.name);
     await fs.writeFile(stem+'.png',bytes);
     await fs.writeFile(stem+'.json',JSON.stringify({...data,revision,hostSHA256:digest(raw),tourSHA256:digest(await fs.readFile(__filename)),sha256:digest(bytes)},null,2)+'\n');
     console.log('Study',data.name,data.draws??data.renderer.calls,data.triangles??data.renderer.triangles);
    });
    await page.addInitScript(()=>{
     window.reviewLongTasks=[];
     new PerformanceObserver(l=>window.reviewLongTasks.push(...l.getEntries().map(e=>[Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});
    });
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&weather='+profile);
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs'),store=createSaveStore();await store.save(state);await store.close();},state);
    const start=Date.now();await page.click('#continue');
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'));
    assert.ok(await page.isHidden('#menu'),await page.textContent('#status'));
    const startMs=Date.now()-start;
    const {png,...data}=await page.evaluate(a=>window.reviewScene(a),{angle,name,view});
    const bytes=Buffer.from(png.split(',')[1],'base64');
    assert.equal(data.quality,'high');assert.deepEqual(data.resolution,[1920,1080]);assert.ok(data.renderer.calls>0&&data.renderer.triangles>0);
    if(name==='overcast')assert.ok(data.weather.cloudCover>=.85&&data.weather.rain===0&&data.weather.wetness<=.15,'Expected a dry overcast front: '+JSON.stringify(data.weather));
    if(name==='crossing')assert.ok(data.weather.rain===0&&data.weather.wetness>=.2&&data.weather.cloudCover<.65,'Expected partly cloudy post-rain conditions: '+JSON.stringify(data.weather));
    if(name==='rain')assert.ok(data.weather.rain>=.45&&data.weather.wetness>=.75,'Expected sustained rainfall: '+JSON.stringify(data.weather));
    if(['turn','survivor-face','hero'].includes(name))assert.ok(data.survivor?.visible||!data.survivor&&name==='hero');
    if(name==='trees')assert.ok(data.subject.parts.every(p=>p[1]>0));
    if(fixture==='estuary-wildlife')assert.ok(data.water&&data.wildlife>0);
    if(seed.site&&!point)assert.ok(data.sites.includes(seed.site));
    if(fixture==='supermarket')assert.ok(data.market>=12);
    if(fixture==='residential-kitchen')assert.ok(data.table>=2);
    assert.deepEqual(errors,[]);
    const meta={revision,hostSHA256:digest(raw),tourSHA256:digest(await fs.readFile(__filename)),name:shot,fixture,hour,view,profile,seed:'Authored Hillview Alpha / district-tour newGame',spawn:state.player.position,engine:'Three.js WebGL2 / Chromium '+browser.version()+' SwiftShader',startMs,...data,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    await fs.writeFile(out+'/'+shot+'.png',bytes);
    await fs.writeFile(out+'/'+shot+'.json',JSON.stringify(meta,null,2)+'\n');console.log(name,bytes.length,data.sites,data.frames);
   }catch(e){console.error(name,e,errors);process.exitCode=1;}finally{await page.close();}
   }
  }
 }finally{await browser?.close();server.close();}
}
module.exports={plans,appendReview};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
