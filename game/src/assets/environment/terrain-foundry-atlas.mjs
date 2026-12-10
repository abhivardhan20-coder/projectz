/* Generated from Terrain Foundry: shared native PBR material/atlas only, no viewer or water/structure ownership. */
import * as THREE from '../../vendor/three.mjs';
import {MATS,clamp,mix,smooth,fract,mod,hash,TAU} from './terrain-foundry-core.mjs';
function periodicNoise(x,y,period,seed){const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const h=(a,b)=>hash(mod(a,period),mod(b,period),seed);return mix(mix(h(ix,iy),h(ix+1,iy),u),mix(h(ix,iy+1),h(ix+1,iy+1),u),v);}
function pnoise(u,v,f,s){return periodicNoise(u*f,v*f,f,s);}
function voronoi(u,v,f,s){let x=u*f,y=v*f,ix=Math.floor(x),iy=Math.floor(y),d1=99,d2=99,id=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){let cx=ix+a,cy=iy+b,h=hash(mod(cx,f),mod(cy,f),s),hh=hash(mod(cx,f),mod(cy,f),s+113),dx=cx+.13+.74*h-x,dy=cy+.13+.74*hh-y,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;id=h;}else if(d<d2)d2=d;}return[Math.sqrt(d1),Math.sqrt(d2)-Math.sqrt(d1),id];}
function makeTextureAtlas(size,seed){const cols=4,rows=3,pad=8,dim=size*cols,H=size*rows,inner=size-2*pad,color=new Uint8Array(dim*H*4),packed=new Uint8Array(color.length);for(let k=0;k<12;k++){const m=MATS[k],ox=(k%4)*size,oy=Math.floor(k/4)*size,s=(seed+k*1193)>>>0;for(let j=0;j<size;j++)for(let i=0;i<size;i++){const u=fract((i-pad+.5)/inner),v=fract((j-pad+.5)/inner),n=pnoise(u,v,6,s),f=pnoise(u,v,22,s+7),micro=hash(mod(i-pad,inner),mod(j-pad,inner),s+20),grain=pnoise(u,v,100,s+19);let r=m.rgb[0],g=m.rgb[1],b=m.rgb[2],h=.48,rough=m.rough,ao=.95;let a=(n-.5)*22+(f-.5)*18+(micro-.5)*18;
 if(k===0||k===7||k===8){const dry=k===7,blade=voronoi(fract(u*1),fract(v*1),70,s+73),leaf=smooth(.14,.02,blade[0]);const fiber=Math.sin((u*100+v*45+f*3)*TAU)*.5+.5;let dirt=smooth(.29,.10,n+.22*(f-.5));const tint=(n-.5)*22+(f-.5)*17+(grain-.5)*19;const bladeH=(1-smooth(.09,.30,blade[1]))*.1+leaf*.18;let soil=[115,88,58];r=mix(r+tint+(dry?12:8)*fiber,soil[0]+a,dirt*.70);g=mix(g+tint*.85+(dry?7:12)*fiber,soil[1]+a,dirt*.70);b=mix(b+tint*.45,soil[2]+a,dirt*.70);h=.35+grain*.22+bladeH+fiber*.075;ao=.8+.15*grain;}
 else if(k===2){const warpX=fract(u+(pnoise(u,v,8,s+1)-.5)*.07),warpY=fract(v+(pnoise(u,v,8,s+2)-.5)*.07),cr=voronoi(warpX,warpY,5,s+66),fracture=1-smooth(.006,.025,cr[1]),fineCr=voronoi(warpX,warpY,13,s+39),hair=(1-smooth(.004,.012,fineCr[1]))*smooth(.5,.8,n)*.65;const stone=voronoi(u,v,96,s+88),agg=smooth(.08,.25,stone[1])*smooth(.38,.03,stone[0]);const crack=clamp(Math.max(fracture,hair));const chip=agg*(9+25*stone[2]);r+=a*.65+chip;g+=a*.65+chip;b+=a*.7+chip;const fade=smooth(.52,.82,n)*.13;r=mix(r,109,fade);g=mix(g,108,fade);b=mix(b,103,fade);r=mix(r,28,crack*.87);g=mix(g,29,crack*.87);b=mix(b,26,crack*.87);h=.52+(grain-.5)*.21+agg*.14-crack*.35;ao=1-crack*.4;rough=.85+.12*f;}
 else if(k===3||k===9||k===10){const d=voronoi(u,v,k===9?20:k===3?66:48,s+7),d2=voronoi(u,v,110,s+35),edge=smooth(.018,.10,d[1]),fill=(1-smooth(.41,.61,d[0]))*edge;const gray=(d[2]-.5)*87,stoneR=r+gray+7,stoneG=g+gray*.93,stoneB=b+gray*.83;let small=(1-smooth(.10,.35,d2[0]))*15;let base=[r*.60,g*.60,b*.58];r=mix(base[0]+a,stoneR+a*.62+small,fill);g=mix(base[1]+a,stoneG+a*.60+small,fill);b=mix(base[2]+a,stoneB+a*.60+small,fill);h=.19+.53*fill+.12*grain+small*.003;ao=.61+.38*fill;rough=k===10?.65+.23*f:.86+.12*f;}
 else if(k===5){const d=voronoi(u,v,34,s+29),leaf=(1-smooth(.10,.50,d[0]))*smooth(.015,.065,d[1]),twig=(1-smooth(.012,.045,Math.abs(Math.sin((u*13+v*7+f*.5)*TAU))))*smooth(.58,.8,n);const warm=d[2];r=mix(r+a,105+warm*95,leaf*.93);g=mix(g+a,64+warm*63,leaf*.95);b=mix(b+a,35+warm*26,leaf*.94);r-=twig*26;g-=twig*22;b-=twig*15;h=.32+leaf*.39+twig*.12+grain*.12;ao=.7+leaf*.23;}
 else if(k===6){const stain=smooth(.40,.78,n)*.25,cr=voronoi(u,v,4,s+61),hair=(1-smooth(.002,.012,cr[1]))*smooth(.44,.75,f);r+=a*.63-30*stain;g+=a*.60-26*stain;b+=a*.56-32*stain;r=mix(r,69,hair*.65);g=mix(g,67,hair*.65);b=mix(b,60,hair*.65);h=.48+grain*.12-hair*.21;rough=.76+.20*f;}
 else {const d=voronoi(u,v,85,s+19),grit=(1-smooth(.12,.29,d[0]))*smooth(.015,.11,d[1]),clod=pnoise(u,v,30,s+49);const wet=k===4?smooth(.3,.73,n*.62+f*.38):0;r+=a+(d[2]-.5)*38*grit-wet*15;g+=a*.83+(d[2]-.5)*36*grit-wet*12;b+=a*.63+(d[2]-.5)*28*grit-wet*8;h=.32+clod*.28+grit*.21+grain*.09;rough=k===4?mix(.71,.31,wet):.85+.12*grain;ao=.78+clod*.18;}
 const o=((oy+j)*dim+ox+i)*4;color[o]=clamp(Math.round(r),0,255);color[o+1]=clamp(Math.round(g),0,255);color[o+2]=clamp(Math.round(b),0,255);color[o+3]=255;packed[o]=Math.round(clamp(rough)*255);packed[o+1]=Math.round(clamp(h)*255);packed[o+2]=Math.round(clamp(ao)*255);packed[o+3]=255;}}
 // Explicit tangent-space normal atlas, derived from the periodic height field.
 const normalBytes=new Uint8Array(color.length);for(let k=0;k<12;k++){const ox=(k%4)*size,oy=Math.floor(k/4)*size;for(let j=0;j<size;j++)for(let i=0;i<size;i++){const ix=mod(i-pad,inner),iy=mod(j-pad,inner),h=(x,y)=>packed[((oy+pad+mod(y,inner))*dim+ox+pad+mod(x,inner))*4+1]/255;const dx=(h(ix+1,iy)-h(ix-1,iy))*1.65,dy=(h(ix,iy+1)-h(ix,iy-1))*1.65,l=Math.hypot(dx,dy,1);const o=((oy+j)*dim+ox+i)*4;normalBytes[o]=Math.round((-.5*dx/l+.5)*255);normalBytes[o+1]=Math.round((-.5*dy/l+.5)*255);normalBytes[o+2]=Math.round((.5/l+.5)*255);normalBytes[o+3]=255;}}
 const make=(bytes,srgb)=>{const t=new THREE.DataTexture(bytes,dim,H,THREE.RGBAFormat,THREE.UnsignedByteType);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;return t;};return{color:make(color,true),packed:make(packed,false),normal:make(normalBytes,false),size,dim,height:H,pad,bytes:color.byteLength+packed.byteLength+normalBytes.byteLength,dispose(){this.color.dispose();this.packed.dispose();this.normal.dispose();}};}
class TerrainTextureGenerator{constructor(){this.atlas=null;}generate(size,seed){if(this.atlas&&this.atlas.size===size&&this.seed===seed)return this.atlas;this.atlas?.dispose();this.seed=seed;return this.atlas=makeTextureAtlas(size,seed);}dispose(){this.atlas?.dispose();this.atlas=null;}}
// ---- Shared physically based shaders ----
const TERRAIN_VERTEX=`
 attribute vec4 mat0; attribute vec4 mat1; attribute vec4 mat2; attribute vec4 terrainAux;
 varying vec4 vTer0; varying vec4 vTer1; varying vec4 vTer2; varying vec4 vTerAux;
 varying vec3 vTerPos; varying vec3 vTerNormal;
`;
const TERRAIN_FRAGMENT=`
 varying vec4 vTer0; varying vec4 vTer1; varying vec4 vTer2; varying vec4 vTerAux;
 varying vec3 vTerPos; varying vec3 vTerNormal;
 uniform sampler2D uAtlas; uniform sampler2D uDataAtlas; uniform sampler2D uNormalAtlas; uniform vec2 uAtlasDims;
 uniform float uCell; uniform float uPad; uniform float uDetail; uniform int uOverlay; uniform float uTime;
 float thash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float tnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(thash(i),thash(i+vec2(1.,0.)),f.x),mix(thash(i+vec2(0.,1.)),thash(i+vec2(1.,1.)),f.x),f.y);}
 vec2 cellUV(float id,vec2 p){vec2 cell=vec2(mod(id,4.),floor(id/4.));return (cell*uCell+vec2(uPad)+fract(p)*(uCell-2.*uPad))/uAtlasDims;}
 void sampleTerrain(float id,vec2 world,out vec3 c,out vec3 d,out vec2 microNormal){
  float freq= id==3. ? .60 : id==2. ? .40 : id==6. ? .44 : id==5. ? .65 : .56;
  vec2 p=world*freq;vec2 dv=(uCell-2.*uPad)/uAtlasDims;vec2 dx=dFdx(p)*dv*mix(3.2,1.,uDetail),dy=dFdy(p)*dv*mix(3.2,1.,uDetail);
  vec2 uv=cellUV(id,p);c=textureGrad(uAtlas,uv,dx,dy).rgb;d=textureGrad(uDataAtlas,uv,dx,dy).rgb;microNormal=textureGrad(uNormalAtlas,uv,dx,dy).rg*2.-1.;
  // A second, non-aligned macro noise field prevents repeated tile coloration.
  float mac=tnoise(world*.13+id*6.14)*.68+tnoise(world*.62-id*3.1)*.32;
  c*=mix(.78,1.20,mac);d.y*=mix(.82,1.12,mac);
 }
 vec3 maskColor(float id){
  if(id<.5)return vec3(.25,.46,.15);if(id<1.5)return vec3(.46,.30,.16);if(id<2.5)return vec3(.24,.26,.28);if(id<3.5)return vec3(.62,.60,.52);if(id<4.5)return vec3(.33,.17,.09);if(id<5.5)return vec3(.50,.27,.11);if(id<6.5)return vec3(.74,.73,.67);if(id<7.5)return vec3(.68,.58,.23);if(id<8.5)return vec3(.20,.43,.29);if(id<9.5)return vec3(.45,.43,.37);if(id<10.5)return vec3(.29,.37,.29);return vec3(.56,.38,.19);
 }
 vec3 perturbTerrain(vec3 pos,vec3 norm,float h){vec3 sx=dFdx(pos),sy=dFdy(pos);vec3 r1=cross(sy,norm),r2=cross(norm,sx);float det=dot(sx,r1);vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*norm-grad+vec3(0.,0.,1.e-8));}
`;
class TerrainMaterialLibrary{
 constructor(textureGenerator){this.generator=textureGenerator;this.uniforms={uAtlas:{value:null},uDataAtlas:{value:null},uNormalAtlas:{value:null},uAtlasDims:{value:new THREE.Vector2()},uCell:{value:512},uPad:{value:8},uDetail:{value:1},uOverlay:{value:0},uTime:{value:0}};this.materials=[];this.terrain=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0});this.materials.push(this.terrain);const uni=this.uniforms;
 this.terrain.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=TERRAIN_VERTEX+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvTer0=mat0;vTer1=mat1;vTer2=mat2;vTerAux=terrainAux;vTerPos=(modelMatrix*vec4(transformed,1.)).xyz;vTerNormal=normalize(mat3(modelMatrix)*normal);`);s.fragmentShader=TERRAIN_FRAGMENT+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  float weights[12];weights[0]=vTer0.x;weights[1]=vTer0.y;weights[2]=vTer0.z;weights[3]=vTer0.w;weights[4]=vTer1.x;weights[5]=vTer1.y;weights[6]=vTer1.z;weights[7]=vTer1.w;weights[8]=vTer2.x;weights[9]=vTer2.y;weights[10]=vTer2.z;weights[11]=vTer2.w;
  vec3 iw=vec3(0.),ww=vec3(-1.);for(int ii=0;ii<12;ii++){float w=weights[ii];if(w>ww.x){ww.z=ww.y;iw.z=iw.y;ww.y=ww.x;iw.y=iw.x;ww.x=w;iw.x=float(ii);}else if(w>ww.y){ww.z=ww.y;iw.z=iw.y;ww.y=w;iw.y=float(ii);}else if(w>ww.z){ww.z=w;iw.z=float(ii);}}
  ww=max(ww,vec3(0.));float patch=tnoise(vTerPos.xz*2.3);ww.y*=mix(.72,1.29,patch);ww.z*=mix(.8,1.2,1.-patch);ww=ww/(ww.x+ww.y+ww.z+1.e-7);
  vec3 c0,d0,c1,d1,c2,d2;vec2 nm0,nm1,nm2;sampleTerrain(iw.x,vTerPos.xz,c0,d0,nm0);sampleTerrain(iw.y,vTerPos.xz,c1,d1,nm1);sampleTerrain(iw.z,vTerPos.xz,c2,d2,nm2);vec2 blendedNormal=nm0*ww.x+nm1*ww.y+nm2*ww.z;
  vec3 tc=c0*ww.x+c1*ww.y+c2*ww.z;vec3 td=d0*ww.x+d1*ww.y+d2*ww.z;
  float moisture=vTerAux.x;tc*=mix(1.05,.77,moisture);tc*=mix(.86,1.0,td.z);float macro=tnoise(vTerPos.xz*.055+2.7);tc*=mix(.88,1.12,macro);
  // Oil and age stains are subtle local features, not baked lighting.
  float oil=smoothstep(.69,.87,tnoise(vTerPos.xz*.65+vec2(14.,7.)))*vTer0.z;tc=mix(tc,tc*.42,oil*.5);
  if(uOverlay==1){float h=clamp((vTerPos.y+.7)/2.35,0.,1.);tc=mix(vec3(.045,.18,.34),vec3(.68,.47,.17),h);float line=1.-smoothstep(.02,.065,abs(fract(vTerPos.y*4.)-.5));tc=mix(tc,vec3(.92),line*.4);}
  if(uOverlay==2){tc=maskColor(iw.x)*ww.x+maskColor(iw.y)*ww.y+maskColor(iw.z)*ww.z;}
  if(uOverlay==3){float a=degrees(acos(clamp(normalize(vTerNormal).y,0.,1.)));tc=a<15.?vec3(.20,.48,.17):a<30.?vec3(.75,.52,.11):vec3(.67,.14,.085);}
  if(uOverlay==4){float l=vTerAux.w;tc=l<.1?vec3(.19,.48,.20):l<.5?vec3(.19,.42,.64):l<.8?vec3(.77,.48,.15):vec3(.53,.22,.48);}
  diffuseColor.rgb*=tc;`);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=uOverlay==0?clamp(td.x*(1.-moisture*.19),.28,1.):.91;`);
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nif(uOverlay==0){normal=perturbTerrain(-vViewPosition,normal,(td.y-.5)*.010*uDetail);vec3 micro=mat3(viewMatrix)*vec3(blendedNormal.x,0.,blendedNormal.y);normal=normalize(normal+(micro-normal*dot(micro,normal))*.58*uDetail);}`);
 };this.terrain.customProgramCacheKey=()=> 'terrain-atlas-r170-v1';
 }
 useAtlas(size,seed){const a=this.generator.generate(size,seed),u=this.uniforms;u.uAtlas.value=a.color;u.uDataAtlas.value=a.packed;u.uNormalAtlas.value=a.normal;u.uAtlasDims.value.set(a.dim,a.height);u.uCell.value=a.size;u.uPad.value=a.pad;return a;}
 dispose(){this.terrain.dispose();this.generator.dispose();}
}
export {TerrainTextureGenerator,TerrainMaterialLibrary};
