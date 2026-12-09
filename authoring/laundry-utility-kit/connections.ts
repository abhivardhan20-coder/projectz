import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BuildContext, BuiltAsset, LODLevel, Materials, SocketDef, Vec3 } from './types';

/** All dimensions below are declared design defaults, not surveyed reference measurements. */
export const CONNECTION_MODULES = {
  supplyBox: { id: 'LU_WasherSupplyBox', dimensions: [0.30, 0.09, 0.26] as Vec3 },
  standpipe: { id: 'LU_DrainStandpipe', dimensions: [0.16, 0.14, 0.60] as Vec3 },
  powerOutlet: { id: 'LU_PowerOutlet', dimensions: [0.09, 0.02, 0.145] as Vec3 },
  exhaustSleeve: { id: 'LU_ExhaustSleeve', dimensions: [0.16, 0.11, 0.16] as Vec3 },
  sinkValves: { id: 'LU_SinkSupplyValves', dimensions: [0.222, 0.073, 0.058] as Vec3 },
  drainConnector: { id: 'LU_WallDrainConnector', dimensions: [0.09, 0.10, 0.09] as Vec3 },
  clamp: { id: 'LU_DuctClamp', dimensions: [0.107, 0.019, 0.107] as Vec3 },
} as const;

export type RouteFamily = 'supply-hot' | 'supply-cold' | 'drain' | 'exhaust' | 'power' | 'rigid';
export interface RouteDefinition {
  id: string;
  family: RouteFamily;
  /** All waypoints are meters in the returned root's local coordinate frame. */
  points: Vec3[];
  radius: number;
  lod: LODLevel;
  coordinateSpace: 'route-local';
  minBendRadius: number;
}
export interface RouteOptions {
  id: string;
  family: RouteFamily;
  points: Vec3[];
  radius?: number;
  lod?: LODLevel;
  mats: Materials;
  minBendRadius?: number;
}
export interface RouteInstance {
  root: THREE.Group;
  definition: RouteDefinition;
  release(): void;
  rebuild(points: Vec3[], lod?: LODLevel): void;
}

const DEFAULT_RADIUS: Record<RouteFamily, number> = { 'supply-hot': 0.007, 'supply-cold': 0.007, drain: 0.014, exhaust: 0.05, power: 0.004, rigid: 0.019 };
const DEFAULT_BEND: Record<RouteFamily, number> = { 'supply-hot': 0.04, 'supply-cold': 0.04, drain: 0.06, exhaust: 0.10, power: 0.025, rigid: 0.04 };
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, name: string, position: Vec3 = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.position.fromArray(position);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(parent: THREE.Object3D, dimensions: Vec3, position: Vec3, material: THREE.Material, name: string, radius = 0.002, lod: LODLevel = 0) {
  return mesh(parent, lod === 2 || !radius ? new THREE.BoxGeometry(...dimensions) : new RoundedBoxGeometry(...dimensions, lod === 0 ? 2 : 1, radius), material, name, position);
}
function cylinder(parent: THREE.Object3D, radius: number, length: number, position: Vec3, direction: Vec3, material: THREE.Material, name: string, segments = 24) {
  const object = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, segments), material, name, position);
  object.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...direction).normalize());
  return object;
}
function socket(id: string, position: Vec3, direction: Vec3, profile: SocketDef['profile'], diameter: number, tags: string[]): SocketDef {
  const q = new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...direction).normalize());
  return { id, position, direction, profile, diameter, tags, orientation: q.toArray() };
}
function screw(parent: THREE.Group, p: Vec3, ctx: BuildContext, name: string) {
  cylinder(parent, 0.003, 0.0018, p, [0, 0, 1], ctx.mats.steel, name, ctx.lod ? 8 : 12);
  if (!ctx.lod) box(parent, [0.0038, 0.0007, 0.0003], [p[0], p[1], p[2] + 0.001], ctx.mats.charcoal, `${name}_slot`, 0);
}

/** Two-sided closed shell: outer wall, inner wall, and annular end faces. */
function sweptShell(curve: THREE.Curve<THREE.Vector3>, radius: number, lengthSegments: number, radialSegments: number, wall: number, corrugations = 0): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(lengthSegments, false);
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  const length = curve.getLength();
  const ringSize = radialSegments + 1;
  const oneSide = (lengthSegments + 1) * ringSize;
  for (let side = 0; side < 2; side++) {
    for (let j = 0; j <= lengthSegments; j++) {
      const t = j / lengthSegments;
      const center = curve.getPointAt(t);
      const taper = Math.min(1, t * 20, (1 - t) * 20);
      const wave = corrugations && side === 0 ? (0.5 + 0.5 * Math.cos(t * Math.PI * 2 * corrugations)) * Math.min(radius * 0.095, 0.0018) * taper : 0;
      const r = side === 0 ? radius + wave : radius - wall;
      for (let i = 0; i <= radialSegments; i++) {
        const angle = i / radialSegments * Math.PI * 2;
        const p = center.clone().addScaledVector(frames.normals[j], Math.cos(angle) * r).addScaledVector(frames.binormals[j], Math.sin(angle) * r);
        positions.push(p.x, p.y, p.z);
        uv.push(i / radialSegments, t * length / 0.1);
      }
    }
  }
  for (let j = 0; j < lengthSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * ringSize + i, b = a + 1, c = a + ringSize, d = c + 1;
      indices.push(a, b, c, b, d, c);
      indices.push(a + oneSide, c + oneSide, b + oneSide, b + oneSide, c + oneSide, d + oneSide);
    }
  }
  for (let i = 0; i < radialSegments; i++) {
    const a = i, b = i + 1, c = a + oneSide, d = b + oneSide;
    indices.push(a, c, b, b, c, d);
    const e = lengthSegments * ringSize + i, f = e + 1;
    indices.push(e, f, e + oneSide, f, f + oneSide, e + oneSide);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function straightPipe(parent: THREE.Group, start: Vec3, end: Vec3, radius: number, material: THREE.Material, name: string, lod: LODLevel = 0, wall = 0.002) {
  return mesh(parent, sweptShell(new THREE.LineCurve3(new THREE.Vector3(...start), new THREE.Vector3(...end)), radius, 1, [32, 20, 12][lod], wall), material, name);
}

function washerValve(root: THREE.Group, x: number, y: number, z: number, ctx: BuildContext, hot: boolean, name: string) {
  cylinder(root, 0.016, 0.013, [x, y - 0.042, z], [0, 1, 0], ctx.mats.brass, `${name}_compression_nut`, 6);
  cylinder(root, 0.0115, 0.055, [x, y - 0.018, z], [0, 1, 0], ctx.mats.brass, `${name}_body`, ctx.lod === 2 ? 12 : 20);
  straightPipe(root, [x, y - 0.026, z + 0.008], [x, y - 0.026, z + 0.043], 0.0105, ctx.mats.brass, `${name}_threaded_outlet`, ctx.lod, 0.002);
  cylinder(root, 0.013, 0.012, [x, y - 0.026, z + 0.027], [0, 0, 1], ctx.mats.brass, `${name}_hex`, 6);
  box(root, [0.051, 0.012, 0.018], [x, y + 0.014, z], hot ? ctx.mats.hot : ctx.mats.cold, `${name}_lever`, 0.004, ctx.lod);
  if (ctx.lod < 2) cylinder(root, 0.003, 0.001, [x, y + 0.0205, z], [0, 1, 0], ctx.mats.steel, `${name}_lever_pin`, 10);
}

export function buildSupplyBox(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.supplyBox.id;
  box(root, [0.30, 0.26, 0.009], [0, 0, 0.0045], ctx.mats.cream, 'supply_box_back', 0.006, ctx.lod);
  box(root, [0.30, 0.017, 0.052], [0, 0.1215, 0.026], ctx.mats.enamel, 'supply_box_top', 0.003, ctx.lod);
  box(root, [0.30, 0.017, 0.052], [0, -0.1215, 0.026], ctx.mats.enamel, 'supply_box_bottom', 0.003, ctx.lod);
  for (const x of [-0.1415, 0.1415]) box(root, [0.017, 0.226, 0.052], [x, 0, 0.026], ctx.mats.enamel, `supply_box_side_${x}`, 0.003, ctx.lod);
  washerValve(root, -0.073, -0.017, 0.047, ctx, true, 'hot_valve');
  washerValve(root, 0.073, -0.017, 0.047, ctx, false, 'cold_valve');
  if (ctx.lod < 2) for (const x of [-0.133, 0.133]) screw(root, [x, 0.098, 0.054], ctx, `box_fixing_${x}`);
  return { root, sockets: [socket('hot', [-0.073, -0.043, 0.09], [0, 0, 1], 'water', 0.021, ['hot', 'source', 'threaded']), socket('cold', [0.073, -0.043, 0.09], [0, 0, 1], 'water', 0.021, ['cold', 'source', 'threaded'])], colliders: [{ id: 'supply_box_pick', type: 'box', center: [0, 0, 0.045], size: [0.30, 0.26, 0.09], role: 'selection' }], notes: ['Wall mounting center is the rear origin; box recess is modeled outward for a portable prefab.'] };
}

export function buildStandpipe(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.standpipe.id;
  const points: Vec3[] = [[-0.045, 0.28, 0.085], [-0.045, -0.14, 0.085], [-0.041, -0.215, 0.085], [0.004, -0.262, 0.085], [0.052, -0.215, 0.085], [0.055, -0.14, 0.085], [0.055, -0.08, 0.045], [0.055, -0.08, 0.002]];
  const pipe = createRoute({ id: 'standpipe_visible_trap', family: 'rigid', points, radius: 0.023, lod: ctx.lod, mats: ctx.mats });
  root.add(pipe.root);
  // Receiving mouth is an actual annular PVC lip, with the hose entering from above.
  straightPipe(root, [-0.045, 0.269, 0.085], [-0.045, 0.28, 0.085], 0.027, ctx.mats.pvc, 'standpipe_receiving_lip', ctx.lod, 0.004);
  for (const y of [0.15, -0.09]) {
    box(root, [0.06, 0.022, 0.01], [-0.045, y, 0.005], ctx.mats.steel, `standpipe_mount_${y}`, 0.001, ctx.lod);
    box(root, [0.016, 0.017, 0.057], [-0.045, y, 0.038], ctx.mats.steel, `standpipe_spacer_${y}`, 0.001, ctx.lod);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.003, 6, ctx.lod === 2 ? 12 : 24), ctx.mats.steel);
    clamp.name = `standpipe_pipe_clip_${y}`; clamp.position.set(-0.045, y, 0.085); clamp.rotation.x = Math.PI / 2; root.add(clamp);
  }
  if (ctx.lod < 2) {
    const hook = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.074, 0.251, 0.085), new THREE.Vector3(-0.082, 0.284, 0.085), new THREE.Vector3(-0.045, 0.29, 0.085), new THREE.Vector3(-0.008, 0.283, 0.085)]);
    mesh(root, new THREE.TubeGeometry(hook, 16, 0.004, 6, false), ctx.mats.charcoal, 'drain_hose_support_guide');
  }
  return { root, sockets: [socket('receiving', [-0.045, 0.28, 0.085], [0, 1, 0], 'drain', 0.042, ['receiver', 'open', 'standpipe']), socket('wallDrain', [0.055, -0.08, 0.002], [0, 0, -1], 'drain', 0.046, ['wall', 'rigid'])], colliders: [{ id: 'standpipe_pick', type: 'box', center: [0, 0.01, 0.07], size: [0.16, 0.60, 0.14], role: 'selection' }], notes: ['Drain hose uses a supported hook terminating inside the open mouth, not a sealed threaded union.'] };
}

export function buildPowerOutlet(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.powerOutlet.id;
  box(root, [0.09, 0.145, 0.009], [0, 0, 0.0045], ctx.mats.cream, 'outlet_wall_plate', 0.008, ctx.lod);
  for (const y of [-0.035, 0.035]) {
    box(root, [0.049, 0.047, 0.007], [0, y, 0.0125], ctx.mats.enamel, `receptacle_${y}`, 0.012, ctx.lod);
    for (const x of [-0.010, 0.010]) box(root, [0.0035, 0.014, 0.001], [x, y + 0.003, 0.0164], ctx.mats.black, `receptacle_slot_${y}_${x}`, 0.0006, ctx.lod);
    cylinder(root, 0.004, 0.001, [0, y - 0.012, 0.0164], [0, 0, 1], ctx.mats.black, `receptacle_ground_${y}`, 12);
  }
  if (ctx.lod < 2) for (const y of [-0.061, 0.061]) screw(root, [0, y, 0.0095], ctx, `outlet_plate_screw_${y}`);
  return { root, sockets: [socket('upper', [0, 0.035, 0.020], [0, 0, 1], 'power', 0.03, ['socket', 'visual-appliance']), socket('lower', [0, -0.035, 0.020], [0, 0, 1], 'power', 0.03, ['socket', 'visual-appliance'])], notes: ['Generic visual receptacle. No household electrical rating or wiring prescription is represented.'] };
}

function flangeWithHole(width: number, height: number, radius: number, depth: number, lod: LODLevel) {
  const shape = new THREE.Shape();
  const x = width / 2, y = height / 2, corner = 0.008;
  shape.moveTo(-x + corner, -y); shape.lineTo(x - corner, -y); shape.quadraticCurveTo(x, -y, x, -y + corner);
  shape.lineTo(x, y - corner); shape.quadraticCurveTo(x, y, x - corner, y); shape.lineTo(-x + corner, y); shape.quadraticCurveTo(-x, y, -x, y - corner); shape.lineTo(-x, -y + corner); shape.quadraticCurveTo(-x, -y, -x + corner, -y);
  const hole = new THREE.Path(); hole.absarc(0, 0, radius, 0, Math.PI * 2, true); shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: lod === 0, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 1, steps: 1, curveSegments: [32, 20, 12][lod] });
}

export function buildExhaustSleeve(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.exhaustSleeve.id;
  mesh(root, flangeWithHole(0.16, 0.16, 0.047, 0.005, ctx.lod), ctx.mats.brushed, 'exhaust_mounting_flange');
  straightPipe(root, [0, 0, 0.002], [0, 0, 0.11], 0.05, ctx.mats.brushed, 'exhaust_wall_sleeve', ctx.lod, 0.0025);
  if (ctx.lod < 2) for (const x of [-0.065, 0.065]) for (const y of [-0.065, 0.065]) screw(root, [x, y, 0.0065], ctx, `exhaust_flange_fixing_${x}_${y}`);
  const clamp = buildClamp(ctx).root; clamp.name = 'sleeve_removable_clamp'; clamp.position.z = 0.09; root.add(clamp);
  return { root, sockets: [socket('exhaust', [0, 0, 0.11], [0, 0, 1], 'exhaust', 0.10, ['receiver', 'clamped']), socket('wallPassage', [0, 0, 0], [0, 0, -1], 'exhaust', 0.10, ['wall'])], notes: ['Sleeve requires a deliberate 0.10 m wall penetration in the host room.'] };
}

export function buildClamp(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.clamp.id;
  straightPipe(root, [0, 0, -0.006], [0, 0, 0.006], 0.0535, ctx.mats.steel, 'duct_band', ctx.lod, 0.0016);
  box(root, [0.014, 0.010, 0.014], [0.045, 0.032, 0], ctx.mats.brushed, 'clamp_worm_housing', 0.001, ctx.lod);
  cylinder(root, 0.004, 0.019, [0.046, 0.032, 0], [0, 0, 1], ctx.mats.steel, 'clamp_adjustment_screw', 8);
  if (!ctx.lod) {
    const slots: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * 0.65 + i * 0.08;
      slots.push(new THREE.BoxGeometry(0.0008, 0.004, 0.008).rotateZ(a).translate(Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0));
    }
    const merged = mergeGeometries(slots, false);
    if (merged) mesh(root, merged, ctx.mats.charcoal, 'clamp_adjustment_slots');
    slots.forEach(g => g.dispose());
  }
  return { root, sockets: [], notes: ['Clamp mounting origin is its center; its bore follows local Z.'] };
}

export function buildSinkValves(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.sinkValves.id;
  for (const [x, hot] of [[-0.085, true], [0.085, false]] as [number, boolean][]) {
    const name = hot ? 'hot' : 'cold';
    cylinder(root, 0.026, 0.006, [x, 0, 0.003], [0, 0, 1], ctx.mats.chrome, `${name}_escutcheon`, ctx.lod === 2 ? 16 : 32);
    straightPipe(root, [x, 0, 0.007], [x, 0, 0.057], 0.010, ctx.mats.brass, `${name}_supply_stub`, ctx.lod);
    cylinder(root, 0.012, 0.024, [x, 0, 0.054], [0, 1, 0], ctx.mats.brass, `${name}_angle_valve_body`, 16);
    straightPipe(root, [x, 0.007, 0.054], [x, 0.032, 0.054], 0.0105, ctx.mats.brass, `${name}_upward_outlet`, ctx.lod);
    cylinder(root, 0.013, 0.011, [x, 0.021, 0.054], [0, 1, 0], ctx.mats.brass, `${name}_compression_nut`, 6);
    box(root, [0.043, 0.011, 0.016], [x, -0.017, 0.065], hot ? ctx.mats.hot : ctx.mats.cold, `${name}_handle`, 0.004, ctx.lod);
  }
  return { root, sockets: [socket('hot', [-0.085, 0.032, 0.054], [0, 1, 0], 'water', 0.021, ['hot', 'source', 'threaded']), socket('cold', [0.085, 0.032, 0.054], [0, 1, 0], 'water', 0.021, ['cold', 'source', 'threaded'])] };
}

export function buildDrainConnector(ctx: BuildContext): BuiltAsset {
  const root = new THREE.Group(); root.name = CONNECTION_MODULES.drainConnector.id;
  straightPipe(root, [0, 0, 0], [0, 0, 0.10], 0.021, ctx.mats.pvc, 'wall_drain_stub', ctx.lod, 0.003);
  straightPipe(root, [0, 0, 0.004], [0, 0, 0.01], 0.045, ctx.mats.chrome, 'wall_drain_escutcheon', ctx.lod, 0.024);
  straightPipe(root, [0, 0, 0.067], [0, 0, 0.090], 0.027, ctx.mats.pvc, 'wall_drain_union', ctx.lod, 0.008);
  return { root, sockets: [socket('drain', [0, 0, 0.10], [0, 0, 1], 'drain', 0.038, ['receiver', 'rigid']), socket('wallPassage', [0, 0, 0], [0, 0, -1], 'drain', 0.038, ['wall'])] };
}

function validatePoints(points: Vec3[]) {
  if (points.length < 2 || points.some(p => p.length !== 3 || p.some(n => !Number.isFinite(n)))) throw new Error('A route needs at least two finite 3D waypoints.');
  if (points.every(p => new THREE.Vector3(...p).distanceToSquared(new THREE.Vector3(...points[0])) < 1e-10)) throw new Error('Route endpoints must describe a nonzero path.');
  for (let i = 1; i < points.length; i++) if (new THREE.Vector3(...points[i]).distanceToSquared(new THREE.Vector3(...points[i - 1])) < 1e-12) throw new Error('Adjacent route waypoints must be distinct.');
}

/** Returns warning strings; the caller may reject a route or move its explicit waypoints. */
export function inspectBendRadius(points: Vec3[], minRadius: number): string[] {
  validatePoints(points);
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  let minimum = Infinity;
  for (let i = 1; i < 128; i++) {
    const a = curve.getPointAt((i - 1) / 128), b = curve.getPointAt(i / 128), c = curve.getPointAt((i + 1) / 128);
    const ab = b.clone().sub(a), bc = c.clone().sub(b), ac = c.clone().sub(a);
    const cross = ab.clone().cross(ac).length();
    if (cross > 1e-10) minimum = Math.min(minimum, ab.length() * bc.length() * ac.length() / (2 * cross));
  }
  return minimum < minRadius ? [`Minimum sampled bend radius ${minimum.toFixed(3)} m is below the ${minRadius.toFixed(3)} m route setting.`] : [];
}

export function assertCompatible(a: SocketDef, b: SocketDef, family: RouteFamily): void {
  if (a.id === b.id && a === b) throw new Error('A connection cannot join a socket to itself.');
  if (![a.diameter, b.diameter].every(d => Number.isFinite(d) && d > 0)) throw new Error('Connector diameters must be finite positive meters.');
  const profile = family.startsWith('supply') ? 'water' : family === 'rigid' ? 'drain' : family;
  if (a.profile !== profile || b.profile !== profile) throw new Error(`Incompatible ${family} route: ${a.profile} cannot connect to ${b.profile}.`);
  if (family.startsWith('supply')) {
    const temperature = family === 'supply-hot' ? 'hot' : 'cold';
    const other = temperature === 'hot' ? 'cold' : 'hot';
    if (a.tags.includes(other) || b.tags.includes(other)) throw new Error(`The ${temperature} supply cannot connect to a ${other} fitting.`);
  }
  const standpipe = family === 'drain' && (a.tags.includes('standpipe') || b.tags.includes('standpipe'));
  if (!standpipe && profile !== 'power') {
    const ratio = Math.max(a.diameter, b.diameter) / Math.min(a.diameter, b.diameter);
    if (ratio > 1.65) throw new Error('Connector diameters require an explicit reducing adapter.');
  }
}

function freeGeometry(root: THREE.Group) {
  const found = new Set<THREE.BufferGeometry>();
  root.traverse(o => { if (o instanceof THREE.Mesh && !found.has(o.geometry)) { found.add(o.geometry); o.geometry.dispose(); } });
  root.clear();
}

function makeRouteVisual(definition: RouteDefinition, mats: Materials): THREE.Group {
  const { family, radius, lod } = definition;
  const points = definition.points.map(p => new THREE.Vector3(...p));
  const curve = points.length === 2 ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const length = curve.getLength();
  const root = new THREE.Group(); root.name = `${definition.id}_geometry`;
  const isSupply = family.startsWith('supply');
  const corrugations = family === 'exhaust' ? Math.max(2, Math.round(length / 0.012)) : family === 'drain' ? Math.max(2, Math.round(length / 0.009)) : 0;
  const segments = Math.min(280, Math.max(points.length * [10, 6, 3][lod], Math.ceil(corrugations * [3, 1.5, 0][lod]), 8));
  const radial = [12, 8, 6][lod];
  const mat = family === 'power' ? mats.rubber : family === 'drain' ? mats.charcoal : family === 'rigid' ? mats.pvc : mats.brushed;
  mesh(root, sweptShell(curve, radius, segments, radial, Math.min(radius * 0.25, family === 'exhaust' ? 0.001 : 0.002), lod < 2 ? corrugations : 0), mat, `${family}_hollow_sheath`);
  if (isSupply && lod === 0) {
    const sections = Math.min(280, Math.max(48, Math.round(length / 0.004)));
    const frames = curve.computeFrenetFrames(sections, false);
    const wires: THREE.BufferGeometry[] = [];
    const turns = length / 0.019;
    for (const handedness of [-1, 1]) {
      const wirePoints: THREE.Vector3[] = [];
      for (let i = 0; i <= sections; i++) {
        const t = i / sections, angle = handedness * t * turns * Math.PI * 2;
        wirePoints.push(curve.getPointAt(t).addScaledVector(frames.normals[i], Math.cos(angle) * (radius + 0.0003)).addScaledVector(frames.binormals[i], Math.sin(angle) * (radius + 0.0003)));
      }
      wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints), sections, 0.00042, 3, false));
    }
    const merged = mergeGeometries(wires, false);
    if (merged) mesh(root, merged, mats.steel, 'crossed_braid_threads');
    wires.forEach(g => g.dispose());
  }
  for (const end of [0, 1]) {
    const p = curve.getPointAt(end), tangent = curve.getTangentAt(end).normalize();
    if (isSupply) {
      const q = new THREE.Quaternion().setFromUnitVectors(Y, tangent);
      const nut = mesh(root, new THREE.CylinderGeometry(0.014, 0.014, 0.020, 6, 1, true), mats.chrome, `${end ? 'end' : 'start'}_hex_coupling`);
      nut.position.copy(p).addScaledVector(tangent, end ? -0.009 : 0.009); nut.quaternion.copy(q);
      const ringStart = p.clone().addScaledVector(tangent, end ? -0.021 : 0.015), ringEnd = ringStart.clone().addScaledVector(tangent, 0.006);
      straightPipe(root, ringStart.toArray(), ringEnd.toArray(), 0.009, family === 'supply-hot' ? mats.hot : mats.cold, `${end ? 'end' : 'start'}_temperature_band`, lod, 0.002);
    } else if (family === 'exhaust') {
      const clamp = buildClamp({ lod, mats, seed: 0, wear: 0 }).root;
      clamp.name = `${end ? 'end' : 'start'}_duct_clamp`;
      clamp.position.copy(p).addScaledVector(tangent, end ? -0.014 : 0.014);
      clamp.quaternion.setFromUnitVectors(Z, tangent);
      root.add(clamp);
    } else if (family === 'power') {
      const plug = box(root, [0.025, 0.028, 0.035], [0, 0, 0], mats.rubber, `${end ? 'end' : 'start'}_power_connector`, 0.005, lod);
      plug.position.copy(p).addScaledVector(tangent, end ? -0.010 : 0.010); plug.quaternion.setFromUnitVectors(Z, tangent);
    } else if (family === 'drain' && end === 0) {
      const start = p.clone().addScaledVector(tangent, 0.005), stop = p.clone().addScaledVector(tangent, 0.024);
      straightPipe(root, start.toArray(), stop.toArray(), radius + 0.003, mats.rubber, 'drain_machine_cuff', lod, 0.004);
    }
  }
  root.userData.routeWarnings = inspectBendRadius(definition.points, definition.minBendRadius);
  return root;
}

export function createRoute(options: RouteOptions): RouteInstance {
  validatePoints(options.points);
  const radius = options.radius ?? DEFAULT_RADIUS[options.family];
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('Route radius must be a positive finite number.');
  const root = new THREE.Group(); root.name = options.id;
  const definition: RouteDefinition = { id: options.id, family: options.family, points: options.points.map(p => [...p]), radius, lod: options.lod ?? 0, coordinateSpace: 'route-local', minBendRadius: options.minBendRadius ?? DEFAULT_BEND[options.family] };
  let released = false;
  function build() { root.add(makeRouteVisual(definition, options.mats)); root.userData.route = JSON.parse(JSON.stringify(definition)); }
  build();
  return {
    root, definition,
    release() { if (released) return; released = true; freeGeometry(root); root.removeFromParent(); },
    rebuild(points, lod = definition.lod) {
      if (released) throw new Error('Cannot rebuild a released route.');
      validatePoints(points);
      if (![0, 1, 2].includes(lod)) throw new Error('LOD must be 0, 1, or 2.');
      if (lod === definition.lod && JSON.stringify(points) === JSON.stringify(definition.points)) return;
      freeGeometry(root); definition.points = points.map(p => [...p]); definition.lod = lod; build();
    },
  };
}

function sampleRoute(ctx: BuildContext, id: string, family: RouteFamily, points: Vec3[]): BuiltAsset {
  const route = createRoute({ id, family, points, mats: ctx.mats, lod: ctx.lod });
  const startDirection = new THREE.Vector3(...points[0]).sub(new THREE.Vector3(...points[1])).normalize().toArray();
  const endDirection = new THREE.Vector3(...points[points.length - 1]).sub(new THREE.Vector3(...points[points.length - 2])).normalize().toArray();
  const profile: SocketDef['profile'] = family.startsWith('supply') ? 'water' : family === 'rigid' ? 'drain' : family as 'drain' | 'power' | 'exhaust';
  const diameter = family.startsWith('supply') ? 0.021 : route.definition.radius * 2;
  const tags = family.startsWith('supply') ? [family.endsWith('hot') ? 'hot' : 'cold', 'threaded'] : family === 'rigid' ? ['rigid'] : ['hose'];
  return { root: route.root, sockets: [socket('start', [...points[0]], startDirection, profile, diameter, tags), socket('end', [...points[points.length - 1]], endDirection, profile, diameter, tags)], notes: ['Waypoints use route-local meters. This catalog route is a chosen display arrangement; connected prefab routes use their actual socket endpoints.'] };
}
export function buildSupplyHose(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_BraidedSupplyHose', 'supply-cold', [[-0.28, 0.08, 0], [-0.14, 0.12, -0.01], [0.12, 0.12, 0.01], [0.28, 0.08, 0]]);
}
export function buildHotSupplyHose(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_BraidedHotSupplyHose', 'supply-hot', [[-0.28, 0.08, 0], [-0.14, 0.12, -0.01], [0.12, 0.12, 0.01], [0.28, 0.08, 0]]);
}
export function buildDrainHose(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_CorrugatedDrainHose', 'drain', [[-0.29, 0.05, 0], [-0.18, 0.15, 0], [0.07, 0.18, 0], [0.22, 0.13, 0], [0.24, 0.05, 0]]);
}
export function buildExhaustDuct(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_SemiRigidExhaustDuct', 'exhaust', [[-0.28, 0.07, 0], [-0.1, 0.10, 0], [0.10, 0.10, 0], [0.28, 0.07, 0]]);
}
export function buildPowerLead(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_PowerLead', 'power', [[-0.28, 0.04, 0], [-0.14, 0.08, 0], [0.10, 0.08, 0], [0.28, 0.04, 0]]);
}
export function buildRigidPipe(ctx: BuildContext): BuiltAsset {
  return sampleRoute(ctx, 'LU_RigidDrainPipe', 'rigid', [[-0.20, 0.28, 0], [-0.20, 0.10, 0], [-0.17, 0.04, 0], [-0.10, 0.025, 0], [0.10, 0.025, 0], [0.19, 0.08, 0], [0.20, 0.19, 0]]);
}
