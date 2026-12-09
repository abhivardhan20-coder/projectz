// Original procedural assets, metres, Y-up, furniture front +Z.
const rows = [
 ['single-bed','Single bed',[1,0.9,2],['standard oak','pine frame','painted panel','steel frame','storage bed','rustic panel']],
 ['double-bed','Double bed',[1.6,0.9,2],['traditional oak','platform','paneled walnut','upholstered','steel frame','storage bed']],
 ['mattress','Mattress',[1,.2,2],['quilted single','quilted double','thin foam','spring mattress','pillow top','folding foam']],
 ['pillow','Pillow',[.7,.15,.5],['standard','large','square','thin','overfilled','compressed']],
 ['blanket','Blanket',[1.5,.12,2],['woven','duvet','knit','folded','draped','rumpled']],
 ['nightstand','Bedside table',[.5,.55,.4],['one drawer','two drawers','three drawers','open shelf','hinged cabinet','metal frame']],
 ['wardrobe','Wardrobe',[1.2,2,.6],['single door','double door','three doors','lower drawers','sliding doors','open hanging']],
 ['dresser','Dresser',[1.2,.9,.45],['three drawers','four drawers','six drawers','tall chest','mixed drawers','low dresser']],
 ['mirror','Mirror',[.6,1.2,.05],['wood frame','full length','leaning stand','round','metal frame','vanity']],
 ['lamp','Lamp',[.3,.55,.3],['classic fabric','cylindrical','adjustable desk','ceramic base','metal reading','floor lamp']],
 ['desk','Desk',[1.2,.75,.6],['writing desk','minimal','central drawer','side drawers','metal frame','corner desk']],
 ['chair','Chair',[.45,.9,.5],['slat back','upholstered','dining','metal frame','office padded','stool']]
];
export const catalog=Object.freeze(rows.flatMap(([family,label,size,variants],i)=>variants.map((variant,index)=>Object.freeze({id:`BR-${String(i+1).padStart(2,'0')}-${String(index+1).padStart(2,'0')}`,family,label,variant,index,size:Object.freeze(size.slice())}))));
export const findAsset=id=>{const a=catalog.find(x=>x.id===id);if(!a)throw Error(`Unknown bedroom asset ${id}`);return a;};
export const conditions=Object.freeze({neat:{dust:0.04,wear:.04,rumple:.08},occupied:{dust:.15,wear:.18,rumple:.45},abandoned:{dust:.55,wear:.65,rumple:.85}});
export const materialProfiles=Object.freeze({oak:[0x97663c,.73,0,'wood'],pine:[0xb28b58,.73,0,'wood'],walnut:[0x62442e,.69,0,'wood'],paint:[0xd1c9b6,.68,0,'paint'],teak:[0x8d5834,.62,0,'wood'],laminate:[0xa38a68,.53,0,'wood'],darkwood:[0x48362a,.77,0,'wood'],weathered:[0x77705e,.86,0,'wood'],edge:[0x6e4b32,.77,0,'wood'],steel:[0x393a39,.46,.7,'metal'],brass:[0x9a7645,.42,.78,'metal'],chrome:[0x999da0,.26,.9,'metal'],linen:[0xc7c1b3,.96,0,'fabric'],mattress:[0xd6d0c0,.91,0,'quilt'],piping:[0xa7a397,.93,0,'fabric'],blanket:[0x8b8273,.94,0,'fabric'],knit:[0x6d6558,.98,0,'knit'],cotton:[0xd8d3c7,.95,0,'fabric'],shade:[0xe1cda3,.9,0,'fabric'],ceramic:[0x9f8b75,.35,0,'paint'],glass:[0xa5b0b3,.1,.85,'mirror'],rubber:[0x292824,.94,0,'paint'],bulb:[0xffe2ad,.4,0,'bulb']});
export const woodFor=(i)=>['oak','pine','paint','walnut','steel','teak'][i];
export function random(seed=1){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
