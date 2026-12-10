import {initialApartmentStock} from '../gameplay/food-equipment-r03.mjs';
/* Stable searchable containers derived from the original apartment fixture metadata. */
const supplies={fridge:{water:1,beans:1},sink:{beans:1},counter:{beans:1},wardrobe:{cloth:2},dresser:{cloth:1},nightstand:{bandage:1},vanity:{bandage:1},compactVanity:{bandage:1},shoe:{cloth:1},desk:{battery:1},storage:{scrap:1},washer:{cloth:1}};
export function apartmentLoot(site){
 const m=site.group.model;if(!m?.furnitureItems)return [];
 const rooms=new Map(m.rooms.map(r=>[r.id,r])),result=[];
 for(const f of m.furnitureItems){const loot=supplies[f.kind],r=rooms.get(f.room);if(!loot||!r)continue;
  const y=r.walkPoint?.[1]??m.nodes.find(n=>n.id===r.id)?.y;if(!Number.isFinite(y))continue;
  const id=site.id+':'+f.id;if(id.length>100)throw Error('Apartment loot ID too long');
  const contents=f.condition==='looted'&&f.kind==='sink'?{}:f.condition==='looted'?Object.fromEntries(Object.entries(loot).slice(0,1).map(([k,n])=>[k,Math.min(1,n)])):initialApartmentStock(f,loot);
  result.push({id,legacyPrefix:site.id+':'+r.id+'_'+f.kind.toUpperCase()+'_',asset:'apartment:'+f.kind,room:r.id,localPosition:[f.x,y,f.z],loot:contents});
 }
 return result;
}
