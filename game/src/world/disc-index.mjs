/* Conservative broad phase for static, metre-scale circular footprints.
 * The caller keeps its exact distance, height and escape rules. */
export function createDiscIndex({cellSize=15,extent='radius'}={}){
 if(!Number.isFinite(cellSize)||cellSize<=0)throw Error('Invalid disc index cell size');
 const bins=new Map();let largest=0,count=0;
 function add(row){
  const r=row[extent];if(![row.x,row.z,r].every(Number.isFinite)||r<0)throw Error('Invalid disc footprint');
  const key=Math.floor(row.x/cellSize)+':'+Math.floor(row.z/cellSize),bucket=bins.get(key);
  if(bucket)bucket.push(row);else bins.set(key,[row]);largest=Math.max(largest,r);count++;
 }
 function* candidates(x,z,radius){
  if(!count)return;
  if(![x,z,radius].every(Number.isFinite)||radius<0)throw Error('Invalid disc query');
  // The extra epsilon is broad-phase only. Exact contact is decided by callers.
  const reach=radius+largest+1e-8,minX=Math.floor((x-reach)/cellSize),maxX=Math.floor((x+reach)/cellSize),minZ=Math.floor((z-reach)/cellSize),maxZ=Math.floor((z+reach)/cellSize);
  // A large query should visit populated bins, not enumerate an enormous empty grid.
  if(!Number.isSafeInteger(minX)||!Number.isSafeInteger(maxX)||!Number.isSafeInteger(minZ)||!Number.isSafeInteger(maxZ)||(maxX-minX+1)*(maxZ-minZ+1)>bins.size*4){
   for(const bucket of bins.values())yield* bucket;return;
  }
  for(let iz=minZ;iz<=maxZ;iz++)for(let ix=minX;ix<=maxX;ix++)yield* bins.get(ix+':'+iz)??[];
 }
 function clear(){bins.clear();largest=0;count=0;}
 return {add,candidates,clear,stats:()=>({count,bins:bins.size,largest})};
}
export function vistaObstructs(index,p,{radius,height,from=null}){
 for(const b of index.candidates(p[0],p[2],radius)){
  if(p[1]+height<=b.y||p[1]+.025>=b.y+b.height)continue;
  const d=Math.hypot(p[0]-b.x,p[2]-b.z);if(d>=radius+b.radius)continue;
  if(from&&d>Math.hypot(from[0]-b.x,from[2]-b.z)+1e-6)continue;
  return true;
 }
 return false;
}
