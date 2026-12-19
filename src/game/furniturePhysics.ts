import { CATALOG_ITEMS } from '../data/catalog';
import { PlacedRoomItem, UpgradeSlot } from '../types/game';

export interface FurnitureAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export interface FurnitureBodyMeta {
  massKg: number;
  width: number;
  height: number;
  depth: number;
  rotatableTilt?: boolean;
}

export interface FurnitureBodyState extends PlacedRoomItem {
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotZ: number;
  mass: number;
  width: number;
  height: number;
  depth: number;
  settled: boolean;
}

export const ROOM_FLOOR_BOUNDS = {
  minX: -5.32,
  maxX: 5.32,
  minZ: -3.82,
  maxZ: 6.72,
  ceilingY: 3.18,
};

/** Fixed architectural colliders in the starter apartment (desk, bed, divider walls, bathroom/kitchen counters). */
export const APARTMENT_STATIC_COLLIDERS: FurnitureAABB[] = [
  { minX: -4.2, maxX: -1.7, minZ: -3.8, maxZ: -2.45, maxY: 0.78 }, // Gaming desk
  { minX: 2.15, maxX: 4.35, minZ: -3.8, maxZ: -1.45, maxY: 0.65 }, // Bed
  { minX: -5.3, maxX: -1.65, minZ: 5.55, maxZ: 6.8, maxY: 2.1 }, // Kitchen counter
  { minX: 1.55, maxX: 5.3, minZ: 4.65, maxZ: 6.8, maxY: 2.2 }, // Bathroom wall & fixtures
];

const DEFAULT_SLOT_META: Record<UpgradeSlot, FurnitureBodyMeta> = {
  pc: { massKg: 14, width: 0.28, height: 0.52, depth: 0.5 },
  monitor: { massKg: 7.5, width: 0.72, height: 0.48, depth: 0.24 },
  keyboard: { massKg: 1.4, width: 0.46, height: 0.06, depth: 0.18 },
  mouse: { massKg: 0.25, width: 0.1, height: 0.05, depth: 0.14 },
  mousepad: { massKg: 0.6, width: 0.85, height: 0.02, depth: 0.4 },
  mic: { massKg: 1.8, width: 0.24, height: 0.42, depth: 0.24 },
  camera: { massKg: 1.5, width: 0.26, height: 0.34, depth: 0.22 },
  headset: { massKg: 0.7, width: 0.24, height: 0.34, depth: 0.22 },
  speakers: { massKg: 5.5, width: 0.48, height: 0.32, depth: 0.26 },
  controller: { massKg: 0.5, width: 0.2, height: 0.1, depth: 0.16 },
  desk: { massKg: 38, width: 1.65, height: 0.78, depth: 0.82 },
  chair: { massKg: 21, width: 0.68, height: 1.24, depth: 0.68 },
  bed: { massKg: 52, width: 1.85, height: 0.96, depth: 2.05 },
  sofa: { massKg: 46, width: 1.82, height: 0.84, depth: 0.88 },
  cabinet: { massKg: 34, width: 0.96, height: 1.65, depth: 0.52 },
  shelf: { massKg: 18, width: 1.0, height: 1.35, depth: 0.36 },
  plant: { massKg: 9, width: 0.45, height: 0.95, depth: 0.45 },
  painting: { massKg: 4, width: 0.9, height: 0.65, depth: 0.08, rotatableTilt: true },
  poster: { massKg: 1.2, width: 0.75, height: 0.95, depth: 0.05 },
  decor: { massKg: 6.5, width: 0.55, height: 0.65, depth: 0.35, rotatableTilt: true },
  lighting: { massKg: 5, width: 0.42, height: 1.55, depth: 0.42 },
  curtains: { massKg: 6, width: 1.4, height: 1.85, depth: 0.18 },
  carpet: { massKg: 8, width: 2.2, height: 0.04, depth: 1.6 },
  wall: { massKg: 20, width: 1.2, height: 1.2, depth: 0.1 },
  floor: { massKg: 20, width: 1.2, height: 0.06, depth: 1.2 },
  ceiling: { massKg: 12, width: 1.0, height: 0.18, depth: 1.0 },
  kitchen: { massKg: 48, width: 1.1, height: 1.05, depth: 0.72 },
  bathroom: { massKg: 44, width: 1.45, height: 0.68, depth: 0.85 },
  water_cooler: { massKg: 17, width: 0.42, height: 1.18, depth: 0.42 },
  green_screen: { massKg: 8.5, width: 1.65, height: 1.95, depth: 0.34, rotatableTilt: true },
  bathtub: { massKg: 55, width: 1.55, height: 0.62, depth: 0.82 },
  oven: { massKg: 42, width: 0.78, height: 0.92, depth: 0.68 },
  sink: { massKg: 24, width: 0.82, height: 0.88, depth: 0.56 },
  mirror: { massKg: 7.5, width: 0.76, height: 0.95, depth: 0.08 },
  ceiling_light: { massKg: 4.5, width: 0.62, height: 0.28, depth: 0.62 },
  floor_lamp: { massKg: 6.5, width: 0.38, height: 1.62, depth: 0.38 },
  window: { massKg: 16, width: 1.35, height: 1.15, depth: 0.14 },
  wardrobe: { massKg: 54, width: 1.24, height: 1.95, depth: 0.62 },
  storage_unit: { massKg: 30, width: 1.15, height: 1.55, depth: 0.46 },
};

export function getFurnitureMeta(itemId: string): FurnitureBodyMeta {
  const item = CATALOG_ITEMS.find((c) => c.id === itemId);
  if (!item) return { massKg: 12, width: 0.6, height: 0.6, depth: 0.6 };
  const base = DEFAULT_SLOT_META[item.slot] ?? { massKg: 12, width: 0.6, height: 0.6, depth: 0.6 };
  const v = (item.variant || item.id).toLowerCase();
  // Refine dimensions/mass for specialized sub-variants
  if (v.includes('triple') || v.includes('superwide') || v.includes('l_shape')) {
    return { ...base, massKg: base.massKg * 1.25, width: base.width * 1.35 };
  }
  if (v.includes('mini')) {
    return { ...base, massKg: base.massKg * 0.72, width: base.width * 0.82, height: base.height * 0.82 };
  }
  return base;
}

/**
 * Heavier furniture/equipment noticeably slows carrying speed down to a comfortable floor (0.48x - 0.98x).
 */
export function computeCarrySpeedMultiplier(massKg: number): number {
  const clamped = Math.max(0.5, Math.min(70, massKg));
  return Math.max(0.48, Math.min(0.98, 1.0 - clamped * 0.0085));
}

export function createFurnitureBody(item: PlacedRoomItem, initialVel?: { vx?: number; vy?: number; vz?: number }): FurnitureBodyState {
  const meta = getFurnitureMeta(item.itemId);
  return {
    ...item,
    vx: initialVel?.vx ?? 0,
    vy: initialVel?.vy ?? 0,
    vz: initialVel?.vz ?? 0,
    rotX: item.rotX ?? 0,
    rotZ: item.rotZ ?? 0,
    mass: item.mass ?? meta.massKg,
    width: item.width ?? meta.width,
    height: item.height ?? meta.height,
    depth: item.depth ?? meta.depth,
    settled: item.settled ?? item.y <= 0.005,
  };
}

/** Checks if placing an item at (x, z) with given rotated extents collides with walls or static room furniture. */
export function validateFurniturePlacement(
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  colliders: FurnitureAABB[] = APARTMENT_STATIC_COLLIDERS,
): { valid: boolean; clampedX: number; clampedZ: number; reason?: 'wall' | 'obstacle' } {
  const minX = ROOM_FLOOR_BOUNDS.minX + halfW;
  const maxX = ROOM_FLOOR_BOUNDS.maxX - halfW;
  const minZ = ROOM_FLOOR_BOUNDS.minZ + halfD;
  const maxZ = ROOM_FLOOR_BOUNDS.maxZ - halfD;
  const clampedX = Math.max(minX, Math.min(maxX, x));
  const clampedZ = Math.max(minZ, Math.min(maxZ, z));
  const hitWall = Math.abs(clampedX - x) > 0.04 || Math.abs(clampedZ - z) > 0.04;

  for (const c of colliders) {
    if (
      clampedX + halfW > c.minX + 0.04 &&
      clampedX - halfW < c.maxX - 0.04 &&
      clampedZ + halfD > c.minZ + 0.04 &&
      clampedZ - halfD < c.maxZ - 0.04
    ) {
      return { valid: false, clampedX, clampedZ, reason: 'obstacle' };
    }
  }

  return hitWall
    ? { valid: false, clampedX, clampedZ, reason: 'wall' }
    : { valid: true, clampedX, clampedZ };
}

/**
 * Pure rigid-body drop & collision settlement step.
 * Simulates gravity (-18 m/s²), wall clamping, floor bounce damping, friction slide,
 * and automatic tilt leveling until settled on floor (or resting on top of desk if dropped above desk).
 */
export function stepFurnitureBody(
  body: FurnitureBodyState,
  dtSec: number,
  colliders: FurnitureAABB[] = APARTMENT_STATIC_COLLIDERS,
): FurnitureBodyState {
  if (body.settled) return body;
  const dt = Math.min(Math.max(dtSec, 0), 0.05);
  if (dt <= 0) return body;

  const cosR = Math.abs(Math.cos(body.rotY));
  const sinR = Math.abs(Math.sin(body.rotY));
  const halfW = (body.width * cosR + body.depth * sinR) * 0.5;
  const halfD = (body.width * sinR + body.depth * cosR) * 0.5;

  let x = body.x + body.vx * dt;
  let z = body.z + body.vz * dt;
  let vx = body.vx;
  let vz = body.vz;
  let vy = body.vy - 18.0 * dt;
  let y = body.y + vy * dt;

  // Check if item is resting over a flat collider surface (like desk) or the main floor
  let supportY = 0;
  for (const c of colliders) {
    const insideXZ =
      x + halfW * 0.6 > c.minX &&
      x - halfW * 0.6 < c.maxX &&
      z + halfD * 0.6 > c.minZ &&
      z - halfD * 0.6 < c.maxZ;
    if (insideXZ && c.maxY !== undefined && body.y >= c.maxY - 0.12 && c.maxY < 1.2) {
      supportY = Math.max(supportY, c.maxY);
    } else if (insideXZ && y < (c.maxY ?? 1.0) - 0.15) {
      // Horizontal pushout against tall obstacles
      const pushLeft = c.minX - (x + halfW);
      const pushRight = c.maxX - (x - halfW);
      const pushBack = c.minZ - (z + halfD);
      const pushFront = c.maxZ - (z - halfD);
      const candidates = [
        { dx: pushLeft, dz: 0, dist: Math.abs(pushLeft) },
        { dx: pushRight, dz: 0, dist: Math.abs(pushRight) },
        { dx: 0, dz: pushBack, dist: Math.abs(pushBack) },
        { dx: 0, dz: pushFront, dist: Math.abs(pushFront) },
      ].sort((a, b) => a.dist - b.dist);
      const best = candidates[0];
      x += best.dx;
      z += best.dz;
      if (best.dx !== 0) vx *= -0.25;
      if (best.dz !== 0) vz *= -0.25;
    }
  }

  // Clamp strictly inside apartment walls
  const minX = ROOM_FLOOR_BOUNDS.minX + halfW;
  const maxX = ROOM_FLOOR_BOUNDS.maxX - halfW;
  const minZ = ROOM_FLOOR_BOUNDS.minZ + halfD;
  const maxZ = ROOM_FLOOR_BOUNDS.maxZ - halfD;
  if (x < minX) {
    x = minX;
    vx = Math.abs(vx) * 0.2;
  } else if (x > maxX) {
    x = maxX;
    vx = -Math.abs(vx) * 0.2;
  }
  if (z < minZ) {
    z = minZ;
    vz = Math.abs(vz) * 0.2;
  } else if (z > maxZ) {
    z = maxZ;
    vz = -Math.abs(vz) * 0.2;
  }

  // Floor / support contact with small realistic bounce and friction
  const friction = Math.exp(-8.5 * dt);
  let rotX = body.rotX * Math.exp(-6.0 * dt);
  let rotZ = body.rotZ * Math.exp(-6.0 * dt);

  if (y <= supportY) {
    y = supportY;
    if (Math.abs(vy) > 1.4) {
      vy = -vy * 0.18;
    } else {
      vy = 0;
    }
    vx *= friction;
    vz *= friction;
  } else {
    vx *= Math.exp(-1.2 * dt);
    vz *= Math.exp(-1.2 * dt);
  }

  const speed = Math.hypot(vx, vy, vz);
  const settled = y <= supportY + 0.002 && speed < 0.04;
  if (settled) {
    vx = 0;
    vy = 0;
    vz = 0;
    rotX = 0;
    rotZ = 0;
    y = supportY;
  }

  return {
    ...body,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    rotX,
    rotZ,
    settled,
  };
}
