/* Real utility-kit interaction anchors and native equipment detail.
 * Native collision and door state remain owned by the supplied structure. */
import * as T from '../vendor/three.mjs';
import {workshopStock} from '../gameplay/resource-stock.mjs';
const loot={BENCH_STORAGE:{tool:2,scrap:2,flashlight:1,battery:2},SHELF:{wood:3,cloth:2,battery:1}};
export function utilityLoot(site){
 const a=site.group.userData.utility;if(!a)return [];
 return a.lootContainers.map(f=>({id:site.id+':'+f.id,asset:'utility:'+f.category,localPosition:[...f.interactionPosition],approach:[...f.interactionPosition],anchorPosition:[...f.localPosition],loot:workshopStock(site.id+':'+f.id,(f.id==='SHELF_5'?{wood:3,scrap:2,cloth:1}:loot[f.id]??(f.id.startsWith('waste:')?{scrap:2,cloth:1}:loot.SHELF)))}));
}
// The bench already has a vise and toolbox. Reserve only the open work surface
// between them. Exact visible bounds must fit before a native prop is placed.
export function benchPlan(site){
 const a=site.group.userData.utility,anchor=a?.craftingAnchors?.find(f=>f.id==='REPAIR_BENCH');if(!anchor||site.id!=='E01')return [];
 const [x,y,z]=anchor.localPosition;
 return [
  {key:'tool',id:'TOOL_ClawHammer',position:[x+.02,y-.005,z-.13],width:.34,depth:.22},
  {key:'light',id:'LIGHT_HandheldFlashlight',position:[x+.24,y-.005,z+.1],width:.16,depth:.23},
  {key:'tool',id:'TOOL_MeasuringTape',position:[x-.07,y-.005,z+.13],width:.18,depth:.17}
 ];
}
export function placeOnSurface(root,row){
 root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true),s=b.getSize(new T.Vector3());
 if(![s.x,s.y,s.z].every(v=>v>0&&Number.isFinite(v))||s.y>.45)return null;
 let yaw=0;if(s.x>row.width||s.z>row.depth){if(s.z>row.width||s.x>row.depth)return null;yaw=Math.PI/2;}
 const m=b.getCenter(new T.Vector3());m.y=b.min.y;m.applyAxisAngle(new T.Vector3(0,1,0),yaw);
 root.rotation.y=yaw;root.position.fromArray(row.position).sub(m);root.updateMatrixWorld(true);return root;
}
export async function decorateWorkshop(site){
 const plan=benchPlan(site);if(!plan.length)return {count:0,dispose(){}};
 const {createWorkshopToolKit}=await import('../assets/equipment/workshop.mjs'),{ADAPTER}=await import('../assets/equipment/portable-lighting.mjs');
 const tools=createWorkshopToolKit({THREE:T}),lights=ADAPTER.createPortableLightingKit({THREE:T,mode:'host'}),leases=[];
 const propProvider=({kind,id,assetId,lod})=>{const h=(kind==='tool'?tools:lights).create(assetId,{instanceId:id,lod,condition:'used'});return {object:h.root??h.group,release:()=>{(h.release??h.dispose).call(h);}};};
 let dead=false;
 const dispose=()=>{if(dead)return;dead=true;for(const h of leases.reverse())(h.release??h.dispose).call(h);tools.dispose();lights.dispose();};
 try{
  for(const row of plan){const h=propProvider({kind:row.key,id:site.id+':bench:'+row.id,assetId:row.id,lod:2});const root=h.object;
   if(!placeOnSurface(root,row)){(h.release??h.dispose).call(h);continue;}
   root.name='Workshop detail:'+row.id;site.group.add(root);leases.push(h);
  }
  return {count:leases.length,dispose};
 }catch(e){dispose();throw e;}
}
