/* Authoring gallery integration test. Not part of the deployed game or its FPS gates. */
const {createServer}=require('node:http');
const {mkdir,readFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=resolve(__dirname,'../..');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.bin':'application/octet-stream','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
  if(!path.startsWith(root+sep))throw Error('Invalid path');
  res.setHeader('Content-Type',types[extname(path)]??'application/octet-stream');res.end(await readFile(path));
 }catch{res.statusCode=404;res.end();}
});
(async()=>{
 await new Promise(y=>server.listen(0,'127.0.0.1',y));
 let browser;try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1100,height:720}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const assets=JSON.parse(await readFile(resolve(root,'game/data/assets/registry.json'),'utf8')).assets;
  const specs=[assets.find(a=>a.id==='architecture.house.factory'),assets.find(a=>a.id.includes('basin-faucet')),assets.find(a=>a.id.includes('chicken-r08'))];
  await page.goto('http://127.0.0.1:'+server.address().port+'/asset-gallery/index.html');
  await page.locator('#results button').first().waitFor();
  if(process.env.PZ_GALLERY_EVIDENCE)await mkdir(process.env.PZ_GALLERY_EVIDENCE,{recursive:true});
  for(const asset of specs){
   assert.ok(asset,'independent reference selector');
   await page.locator('#search').fill(asset.id);
   await page.locator('#results button').first().click();
   await page.waitForFunction(()=>/visible triangles/.test(document.querySelector('#measurements').textContent),null,{timeout:30000});
   for(const view of ['Front','Rear','Side','Top','Three-quarter'])await page.locator('#view').selectOption(view);
   await page.locator('#lighting').selectOption('Overcast gameplay');
   await page.locator('#grid').check();
   await page.locator('#bounds').check();
   assert.match(await page.locator('#materials').textContent(),/^Materials:/);
   if(asset.id==='architecture.house.factory'){
    assert.equal(await page.locator('#collision').isEnabled(),true);
    await page.locator('#collision').check();
    await page.locator('#collision').uncheck();
   }
   const choices=await page.locator('#variant option').count();
   if(choices>1){
    await page.locator('#variant').selectOption({index:choices-1});
    await page.waitForFunction(()=>/visible triangles/.test(document.querySelector('#measurements').textContent),null,{timeout:30000});
   }
   const clips=await page.locator('#clip option').count()-1;
   if(clips){await page.locator('#clip').selectOption({index:1});await page.locator('#clip').selectOption({index:0});}
   if(process.env.PZ_GALLERY_EVIDENCE)await page.locator('#viewport canvas').screenshot({path:resolve(process.env.PZ_GALLERY_EVIDENCE,asset.id+'.jpg'),type:'jpeg',quality:70});
   console.log(JSON.stringify({id:asset.id,choices,clips,measure:await page.locator('#measurements').textContent()}));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(y=>server.close(y));}
})().catch(e=>{console.error(e);process.exitCode=1;});
