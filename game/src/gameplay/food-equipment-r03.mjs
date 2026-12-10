/* Pack 15 visual ownership. No source definition silently creates an item.
 * Stock counts and item effects remain in survival-state. All sizes are metres. */
export const FOOD_VISUALS=Object.freeze({
 beans:'PRES_CannedBeans',soup:'PRES_CannedSoup',tomatoes:'PRES_CannedTomatoes',vegetables:'PRES_CannedVegetables',
 fruit:'PRES_CannedFruit',tuna:'PRES_TunaCan',meat:'PRES_CannedMeat',jam:'PRES_JamJar',pickles:'PRES_PickleJar'
});
export const FOOD_ITEMS=Object.freeze(Object.fromEntries(Object.entries(FOOD_VISUALS).map(([item,id])=>[id,item])));
export const EQUIPMENT_VISUALS=Object.freeze({battery:'SURV_Battery_AA',rope:'SURV_RopeCoil',duct_tape:'SURV_DuctTape'});
export const FOOD_EQUIPMENT_ALIASES=Object.freeze({'PZ-FOOD-004':'beans','PZ-ELEC-001':'battery','PZ-MAT-005':'duct_tape',...FOOD_ITEMS,...Object.fromEntries(Object.entries(EQUIPMENT_VISUALS).map(([item,id])=>[id,item]))});
export const EQUIPMENT_OWNERS=Object.freeze({battery:'existing AA inventory / lighting; R03 visual only on unrepresented AA stock',rope:'resource pack owns world rope; R03 alternate catalog visual',duct_tape:'workshop/resource pack owns placed tape; R03 alternate catalog visual'});
export const PANTRY_EXTRAS=Object.freeze({
 A01:{tomatoes:1,tuna:1},A02:{vegetables:1,jam:1},A03:{fruit:1,meat:1},A04:{tomatoes:1,pickles:1},A05:{soup:1,tuna:1},A06:{meat:1,vegetables:1},'G01-HOUSE':{fruit:1,jam:1,pickles:1}
});
// Existing saved ledgers remain unchanged: registerContainer seeds missing
// IDs only. No automatic refresh/migration of depleted food.
export function initialHomeStock(siteId,name,loot){
 if(name==='pantry')return {...loot,...PANTRY_EXTRAS[siteId]};
 if(name==='fridge'){const {beans,...chilled}=loot;return chilled;}
 return loot;
}
export function initialApartmentStock(f,loot){
 if(f.kind==='fridge'){const {beans,...chilled}=loot;return chilled;}
 if(f.kind==='sink')return f.condition==='looted'?{}:{beans:1};
 if(f.kind==='counter')return {...loot,...(f.condition==='looted'?{}:{[(['soup','tomatoes','vegetables','jam','pickles','tuna','meat','fruit'])[f.floor%8]]:1})};
 return loot;
}
export function definitionOwnership(definitions){
 return definitions.map(d=>({id:d.id,family:d.family,dimensions:d.dimensions,kind:d.sub?'component':d.partType?'replaceable-part':d.id.startsWith('PRES_')?'food':'equipment',
  item:FOOD_EQUIPMENT_ALIASES[d.id]??null,ownership:FOOD_ITEMS[d.id]?'host-food':Object.hasOwn(FOOD_EQUIPMENT_ALIASES,d.id)?'existing-equipment-alias':d.sub||d.partType?'component-only':'cosmetic-or-catalog-only'}));
}
