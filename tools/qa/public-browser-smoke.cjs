const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
const root=path.resolve(process.argv[2]??'dist');
const server=createServer(async (req,res)=>{try{const name=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!name.startsWith(root+'/'))throw Error();const bytes=await fs.readFile(name);res.setHeader('Content-Type',({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(name)]??'application/octet-stream');res.end(bytes);}catch{res.statusCode=404;res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 const launch={};if(process.env.PZ_CHROMIUM_PATH)launch.executablePath=process.env.PZ_CHROMIUM_PATH;if(process.env.PZ_SOFTWARE_GL==='1')launch.args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
 browser=await chromium.launch(launch);
 const page=await browser.newPage({viewport:{width:960,height:540}});const errs=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); const failed=[];page.on('response',r=>{if(!r.ok())failed.push([r.status(),r.url()])});const url='http://127.0.0.1:'+server.address().port;
 const readSave=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('projectz-hillview-alpha-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;const x=db.transaction('saves').objectStore('saves').get('current');x.onerror=()=>reject(x.error);x.onsuccess=()=>{db.close();resolve(x.result);};};}));
 const save=async()=>{await page.locator('#pause').click();await page.getByRole('button',{name:/save/i}).click();await page.getByText('Saved to IndexedDB',{exact:true}).waitFor();return readSave();};
 const start=Date.now(); await page.goto(url);await page.getByRole('button',{name:'New game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});const msg=await page.locator('#status').textContent();console.log('START',Date.now()-start,msg);assert.equal(msg,'Playable development scene initialized');
 const renderer=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)});console.log('RENDERER',renderer);assert.ok(renderer);
 const first=await save();console.log('SPAWN',first.player.position,first.player.yaw);
 await page.locator('#close').click();await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'));await page.keyboard.press('KeyE');await page.waitForTimeout(2000);await page.keyboard.down('KeyW');await page.waitForTimeout(5500);await page.keyboard.up('KeyW');
 const second=await save();console.log('MOVED',second.player.position);assert.ok(Math.hypot(second.player.position[0]-first.player.position[0],second.player.position[2]-first.player.position[2])>.4);
 const open=s=>s.world.sites.A01.components.find(v=>v.id==='FRONT_ENTRY').state.target;
 assert.equal(open(second),1);await page.reload();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden,null,{timeout:75000});const third=await save();assert.deepEqual(third.player.position,second.player.position);assert.equal(open(third),1);assert.deepEqual(errs,[]);assert.deepEqual(failed,[]);if(process.env.PZ_SCREENSHOT){await page.locator('#close').click();await page.screenshot({path:process.env.PZ_SCREENSHOT});}console.log('PASS: real WebGL2 start, input, door, IndexedDB save and reload');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1});
