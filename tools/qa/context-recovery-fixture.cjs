/* Hosted browser-only fixture: real WEBGL_lose_context, never a production hook. */
const assert=require('node:assert/strict');
async function forceContextLoss(page,timeout){
 await page.evaluate(()=>{
  const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2'),extension=gl?.getExtension('WEBGL_lose_context');
  if(!extension)throw Error('Missing real WebGL loss extension');
  window.__pzContextLoss={canvas,gl,extension};extension.loseContext();
 });
 await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().graphicsContextLost,null,{timeout});
 const diagnostic=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
 const frozen=await diagnostic();
 assert.equal(frozen.renderMode,'webgl2');assert.equal(frozen.framebuffer?.compliant,false);
 assert.equal(await page.evaluate(()=>{const f=window.__pzContextLoss;return f.canvas===document.querySelector('#view')&&f.gl.isContextLost();}),true);
 if(frozen.sessionActive)await page.getByRole('dialog',{name:'3D graphics interrupted',exact:true}).waitFor({timeout});
 await page.keyboard.press('KeyW');
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
 const held=await diagnostic();assert.equal(held.graphicsContextLost,true);assert.equal(held.renderMode,'webgl2');assert.deepEqual(held.position,frozen.position);assert.deepEqual(held.player,frozen.player);assert.deepEqual(held.renderActivity,frozen.renderActivity);
 return frozen;
}
async function restoreContext(page,timeout){
 const started=Date.now();
 await page.evaluate(()=>window.__pzContextLoss.extension.restoreContext());
 await page.waitForFunction(()=>{
  const d=window.hillviewEnvironmentDiagnostics(),f=window.__pzContextLoss;
  return d.renderMode==='webgl2'&&!d.graphicsContextLost&&document.querySelector('#view')===f.canvas&&!f.gl.isContextLost()&&d.framebuffer?.compliant&&f.gl.drawingBufferWidth===1920&&f.gl.drawingBufferHeight===1080&&(!d.sessionActive||d.renderer.calls>0);
 },null,{timeout});
 assert.equal(await page.locator('#graphics-recovery-dialog').evaluate(e=>e.open),false);
 return Date.now()-started;
}
module.exports={forceContextLoss,restoreContext};
