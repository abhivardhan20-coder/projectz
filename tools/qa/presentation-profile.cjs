// Usage: node tools/qa/presentation-profile.cjs <public build directory>
const {chromium}=require('playwright'),{createServer}=require('node:http'),path=require('node:path');
const {servePublic}=require('./public-http.cjs');
async function run(){
 const serve=servePublic(path.resolve(process.argv[2]??'dist'));
 const server=createServer((req,res)=>{if(req.url!=='/')res.setHeader('Cache-Control','private,max-age=600');return serve(req,res);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&infected=off&weather=clear';
  page.setDefaultTimeout(180000);
  await page.addInitScript(()=>{
   const stats=window.timings={frames:[],loadingFrames:[],long:[]},now=()=>Math.round(performance.now());
   new PerformanceObserver(l=>stats.long.push(...l.getEntries().map(e=>[Math.round(e.startTime),e.duration]))).observe({type:'longtask',buffered:true});
   document.addEventListener('DOMContentLoaded',()=>stats.dom=now());
   new MutationObserver(()=>{
    const menu=document.querySelector('#menu'),layer=document.querySelector('#session-loading');
    if(!menu||!layer)return;
    if(!menu.inert&&!menu.hidden)stats.menu??=now();
    if(stats.begin&&menu.hidden&&layer.hidden&&!document.querySelector('#hud').hidden)stats.play??=now();
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['hidden','inert']});
   function tick(){if(stats.play)stats.frames.push(now());else if(stats.begin)stats.loadingFrames.push(now());if(stats.frames.length<6)requestAnimationFrame(tick);}
   requestAnimationFrame(tick);
  });
  for(const mode of ['cold','warm','new','continue']){
   await page.goto(url);await page.waitForFunction(()=>window.timings.menu);
   if(mode==='continue')await page.evaluate(async()=>{
    const {newGame}=await import('/game/src/gameplay/survival-state.mjs'),{heightAt}=await import('/game/src/world/civil-mesh.mjs'),{createSaveStore}=await import('/game/src/persistence/save-store.mjs');
    const store=createSaveStore();await store.save(newGame([53,heightAt(53,100.5),100.5]));await store.close();
   });
   if(['new','continue'].includes(mode)){
    await page.evaluate(mode=>{window.timings.begin=Math.round(performance.now());document.getElementById(mode).click();},mode);
    await page.waitForFunction(()=>window.timings.frames.length===6||document.querySelector('#status').classList.contains('danger'));
   }
   const result=await page.evaluate(mode=>{
    const s=window.timings,d=window.hillviewEnvironmentDiagnostics?.(),images=performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/ui/'));
    const gaps=[s.begin,...s.loadingFrames,s.play].slice(1).map((t,i)=>t-[s.begin,...s.loadingFrames][i]);
    return {mode,dom:s.dom,menu:s.menu,entry:s.play-s.begin,paints:s.loadingFrames.length,maxGap:Math.max(...gaps),long:s.long.filter(([t])=>t<(s.play??s.menu)),heap:performance.memory?.usedJSHeapSize,images:images.reduce((sum,e)=>sum+e.transferSize,0),frameTimes:s.frames,renderer:d?.renderer,buffer:d?.framebuffer,status:document.querySelector('#status').textContent};
   },mode);
   console.log(JSON.stringify(result));
   if(['new','continue'].includes(mode)){
    if(!result.buffer?.compliant||result.buffer.width!==1920||result.buffer.height!==1080||
     !(result.renderer?.calls>0&&result.entry>0&&result.frameTimes.length===6))throw Error('Incomplete native startup profile '+mode);
   }
  }
 }finally{await browser.close();server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
