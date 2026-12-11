const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {captureSignature}=require('./capture-signature.cjs');

// Use real keyboard activation on a visible, enabled control. Unlike a pointer
// click this does not require two consecutive compositor frames for stability.
async function activateControl(control,key='Enter'){
 // Title and save transitions can leave a visible menu temporarily inert.
 const interactive=control.and(control.page().locator(':not([inert], [inert] *)'));
 await interactive.waitFor({state:'visible'});
 assert.equal(await interactive.isEnabled(),true);
 await interactive.focus();
 assert.equal(await interactive.evaluate(e=>e.ownerDocument.activeElement===e),true,'Expected keyboard focus');
 await interactive.press(key);
}

async function captureNativeEye(page,file){
 // Re-render the ordinary live camera into its actual WebGL buffer. This is
 // world-image evidence, not a browser screenshot of the surrounding UI.
 const image=await page.evaluate(()=>window.hillviewWildlifeCapture('eye'));
 assert.ok(image?.startsWith('data:image/jpeg;base64,'),'Expected native camera capture');
 const {width,height,cells}=await page.evaluate(captureSignature,image);
 assert.deepEqual([width,height],[1920,1080]);
 assert.ok(Math.max(...cells)-Math.min(...cells)>8,'Native camera capture is blank');
 await fs.writeFile(file,Buffer.from(image.split(',')[1],'base64'));
}
module.exports={activateControl,captureNativeEye};
