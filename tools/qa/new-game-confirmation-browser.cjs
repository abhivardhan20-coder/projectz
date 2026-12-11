/* The actual seeded presentation session uses the same public host and
 * IndexedDB. This function never authorizes replacement of the seeded save. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
async function captureConfirmation(page,output='qa-artifacts/new-game-confirmation'){
 const timeout=45000,dialog=page.locator('#new-game-confirmation'),cancel=page.locator('#cancel-new-game'),confirm=page.locator('#confirm-new-game');
 const snapshot=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('projectz-hillview-alpha-v1',1);req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readonly'),store=tx.objectStore('saves'),keys=['current','previous','revision'],rows=keys.map(key=>store.get(key));tx.oncomplete=()=>{db.close();resolve(rows.map(r=>r.result));};tx.onabort=()=>{db.close();reject(tx.error);};};
 }));
 const before=await snapshot(),report={viewports:[],cases:[]};assert.ok(before[0]);
 await page.locator('#new').click({timeout});await dialog.waitFor({state:'visible',timeout});
 assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);
 assert.equal(await dialog.evaluate(e=>e.matches(':modal')),true);
 await page.keyboard.press('Tab');assert.equal(await confirm.evaluate(e=>e===document.activeElement),true);
 await page.keyboard.press('Shift+Tab');assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);
 await page.locator('#continue').evaluate(e=>e.focus());assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);
 assert.equal(await page.locator('#new').isDisabled(),true);
 await fs.mkdir(output,{recursive:true});
 for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1440],[3840,2160],[1920,1200],[3440,1440],[800,560],[360,640],[1024,768]]){
  await page.setViewportSize({width,height});
  const m=await dialog.evaluate(d=>({width:d.scrollWidth,height:d.scrollHeight,rects:['.confirmation-brand','#new-survival-heading','#new-survival-warning','#confirm-new-game','#cancel-new-game'].map(s=>{const r=d.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];})}));
  assert.ok(m.width<=width&&m.height<=height,'dialog overflow '+width+'x'+height);assert.ok(m.rects.every(([x,y,w,h])=>x>=-1&&y>=-1&&x+w<=width+1&&y+h<=height+1));assert.ok(m.rects.slice(-2).every(r=>r[3]>=44));
  const file=`confirmation-${width}x${height}.png`;await page.screenshot({path:path.join(output,file),animations:'disabled',timeout});report.viewports.push({width,height,file,rects:m.rects});
 }
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden',timeout});await page.waitForFunction(()=>!document.querySelector('#new').disabled,null,{timeout});assert.equal(await page.locator('#new').evaluate(e=>e===document.activeElement),true);assert.deepEqual(await snapshot(),before);
 await page.locator('#new').click({timeout});await dialog.waitFor({state:'visible',timeout});await cancel.click({timeout});await dialog.waitFor({state:'hidden',timeout});await page.waitForFunction(()=>!document.querySelector('#new').disabled,null,{timeout});assert.deepEqual(await snapshot(),before);
 report.cases.push('initial cancel focus, native modal isolation, tab containment, responsive geometry, Escape and Cancel preserve all three raw save records');
 await page.setViewportSize({width:1280,height:720});await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: cinematic new-game confirmation and unchanged IndexedDB records');return report;
}
module.exports={captureConfirmation};
