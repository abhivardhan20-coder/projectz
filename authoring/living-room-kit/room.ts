import {
  BoxGeometry, Color, Group, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, PointLight,
} from 'three';
import type { Object3D } from 'three';
import { box, cylinder, group, hashString, metricUV, random, sphere } from './geometry';
import { createBuildContext } from './resources';
import type { LivingRoomKit } from './registry';
import type { AssetInstance, AssetState, BuildContext, Finish, SerializedAsset, SocketDescriptor, Vec3 } from './types';

/** Authored offsets preserve the specified 0.40 m sofa/table gap; editing snaps to 0.10 m. */
export const ROOM_PLACEMENTS = [
  { key: 'sofa', assetId: 'LR_Sofa_3Seat', position: [-1.88, 0, 0], yaw: 90 },
  { key: 'coffee', assetId: 'LR_CoffeeTable', position: [-0.73, 0, 0], yaw: 90 },
  { key: 'tvstand', assetId: 'LR_TVStand', position: [2.15, 0, 0], yaw: -90 },
  { key: 'bookshelf', assetId: 'LR_Bookshelf', position: [2.20, 0, -1.65], yaw: -90 },
  { key: 'side', assetId: 'LR_SideTable', position: [-1.85, 0, 1.50], yaw: 0 },
  { key: 'lamp', assetId: 'LR_FloorLamp', position: [-2.20, 0, 1.90], yaw: 0 },
  { key: 'chair', assetId: 'LR_Armchair', position: [-0.60, 0, 1.55], yaw: 135 },
  { key: 'rug', assetId: 'LR_Rug', position: [-0.85, 0.001, 0], yaw: 90 },
] as const;

export const CIRCULATION_ROUTE: Vec3[] = [
  [1.30, 0.014, 2.25], [1.30, 0.014, 1.35], [0.90, 0.014, 0.95], [0.90, 0.014, -1.65],
];
export const WALL_DECOR_ZONES: SocketDescriptor[] = [-0.62, 0, 0.62].map((z, i) => ({
  id: `wall_decor_${i + 1}`, position: [-2.498, 1.58, z] as Vec3,
  orientation: [0, Math.SQRT1_2, 0, Math.SQRT1_2], purpose: 'rear-center wall mounting zone',
  accepts: ['wall-frame'], surface: { width: 0.58, depth: 0.025 },
}));

/** Zones remain usable when no frames are instantiated. The descriptors are plain data. */
export function createWallDecorZones(): Group {
  const root = new Group(); root.name = 'wall_decor_zones';
  root.userData.sockets = JSON.parse(JSON.stringify(WALL_DECOR_ZONES));
  for (const descriptor of WALL_DECOR_ZONES) {
    const anchor = new Group(); anchor.name = descriptor.id;
    anchor.position.fromArray(descriptor.position); anchor.quaternion.fromArray(descriptor.orientation);
    anchor.userData.socket = descriptor; root.add(anchor);
  }
  return root;
}

export interface RoomOptions {
  seed?: number; wear?: number; finish?: Finish; instanceIdPrefix?: string; clutterDensity?: number; cutaway?: boolean; state?: Record<string, AssetState>;
  lampIllumination?: boolean; root?: { position: Vec3; rotation: [number, number, number, number] };
  /** Optional exact serialized asset transforms/state, used when reloading a room snapshot. */
  assets?: SerializedAsset[];
}
export interface RoomPrefab {
  root: Group; instances: AssetInstance[]; shell: Group; route: Vec3[]; lampLight: PointLight;
  setCutaway(value: boolean): void;
  /** Controls the light budget independently from the lamp's visible emissive state. */
  setLampIllumination(value: boolean): void;
  serialize(): any;
  release(): void;
}

type Attachment = { instanceId: string; parentInstanceId?: string; socketId?: string; zoneId?: string };

function buildFloor(ctx: BuildContext, shell: Group, seed: number): void {
  box(ctx, shell, 'floor_foundation', [5.24, 0.10, 4.74], [0, -0.075, 0], 'oakDark', 0.004);
  // Two geometry/material buckets keep 137 individual planks to two floor draw calls.
  // Meter-based UVs are authored before instancing, so grain scale survives the batching.
  const buckets = new Map<number, Array<{ x: number; z: number; shade: number }>>();
  const rng = random(seed ^ 0x516d7ab2);
  for (let row = 0; row < 25; row++) {
    const limits = row % 2 ? [-2.5, -2, -1, 0, 1, 2, 2.5] : [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
    for (let i = 0; i < limits.length - 1; i++) {
      const length = limits[i + 1] - limits[i];
      const list = buckets.get(length) ?? []; list.push({ x: (limits[i] + limits[i + 1]) / 2, z: -2.16 + row * 0.18, shade: 0.90 + rng() * 0.16 }); buckets.set(length, list);
    }
  }
  for (const [length, data] of buckets) {
    const geometry = ctx.resources.get(`g:room-plank:${length}`, () => metricUV(new BoxGeometry(length - 0.002, 0.025, 0.178)));
    const mesh = new InstancedMesh(geometry, ctx.material('floor'), data.length);
    mesh.name = `floor_planks_${length}m`; mesh.receiveShadow = true; mesh.castShadow = false;
    data.forEach((p, i) => { mesh.setMatrixAt(i, new Matrix4().makeTranslation(p.x, -0.0125, p.z)); mesh.setColorAt(i, new Color().setScalar(p.shade)); });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingBox(); mesh.computeBoundingSphere(); shell.add(mesh);
  }
}

function buildShell(ctx: BuildContext, shell: Group, seed: number): { cutawayWalls: Group[]; door: Group } {
  buildFloor(ctx, shell, seed);
  const left = group(shell, 'wall_left'), rear = group(shell, 'wall_rear'), right = group(shell, 'wall_right'), front = group(shell, 'wall_front');
  const paint = ctx.resources.get('m:room-trim', () => new MeshStandardMaterial({ color: '#ede5d3', roughness: 0.72 }));
  paint.name = 'warm_painted_joinery';
  box(ctx, left, 'plaster_left', [0.12, 2.70, 4.50], [-2.56, 1.35, 0], 'wall', 0);
  box(ctx, right, 'plaster_right', [0.12, 2.70, 4.50], [2.56, 1.35, 0], 'wall', 0);
  // Four masonry pieces leave a true 1.70 × 1.325 m opening; no opaque wall behind the glazing.
  box(ctx, rear, 'plaster_window_left', [1.77, 2.70, 0.12], [-1.735, 1.35, -2.31], 'wall', 0);
  box(ctx, rear, 'plaster_window_right', [1.77, 2.70, 0.12], [1.735, 1.35, -2.31], 'wall', 0);
  box(ctx, rear, 'plaster_window_sill', [1.70, 0.85, 0.12], [0, 0.425, -2.31], 'wall', 0);
  box(ctx, rear, 'plaster_window_header', [1.70, 0.525, 0.12], [0, 2.4375, -2.31], 'wall', 0);
  // Exact 0.90 m clear doorway, x=.85..1.75. Jamb decoration stays outside that aperture.
  box(ctx, front, 'plaster_door_left', [3.47, 2.70, 0.12], [-0.885, 1.35, 2.31], 'wall', 0);
  box(ctx, front, 'plaster_door_right', [0.87, 2.70, 0.12], [2.185, 1.35, 2.31], 'wall', 0);
  box(ctx, front, 'plaster_door_header', [0.90, 0.57, 0.12], [1.30, 2.415, 2.31], 'wall', 0);
  box(ctx, left, 'skirting_left', [0.022, 0.10, 4.5], [-2.489, 0.05, 0], paint, 0.0015);
  box(ctx, right, 'skirting_right', [0.022, 0.10, 4.5], [2.489, 0.05, 0], paint, 0.0015);
  box(ctx, rear, 'skirting_rear', [5.00, 0.10, 0.022], [0, 0.05, -2.239], paint, 0.0015);
  box(ctx, front, 'skirting_front_left', [3.35, 0.10, 0.022], [-0.825, 0.05, 2.239], paint, 0.0015);
  box(ctx, front, 'skirting_front_right', [0.75, 0.10, 0.022], [2.125, 0.05, 2.239], paint, 0.0015);
  const window = group(rear, 'window_assembly');
  for (const x of [-0.85, 0.85]) box(ctx, window, `window_jamb_${x}`, [0.058, 1.383, 0.055], [x, 1.5125, -2.245], paint);
  for (const y of [0.85, 2.175]) box(ctx, window, `window_rail_${y}`, [1.76, 0.058, 0.055], [0, y, -2.245], paint);
  box(ctx, window, 'window_mullion_vertical', [0.032, 1.267, 0.045], [0, 1.5125, -2.245], paint, 0.001);
  box(ctx, window, 'window_mullion_horizontal', [1.642, 0.032, 0.045], [0, 1.5125, -2.245], paint, 0.001);
  box(ctx, window, 'window_sill_board', [1.86, 0.038, 0.16], [0, 0.823, -2.28], paint, 0.003);
  const glass = ctx.resources.get('m:room-window-glass', () => new MeshStandardMaterial({ color: '#c6d7d3', transparent: true, opacity: 0.14, roughness: 0.17, depthWrite: false }));
  glass.name = 'window_glass';
  box(ctx, window, 'window_glazing', [1.642, 1.267, 0.006], [0, 1.5125, -2.265], glass, 0);
  // Geometry outside the opening provides a small, self-contained daylight garden glimpse.
  const outdoors = group(rear, 'window_garden');
  const sky = ctx.resources.get('m:room-sky', () => new MeshStandardMaterial({ color: '#c6d8d2', emissive: '#8daca3', emissiveIntensity: 0.32, roughness: 1 }));
  box(ctx, outdoors, 'garden_sky', [1.642, 1.267, 0.015], [0, 1.5125, -2.49], sky, 0);
  box(ctx, outdoors, 'garden_ground', [1.64, 0.12, 0.015], [0, 0.96, -2.47], 'leafLight', 0);
  cylinder(ctx, outdoors, 'garden_trunk', 0.025, 0.035, .82, [0.42, 1.30, -2.43], 'oakDark', 8);
  for (const [i, p] of ([[-0.50, 1.20, -2.43], [0.42, 1.76, -2.43], [0.63, 1.50, -2.43], [0.17, 1.53, -2.43], [-0.63, 1.47, -2.43]] as Vec3[]).entries()) {
    sphere(ctx, outdoors, `garden_canopy_${i}`, 0.23, p, i % 2 ? 'leaf' : 'leafLight', [1.1, 0.85, 0.20]);
  }
  outdoors.traverse(o => { if (o instanceof Mesh) { o.castShadow = false; o.receiveShadow = false; } });
  for (const x of [0.825, 1.775]) box(ctx, front, `door_jamb_${x}`, [0.05, 2.16, 0.055], [x, 1.08, 2.224], paint, 0.002);
  box(ctx, front, 'door_lintel', [1.00, 0.05, 0.055], [1.30, 2.155, 2.224], paint, 0.002);
  const door = group(front, 'entry_door_hinge', [1.75, 0, 2.25]);
  box(ctx, door, 'entry_door_leaf', [0.90, 2.10, 0.035], [-0.45, 1.05, -0.0175], paint, 0.003);
  for (const y of [0.57, 1.56]) box(ctx, door, `entry_door_panel_${y}`, [0.68, 0.77, 0.006], [-0.45, y, -0.038], paint, 0.002);
  const handle = cylinder(ctx, door, 'entry_door_handle', 0.013, 0.013, 0.09, [-0.79, 1.0, -0.065], 'exposedMetal', 12); handle.rotation.z = Math.PI / 2;
  door.rotation.y = -Math.PI / 2;
  shell.userData = {
    dimensions: { width: 5, depth: 4.5, height: 2.7 }, internal: true,
    window: { min: [-0.85, 0.85, -2.25], max: [0.85, 2.175, -2.25] },
    doorway: { clearWidth: 0.90, height: 2.13, x: [0.85, 1.75], z: 2.25, hinge: [1.75, 0, 2.25], openAngle: -Math.PI / 2 },
    colliders: [
      { id: 'shell_floor', shape: 'box', position: [0, -0.05, 0], size: [5, 0.1, 4.5], role: 'physical' },
      { id: 'shell_left', shape: 'box', position: [-2.56, 1.35, 0], size: [0.12, 2.7, 4.5], role: 'physical' },
      { id: 'shell_right', shape: 'box', position: [2.56, 1.35, 0], size: [0.12, 2.7, 4.5], role: 'physical' },
      { id: 'shell_rear_left', shape: 'box', position: [-1.735, 1.35, -2.31], size: [1.77, 2.7, 0.12], role: 'physical' },
      { id: 'shell_rear_right', shape: 'box', position: [1.735, 1.35, -2.31], size: [1.77, 2.7, 0.12], role: 'physical' },
      { id: 'shell_rear_sill', shape: 'box', position: [0, 0.425, -2.31], size: [1.7, 0.85, 0.12], role: 'physical' },
      { id: 'shell_rear_header', shape: 'box', position: [0, 2.4375, -2.31], size: [1.7, 0.525, 0.12], role: 'physical' },
      { id: 'shell_front_left', shape: 'box', position: [-0.885, 1.35, 2.31], size: [3.47, 2.7, 0.12], role: 'physical' },
      { id: 'shell_front_right', shape: 'box', position: [2.185, 1.35, 2.31], size: [0.87, 2.7, 0.12], role: 'physical' },
      { id: 'shell_front_header', shape: 'box', position: [1.3, 2.415, 2.31], size: [0.9, 0.57, 0.12], role: 'physical' },
      { id: 'shell_entry_leaf', shape: 'box', position: [-0.45, 1.05, -0.0175], size: [0.9, 2.1, 0.035], role: 'physical', owner: 'entry_door_hinge' },
    ],
  };
  return { cutawayWalls: [front, right], door };
}

export function createRoomPrefab(kit: LivingRoomKit, options: RoomOptions = {}): RoomPrefab {
  const seed = options.seed ?? 42, density = Math.max(0, Math.min(1, options.clutterDensity ?? 1));
  const scope = kit.cache.createScope(), ctx = createBuildContext(scope, 0, seed, options.wear ?? 0.15, options.finish ?? 'reference');
  const root = new Group(); root.name = 'living_room_prefab';
  root.userData = { version: '1.0.0', seed, gridMeters: 0.10, authoredOffsetException: 'Explicit sofa/table preset preserves a 0.40 m gap.', internalDimensions: [5, 2.7, 4.5] };
  const shell = group(root, 'room_shell');
  const { cutawayWalls } = buildShell(ctx, shell, seed);
  const instances: AssetInstance[] = [], attachments: Attachment[] = [];
  const saved = new Map((options.assets ?? []).map(asset => [asset.instanceId, asset]));
  const byKey = new Map<string, AssetInstance>();
  const make = (key: string, assetId: string, parent: Object3D, position: Vec3 = [0, 0, 0], yaw = 0, state?: AssetState) => {
    const instanceId = `${options.instanceIdPrefix ?? `room_${seed}`}_${key}`, data = saved.get(instanceId);
    const instance = data ? kit.restore({ ...data, wear: options.wear ?? data.wear, finish: options.finish ?? data.finish }) : kit.create(assetId, { instanceId, seed: hashString(`${seed}:${key}`), wear: options.wear ?? 0.15, finish: options.finish ?? 'reference', state: { ...state, ...options.state?.[instanceId] } });
    parent.add(instance.root);
    if (!data) { instance.root.position.fromArray(position); instance.root.rotation.y = yaw * Math.PI / 180; }
    else if (options.state?.[instanceId]) instance.setState(options.state[instanceId]);
    instances.push(instance); byKey.set(key, instance); return instance;
  };
  for (const item of ROOM_PLACEMENTS) make(item.key, item.assetId, root, [...item.position] as Vec3, item.yaw, item.key === 'lamp' ? { lampOn: true } : undefined);
  const curtains = make('curtains', 'LR_CurtainSet', root, [0, 2.35, -2.14], 0, { curtainLeft: 0.78, curtainRight: 0.78, curtainOpenness: 0.78 });
  curtains.root.userData.mount = 'rear_window_rail';
  const zones = createWallDecorZones(); root.add(zones);
  for (const [i, id] of ['LR_WallFrame_M', 'LR_WallFrame_L', 'LR_WallFrame_S'].entries()) {
    const frame = make(`frame_${i}`, id, zones.getObjectByName(WALL_DECOR_ZONES[i].id)!);
    attachments.push({ instanceId: frame.instanceId, zoneId: WALL_DECOR_ZONES[i].id });
  }
  const anchorFor = (owner: AssetInstance, socketId: string, fallback: Vec3) => {
    let anchor = owner.anchors.getObjectByName(`socket:${socketId}`) ?? owner.anchors.getObjectByName(socketId);
    if (!anchor) {
      const descriptor = owner.sockets.find(s => s.id === socketId);
      anchor = group(owner.anchors, socketId, descriptor?.position ?? fallback);
      if (descriptor) anchor.quaternion.fromArray(descriptor.orientation);
    }
    return anchor;
  };
  const attach = (key: string, assetId: string, ownerKey: string, socketId: string, position: Vec3 = [0, 0, 0], yaw = 0, fallback: Vec3 = [0, 0, 0], state?: AssetState) => {
    const owner = byKey.get(ownerKey)!;
    const instance = make(key, assetId, anchorFor(owner, socketId, fallback), position, yaw, state);
    attachments.push({ instanceId: instance.instanceId, parentInstanceId: owner.instanceId, socketId });
    return instance;
  };
  attach('television', 'LR_Television', 'tvstand', 'top', [0, 0, -0.035], 0, [0, 0.50, 0], { tvOn: false });
  const enabled = (key: string, priority = 0) => density > 0 && (priority < density || random(hashString(`${seed}:density:${key}`))() < density);
  if (enabled('tray', 0.1)) {
    attach('tray', 'LR_Tray', 'coffee', 'top', [-0.22, 0, 0.005]);
    attach('mug', 'LR_Mug', 'tray', 'tray_surface', [-0.025, 0, 0], -12, [0, 0.006, 0]);
  }
  if (enabled('plant', 0.2)) attach('table_plant', 'LR_Plant', 'coffee', 'top', [0.32, 0, -0.055]);
  if (enabled('remote', 0.3)) attach('remote', 'LR_Remote', 'coffee', 'top', [-0.43, 0, 0.12], -12);
  if (enabled('stack', 0.35)) attach('coffee_books', 'LR_BookStack', 'coffee', 'lower_shelf', [0.13, 0, 0.035], 0, [0, 0.105, 0]);
  if (enabled('side_plant', 0.45)) attach('side_plant', 'LR_Plant', 'side', 'top', [-0.08, 0, -0.06]);
  if (enabled('cushions', 0.1)) {
    attach('sofa_cushion_cream', 'LR_Cushion_A', 'sofa', 'seat_0', [-0.04, 0, -0.20]);
    attach('sofa_cushion_sage', 'LR_Cushion_B', 'sofa', 'seat_2', [0.025, 0, -0.20], -8);
  }
  if (enabled('folded_throw', 0.35)) attach('chair_throw', 'LR_ThrowFolded', 'chair', 'seat_0', [0, 0, 0.03]);
  if (enabled('tissue', 0.5)) attach('tissue', 'LR_TissueBox', 'tvstand', 'top', [-0.64, 0, 0.015], 0);
  const bookBays = [[0, 4], [1, 3], [2, 5]];
  for (const [bay, count] of bookBays) {
    for (let j = 0; j < count; j++) {
      const key = `shelf_book_${bay}_${j}`;
      if (enabled(key, 0.25)) attach(key, 'LR_Book', 'bookshelf', `bay_${bay}`, [-0.27 + j * 0.046, 0, -0.005], 90, [0, [0.1, 0.43, 0.76][bay], 0.015]);
    }
  }
  if (enabled('shelf_stacks', 0.45)) {
    attach('shelf_stack', 'LR_BookStack', 'bookshelf', 'bay_3', [0.16, 0, 0.01], 0, [0, 1.09, 0.015]);
  }
  if (enabled('shelf_plant', 0.2)) attach('shelf_plant', 'LR_Plant', 'bookshelf', 'top', [0.12, 0, 0], 0, [0, 1.8, 0]);
  const lamp = byKey.get('lamp')!;
  const lampLight = new PointLight('#ffdba2', 13, 4.5, 2);
  lampLight.name = 'room_lamp_illumination'; lampLight.castShadow = false; anchorFor(lamp, 'bulb', [0, 1.375, 0]).add(lampLight);
  let lightBudgetEnabled = options.lampIllumination ?? true, cutaway = options.cutaway ?? true, released = false;
  const syncLight = () => { lampLight.visible = lightBudgetEnabled && !!lamp.getState().lampOn; };
  const originalSetState = lamp.setState;
  lamp.setState = patch => { originalSetState(patch); syncLight(); };
  const setCutaway = (value: boolean) => { cutaway = value; cutawayWalls.forEach(wall => { wall.visible = !value; }); };
  if (options.root) { root.position.fromArray(options.root.position); root.quaternion.fromArray(options.root.rotation); }
  setCutaway(cutaway); syncLight(); root.updateMatrixWorld(true);
  return {
    root, instances, shell, route: CIRCULATION_ROUTE.map(p => [...p] as Vec3), lampLight,
    setCutaway,
    setLampIllumination(value) { lightBudgetEnabled = value; syncLight(); },
    serialize() {
      return { version: '1.0.0', seed, wear: options.wear ?? 0.15, finish: options.finish ?? 'reference', instanceIdPrefix: options.instanceIdPrefix ?? `room_${seed}`, clutterDensity: density, cutaway, lampIllumination: lightBudgetEnabled,
        dimensions: { width: 5, depth: 4.5, height: 2.7 },
        root: { position: root.position.toArray(), rotation: root.quaternion.toArray() },
        state: Object.fromEntries(instances.map(i => [i.instanceId, i.getState()])),
        assets: instances.map(i => i.serialize()), attachments: JSON.parse(JSON.stringify(attachments)),
        circulation: { width: 0.90, centerline: CIRCULATION_ROUTE }, wallDecorZones: WALL_DECOR_ZONES, shell: shell.userData };
    },
    release() {
      if (released) return; released = true; lamp.setState = originalSetState;
      for (const instance of instances) instance.release();
      shell.traverse(object => { if (object instanceof InstancedMesh) object.dispose(); });
      root.removeFromParent(); root.clear(); scope.release();
    },
  };
}
