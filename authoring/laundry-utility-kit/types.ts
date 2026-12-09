import type * as THREE from 'three';
export type Vec3 = [number, number, number];
export type LODLevel = 0 | 1 | 2;
export type MaterialName = 'enamel'|'steel'|'brushed'|'rubber'|'charcoal'|'shelf'|'teal'|'cream'|'towel'|'towelTeal'|'glass'|'black'|'chrome'|'brass'|'hot'|'cold'|'pvc'|'label'|'display';
export type Materials = Record<MaterialName, THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>;
export interface BuildContext { lod: LODLevel; mats: Materials; seed: number; wear: number; shelfCount?: number; towelCount?: number; }
export interface SocketDef { id: string; position: Vec3; direction: Vec3; profile: 'water'|'drain'|'exhaust'|'power'|'surface'; diameter: number; tags: string[]; orientation?: [number,number,number,number]; }
export interface ColliderDef { id: string; type: 'box'|'cylinder'; center: Vec3; size: Vec3; part?: string; role: 'solid'|'selection'|'trigger'|'navigation'; }
export interface SurfaceDef { id: string; center: Vec3; size: [number,number]; }
export interface BuiltAsset { root: THREE.Group; parts?: Record<string, THREE.Group>; sockets?: SocketDef[]; colliders?: ColliderDef[]; surfaces?: SurfaceDef[]; notes?: string[]; }
export interface AssetDefinition { id: string; name: string; subtitle: string; category: 'appliance'|'furniture'|'accessory'|'connection'; dimensions: Vec3; version: number; description: string; materialSlots: MaterialName[]; variants: string[]; build: (ctx: BuildContext) => BuiltAsset; }
export type ApplianceState = { power: boolean; cycle: 'idle'|'running'|'stopping'|'complete'; progress: number; door: number; drawer: number; hatch: number; filter: number; drumAngle: number; speed: number; };
export type Command = {type:'setPower';enabled:boolean}|{type:'start'}|{type:'stop'}|{type:'setDoor'|'setDrawer'|'setHatch'|'setFilter';value:number};
export interface InstanceOptions { instanceId?: string; seed?: number; wear?: number; finish?: 'reference'|'graphite'|'clay'; shelfCount?: number; towelCount?: number; }
export interface SavedAsset { assetId: string; version: number; instanceId: string; seed: number; wear: number; finish: string; shelfCount?: number; towelCount?: number; position: Vec3; rotation: Vec3; state: ApplianceState; }
