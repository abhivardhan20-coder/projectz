import { Group, Object3D, Box3, Vector3, CanvasTexture, DataTexture, Material, Mesh, RGBAFormat, Source, Texture, UnsignedByteType } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AssetInstance, Detail } from './types';
import type { RoomPrefab } from './room';

export function download(data:Blob|ArrayBuffer|string,name:string,type='application/json'):void {
  const blob=data instanceof Blob?data:new Blob([data],{type});const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function sidecar(instance:AssetInstance,lod:Detail=0) {
  return {schemaVersion:1,...instance.serialize(),lod,units:'meters',axes:{up:'+Y',front:'+Z'},origin:instance.definition.origin,canonicalDimensions:instance.definition.dimensions,measuredBounds:instance.measuredBounds,stateBounds:instance.stateBounds(),sockets:instance.sockets,colliders:instance.getColliders(),colliderTemplates:instance.definition.colliders,materialSlots:instance.definition.materialSlots};
}
export function assetExportRoot(instance:AssetInstance,lod:Detail):Group {
  const group=new Group();group.name=instance.assetId;const visual=instance.levels[lod].group.clone(true);visual.visible=true;visual.traverse(o=>{if(o.userData.assemblyPosition)o.position.fromArray(o.userData.assemblyPosition);});group.add(visual);group.userData={assetId:instance.assetId,version:instance.definition.version,seed:instance.seed};return group;
}

/**
 * r180's metallic/roughness merge calls CanvasRenderingContext2D.drawImage directly
 * on texture.image. A DataTexture's {data,width,height} image is not a CanvasImageSource.
 * Normalize only this export's cloned materials, leaving live cached resources untouched.
 */
class ExportResources {
  private materials = new Map<Material, Material>();
  private textures = new Map<Texture, CanvasTexture>();
  private canvases = new Map<object, HTMLCanvasElement>();

  private texture(source: Texture): Texture {
    if (!(source as DataTexture).isDataTexture) return source;
    const previous = this.textures.get(source); if (previous) return previous;
    const image = source.image as { data: Uint8Array | Uint8ClampedArray; width: number; height: number };
    if (source.format !== RGBAFormat || source.type !== UnsignedByteType ||
      !(image.data instanceof Uint8Array || image.data instanceof Uint8ClampedArray)) {
      throw new Error(`GLB export requires an RGBA unsigned-byte procedural texture: ${source.name || source.uuid}`);
    }
    if (!Number.isInteger(image.width) || !Number.isInteger(image.height) || image.width < 1 || image.height < 1 || image.data.length !== image.width * image.height * 4) {
      throw new Error(`Invalid procedural texture dimensions: ${source.name || source.uuid}`);
    }
    let canvas = this.canvases.get(image);
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      this.canvases.set(image, canvas);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('GLB texture encoding requires a 2D canvas context.');
      const pixels = new Uint8ClampedArray(image.data.length); pixels.set(image.data);
      // Copy channel bytes without a gamma conversion or a vertical flip. The copied
      // texture's colorSpace and flipY instruct GLTFExporter how to encode them.
      context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
    }
    const texture = new CanvasTexture(canvas);
    // Texture.copy() shares Source AND marks it dirty. Give it an export-only source
    // view first, so even the live Source.version stays unchanged. Other metadata
    // is read from the original and copied by Three.js without modifying it.
    const exportView = Object.create(source) as Texture;
    exportView.source = new Source(canvas);
    texture.copy(exportView); // Preserves wrap/filter/channel/UV matrix, colorSpace, flipY, etc.
    texture.mipmaps = [];
    texture.needsUpdate = true;
    this.textures.set(source, texture);
    return texture;
  }

  private material(source: Material): Material {
    const previous = this.materials.get(source); if (previous) return previous;
    const copy = source.clone(); this.materials.set(source, copy);
    const fields = copy as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries(source)) {
      if (value && (value as Texture).isTexture) fields[key] = this.texture(value as Texture);
    }
    return copy;
  }

  normalize(root: Object3D): void {
    root.traverse(object => {
      if (!(object instanceof Mesh)) return;
      object.material = Array.isArray(object.material) ? object.material.map(material => this.material(material)) : this.material(object.material);
    });
  }

  dispose(): void {
    for (const material of this.materials.values()) material.dispose();
    for (const texture of this.textures.values()) texture.dispose();
    for (const canvas of this.canvases.values()) { canvas.width = 0; canvas.height = 0; }
    this.materials.clear(); this.textures.clear(); this.canvases.clear();
    // Geometry and any nonconverted texture are borrowed from the live kit and are
    // intentionally not disposed by this export-only resource owner.
  }
}

async function encodeGLB(root: Group): Promise<ArrayBuffer> {
  const resources = new ExportResources();
  try {
    resources.normalize(root);
    return await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, maxTextureSize: 512 }) as ArrayBuffer;
  } finally {
    resources.dispose();
  }
}

export async function exportAsset(instance:AssetInstance,lod:Detail=0):Promise<{glb:ArrayBuffer;json:ReturnType<typeof sidecar>;reload:{size:number[];meshes:number}}> {
  const root=assetExportRoot(instance,lod);const glb=await encodeGLB(root);
  const reload=await verifyGLB(glb);return {glb,json:sidecar(instance,lod),reload};
}

export async function exportRoom(room:RoomPrefab,lod:Detail=0) {
  const root=new Group();root.name='LR_Room_5x4_5';
  const shell=room.shell.clone(true);shell.traverse(o=>o.visible=true);root.add(shell);
  room.root.updateWorldMatrix(true,true);const inverse=room.root.matrixWorld.clone().invert();
  for(const instance of room.instances){const object=assetExportRoot(instance,lod);object.matrix.multiplyMatrices(inverse,instance.root.matrixWorld);object.matrix.decompose(object.position,object.quaternion,object.scale);root.add(object);}
  const glb=await encodeGLB(root);
  return {glb,json:{schemaVersion:1,units:'meters',room:room.serialize(),assets:room.instances.map(i=>sidecar(i,lod))},reload:await verifyGLB(glb)};
}

export async function verifyGLB(data:ArrayBuffer) {
  const loaded=await new GLTFLoader().parseAsync(data,'');let meshes=0;loaded.scene.traverse((o:Object3D)=>{if('isMesh' in o)meshes++;});const size=new Box3().setFromObject(loaded.scene).getSize(new Vector3()).toArray();
  // Reload uses separate ownership; exporter input continues to own its live resources.
  const geometries=new Set<{dispose():void}>(),materials=new Set<any>(),textures=new Set<any>();
  loaded.scene.traverse((o:any)=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if((value as any)?.isTexture)textures.add(value);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());return {size,meshes};
}
