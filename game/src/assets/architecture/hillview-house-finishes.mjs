// Hillview presentation extension. The selected house donor remains byte-exact.
import {SuburbanHouseFactory} from './house.mjs';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const wrap=(i,n)=>((i%n)+n)%n;
function hash(x,y,seed){
  let n=Math.imul(x+97,374761393)^Math.imul(y+113,668265263)^Math.imul(seed+29,1274126177);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(u,v,n,seed){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
  const h=(x,y)=>hash(wrap(x,n),wrap(y,n),seed);
  return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b);
}

function clayTilePixels(size){
  const count=size*size,height=new Float32Array(count);
  const base=new Uint8Array(count*4),normal=new Uint8Array(count*4),roughness=new Uint8Array(count*4);
  const byte=v=>clamp(Math.round(v),0,255);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,u=x/size,v=y/size,row=Math.floor(v*5),fy=v*5-row;
    // Five courses by seven tiles: joints and crest geometry repeat cleanly.
    const xt=u*7-.19*Math.sin(row*Math.PI*2/5),col=Math.floor(xt),fx=xt-col;
    const crest=Math.sin(Math.PI*fx)**1.7,side=Math.min(fx,1-fx),t=hash(wrap(col,7),row,16);
    const lap=smooth(clamp(fy/.105,0,1)),edge=smooth(clamp(side/.12,0,1));
    const shade=(.69+.31*lap)*(.73+.27*edge);
    const aged=clamp((noise(u,v,7,35)-.48)*1.9,0,.53),grain=hash(x,y,2)-.5;
    const light=(177+t*52+crest*27+grain*14+(noise(u,v,31,4)-.5)*15)*shade;
    base[i*4]=byte(light*(1-.20*aged));base[i*4+1]=byte(light*(.90+.028*aged));
    base[i*4+2]=byte(light*(.81-.009*aged));base[i*4+3]=255;
    height[i]=.27+.45*crest+.22*lap-.13*fy+grain*.017;
    roughness[i*4]=roughness[i*4+1]=roughness[i*4+2]=byte(255*(.77+.12*t+.17*aged+.05*(1-lap)));
    roughness[i*4+3]=255;
  }
  const sample=(x,y)=>height[wrap(y,size)*size+wrap(x,size)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,dx=(sample(x-1,y)-sample(x+1,y))*.65,dy=(sample(x,y-1)-sample(x,y+1))*.65;
    const length=Math.hypot(dx,dy,1);
    normal[i]=byte((dx/length*.5+.5)*255);normal[i+1]=byte((dy/length*.5+.5)*255);
    normal[i+2]=byte((1/length*.5+.5)*255);normal[i+3]=255;
  }
  return {base,normal,roughness};
}

export class HillviewHouseFactory extends SuburbanHouseFactory{
  clayMaps(){
    const key='hillview-clay-tile';
    if(this.maps.has(key))return this.maps.get(key);
    const T=this.T,size=this.pixels.size;
    const pixels=clayTilePixels(size);
    const make=(bytes,colorSpace)=>{
      const tex=new T.DataTexture(bytes,size,size,T.RGBAFormat);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
      tex.generateMipmaps=true;tex.anisotropy=4;tex.colorSpace=colorSpace;
      // Native roof UVs already use a slope-aligned metre basis (1.2 m × 0.9 m).
      // Fit 28 cm tile width and course exposure without rebaking any roof geometry.
      tex.repeat.set(1.2/1.96,.9/1.40);
      tex.needsUpdate=true;
      return tex;
    };
    const maps={map:make(pixels.base,T.SRGBColorSpace),normalMap:make(pixels.normal,T.NoColorSpace),roughnessMap:make(pixels.roughness,T.NoColorSpace)};
    this.maps.set(key,maps);
    return maps;
  }
  material(name,config){
    // REF 006 indicates a finish, not a replacement silhouette. All other lots
    // keep the donor material bindings, and inherited lifetime owns every map.
    if(config.id!=='A01'||(name!=='roof'&&name!=='roofCap'))return super.material(name,config);
    const key='A01-clay|'+name;
    if(this.materials.has(key))return this.materials.get(key);
    const mat=super.material(name,config).clone();
    mat.name=name==='roof'?'A01 rolled clay roof':'A01 clay ridge';
    mat.color.set('#897365');
    if(name==='roof')Object.assign(mat,this.clayMaps());
    this.materials.set(key,mat);
    return mat;
  }
}
