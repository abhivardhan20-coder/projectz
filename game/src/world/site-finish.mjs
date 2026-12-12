// Near-field construction details stay under the existing site's transform
// and lifetime. Fixed trim never moves with a door or covers a usable opening.
import * as T from '../vendor/three.mjs';
import {masonryBatch} from './distant-sites.mjs';
const cream=0xcac5b7,bronze=0x525048,steel=0x687579;
function lettering(text,width,height,bg,fg){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');if(!ctx?.fillText)return;
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
 ctx.fillStyle=fg;ctx.font='bold 72px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(text,256,65,471);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const g=new T.PlaneGeometry(width,height),m=new T.MeshStandardMaterial({map:tex,roughness:.67});
 const plane=new T.Mesh(g,m);plane.rotation.y=Math.PI;plane.receiveShadow=true;return plane;
}
export function siteFinish(site){
 const root=site.group,b=masonryBatch(),{block}=b,extra=[];
 const sign=(text,x,y,z,w,h,bg='#414843',fg='#eee7d3')=>{
  block(x,y-h/2-.025,z,w+.06,h+.05,.052,bronze);
  const mesh=lettering(text,w,h,bg,fg);
  if(mesh){mesh.position.set(x,y,z-.029);mesh.name=text;root.add(mesh);extra.push(mesh);}
 };
 // Thin finishes sit on existing supports. Keep all clearances, hinges
 // and navigation surfaces owned by the original buildings.
 const inset=(x,y,z,w,d,outer,inner)=>{
  for(let i=0;i<4;i++){
   const a=w/2-i*.049,b=d/2-i*.049,h=y+i*.0017;
   bFace(i%2?inner:outer,x,h,z,a,b);
  }
 };
 function bFace(color,x,y,z,w,d){
  b.face(color,[x-w,y,z-d],[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d]);
 }
 const house=root.userData.houseModel;
 if(house){
  const c=house.config;
  for(const a of root.userData.anchors){
   if(!house.interactions.get(a.id)?.type.startsWith('W')||Math.abs(a.direction[2])<.99)continue;
   const [x,y,z]=a.position,side=a.direction[2];
   block(x,y-.072,z+.147*side,a.width+.23,.069,.183,cream);
   block(x,y+a.height+.045,z+.142*side,a.width+.18,.056,.153,bronze);
  }
  const front=-c.depth/2;
  sign(site.id==='G01-HOUSE'?'G01':site.id,-.87,1.71,front-.038,.32,.137);
  // Half-round eaves with a dark inner lip, outside the door sweep.
  const w=c.width,d=c.depth,h=(c.floors??1)*2.8+.30;
  if(Number.isFinite(w+h))for(const side of [-1,1]){
   const z=side*(d/2+.56);
   block(0,h-.129,z,w+1.1,.083,.115,0x534d43);
   block(0,h-.067,z+side*.059,w+1.104,.039,.025,0x9b9485);
   const x=side*(w/2-.18);
   block(x,.083,side*(d/2+.079),.075,h-.17,.083,steel);
   block(x,h-.148,side*(d/2+.318),.081,.089,.507,steel);
   for(let y=.26;y<h-.3;y+=1.25)block(x,y,side*(d/2+.083),.099,.048,.11,bronze);
  }
  if(site.id==='A01'){
   // A low pile runner, woven field rug and border under the original
   // seating. No changes to floor height or searchable furniture IDs.
   inset(-5.45,.308,-2.44,3.64,2.15,0x47372b,0x895345);
   inset(.02,.308,-2.09,1.09,3.37,0x493b32,0x806343);
   for(let i=-8;i<=8;i++){
    const x=-5.45+i*.19,z=-2.44;
    for(const side of [-1,1]){
     const v=z+side*.8;
     b.face(0xb89b68,[x-.06,.316,v],[x,.316,v+.043],[x+.06,.316,v],[x,.316,v-.043]);
    }
   }
   // Wall-mounted key backplate and hooks beside the inside of the entrance.
   block(.83,1.71,-4.86,.44,.135,.04,0x6c4a30);
   for(let i=0;i<4;i++)block(.68+i*.095,1.715,-4.826,.014,.062,.048,0xb59858);
  }
  // Ribbed coir mat and metal threshold at the porch, clear of the leaf.
  block(0,.301,front-.48,.84,.012,.45,0x786047);
  for(let i=0;i<14;i++)block(0,.313,front-.68+i*.031,.80,.003,.009,0x483a2f);
  // A door-side doorbell plate and button.
  block(.67,1.44,front-.017,.06,.119,.031,steel);
  block(.67,1.49,front-.038,.034,.03,.012,cream);
 }else if(site.id==='C01'){
  // Return the projecting clinic fascia to the existing canopy.
  block(0,3.02,-5.52,4,.075,.14,bronze);
  block(-1.64,3.179,-5.595,.124,.38,.04,0x9b3027);
  block(-1.64,3.304,-5.598,.38,.125,.04,0x9b3027);
  block(0,3.06,-5.54,4,.608,.064,cream);
  for(let i=-5;i<=5;i++)block(i*.36,2.566,-5.46,.038,.032,1.17,steel);
  for(const side of [-1,1]){
   block(1.03*side,.15,-4.934,.071,2.395,.056,bronze);
   block(8.868*side,.82,-2.28,.038,.14,4.46,0x668179);
  }
  // Scuff protection stops at every internal doorway.
  for(const [a,c] of [[-8.89,-7.39],[-6.11,-5.25],[-4.2,-2.89],[-1.61,1.61],[2.89,6.11],[7.39,8.89]]){
   block((a+c)/2,.84,.049,c-a,.144,.038,0x6b8981);
   block((a+c)/2,.218,.049,c-a,.112,.039,bronze);
  }
  sign('HILLVIEW  MEDICAL',.257,3.36,-5.552,3.35,.56,'#e0ddd1','#384d49');
  block(0,2.696,-5.49,4,.36,.13,cream);
  for(const [x,w] of [[-6.4,2.15],[5.9,2.25]]){
   for(const u of [-w/2,0,w/2])block(x+u,1.02,-4.8,.041,1.3,.109,steel);
   block(x,2.29,-4.8,w,.052,.12,steel);
   block(x,.94,-4.93,w+.19,.07,.22,cream);
   block(x,2.335,-4.64,w+.12,.09,.092,cream);
   for(let i=0;i<6;i++)block(x,2.28-i*.061,-4.65,w,.021,.071,0xc6cbbf);
  }
  // Public notice board on the blank end wall opposite reception.
  block(-8.884,1.06,-2.03,.061,1.02,1.72,0x76573c);
  for(let i=0;i<5;i++){
   const z=-2.67+i*.31,y=1.25+(i%3)*.13;
   block(-8.85,y,z,.008,.335,.235,[0xd6d1b9,0x8daaa2,0xe3e1d6][i%3]);
   for(let k=0;k<5;k++)block(-8.845,y+.23-k*.034,z,.002,.008,k===4?.09:.165,0x706e65);
  }
  for(const x of [-8.59,8.59]){
   block(x,.04,-4.952,.096,3.13,.106,steel);
   for(const y of [.45,1.8,2.94])block(x,y,-4.93,.133,.038,.138,bronze);
  }
 }else if(site.id==='E01'){
  for(const [x,label] of [[8.4,'SERVICE   01'],[2.35,'SERVICE   02']]){
   for(let j=0;j<12;j++)block(x-2.1+j*.38,3.01,-11.522,.027,.33,.049,steel);
   sign(label,x,3.31,-11.54,1.95,.31,'#30434b');
   for(const s of [-1,1]){
    block(x+s*2.22,.18,-11.55,.14,1.03,.086,0xb38a3d);
    for(let i=0;i<3;i++)block(x+s*2.22,.32+i*.3,-11.595,.14,.09,.012,bronze);
   }
  }
 }else if(site.id==='F01'){
  for(const x of [-8,-6,6,8]){
   block(x,.31,-13.052,.038,1.64,.038,steel);
   for(const y of [.36,1.21,1.86])block(x,y,-13.08,.115,.038,.038,bronze);
  }
  sign('HILLVIEW  UTILITIES',4,1.36,-13.081,1.96,.45);
  sign('AUTHORIZED STAFF',-3.8,1.3,-13.081,1.39,.34,'#883926');
 }else if(site.id==='D01'){
  // Brushed metal surrounds outside the sliding leaf travel.
  for(const side of [-1,1]){
   block(-13+side*1.85,.158,-12.047,.069,3.22,.12,steel);
   block(-13+side*1.86,.158,-12.09,.117,.25,.115,bronze);
  }
  block(-13,3.388,-12.115,3.81,.105,.249,bronze);
  // Glazed sliding entry in the east bay of the south facade.
  sign('STORE  HOURS',-10.93,1.61,-12.04,.63,.19,'#813f34');
  block(-10.93,.84,-12.037,.61,.66,.031,cream);
  for(let i=0;i<6;i++)block(-10.93,.98+i*.075,-12.055,.47,.022,.009,bronze);
 }else if(root.floorStats){
  for(let i=0;i<root.model.cfg.floors;i++){
   const h=.3+3*i;
   for(const x of [-1.88,1.88])block(x,h+.04,-7.934,.16,2.89,.156,0x806450);
   block(0,h+2.874,-7.987,3.95,.108,.245,cream);
   if(i>0)block(0,h+.8,-7.987,2.93,.059,.173,steel);
  }
  sign(site.id,-1.66,1.83,-7.94,.66,.34);
  for(let i=0;i<root.model.cfg.floors;i++){
   for(let j=0;j<4;j++){
    const x=2.23+j*.269,y=1.22+i*.203;
    block(x,y,-7.952,.257,.194,.157,steel);
    block(x,y+.134,-8.033,.186,.021,.011,bronze);
    block(x,y+.051,-8.034,.091,.033,.012,cream);
   }
  }
 }else if(site.id==='G01'){
  // Timber edging follows the existing cultivated rows.
  for(const m of root.children)if(m.name==='garden bed'){
   const {width,depth}=m.geometry.parameters;
   for(const sign of [-1,1]){
    block(m.position.x+sign*(width/2-.025),.07,m.position.z,.05,.08,depth,0x735138);
    block(m.position.x,.07,m.position.z+sign*(depth/2-.025),width-.10,.08,.05,0x8b6946);
   }
  }
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
 const mesh=b.mesh('Parcel trim '+site.id,mat);mesh.castShadow=true;root.add(mesh);
 return ()=>{mesh.removeFromParent();mesh.geometry.dispose();mat.dispose();
  for(const m of extra){m.removeFromParent();m.material.map.dispose();m.material.dispose();m.geometry.dispose();}
 };
}
