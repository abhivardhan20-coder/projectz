/* Local authoring verification: requires an installed Playwright package and Chromium. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),
  http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const types={'.html':'text/html','.mjs':'text/javascript'};
const originPath='/authoring/blueprints/forge/materials/';
async function main(){
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(url.pathname==='/favicon.ico'){res.statusCode=204;return res.end();}
   const f=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
   if(!f.startsWith(root+path.sep))throw Error('invalid path');
   const contentType=types[path.extname(f)];
   if(!contentType)throw Error('unexpected content type');
   res.setHeader('Content-Type',contentType);res.end(await fs.readFile(f));
  }catch{res.statusCode=404;res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+originPath,output=process.argv[2]??'/tmp/forge-materials-evidence';
 await fs.mkdir(output,{recursive:true});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,headless:true,
   args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],loadErrors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('requestfailed',r=>loadErrors.push(r.url()));page.on('response',r=>{if(!r.ok())loadErrors.push(r.url());});
  const a=Date.now();await page.goto(url);await page.waitForFunction(()=>window.forgeMaterialViewerStats,{},{timeout:20000});
  const startupMs=Date.now()-a,stats=()=>page.evaluate(()=>window.forgeMaterialViewerStats()),board=await stats();
  assert.equal(board.webgl,true);assert.equal(board.meshes,26);assert.equal(board.leases,24);
  const snap=name=>page.screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:91});
  await snap('dry-material-board');
  await page.locator('#surface').selectOption('asphalt');
  const pixels=()=>page.locator('#view').evaluate(c=>c.toDataURL());
  const dry=await pixels();await page.locator('#wet').focus();await page.keyboard.press('End');
  assert.notEqual(await pixels(),dry);
  await page.locator('#detail').selectOption('flat');assert.ok((await stats()).calls>0);
  const first=(await stats()).drawingBuffer;
  await page.mouse.move(512,300);await page.mouse.down();await page.mouse.move(610,360);await page.mouse.up();
  assert.deepEqual((await stats()).drawingBuffer,first);
  await page.locator('#surface').selectOption('');await page.locator('#detail').selectOption('full');await page.locator('#reset').click();
  await snap('wet-material-board');
  assert.deepEqual(errors,[]);assert.deepEqual(loadErrors,[]);
  const report={board,startupMs,renderer:'Chromium WebGL2 / ANGLE SwiftShader',errors,loadErrors};
  await fs.writeFile(path.join(output,'browser-results.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
