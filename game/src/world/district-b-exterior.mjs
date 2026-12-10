/* One district-owned courtyard, not duplicated factory demo sites. Coordinates
 * derive from existing B parcel envelopes, pending final raster footprint lock. */
import {sites,scale,roadNodes,roadSection} from './layout.mjs';
const ws=sites.find(s=>s.id==='B01'),es=sites.find(s=>s.id==='B02'),w=ws.bounds.map(v=>v*scale),e=es.bounds.map(v=>v*scale);
const x0=w[2],x1=e[0],z0=Math.max(w[1],e[1])+.6,z1=Math.min(w[3],e[3])-.6,cx=(x0+x1)/2,cz=(z0+z1)/2,r=2.65;
// Main steps terminate at local Z -9.8, facing the common court. Extend the
// shared entry strip to those native steps without covering any apartment footprint.
const entryX0=ws.center[0]*scale+9.82,entryX1=es.center[0]*scale-9.82;
const segments=[[entryX0,cz,entryX1,cz],[x0+.7,z0+.7,cx-r*.707,cz-r*.707],[x1-.7,z0+.7,cx+r*.707,cz-r*.707],[x0+.7,z1-.7,cx-r*.707,cz+r*.707],[x1-.7,z1-.7,cx+r*.707,cz+r*.707],[cx,cz+r,cx,z1+1.6]];
export const B_EXTERIOR=Object.freeze({id:'B:shared-exterior',court:Object.freeze([x0,z0,x1,z1+1.6]),entryPath:Object.freeze([entryX0,cz-1.05,entryX1,cz+1.05]),center:Object.freeze([cx,cz]),parking:Object.freeze([roadNodes.NT[0]*scale+roadSection.total/2,Math.max(w[3],e[3])+1,roadNodes.NE[0]*scale-roadSection.total/2,Math.max(w[3],e[3])+11]),segments:Object.freeze(segments.map(s=>Object.freeze(s))),ringRadius:r});
const rectDist=(x,z,b)=>Math.min(x-b[0],b[2]-x,z-b[1],b[3]-z);
function segmentDist(x,z,[a,b,c,d]){const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-dx*t,z-b-dz*t);}
export function districtBSurfaceAt(x,z){const parking=rectDist(x,z,B_EXTERIOR.parking);if(parking>=0)return {id:'B-parking-shared',type:'parking',variant:'marked',bounds:B_EXTERIOR.parking,distance:parking};if(rectDist(x,z,B_EXTERIOR.entryPath)>=0)return {id:'B-entry-path',type:'sidewalk',variant:'straight',bounds:B_EXTERIOR.entryPath,distance:rectDist(x,z,B_EXTERIOR.entryPath)};if(rectDist(x,z,B_EXTERIOR.court)<0)return null;const distance=1.05-Math.min(Math.abs(Math.hypot(x-cx,z-cz)-r),...segments.map(s=>segmentDist(x,z,s)));return distance>=0?{id:'B-courtyard-path',type:'sidewalk',variant:'straight',bounds:B_EXTERIOR.court,distance}:null;}
export function createBExterior(T,heightAt,walkwayTexture){
 const group=new T.Group();group.name='B: shared courtyard and parking';const p=[],uv=[],idx=[],step=.25;
 // Thin walking finish over the canonical heightfield. Non-overlapping grid
 // cells form the union of diagonal paths, circular walk and entrances.
 for(let z=z0;z<z1+1.6;z+=step)for(let x=entryX0;x<entryX1;x+=step){const X=Math.min(x+step,entryX1),Z=Math.min(z+step,z1+1.6);if(districtBSurfaceAt((x+X)/2,(z+Z)/2)?.type!=='sidewalk')continue;const k=p.length/3;for(const [xx,zz] of [[x,z],[X,z],[x,Z],[X,Z]]){p.push(xx,heightAt(xx,zz)+.018,zz);uv.push(xx/3,zz/3);}idx.push(k,k+2,k+1,k+1,k+2,k+3);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);geometry.computeVertexNormals();const material=new T.MeshStandardMaterial({map:walkwayTexture,color:0xffffff,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1});const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;group.add(mesh);
 const marks=[],mi=[],[a,b,c,d]=B_EXTERIOR.parking;function mark(x,z,w,l){const k=marks.length/3;for(const [xx,zz] of [[x-w/2,z-l/2],[x+w/2,z-l/2],[x-w/2,z+l/2],[x+w/2,z+l/2]])marks.push(xx,heightAt(xx,zz)+.03,zz);mi.push(k,k+2,k+1,k+1,k+2,k+3);}
 let bays=0;for(let x=a+2;x<c-2;x+=2.8){if(Math.abs(x-cx)<2.1)continue;mark(x,b+2.3,.085,4.4);bays++;}
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.Float32BufferAttribute(marks,3));mg.setIndex(mi);mg.computeVertexNormals();const mm=new T.MeshBasicMaterial({color:0xc0bfb0,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});group.add(new T.Mesh(mg,mm));return {group,stats:()=>({owners:1,bays,pathTriangles:idx.length/3}),dispose(){geometry.dispose();material.dispose();mg.dispose();mm.dispose();walkwayTexture.dispose();group.removeFromParent();}};
}
