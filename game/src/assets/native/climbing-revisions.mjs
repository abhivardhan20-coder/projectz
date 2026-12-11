/* Restore historical viewer states into their ORIGINAL donor revision.
 * No R01 node index is ever interpreted as an R02 cut, or as a placed
 * Hillview host identity. This is a catalog/inspection compatibility API,
 * not a second vegetation world or a migration of gameplay host recipes. */
const stages=['emerging','young','mature','dense','aging'];
const hosts=['brick','concrete','fence','corner','ground','tree','balcony','roof','fenceTop','wallbase','window','pavement','slope','wire','treeBranch','branch','none'];
const conditions=['natural','damaged','dry','sparse','trampled','yellowing'];
const fields=['version','variantId','seed','host','stage','state','coverage','anchor','removed'];
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const familyCounts=[12,14,12,12,8,10,12];
const validVariant=id=>typeof id==='string'&&/^CV-0[1-7]-\d{2}$/.test(id)&&Number(id.slice(-2))>=1&&Number(id.slice(-2))<=familyCounts[Number(id[4])-1];
function sourceState(v){
 if(!plain(v)||Object.keys(v).length!==fields.length||fields.some(k=>!Object.hasOwn(v,k))||![1,2].includes(v.version)||!validVariant(v.variantId)||
 !Number.isSafeInteger(v.seed)||v.seed<0||v.seed>0xffffffff||!hosts.includes(v.host)||!stages.includes(v.stage)||!conditions.includes(v.state)||
 !Number.isFinite(v.coverage)||v.coverage<=0||v.coverage>1.5||!Array.isArray(v.anchor)||v.anchor.length!==3||![...v.anchor].every(Number.isFinite)||
 !Array.isArray(v.removed)||v.removed.length>100000||[...v.removed].some(n=>!Number.isSafeInteger(n)||n<0||n>100000))throw Error('Invalid climbing viewer state');
 // Keep the original removal array, even duplicate descendants from pruning
 // a parent after a child. Its order is source history, not an R02 cut list.
 return {version:v.version,variantId:v.variantId,seed:v.seed,host:v.host,stage:v.stage,state:v.state,coverage:v.coverage,anchor:[...v.anchor],removed:[...v.removed]};
}
const packFor=version=>version===1?'climbing-r01':'climbing-r02';
function freezeState(s){Object.freeze(s.anchor);Object.freeze(s.removed);return Object.freeze(s);}
export function normalizeClimbingArchive(input){
 if(!plain(input))throw Error('Invalid climbing archive');
 const wrapped=Object.hasOwn(input,'schema');
 const source=sourceState(wrapped?input.source:input),pack=packFor(source.version),registryId='wave2.'+pack+'.'+source.variantId.toLowerCase(),
 // The donor plant recipe ID is variant@seed. Revision qualification does
 // not make this a unique world placement ID; host and anchor remain in source.
 stateId=registryId+'@'+source.seed;
 if(wrapped&&(![...Object.keys(input)].every(k=>['schema','registryId','stateId','source'].includes(k))||input.schema!==1||input.registryId!==registryId||input.stateId!==stateId))throw Error('Climbing archive revision or identity mismatch');
 return Object.freeze({schema:1,registryId,stateId,source:freezeState(source)});
}
const sameSet=(a,b)=>{const x=new Set(a),y=new Set(b);return x.size===y.size&&[...x].every(n=>y.has(n));};
export async function restoreClimbingArchive(input,loadModule){
 const archive=normalizeClimbingArchive(input),s=archive.source,pack=packFor(s.version);
 const m=await loadModule(pack);
 if(!m.models.some(v=>v.id===s.variantId))throw Error('Unknown climbing variant '+archive.registryId);
 const graph=m.restoreClimbingState(s),roundtrip=m.serializeClimbingState(graph);
 if(roundtrip.version!==s.version||fields.filter(k=>!['anchor','removed'].includes(k)).some(k=>roundtrip[k]!==s[k])||
 roundtrip.anchor.some((v,i)=>v!==s.anchor[i]))throw Error('Climbing source recipe changed '+archive.stateId);
 // A donor's permissive restore can ignore arbitrary or partial node IDs.
 // Never silently lose such state: it must match full prunable descendants.
 if(!sameSet(roundtrip.removed,s.removed))throw Error('Invalid climbing pruning closure '+archive.stateId);
 return {archive,pack,graph};
}
