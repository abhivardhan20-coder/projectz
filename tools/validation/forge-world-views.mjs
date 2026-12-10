/* Deterministic technical sheets. All geometry derives from the snapshot data. */
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const N=n=>Number(n.toFixed(3));
const S=(x,y,s,c='text',a='start')=>`<text x="${N(x)}" y="${N(y)}" class="${c}" text-anchor="${a}">${E(s)}</text>`;
const rect=(x,y,w,h,attr='')=>`<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" ${attr}/>`;
const line=(x1,y1,x2,y2,attr='')=>`<line x1="${N(x1)}" y1="${N(y1)}" x2="${N(x2)}" y2="${N(y2)}" ${attr}/>`;
const circle=(x,y,r,attr='')=>`<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" ${attr}/>`;
const poly=(points,attr='')=>`<polygon points="${points.map(p=>p.map(N).join(',')).join(' ')}" ${attr}/>`;
const matrix=(x,y,a)=>`translate(${N(x)} ${N(y)}) rotate(${N(a)})`;
const style=`<style>
  text{font-family:Inter,'DejaVu Sans',Arial,sans-serif;fill:#153341}.text{font-size:13px}.small{font-size:11px;fill:#3b5865}.tiny{font-size:8.5px}.title{font-size:34px;font-weight:720;letter-spacing:-.4px}.section{font-size:16px;font-weight:680}.over{font-size:11px;font-weight:700;letter-spacing:2.5px;fill:#126b74}.site{font-size:12px;fill:#163747;paint-order:stroke;stroke:#fff;stroke-width:2.5px;stroke-linejoin:round;font-weight:730}.grid{stroke:#97a8a3;stroke-opacity:.38;stroke-width:.7}.card{fill:#fff;stroke:#bdc9c5;stroke-width:1}.muted{fill:#48616c}
</style>`;
const svg=(w,h,t,d,inner)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="sheet-title sheet-description">
<title id="sheet-title">${E(t)}</title>
<desc id="sheet-description">${E(d)}</desc>
${style}
${rect(0,0,w,h,'fill="#f5f7f2"')}
${inner.join('\n')}
</svg>\n`;
const dims=(x,y,w,caption)=>[line(x,y,x+w,y,'stroke="#133342"'),line(x,y-4,x,y+4,'stroke="#133342"'),line(x+w,y-4,x+w,y+4,'stroke="#133342"'),S(x+w/2,y-7,caption,'small','middle')].join('');
const B=(bx,xy,k,px,x0=0,z0=0,attr='')=>rect(bx+(px[0]-x0)*k,xy+(px[1]-z0)*k,(px[2]-px[0])*k,(px[3]-px[1])*k,attr);
const cgd=['#d6e5c9','#d1e5d7','#d1e8e4','#e2dbc1','#e4dbc8','#d9ddcd','#dbe5c1','#b1cda2','#b9d9d9'];
function arrow(x,y,dx,dy,color='#a24325'){
 const length=Math.hypot(dx,dy)||1,ax=x+dx,ay=y+dy,ux=dx/length,uy=dy/length;
 return line(x,y,ax,ay,`stroke="${color}" stroke-width="1.8"`)+poly([[ax,ay],[ax-ux*5-uy*2.8,ay-uy*5+ux*2.8],[ax-ux*5+uy*2.8,ay-uy*5-ux*2.8]],`fill="${color}"`);
}
export function worldSheet(w,f){
 const W=1300,H=997,ox=65,oz=152,k=2.5,X=x=>ox+k*x,Z=z=>oz+k*z,right=850,inside=[];
 inside.push(S(42,40,'PROJECT Z  /  ASSET FORGE  /  M68','over'),S(42,86,'Hillview Alpha · authored world','title'),S(43,114,'Runtime survey • Orthographic X/Z • Origin at north-west • Not a fresh artwork approval','text'));
 inside.push(rect(ox,oz,750,750,'fill="#e6ece0" stroke="#537474"'));
 for(const [i,d] of w.districts.entries())inside.push(B(ox,oz,k,d.boundsM,0,0,`fill="${cgd[i]}" stroke="#68867f" stroke-dasharray="4 3"`));
 const seashore=w.shorelineM;
 inside.push(poly([...seashore.map(([x,z])=>[X(x),Z(z)]),[X(300),Z(300)],[X(300),Z(0)]],'fill="#79bcc5" fill-opacity=".56" stroke="#448b97" stroke-width="1"'));
 for(const a of w.terrainRegions){
  const special=['parking','drainage','ditch','gravel','vacant'].includes(a.type);
  if(special)inside.push(B(ox,oz,k,a.boundsM,0,0,`fill="${a.type==='parking'?'#b4aa93':['ditch','drainage'].includes(a.type)?'#5fa4aa':'#d9caa2'}" fill-opacity=".61" stroke="#6e8e86" stroke-dasharray="${a.interpretation==='illustrated'?'0':'2 3'}"`));
 }
 for(const [name,area] of Object.entries({court:w.apartmentExterior.court,parking:w.apartmentExterior.parking,entryPath:w.apartmentExterior.entryPath})){
  inside.push(B(ox,oz,k,area,0,0,`fill="${name==='parking'?'#b4aa93':name==='court'?'#a2c599':'#dad0b3'}" stroke="#758776" stroke-width="1"`));}
 for(let i=0;i<=300;i+=30){
  inside.push(line(X(i),Z(0),X(i),Z(300),'class="grid"'),line(X(0),Z(i),X(300),Z(i),'class="grid"'));
  inside.push(S(X(i),Z(0)-8,i,'small','middle'),S(X(0)-9,Z(i)+3,i,'small','end'));
 }
 const roads=new Map(w.roadNodes.map(v=>[v.id,v.world]));
 for(const [ww,col] of [[w.roadSectionM.total,'#fff6df'],[w.roadSectionM.asphalt+w.roadSectionM.verge*2,'#a9ba8d'],[w.roadSectionM.asphalt,'#445963']]){
  for(const a of w.roads){const [x0,,z0]=roads.get(a.from),[x1,,z1]=roads.get(a.to);inside.push(line(X(x0),Z(z0),X(x1),Z(z1),`stroke="${col}" stroke-width="${ww*k}"`));}
 }
 for(const a of w.roads){const [x0,,z0]=roads.get(a.from),[x1,,z1]=roads.get(a.to);inside.push(line(X(x0),Z(z0),X(x1),Z(z1),'stroke="#ebe6cc" stroke-width=".7" stroke-dasharray="5 5"'));}
 for(const d of w.districts){const [x0,z0]=d.boundsM; inside.push(S(X(x0)+8,Z(z0)+14,`${d.id} · ${d.label}`,'site'));}
 for(const [i,a] of w.parcels.entries()){
  const m=f.sites[i],b=m.spatial.worldBoundsM;
  inside.push(B(ox,oz,k,a.boundsM,0,0,'fill="#fff7e3" fill-opacity=".52" stroke="#8f8060" stroke-width=".8" stroke-dasharray="3 2"'));
  inside.push(B(ox,oz,k,[b.min[0],b.min[2],b.max[0],b.max[2]],0,0,'fill="#ccaa80" fill-opacity=".83" stroke="#745a45" stroke-width="1.1"'));
  const e=m.spatial.entryWorld;
  if(e)inside.push(arrow(X(e.position[0]),Z(e.position[2]),e.direction[0]*11,e.direction[2]*11),circle(X(e.position[0]),Z(e.position[2]),1.9,'fill="#a24325"'));
  inside.push(S(X(a.centerM[0]),Z(a.centerM[1])+4,a.id,'site','middle'));
 }
 for(const a of w.roadNodes){const [x,,z]=a.world;inside.push(circle(X(x),Z(z),2,'fill="#dfe9e9" stroke="#254952" stroke-width=".9"'));}
 inside.push(S(X(153.9)+9,Z(159)+15,'MID • 153.9, 159','site'));
 for(const x of [0,60,120,180,240,300]){
  const row=w.elevationSamplesM.rows[5],id=w.elevationSamplesM.x.indexOf(x);
  inside.push(S(x===300?X(x)-5:X(x)+5,Z(150)+13,`${row[id]} m`,'site',x===300?'end':'start'));
 }
 inside.push(arrow(X(291),Z(15),0,-24,'#183e4e'),S(X(291),Z(15)+14,'N','section','middle'),dims(X(0),Z(300)+34,30*k,'30 m'),S(X(30)+18,Z(300)+38,'1 streaming cell / 10 logical units','small'));
 const legend=[['#445963','6.5 m asphalt carriageway'],['#a9ba8d','1 m verge on each edge'],['#fff6df','2 m sidewalk on each edge'],['#ccaa80','Mounted geometry envelope (not roof outline)'],['#b9d9d9','Estuary district; water level starts at +0.04 m'],['#b4aa93','Parking / service surface mask'],['#5fa4aa','Drainage mask; not a hydraulic-link claim'],['#a24325','Native entry point and outward direction']];
 inside.push(rect(right,152,405,264,'class="card"'),S(right+17,178,'MAP KEY · METRES','section'));
 for(const [i,[color,label]] of legend.entries()){const y=202+i*23;inside.push(rect(right+17,y-9,19,13,`fill="${color}" stroke="#698579" stroke-width=".6"`),S(right+45,y+2,label,'text'));}
 inside.push(rect(right,431,405,383,'class="card"'),S(right+17,456,'MOUNTED SITE SCHEDULE','section'),S(right+18,478,'ID','small'),S(right+118,478,'ENTRY','small'),S(right+223,478,'FLOORS','small'),S(right+284,478,'X × Z (m)','small'));
 for(const [i,a] of w.parcels.entries()){
  const y=498+i*21.5,v=f.sites[i].spatial.asMountedSizeM;
  inside.push(line(right+17,y+7,right+387,y+7,'stroke="#e6ede8"'),S(right+19,y,a.id,'text'),S(right+118,y,a.entryDirection,'text'),S(right+223,y,a.storeys,'text'),S(right+284,y,`${v[0].toFixed(1)} × ${v[2].toFixed(1)}`,'text'));
 }
 inside.push(S(right,849,'300 × 300 m physical / 100 × 100 logical','section'),S(right,872,'1 logical unit = 3 m · 1 Three.js unit = 1 m','text'),S(right,895,'Reference anchors unchanged by this sheet.','small'),S(right,916,'Raster registration and final blueprint acceptance remain pending.','small'));
 return svg(W,H,'Hillview Alpha technical world sheet','Dimensioned X–Z map generated from native parcels, road graph, terrain boundaries and building locations.',inside);
}

const tiers=room=>['bath','changing','restroom'].some(w=>room.toLowerCase().includes(w))?'#a8cdd2':room.includes('Bedroom')||room.toLowerCase().includes('bedroom')?'#d1d5e7':/#/.test(room)?'#d7d5bc':'#c8e0c4';
const areaExtent=(surfs,rooms)=>{
 const b=surfs.map(s=>s.boundsM).concat(rooms.map(r=>r.boundsM)).filter(Boolean);
 return [Math.min(...b.map(s=>s[0])),Math.min(...b.map(s=>s[1])),Math.max(...b.map(s=>s[2])),Math.max(...b.map(s=>s[3]))];
};
const levelClose=(a,b)=>Math.abs(a-b)<.37;
function floorTile(x,y,s,f,width,height){
 const b=s.floorLevelsLocalM[f],rooms=s.rooms.filter(r=>r.floor===f),surf=s.surfaceSections.filter(a=>a.floor===f||a.floor==null&&levelClose(a.levelM,b));
 const ar=areaExtent(surf,rooms),isFinite=ar.every(Number.isFinite),[x0,z0,x1,z1]=isFinite?ar:[-3,-3,3,3],k=Math.min((width-45)/(x1-x0),(height-95)/(z1-z0));
 const bx=x+(width-k*(x1-x0))/2,by=y+58+(height-95-k*(z1-z0))/2,X=v=>bx+(v-x0)*k,Z=v=>by+(v-z0)*k,out=[];
 out.push(rect(x,y,width,height,'class="card"'),S(x+14,y+23,s.id==='G01'?`G01 · coop floor · y=${b} m`:`${s.id} · floor ${f+1} · y=${b} m`,'section'),S(x+14,y+41,s.id==='G01'?'Coop navigation only · see M68 for the farm envelope':`${s.family} · site entry ${s.entryDirection} · local orientation shown`,'small'));
 for(const a of surf)out.push((a.polygon?poly(a.polygon.map(([px,,pz])=>[X(px),Z(pz)]),a.ramp||a.slope?'fill="#c1dace" stroke="#35766f" stroke-dasharray="2 2"':'fill="#edeee1" stroke="#b1beb4" stroke-width=".5"'):B(bx,by,k,a.boundsM,x0,z0,a.ramp||a.slope?'fill="#c1dace" stroke="#35766f" stroke-dasharray="2 2"':'fill="#edeee1" stroke="#b1beb4" stroke-width=".5"')));
 for(const r of rooms){
  const [a,b,c,d]=r.boundsM,detail=c-a>=1.2&&d-b>=.9;
  const attr=`fill="${tiers(r.label)}" fill-opacity=".63" stroke="#94b3a2" stroke-width=".48"`;
  out.push(r.polygon?poly(r.polygon.map(([px,pz])=>[X(px),Z(pz)]),attr):(r.regions??[r.boundsM]).map(q=>B(bx,by,k,q,x0,z0,attr)).join(''));
  if(detail&&rooms.length<14)out.push(S((X(a)+X(c))/2,(Z(b)+Z(d))/2+3,r.label.length>19?r.label.slice(0,17)+'…':r.label,'tiny','middle'));
 }
 for(const a of s.apartmentUnits.filter(u=>u.floor===f)){const [a0,b0,c,d]=a.boundsM;out.push(S((X(a0)+X(c))/2,(Z(b0)+Z(d))/2,a.id.slice(-4),'small','middle'));}
 for(const [floor,px,py,pz,w,h,d,yaw] of s.walls.entries)if(floor===f&&py+h/2>b+.65&&py-h/2<b+.65)out.push(rect(-w*k/2,-d*k/2,w*k,d*k,`fill="#415d63" transform="${matrix(X(px),Z(pz),-yaw*180/Math.PI)}"`));
 for(const a of s.openings){if(a.floor!==undefined?a.floor!==f:Math.abs(a.positionM[1]-b)>1.72)continue;
  const [px,py,pz]=a.positionM;
  if(a.floor===undefined&&f>0&&py<b-.24)continue;
  if(a.floor===undefined&&f<s.configuredStoreys-1&&py>s.floorLevelsLocalM[f+1]-.38)continue;
  if(a.w>0&&Number.isFinite(a.ry))out.push(line(-a.w*k/2,0,a.w*k/2,0,`stroke="${a.kind==='door'?'#a95525':'#397c9c'}" stroke-width="2" transform="${matrix(X(px),Z(pz),-a.ry*180/Math.PI)}"`));
  else out.push(circle(X(px),Z(pz),a.kind==='door'?2:1.45,`fill="${a.kind==='door'?'#a95525':'#397c9c'}"`));
 }
 for(const a of s.furnishings)if(levelClose(a.positionM[1],b))out.push(circle(X(a.positionM[0]),Z(a.positionM[2]),1.35,'fill="#6751a5"'));
 if(f===0&&s.id!=='G01'&&s.spatial.entryWorld){
  const w=s.spatial,wx=w.entryWorld.position[0]-w.groupOriginM[0],wz=w.entryWorld.position[2]-w.groupOriginM[2],c=Math.cos(w.yawRadians),ss=Math.sin(w.yawRadians),vx=w.entryWorld.direction[0],vz=w.entryWorld.direction[2];
  const ax=wx*c-wz*ss,az=wx*ss+wz*c;out.push(arrow(X(ax),Z(az),(vx*c-vz*ss)*10,(vx*ss+vz*c)*10));
 }
 out.push(dims(x+20,y+height-12,Math.min(k*3,width-45),k*3<width-45?'3 m':'scale in JSON'),S(x+width-16,y+height-10,`${N(x1-x0)} × ${N(z1-z0)} m · drawn extent`,'small','end'));
 return out;
}
export function floorSheet(sites,label){
 const tiles=sites.flatMap(s=>s.floorLevelsLocalM.map((_,f)=>[s,f])),w=1250,tw=387,th=310,h=150+Math.ceil(tiles.length/3)*(th+14),o=[];
 o.push(S(33,34,'PROJECT Z  /  ASSET FORGE  /  M69','over'),S(33,77,label,'title'),S(34,103,'Local X/Z plan slices · dark walls · ochre doors · blue windows · violet stock anchors · dashed circulation ramps','text'),S(34,123,'Plans use current runtime descriptors. Unmodeled rooms, precise roof slopes, glazing swing and overlays are not inferred.','small'));
 for(const [i,[s,f]] of tiles.entries())o.push(...floorTile(33+i%3*(tw+12),142+Math.floor(i/3)*(th+14),s,f,tw,th));
 return svg(w,h,label,'Annotated cut-height floor plans based on the native Hillview site factories.',o);
}

export function scaleSheet(data){
 const w=1260,h=820,small=data.samples.filter(r=>r.category!=='site bounds'),tall=data.samples.filter(r=>r.category==='site bounds');
 const o=[S(40,37,'PROJECT Z  /  ASSET FORGE  /  M70','over'),S(40,82,'Universal scale · baseline check','title'),S(41,108,'Common ground line in each panel. Bars represent measured XYZ envelopes, not approved silhouette artwork.','text')];
 o.push(rect(40,132,1180,323,'class="card"'),rect(40,473,1180,263,'class="card"'),S(58,160,'PROP, CHARACTER AND CIRCULATION HEIGHTS','section'),S(58,502,'MOUNTED SITE ENVELOPES','section'));
 function draw(rows,x,y,width,chartHeight,maxM){
  const scale=chartHeight/maxM,k=width/rows.length;
  for(let i=0;i<=maxM;i+=maxM>10?3:2)o.push(line(x,y-i*scale,x+width,y-i*scale,'class="grid"'),S(x-5,y-i*scale+3,i+' m','small','end'));
  for(const [i,r] of rows.entries()){
   const xx=x+k*(i+.5),color=r.category==='vegetation'?'#57876a':r.category==='site bounds'?'#96704e':'#397981';
   const h=r.sizeM[1]*scale,bw=Math.min(k*.56,Math.max(2,r.sizeM[0]*scale*.48));
   o.push(rect(xx-bw/2,y-h,bw,h,`fill="${color}" opacity=".84"`),S(xx,y-h-6,r.sizeM[1].toFixed(2)+' m','small','middle'));
   const label=r.id.replace(/^URBAN_/,'').replace(/^LR_.*$/,'Sofa').replace(/^CHICKEN_.*$/,'Chicken');
   o.push(S(xx,y+17,label.length>13?label.slice(0,12)+'…':label,'tiny','middle'));
  }
 }
 draw(small,98,414,1085,215,Math.ceil(Math.max(...small.map(r=>r.sizeM[1]))/2)*2);
 draw(tall,98,696,1085,150,Math.ceil(Math.max(...tall.map(r=>r.sizeM[1]))/3)*3);
 o.push(S(40,772,`Not yet measured here: ${data.unverified.join(' · ')}`,'small'),S(40,795,`${data.registryAssetCount} public registry bounds checked · exact dimensions in data · Three.js r${data.threeRevision}`,'text'));
 return svg(w,h,'Hillview baseline scale check','Native measured dimensions shown on matched ground lines. Missing assets explicitly identified.',o);
}
