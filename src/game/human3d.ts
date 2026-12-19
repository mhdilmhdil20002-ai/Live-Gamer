import * as THREE from 'three';
import {
  BeardStyle,
  CharacterBottomStyle,
  CharacterCustomization,
  CharacterHairStyle,
  CharacterShoeStyle,
  CharacterSkinTexture,
  CharacterTopStyle,
} from '../types/game';

export type HumanActionState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'carry'
  | 'sit'
  | 'sleep'
  | 'eat'
  | 'drink'
  | 'shower'
  | 'swim'
  | 'wash';

export interface RealisticHumanRig {
  group: THREE.Group;
  headWorldY: number;
  shoulderWorldY: number;
  totalHeight: number;
  setActionState: (action: HumanActionState, speedNorm?: number, carryWeight?: number) => void;
  animate: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

interface RingDef {
  y: number;
  rx: number;
  rz: number;
  x?: number;
  z?: number;
  /** Flattens the front (+Z) or back (-Z) slightly for realistic chests/torsos */
  frontBoost?: number;
  backBoost?: number;
  /** Pushes corners out (0 = ellipse, 0.25 = softly squared jaw/shoulders) */
  squareness?: number;
}

function subdivideRings(rings: RingDef[], subSteps = 3): RingDef[] {
  if (rings.length < 3 || subSteps <= 1) return rings;
  const out: RingDef[] = [];
  const get = (i: number) => rings[Math.max(0, Math.min(rings.length - 1, i))];
  const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = get(i - 1);
    const r1 = get(i);
    const r2 = get(i + 1);
    const r3 = get(i + 2);
    for (let s = 0; s < subSteps; s++) {
      const t = s / subSteps;
      out.push({
        y: cr(r0.y, r1.y, r2.y, r3.y, t),
        rx: Math.max(0.002, cr(r0.rx, r1.rx, r2.rx, r3.rx, t)),
        rz: Math.max(0.002, cr(r0.rz, r1.rz, r2.rz, r3.rz, t)),
        x: cr(r0.x ?? 0, r1.x ?? 0, r2.x ?? 0, r3.x ?? 0, t),
        z: cr(r0.z ?? 0, r1.z ?? 0, r2.z ?? 0, r3.z ?? 0, t),
        frontBoost: cr(r0.frontBoost ?? 0, r1.frontBoost ?? 0, r2.frontBoost ?? 0, r3.frontBoost ?? 0, t),
        backBoost: cr(r0.backBoost ?? 0, r1.backBoost ?? 0, r2.backBoost ?? 0, r3.backBoost ?? 0, t),
        squareness: Math.max(0, cr(r0.squareness ?? 0, r1.squareness ?? 0, r2.squareness ?? 0, r3.squareness ?? 0, t)),
      });
    }
  }
  out.push(rings[rings.length - 1]);
  return out;
}

/**
 * Builds an organically lofted, Catmull-Rom smoothed, seam-welded BufferGeometry from rings.
 * Used across head/torso/limbs/garments so zero bare capsules, cylinders, or stepping appear.
 */
function buildLoftedGeometry(
  rawRings: RingDef[],
  radialSegments = 28,
  capBottom = true,
  capTop = true,
  smoothSteps = 2,
): THREE.BufferGeometry {
  const rings = smoothSteps > 1 && rawRings.length >= 3 ? subdivideRings(rawRings, smoothSteps) : rawRings;
  const numRings = rings.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < numRings; r++) {
    const ring = rings[r];
    const v = numRings > 1 ? r / (numRings - 1) : 0;
    const sq = ring.squareness ?? 0;
    const fb = ring.frontBoost ?? 0;
    const bb = ring.backBoost ?? 0;

    for (let c = 0; c < cols; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      let cx = Math.sin(theta);
      let cz = Math.cos(theta);

      if (sq > 0) {
        const s = 1 + sq * 0.2 * (Math.pow(Math.abs(cx), 2) * Math.pow(Math.abs(cz), 2) * 4 - 0.5);
        cx *= s;
        cz *= s;
      }

      let px = (ring.x ?? 0) + cx * ring.rx;
      let pz = (ring.z ?? 0) + cz * ring.rz;
      if (cz > 0 && fb !== 0) {
        pz += fb * cz * Math.pow(Math.cos(cx * Math.PI * 0.45), 2);
      } else if (cz < 0 && bb !== 0) {
        pz -= bb * Math.abs(cz);
      }

      positions.push(px, ring.y, pz);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < numRings - 1; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, e);
      indices.push(a, e, d);
    }
  }

  if (capBottom && rings.length > 0) {
    const bRing = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(bRing.x ?? 0, bRing.y, bRing.z ?? 0);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, c + 1, c);
    }
  }

  if (capTop && rings.length > 0) {
    const tRing = rings[numRings - 1];
    const base = (numRings - 1) * cols;
    const centerIdx = positions.length / 3;
    positions.push(tRing.x ?? 0, tRing.y, tRing.z ?? 0);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, base + c, base + c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals across u=0 and u=1 so zero vertical lighting seam shows down front/back
  const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  for (let r = 0; r < numRings; r++) {
    const i0 = r * cols;
    const i1 = r * cols + radialSegments;
    const nx = (normAttr.getX(i0) + normAttr.getX(i1)) * 0.5;
    const ny = (normAttr.getY(i0) + normAttr.getY(i1)) * 0.5;
    const nz = (normAttr.getZ(i0) + normAttr.getZ(i1)) * 0.5;
    const len = Math.hypot(nx, ny, nz) || 1;
    normAttr.setXYZ(i0, nx / len, ny / len, nz / len);
    normAttr.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  normAttr.needsUpdate = true;
  return geo;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shiftColorHex(hex: string, lumOffset: number, satBoost = 0): string {
  const c = new THREE.Color(hex || '#d8a684');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.l = clamp(hsl.l + lumOffset, 0.04, 0.96);
  hsl.s = clamp(hsl.s + satBoost, 0, 1);
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${c.getHexString()}`;
}

function createSkinTexture(
  skinHex: string,
  skinTexture: CharacterSkinTexture,
  freckles: CharacterCustomization['freckles'],
  blush: number,
  isFace: boolean,
): THREE.CanvasTexture {
  const size = isFace ? 512 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle subsurface warmth gradients
  const warmHex = shiftColorHex(skinHex, -0.04, 0.08);
  const lightHex = shiftColorHex(skinHex, 0.06, -0.02);

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.06, size * 0.5, size * 0.5, size * 0.58);
  grad.addColorStop(0, `${lightHex}33`);
  grad.addColorStop(0.65, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `${warmHex}44`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine pore/micro-skin variation
  const poreAlpha = skinTexture === 'smooth' ? 0.018 : 0.042;
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < (isFace ? 1800 : 700); i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.6 + rnd() * 1.6;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,240,230,${poreAlpha})` : `rgba(80,35,20,${poreAlpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face-specific blush / nose warmth / freckles / beauty mark
  // Note: lathe/lofted UVs wrap u=0/1 at +Z front or -Z back depending on angle.
  // We map front face directly around u=0.0 (and u=1.0 wrap) for our lofted head.
  if (isFace) {
    const drawAtFront = (uNorm: number, vNorm: number, fn: (x: number, y: number) => void) => {
      const y = (1 - vNorm) * size;
      fn(((uNorm + 1) % 1) * size, y);
      if (uNorm < 0.16) fn((uNorm + 1) * size, y);
      if (uNorm > 0.84) fn((uNorm - 1) * size, y);
    };

    const cheekAlpha = clamp(blush, 0, 1) * 0.34;
    if (cheekAlpha > 0.02) {
      for (const uPos of [0.11, 0.89]) {
        drawAtFront(uPos, 0.42, (x, y) => {
          const g = ctx.createRadialGradient(x, y, 2, x, y, size * 0.09);
          g.addColorStop(0, `rgba(224,95,95,${cheekAlpha})`);
          g.addColorStop(1, 'rgba(224,95,95,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, size * 0.09, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Subtle nose bridge warmth
      drawAtFront(0.0, 0.47, (x, y) => {
        const g = ctx.createRadialGradient(x, y, 2, x, y, size * 0.055);
        g.addColorStop(0, `rgba(218,100,90,${cheekAlpha * 0.55})`);
        g.addColorStop(1, 'rgba(218,100,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.055, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Soft eye socket / brow ambient shadow
    for (const uPos of [0.068, 0.932]) {
      drawAtFront(uPos, 0.54, (x, y) => {
        const g = ctx.createRadialGradient(x, y, 2, x, y, size * 0.055);
        g.addColorStop(0, 'rgba(72,38,24,0.16)');
        g.addColorStop(1, 'rgba(72,38,24,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.055, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Freckles across cheeks & nose
    if (skinTexture === 'freckled' || freckles === 'freckles') {
      const fColor = shiftColorHex(skinHex, -0.22, 0.08);
      for (let i = 0; i < 65; i++) {
        const uOffset = (rnd() - 0.5) * 0.24;
        const vPos = 0.4 + rnd() * 0.09;
        drawAtFront((uOffset + 1) % 1, vPos, (x, y) => {
          ctx.fillStyle = `${fColor}88`;
          ctx.beginPath();
          ctx.arc(x, y, 1.1 + rnd() * 1.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    if (freckles === 'beauty_mark') {
      drawAtFront(0.095, 0.36, (x, y) => {
        ctx.fillStyle = '#3b2419';
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createIrisTexture(eyeHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const outer = shiftColorHex(eyeHex, -0.18, 0.06);
  const inner = shiftColorHex(eyeHex, 0.14, 0.04);

  const grad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.49);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.65, eyeHex);
  grad.addColorStop(0.88, outer);
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? `${inner}55` : `${outer}66`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.16, cy + Math.sin(a) * size * 0.16);
    ctx.lineTo(cx + Math.cos(a) * size * 0.44, cy + Math.sin(a) * size * 0.44);
    ctx.stroke();
  }

  // Pupil
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.19, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top specular glint
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(cx - size * 0.13, cy - size * 0.14, size * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(cx + size * 0.15, cy + size * 0.11, size * 0.032, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFabricTexture(baseHex: string, kind: 'cotton' | 'denim' | 'knit' | 'hair'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const dark = shiftColorHex(baseHex, -0.08, 0.02);
  const light = shiftColorHex(baseHex, 0.07, -0.02);

  if (kind === 'hair') {
    for (let x = 0; x < size; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? `${light}50` : `${dark}55`;
      ctx.fillRect(x, 0, 1.5 + (x % 2), size);
    }
  } else if (kind === 'denim') {
    for (let i = -size; i < size * 2; i += 6) {
      ctx.strokeStyle = i % 12 === 0 ? `${light}32` : `${dark}42`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
  } else if (kind === 'knit') {
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        ctx.strokeStyle = (x + y) % 16 === 0 ? `${light}38` : `${dark}38`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.lineTo(x + 4, y);
        ctx.lineTo(x + 8, y + 4);
        ctx.stroke();
      }
    }
  } else {
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? `${light}1c` : `${dark}1a`;
      ctx.fillRect(0, y, size, 1.5);
    }
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? `${light}18` : `${dark}18`;
      ctx.fillRect(x, 0, 1.5, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'hair' ? 2 : 3, kind === 'hair' ? 1 : 3);
  tex.needsUpdate = true;
  return tex;
}

/** Builds a detailed anatomical hand with curved palm, 4 multi-phalanx fingers, and opposable thumb. */
function buildDetailedHand(
  side: 1 | -1,
  skinMat: THREE.Material,
  nailMat: THREE.Material,
  isFemale: boolean,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const hand = new THREE.Group();
  const s = isFemale ? 0.9 : 1.0;

  // Sculpted palm (flattened rounded wedge)
  const palmGeo = track(
    buildLoftedGeometry(
      [
        { y: 0, rx: 0.028 * s, rz: 0.017 * s, squareness: 0.2 }, // wrist
        { y: -0.025 * s, rx: 0.036 * s, rz: 0.017 * s, squareness: 0.26 },
        { y: -0.068 * s, rx: 0.041 * s, rz: 0.016 * s, squareness: 0.3 }, // knuckles
        { y: -0.08 * s, rx: 0.036 * s, rz: 0.012 * s, squareness: 0.2 },
      ],
      14,
      true,
      true,
    ),
  );
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  hand.add(palm);

  // Subtle dorsal knuckle pad
  const knuckleGeo = track(new THREE.BoxGeometry(0.068 * s, 0.011 * s, 0.012 * s));
  const knuckle = new THREE.Mesh(knuckleGeo, skinMat);
  knuckle.position.set(0, -0.072 * s, -0.008 * s);
  hand.add(knuckle);

  // 4 fingers (index, middle, ring, pinky) each with 3 phalanx segments + fingernail
  const fingerDefs = [
    { x: -0.027 * s * side, len: 0.069 * s, rad: 0.0082 * s, curl: 0.22 }, // index (inner)
    { x: -0.009 * s * side, len: 0.076 * s, rad: 0.0086 * s, curl: 0.26 }, // middle
    { x: 0.009 * s * side, len: 0.071 * s, rad: 0.008 * s, curl: 0.3 },   // ring
    { x: 0.026 * s * side, len: 0.056 * s, rad: 0.0068 * s, curl: 0.35 },  // pinky (outer)
  ];

  for (const f of fingerDefs) {
    const fBase = new THREE.Group();
    fBase.position.set(f.x, -0.076 * s, 0.002 * s);
    fBase.rotation.x = -f.curl;
    fBase.rotation.z = f.x * -1.4;

    const p1Len = f.len * 0.44;
    const p2Len = f.len * 0.31;
    const p3Len = f.len * 0.25;

    const p1Geo = track(
      buildLoftedGeometry(
        [
          { y: 0, rx: f.rad, rz: f.rad * 0.92 },
          { y: -p1Len, rx: f.rad * 0.88, rz: f.rad * 0.84 },
        ],
        8,
        true,
        true,
      ),
    );
    const p1 = new THREE.Mesh(p1Geo, skinMat);
    p1.castShadow = true;
    fBase.add(p1);

    const g2 = new THREE.Group();
    g2.position.set(0, -p1Len, 0);
    g2.rotation.x = -f.curl * 0.85;
    const p2Geo = track(
      buildLoftedGeometry(
        [
          { y: 0, rx: f.rad * 0.86, rz: f.rad * 0.82 },
          { y: -p2Len, rx: f.rad * 0.78, rz: f.rad * 0.74 },
        ],
        8,
        true,
        true,
      ),
    );
    const p2 = new THREE.Mesh(p2Geo, skinMat);
    g2.add(p2);

    const g3 = new THREE.Group();
    g3.position.set(0, -p2Len, 0);
    g3.rotation.x = -f.curl * 0.5;
    const p3Geo = track(
      buildLoftedGeometry(
        [
          { y: 0, rx: f.rad * 0.76, rz: f.rad * 0.72 },
          { y: -p3Len * 0.72, rx: f.rad * 0.64, rz: f.rad * 0.58 },
          { y: -p3Len, rx: f.rad * 0.32, rz: f.rad * 0.28 },
        ],
        8,
        true,
        true,
      ),
    );
    const p3 = new THREE.Mesh(p3Geo, skinMat);
    g3.add(p3);

    // Subtle fingernail on back of distal tip
    const nailGeo = track(new THREE.BoxGeometry(f.rad * 1.1, p3Len * 0.52, 0.002));
    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.position.set(0, -p3Len * 0.45, -f.rad * 0.56);
    g3.add(nail);

    g2.add(g3);
    fBase.add(g2);
    hand.add(fBase);
  }

  // Opposable Thumb (2 phalanges)
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-0.036 * s * side, -0.028 * s, 0.011 * s);
  thumbBase.rotation.z = side * -0.58;
  thumbBase.rotation.x = -0.35;
  thumbBase.rotation.y = side * 0.45;
  const t1Geo = track(
    buildLoftedGeometry(
      [
        { y: 0, rx: 0.0115 * s, rz: 0.0105 * s },
        { y: -0.032 * s, rx: 0.0096 * s, rz: 0.009 * s },
      ],
      8,
      true,
      true,
    ),
  );
  thumbBase.add(new THREE.Mesh(t1Geo, skinMat));
  const t2Group = new THREE.Group();
  t2Group.position.set(0, -0.032 * s, 0);
  t2Group.rotation.z = side * 0.22;
  const t2Geo = track(
    buildLoftedGeometry(
      [
        { y: 0, rx: 0.0092 * s, rz: 0.0085 * s },
        { y: -0.02 * s, rx: 0.0074 * s, rz: 0.0068 * s },
        { y: -0.026 * s, rx: 0.0038 * s, rz: 0.0034 * s },
      ],
      8,
      true,
      true,
    ),
  );
  t2Group.add(new THREE.Mesh(t2Geo, skinMat));
  thumbBase.add(t2Group);
  hand.add(thumbBase);

  return hand;
}

/** Builds a detailed shoe (sole, midsole, vamp upper, toe box, tongue, lace bars, collar) flush at y = 0. */
function buildDetailedShoe(
  side: 1 | -1,
  style: CharacterShoeStyle,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  accentMat: THREE.Material,
  isFemale: boolean,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const shoe = new THREE.Group();
  const s = isFemale ? 0.93 : 1.0;
  const isBoot = style === 'boots';
  const isHigh = style === 'high_tops';
  const isLoafer = style === 'loafers';
  const soleH = isBoot ? 0.032 : isLoafer ? 0.018 : 0.026;

  // Sculpted rubber outsole flush with y = 0
  const soleGeo = track(
    buildLoftedGeometry(
      [
        { y: 0, rx: 0.052 * s, rz: 0.128 * s, z: 0.05 * s, squareness: 0.24 },
        { y: soleH * s, rx: 0.054 * s, rz: 0.132 * s, z: 0.052 * s, squareness: 0.22 },
      ],
      18,
      true,
      true,
    ),
  );
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.castShadow = true;
  sole.receiveShadow = true;
  shoe.add(sole);

  // Subtle midsole stripe for sneakers/high-tops
  if (!isLoafer && !isBoot) {
    const stripeGeo = track(
      buildLoftedGeometry(
        [
          { y: soleH * s * 0.55, rx: 0.055 * s, rz: 0.133 * s, z: 0.052 * s, squareness: 0.22 },
          { y: soleH * s * 0.72, rx: 0.055 * s, rz: 0.133 * s, z: 0.052 * s, squareness: 0.22 },
        ],
        18,
        false,
        false,
      ),
    );
    shoe.add(new THREE.Mesh(stripeGeo, accentMat));
  }

  // Sculpted upper vamp + toe box
  const upperTopY = (isBoot ? 0.15 : isHigh ? 0.125 : isLoafer ? 0.068 : 0.088) * s;
  const upperGeo = track(
    buildLoftedGeometry(
      [
        { y: soleH * s, rx: 0.05 * s, rz: 0.125 * s, z: 0.05 * s, squareness: 0.2 },
        { y: soleH * s + 0.032 * s, rx: 0.047 * s, rz: 0.114 * s, z: 0.043 * s, squareness: 0.16 },
        { y: soleH * s + 0.052 * s, rx: 0.042 * s, rz: 0.072 * s, z: 0.01 * s, squareness: 0.1 },
        { y: upperTopY, rx: 0.043 * s, rz: 0.052 * s, z: -0.004 * s, squareness: 0.08 },
      ],
      18,
      true,
      true,
    ),
  );
  const upper = new THREE.Mesh(upperGeo, shoeMat);
  upper.castShadow = true;
  shoe.add(upper);

  // Rounded toe cap detail
  const toeGeo = track(new THREE.SphereGeometry(0.044 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const toe = new THREE.Mesh(toeGeo, isBoot || isLoafer ? shoeMat : accentMat);
  toe.scale.set(1.02, 0.72, 1.38);
  toe.position.set(0, soleH * s + 0.004 * s, 0.11 * s);
  shoe.add(toe);

  // Padded collar rim
  if (!isLoafer) {
    const collarGeo = track(new THREE.TorusGeometry(0.044 * s, 0.01 * s, 8, 18));
    const collar = new THREE.Mesh(collarGeo, accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(0.95, 1.15, 1);
    collar.position.set(0, upperTopY, -0.004 * s);
    shoe.add(collar);

    // Criss-cross lace bars
    const laceCount = isBoot ? 5 : isHigh ? 4 : 3;
    for (let i = 0; i < laceCount; i++) {
      const t = i / Math.max(1, laceCount - 1);
      const laceGeo = track(new THREE.BoxGeometry(0.046 * s, 0.005 * s, 0.008 * s));
      const lace = new THREE.Mesh(laceGeo, accentMat);
      lace.position.set(0, soleH * s + 0.052 * s + t * (isBoot ? 0.068 : 0.028) * s, 0.062 * s - t * 0.042 * s);
      lace.rotation.x = 0.55;
      shoe.add(lace);
    }
  } else {
    // Loafer penny strap
    const strapGeo = track(new THREE.BoxGeometry(0.072 * s, 0.01 * s, 0.02 * s));
    const strap = new THREE.Mesh(strapGeo, accentMat);
    strap.position.set(0, soleH * s + 0.048 * s, 0.046 * s);
    shoe.add(strap);
  }

  // Slight outward natural foot angle
  shoe.rotation.y = side * 0.08;
  return shoe;
}

function addCurvedHairLock(
  parent: THREE.Group,
  points: [number, number, number][],
  radius: number,
  mat: THREE.Material,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
  tubularSegs = 12,
  radialSegs = 7,
) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = track(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildHairGroup(
  style: CharacterHairStyle,
  headW: number,
  headH: number,
  headD: number,
  hairMat: THREE.Material,
  hairDarkMat: THREE.Material,
  accentMat: THREE.Material,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const hair = new THREE.Group();

  // Base sculpted hair cap wrapping crown + back of skull (negative rotation.x tilts +Y toward -Z, lifting hairline above forehead!)
  const capRadius = style === 'buzz' ? 1.015 : 1.045;
  const capGeo = track(new THREE.SphereGeometry(headW * capRadius, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.46));
  const cap = new THREE.Mesh(capGeo, style === 'fade' ? hairDarkMat : hairMat);
  cap.scale.set(1.03, (headH / headW) * 1.02, (headD / headW) * 1.04);
  cap.position.set(0, headH * 0.14, -headD * 0.12);
  cap.rotation.x = -0.36;
  cap.castShadow = true;
  hair.add(cap);

  // Clean rear-skull nape coverage strictly behind the ears (never wraps across cheeks/forehead)
  const backGeo = track(new THREE.SphereGeometry(headW * 1.01, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const back = new THREE.Mesh(backGeo, style === 'fade' ? hairDarkMat : hairMat);
  back.scale.set(0.98, (headH / headW) * 0.94, (headD / headW) * 0.96);
  back.position.set(0, headH * 0.05, -headD * 0.18);
  back.rotation.x = -Math.PI * 0.56;
  hair.add(back);

  // Subtle sideburns framing ears cleanly
  if (style !== 'buzz') {
    for (const s of [-1, 1]) {
      addCurvedHairLock(
        hair,
        [
          [s * headW * 0.96, headH * 0.24, -headD * 0.06],
          [s * headW * 0.97, headH * 0.08, -headD * 0.02],
          [s * headW * 0.95, -headH * 0.06, headD * 0.03],
        ],
        0.011,
        style === 'fade' ? hairDarkMat : hairMat,
        track,
        6,
      );
    }
  }

  if (style === 'buzz') {
    return hair;
  }

  if (style === 'fade') {
    // Lush, soft swept-forward sculpted quiff volume (no vertical spikes)
    const crownGeo = track(new THREE.SphereGeometry(headW * 0.88, 22, 14));
    const crown = new THREE.Mesh(crownGeo, hairMat);
    crown.scale.set(1.06, 0.48, 1.18);
    crown.position.set(0, headH * 0.82, headD * 0.04);
    crown.rotation.x = -0.14;
    crown.castShadow = true;
    hair.add(crown);

    for (let i = -3; i <= 3; i++) {
      const x = i * 0.019;
      const arch = (3 - Math.abs(i)) * 0.008;
      addCurvedHairLock(
        hair,
        [
          [x * 0.95, headH * 0.72, -headD * 0.56],
          [x * 1.02, headH * 0.91 + arch, -headD * 0.08],
          [x * 0.92 + 0.012, headH * 0.84 + arch * 0.8, headD * 0.52],
          [x * 0.75 + 0.022, headH * 0.66 + arch * 0.4, headD * 0.74],
        ],
        0.021,
        i % 2 === 0 ? hairMat : hairDarkMat,
        track,
        14,
      );
    }
    return hair;
  }

  if (style === 'short' || style === 'messy_bangs') {
    const bangCount = style === 'messy_bangs' ? 9 : 6;
    for (let i = 0; i < bangCount; i++) {
      const frac = (i / (bangCount - 1)) * 2 - 1;
      const x = frac * headW * 0.88;
      const lenDrop = style === 'messy_bangs' ? headH * (0.28 + Math.sin(i * 2.3) * 0.14) : headH * 0.52;
      addCurvedHairLock(
        hair,
        [
          [x * 0.65, headH * 0.85, -headD * 0.4],
          [x * 0.95, headH * 0.82, headD * 0.3],
          [x + Math.sin(i * 1.9) * 0.016, lenDrop, headD * 0.95],
        ],
        0.018 + (i % 2) * 0.005,
        hairMat,
        track,
      );
    }
    // Side locks framing temples
    for (const s of [-1, 1]) {
      addCurvedHairLock(
        hair,
        [
          [s * headW * 0.82, headH * 0.65, 0],
          [s * headW * 1.02, headH * 0.22, headD * 0.15],
          [s * headW * 0.92, -headH * 0.18, headD * 0.24],
        ],
        0.016,
        hairMat,
        track,
      );
    }
    // Crown tousled locks
    if (style === 'messy_bangs') {
      for (let i = -3; i <= 3; i++) {
        addCurvedHairLock(
          hair,
          [
            [i * 0.022, headH * 0.82, -headD * 0.72],
            [i * 0.025, headH * 1.06, -headD * 0.1],
            [i * 0.02 + 0.015, headH * 0.92, headD * 0.65],
          ],
          0.021,
          hairMat,
          track,
        );
      }
    }
    return hair;
  }

  if (style === 'curly' || style === 'afro_curls' || style === 'curly_bob') {
    const isAfro = style === 'afro_curls';
    const isBob = style === 'curly_bob';
    const curlGeo = track(new THREE.SphereGeometry(isAfro ? 0.031 : 0.024, 10, 8));
    let seed = 42;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = isAfro ? 85 : isBob ? 74 : 56;
    for (let i = 0; i < count; i++) {
      const phi = rnd() * Math.PI * (isBob ? 0.72 : 0.62);
      const theta = rnd() * Math.PI * 2;
      // Leave front face clear
      const frontScore = Math.cos(theta) * Math.sin(phi);
      if (frontScore > 0.62 && phi > 0.65) continue;
      const rScale = isAfro ? 1.18 + rnd() * 0.16 : 1.04 + rnd() * 0.1;
      const curl = new THREE.Mesh(curlGeo, i % 4 === 0 ? hairDarkMat : hairMat);
      curl.position.set(
        Math.sin(theta) * Math.sin(phi) * headW * rScale,
        Math.cos(phi) * headH * rScale + headH * 0.05,
        Math.cos(theta) * Math.sin(phi) * headD * rScale - 0.012,
      );
      curl.scale.setScalar(0.85 + rnd() * 0.42);
      curl.castShadow = true;
      hair.add(curl);
    }
    if (isBob) {
      for (let i = -4; i <= 4; i++) {
        if (Math.abs(i) < 1) continue;
        const angle = (i / 4) * Math.PI * 0.72;
        const x = Math.sin(angle) * headW * 1.12;
        const z = -Math.cos(angle) * headD * 0.85;
        addCurvedHairLock(
          hair,
          [
            [x * 0.9, headH * 0.4, z * 0.9],
            [x * 1.08, -headH * 0.28, z * 1.06],
            [x * 0.96, -headH * 0.85, z * 0.95],
          ],
          0.026,
          hairMat,
          track,
        );
      }
    }
    return hair;
  }

  if (style === 'long' || style === 'wavy' || style === 'fluffy_wavy' || style === 'bob') {
    const isBob = style === 'bob';
    const isWavy = style === 'wavy' || style === 'fluffy_wavy';
    const drop = isBob ? -headH * 0.92 : -headH * 2.15;
    const lockCount = isBob ? 14 : 16;

    for (let i = 0; i < lockCount; i++) {
      const angle = (i / (lockCount - 1)) * Math.PI * 1.48 - Math.PI * 0.74;
      const sx = Math.sin(angle) * headW * 1.02;
      const sz = -Math.cos(angle) * headD * 0.96;
      const wave = isWavy ? Math.sin(i * 1.9) * 0.02 : 0;
      const midZ = Math.min(sz, -headD * 0.35);
      addCurvedHairLock(
        hair,
        [
          [sx * 0.82, headH * 0.68, sz * 0.8],
          [sx * 1.14, 0, midZ * 1.14],
          [sx * (isWavy ? 1.24 : 1.08) + wave, drop * 0.55, midZ * 1.18 + (isWavy ? 0.018 : 0)],
          [sx * (style === 'fluffy_wavy' ? 1.32 : 1.04) - wave * 0.5, drop, midZ * 1.02],
        ],
        style === 'fluffy_wavy' ? 0.029 : 0.024,
        i % 3 === 0 ? hairDarkMat : hairMat,
        track,
        16,
      );
    }

    // Soft side-swept bangs
    for (const s of [-1, 1]) {
      addCurvedHairLock(
        hair,
        [
          [s * 0.01, headH * 0.92, headD * 0.42],
          [s * headW * 0.62, headH * 0.68, headD * 0.88],
          [s * headW * 0.95, headH * 0.05, headD * 0.68],
          [s * headW * 0.98, isBob ? -headH * 0.52 : -headH * 0.95, headD * 0.52],
        ],
        0.021,
        hairMat,
        track,
      );
    }
    return hair;
  }

  if (style === 'ponytail') {
    const tieGeo = track(new THREE.TorusGeometry(0.026, 0.008, 8, 16));
    const tie = new THREE.Mesh(tieGeo, accentMat);
    tie.position.set(0, headH * 0.48, -headD * 1.08);
    hair.add(tie);
    for (let i = -2; i <= 2; i++) {
      addCurvedHairLock(
        hair,
        [
          [i * 0.008, headH * 0.48, -headD * 1.08],
          [i * 0.016, headH * 0.35, -headD * 1.65],
          [i * 0.024, -headH * 0.65, -headD * 1.78],
          [i * 0.018, -headH * 1.48, -headD * 1.5],
        ],
        0.024,
        i % 2 === 0 ? hairMat : hairDarkMat,
        track,
        16,
      );
    }
    return hair;
  }

  if (style === 'top_bun' || style === 'twin_buns') {
    const positions: [number, number, number][] =
      style === 'top_bun'
        ? [[0, headH * 1.18, -headD * 0.25]]
        : [
            [-headW * 0.88, headH * 0.96, -headD * 0.16],
            [headW * 0.88, headH * 0.96, -headD * 0.16],
          ];
    const r = style === 'top_bun' ? 0.068 : 0.056;
    for (const [bx, by, bz] of positions) {
      const bunGeo = track(new THREE.SphereGeometry(r, 16, 12));
      const bun = new THREE.Mesh(bunGeo, hairMat);
      bun.position.set(bx, by, bz);
      bun.scale.set(1.06, 0.92, 1.02);
      bun.castShadow = true;
      hair.add(bun);

      const bandGeo = track(new THREE.TorusGeometry(r * 0.72, 0.009, 8, 16));
      const band = new THREE.Mesh(bandGeo, accentMat);
      band.position.set(bx * 0.92, by - r * 0.38, bz);
      band.rotation.x = Math.PI / 2;
      hair.add(band);
    }
    // Delicate framing face wisps
    for (const s of [-1, 1]) {
      addCurvedHairLock(
        hair,
        [
          [s * headW * 0.65, headH * 0.68, headD * 0.72],
          [s * headW * 0.94, headH * 0.12, headD * 0.64],
          [s * headW * 0.86, -headH * 0.42, headD * 0.56],
        ],
        0.011,
        hairMat,
        track,
      );
    }
    return hair;
  }

  // Pigtails
  for (const s of [-1, 1]) {
    const tieGeo = track(new THREE.TorusGeometry(0.022, 0.008, 8, 14));
    const tie = new THREE.Mesh(tieGeo, accentMat);
    tie.position.set(s * headW * 1.05, headH * 0.56, -headD * 0.25);
    tie.rotation.y = Math.PI / 2;
    hair.add(tie);
    for (let j = -1; j <= 1; j++) {
      addCurvedHairLock(
        hair,
        [
          [s * headW * 1.05, headH * 0.56, -headD * 0.25],
          [s * headW * 1.48 + j * 0.01, headH * 0.32, -headD * 0.35 + j * 0.015],
          [s * headW * 1.56 + j * 0.012, -headH * 0.52, -headD * 0.32 + j * 0.02],
          [s * headW * 1.42 + j * 0.01, -headH * 1.08, -headD * 0.24],
        ],
        0.021,
        j === 0 ? hairMat : hairDarkMat,
        track,
      );
    }
  }
  return hair;
}

function buildBeardGroup(
  style: BeardStyle,
  headW: number,
  headH: number,
  headD: number,
  beardMat: THREE.Material,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const beard = new THREE.Group();
  if (style === 'none') return beard;

  const hasMustache = style === 'mustache' || style === 'handlebar' || style === 'beard_mustache' || style === 'full_beard' || style === 'goatee' || style === 'short_beard';
  const hasJawBeard = style === 'stubble' || style === 'short_beard' || style === 'full_beard' || style === 'beard_mustache';
  const hasGoatee = style === 'goatee';

  if (hasMustache) {
    const thick = style === 'full_beard' || style === 'handlebar' ? 0.0085 : 0.007;
    for (const s of [-1, 1]) {
      const tipX = style === 'handlebar' ? s * 0.044 : s * 0.03;
      const tipY = style === 'handlebar' ? -headH * 0.32 : -headH * 0.39;
      addCurvedHairLock(
        beard,
        [
          [s * 0.003, -headH * 0.35, headD * 0.93],
          [s * 0.018, -headH * 0.37, headD * 0.89],
          [tipX, tipY, headD * (style === 'handlebar' ? 0.83 : 0.78)],
        ],
        thick,
        beardMat,
        track,
        10,
      );
    }
  }

  if (hasGoatee) {
    const gGeo = track(new THREE.SphereGeometry(0.022, 12, 10));
    const gMesh = new THREE.Mesh(gGeo, beardMat);
    gMesh.scale.set(1.0, 1.15, 0.58);
    gMesh.position.set(0, -headH * 0.74, headD * 0.66);
    beard.add(gMesh);
  }

  if (hasJawBeard) {
    const matToUse = style === 'stubble' ? beardMat.clone() : beardMat;
    if (style === 'stubble' && matToUse instanceof THREE.MeshStandardMaterial) {
      matToUse.transparent = true;
      matToUse.opacity = 0.42;
    }
    const rMain = style === 'stubble' ? 0.009 : style === 'short_beard' ? 0.014 : 0.02;
    const chinDrop = style === 'full_beard' ? -headH * 0.98 : style === 'beard_mustache' ? -headH * 0.9 : -headH * 0.84;
    const layers = style === 'full_beard' ? 3 : 2;

    // Layered sculpted hair arcs hugging the exact jawline & leaving mouth/lips completely clear!
    for (let l = 0; l < layers; l++) {
      const t = l / Math.max(1, layers - 1);
      const ySide = -headH * (0.2 + t * 0.22);
      const yJaw = -headH * (0.64 + t * 0.16);
      const yChin = chinDrop + (1 - t) * 0.026;
      const zChin = headD * (0.62 - t * 0.05);
      addCurvedHairLock(
        beard,
        [
          [-headW * 0.9, ySide, headD * 0.04],
          [-headW * 0.76, yJaw, headD * 0.36],
          [-headW * 0.36, yChin + 0.006, zChin],
          [0, yChin, zChin + 0.014],
          [headW * 0.36, yChin + 0.006, zChin],
          [headW * 0.76, yJaw, headD * 0.36],
          [headW * 0.9, ySide, headD * 0.04],
        ],
        rMain * (1 - t * 0.1),
        matToUse,
        track,
        24,
      );
    }

    // Soul patch & lower chin fullness (below lower lip, never overlapping mouth!)
    if (style !== 'stubble') {
      const chinFill = track(new THREE.SphereGeometry(style === 'full_beard' ? 0.036 : 0.026, 14, 10));
      const cf = new THREE.Mesh(chinFill, matToUse);
      cf.scale.set(1.22, style === 'full_beard' ? 1.1 : 0.86, 0.72);
      cf.position.set(0, -headH * (style === 'full_beard' ? 0.85 : 0.79), headD * 0.56);
      beard.add(cf);

      // Tapered lower-lip-to-chin connector
      addCurvedHairLock(
        beard,
        [
          [0, -headH * 0.56, headD * 0.82],
          [0, -headH * 0.74, headD * 0.71],
          [0, chinDrop + 0.01, headD * 0.58],
        ],
        0.009,
        matToUse,
        track,
        8,
      );
    }
  }

  return beard;
}

export function createRealisticHuman(char: CharacterCustomization): RealisticHumanRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const isFem = char.gender === 'female';
  const build = clamp(char.bodyBuild ?? 1, 0.86, 1.16);
  const heightScale = clamp(char.heightScale ?? 1, 0.94, 1.06);
  const topStyle: CharacterTopStyle = char.topStyle ?? char.clothing ?? 'hoodie';
  const bottomStyle: CharacterBottomStyle = char.bottomStyle ?? 'jeans';
  const shoeStyle: CharacterShoeStyle = char.shoeStyle ?? 'sneakers';
  const shoeHex = char.shoeColor ?? '#e2e8f0';
  const bottomHex = char.bottomColor ?? '#1e293b';
  const skinTexKind: CharacterSkinTexture = char.skinTexture ?? (char.freckles === 'freckles' ? 'freckled' : 'natural');

  const faceWidth = clamp(char.faceWidth ?? 1, 0.85, 1.18);
  const jawHeight = clamp(char.jawHeight ?? 1, 0.88, 1.14);
  const eyeSize = clamp(char.eyeSize ?? 1, 0.85, 1.2);
  const noseSize = clamp(char.noseSize ?? 1, 0.8, 1.25);
  const lipSize = clamp(char.lipSize ?? 1, 0.8, 1.28);
  const browThick = clamp(char.browThickness ?? 1, 0.75, 1.4);
  const blushAmt = clamp(char.blush ?? 0.22, 0, 1);

  // Materials + Procedural PBR textures
  const faceSkinTex = track(createSkinTexture(char.skinColor, skinTexKind, char.freckles, blushAmt, true));
  const bodySkinTex = track(createSkinTexture(char.skinColor, skinTexKind, 'none', 0, false));
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      map: bodySkinTex,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );
  const faceSkinMat = track(
    new THREE.MeshStandardMaterial({
      map: faceSkinTex,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );
  const nailMat = track(
    new THREE.MeshStandardMaterial({
      color: shiftColorHex(char.skinColor, 0.14, -0.05),
      roughness: 0.32,
      metalness: 0.05,
    }),
  );

  const lipBase = new THREE.Color(char.skinColor || '#e0b08a').lerp(new THREE.Color('#b85c60'), isFem ? 0.52 : 0.38);
  const lipColor = `#${lipBase.getHexString()}`;
  const lipMat = track(new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.44, metalness: 0.02 }));
  const nostrilMat = track(new THREE.MeshStandardMaterial({ color: shiftColorHex(char.skinColor, -0.35, 0.05), roughness: 0.92 }));

  const hairTex = track(createFabricTexture(char.hairColor, 'hair'));
  const hairMat = track(new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.76, metalness: 0.02 }));
  const hairDarkMat = track(new THREE.MeshStandardMaterial({ color: shiftColorHex(char.hairColor, -0.1, 0), roughness: 0.82, metalness: 0.01 }));
  const browMat = track(new THREE.MeshStandardMaterial({ color: char.eyebrowColor || char.hairColor, roughness: 0.78 }));
  const beardMat = track(new THREE.MeshStandardMaterial({ color: char.beardColor || char.hairColor, roughness: 0.84, metalness: 0.01 }));

  const scleraMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.18, metalness: 0.0 }));
  const irisTex = track(createIrisTexture(char.eyeColor));
  const irisMat = track(new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.12, metalness: 0.05 }));
  const lashMat = track(new THREE.MeshStandardMaterial({ color: '#111113', roughness: 0.5 }));

  const topTex = track(createFabricTexture(char.clothingColor, topStyle === 'sweater' ? 'knit' : 'cotton'));
  const topMat = track(new THREE.MeshStandardMaterial({ map: topTex, roughness: topStyle === 'jacket' ? 0.46 : 0.78, metalness: topStyle === 'jacket' ? 0.12 : 0.02 }));
  const topAccentMat = track(new THREE.MeshStandardMaterial({ color: shiftColorHex(char.clothingColor, -0.14, 0.04), roughness: 0.74 }));
  const innerShirtMat = track(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.82 }));
  const trimWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.65 }));

  const bottomTex = track(createFabricTexture(bottomHex, bottomStyle === 'jeans' ? 'denim' : 'cotton'));
  const bottomMat = track(new THREE.MeshStandardMaterial({ map: bottomTex, roughness: bottomStyle === 'jeans' ? 0.85 : 0.76 }));
  const beltMat = track(new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.42, metalness: 0.25 }));
  const metalMat = track(new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.24, metalness: 0.85 }));

  const shoeMat = track(new THREE.MeshStandardMaterial({ color: shoeHex, roughness: shoeStyle === 'loafers' ? 0.32 : 0.55, metalness: shoeStyle === 'loafers' ? 0.12 : 0.04 }));
  const soleMat = track(new THREE.MeshStandardMaterial({ color: shoeStyle === 'boots' ? '#1c1917' : '#f1f5f9', roughness: 0.82 }));
  const shoeAccentMat = track(new THREE.MeshStandardMaterial({ color: shiftColorHex(shoeHex, -0.18, 0.05), roughness: 0.55 }));

  const root = new THREE.Group();
  root.scale.setScalar(heightScale);

  // Subtle base height measurements (ground-flush at y = 0)
  const hipY = isFem ? 0.89 : 0.91;
  const waistY = isFem ? 1.07 : 1.09;
  const chestY = isFem ? 1.25 : 1.28;
  const shoulderY = isFem ? 1.38 : 1.42;
  const neckBaseY = isFem ? 1.42 : 1.46;
  const headCenterY = isFem ? 1.56 : 1.61;

  const hipWidth = (isFem ? 0.168 : 0.156) * build;
  const waistWidth = (isFem ? 0.126 : 0.146) * build;
  const chestWidth = (isFem ? 0.162 : 0.188) * build;
  const shoulderHalfX = (isFem ? 0.19 : 0.224) * build;

  // Root body sway pivot
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // === LEGS & SHOES ===
  const legPivots: THREE.Group[] = [];
  const legSpreadX = (isFem ? 0.095 : 0.104) * build;
  for (const side of [-1, 1] as const) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * legSpreadX, hipY, 0);
    const legGroup = new THREE.Group();
    legGroup.position.set(0, -hipY, 0);
    hipPivot.add(legGroup);

    const isShorts = bottomStyle === 'shorts';
    const isSkirt = bottomStyle === 'skirt';

    // Detailed shoe flush at y = 0
    const shoe = buildDetailedShoe(side, shoeStyle, shoeMat, soleMat, shoeAccentMat, isFem, track);
    legGroup.add(shoe);

    // Lower leg (calf -> ankle)
    const calfMat = isShorts || isSkirt ? skinMat : bottomMat;
    const calfScale = isShorts || isSkirt ? 1.0 : bottomStyle === 'joggers' ? 1.12 : 1.08;
    const calfGeo = track(
      buildLoftedGeometry(
        [
          { y: 0.065, rx: 0.036 * calfScale, rz: 0.039 * calfScale }, // ankle
          { y: 0.14, rx: 0.044 * calfScale, rz: 0.048 * calfScale },
          { y: 0.3, rx: 0.058 * calfScale, rz: 0.062 * calfScale, z: -0.01 }, // sculpted gastrocnemius calf
          { y: 0.44, rx: 0.052 * calfScale, rz: 0.054 * calfScale }, // knee
        ],
        20,
        true,
        true,
      ),
    );
    const calf = new THREE.Mesh(calfGeo, calfMat);
    calf.castShadow = true;
    calf.receiveShadow = true;
    legGroup.add(calf);

    // Elastic ankle cuff for joggers
    if (bottomStyle === 'joggers') {
      const cuffGeo = track(new THREE.TorusGeometry(0.042, 0.01, 8, 16));
      const cuff = new THREE.Mesh(cuffGeo, beltMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0.095, 0);
      legGroup.add(cuff);
    }

    // Thigh (knee -> tucked smoothly inside pelvis hip socket)
    const thighSkinTop = isShorts ? 0.56 : isSkirt ? 0.72 : 0.88;
    const thighGeo = track(
      buildLoftedGeometry(
        [
          { y: 0.43, rx: 0.054 * (isShorts || isSkirt ? 1 : 1.07), rz: 0.056 * (isShorts || isSkirt ? 1 : 1.07) },
          { y: 0.58, rx: 0.069 * build, rz: 0.072 * build, z: 0.006 },
          { y: 0.78, rx: 0.081 * build * (isFem ? 1.06 : 1), rz: 0.084 * build, z: 0.004 },
          { y: 0.95, rx: 0.078 * build, rz: 0.082 * build },
        ],
        24,
        true,
        true,
      ),
    );
    const thigh = new THREE.Mesh(thighGeo, isShorts || isSkirt ? skinMat : bottomMat);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    legGroup.add(thigh);

    // Shorts leg sleeve overlay
    if (isShorts) {
      const sGeo = track(
        buildLoftedGeometry(
          [
            { y: thighSkinTop - 0.02, rx: 0.077 * build, rz: 0.08 * build },
            { y: 0.76, rx: 0.087 * build, rz: 0.09 * build },
            { y: 0.92, rx: 0.088 * build, rz: 0.092 * build },
          ],
          20,
          true,
          true,
        ),
      );
      const sMesh = new THREE.Mesh(sGeo, bottomMat);
      sMesh.castShadow = true;
      legGroup.add(sMesh);
    }

    bodyPivot.add(hipPivot);
    legPivots.push(hipPivot);
  }

  // Pelvis / Bottom waistband (smoothly curved into thighs with zero shelf seam!)
  if (bottomStyle === 'skirt') {
    const skirtGeo = track(
      buildLoftedGeometry(
        [
          { y: 0.52, rx: hipWidth * 1.48, rz: hipWidth * 1.24, squareness: 0.1 },
          { y: 0.74, rx: hipWidth * 1.18, rz: hipWidth * 0.94 },
          { y: waistY - 0.04, rx: waistWidth * 1.04, rz: waistWidth * 0.8 },
        ],
        32,
        true,
        true,
      ),
    );
    const skirt = new THREE.Mesh(skirtGeo, bottomMat);
    skirt.castShadow = true;
    bodyPivot.add(skirt);
  } else {
    const pelvisGeo = track(
      buildLoftedGeometry(
        [
          { y: 0.79, rx: hipWidth * 0.76, rz: (isFem ? 0.096 : 0.088) * build, backBoost: isFem ? 0.02 : 0.01 },
          { y: hipY - 0.01, rx: hipWidth * 1.02, rz: (isFem ? 0.118 : 0.106) * build, backBoost: isFem ? 0.026 : 0.012 },
          { y: hipY + 0.06, rx: hipWidth * 1.02, rz: (isFem ? 0.114 : 0.106) * build, backBoost: isFem ? 0.024 : 0.012 },
          { y: waistY - 0.04, rx: waistWidth * 1.04, rz: (isFem ? 0.098 : 0.102) * build },
        ],
        30,
        true,
        true,
      ),
    );
    const pelvis = new THREE.Mesh(pelvisGeo, bottomMat);
    pelvis.castShadow = true;
    bodyPivot.add(pelvis);
  }

  // Belt & metallic buckle
  const beltGeo = track(
    buildLoftedGeometry(
      [
        { y: waistY - 0.078, rx: waistWidth * 1.08, rz: (isFem ? 0.102 : 0.106) * build },
        { y: waistY - 0.044, rx: waistWidth * 1.08, rz: (isFem ? 0.102 : 0.106) * build },
      ],
      24,
      true,
      true,
    ),
  );
  bodyPivot.add(new THREE.Mesh(beltGeo, beltMat));
  const buckleGeo = track(new THREE.BoxGeometry(0.046, 0.036, 0.016));
  const buckle = new THREE.Mesh(buckleGeo, metalMat);
  buckle.position.set(0, waistY - 0.061, (isFem ? 0.102 : 0.106) * build);
  bodyPivot.add(buckle);

  // === TORSO (Animated breathing group) ===
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, waistY - 0.04, 0);
  bodyPivot.add(torsoGroup);

  const rel = (absY: number) => absY - (waistY - 0.04);

  const isOpenFront = topStyle === 'jacket' || topStyle === 'coat';
  const torsoBaseMat = isOpenFront ? innerShirtMat : topMat;

  const torsoGeo = track(
    buildLoftedGeometry(
      [
        { y: 0, rx: waistWidth * 1.04, rz: (isFem ? 0.098 : 0.102) * build },
        { y: rel(waistY + 0.05), rx: waistWidth * 1.07, rz: (isFem ? 0.102 : 0.108) * build },
        { y: rel(chestY - 0.04), rx: chestWidth * 0.96, rz: (isFem ? 0.118 : 0.116) * build, frontBoost: isFem ? 0.032 : 0.016 },
        { y: rel(chestY + 0.04), rx: chestWidth * 1.03, rz: (isFem ? 0.114 : 0.118) * build, frontBoost: isFem ? 0.024 : 0.015 },
        { y: rel(shoulderY), rx: shoulderHalfX * 0.96, rz: 0.092 * build, squareness: 0.25 },
        { y: rel(neckBaseY), rx: 0.072 * build, rz: 0.068 * build },
      ],
      28,
      true,
      true,
    ),
  );
  const torso = new THREE.Mesh(torsoGeo, torsoBaseMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Outer Jacket / Coat lapel panels
  if (isOpenFront) {
    const hemDrop = topStyle === 'coat' ? -0.34 : -0.02;
    for (const s of [-1, 1] as const) {
      const panelGeo = track(
        buildLoftedGeometry(
          [
            { y: hemDrop, rx: chestWidth * 0.56, rz: 0.125 * build, x: s * chestWidth * 0.44, z: -0.008 },
            { y: rel(chestY), rx: chestWidth * 0.62, rz: 0.132 * build, x: s * chestWidth * 0.46, z: -0.005 },
            { y: rel(shoulderY), rx: shoulderHalfX * 0.54, rz: 0.102 * build, x: s * shoulderHalfX * 0.48, z: -0.004 },
          ],
          18,
          true,
          true,
        ),
      );
      const panel = new THREE.Mesh(panelGeo, topMat);
      panel.castShadow = true;
      torsoGroup.add(panel);

      // Lapel fold
      const lapelGeo = track(new THREE.BoxGeometry(0.032, 0.2, 0.016));
      const lapel = new THREE.Mesh(lapelGeo, topAccentMat);
      lapel.position.set(s * 0.056, rel(chestY + 0.08), 0.118 * build);
      lapel.rotation.z = s * 0.24;
      torsoGroup.add(lapel);
    }
    // Back shell joining panels
    const backShellGeo = track(
      buildLoftedGeometry(
        [
          { y: hemDrop, rx: waistWidth * 1.12, rz: 0.112 * build, z: -0.022 },
          { y: rel(chestY), rx: chestWidth * 1.07, rz: 0.116 * build, z: -0.02 },
          { y: rel(shoulderY), rx: shoulderHalfX * 0.99, rz: 0.098 * build, z: -0.012 },
        ],
        20,
        true,
        true,
      ),
    );
    torsoGroup.add(new THREE.Mesh(backShellGeo, topMat));
  }

  // Garment-specific details
  if (topStyle === 'hoodie') {
    // Kangaroo pocket
    const pGeo = track(new THREE.BoxGeometry(chestWidth * 1.15, 0.13, 0.022));
    const pocket = new THREE.Mesh(pGeo, topAccentMat);
    pocket.position.set(0, 0.095, 0.106 * build);
    torsoGroup.add(pocket);
    // Draped hood resting behind neck
    const hoodGeo = track(new THREE.TorusGeometry(0.098 * build, 0.038 * build, 10, 20, Math.PI * 1.35));
    const hood = new THREE.Mesh(hoodGeo, topMat);
    hood.position.set(0, rel(neckBaseY - 0.01), -0.045);
    hood.rotation.x = Math.PI * 0.56;
    hood.rotation.z = Math.PI * 0.82;
    hood.castShadow = true;
    torsoGroup.add(hood);
    // Drawstrings
    for (const s of [-1, 1]) {
      addCurvedHairLock(
        torsoGroup,
        [
          [s * 0.028, rel(neckBaseY - 0.01), 0.072],
          [s * 0.032, rel(chestY + 0.02), 0.125 * build],
          [s * 0.03, rel(chestY - 0.08), 0.122 * build],
        ],
        0.0045,
        trimWhiteMat,
        track,
        8,
      );
    }
  } else if (topStyle === 'shirt') {
    // Crisp folded collar & button placket
    const collarGeo = track(new THREE.TorusGeometry(0.076 * build, 0.016, 8, 20));
    const collar = new THREE.Mesh(collarGeo, topAccentMat);
    collar.rotation.x = Math.PI * 0.52;
    collar.position.set(0, rel(neckBaseY - 0.005), 0);
    torsoGroup.add(collar);
    for (let i = 0; i < 4; i++) {
      const btnGeo = track(new THREE.CylinderGeometry(0.006, 0.006, 0.005, 8));
      const btn = new THREE.Mesh(btnGeo, trimWhiteMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.08 + i * 0.072, 0.118 * build + (i >= 2 ? 0.015 : 0));
      torsoGroup.add(btn);
    }
  } else if (topStyle === 'jersey') {
    // Sporty stripe band across chest
    const stripeGeo = track(
      buildLoftedGeometry(
        [
          { y: rel(chestY - 0.035), rx: chestWidth * 1.02, rz: 0.124 * build, frontBoost: 0.018 },
          { y: rel(chestY + 0.02), rx: chestWidth * 1.05, rz: 0.122 * build, frontBoost: 0.018 },
        ],
        24,
        false,
        false,
      ),
    );
    torsoGroup.add(new THREE.Mesh(stripeGeo, trimWhiteMat));
  } else if (topStyle === 'sweater') {
    const ribGeo = track(new THREE.TorusGeometry(waistWidth * 1.05, 0.018, 8, 24));
    const rib = new THREE.Mesh(ribGeo, topAccentMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.set(0, 0.01, 0);
    torsoGroup.add(rib);
  }

  // Crew / ribbed neckline ring on closed tops
  if (!isOpenFront && topStyle !== 'shirt') {
    const neckRingGeo = track(new THREE.TorusGeometry(0.074 * build, 0.014, 8, 20));
    const neckRing = new THREE.Mesh(neckRingGeo, topAccentMat);
    neckRing.rotation.x = Math.PI * 0.52;
    neckRing.position.set(0, rel(neckBaseY - 0.01), 0.004);
    torsoGroup.add(neckRing);
  }

  // === ARMS + ARTICULATED 5-FINGER HANDS ===
  const armPivots: THREE.Group[] = [];
  const elbowPivots: THREE.Group[] = [];
  const isShortSleeve = topStyle === 'tshirt' || topStyle === 'jersey';
  for (const side of [-1, 1] as const) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * shoulderHalfX * 0.86, rel(shoulderY - 0.04), -0.008);
    // Natural relaxed outward hang
    shoulderPivot.rotation.z = side * 0.11;
    shoulderPivot.rotation.x = 0.04;

    // Smooth tucked shoulder blend (no bulging armor pads!)
    const deltGeo = track(new THREE.SphereGeometry(0.052 * build, 18, 14));
    const delt = new THREE.Mesh(deltGeo, topMat);
    delt.scale.set(0.92, 0.96, 0.98);
    delt.position.set(side * -0.004, -0.006, 0);
    delt.castShadow = true;
    shoulderPivot.add(delt);

    // Upper arm
    const uaMat = isShortSleeve ? skinMat : topMat;
    const uaScale = isShortSleeve ? 1.0 : 1.12;
    const uaGeo = track(
      buildLoftedGeometry(
        [
          { y: -0.26, rx: 0.042 * build * uaScale, rz: 0.044 * build * uaScale }, // elbow
          { y: -0.14, rx: 0.05 * build * uaScale, rz: 0.052 * build * uaScale }, // bicep
          { y: -0.01, rx: 0.052 * build * uaScale, rz: 0.054 * build * uaScale },
        ],
        16,
        true,
        true,
      ),
    );
    const ua = new THREE.Mesh(uaGeo, uaMat);
    ua.castShadow = true;
    shoulderPivot.add(ua);

    // Short sleeve cap for T-shirt / jersey
    if (isShortSleeve) {
      const slvGeo = track(
        buildLoftedGeometry(
          [
            { y: -0.145, rx: 0.056 * build, rz: 0.058 * build },
            { y: -0.01, rx: 0.058 * build, rz: 0.06 * build },
          ],
          16,
          true,
          true,
        ),
      );
      const slv = new THREE.Mesh(slvGeo, topMat);
      slv.castShadow = true;
      shoulderPivot.add(slv);
    }

    // Forearm group (subtle natural forward elbow bend)
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    elbow.rotation.x = -0.14;
    elbow.rotation.z = side * -0.04;

    const faMat = isShortSleeve ? skinMat : topMat;
    const faScale = isShortSleeve ? 1.0 : 1.08;
    const faGeo = track(
      buildLoftedGeometry(
        [
          { y: -0.23, rx: 0.029 * build * faScale, rz: 0.026 * build * faScale }, // wrist
          { y: -0.12, rx: 0.039 * build * faScale, rz: 0.038 * build * faScale },
          { y: 0, rx: 0.041 * build * faScale, rz: 0.042 * build * faScale },
        ],
        16,
        true,
        true,
      ),
    );
    const fa = new THREE.Mesh(faGeo, faMat);
    fa.castShadow = true;
    elbow.add(fa);

    // Ribbed sleeve cuff on long sleeves
    if (!isShortSleeve) {
      const cuffGeo = track(new THREE.TorusGeometry(0.031 * build, 0.008, 8, 16));
      const cuff = new THREE.Mesh(cuffGeo, topAccentMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -0.228, 0);
      elbow.add(cuff);
    }

    // Detailed Wristwatch on left arm
    if (side === -1 && char.accessory === 'watch') {
      const bandGeo = track(new THREE.TorusGeometry(0.032 * build, 0.006, 8, 16));
      const band = new THREE.Mesh(bandGeo, beltMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, -0.215, 0);
      elbow.add(band);
      const dialGeo = track(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 16));
      const dial = new THREE.Mesh(dialGeo, metalMat);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-0.033 * build, -0.215, 0.004);
      elbow.add(dial);
    }

    // Detailed 5-finger articulated hand
    const hand = buildDetailedHand(side, skinMat, nailMat, isFem, track);
    hand.position.set(0, -0.23, 0);
    elbow.add(hand);

    shoulderPivot.add(elbow);
    torsoGroup.add(shoulderPivot);
    armPivots.push(shoulderPivot);
    elbowPivots.push(elbow);
  }

  // === NECK ===
  const neckGeo = track(
    buildLoftedGeometry(
      [
        { y: rel(neckBaseY - 0.04), rx: (isFem ? 0.056 : 0.066) * build, rz: (isFem ? 0.054 : 0.062) * build },
        { y: rel(neckBaseY + 0.03), rx: (isFem ? 0.048 : 0.057) * build, rz: (isFem ? 0.048 : 0.056) * build },
        { y: rel(headCenterY - 0.06), rx: (isFem ? 0.047 : 0.055) * build, rz: (isFem ? 0.048 : 0.056) * build },
      ],
      20,
      true,
      true,
    ),
  );
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.castShadow = true;
  torsoGroup.add(neck);

  // === SCULPTED HEAD & FACE ===
  const headPivot = new THREE.Group();
  headPivot.position.set(0, rel(headCenterY), 0.008);
  torsoGroup.add(headPivot);

  const shapeJawMult =
    char.faceShape === 'square' ? 1.12 : char.faceShape === 'round' ? 1.06 : char.faceShape === 'heart' ? 0.88 : char.faceShape === 'diamond' ? 0.92 : 1;
  const shapeCheekMult =
    char.faceShape === 'round' ? 1.07 : char.faceShape === 'diamond' ? 1.08 : char.faceShape === 'heart' ? 1.05 : 1;

  const hW = (isFem ? 0.092 : 0.098) * faceWidth;
  const hH = (isFem ? 0.116 : 0.124) * jawHeight;
  const hD = isFem ? 0.104 : 0.11;

  const headGeo = track(
    buildLoftedGeometry(
      [
        { y: -hH * 0.94, rx: hW * 0.34 * shapeJawMult, rz: hD * 0.36, z: hD * 0.24 }, // chin
        { y: -hH * 0.72, rx: hW * 0.64 * shapeJawMult, rz: hD * 0.68, z: hD * 0.14, squareness: isFem ? 0.08 : 0.22 }, // lower jaw
        { y: -hH * 0.38, rx: hW * 0.88 * shapeJawMult, rz: hD * 0.88, z: hD * 0.06, squareness: char.faceShape === 'square' ? 0.25 : 0.1 }, // cheeks/mouth
        { y: 0.0, rx: hW * 0.98 * shapeCheekMult, rz: hD * 0.98, z: 0.0, frontBoost: 0.01 }, // cheekbones/eyes
        { y: hH * 0.36, rx: hW * 0.98, rz: hD * 0.98, z: -0.008 }, // forehead/temples
        { y: hH * 0.72, rx: hW * 0.82, rz: hD * 0.84, z: -0.016 }, // upper cranium
        { y: hH * 0.96, rx: hW * 0.42, rz: hD * 0.44, z: -0.02 }, // crown
        { y: hH * 1.03, rx: 0.006, rz: 0.006, z: -0.02 },
      ],
      32,
      true,
      true,
    ),
  );
  const headMesh = new THREE.Mesh(headGeo, faceSkinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Ears (sculpted helix + inner concha)
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Group();
    ear.position.set(s * hW * 0.98, -0.004, -0.008);
    ear.rotation.y = s * -0.22;
    const outerGeo = track(new THREE.TorusGeometry(0.02, 0.007, 8, 14, Math.PI * 1.45));
    const outer = new THREE.Mesh(outerGeo, skinMat);
    outer.scale.set(0.75, 1.25, 0.85);
    outer.rotation.z = s > 0 ? -Math.PI * 0.32 : Math.PI * 0.86;
    ear.add(outer);
    const baseGeo = track(new THREE.SphereGeometry(0.019, 10, 8));
    const base = new THREE.Mesh(baseGeo, skinMat);
    base.scale.set(0.45, 1.15, 0.85);
    ear.add(base);
    // Optional earrings
    if (char.accessory === 'earrings') {
      const hoopGeo = track(new THREE.TorusGeometry(0.01, 0.0022, 6, 14));
      const hoop = new THREE.Mesh(hoopGeo, metalMat);
      hoop.position.set(s * 0.004, -0.028, 0);
      ear.add(hoop);
    }
    headPivot.add(ear);
  }

  // Eyes (sclera + iris texture + catchlight + blinking upper/lower eyelids + eyelashes)
  const eyeY = hH * 0.08;
  const eyeX = hW * 0.4;
  const eyeZ = hD * 0.86;
  const eyeOpenH = char.eyeShape === 'wide' ? 1.18 : char.eyeShape === 'round' ? 1.12 : char.eyeShape === 'hooded' ? 0.84 : 1.0;
  const eyeRadius = 0.0195 * eyeSize;
  const upperLids: THREE.Mesh[] = [];

  for (const s of [-1, 1] as const) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * eyeX, eyeY, eyeZ);
    eyeGroup.rotation.y = s * 0.16;

    // Eyeball sclera
    const ballGeo = track(new THREE.SphereGeometry(eyeRadius, 18, 14));
    const ball = new THREE.Mesh(ballGeo, scleraMat);
    ball.scale.set(1.06, 0.88 * eyeOpenH, 0.86);
    eyeGroup.add(ball);

    // Textured Iris + Pupil disc flush in front
    const irisGeo = track(new THREE.CircleGeometry(eyeRadius * 0.56, 20));
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0, 0, eyeRadius * 0.87);
    eyeGroup.add(iris);

    // Upper Eyelid (animated blink scale!)
    const lidGeo = track(new THREE.SphereGeometry(eyeRadius * 1.08, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.scale.set(1.08, 0.94, 0.92);
    lid.rotation.x = -0.35; // rested open tilt
    eyeGroup.add(lid);
    upperLids.push(lid);

    // Curved Eyelash rim
    const lashThick = char.eyelashes === 'bold' ? 0.0046 : char.eyelashes === 'long' ? 0.0036 : 0.0024;
    addCurvedHairLock(
      eyeGroup,
      [
        [-eyeRadius * 0.98, 0.002, eyeRadius * 0.6],
        [0, eyeRadius * 0.68 * eyeOpenH, eyeRadius * 0.84],
        [eyeRadius * 1.02, eyeRadius * 0.1, eyeRadius * 0.62],
      ],
      lashThick,
      lashMat,
      track,
      10,
    );

    headPivot.add(eyeGroup);

    // Sculpted Eyebrow
    const bThick =
      (char.eyebrows === 'thick' ? 0.0072 : char.eyebrows === 'sharp' ? 0.0046 : 0.0056) * browThick;
    const archH = char.eyebrows === 'arched' ? 0.012 : char.eyebrows === 'sharp' ? 0.008 : 0.005;
    addCurvedHairLock(
      headPivot,
      [
        [s * (eyeX - 0.022), eyeY + 0.028 * eyeSize, eyeZ + 0.012],
        [s * eyeX, eyeY + (0.032 + archH) * eyeSize, eyeZ + 0.014],
        [s * (eyeX + 0.026), eyeY + (char.eyebrows === 'sharp' ? 0.034 : 0.025) * eyeSize, eyeZ - 0.002],
      ],
      bThick,
      browMat,
      track,
      10,
    );
  }

  // Sculpted Nose (bridge + tip + nostrils)
  const nWidth = char.noseShape === 'wide' ? 1.25 : char.noseShape === 'sharp' ? 0.82 : char.noseShape === 'button' ? 0.94 : 1.0;
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, -hH * 0.12, hD * 0.94);
  noseGroup.scale.set(noseSize * nWidth, noseSize, noseSize);

  const bridgeGeo = track(
    buildLoftedGeometry(
      [
        { y: -0.018, rx: 0.012, rz: 0.016, z: 0.01 },
        { y: 0.004, rx: 0.009, rz: 0.013, z: 0.005 },
        { y: 0.03, rx: 0.008, rz: 0.008, z: -0.003 },
      ],
      10,
      true,
      true,
    ),
  );
  noseGroup.add(new THREE.Mesh(bridgeGeo, skinMat));

  const tipGeo = track(new THREE.SphereGeometry(char.noseShape === 'button' ? 0.0125 : 0.011, 12, 10));
  const tip = new THREE.Mesh(tipGeo, skinMat);
  tip.scale.set(1.15, 0.86, 1.05);
  tip.position.set(0, -0.016, 0.013);
  noseGroup.add(tip);

  for (const s of [-1, 1]) {
    const wingGeo = track(new THREE.SphereGeometry(0.008, 8, 8));
    const wing = new THREE.Mesh(wingGeo, skinMat);
    wing.position.set(s * 0.011, -0.02, 0.006);
    noseGroup.add(wing);

    const holeGeo = track(new THREE.SphereGeometry(0.0036, 6, 6));
    const hole = new THREE.Mesh(holeGeo, nostrilMat);
    hole.position.set(s * 0.0072, -0.024, 0.009);
    noseGroup.add(hole);
  }
  headPivot.add(noseGroup);

  // Sculpted Mouth & Lips (upper bow + lower lip + inner seam)
  const mouthW = (char.mouthShape === 'wide' ? 1.18 : char.mouthShape === 'full' ? 1.06 : 1.0) * lipSize;
  const mouthFull = (char.mouthShape === 'full' ? 1.28 : 1.0) * lipSize;
  const smileLift = char.mouthShape === 'smile' ? 0.005 : char.mouthShape === 'wide' ? 0.007 : 0;

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -hH * 0.45, hD * 0.86);
  // Upper lip
  addCurvedHairLock(
    mouthGroup,
    [
      [-0.024 * mouthW, smileLift, -0.004],
      [-0.008 * mouthW, 0.005 * mouthFull, 0.007],
      [0, 0.002 * mouthFull, 0.008],
      [0.008 * mouthW, 0.005 * mouthFull, 0.007],
      [0.024 * mouthW, smileLift, -0.004],
    ],
    0.005 * mouthFull,
    lipMat,
    track,
    12,
  );
  // Lower lip
  addCurvedHairLock(
    mouthGroup,
    [
      [-0.021 * mouthW, smileLift - 0.002, -0.005],
      [0, -0.0075 * mouthFull, 0.008],
      [0.021 * mouthW, smileLift - 0.002, -0.005],
    ],
    0.0062 * mouthFull,
    lipMat,
    track,
    10,
  );
  headPivot.add(mouthGroup);

  // Hair & Male Beard
  const hairAccent = track(new THREE.MeshStandardMaterial({ color: isFem ? '#f472b6' : '#334155', roughness: 0.45 }));
  const hairGroup = buildHairGroup(char.hairStyle, hW, hH, hD, hairMat, hairDarkMat, hairAccent, track);
  headPivot.add(hairGroup);

  if (!isFem && char.beardStyle && char.beardStyle !== 'none') {
    const beardGroup = buildBeardGroup(char.beardStyle, hW, hH, hD, beardMat, track);
    headPivot.add(beardGroup);
  }

  // Head Accessories (Glasses / Headphones / Cap)
  if (char.accessory === 'glasses') {
    const frameMat = track(new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.28, metalness: 0.7 }));
    const lensMat = track(new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.2 }));
    for (const s of [-1, 1]) {
      const rimGeo = track(new THREE.TorusGeometry(0.026 * eyeSize, 0.0026, 8, 22));
      const rim = new THREE.Mesh(rimGeo, frameMat);
      rim.position.set(s * eyeX, eyeY, eyeZ + 0.024);
      headPivot.add(rim);
      const lensGeo = track(new THREE.CircleGeometry(0.025 * eyeSize, 20));
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(s * eyeX, eyeY, eyeZ + 0.023);
      headPivot.add(lens);
      // Temple arm back to ear
      addCurvedHairLock(
        headPivot,
        [
          [s * (eyeX + 0.026 * eyeSize), eyeY + 0.004, eyeZ + 0.022],
          [s * hW * 1.02, eyeY + 0.008, 0.012],
          [s * hW * 1.0, eyeY - 0.01, -0.028],
        ],
        0.0022,
        frameMat,
        track,
        8,
      );
    }
    const bridgeBar = track(new THREE.BoxGeometry(0.02, 0.003, 0.003));
    const bridge = new THREE.Mesh(bridgeBar, frameMat);
    bridge.position.set(0, eyeY + 0.004, eyeZ + 0.025);
    headPivot.add(bridge);
  } else if (char.accessory === 'headphones') {
    const hpMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.4 }));
    const accentHp = track(new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4, roughness: 0.25 }));
    const bandGeo = track(new THREE.TorusGeometry(hW * 1.18, 0.012, 10, 28, Math.PI));
    const band = new THREE.Mesh(bandGeo, hpMat);
    band.position.set(0, hH * 0.14, -0.01);
    headPivot.add(band);
    for (const s of [-1, 1]) {
      const cupGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 18));
      const cup = new THREE.Mesh(cupGeo, hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * (hW * 1.14), 0.004, -0.01);
      headPivot.add(cup);
      const ringGeo = track(new THREE.TorusGeometry(0.03, 0.004, 8, 18));
      const ring = new THREE.Mesh(ringGeo, accentHp);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * (hW * 1.29), 0.004, -0.01);
      headPivot.add(ring);
    }
  } else if (char.accessory === 'cap') {
    const capMat = track(new THREE.MeshStandardMaterial({ color: char.clothingColor, roughness: 0.68 }));
    const domeGeo = track(new THREE.SphereGeometry(hW * 1.1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const dome = new THREE.Mesh(domeGeo, capMat);
    dome.scale.set(1.02, hH / hW, hD / hW);
    dome.position.set(0, hH * 0.16, -0.008);
    dome.castShadow = true;
    headPivot.add(dome);
    const visorGeo = track(new THREE.CylinderGeometry(hW * 1.06, hW * 1.12, 0.012, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7));
    const visor = new THREE.Mesh(visorGeo, topAccentMat);
    visor.position.set(0, hH * 0.24, hD * 0.44);
    visor.rotation.x = 0.08;
    visor.castShadow = true;
    headPivot.add(visor);
  }

  // Smooth natural animation controller
  let blinkTimer = 1.6;
  let blinkPhase = 0; // 0 = open, >0 = blinking progress
  let actionState: HumanActionState = 'idle';
  let actionSpeed = 0;
  let carryWeight = 0;
  let actionTimer = 0;

  const setActionState = (action: HumanActionState, speedNorm = 0, weight = 0) => {
    if (action !== actionState) actionTimer = 0;
    actionState = action;
    actionSpeed = clamp(speedNorm, 0, 1.5);
    carryWeight = clamp(weight, 0, 1.5);
  };

  const animate = (timeSec: number, dt: number) => {
    const clampedDt = Math.min(dt, 0.1);
    actionTimer += clampedDt;
    const damp = (cur: number, target: number, lambda = 10) => THREE.MathUtils.damp(cur, target, lambda, clampedDt);

    // Base neutral targets
    let bodyRotX = 0;
    let bodyRotZ = Math.sin(timeSec * 0.7) * 0.01;
    let bodyPosX = Math.sin(timeSec * 0.7) * 0.005;
    let bodyPosY = 0;
    let torsoRotX = 0;
    let legL = 0;
    let legR = 0;
    let armLx = 0.04;
    let armRx = 0.04;
    let armLz = -0.11;
    let armRz = 0.11;
    let elbowLx = -0.14;
    let elbowRx = -0.14;
    let headY = Math.sin(timeSec * 0.55) * 0.055;
    let headX = Math.sin(timeSec * 0.85) * 0.022;

    const breath = Math.sin(timeSec * 1.85);

    if (actionState === 'walk' || actionState === 'run') {
      const isRun = actionState === 'run';
      const freq = isRun ? 10.2 : 6.4;
      const spd = Math.max(0.45, actionSpeed || (isRun ? 1.0 : 0.7));
      const swing = Math.sin(timeSec * freq) * (isRun ? 0.74 : 0.48) * spd;
      const bounce = Math.abs(Math.cos(timeSec * freq)) * (isRun ? 0.048 : 0.024) * spd;
      legL = swing;
      legR = -swing;
      armLx = -swing * (isRun ? 0.9 : 0.65);
      armRx = swing * (isRun ? 0.9 : 0.65);
      elbowLx = isRun ? -0.95 : -0.28;
      elbowRx = isRun ? -0.95 : -0.28;
      torsoRotX = isRun ? 0.14 : 0.05;
      bodyPosY = bounce;
      bodyRotZ = Math.sin(timeSec * freq) * 0.025;
      armLz = -0.13;
      armRz = 0.13;
    } else if (actionState === 'jump') {
      legL = 0.42;
      legR = -0.34;
      armLx = -0.95;
      armRx = -0.75;
      armLz = -0.28;
      armRz = 0.28;
      elbowLx = -0.45;
      elbowRx = -0.45;
      torsoRotX = 0.08;
    } else if (actionState === 'carry') {
      const moving = actionSpeed > 0.08;
      const freq = 5.4;
      const swing = moving ? Math.sin(timeSec * freq) * 0.36 * actionSpeed : 0;
      legL = swing;
      legR = -swing;
      bodyPosY = moving ? Math.abs(Math.cos(timeSec * freq)) * 0.02 : 0;
      // Arms raised forward holding carried furniture
      const lift = -0.82 - carryWeight * 0.12;
      armLx = lift;
      armRx = lift;
      armLz = 0.14;
      armRz = -0.14;
      elbowLx = -0.68;
      elbowRx = -0.68;
      torsoRotX = -0.05 * carryWeight;
    } else if (actionState === 'swim') {
      const stroke = Math.sin(timeSec * 4.8);
      const strokeAlt = Math.cos(timeSec * 4.8);
      bodyRotX = -1.18; // Horizontal swimming tilt
      bodyPosY = 0.58 + Math.sin(timeSec * 2.5) * 0.045;
      legL = Math.sin(timeSec * 8.5) * 0.44;
      legR = -Math.sin(timeSec * 8.5) * 0.44;
      armLx = -1.55 + stroke * 0.95;
      armRx = -1.55 - stroke * 0.95;
      armLz = -0.32 + strokeAlt * 0.22;
      armRz = 0.32 - strokeAlt * 0.22;
      elbowLx = -0.35;
      elbowRx = -0.35;
      headX = 0.55; // Keep head above water surface
    } else if (actionState === 'sit') {
      bodyPosY = -0.42;
      legL = -1.35;
      legR = -1.35;
      armLx = -0.45;
      armRx = -0.45;
      elbowLx = -0.65;
      elbowRx = -0.65;
    } else if (actionState === 'sleep') {
      bodyRotX = -Math.PI * 0.48;
      bodyPosY = 0.42;
      armLx = -0.1;
      armRx = -0.1;
      headX = 0.12;
    } else if (actionState === 'eat' || actionState === 'drink') {
      const cycle = Math.sin(actionTimer * 4.6) * 0.32;
      armRx = -0.95 - Math.max(0, cycle);
      elbowRx = -1.15 - Math.max(0, cycle * 0.4);
      armLx = -0.25;
      elbowLx = -0.45;
      headX = 0.12 + Math.sin(actionTimer * 4.6) * 0.08;
    } else if (actionState === 'shower' || actionState === 'wash') {
      const scrub = Math.sin(actionTimer * 6.2) * 0.28;
      armLx = -0.85 + scrub;
      armRx = -0.85 - scrub;
      elbowLx = -0.95;
      elbowRx = -0.95;
      headY = Math.sin(actionTimer * 2.2) * 0.15;
    } else {
      // Idle
      armLz = -0.09 - breath * 0.012 + Math.sin(timeSec * 0.9) * 0.01;
      armRz = 0.09 + breath * 0.012 - Math.sin(timeSec * 0.9) * 0.01;
    }

    bodyPivot.rotation.x = damp(bodyPivot.rotation.x, bodyRotX, 11);
    bodyPivot.rotation.z = damp(bodyPivot.rotation.z, bodyRotZ, 10);
    bodyPivot.position.x = damp(bodyPivot.position.x, bodyPosX, 10);
    bodyPivot.position.y = damp(bodyPivot.position.y, bodyPosY, 12);
    torsoGroup.rotation.x = damp(torsoGroup.rotation.x, torsoRotX, 10);
    torsoGroup.scale.set(1 + breath * 0.008, 1 + breath * 0.007, 1 + breath * 0.018);

    if (legPivots.length >= 2) {
      legPivots[0].rotation.x = damp(legPivots[0].rotation.x, legL, 12);
      legPivots[1].rotation.x = damp(legPivots[1].rotation.x, legR, 12);
    }
    if (armPivots.length >= 2) {
      armPivots[0].rotation.x = damp(armPivots[0].rotation.x, armLx, 12);
      armPivots[1].rotation.x = damp(armPivots[1].rotation.x, armRx, 12);
      armPivots[0].rotation.z = damp(armPivots[0].rotation.z, armLz, 12);
      armPivots[1].rotation.z = damp(armPivots[1].rotation.z, armRz, 12);
    }
    if (elbowPivots.length >= 2) {
      elbowPivots[0].rotation.x = damp(elbowPivots[0].rotation.x, elbowLx, 12);
      elbowPivots[1].rotation.x = damp(elbowPivots[1].rotation.x, elbowRx, 12);
    }

    // Lifelike head micro-motion
    headPivot.rotation.y = damp(headPivot.rotation.y, headY, 9);
    headPivot.rotation.x = damp(headPivot.rotation.x, headX, 9);

    // Natural blinking every ~3–4.8 seconds
    blinkTimer -= clampedDt;
    if (blinkTimer <= 0 && blinkPhase === 0) {
      blinkPhase = 0.001;
    }
    let lidRot = -0.35;
    if (blinkPhase > 0) {
      blinkPhase += clampedDt * 5.8;
      if (blinkPhase >= 1) {
        blinkPhase = 0;
        blinkTimer = 2.8 + Math.random() * 2.1;
      } else {
        const closeAmt = Math.sin(blinkPhase * Math.PI);
        lidRot = -0.35 + closeAmt * 1.15;
      }
    }
    for (const lid of upperLids) {
      lid.rotation.x = actionState === 'sleep' ? 0.8 : lidRot;
    }
  };

  return {
    group: root,
    headWorldY: headCenterY * heightScale,
    shoulderWorldY: shoulderY * heightScale,
    totalHeight: (headCenterY + hH * 1.15) * heightScale,
    setActionState,
    animate,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
