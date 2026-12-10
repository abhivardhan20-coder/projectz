/* Hillview material registry bridge. Donor references are not inventory IDs.
 * The original host remains authoritative for piece counts, capacity and recipes. */
export const RESOURCE_REVISION=1;
export const materialItems=Object.freeze({
 stone:{name:'Stone',weight:1.2,unit:'piece'},wire:{name:'Wire coil',weight:.45,unit:'piece'},
 nail:{name:'Steel nail',weight:.004,unit:'piece'},screw:{name:'Screw',weight:.005,unit:'piece'},
 leather:{name:'Leather offcut',weight:.12,unit:'piece'},plastic:{name:'Plastic fragment',weight:.08,unit:'piece'},
 glass:{name:'Glass fragment',weight:.025,unit:'piece'},cardboard:{name:'Cardboard sheet',weight:.14,unit:'piece'},
 rubber:{name:'Rubber offcut',weight:.07,unit:'piece'},charcoal:{name:'Charcoal chunk',weight:.06,unit:'piece'},
 rope:{name:'Binding rope or twine',weight:.25,unit:'piece'},duct_tape:{name:'Duct tape roll',weight:.18,unit:'piece'}
});
export const MATERIAL_ALIASES=Object.freeze({
 'PZ-MAT-001':'wood','PZ-MAT-002':'scrap','PZ-MAT-003':'cloth','PZ-MAT-005':'duct_tape',
 'SURV_DuctTape':'duct_tape','SURV_RopeCoil':'rope','TOOL_Nail':'nail','TOOL_Screw':'screw','TOOL_RepairTapeRoll':'duct_tape','veg-log (visual alias)':'wood','veg-branch (visual alias)':'wood',
 'CLUTTER_ScrapWood':'wood','CLUTTER_FallenBranch':'wood','CLUTTER_AbandonedClothing':'cloth','CLUTTER_BrokenGlass':'glass',
 'CLUTTER_EmptyBottle':'plastic','CLUTTER_BrokenCardboardBox':'cardboard'
});
const roots={TimberPlank:'wood',Log:'wood',Branch:'wood',Stone:'stone',ScrapMetal:'scrap',SheetMetal:'scrap',WireCoil:'wire',Nail:'nail',Screw:'screw',ClothScrap:'cloth',LeatherPiece:'leather',PlasticFragment:'plastic',GlassShard:'glass',CardboardSheet:'cardboard',RubberPiece:'rubber',CharcoalChunk:'charcoal',FirewoodBundle:'wood',BindingRope:'rope',BindingTwine:'rope'};
export function materialFor(def,variant=def?.variants?.[0]){
 if(!def)return null;
 if(def.id==='RES_FastenerBox')return variant==='nails'?'nail':variant==='screws'?'screw':null;
 return roots[def.parent??def.id.replace(/^RES_/,'')]??null;
}
// Native rack boards: floor 0.15, board centre 0.12 + tier*(h-.22)/3,
// board thickness .045. Coordinates are in the original shell's local frame.
const shelf=(n,x,h=2,z=10.62)=>({n,x,h,z});
const racks=[shelf(1,5.8),shelf(2,1.9),shelf(3,-2.1),shelf(4,-6),shelf(5,-10.8,2.2,10.60)];
const row=(s,key,asset,item,quantity,tier,dx,width,depth,options={})=>{
 const r=racks[s-1];return {key,asset,item,quantity,cid:'E01:SHELF_'+s,socket:{localPosition:[r.x+dx,.15+.1425+tier*(r.h-.22)/3,r.z],width,depth,height:(r.h-.22)/3-.045},options};
};
const base=racks.slice(0,4).flatMap(r=>[
 row(r.n,'rack-'+r.n+'-planks','RES_TimberPlank','wood',3,0,-.43,1.12,.49,{arrangement:'stack'}),
 row(r.n,'rack-'+r.n+'-cloth','RES_ClothScrap','cloth',2,0,.58,.75,.49,{arrangement:'stack',variantId:'folded'})
]);
export const WORKSHOP_RESOURCE_ROWS=Object.freeze([...base,
 row(1,'wire-stock','RES_WireCoil','wire',2,1,-.56,.65,.50,{arrangement:'stack'}),
 row(1,'nail-organizer','RES_FastenerBox','nail',12,1,.04,.35,.50,{arrangement:'container',variantId:'nails'}),
 row(1,'screw-stock','RES_Screw','screw',10,1,.64,.45,.50,{arrangement:'pile'}),
 row(2,'metal-offcuts','RES_ScrapMetal','scrap',2,1,-.52,.85,.50,{arrangement:'stack',variantId:'bent panel'}),
 row(2,'glass-stock','RES_GlassShard','glass',4,1,.49,.75,.50,{arrangement:'pile'}),
 row(2,'leather-stock','RES_LeatherPiece','leather',2,2,-.48,.80,.50,{arrangement:'stack'}),
 row(2,'plastic-stock','RES_PlasticFragment','plastic',3,2,.52,.75,.50,{arrangement:'stack'}),
 row(3,'rubber-stock','RES_RubberPiece','rubber',3,1,-.48,.75,.50,{arrangement:'stack'}),
 row(3,'charcoal-stock','RES_CharcoalChunk','charcoal',4,1,.45,.80,.50,{arrangement:'pile'}),
 row(3,'binding-stock','RES_BindingRope','rope',1,2,-.40,.65,.50,{arrangement:'single'}),
 row(4,'cardboard-stock','RES_FoldedCardboard','cardboard',3,1,-.48,.80,.50,{arrangement:'stack'}),
 row(4,'twine-stock','RES_BindingTwine','rope',1,1,.50,.55,.50,{arrangement:'single'}),
 row(4,'fastener-stock','RES_Nail','nail',8,2,-.52,.65,.50,{arrangement:'pile'}),
 row(4,'screw-organizer','RES_FastenerBox','screw',12,2,.52,.65,.50,{arrangement:'container',variantId:'screws'}),
 row(5,'material-cloth','RES_ClothScrap','cloth',1,1,-.55,.80,.54,{arrangement:'single',variantId:'folded'})
]);
export const WORKSHOP_CAPS=Object.freeze(Object.fromEntries(racks.map(({n})=>{
 const id='E01:SHELF_'+n;return [id,Object.freeze({...Object.fromEntries(WORKSHOP_RESOURCE_ROWS.filter(r=>r.cid===id).map(r=>[r.item,r.quantity])),...(n===5?{wood:3,scrap:2}:{})})];
})));
export const RESOURCE_CAPS=Object.freeze({...WORKSHOP_CAPS,'G01:wood-pile':{wood:4},'G01:coop':{wood:2,rope:1},'C01:medicine-storage':{cloth:2,plastic:2}});
export function workshopStock(id,initial){return {...initial,...(WORKSHOP_CAPS[id]??{})};}
// Migration is per existing ledger. New material types are seeded exactly
// once on a pre-R01 save. Existing wood/cloth/scrap and depleted counts stay.
export function seedWorkshopStock(state,id,initial){
 const caps=RESOURCE_CAPS[id];if(!caps)return;
 const w=state.world;w.resourceStockRevision??={};
 if(w.resourceStockRevision[id]===RESOURCE_REVISION)return;
 const inv=w.containers[id];if(!inv)return;
 const old=id==='C01:medicine-storage'?['bandage','cloth']:id==='G01:coop'?['egg','wood']:id==='G01:wood-pile'?['wood']:id==='E01:SHELF_5'?['wood','scrap','cloth']:['wood','cloth','battery'];
 for(const [k,n] of Object.entries(caps))if(!old.includes(k)&&Object.hasOwn(initial,k)&&!Object.hasOwn(inv,k))inv[k]=n;
 w.resourceStockRevision[id]=RESOURCE_REVISION;
}
