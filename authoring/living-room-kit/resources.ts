import { Color, DataTexture, DoubleSide, FrontSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType, type Material } from 'three';
import type { BuildContext, Detail, Finish } from './types';

type Disposable = { dispose(): void };
type Entry = { value: Disposable; refs: number };

/** A cache owns GPU resources. Every live scope owns one reference per key. */
export class ResourceCache {
  private entries = new Map<string, Entry>();
  createScope(): ResourceScope { return new ResourceScope(this); }
  acquire<T extends Disposable>(key: string, factory: () => T): T {
    let entry = this.entries.get(key);
    if (!entry) { entry = { value: factory(), refs: 0 }; this.entries.set(key, entry); }
    entry.refs++; return entry.value as T;
  }
  release(key: string): void {
    const entry = this.entries.get(key); if (!entry) return;
    if (--entry.refs === 0) { entry.value.dispose(); this.entries.delete(key); }
  }
  stats() {
    const keys = [...this.entries.keys()];
    return { entries: keys.length, geometries: keys.filter(k=>k.startsWith('g:')).length,
      materials: keys.filter(k=>k.startsWith('m:')).length,
      textures: keys.filter(k=>k.startsWith('t:')).length,
      references: [...this.entries.values()].reduce((n,e)=>n+e.refs,0) };
  }
}

export class ResourceScope {
  private held = new Map<string, Disposable>();
  private owned: Disposable[] = [];
  private released = false;
  constructor(private cache: ResourceCache) {}
  get<T extends Disposable>(key:string, factory:()=>T):T {
    if(this.released) throw new Error('Cannot acquire resources from a released scope.');
    const existing=this.held.get(key); if(existing) return existing as T;
    const value=this.cache.acquire(key,factory); this.held.set(key,value); return value;
  }
  own<T extends Disposable>(value:T):T { this.owned.push(value); return value; }
  release():void { if(this.released)return; this.released=true; for(const key of this.held.keys())this.cache.release(key); for(const r of this.owned)r.dispose();this.held.clear();this.owned=[]; }
}

const textureSize=256;
function hash(x:number,y:number):number {
  let n=Math.imul(x+7,374761393)+Math.imul(y+11,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
}
function periodicNoise(x:number,y:number,frequency:number):number {
  const px=x*frequency,py=y*frequency,ix=Math.floor(px),iy=Math.floor(py);
  let fx=px-ix,fy=py-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const h=(a:number,b:number)=>hash((a+frequency)%frequency,(b+frequency)%frequency);
  return (h(ix,iy)*(1-fx)+h(ix+1,iy)*fx)*(1-fy)+(h(ix,iy+1)*(1-fx)+h(ix+1,iy+1)*fx)*fy;
}
function height(kind:string,u:number,v:number):number {
  const n=periodicNoise(u,v,32),tau=Math.PI*2;
  if(kind==='oak'||kind==='floor') {
    const warp=.006*Math.sin(u*tau)+.002*Math.sin(u*tau*3)+.003*(periodicNoise(u,v,4)-.5);
    return .5+.10*Math.sin((v+warp)*tau*32)+.045*Math.sin((v+warp)*tau*64+.3*Math.sin(u*tau))+.05*(n-.5);
  }
  if(kind==='fabric'||kind==='linen'||kind==='rug') {
    const f=kind==='rug'?32:48;
    const warp=Math.sin(u*tau*f),weft=Math.sin(v*tau*f);
    return .5+.15*warp+.13*weft+.07*warp*weft+.07*(n-.5);
  }
  return .5+.1*(n-.5);
}
function generatedMap(kind:string,channel:'color'|'roughness'|'normal',base:string,wear:number):DataTexture {
  const size=textureSize,data=new Uint8Array(size*size*4);
  // Work in encoded sRGB for image bytes. Color parsing itself uses linear working space.
  const c=new Color(base).convertLinearToSRGB(),baseR=c.r*255,baseG=c.g*255,baseB=c.b*255;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const i=(y*size+x)*4,u=x/size,v=y/size,h=height(kind,u,v);
    if(channel==='normal') {
      const dx=height(kind,(u+1/size)%1,v)-height(kind,(u+1-1/size)%1,v);
      const dy=height(kind,u,(v+1/size)%1)-height(kind,u,(v+1-1/size)%1);
      const amount=kind==='oak'?.18:.38,nx=-dx*amount,ny=dy*amount,inv=1/Math.sqrt(nx*nx+ny*ny+1);
      data[i]=(nx*inv*.5+.5)*255;data[i+1]=(ny*inv*.5+.5)*255;data[i+2]=(inv*.5+.5)*255;
    } else if(channel==='roughness') { data[i]=data[i+1]=data[i+2]=Math.min(255,215+h*36); }
    else {
      const variation=(kind==='oak'||kind==='floor'? .19:.15)*(h-.5);
      data[i]=Math.min(255,baseR*(1+variation));data[i+1]=Math.min(255,baseG*(1+variation));data[i+2]=Math.min(255,baseB*(1+variation));
    }
    data[i+3]=255;
  }
  const texture=new DataTexture(data,size,size,RGBAFormat,UnsignedByteType);
  texture.name=`procedural_${kind}_${channel}`;texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.colorSpace=channel==='color'?SRGBColorSpace:NoColorSpace;
  texture.repeat.set(kind==='oak'||kind==='floor'?1.3:3.5,kind==='oak'||kind==='floor'?1.3:3.5);
  texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;texture.anisotropy=4;
  return texture;
}

const specifications:Record<string,{color:string;roughness:number;metalness?:number;texture?:string;emissive?:string;emission?:number;double?:boolean}>={
  fabric:{color:'#8e887c',roughness:.91,texture:'fabric'},fabricDark:{color:'#737366',roughness:.95,texture:'fabric'},
  seam:{color:'#777266',roughness:.94},oak:{color:'#b48d59',roughness:.57,texture:'oak'},oakDark:{color:'#86633e',roughness:.66,texture:'oak'},
  metal:{color:'#30332e',roughness:.62},exposedMetal:{color:'#898982',roughness:.36,metalness:.85},
  linen:{color:'#d3c5a9',roughness:.97,texture:'linen',double:true},rug:{color:'#818572',roughness:1,texture:'rug'},
  ceramic:{color:'#e9e4d7',roughness:.23},black:{color:'#1c211e',roughness:.38},paper:{color:'#d9d0b5',roughness:.93},
  soil:{color:'#383428',roughness:1},leaf:{color:'#49643a',roughness:.81,double:true},leafLight:{color:'#73864a',roughness:.78,double:true},
  accent:{color:'#737b53',roughness:.94,texture:'fabric'},cream:{color:'#c7bba2',roughness:.96,texture:'fabric'},
  screenOff:{color:'#0f181b',roughness:.19},screenOn:{color:'#375153',roughness:.28,emissive:'#59827a',emission:.38},
  bulbOff:{color:'#e0d7bc',roughness:.5},bulbOn:{color:'#fff3d1',roughness:.28,emissive:'#ffc779',emission:2.2},
  wall:{color:'#d6d0bf',roughness:.98,texture:'plaster'},floor:{color:'#ad8c63',roughness:.64,texture:'floor'},
  glass:{color:'#aac1c1',roughness:.24},bookRed:{color:'#7c5444',roughness:.9},bookBlue:{color:'#536067',roughness:.9},bookOchre:{color:'#a28a56',roughness:.9},bookOlive:{color:'#72745c',roughness:.9}
};

export function createBuildContext(resources:ResourceScope,lod:Detail,seed:number,wear=.15,finish:Finish='reference'):BuildContext {
  const wearLevel=Math.round(Math.max(0,Math.min(1,wear))*4)/4;
  const material=(slot:string):Material=>{
    const source=specifications[slot]??specifications.oak;const s={...source};
    if(slot==='fabric'){if(finish==='sage')s.color='#7f8975';if(finish==='charcoal')s.color='#555b56';}
    const key=`${slot}:${s.color}:${wearLevel}`;
    const maps=s.texture? {
      map:resources.get(`t:${key}:color`,()=>generatedMap(s.texture!,'color',s.color,wearLevel)),
      roughnessMap:resources.get(`t:${key}:roughness`,()=>generatedMap(s.texture!,'roughness',s.color,wearLevel)),
      normalMap:resources.get(`t:${key}:normal`,()=>generatedMap(s.texture!,'normal',s.color,wearLevel)),
    }:{};
    return resources.get(`m:${key}`,()=>{const m=new MeshStandardMaterial({vertexColors:true,color:s.texture?'#ffffff':s.color,roughness:s.roughness,metalness:s.metalness??0,...maps,emissive:s.emissive??'#000000',emissiveIntensity:s.emission??0,side:s.double?DoubleSide:FrontSide});m.name=slot;return m;});
  };
  return {resources,lod,seed,wear,finish,material};
}
