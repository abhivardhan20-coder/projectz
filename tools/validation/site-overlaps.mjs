/* CPU candidate finder for visible, opaque, axis-aligned structural faces.
 * Positive polygon area is necessary, not sufficient, for visible z-fighting.
 * A hidden joint or a deliberate second skin needs review in the game. */
import * as T from '../../game/src/vendor/three.mjs';
import {sites} from '../../game/src/world/layout.mjs';
import {makeSiteLibrary} from '../../game/src/world/native-sites.mjs';
import {createExtensionSite} from '../../game/src/world/district-extensions.mjs';
import {installCanvasDouble} from '../../tests/fixtures/canvas-double.mjs';
import {pathToFileURL} from 'node:url';

const cross=([a,b],[c,d],[x,y])=>(c-a)*(y-b)-(d-b)*(x-a);
export function overlapArea(a,b){
 let polygon=a;
 const sign=Math.sign(cross(...b));
 if(!sign)return 0;
 for(let i=0;i<3&&polygon.length;i++){
  const clipped=[],p=b[i],q=b[(i+1)%3];
  let prev=polygon.at(-1),s=sign*cross(p,q,prev);
  for(const point of polygon){
   const t=sign*cross(p,q,point);
   if((s<0)!==(t<0))clipped.push(prev.map((v,k)=>v+(point[k]-v)*s/(s-t)));
   if(t>=0)clipped.push(point);
   prev=point;s=t;
  }
  polygon=clipped;
 }
 let area=0;
 for(let i=2;i<polygon.length;i++)area+=cross(polygon[0],polygon[i-1],polygon[i]);
 return Math.abs(area)/2;
}
export function inspectFaces(root,{minArea=.01}={}){
 const planes=new Map(),examples=[];
 const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const world=new T.Matrix4(),instance=new T.Matrix4();
 let triangles=0,faces=0,candidates=0;
 root.updateMatrixWorld(true);
 root.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.isSkinnedMesh||Array.isArray(mesh.material)||mesh.material.transparent||mesh.material.polygonOffset||!mesh.material.visible)return;
  const {index,attributes:{position},drawRange}=mesh.geometry;
  const start=drawRange.start,end=Math.min(index?.count??position.count,start+drawRange.count);
  for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
   world.copy(mesh.matrixWorld);
   if(mesh.isInstancedMesh){mesh.getMatrixAt(j,instance);world.multiply(instance);}
   for(let k=start;k+2<end;k+=3){
    triangles++;
    for(let v=0;v<3;v++)points[v].fromBufferAttribute(position,index?index.getX(k+v):k+v).applyMatrix4(world);
    for(let axis=0;axis<3;axis++){
     const plane=points[0].getComponent(axis);
     if(Math.abs(points[1].getComponent(axis)-plane)>1e-6||Math.abs(points[2].getComponent(axis)-plane)>1e-6)continue;
     const projected=points.map(p=>[p.getComponent((axis+1)%3),p.getComponent((axis+2)%3)]);
     const area=cross(...projected)/2;
     if(Math.abs(area)<minArea)continue;
     const key=axis+':'+Math.round(plane*100000)+':'+Math.sign(area);
     const list=planes.get(key)??[];
     const x=projected.map(p=>p[0]),y=projected.map(p=>p[1]);
     list.push({projected,left:Math.min(...x),right:Math.max(...x),bottom:Math.min(...y),top:Math.max(...y),
      name:[mesh.parent?.name,mesh.name,mesh.material.name,j,k/3].join('/')});
     planes.set(key,list);faces++;
     break;
    }
   }
  }
 });
 for(const [key,rows] of planes){
  rows.sort((a,b)=>a.left-b.left);
  for(let i=0;i<rows.length;i++){
   const a=rows[i];
   for(let j=i+1;j<rows.length&&rows[j].left<a.right;j++){
    const b=rows[j];
    if(a.top<=b.bottom||a.bottom>=b.top)continue;
    const area=overlapArea(a.projected,b.projected);
    if(area<minArea)continue;
    candidates++;
    examples.push({key,area,a:a.name,b:b.name,bounds:[a.left,a.bottom,a.right,a.top]});
    examples.sort((a,b)=>b.area-a.area);examples.length=Math.min(8,examples.length);
   }
  }
 }
 return {triangles,faces,candidates,examples};
}

export async function inspectSites(){
 let reset=installCanvasDouble();
 const lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),rows=[];
 try{
  for(const {id} of sites){
   if(id==='C01'){reset();reset=null;}
   let site;
   try{
    site=['C01','G01'].includes(id)?await createExtensionSite(id):lib.instantiate(id);
    rows.push({id,...inspectFaces(site.group)});
   }finally{site?.dispose();if(!reset)reset=installCanvasDouble();}
  }
 }finally{lib.dispose();reset?.();}
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await inspectSites(),null,2));
