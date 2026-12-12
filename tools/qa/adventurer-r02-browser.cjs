/* Real Hillview dev-only survivor smoke. No external model URLs, no
 * additional renderer. Exercise the original game and disposable save. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const {activateControl,captureNativeEye}=require('./startup-evidence.cjs'),{waitForManualSave}=require('./save-feedback.cjs');
(async()=>{
 const root=path.resolve('dist-adventurer-qa'),html=await fs.readFile(path.join(root,'index.html'),'utf8');
 assert.match(html,/data-pz-qa-build="adventurer-r02"/,'Run build:dev -- --adventurer first');
 const server=createServer(require('./public-http.cjs').servePublic(root));await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const hardware=process.env.PZ_REQUIRE_D3D11==='1';if(hardware&&process.platform!=='win32')throw Error('Physical D3D11 requires Windows');
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,headless:!hardware,args:hardware?['--use-gl=angle','--use-angle=d3d11']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[],requests=[];
  page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',req=>requests.push(req.url()));page.on('dialog',d=>d.accept());
  const url='http://127.0.0.1:'+server.address().port+'/?adventurer=on&envDiagnostics=1&infected=off';
  const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
  const loaded=async()=>{await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'));assert.equal(await page.locator('#menu').isHidden(),true,await page.locator('#status').textContent());const d=await diag();assert.equal(d.renderMode,'webgl2');assert.equal(d.graphicsContextLost,false);assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});assert.equal(d.adventurer.triangles,50792);assert.equal(d.adventurer.joints,62);assert.equal(d.adventurer.clips,24);assert.equal(d.adventurer.firstPerson,true);assert.equal(d.adventurer.backpack,false);if(hardware){assert.match(d.lighting.backend,/Direct3D\s*11|D3D11/i);assert.doesNotMatch(d.lighting.backend,/SwiftShader|WARP|Microsoft Basic|software/i);}return d;};
  await page.goto(url);await page.getByRole('button',{name:'New game'}).click();const initial=await loaded();
  await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'));await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'));
  await page.keyboard.down('KeyW');try{await page.waitForFunction(before=>{const d=window.hillviewEnvironmentDiagnostics(),p=d.position;return Math.hypot(p[0]-before[0],p[2]-before[2])>.5&&d.adventurer.animation.clip==='Walk';},initial.position,{timeout:90000,polling:100});}finally{await page.keyboard.up('KeyW');}
  const moved=await diag();await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor();await activateControl(page.getByRole('button',{name:/^save game$/i}));await waitForManualSave(page);
  await fs.mkdir('qa-artifacts/adventurer-r02',{recursive:true});await captureNativeEye(page,'qa-artifacts/adventurer-r02/first-person.jpg');
  const saved=await diag();await activateControl(page.getByRole('button',{name:'Return to main menu',exact:true}));await page.waitForFunction(()=>!window.hillviewEnvironmentDiagnostics().sessionActive&&window.hillviewEnvironmentDiagnostics().adventurer===null);
  await activateControl(page.getByRole('button',{name:'Continue saved game',exact:true}));const restored=await loaded();assert.deepEqual(restored.position,saved.position);
  assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith('http://127.0.0.1:')||u.startsWith('data:')||u.startsWith('blob:')));assert.ok(!requests.some(u=>/\.(glb|gltf)(?:$|\?)/i.test(u)));
  await fs.writeFile('qa-artifacts/adventurer-r02/gameplay.json',JSON.stringify({backend:restored.lighting?.backend,initial,moved,saved,restored,errors},null,2));console.log('PASS Adventurer R02 native Full HD development gameplay, walking and save/Continue; hardware='+hardware);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
