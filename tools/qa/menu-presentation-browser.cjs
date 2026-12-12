/* Reuse the presentation gate's actual public server/browser and real saved
 * game. Captures are evidence, not substitutions for gameplay assertions. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const manifest=require('../../game/data/assets/public-menu-ui.json'),timeout=45000;
async function captureMenu(browser,page,url,output='qa-artifacts/main-menu'){
 await fs.mkdir(output,{recursive:true});
 const report={viewports:[],cases:[]};
 await page.waitForFunction(()=>!document.querySelector('#menu').inert&&!document.querySelector('#title-screen')&&document.querySelector('#menu').dataset.saveState==='available',null,{timeout});
 for(const entry of Object.values(manifest.runtime)){
  const response=await page.request.get(new URL(entry.path.slice(7),url).href);assert.equal(response.ok(),true);assert.match(response.headers()['content-type'],/^image\/webp(?:;|$)/);
  const bytes=await response.body();assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 }
 await page.waitForFunction(()=>['menu-art','menu-wordmark'].every(id=>{const el=document.getElementById(id);return el.complete&&el.naturalWidth>0&&!el.hidden;}),null,{timeout});
 for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2048,1152],[2560,1440],[3840,2160],[1920,1200],[3440,1440],[800,560],[360,640],[1024,768]]){
  await page.setViewportSize({width,height});await page.mouse.move(width-2,height-2);await page.locator('#game-title').focus();
  const m=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];};return {brand:rect('#game-title'),actions:rect('.menu-actions'),nav:rect('.menu-navigation'),footer:rect('.menu-foot'),scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],art:[document.querySelector('#menu-art').naturalWidth,document.querySelector('#menu-art').naturalHeight],logo:[document.querySelector('#menu-wordmark').naturalWidth,document.querySelector('#menu-wordmark').naturalHeight],fit:getComputedStyle(document.querySelector('#menu-art')).objectFit,marker:getComputedStyle(document.querySelector('#continue'),'::before').opacity,buttons:['continue','new','settings'].map(id=>rect('#'+id))};});
  assert.deepEqual(m.scroll,[width,height]);assert.deepEqual(m.art,[2048,1152]);assert.deepEqual(m.logo,[1064,280]);assert.equal(m.fit,'contain');assert.ok(m.brand[1]+m.brand[3]<=m.nav[1]+1,'brand overlaps navigation '+width);assert.ok(m.actions[1]+m.actions[3]<=m.footer[1]+1,'navigation overlaps footer '+width);assert.equal(m.marker,'1');assert.ok(m.buttons.every(([x,y,w,h])=>x>=0&&x+w<=width+1&&h>=44));
  const file=`menu-${width}x${height}.png`;await page.screenshot({path:path.join(output,file),animations:'disabled',timeout});report.viewports.push({width,height,file,...m});
 }
 await page.setViewportSize({width:1280,height:720});await page.locator('#settings').focus();assert.equal(await page.locator('#settings').evaluate(el=>getComputedStyle(el,'::before').opacity),'1');await page.keyboard.press('Shift+Tab');assert.equal(await page.locator('#new').evaluate(el=>el===document.activeElement),true);
 report.cases.push('saved-game default selection, focus indicator and keyboard order');
 report.navigation=await page.evaluate(()=>({elapsedMs:performance.now(),navigation:performance.getEntriesByType('navigation').map(e=>({domContentLoaded:e.domContentLoadedEventEnd})),artwork:performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/ui/')).map(e=>({name:e.name,encodedBytes:e.encodedBodySize,durationMs:e.duration}))}));
 const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
 try{
  const failed=await context.newPage();for(const entry of Object.values(manifest.runtime))await failed.route('**/'+entry.path.slice(7),route=>route.abort('failed'));
  await failed.goto(url,{waitUntil:'domcontentloaded',timeout});await failed.waitForFunction(()=>!document.querySelector('#menu').inert&&!document.querySelector('#title-screen')&&document.querySelector('#menu').dataset.saveState==='empty',null,{timeout});
  assert.equal(await failed.locator('#menu-art').isHidden(),true);assert.equal(await failed.locator('#menu-brand-fallback').isVisible(),true);assert.ok(await failed.locator('#new').isEnabled());
  await failed.locator('#settings').click();await failed.getByRole('heading',{name:'Settings & controls',exact:true}).waitFor({timeout});await failed.keyboard.press('Escape');assert.equal(await failed.locator('#settings').evaluate(el=>el===document.activeElement),true);
  report.cases.push('failed decorative requests retain functional settings and focus restoration');
  await failed.screenshot({path:path.join(output,'menu-artwork-failure.png'),animations:'disabled',timeout});
 }finally{await context.close();}
 await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: official menu source-derived assets, ten viewports, saved-game selection, keyboard focus and failed artwork fallback');return report;
}
module.exports={captureMenu};
