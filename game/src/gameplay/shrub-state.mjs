/* Host-owned R02 garden state. No unapproved berry or wood inventory item
 * is minted. Mutations survive eviction and use game time, not wall time. */
const validId=id=>typeof id==='string'&&/^shrub:r02:(?:terrain:[0-9]:[0-9]|town:[0-9]:[0-9]|site:[A-Z]\d{2}(?:-HOUSE)?):[a-f0-9]{8}$/.test(id);
const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const asset=id=>typeof id==='string'&&/^SW-(0[1-9]|10)-(0[1-9]|1[0-2])$/.test(id);
const branch=id=>typeof id==='string'&&/^n(?:0|[1-9][0-9]{0,3})$/.test(id);
const modes=['mature','trimmed','cut','trampled'];
export const SHRUB_RECOVERY=Object.freeze({trample:6*3600,cut:86400,regrowing:2*86400});
export function validateShrubState(state){
 const data=state.world.shrubsR02;if(data===undefined)return;
 if(!record(data)||data.version!==2||!record(data.plants)||Object.keys(data).some(k=>!['version','plants'].includes(k))||Object.keys(data.plants).length>4096)throw Error('Invalid shrubs R02 save');
 for(const [id,v] of Object.entries(data.plants)){
  if(!validId(id)||!record(v)||Object.keys(v).some(k=>!['asset','seed','support','mode','removed','at'].includes(k))||!asset(v.asset)||!Number.isSafeInteger(v.seed)||v.seed<0||v.seed>0xffffffff||typeof v.support!=='string'||!/^[a-f0-9]{8}$/.test(v.support)||!modes.includes(v.mode)||!Number.isFinite(v.at)||v.at<0||v.at>state.world.time||!Array.isArray(v.removed)||v.removed.length>256||v.removed.some((x,i)=>!branch(x)||(i&&Number(x.slice(1))<=Number(v.removed[i-1].slice(1))))||(['cut','trampled'].includes(v.mode)&&v.removed.length))throw Error('Invalid shrubs R02 plant '+id);
 }
}
export function shrubMutation(state,row){
 const v=state?.world.shrubsR02?.plants?.[row.id];if(!v)return {mode:'mature',removed:[],at:0};
 if(v.asset!==row.asset||v.seed!==row.seed||v.support!==row.support)throw Error('Shrubs R02 recipe mismatch '+row.id);
 return v;
}
export function effectiveShrubState(m,time){
 const age=Math.max(0,time-m.at);
 if(m.mode==='cut'){if(age<SHRUB_RECOVERY.cut)return {state:'mature',cut:true,removed:[]};if(age<SHRUB_RECOVERY.cut+SHRUB_RECOVERY.regrowing)return {state:'regrowing',cut:false,removed:[]};return {state:'mature',cut:false,removed:[]};}
 if(m.mode==='trampled')return {state:age<SHRUB_RECOVERY.trample?'trampled':'mature',cut:false,removed:[]};
 return {state:m.mode,cut:false,removed:m.removed.slice()};
}
export function storeShrubMutation(state,row,mode,removed=[]){
 const value={asset:row.asset,seed:row.seed,support:row.support,mode,removed:[...new Set(removed)].sort((a,b)=>Number(a.slice(1))-Number(b.slice(1))),at:state.world.time};
 const next={version:2,plants:{...state.world.shrubsR02?.plants,[row.id]:value}};
 validateShrubState({world:{time:state.world.time,shrubsR02:next}});state.world.shrubsR02=next;return value;
}
