/* Read-only indoor evidence for approved residential metadata. No ownership,
 * weather effects, fortification, or renderer visibility are inferred here. */
function insideXZ(x,z,points){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [xi,zi]=points[i],[xj,zj]=points[j];
  if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside;
 }
 return inside;
}
export function authoredHouseShelterAt(site,position){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return null;
 const model=site?.group?.userData?.houseModel;
 if(!model)return null;
 const [x,y,z]=site.worldToLocal(position),{foundationHeight,floorHeight,floors}=model.config;
 const floor=Math.floor((y-foundationHeight+.01)/floorHeight);
 if(floor<0||floor>=floors)return null;
 const room=model.recipe.rooms.find(r=>r.floor===floor&&insideXZ(x,z,r.polygon));
 return room?{siteId:site.id,roomId:room.id,floor}:null;
}
