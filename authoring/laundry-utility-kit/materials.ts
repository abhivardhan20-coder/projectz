import * as THREE from 'three';
import type { Materials, MaterialName } from './types';

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t=a; t=Math.imul(t ^ t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
}

function surfaceTexture(kind: 'brushed'|'fabric'|'enamel', seed=42): THREE.DataTexture {
  const n=128, data=new Uint8Array(n*n*4), rand=seeded(seed);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i=(y*n+x)*4;
    const wave=kind==='brushed' ? Math.sin(y*3.1)*0.32+rand()*0.1 : kind==='fabric' ? (Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2))*0.32+rand()*.16 : rand()*.12;
    const v=Math.round(205+wave*50); data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.repeat.set(kind==='fabric'?7:3,kind==='fabric'?7:3);t.needsUpdate=true;t.name=`local-${kind}-roughness`;return t;
}

export function createMaterials(finish='reference',wear=.12): Materials {
  const enamelMap=surfaceTexture('enamel'), brush=surfaceTexture('brushed'), fabric=surfaceTexture('fabric');
  const make=(name:MaterialName,color:number,metalness=0,roughness=.45,extra:THREE.MeshStandardMaterialParameters={}) => {
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});m.name=`LU/${name}`;return m;
  };
  const m:Materials={
    enamel:make('enamel',finish==='graphite'?0x424b4b:0xe4e4dd,0,.30+wear*.13,{roughnessMap:enamelMap}),
    steel:make('steel',0xa1a5a4,1,.28),brushed:make('brushed',0xa6aeab,1,.33,{roughnessMap:brush}),
    rubber:make('rubber',0x343b3b,0,.86),charcoal:make('charcoal',0x232c2d,0,.38),shelf:make('shelf',0x353f3c,0,.55),
    teal:make('teal',0x6ea79c,0,.36),cream:make('cream',0xddd5bf,0,.48),towel:make('towel',0xddd8c8,0,.94,{roughnessMap:fabric}),
    towelTeal:make('towelTeal',0x7e9c91,0,.95,{roughnessMap:fabric}),
    glass:new THREE.MeshPhysicalMaterial({name:'LU/glass',color:0xe1ede6,metalness:0,roughness:.095,transmission:.92,opacity:1,ior:1.47,thickness:.008,clearcoat:1,side:THREE.DoubleSide}),
    black:make('black',0x141c1b,0,.64),chrome:make('chrome',0xd1d5d4,1,.18),brass:make('brass',0xb2a16a,.85,.32),
    hot:make('hot',0xb84d3b,0,.45),cold:make('cold',0x436c96,0,.42),pvc:make('pvc',0xe1e2d9,0,.53),
    label:make('label',0xf0eee4,0,.60),display:make('display',0x0d2321,.15,.28,{emissive:0x1d6557,emissiveIntensity:.1})
  };
  if(finish==='clay') for(const [key,mat]of Object.entries(m)) if(key!=='glass') {mat.color.setHex(0xb9c1b8);mat.metalness=0;mat.roughness=.73;mat.roughnessMap=null;}
  return m;
}

export function disposeGraph(root:THREE.Object3D,extraMaterials:THREE.Material[]=[]): void {
  const geo=new Set<THREE.BufferGeometry>(),mat=new Set<THREE.Material>(extraMaterials),tex=new Set<THREE.Texture>();
  root.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.geometry)geo.add(mesh.geometry);if(mesh.material)(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(m=>mat.add(m));});
  for(const m of mat) { for(const value of Object.values(m)) if(value instanceof THREE.Texture)tex.add(value);m.dispose(); }
  for(const g of geo)g.dispose();for(const t of tex)t.dispose();
}
