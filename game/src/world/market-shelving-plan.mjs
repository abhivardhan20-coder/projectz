/* Dedicated retail shelving: metric bay layout derived from the frozen D01 sockets. */
export const SHELF_IDS=Object.freeze(Array.from({length:20},(_,i)=>'SH'+String(i+1).padStart(2,'0')));
export const SHELF_SOURCE='retail_shelving_system_aaa.html';
export function shelfSpec(f){
 const {id,x,z,zone}=f,P=Math.PI;
 if(id.startsWith('AISLE_')){
  const row=Number(id.slice(6,8))-1,front=id.endsWith('01')||id.endsWith('FRONT'),cat=['mixed','mixed','snacks','beverages','canned-food','household','canned-food'][row];
  if(id.includes('ENDCAP'))return {id:row===2&&front?'SH14':'SH03',x,z:z+(front?.05:-.05),yaw:front?0:P,opts:{width:1,depth:.5,height:1.6,shelfLevels:4,stockingPreset:row%3===0?'sparse':'partial',stockingLevel:row%3===0?.13:.38,merchandiseCategory:cat,deterioration:.4,headerSign:row===2&&front}};
  const variant=row===1&&front?'SH09':row===4&&!front?'SH12':row===6&&front?'SH10':row===0?'SH07':'SH11';
  const stockingLevel=variant==='SH09'?0:variant==='SH10'?.85:row===3?.48:row===5?.26:row===4?.31:.42;
  return {id:variant,x,z:z+(front?.05:-.05),yaw:P/2,opts:{totalWidth:4.3,depth:1,height:1.95,shelfLevels:5,rearLevels:5,stockingLevel,stockingPreset:variant==='SH09'?'empty':variant==='SH10'?'full':row===4?'ransacked':row===0||row===3?'partial':'looted',merchandiseCategory:cat,deterioration:variant==='SH12'?.8:.4,endcapLeft:false,endcapRight:false}};
 }
 if(id==='STORAGE_01')return {id:'SH19',x,z,yaw:0,opts:{width:3,depth:.85,height:2.45,shelfLevels:3,stockingLevel:.42,deterioration:.4}};
 if(id==='STORAGE_02')return {id:'SH16',x:12.02,z,yaw:-P/2,opts:{totalWidth:2.1,depth:.55,height:2.1,shelfLevels:4,merchandiseCategory:'household',stockingLevel:.38,deterioration:.4}};
 return null;
}
