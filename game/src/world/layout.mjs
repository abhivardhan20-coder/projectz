/* Original digitisation of Hillview Alpha raster, using visual alignment over conflicting printed ranges. */
export const scale=3, size=100, chunkSize=10, roadSection={asphalt:6.5,verge:1,sidewalk:2,total:12.5};
export const districts=Object.freeze([
 ['A','Residential',[14,15,48,49]],['B','Apartments',[54,15,84,35]],['C','Clinic',[54,36,84,49]],['D','Supermarket',[14,57,48,80]],['E','Workshop',[54,57,73,80]],['F','Utilities',[74,57,85,80]],['G','Rural',[17,85,48,99]],['H','Woodland',[0,0,10,100]],['I','Estuary',[90,0,100,100]]
].map(([id,name,bounds])=>({id,name,bounds})));
export const sites=Object.freeze([
 ['A01','A','house',[16,19,27,31],0,'S','H04',1],['A02','A','house',[28,19,37,31],0,'S','H03',1],['A03','A','house',[38,19,47,31],0,'S','H05',1],
 ['A04','A','house',[16,36,27,48],2,'N','H01',1],['A05','A','house',[28,36,37,48],2,'N','H02',2],['A06','A','house',[38,36,47,48],2,'N','H06',1],
 ['B01','B','apartment',[57,17,67,30],1,'E','APARTMENT',3],['B02','B','apartment',[74,17,84,30],3,'W','APARTMENT',4],
 ['C01','C','clinic',[62,38,79,49],0,'S','CLINIC',1],['D01','D','market',[19,63,38,78],0,'S','MARKET',1],['E01','E','utility',[58,62,70,77],0,'S','UTIL_U06',1],['F01','F','utility',[75,62,84,77],0,'S','UTIL_U04',1],
 ['G01-HOUSE','G','house',[18,88,28,98],0,'S','H03',1],['G01','G','farm',[29,87,47,99],0,'W','CHICKEN_HABITAT',1]
].map(([id,district,family,bounds,quarterTurns,entry,variant,storeys])=>Object.freeze({id,district,family,bounds:Object.freeze(bounds),quarterTurns,entry,variant,storeys,center:Object.freeze([(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2])})));
// Alpha 1.0 raster registration: the original drawing, not the overlaid audit lines,
// is the source. These two axes are constrained by matching multiple visible controls.
// Preserve the surveyed precision; the raster does not define millimetre coordinates.
export const ROAD_REGISTRATION=Object.freeze({frame:Object.freeze([74,91,896,837]),arterialX:49.6,northZ:7.85});
const {arterialX:X,northZ:N}=ROAD_REGISTRATION;
export const roadNodes=Object.freeze({NW:[11.5,N],NT:[X,N],NE:[87.5,N],WM:[11.5,53],MID:[X,53],EM:[87.5,53],SW:[11.5,82.5],ST:[X,82.5],SE:[87.5,82.5],NR:[X,0],SR:[X,100],WR:[11.5,33.5],MR:[X,33.5]});
export const roads=Object.freeze([['NW','NT'],['NT','NE'],['NW','WR'],['WR','WM'],['WM','SW'],['SW','ST'],['ST','SE'],['NE','EM'],['EM','SE'],['NR','NT'],['NT','MR'],['MR','MID'],['MID','ST'],['ST','SR'],['WM','MID'],['MID','EM'],['WR','MR']].map(([a,b])=>({id:a+'-'+b,a,b,from:roadNodes[a],to:roadNodes[b],...roadSection})));
export function logicalToWorld(x,z,y=0){if(![x,z,y].every(Number.isFinite))throw Error('Nonfinite position');return [x*scale,y,z*scale]}
export function worldToLogical(x,y,z){if(![x,y,z].every(Number.isFinite))throw Error('Nonfinite position');return [x/scale,z/scale,y]}
export function cellAt(x,z){return x>=0&&z>=0&&x<size&&z<size?`${Math.floor(x/chunkSize)}:${Math.floor(z/chunkSize)}`:null}
export function ownerOf(id){const s=sites.find(s=>s.id===id);if(!s)throw Error('Unknown site '+id);return cellAt(...s.center)}
export function cellsFor(bounds){const [x0,z0,x1,z1]=bounds,a=[];for(let z=0;z<size;z+=chunkSize)for(let x=0;x<size;x+=chunkSize)if(x<x1&&x+chunkSize>x0&&z<z1&&z+chunkSize>z0)a.push(cellAt(x,z));return a;}
// This map is authored, not generated during play. Index each parcel once;
// navigation asks for the owners on every movement substep.
const emptyCell=Object.freeze([]),sitesByCell=new Map();
for(const site of sites)for(const id of cellsFor(site.bounds)){
 const bucket=sitesByCell.get(id);if(bucket)bucket.push(site);else sitesByCell.set(id,[site]);
}
for(const bucket of sitesByCell.values())Object.freeze(bucket);
export function queryCell(id){return sitesByCell.get(id)??emptyCell;}
export function physicalRoadBounds(r){const x0=Math.min(r.from[0],r.to[0])*scale,z0=Math.min(r.from[1],r.to[1])*scale,x1=Math.max(r.from[0],r.to[0])*scale,z1=Math.max(r.from[1],r.to[1])*scale,half=r.total/2;return x0===x1?[x0-half,z0,x1+half,z1]:[x0,z0-half,x1,z1+half];}
export function validateLayout(){const errors=[],ids=new Set(),intersect=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];for(const s of sites){if(ids.has(s.id))errors.push('duplicate '+s.id);ids.add(s.id);const d=districts.find(d=>d.id===s.district);if(!d||s.bounds[0]<d.bounds[0]||s.bounds[1]<d.bounds[1]||s.bounds[2]>d.bounds[2]||s.bounds[3]>d.bounds[3])errors.push('site outside district '+s.id);if(s.bounds[0]>=s.bounds[2]||s.bounds[1]>=s.bounds[3])errors.push('invalid bounds '+s.id);for(const r of roads)if(intersect(s.bounds.map(x=>x*scale),physicalRoadBounds(r)))errors.push('parcel intersects road '+s.id+' '+r.id);if(!ownerOf(s.id))errors.push('no chunk owner '+s.id);}
for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++)if(intersect(sites[i].bounds,sites[j].bounds))errors.push('overlapping parcels '+sites[i].id+' '+sites[j].id);
const seen=new Set(['MID']);let changed=true;while(changed){changed=false;for(const r of roads)if(seen.has(r.a)||seen.has(r.b)){const n=seen.size;seen.add(r.a);seen.add(r.b);changed||=seen.size!==n;}}if(seen.size!==Object.keys(roadNodes).length)errors.push('disconnected road graph');return {ok:!errors.length,errors,districts:districts.length,sites:sites.length,roads:roads.length,worldMetres:[size*scale,size*scale]};}
export function grade(x,z){const p=sites.find(s=>x>=s.bounds[0]&&x<=s.bounds[2]&&z>=s.bounds[1]&&z<=s.bounds[3]);const xx=p?p.center[0]:x;return Math.max(0,Math.min(8,8*(1-xx/92)));}
export function fitSite(id,dimensions){const s=sites.find(s=>s.id===id);if(!s||dimensions.length!==3||!dimensions.every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid fit request');const [w,_,d]=dimensions,span=[(s.bounds[2]-s.bounds[0])*scale,(s.bounds[3]-s.bounds[1])*scale],actual=s.quarterTurns%2?[d,w]:[w,d];return {fits:actual[0]<=span[0]+.0001&&actual[1]<=span[1]+.0001,available:span,actual};}
