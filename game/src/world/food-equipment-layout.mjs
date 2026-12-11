/* Pack 15 socket planner: all coordinates are metric, site-local or
 * derived from existing authored furniture. No new walls, racks or colliders. */
import * as T from '../vendor/three.mjs';
import {FOOD_VISUALS} from '../gameplay/food-equipment-r03.mjs';
import {flatSupport} from './medical-world.mjs';
const Y=new T.Vector3(0,1,0);
const stock=(f)=>Object.entries(f.loot??{}).flatMap(([item,n])=>FOOD_VISUALS[item]?Array.from({length:Math.min(n,8)},(_,ordinal)=>({asset:FOOD_VISUALS[item],item,ordinal,container:f})):[]);
const decor=(asset,extra={})=>({asset,...extra});
const rect=(a,b)=>a.min.x<b.max.x-.002&&a.max.x>b.min.x+.002&&a.min.z<b.max.z-.002&&a.max.z>b.min.z+.002&&a.min.y<b.max.y-.002&&a.max.y>b.min.y+.002;
const transform=(site,root,p)=>site.worldToLocal(root.localToWorld(new T.Vector3(...p)).toArray());
const pose=(site,root,p,yaw)=>({position:transform(site,root,p),yaw});
function grid(w,d,xs,zs){return zs.flatMap(z=>xs.map(x=>[w*x,d*z]));}
export function houseFoodSupports(site){
 const rows=[],index=Number(site.id.slice(1))||7;
 for(const f of site.furnishings??[]){
  const root=site.group.getObjectByName(f.id);if(!root||!f.collider)continue;
  if(f.id.endsWith(':pantry')){
   const supply=stock(f),w=f.oak ? .9 : .95,d=f.oak ? .62 : .64,top=f.oak ? .9 : .9175;
   if(site.id==='A01')supply.push(decor('PRES_SauceBottle'));
   if(site.id==='G01-HOUSE')supply.push(decor('PRES_PreserveContainer'));
   rows.push({id:f.id,room:f.room,root,parent:site.group,floor:f.localPosition[1],top,
    points:grid(w,d,[-.38,-.22,-.06,.10,.26,.38],[.34,-.30,.15]).map(([x,z])=>pose(site,root,[x+(f.oak?w/2:0),top,z+(f.oak?d/2:0)],root.rotation.y)),supply});
  }
  if(f.id.endsWith(':dining-table')&&(site.id==='G01-HOUSE'||site.id==='A03'||site.id==='A05')){
   const items=site.id==='G01-HOUSE'?[decor('SURV_CampingCup'),decor('SURV_CampingPot')]:site.id==='A03'?[decor('PRES_SardinesTin',{empty:true})]:[decor('SURV_Matchbox')];
   rows.push({id:f.id,room:f.room,root,parent:site.group,floor:f.localPosition[1],top:.78,points:[[-.40,.20],[.38,.20],[0,.22]].map(([x,z])=>pose(site,root,[x,.78,z],root.rotation.y)),supply:items});
  }
  if(site.id==='A01'&&f.id.endsWith(':coffee-table')&&f.loot.battery){
   rows.push({id:f.id,room:f.room,root,parent:site.group,floor:f.localPosition[1],top:f.collider.size[1],
    points:[[-.33,.15],[-.32,-.14],[-.12,-.14]].map(([x,z])=>pose(site,root,[x,f.collider.size[1],z],root.rotation.y)),supply:[{asset:'SURV_Battery_AA',item:'battery',ordinal:0,container:f}]});
  }
 }
 return rows;
}
export function apartmentFoodSupports(site,floor,parent){
 const rows=[],byId=new Map((site.furnishings??[]).map(f=>[f.id,f]));
 for(const f of site.group.model.furnitureItems??[]){
  if(f.floor!==floor||!['sink','counter'].includes(f.kind))continue;
  const ledger=byId.get(site.id+':'+f.id)??(site.furnishings??[]).find(r=>r.room===f.room&&r.asset==='apartment:'+f.kind&&r.localPosition[0]===f.x&&r.localPosition[2]===f.z);
  const supply=ledger?stock(ledger):[];if(!supply.length)continue;
  const xs=f.kind==='sink'?[-.40,.40,-.34,.34]:[-.37,.37,-.16,.16,0];
  const points=grid(f.w,f.d,xs,[.32,-.28,.12]).map(([x,z])=>({position:new T.Vector3(x,.9175,z).applyAxisAngle(Y,f.ry).add(new T.Vector3(f.x,f.baseY,f.z)).toArray(),yaw:f.ry}));
  rows.push({id:site.id+':'+f.id,room:f.room,root:parent,parent,floor:f.baseY,top:.9175,points,supply});
 }
 return rows;
}
export function serviceFoodSupports(site){
 const rows=[],g=site.group;
 if(site.id==='E01'){
  const root=g.getObjectByName('E01:office-desk');if(root){
   const b=new T.Box3().setFromObject(root,true),c=b.getCenter(new T.Vector3());c.y=b.max.y;
   const p=site.worldToLocal(c.toArray()),floor=.15,top=p[1]-floor;
   rows.push({id:'E01:office-desk',room:'office',root,parent:g,floor,top,points:[[.47,-.23],[.43,.27],[.05,.27]].map(([x,z])=>({position:[p[0]+x,p[1],p[2]+z],yaw:Math.PI})),supply:[decor('SURV_PortableRadio'),decor('SURV_Multitool')]});
  }
 }
 if(site.id==='E01'){
  const c=site.collision().find(c=>c.id==='shell:shelf_48');
  if(c){const [x,cy,z]=c.center,h=c.size[1],top=cy-h/2+.1425+2*(h-.22)/3;
   // Gap between the two existing resource-pack reserve envelopes.
   rows.push({id:c.id,room:'workshop-storage',root:g,parent:g,floor:top,top:0,points:[{position:[x,top,z],yaw:Math.PI}],supply:[decor('SURV_WorkGloves')]});
  }
 }
 if(site.id==='C01'){
  const cart=g.medical?.records.find(r=>r.spec.id==='C01:sealed-stock-cart');
  if(cart){const socket=Object.values(cart.handle.sockets).find(o=>o.userData.id==='lower_shelf');
   if(socket){const p=site.worldToLocal(socket.getWorldPosition(new T.Vector3()).toArray());
    rows.push({id:cart.spec.id+':lower_shelf',room:'storage',root:cart.root,parent:g,floor:p[1],top:0,points:[{position:p,yaw:Math.PI}],supply:[decor('SURV_EmergencyBlanket')]});
   }
  }
 }
 if(site.id==='G01'){
  const c=site.collision().find(c=>/shed:shelf_/.test(c.id));
  if(c){const [x,cy,z]=c.center,[w,h,d]=c.size,base=cy-h/2,top=base+.1425+(h-.22)/3;
   // Resource/workshop rows occupy the lower shelf; the clinic case uses
   // the upper right. Reserve one middle-level field item only.
   rows.push({id:c.id,room:'shed',root:g,parent:g,floor:top,top:0,
    points:[{position:[x-.02,top,z-.02],yaw:0}],supply:[decor('SURV_Compass')]});
   const upper=top+(h-.22)/3;
   rows.push({id:c.id+':upper',room:'shed',root:g,parent:g,floor:upper,top:0,points:[{position:[x-.43,upper,z-.02],yaw:0},{position:[x-.15,upper,z-.02],yaw:0},{position:[x+.08,upper,z-.02],yaw:0}],supply:[decor('SURV_Binoculars_8x42'),decor('SURV_WaterCanteen'),decor('SURV_FoldingShovel')]});
  }
 }
 return rows;
}
export function chooseFoodSupport(site,support,handle,reserved=[]){
 const root=handle.root;root.updateMatrixWorld(true);const source=new T.Box3().setFromObject(root,true),extent=source.getSize(new T.Vector3());
 if(![extent.x,extent.y,extent.z].every(v=>Number.isFinite(v)&&v>0))return null;
 for(const point of support.points){
  root.rotation.set(0,point.yaw,0);root.position.set(0,0,0);root.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(root,true),sz=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),y=point.position[1],p=point.position;
  // Probe the actual native horizontal face; if a bowl/other component
  // occupies it, the higher contact or inconsistent corner heights reject it.
  const top=flatSupport(site,support.root,p,[Math.max(.008,sz.x*.98),Math.max(.008,sz.z*.98)],[y-.018,y+Math.min(.30,sz.y+.03)]);
  if(top===null||Math.abs(top-y)>.016)continue;
  const pos=new T.Vector3(p[0]-center.x,top-b.min.y,p[2]-center.z),bounds=b.clone().translate(pos);
  if(reserved.some(v=>rect(v,bounds)))continue;
  // Small furnishings stay entirely within the locked support envelope.
  return {position:pos.toArray(),yaw:point.yaw,bounds,support:support.id};
 }
 return null;
}
