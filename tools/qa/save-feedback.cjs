/* Wait for the manual save transaction's own status, not a HUD message.
 * The HUD can retain success from an earlier save while a new save is pending. */
function waitForManualSave(page,options={}){
 const dialog=page.getByRole('dialog',{name:'Paused',exact:true});
 return dialog.locator('p.save-feedback[role="status"]').filter({hasText:/^Saved to IndexedDB$/}).waitFor({...options,state:'visible'});
}
module.exports={waitForManualSave};
