/* Exercise the real Playwright locator against the two statuses emitted by
 * game.mjs. No runtime code or save data is changed by this disposable page. */
const assert=require('node:assert/strict');
const {waitForManualSave}=require('./save-feedback.cjs');
async function verifySaveFeedback(browser){
 const context=await browser.newContext();
 try{
  const page=await context.newPage();
  await page.setContent('<div class="hud-notes">Saved to IndexedDB</div><section id="overlay" role="dialog" aria-modal="true" aria-labelledby="overlay-title"><h2 id="overlay-title">Paused</h2><p role="status" class="save-feedback">Saving game...</p></section>');
  const feedback=page.locator('p.save-feedback');
  // The old query falsely reports success from the stale HUD.
  await page.getByText('Saved to IndexedDB',{exact:true}).waitFor({timeout:500});
  await assert.rejects(waitForManualSave(page,{timeout:500}),/Timeout/);
  await feedback.evaluate(el=>el.textContent='Saved to IndexedDB');
  // The actual CI failure: two visible success messages are legal UI.
  await assert.rejects(page.getByText('Saved to IndexedDB',{exact:true}).waitFor({timeout:1000}),/strict mode violation/);
  await waitForManualSave(page,{timeout:1000});
  // Neither a failure nor a hidden status can satisfy the corrected query.
  await feedback.evaluate(el=>el.textContent='Save failed: injected failure');
  await assert.rejects(waitForManualSave(page,{timeout:500}),/Timeout/);
  await feedback.evaluate(el=>{el.textContent='Saved to IndexedDB';el.hidden=true;});
  await assert.rejects(waitForManualSave(page,{timeout:500}),/Timeout/);
  console.log('PASS: manual-save feedback rejects stale HUD, save failure and hidden status; accepts visible dialog confirmation even with duplicate HUD text');
 }finally{await context.close();}
}
module.exports={verifySaveFeedback};
