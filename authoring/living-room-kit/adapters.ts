import { Matrix4, Quaternion, Vector3 } from 'three';
import type { AssetInstance, ColliderDescriptor, Quat, SocketDescriptor, Vec3 } from './types';

export type ColliderRole = ColliderDescriptor['role'];
/** Column-major, matching Three.js Matrix4.toArray(). */
export type MatrixData = [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
];

interface WorldTransform {
  position: Vec3;
  orientation: Quat;
  /** Exact affine transform. Quaternion decomposition alone cannot represent shear. */
  matrix: MatrixData;
  hasShear: boolean;
  mirrored: boolean;
}

export interface WorldSocketDescriptor extends Omit<SocketDescriptor, 'position' | 'orientation'>, WorldTransform {
  /** Stable, instance-scoped key. The original local socket id remains in id. */
  key: string;
  assetId: string;
  instanceId: string;
  scale: Vec3;
}

export interface WorldColliderDescriptor extends Omit<ColliderDescriptor, 'position' | 'orientation' | 'size' | 'owner'>, WorldTransform {
  /** Stable, instance-scoped backend key. The original local collider id remains in id. */
  key: string;
  assetId: string;
  instanceId: string;
  /** World-axis lengths of the oriented primitive, in local X/Y/Z order. */
  size: Vec3;
}

export interface ColliderBackend {
  /** Create or update by descriptor.key. The host owns the resulting physics/nav/picking object. */
  upsert(descriptor: WorldColliderDescriptor): void;
  remove(key: string): void;
  /** Set only if upsert consumes the complete matrix, including nonorthogonal axes. */
  supportsAffineTransforms?: boolean;
}

export interface ColliderBindingOptions {
  /** Default: physical only. Selection/navigation proxies never become bodies implicitly. */
  roles?: readonly ColliderRole[];
}

export interface ColliderBinding {
  /** Explicit first registration; call again after an asset moves or its semantic state changes. */
  sync(): void;
  /** Removes backend entries only; does not release the source asset or shared resources. */
  release(): void;
}

const scopedKey = (instanceId: string, localId: string) => `${encodeURIComponent(instanceId)}/${encodeURIComponent(localId)}`;

function transformData(matrix: Matrix4): WorldTransform & { scale: Vec3 } {
  const e = matrix.elements;
  if (!e.every(Number.isFinite)) throw new Error('Cannot resolve a non-finite asset transform.');
  const x = new Vector3(e[0], e[1], e[2]);
  const y = new Vector3(e[4], e[5], e[6]);
  const z = new Vector3(e[8], e[9], e[10]);
  if (Math.min(x.length(), y.length(), z.length()) < 1e-10) throw new Error('Cannot resolve a singular asset transform.');
  x.normalize(); y.normalize(); z.normalize();
  const hasShear = Math.max(Math.abs(x.dot(y)), Math.abs(x.dot(z)), Math.abs(y.dot(z))) > 1e-6;
  const position = new Vector3(), rotation = new Quaternion(), scale = new Vector3();
  matrix.decompose(position, rotation, scale);
  return {
    position: position.toArray() as Vec3,
    orientation: rotation.normalize().toArray() as Quat,
    scale: scale.toArray() as Vec3,
    matrix: matrix.toArray() as MatrixData,
    hasShear,
    mirrored: matrix.determinant() < 0,
  };
}

function socketToWorld(instance: AssetInstance, socket: SocketDescriptor): WorldSocketDescriptor {
  const local = new Matrix4().compose(new Vector3(...socket.position), new Quaternion(...socket.orientation), new Vector3(1, 1, 1));
  const transform = transformData(new Matrix4().multiplyMatrices(instance.root.matrixWorld, local));
  return {
    ...socket,
    accepts: [...socket.accepts],
    ...transform,
    key: scopedKey(instance.instanceId, socket.id),
    assetId: instance.assetId,
    instanceId: instance.instanceId,
    surface: socket.surface ? {
      width: socket.surface.width * Math.abs(transform.scale[0]),
      depth: socket.surface.depth * Math.abs(transform.scale[2]),
    } : undefined,
  };
}

/** Mount transforms use the stable root and remain independent of render LOD/explosion. */
export function getWorldSockets(instance: AssetInstance): WorldSocketDescriptor[] {
  instance.root.updateWorldMatrix(true, false);
  return instance.sockets.map(socket => socketToWorld(instance, socket));
}

export function getWorldSocket(instance: AssetInstance, socketId: string): WorldSocketDescriptor {
  const socket = instance.sockets.find(candidate => candidate.id === socketId);
  if (!socket) throw new Error(`Unknown socket ${socketId} on ${instance.instanceId}.`);
  instance.root.updateWorldMatrix(true, false);
  return socketToWorld(instance, socket);
}

/**
 * Resolve every requested proxy into world coordinates. getColliders() already resolved
 * moving owners into asset-root space, so hinge transforms are applied exactly once.
 * A collider matrix maps a centered unit box/cylinder into the full world primitive.
 */
export function getWorldColliders(instance: AssetInstance, roles?: readonly ColliderRole[]): WorldColliderDescriptor[] {
  const filter = roles ? new Set(roles) : undefined;
  const resolved = instance.getColliders();
  instance.root.updateWorldMatrix(true, false);
  return resolved.filter(collider => !filter || filter.has(collider.role)).map(collider => {
    if (collider.owner) throw new Error(`Unresolved collider owner ${collider.owner} on ${instance.instanceId}/${collider.id}.`);
    const local = new Matrix4().compose(new Vector3(...collider.position), new Quaternion(...(collider.orientation ?? [0, 0, 0, 1])), new Vector3(...collider.size));
    const transform = transformData(new Matrix4().multiplyMatrices(instance.root.matrixWorld, local));
    const { scale, ...world } = transform;
    return {
      id: collider.id, shape: collider.shape, role: collider.role,
      key: scopedKey(instance.instanceId, collider.id),
      assetId: instance.assetId, instanceId: instance.instanceId,
      ...world,
      size: scale.map(Math.abs) as Vec3,
    };
  });
}

/**
 * Optional bridge with explicit host ownership. Creation has no backend side effects;
 * sync() registers proxies and updates only changed descriptors. Release the binding
 * before releasing the source instance. No instance methods or lifecycle hooks are patched.
 */
export function createColliderBinding(instance: AssetInstance, backend: ColliderBackend, options: ColliderBindingOptions = {}): ColliderBinding {
  const roles = [...(options.roles ?? ['physical'])] as ColliderRole[];
  const registered = new Map<string, string>();
  let released = false;
  return {
    sync() {
      if (released) throw new Error('Cannot sync a released collider binding.');
      const descriptors = getWorldColliders(instance, roles);
      // Validate the complete update before making changes to the host backend.
      for (const descriptor of descriptors) {
        if (descriptor.hasShear && !backend.supportsAffineTransforms) {
          throw new Error(`Collider ${descriptor.key} has shear. Keep the asset/ancestors uniformly scaled, or provide an affine-capable backend.`);
        }
      }
      const live = new Set(descriptors.map(descriptor => descriptor.key));
      for (const key of registered.keys()) if (!live.has(key)) { backend.remove(key); registered.delete(key); }
      for (const descriptor of descriptors) {
        const signature = JSON.stringify(descriptor);
        if (registered.get(descriptor.key) !== signature) {
          backend.upsert(descriptor);
          registered.set(descriptor.key, signature);
        }
      }
    },
    release() {
      if (released) return;
      for (const key of registered.keys()) { backend.remove(key); registered.delete(key); }
      released = true;
    },
  };
}
