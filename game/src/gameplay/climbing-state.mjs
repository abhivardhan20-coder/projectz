/* Revision-qualified pruning state, independent of the graphics cache.
 * Never import R01 node IDs or mint inventory from decorative vegetation. */
export const CLIMBING_REVISION=2;
export const climbingStateKey='climbingR02';
const validId=id=>typeof id==='string'&&/^climb:r02:(?:site:[A-Z]\d{2}(?:-HOUSE)?|cell:[0-9]:[0-9]):[a-z0-9-]{1,64}$/.test(id);
const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const stages=['emerging','young','mature','dense','aging'];
const hosts=['brick','concrete','fence','corner','ground','tree','balcony','roof','fenceTop','wallbase'];
const conditions=['natural','damaged','dry','sparse','trampled','yellowing'];
export function validateClimbingState(state){
 const data=state.world.climbingR02;if(data===undefined)return;
 if(!record(data)||data.version!==2||!record(data.plants)||Object.keys(data).some(k=>!['version','plants'].includes(k))||Object.keys(data.plants).length>512)throw Error('Invalid climbing R02 state');
 for(const [id,v] of Object.entries(data.plants)){
  if(!validId(id)||!record(v)||Object.keys(v).some(k=>!['variantId','seed','host','stage','state','coverage','recipe','support','cuts'].includes(k))||
   !/^CV-0[1-7]-\d{2}$/.test(v.variantId)||!Number.isSafeInteger(v.seed)||v.seed<0||v.seed>0xffffffff||!hosts.includes(v.host)||!stages.includes(v.stage)||!conditions.includes(v.state)||!Number.isFinite(v.coverage)||v.coverage<=0||v.coverage>1.5||v.recipe!==1||!/^([a-f0-9]{8})$/.test(v.support)||!Array.isArray(v.cuts)||v.cuts.length>512||v.cuts.some((x,i)=>!Number.isSafeInteger(x)||x<=0||x>100000||(i&&x<=v.cuts[i-1])))throw Error('Invalid climbing R02 plant '+id);
 }
}
export function savedClimbingCuts(state,id,recipe){
 const row=state?.world.climbingR02?.plants?.[id];if(!row)return [];
 for(const k of ['variantId','seed','host','stage','state','coverage','recipe','support'])if(row[k]!==recipe[k])throw Error('Climbing R02 saved recipe mismatch '+id);
 return row.cuts.slice();
}
export function storeClimbingCuts(state,id,recipe,cuts){
 if(!validId(id))throw Error('Invalid climbing plant ID');
 const next={version:2,plants:{...state.world.climbingR02?.plants,[id]:{...recipe,cuts:[...new Set(cuts)].sort((a,b)=>a-b)}}};
 validateClimbingState({world:{climbingR02:next}});state.world.climbingR02=next;
}
