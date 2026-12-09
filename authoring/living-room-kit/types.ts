import type { Group, Material, Object3D, Camera } from 'three';
import type { ResourceScope } from './resources';

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export type Detail = 0 | 1 | 2;
export type Finish = 'reference' | 'sage' | 'charcoal';
export type AssetState = Record<string, number | boolean | string>;
export interface Dimensions { width: number; depth: number; height: number }
export interface BoundsData { min: Vec3; max: Vec3; size: Vec3 }
export interface SocketDescriptor {
  id: string; position: Vec3; orientation: Quat; purpose: string;
  accepts: string[]; surface?: { width: number; depth: number };
}
export interface ColliderDescriptor {
  id: string; shape: 'box' | 'cylinder'; position: Vec3; size: Vec3;
  orientation?: Quat; owner?: string;
  role: 'physical' | 'navigation' | 'selection' | 'trigger';
}
export interface BuildContext {
  resources: ResourceScope; lod: Detail; seed: number; wear: number;
  finish: Finish; material: (slot: string) => Material;
}
export interface VisualBuild { group: Group; applyState?: (state: AssetState) => void }
export interface AssetDefinition {
  id: string; name: string; category: string; version: string;
  dimensions: Dimensions; origin: string; materialSlots: string[];
  variants: string[]; defaultState: AssetState; sockets: SocketDescriptor[];
  colliders: ColliderDescriptor[]; build: (ctx: BuildContext) => VisualBuild;
  notes?: string[];
}
export interface CreateOptions {
  instanceId?: string; seed?: number; wear?: number; finish?: Finish;
  state?: AssetState; lod?: Detail | 'auto';
}
export interface SerializedAsset {
  assetId: string; version: string; instanceId: string; seed: number;
  wear: number; finish: Finish; position: Vec3; rotation: Quat;
  state: AssetState; lod: Detail | 'auto';
}
export interface AssetInstance {
  assetId: string; instanceId: string; seed: number; root: Group;
  render: Group; anchors: Group; definition: AssetDefinition;
  levels: VisualBuild[]; currentLOD: Detail;
  canonicalBounds: BoundsData; measuredBounds: BoundsData;
  stateBounds: () => BoundsData; sockets: SocketDescriptor[];
  getColliders: () => ColliderDescriptor[];
  setState: (state: Partial<AssetState>) => void; getState: () => AssetState;
  setLOD: (mode: Detail | 'auto') => void;
  updateLOD: (camera: Camera, viewportHeight: number) => void;
  setExploded: (amount: number) => void;
  getComponent: (name: string) => Object3D | undefined;
  serialize: () => SerializedAsset; release: () => void;
}

export const socket = (id: string, position: Vec3, purpose: string, surface?: {width:number;depth:number}, accepts=['clutter']): SocketDescriptor => ({id,position,orientation:[0,0,0,1],purpose,accepts,surface});
export const collider = (id: string, position: Vec3, size: Vec3, role: ColliderDescriptor['role']='physical', owner?: string): ColliderDescriptor => ({id,shape:'box',position,size,role,owner});
