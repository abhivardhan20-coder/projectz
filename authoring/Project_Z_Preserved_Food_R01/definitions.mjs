export const mm = n => n * .001;
const rows = [
 ['CannedBeans','Hearth Beans','can',75,110,75,'#933b27','#f1dfb5','beans'],
 ['CannedSoup','Pine Soup','can',73,108,73,'#4d6544','#e7dfb9','soup'],
 ['CannedTomatoes','Red Orchard Tomatoes','can',75,110,75,'#a72924','#f5dcb3','tomatoes'],
 ['TunaCan','Harbor Tuna','can',83,30,83,'#294d69','#ede0c3','tuna'],
 ['CannedVegetables','Garden Mix','can',73,110,73,'#64764a','#ead176','vegetables'],
 ['CannedMeat','Frontier Meat','can',84,65,84,'#81382f','#e8c9a4','meat'],
 ['CannedFruit','Sunny Fruit','can',73,110,73,'#d58c23','#fff0bd','fruit'],
 ['SardinesTin','Coast Sardines','tin',105,30,65,'#234e70','#eae3cd','sardines'],
 ['JamJar','Hill Jam','jar',80,110,80,'#753243','#f0dfc7','jam'],
 ['PickleJar','Farm Pickles','jar',95,160,95,'#58632d','#ece0bd','pickles'],
 ['SauceBottle','Camp Sauce','bottle',65,220,65,'#a64e2b','#f3dcba','sauce'],
 ['PreserveContainer','Store Preserve','clamp',110,140,110,'#a45a25','#f0dfbd','preserve'],
];
export const definitions = Object.freeze(rows.map(([id,label,family,w,h,d,ink,paper,recipe],i)=>Object.freeze({id:'PRES_'+id,version:1,panel:i+1,label,family,dimensions:Object.freeze([mm(w),mm(h),mm(d)]),ink,paper,recipe,wall:family==='can'||family==='tin'?.00030:family==='bottle'?.003:family==='clamp'?.004:.0035,stackable:family==='can'||family==='tin',lodSegments:Object.freeze([40,24,12]),closure:family==='clamp'?'hinged':family==='jar'||family==='bottle'?'screw':'scored',materialSlots:Object.freeze(['shell','closure','label','contents']),hostDefinitionId:i===0?'PZ-FOOD-004':null})));
export const byId = Object.freeze(Object.fromEntries(definitions.map(d=>[d.id,d])));
export function requireDefinition(id){if(!Object.hasOwn(byId,id))throw Error('Unknown preserved food asset: '+id);return byId[id];}
export const clamp01=n=>Math.min(1,Math.max(0,n));
export function random(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
export function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function metadata(d){const [w,h,z]=d.dimensions;return {assetId:d.id,version:d.version,panel:d.panel,dimensions:d.dimensions,origin:'base-center',front:d.family==='tin'?'+Y':'+Z',wallThicknessM:d.wall,recipe:d.recipe,closure:d.closure,collider:{type:d.family==='tin'||d.family==='clamp'?'box':'cylinder',center:[0,h/2,0],dimensions:[w,h,z],radius:w/2,height:h},stacking:{compatible:d.stackable,base:[0,0,0],top:[0,h,0],footprint:[w,z]},pivots:{closure:[0,h, d.closure==='screw'?0:-z/2],grip:[0,h*.52,0]},lodSegments:d.lodSegments,hostDefinitionId:d.hostDefinitionId};}
