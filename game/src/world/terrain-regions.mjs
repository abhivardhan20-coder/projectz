/* Approximate region masks traced against the original blueprint image.
 * Existing approved parcel envelopes and metric roads take precedence.
 * Interpreted natural features are identified rather than claimed as survey data. */
import {size,scale,chunkSize,sites,roads,roadNodes,roadSection,districts,physicalRoadBounds} from './layout.mjs';
import {districtBSurfaceAt} from './district-b-exterior.mjs';
import {TYPES,MATS,makeConfig,field,localHeight,surfaceFromField,smooth,clamp,fbm} from '../assets/environment/terrain-foundry-core.mjs';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
const copy=o=>JSON.parse(JSON.stringify(o));
export const TERRAIN_BLUEPRINT=freeze({revision:'hillview-terrain-v1',image:'Hillview Alpha World Blueprint.png',imageSHA256:'608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea',sourceSHA256:'6b25f8e87889a1023bbb134fc0db1d4a8394dc2b1ca906281aac326a7e3433ad',raster:[1536,1024],mapFrame:[74,91,896,837],logical:[size,size],metresPerLogical:scale,chunkLogical:chunkSize,origin:'NW',axes:['east','up','south'],roadNodes:copy(roadNodes),roads:copy(roads),roadSection:copy(roadSection),sites:copy(sites),districts:copy(districts),profile:{west:8,east:0,estuaryBed:-2.8},printedRoadBands:{arterialX:[48,51],arterialZ:[47,50],loopX:[[12,15],[76,79]],loopZ:[[12,15],[73,76]]},status:'candidate: existing anchors locked; rendered footprint/entrance overlay and full browser audit pending'});
const rect=(id,type,variant,pixels,kind='illustrated',extra={})=>{
 const [x0,z0,x1,z1]=pixels,[l,t,r,b]=TERRAIN_BLUEPRINT.mapFrame;
 return {id,type,variant,pixels,bounds:[(x0-l)/(r-l)*size*scale,(z0-t)/(b-t)*size*scale,(x1-l)/(r-l)*size*scale,(z1-t)/(b-t)*size*scale],kind,...extra};
};
// The actual water and modular road geometry remain owned by the host.
// Drainage masks start east of the perimeter: no ditch cuts a street.
export const terrainRegions=freeze([
 rect('I-north-outlet','drainage','outlet',[816,211,849,222]),
 rect('I-south-outlet','drainage','outlet',[816,493,851,504]),
 rect('I-north-channel','ditch','straight',[811,209,837,225],'interpreted'),
 rect('I-south-channel','ditch','straight',[811,489,839,510],'interpreted'),
 rect('H-path','dirt','path',[112,220,125,432],'interpreted'),
 rect('H-transition','transition','organic',[145,104,157,814],'interpreted',{transition:'grass_forest'}),
 rect('H-grade','slope','rolling',[125,104,145,814],'interpreted'),
 rect('A01-drive','gravel','compacted',[205,274,219,314]),
 rect('A02-drive','gravel','compacted',[305,274,317,314]),
 rect('A03-drive','gravel','compacted',[385,274,397,314]),
 rect('A-north-yard','backyard','lawn',[192,200,455,316]),
 rect('A-south-yard','backyard','worn',[193,342,456,448]),
 rect('C-parking','parking','marked',[510,361,565,444]),
 rect('D-east-lot','parking','damaged',[365,511,450,650]),
 rect('D-loading-edge','road','edge',[204,514,227,649],'interpreted'),
 rect('D-west-loading','gravel','compacted',[198,520,240,643]),
 rect('E-service','gravel','track',[512,534,646,652]),
 rect('F-access','dirt','open',[666,540,738,650]),
 rect('G-garden','dirt','rutted',[394,711,449,747]),
 rect('G-worn','mud','ruts',[337,777,379,796],'interpreted'),
 rect('G-track','gravel','track',[299,701,335,790],'interpreted'),
 rect('G-run','backyard','fence-edge',[301,739,454,793]),
 rect('I-upper-bank','embankment','irregular',[782,229,815,436],'interpreted'),
 rect('I-lower-bank','embankment','irregular',[782,522,815,676],'interpreted'),
 rect('S-dry','dry','patchy',[536,699,771,823]),
 rect('S-vacant','vacant','overgrown',[463,693,534,830]),
 rect('NE-vacant','vacant','path',[784,107,821,198])
]);
const configs=new Map(),seed=482917;
function config(type,variant,transition){const key=type+':'+variant+':'+transition;if(!configs.has(key))configs.set(key,makeConfig(type,{variant,transition,seed}));return configs.get(key);}
function atRect(x,z,b){return Math.min(x-b[0],b[2]-x,z-b[1],b[3]-z);}
function outside(x,z,b){return Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3]));}
const pads=sites.map(s=>s.bounds.map(v=>v*scale)),corridors=roads.map(physicalRoadBounds);
const canonical=legacy=>legacy==='asphalt'?'road':legacy==='sidewalk'?'sidewalk':legacy==='verge'?'grass':legacy==='estuary-bed'||legacy==='shore'?'mud':legacy==='woodland'?'forest':'grass';
function oneHot(i,moisture=.18,veg=0){const w=new Float32Array(12);w[i]=1;return {w,moisture,wear:1,veg};}
function blend(a,b,t){if(t<=0)return a;if(t>=1)return b;const w=new Float32Array(12);for(let i=0;i<12;i++)w[i]=a.w[i]*(1-t)+b.w[i]*t;return {w,moisture:a.moisture+(b.moisture-a.moisture)*t,wear:a.wear+(b.wear-a.wear)*t,veg:a.veg+(b.veg-a.veg)*t};}
function regionAt(x,z,legacy){if(['asphalt','sidewalk','verge','estuary-bed'].includes(legacy))return null;const shared=districtBSurfaceAt(x,z);if(shared)return shared;for(const r of terrainRegions)if(atRect(x,z,r.bounds)>=0)return r;return null;}
export function terrainTypeFor(x,z,legacy){return regionAt(x,z,legacy)?.type??canonical(legacy);}
export function foundryFieldAt(x,z,legacy,visual){
 if(legacy==='asphalt')return oneHot(2,.12);
 if(legacy==='sidewalk')return oneHot(6,.13);
 const type=canonical(legacy),base=field(config(type,type==='forest'?'mixed':type==='mud'?'trampled':undefined),x,z,true);
 if(legacy==='estuary-bed')return blend(base,oneHot(10,.97),.72);
 if(legacy==='verge')return base;
 const r=regionAt(x,z,legacy);if(!r)return visual&&type==='forest'?blend(base,oneHot(8,.46,.7),.66*smooth(.30,.68,fbm(x*.19,z*.19,seed+61))):base;
 const b=r.bounds,cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2,d=r.distance??atRect(x,z,b);
 const f=r.type==='parking'||r.type==='sidewalk'?oneHot(r.type==='parking'?2:6,.18):field(config(r.type,r.variant,r.transition),x-cx,z-cz,true);
 const feather=visual&&r.id==='H-path'?1.7+fbm(x*.47,z*.47,seed):1.5;
 return blend(base,f,smooth(0,Math.min(feather,(b[2]-b[0])/2,(b[3]-b[1])/2),d));
}
// Preserve the macro grade and suppress relief on pads and roads.
export function foundryRelief(x,z,legacy){
 if(x<=0||x>=size*scale||z<=0||z>=size*scale||['asphalt','sidewalk','verge','estuary-bed'].includes(legacy))return 0;
 let d=Infinity;for(const b of pads){d=Math.min(d,outside(x,z,b));if(d===0)return 0;}for(const b of corridors){d=Math.min(d,outside(x,z,b));if(d===0)return 0;}
 const margin=smooth(0,3,d)*smooth(0,2,Math.min(x,z,size*scale-x,size*scale-z));if(!margin)return 0;
 const r=regionAt(x,z,legacy),type=r?.type??canonical(legacy),c=config(type,r?.variant,r?.transition),n=(fbm(x*.34,z*.34,seed)-.5)*.045;
 if(type==='ditch'||type==='drainage'){const b=r.bounds,cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;return Math.min(0,localHeight(c,x-cx,z-cz,true))*.42*margin*smooth(0,.8,atRect(x,z,b));}
 if(['slope','embankment','transition','road','sidewalk','parking'].includes(type))return n*margin*.4;
 return clamp(localHeight(c,x,z,true),-.09,.09)*margin*.72;
}
export function fieldTraversal(f,slope,waterDepth=0){return surfaceFromField(f,slope,waterDepth);}
export const terrainTypeDefinitions=freeze(TYPES.map(t=>({...t,variants:[...t.variants]})));
export const terrainMaterials=freeze(MATS.map(m=>({...m,rgb:[...m.rgb]})));
