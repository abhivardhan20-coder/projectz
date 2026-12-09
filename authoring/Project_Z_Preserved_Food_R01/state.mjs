import {clamp01} from './definitions.mjs';
const clone=o=>JSON.parse(JSON.stringify(o));
const choice=(v,a)=>a.includes(v);
const fraction=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
const variants=['clean','used','scuffed','dent','edgeDent','cornerDent','rust','wornClamp','residue'];
export function initialState(d,opts={}){const s={sealIntegrity:'intact',closurePose:'closed',quantity:{unit:'fraction',value:1,capacity:1},condition:'fresh',damage:{variantId:'clean',dentAmount:0,rustAmount:0,labelWear:0,seed:42},detachedPartIds:[],tabRaised:false,clampLocked:d.family==='clamp',gasketRemoved:false,revision:0,...clone(opts)};return validateState(d,s);}
export function validateState(d,s){if(!s||!choice(s.sealIntegrity,['intact','broken'])||!choice(s.closurePose,['closed','partiallyOpen','open','detached'])||!s.quantity||s.quantity.unit!=='fraction'||s.quantity.capacity!==1||!fraction(s.quantity.value)||!choice(s.condition,['fresh','aged','spoiled'])||!s.damage||!choice(s.damage.variantId,variants)||!['dentAmount','rustAmount','labelWear'].every(k=>fraction(s.damage[k]))||!Number.isSafeInteger(s.damage.seed)||s.damage.seed<0||!Array.isArray(s.detachedPartIds)||new Set(s.detachedPartIds).size!==s.detachedPartIds.length||s.detachedPartIds.some(x=>x!=='closure')||!['tabRaised','clampLocked','gasketRemoved'].every(k=>typeof s[k]==='boolean')||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error('Invalid preserved food state');
 if(s.sealIntegrity==='intact'&&(s.closurePose!=='closed'||s.quantity.value!==1))throw Error('Intact seal requires closed full container');
 if((s.closurePose==='detached')!==s.detachedPartIds.includes('closure'))throw Error('Closure ownership mismatch');
 if(d.family==='clamp'&&(s.closurePose==='detached'||s.clampLocked&&(s.closurePose!=='closed'||s.gasketRemoved)))throw Error('Invalid clamp state');
 if(d.family!=='clamp'&&(s.clampLocked||s.gasketRemoved))throw Error('Not a clamp container');
 if(d.closure!=='scored'&&s.tabRaised)throw Error('No pull tab');
 return clone(s);}
// Pure state reducer. No transfer side effects. Gameplay must atomically commit transfer + state through its owner.
export function reduceState(d,current,command){const s=validateState(d,current);const before=JSON.stringify(s);const c=command??{};let transfer=0;
 switch(c.type){
 case 'raiseTab': if(d.closure!=='scored'||s.closurePose!=='closed')throw Error('Tab unavailable');s.tabRaised=true;break;
 case 'unlock':if(d.family!=='clamp')throw Error('No clamp');s.clampLocked=false;break;
 case 'lock':if(d.family!=='clamp'||s.closurePose!=='closed'||s.gasketRemoved)throw Error('Cannot latch');s.clampLocked=true;break;
 case 'open':if(s.clampLocked)throw Error('Release clamp first');if(s.closurePose==='detached')throw Error('Closure detached');s.sealIntegrity='broken';s.closurePose=c.partial?'partiallyOpen':'open';s.tabRaised=d.closure==='scored';break;
 case 'detach':if(d.family==='clamp'||s.closurePose==='closed')throw Error('Open removable closure first');s.closurePose='detached';s.sealIntegrity='broken';s.detachedPartIds=['closure'];break;
 case 'close':if(d.closure==='scored'&&s.sealIntegrity==='broken')throw Error('Scored lid cannot be resealed');if(s.closurePose==='detached')throw Error('Reattach first');s.closurePose='closed';break;
 case 'reattach':if(d.closure!=='screw'||s.closurePose!=='detached')throw Error('No reusable cap to reattach');s.closurePose='closed';s.detachedPartIds=[];break;
 case 'removeGasket':if(d.family!=='clamp'||s.closurePose!=='open')throw Error('Open clamp lid first');s.gasketRemoved=true;break;
 case 'replaceGasket':if(d.family!=='clamp'||s.clampLocked)throw Error('Release clamp first');s.gasketRemoved=false;break;
 case 'extract':if(!['open','detached'].includes(s.closurePose)||s.sealIntegrity!=='broken')throw Error('Open container fully before extraction');if(typeof c.amount!=='number'||!Number.isFinite(c.amount)||c.amount<=0||c.amount>s.quantity.value+1e-12)throw Error('Insufficient quantity');transfer=Math.min(c.amount,s.quantity.value);s.quantity.value=clamp01(s.quantity.value-transfer);break;
 case 'condition':if(!choice(c.value,['fresh','aged','spoiled']))throw Error('Invalid food condition');s.condition=c.value;break;
 case 'damage':s.damage={...s.damage,...clone(c.patch)};break;
 default:throw Error('Unsupported command');}
 if(JSON.stringify(s)!==before)s.revision++;
 return {state:validateState(d,s),transfer};}
export function canStack(d,s){return d.stackable&&s.closurePose==='closed'&&s.sealIntegrity==='intact'&&s.damage.variantId!=='edgeDent'&&s.damage.variantId!=='cornerDent';}
// Visual projection only: existing PZ inventory remains the owner of preparation/remaining/freshness.
export function projectHostBeans(d,item,{freshnessPercent=100}={}){if(d.hostDefinitionId!==item?.definitionId)throw Error('No verified host binding');const remaining=item.state?.consumable?.remaining??1;const opened=Boolean(item.state?.preparation?.opened)||remaining<1;return initialState(d,{sealIntegrity:opened?'broken':'intact',closurePose:opened?'open':'closed',quantity:{unit:'fraction',value:clamp01(remaining),capacity:1},condition:freshnessPercent<=0?'spoiled':freshnessPercent<=25?'aged':'fresh',damage:{variantId:(item.condition??100)<65?'used':'clean',dentAmount:0,rustAmount:0,labelWear:clamp01(1-(item.condition??100)/100),seed:42},tabRaised:opened,revision:item.revision??0});}
