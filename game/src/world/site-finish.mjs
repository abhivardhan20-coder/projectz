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
  // Recessed sash returns on the lateral facades facing the street.
  const shutter=['A02','A05','A06','G01-HOUSE'].includes(site.id)?0x465447:0x695644;
  for(const a of root.userData.anchors){
   if(!house.interactions.get(a.id)?.type.startsWith('W')||Math.abs(a.direction[0])<.99)continue;
   const [x,y,z]=a.position,s=a.direction[0];
   block(x+.143*s,y-.067,z,.20,.069,a.width+.21,cream);
   block(x+.13*s,y+a.height+.026,z,.158,.062,a.width+.23,bronze);
   for(const k of [-1,1]){
    const q=z+k*(a.width*.5+.111);
    block(x+.119*s,y,q,.063,a.height,.18,shutter);
    for(const t of [.08,.81])block(x+.153*s,y+t*a.height,q,.026,.067,.186,bronze);
   }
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
   // Open portico with stepped bases, header and narrow fascia outside
   // the entrance arc. Use the existing raised stoop and walk.
   for(const s of [-1,1]){
    const x=1.09*s;
    block(x,.005,-6.09,.255,.57,.255,0x945744);
    block(x,.575,-6.09,.294,.084,.294,cream);
    block(x,.655,-6.09,.156,1.91,.156,cream);
    block(x,2.51,-6.09,.235,.108,.235,cream);
    block(x,2.60,-5.59,.154,.12,1.27,bronze);
   }
   block(0,2.603,-5.728,2.69,.136,1.53,0x514943);
   block(0,2.57,-6.49,2.72,.175,.062,cream);
   block(0,2.737,-5.725,2.76,.053,1.63,0x754938);
   for(let k=0;k<8;k++)block(0,2.784,-6.406+.196*k,2.76,.021,.038,0x9b6a50);
   // Porch ceiling boards and a recessed door surround follow the stoop.
   // No freestanding object in the 1.9 m opening between the columns.
   for(let i=-6;i<=6;i++)block(i*.194,2.594,-5.71,.19,.008,1.414,i%3?0x957452:0xa0825e);
   for(const s of [-1,1]){
    block(s*.601,.305,-5.059,.068,2.101,.074,0x755440);
    block(s*1.09,.084,-6.23,.208,.37,.025,0x86503a);
    for(let y=.15;y<.56;y+=.103)block(s*1.09,y,-6.244,.213,.009,.007,0xb89572);
   }
   block(0,2.408,-5.07,1.296,.071,.105,0x826349);
   // Raised garage trim and matching jambs stop outside the moving panel.
   for(const x of [4.335,7.615])block(x,.078,-5.041,.12,2.38,.112,cream);
   block(5.975,2.46,-5.066,3.42,.135,.154,cream);
   // Curtain tracks above the operable windows. Alternating folds stay
   // in the reveals to leave the middle of each opening unobstructed.
   for(const a of root.userData.anchors.filter(a=>['F0_FRONT_L','F0_FRONT_R','F0_LEFT_FRONT','F0_LEFT_BACK'].includes(a.id))){
    const [x,y,z]=a.position,side=a.direction[0]===-1,w=a.width;
    const drape=(along,h,inset,width,height,deep,tint)=>
     block(x+(side?inset:along),h,z+(side?along:inset),side?deep:width,height,side?width:deep,tint);
    drape(0,2.563,.158,w+.42,.037,.035,bronze);
    // Continuous linen folds replace the slats without covering the
    // central opening or altering window or door motion.
    for(const s of [-1,1]){
     const point=(i,upper)=>{
      const u=i/12,along=s*(w/2+.025+(.27*(u-.5))*(upper?.91:1));
      const inward=.146+.024*Math.cos(u*Math.PI*6+(upper?.14:0));
      const height=upper?2.548:y-.048+.012*Math.cos(u*Math.PI*6);
      return [x+(side?inward:along),height,z+(side?along:inward)];
     };
     for(let i=0;i<12;i++){
      const tint=[0xaaa093,0xb9ad99,0xa19482,0x8d7e6e][i%4];
      const quad=[point(i,false),point(i,true),point(i+1,true),point(i+1,false)];
      b.face(tint,...quad);b.face(tint,...quad.reverse());
     }
    }
   }
   // A01 service spaces. Depths come from the blueprint partitions.
   for(const side of [-1,1])for(const [z,d] of [[-.91,4.72],[3.04,.61]]){
    if(side>0&&z<0)continue;
    block(side*1.075,.305,z,.042,.145,d,0x775942);
    block(side*1.071,2.925,z,.056,.075,d,cream);
   }
   block(-4.52,.31,-4.788,6.53,.15,.056,0x6b4b32);
   block(-7.79,.31,-2.08,.063,.152,5.42,0x6b4b32);
   block(-7.77,2.84,-2.08,.089,.155,5.42,cream);
   // Framed landscape on the solid west return beside the sofa.
   block(-7.782,1.59,-.50,.062,.73,1.24,0x513a29);
   block(-7.748,1.65,-.50,.012,.61,1.116,cream);
   for(let i=0;i<5;i++)block(-7.738,1.704+.095*i,-.50,.012,.095,.99,[0x675d3c,0x776c50,0x575c48,0xb6a17a,0x889a94][i]);
   // Return shelves and stone backsplash, independent of the sink's
   // doors. A small plate rack above the washer uses its measured wall.
   for(const z of [1.894,3.614])block(-7.78,.32,z,.056,.143,.502,0x78553d);
   for(const y of [1.35,1.81,2.27])block(-7.679,y,3.992,.32,.054,.68,0x66432a);
   for(let i=0;i<3;i++){
    block(-7.628,1.404,3.78+.20*i,.128,.204,.146,0xb5aba0);
    block(-7.628,1.608,3.78+.20*i,.135,.027,.149,bronze);
   }
   for(let j=0;j<3;j++)for(let k=0;k<4;k++)block(-6.293+.172*k,1.314+j*.164,.832,.166,.158,.027,(j+k)%4?0xb3b4a4:0x919789);
   block(4.467,1.605,1.685,.81,.054,.304,0x876a46);
   for(let i=0;i<3;i++)block(4.426,1.66+.054*i,1.687,.45,.052,.278,i===1?0x778a87:cream);
   for(let i=0;i<6;i++)block(1.326+.246*i,1.166,4.794,.241,.206,.036,i%2?0x93a6a2:0x9daea8);
   block(3.79,1.362,4.534,.154,.028,.593,steel);
   block(3.711,.89,4.55,.049,.51,.341,0x8d9995);
   inset(2.285,.308,-2.424,.653,1.906,0x55473b,0x74604a);
   inset(1.555,.308,1.777,.49,1.533,0x565548,0x9c886f);
   // The installed sofa faces local +Z. Round the front of each cushion
   // around its existing foam core, within the clearance-tested footprint.
   const installed=key=>site.furnishings?.find(f=>f.asset===key);
   const sofa=installed('FUR19');
   if(sofa){
    const [cx,,cz]=sofa.collider.center;
    for(let j=-1;j<=1;j++){
     const x=cx+j*.493;
     const rows=[[.674,.331],[.726,.367],[.773,.351],[.797,.302],[.804,.12],[.784,-.064],[.827,-.091],[.993,-.113],[1.121,-.158],[1.145,-.211]];
     for(let i=1;i<rows.length;i++)for(const s of [-1,1]){
      const p=(r,k)=>[x+k*.233,rows[r][0]-(k?.011:0),cz+rows[r][1]-(k?.012:0)];
      const quad=[p(i-1,0),p(i-1,s),p(i,s),p(i,0)];
      b.face([0x645f52,0x797866,0x878572,0x95917c,0x888570,0x615f50,0x716d5d,0x797765,0x827e6c,0x898674][i],...(s<0?quad.reverse():quad));
     }
     block(x,.755,cz+.357,.461,.009,.009,0xb0a689);
    }
    // A tasseled wool throw folded over the armrest.
    for(let i=0;i<11;i++){
     const x=cx+.695+i*.021,z=cz+.409+.009*Math.cos(2.5*i),color=i%4?0x824333:0xc7a577;
     block(x,.995,cz+.145,.021,.017,.527,color);
     block(x,.608+.013*Math.sin(i),z,.021,.401,.019,color);
    }
   }
   const table=installed('FUR22');
   if(table){
    const [x,,z]=table.collider.center;
    for(const k of [-1,1]){
     block(x,.624,z+k*.215,.866,.066,.036,0x68432a);
     block(x+k*.416,.432,z,.045,.048,.397,0x77543a);
    }
    for(let j=0;j<3;j++)block(x-.212+j*.011,.762+.024*j,z,.262,.023,.165,[0x454f4b,cream,0x864d3c][j]);
   }
   // Dry storage over the range. Keep alternate cabinet skins, switches
   // and moving doors independent of the fixed hood and task-light bezel.
   if(installed('FUR01')){
    block(-6.013,2.06,1.126,.704,.108,.436,steel);
    block(-6.013,2.164,1.051,.388,.694,.268,0x908d83);
    for(let i=0;i<6;i++)block(-6.013,2.052,1.014+.049*i,.533,.012,.019,bronze);
    block(-6.013,2.07,1.349,.435,.034,.01,cream);
   }
   // A low pile runner, woven field rug and border under the original
   // seating. No changes to floor height or searchable furniture IDs.
   inset(-5.45,.308,-2.44,3.64,2.15,0x47372b,0x895345);
   inset(.02,.308,-2.09,1.09,3.37,0x493b32,0x806343);
   const rugDiamond=(x,z,w,d,h,tint)=>b.face(tint,[x-w,h,z],[x,h,z+d],[x+w,h,z],[x,h,z-d]);
   // A repeated woven motif that respects the existing rug polygon.
   // Warm, desaturated yarn colours vary along the worn traffic band.
   for(let i=-8;i<=8;i++){
    const x=-5.45+i*.19;
    for(const side of [-1,1])rugDiamond(x,-2.44+side*.8,.06,.043,.316,0xb89b68);
   }
   for(let i=-5;i<=5;i++){
    const x=-5.45+i*.251,scuff=Math.abs(i)<3;
    for(let j=-2;j<=2;j++){
     const z=-2.44+j*.27+(Math.abs(i)%2?.058:-.018);
     const hue=[0x774a3e,0x866047,0x9b7653][(i+j+9)%3];
     rugDiamond(x,z,.105,.107,.3155,scuff?0xa07656:hue);
     rugDiamond(x,z,.049,.052,.316,scuff?0x6c513e:0x58463c);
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
  const teal=0x455954,sill=0xb0ab96;
  // Folded fascia and slatted soffit, with paired recessed strip lights.
  block(0,2.635,-7.10,4.97,.26,.152,teal);
  block(0,2.869,-7.12,5.02,.055,.186,sill);
  for(let i=-6;i<=6;i++)block(i*.357,2.516,-5.96,.046,.034,2.1,steel);
  for(const side of [-1,1]){
   block(side*1.07,2.489,-5.94,.15,.025,1.33,0xeee6d3);
   block(2.404*side,2.70,-5.95,.12,.19,2.22,teal);
   for(const z of [-4.96,-6.23]){
    block(1.51*side,.02,z,.092,2.51,.089,teal);
    block(1.51*side,.02,z,.129,.27,.126,steel);
   }
   for(const y of [.19,1.096,2.416])block(1.51*side,y,-5.59,.074,.081,1.31,teal);
   block(.89*side,.14,-4.914,.08,2.16,.089,teal);
   block(8.868*side,.82,-2.28,.038,.14,4.46,0x668179);
   // Rebated piers, flashed coping and a two-course plinth.
   for(const x of [2.56,4.25,8.32]){
    block(x*side,.01,-4.99,.38,3.25,.29,0xbeb7a3);
    block(x*side,.02,-5.02,.435,.54,.31,0x83796a);
    block(x*side,.56,-5.03,.456,.071,.342,sill);
   }
   block(5.04*side,.14,-4.941,7.86,.36,.087,0x8f8474);
   block(5.04*side,.506,-4.951,7.86,.075,.131,sill);
   block(5.04*side,2.715,-5.00,7.86,.23,.226,teal);
   block(5.04*side,2.939,-5.04,7.86,.073,.322,sill);
   // Raised planting beds and drainage grates alongside the ramp.
   const x=side*2.88;
   block(x,-.019,-5.84,2.35,.412,1.18,0x817b6c);
   block(x,.392,-5.84,2.43,.084,1.26,sill);
   block(x,.475,-5.84,2.23,.022,1.055,0x443a2c);
   for(let j=0;j<17;j++){
    const a=x+.91*Math.sin(j*2.4),z=-5.85+.4*Math.cos(j*4.1);
    for(let i=0;i<12;i++){
     const t=i*2.4+j,l=.13+.115*Math.sin(i+j*.72),h=.28+.15*Math.cos(i*7+j*11);
     const u=a+l*Math.sin(t),v=z+l*Math.cos(t);
     const leaf=[[a-.038*Math.cos(t),.49,z+.038*Math.sin(t)],[u,.49+h,v],[a+.038*Math.cos(t),.49,z-.038*Math.sin(t)]];
     const tint=[0x596435,0x808044,0x64753b,0x48542a][(i+j)%4];
     b.face(tint,...leaf);b.face(tint,...leaf.reverse());
    }
   }
   block(side*1.565,.021,-7.078,.19,.019,1.16,bronze);
   for(let k=0;k<18;k++)block(side*1.565,.04,-7.606+.061*k,.175,.008,.024,steel);
  }
  block(0,3.204,-4.97,18.27,.054,.275,steel);
  block(0,3.611,-4.871,18.38,.057,.265,bronze);
  block(0,2.292,-4.916,1.86,.085,.104,teal);
  block(0,2.91,-6.464,4.57,.76,.126,cream);
  block(-1.764,3.03,-6.546,.174,.534,.047,0x9b3027);
  block(-1.764,3.21,-6.548,.536,.174,.047,0x9b3027);
  for(const x of [-1.96,1.96])block(x,2.695,-6.352,.105,.839,.177,teal);
  // Scuff protection stops at every internal doorway.
  for(const [a,c] of [[-8.89,-7.39],[-6.11,-5.25],[-4.2,-2.89],[-1.61,1.61],[2.89,6.11],[7.39,8.89]]){
   block((a+c)/2,.84,.049,c-a,.144,.038,0x6b8981);
   block((a+c)/2,.218,.049,c-a,.112,.039,bronze);
  }
  sign('HILLVIEW  MEDICAL',.36,3.30,-6.539,3.38,.59,'#e0ddd1','#384d49');
  sign('C01',3.4,1.89,-4.951,.77,.36);
  sign('RECEPTION',-3.4,1.79,-4.962,1.21,.285);
  for(const [x,w] of [[-6.4,2.15],[5.9,2.25]]){
   for(const u of [-w/2,-w/4,w/4,w/2])block(x+u,1.02,-4.886,.048,1.3,.191,teal);
   block(x,1.959,-4.906,w,.049,.152,teal);
   block(x,2.303,-4.972,w+.24,.105,.372,sill);
   block(x,2.29,-4.8,w,.052,.12,steel);
   block(x,.94,-4.93,w+.19,.07,.22,cream);
   block(x,2.335,-4.64,w+.12,.09,.092,cream);
   for(let i=0;i<6;i++)block(x,2.28-i*.061,-4.65,w,.021,.071,0xc6cbbf);
  }
  // Reception desk top is 0.89 m and its front is at -2.75. The
  // privacy panel and paperwork stay within that existing footprint.
  block(6.4,.24,-2.724,1.346,.571,.031,0x704c32);
  for(let i=0;i<16;i++)block(5.755+i*.086,.254,-2.744,.032,.54,.011,0x866342);
  block(6.074,.89,-2.39,.29,.028,.194,bronze);
  block(6.074,.917,-2.39,.061,.258,.067,steel);
  block(6.074,1.036,-2.39,.51,.308,.056,0x303633);
  block(6.074,1.06,-2.36,.474,.261,.012,0x192623);
  block(6.074,.892,-2.194,.417,.027,.14,bronze);
  for(let i=0;i<4;i++)block(6.746,.89+.023*i,-2.413+i*.014,.354,.022,.245,i===2?0x97846a:cream);
  for(let i=0;i<7;i++)block(6.746,.983,-2.434+i*.024,.211,.002,.004,steel);
  // Wall-mounted diagnostic rails, vacuum ports, tubing and task heads.
  // The rear windows start at 1.05 m. Mount on the solid return
  // of treatment and the two exam rooms, clear of the sashes.
  for(const [i,x] of [8.12,.63,-.817].entries()){
   block(x,1.565,4.647,.941,.223,.091,teal);
   block(x,1.60,4.592,.91,.144,.039,cream);
   for(let j=0;j<3;j++){
    const u=x-.38+j*.156;
    block(u,1.625,4.565,.084,.087,.031,[0x466c60,0xb69746,steel][j]);
    block(u,1.646,4.531,.033,.047,.043,bronze);
   }
   block(x+.248,1.426,4.522,.394,.479,.147,0x979d94);
   block(x+.248,1.501,4.439,.352,.349,.021,0x293732);
   for(let k=0;k<3;k++)block(x+.138+.084*k,1.448,4.437,.056,.023,.02,k===i?teal:cream);
  }
  // Wall files, a hand-rub dispenser and chart trays above the chair line.
  for(const x of [-7.94,-4.39,2.83]){
   block(x,1.345,-4.648,.281,.451,.126,0xbcbcaf);
   block(x,1.451,-4.581,.135,.264,.023,teal);
   block(x,1.299,-4.582,.089,.07,.118,steel);
  }
  for(let i=0;i<3;i++){
   block(7.01,.895+i*.074,-2.204,.157,.014,.133,teal);
   block(7.078,.895+i*.074,-2.204,.022,.079,.133,steel);
  }
  // Wayfinding and examination room chart rails on fixed partitions.
  sign('CHECK IN',5.15,1.818,.02,1.01,.258,'#375751');
  for(const [x,z] of [[-8,.27],[-3.33,.27],[1.16,.27],[4.58,.27]]){
   block(x,1.17,z,.47,.627,.044,steel);
   block(x,1.2,z+.027,.41,.568,.016,cream);
   for(let i=0;i<6;i++)block(x,1.288+i*.068,z+.037,.29-.013*i,.013,.005,0x6f8783);
  }
  for(const x of [3.15,1.9,-1.9,-3.12,-4.34,-5.56,-6.78,-8]){
   block(x,.474,-4.59,.72,.055,.21,steel);
   block(x,.53,-4.59,.641,.012,.175,0xa7aba1);
   block(x+.2,.541,-4.59,.147,.015,.145,0x947755);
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
  // Divided transom slats, a rolled drip lip and recessed rub plates.
  for(const x of [2.35,8.4]){
   block(x,3.064,-11.803,4.65,.055,.054,0x434536);
   for(const side of [-1,1]){
    const u=x+side*2.327;
    block(u,.329,-11.536,.181,.65,.036,0x555c5d);
    for(const y of [.39,.913])block(u,y,-11.56,.054,.047,.017,0x929795);
   }
  }
  // Recover the rolled channels, jambs and ceiling service lines off
  // the two clear bay openings and the original rear bench.
  for(const x of [8.4,2.35]){
   block(x,3.031,-11.615,4.61,.085,.348,steel);
   for(const sign of [-1,1]){
    const post=x+sign*2.136;
    block(post,.16,-11.548,.117,2.89,.162,steel);
    block(post,3.15,-5.42,.076,.089,12.05,steel);
    for(let j=0;j<6;j++)block(post,3.236,-10.93+j*2.29,.047,.437,.047,bronze);
   }
  }
  block(10.25,1.304,11.349,2.076,1.174,.047,0x544a3d);
  for(let i=0;i<7;i++){
   const x=9.513+i*.233;
   block(x,1.459+i*.031,11.314,.043,.482-.022*i,.039,steel);
   block(x,1.927+i*.01,11.301,.092,.071,.066,steel);
   block(x,1.45+i*.031,11.306,.062,.175,.052,i%2?0x973a26:0xb88c3b);
  }
  // Socket rack, slotted brackets and hooked wrench heads.
  for(let i=0;i<7;i++){
   const x=9.513+i*.233;
   for(const s of [-1,1])block(x+s*.035,1.982+i*.01,11.298,.024,.068,.067,steel);
   block(x,1.314,11.233,.116,.084+.012*i,.105,0x6c726f);
  }
  block(10.25,1.263,11.256,2.06,.049,.207,bronze);
  for(const x of [1.6,6.9]){
   block(x,1.15,11.332,1.79,.81,.093,0x494c48);
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    block(x-.644+i*.432,1.19+j*.24,11.249,.407,.207,.125,j===1?0x834330:0x626b67);
    block(x-.644+i*.432,1.29+j*.24,11.176,.133,.036,.04,steel);
   }
  }
  block(10.25,2.461,11.22,2.136,.069,.31,steel);
  for(const x of [-12.8,-3.05,5.1,13.4]){
   block(x,.166,11.318,.174,3.452,.076,steel);
   block(x,3.278,0,.144,.254,22.52,bronze);
   for(let j=0;j<4;j++)block(x,.425+j*.706,11.268,.233,.054,.045,steel);
  }
  for(const [x,label] of [[8.4,'SERVICE   01'],[2.35,'SERVICE   02']]){
   for(let j=0;j<12;j++)block(x-2.1+j*.38,3.01,-11.522,.027,.33,.049,steel);
   sign(label,x,3.31,-11.54,1.95,.31,'#30434b');
   for(const s of [-1,1]){
    block(x+s*2.22,.18,-11.55,.14,1.03,.086,0xb38a3d);
    for(let i=0;i<3;i++)block(x+s*2.22,.32+i*.3,-11.595,.14,.09,.012,bronze);
   }
  }
 }else if(site.id==='F01'){
  // Insulated drops between the overhead service heads. Model sag on
  // the rear support line, never across the gate or equipment approach.
  for(const [a,c,y,h] of [[-5,-1.5,2.93,2.93],[-1.5,4.5,2.93,3.44]]){
   for(const offset of [-.57,0,.57])for(let i=0;i<9;i++){
    const v=(k,t)=>[a+(c-a)*k/9+offset,y+(h-y)*k/9-.29*Math.sin(Math.PI*k/9)+t,6.924];
    const quad=[v(i,0),v(i+1,0),v(i+1,.026),v(i,.026)];
    b.face(0x292c2b,...quad);b.face(0x292c2b,...quad.reverse());
   }
  }
  // Shallow cable-trench covers cast into the existing service pad.
  // The closed plates sit flush under the back row, clear of gate travel.
  for(let i=0;i<14;i++){
   const x=-6.11+i*.91;
   bFace(i%3?0x626763:0x6b706e,x,.064,5.773,.445,.194);
   for(const s of [-1,1])bFace(0x353838,x+.337*s,.066,5.773,.024,.086);
  }
  // Bracketed service heads and ceramic bushings above the existing
  // two cabinet banks and meter enclosure. No extra power source.
  for(const x of [-5,-1.5,4.5]){
   const high=x>0?2.97:2.46;
   for(const sign of [-1,1]){
    block(x+sign*.407,.061,6.924,.08,high,.104,steel);
    block(x+sign*.407,.061,6.924,.146,.131,.17,bronze);
   }
   block(x,high,6.924,1.63,.106,.159,steel);
   for(let i=-1;i<=1;i++){
    const u=x+.57*i;
    block(u,high+.102,6.924,.046,.387,.045,bronze);
    for(let j=0;j<4;j++)block(u,high+.122+j*.071,6.924,.163-.012*j,.039,.163,0x827058);
   }
  }
  for(const side of [-1,1]){
   block(6.21*side,1.91,-13.02,7.54,.061,.063,steel);
   for(let i=0;i<3;i++)block(side*(3.2+i*2.15),.102,-13.055,.081,1.816,.079,steel);
  }
  for(const x of [-8,-6,6,8]){
   block(x,.31,-13.052,.038,1.64,.038,steel);
   for(const y of [.36,1.21,1.86])block(x,y,-13.08,.115,.038,.038,bronze);
  }
  sign('HILLVIEW  UTILITIES',4,1.36,-13.081,1.96,.45);
  sign('AUTHORIZED STAFF',-3.8,1.3,-13.081,1.39,.34,'#883926');
 }else if(site.id==='D01'){
  // Fixed canopy returns and vertical rainscreen seams.
  for(let i=0;i<13;i++){
   const x=-16.33+1.97*i;
   block(x,3.937,-12.473,.081,.816,.123,steel);
   block(x,4.612,-12.317,1.94,.089,.686,i%3?0x844336:0x6c4035);
  }
  for(const f of root.model.fixtures){
   if(!f.id.includes('_ENDCAP_FRONT'))continue;
   for(const side of [-1,1]){
    block(f.x+side*(f.w/2-.018),.216,f.z-.237,.034,1.596,.041,steel);
    for(let j=0;j<4;j++)block(f.x+side*.28,.492+.361*j,f.z-.235,.142,.036,.018,j%3?cream:0xb98643);
   }
  }
  // Folded sheet-metal hood above the existing storefront. It stops
  // short of the high lettering and never follows the sliding leaves.
  block(-4.5,3.872,-12.602,24.94,.126,1.25,0x5e5247);
  block(-4.5,3.862,-13.25,25,.297,.085,0x8e3429);
  block(-4.5,3.833,-13.261,25,.029,.112,0xb39a75);
  for(let i=0;i<23;i++)block(-16.62+1.098*i,3.788,-12.617,.045,.083,1.12,steel);
  // Stationary bumper rails, cold case condenser slots and checkout
  // belt guards. Never add permanent merchandise to a consumable slot.
  for(const f of root.model.fixtures){
   const {x,z,w,d,id}=f;
   if(id.startsWith('REF_')){
    block(x,.166,z-d/2-.025,w-.13,.144,.052,steel);
    for(let i=0;i<4;i++)block(x,2.249+i*.032,z-d/2-.023,w-.135,.014,.047,bronze);
   }else if(id.startsWith('CHECKOUT_')){
    for(const side of [-1,1])block(x+side*(w*.5-.024),.321,z,.041,.133,d-.19,0x822f26);
    block(x,.253,z-d/2,.868,.148,.052,steel);
   }else if(id.includes('_ENDCAP_FRONT')){
    block(x,.19,z-.226,w+.013,.168,.064,0x574439);
    block(x,1.853,z-.029,w,.073,d,0x78392c);
    for(let i=0;i<4;i++){
     block(x,.461+.361*i,z-.214,w-.015,.029,.021,0x766454);
     block(x-.201,.465+.361*i,z-.232,.233,.024,.019,0xd5c29a);
    }
   }
  }
  for(const side of [-1,1]){
   block(18.089,.171,8.8+side*1.644,.226,3.18,.209,steel);
   block(18.201,.154,8.8+side*1.644,.104,.693,.224,0x373532);
  }
  block(18.132,3.35,8.8,.733,.106,3.756,steel);
  for(let j=0;j<5;j++)block(14.066+.771*j,2.91,11.748,.071,.302,.055,steel);
  block(15.51,3.123,11.696,3.68,.112,.11,0x915948);
  for(let i=0;i<6;i++)block(-14.82+4.13*i,4.13,-12.123,4.11,.176,.257,0x853c30);
  for(let i=0;i<5;i++)block(-16.44+5.43*i,.155,-12.103,.11,3.929,.142,steel);
  // Brushed metal surrounds outside the sliding leaf travel.
  for(const side of [-1,1]){
   block(-13+side*1.85,.158,-12.047,.069,3.22,.12,steel);
   block(-13+side*1.86,.158,-12.09,.117,.25,.115,bronze);
  }
  block(-13,3.388,-12.115,3.81,.105,.249,bronze);
  // Glazed sliding entry in the east bay of the south facade.
  // Keep the notice in the solid bay beside, not behind, the upright.
  const hours=-10.54;
  sign('STORE  HOURS',hours,1.61,-12.04,.63,.19,'#813f34');
  block(hours,.84,-12.037,.61,.66,.031,cream);
  for(let i=0;i<6;i++)block(hours,.98+i*.075,-12.055,.47,.022,.009,bronze);
 }else if(root.floorStats){
  // Match both facades to each donor balcony's actual slab and return.
  for(const part of root.model.parts.filter(p=>p.kind==='balcony'&&p.w>2)){
   const {x,y,z,w,d}=part,side=Math.sign(z),edge=z+side*d*.5;
   block(x,y-.099,edge+side*.053,w+.06,.058,.114,0xbab09b);
   block(x,y+.968,edge+side*.012,w-.22,.045,.074,bronze);
   for(const k of [-1,1]){
    const post=x+k*(w/2-.12);
    block(post,y+.09,edge,.078,1.03,.087,steel);
    block(post,y+.097,edge,.132,.117,.143,bronze);
   }
  }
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
  // Straw windrows catch along the inner fence. The ground slab top
  // is at 35.5 mm, so blades must start above that receiving plane.
  for(let j=0;j<200;j++){
   const side=j%2?1:-1,x=side*(7.18+.54*Math.sin(j*1.618)),z=5.65*Math.cos(j*2.38);
   const d=.117+.063*Math.sin(j*8.43);
   b.face(j%4?0x927844:0xc6a76a,[x-d,.039,z-.059],[x,.057,z+.072],[x+d,.042,z+.05]);
  }
  // Loose straw under the rail, kept off the gate passage and crop beds.
  for(let i=0;i<95;i++){
   const x=(i%2?1:-1)*(7.1+.73*Math.sin(i*11.1)),z=5.28*Math.cos(i*2.399);
   const u=.118*Math.cos(i*5.14),v=.118*Math.sin(i*5.14);
   b.face(i%3?0x937647:0xb3945a,[x-u,.041,z-v],[x-v*.064,.052,z+u*.064],[x+u,.044,z+v]);
  }
  // Chicken-wire tension rails, leaving the two-metre opening clear.
  for(const side of [-1,1]){
   for(const y of [.158,1.19])block(side*8,y,0,.088,.082,11.972,0x725941);
   for(const z of [-5.99,-2,2,5.99])block(side*8,.013,z,.115,1.402,.121,0x5a4938);
  }
  for(const y of [.158,1.19]){
   block(0,y,6,15.92,.081,.079,0x725941);
   block(-5.5,y,-6,4.94,.081,.079,0x725941);
   block(3.5,y,-6,8.94,.081,.079,0x725941);
  }
  for(let row=0;row<5;row++)for(const s of [-1,1]){
   const x=-6+row*3+s*.941;
   block(x,.085,11.395,.056,.926,.054,0x7b573c);
   for(let i=0;i<3;i++)block(x+s*.021,.241+i*.277,11.4,.078,.035,.077,0x473729);
   block(x,.076,9.52,.036,.036,4.35,0x393a31);
  }
  for(let row=0;row<5;row++)for(const y of [.48,.711,.928])
   block(-6+row*3,y,11.39,1.928,.019,.019,0x7b6344);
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
