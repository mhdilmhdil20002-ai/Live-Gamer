import * as THREE from 'three';
import { CatalogItem } from '../types/game';
import { buildBathroom3d, buildKitchen3d, buildWaterCooler3d } from './rooms3d';

export interface BuiltEquipment3d {
  group: THREE.Group;
  toggleCase?: (open?: boolean) => boolean;
  animate?: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMotherboardTex(accent: string): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    // Copper/silver PCB traces
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const y = 12 + i * 10;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(60 + (i % 5) * 28, y);
      ctx.lineTo(80 + (i % 5) * 28, y + 8);
      ctx.lineTo(w, y + 8);
      ctx.stroke();
    }
    // VRM heatsinks
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, 18, 36, 118);
    ctx.fillRect(60, 12, 128, 30);
    ctx.fillStyle = accent;
    ctx.fillRect(24, 24, 6, 106);
    ctx.fillRect(66, 18, 116, 4);
    // CPU socket
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(86, 56, 68, 68);
    // Chipset heatsink
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(160, 178, 74, 58);
    ctx.fillStyle = accent;
    ctx.fillRect(170, 198, 54, 12);
    // Capacitors
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(62, 54 + i * 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // PCIe slots
    ctx.fillStyle = '#475569';
    ctx.fillRect(36, 152, 118, 8);
    ctx.fillRect(36, 184, 118, 8);
    ctx.fillRect(36, 212, 76, 6);
  });
}

function makeMeshGrilleTex(base = '#1e293b', hole = '#020617'): THREE.CanvasTexture {
  const tex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hole;
    for (let y = 4; y < h; y += 8) {
      const off = ((y / 8) % 2) * 4;
      for (let x = 4; x < w; x += 8) {
        ctx.beginPath();
        ctx.arc(x + off, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeCarbonTex(): THREE.CanvasTexture {
  const tex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1f2937' : '#0b1120';
        ctx.fillRect(x, y, 8, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(x, y, 4, 2);
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

function makeWoodTex(hex: string): THREE.CanvasTexture {
  const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 48; i++) {
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      const y = (i / 48) * h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + Math.sin(i) * 5, w * 0.7, y - Math.cos(i) * 5, w, y);
      ctx.stroke();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeScreenTex(accent: string, label: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#090d1f');
    grad.addColorStop(0.55, '#0f172a');
    grad.addColorStop(1, accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Subtle gaming/editor UI dashboard
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.fillRect(24, 22, 290, 152);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(328, 22, 160, 198);
    // Waveform bars / timeline
    ctx.fillStyle = accent;
    for (let i = 0; i < 20; i++) {
      const bh = 16 + Math.abs(Math.sin(i * 0.65)) * 42;
      ctx.fillRect(34 + i * 13, 164 - bh, 8, bh);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(label, 42, 68);
    ctx.fillStyle = 'rgba(226,232,240,0.68)';
    ctx.font = '15px sans-serif';
    ctx.fillText('LIVE STUDIO · 100% READY', 42, 94);
    // Taskbar
    ctx.fillStyle = 'rgba(2,6,23,0.9)';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = accent;
    ctx.fillRect(210, h - 16, 16, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(236, h - 16, 16, 10);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(262, h - 16, 16, 10);
  });
}

function disposeGroupResources(group: THREE.Group, extraTex: THREE.Texture[] = []) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const sm = m as THREE.MeshStandardMaterial;
        if (sm.map) sm.map.dispose();
        m.dispose();
      });
    }
  });
  extraTex.forEach((t) => t.dispose());
}

// =====================================================================
// GAMING PC BUILDER (openable tempered glass side panel + full internals)
// =====================================================================
function buildPc3d(item: CatalogItem, openInitial = false): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const isMini = variant.includes('mini');
  const isDualChamber = variant.includes('dual_chamber') || variant.includes('panoramic');
  const isWater = variant.includes('water');
  const isWhite = item.colorHex.toLowerCase() > '#bbbbbb' || variant.includes('white');
  const accent = item.accentHex || (variant.includes('gold') ? '#fbbf24' : '#38bdf8');
  const isFuture = variant.includes('future') || variant.includes('cyber');

  const w = isMini ? 0.24 : isDualChamber ? 0.34 : 0.26;
  const h = isMini ? 0.32 : isFuture ? 0.56 : 0.52;
  const d = isMini ? 0.32 : 0.52;

  const moboTex = makeMotherboardTex(accent);
  const meshTex = makeMeshGrilleTex(isWhite ? '#e2e8f0' : '#1e293b', isWhite ? '#94a3b8' : '#020617');

  const caseMat = new THREE.MeshStandardMaterial({
    color: item.colorHex,
    metalness: isWhite ? 0.25 : 0.62,
    roughness: isWhite ? 0.3 : 0.34,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: isWhite ? '#cbd5e1' : '#09090b',
    roughness: 0.6,
    metalness: 0.3,
  });
  const rgbMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: item.tier >= 2 ? 1.8 : 0.4,
    roughness: 0.25,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: isWhite ? '#e0f2fe' : '#bae6fd',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
  });

  // 4 sculpted rubber feet
  const footGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.028, 12);
  [[-w / 2 + 0.04, -d / 2 + 0.05], [w / 2 - 0.04, -d / 2 + 0.05], [-w / 2 + 0.04, d / 2 - 0.05], [w / 2 - 0.04, d / 2 - 0.05]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, innerMat);
    foot.position.set(fx, 0.014, fz);
    group.add(foot);
  });

  const cy = 0.028 + h / 2;

  // Hollow shell panels (so you genuinely see INSIDE through the glass panel!)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.018, h, d), caseMat);
  rightWall.position.set(w / 2 - 0.009, cy, 0);
  const topWall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, d), caseMat);
  topWall.position.set(0, 0.028 + h - 0.011, 0);
  const botWall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, d), caseMat);
  botWall.position.set(0, 0.028 + 0.011, 0);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.022), caseMat);
  backWall.position.set(0, cy, -d / 2 + 0.011);
  // Front panel: mesh airflow or glass panoramic
  const frontMat = isDualChamber ? glassMat : new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.55, metalness: 0.4 });
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.022), frontMat);
  frontWall.position.set(0, cy, d / 2 - 0.011);
  // Top IO panel (power button + USB ports)
  const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12), rgbMat);
  pwrBtn.position.set(w * 0.2, 0.028 + h + 0.002, d / 2 - 0.05);
  const usb1 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.01), new THREE.MeshStandardMaterial({ color: '#0284c7' }));
  usb1.position.set(-w * 0.1, 0.028 + h + 0.002, d / 2 - 0.05);
  group.add(rightWall, topWall, botWall, backWall, frontWall, pwrBtn, usb1);

  // Futuristic diagonal trim bar
  if (isFuture) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.04, d * 0.72), rgbMat);
    fin.position.set(0, 0.028 + h + 0.018, 0.02);
    fin.rotation.x = 0.08;
    group.add(fin);
  }

  // --- PSU Shroud ---
  const psuH = isMini ? 0.06 : 0.11;
  const psu = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, psuH, d - 0.05), innerMat);
  psu.position.set(0.01, 0.04 + psuH / 2, 0);
  const psuBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.04), rgbMat);
  psuBadge.rotation.y = -Math.PI / 2;
  psuBadge.position.set(-w / 2 + 0.03, 0.04 + psuH / 2, 0.02);
  group.add(psu, psuBadge);

  // --- Motherboard PCB (mounted facing -X glass side!) ---
  const moboH = h - psuH - 0.09;
  const moboD = d * 0.6;
  const mobo = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, moboH, moboD),
    new THREE.MeshStandardMaterial({ map: moboTex, roughness: 0.42, metalness: 0.28 }),
  );
  mobo.position.set(w / 2 - 0.048, 0.04 + psuH + moboH / 2 + 0.02, -d * 0.14);
  group.add(mobo);

  // --- CPU Cooler / AIO Pump Head ---
  const cpuY = 0.04 + psuH + moboH * 0.66;
  const cpuZ = -d * 0.14;
  if (isWater) {
    const block = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.05, 18), rgbMat);
    block.rotation.z = Math.PI / 2;
    block.position.set(w / 2 - 0.082, cpuY, cpuZ);
    // Reservoir cylinder + coolant
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h * 0.48, 16), glassMat);
    res.position.set(0.02, 0.04 + psuH + h * 0.28, d * 0.26);
    const coolant = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h * 0.38, 14), rgbMat);
    coolant.position.set(0.02, 0.04 + psuH + h * 0.25, d * 0.26);
    // Hard-line cooling tubes!
    const tube1 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(w / 2 - 0.1, cpuY + 0.02, cpuZ),
        new THREE.Vector3(-0.02, cpuY + 0.05, cpuZ + 0.09),
        new THREE.Vector3(0.02, 0.04 + psuH + h * 0.42, d * 0.26),
      ]), 16, 0.009, 8, false),
      rgbMat,
    );
    const tube2 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(w / 2 - 0.1, cpuY - 0.02, cpuZ),
        new THREE.Vector3(-0.03, cpuY - 0.08, cpuZ + 0.12),
        new THREE.Vector3(0.02, 0.04 + psuH + h * 0.16, d * 0.26),
      ]), 16, 0.009, 8, false),
      rgbMat,
    );
    group.add(block, res, coolant, tube1, tube2);
  } else {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.075), metalMat);
    tower.position.set(w / 2 - 0.11, cpuY, cpuZ);
    const fanFace = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 6, 16), rgbMat);
    fanFace.position.set(w / 2 - 0.11, cpuY, cpuZ + 0.04);
    group.add(tower, fanFace);
  }

  // --- 4 Glowing RAM DIMMs ---
  for (let i = 0; i < 4; i++) {
    const ram = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.095, 0.008), rgbMat);
    ram.position.set(w / 2 - 0.074, cpuY + 0.01, cpuZ + 0.075 + i * 0.014);
    group.add(ram);
  }

  // --- Multi-fan GPU Shroud + Backplate + Braided Power Cable ---
  const gpuLen = isMini ? 0.19 : 0.29;
  const gpuY = 0.04 + psuH + moboH * 0.34;
  const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.046, gpuLen), isWhite ? caseMat : new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.6, roughness: 0.32 }));
  gpuBody.position.set(w / 2 - 0.12, gpuY, -0.05);
  const gpuLed = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, gpuLen * 0.68), rgbMat);
  gpuLed.position.set(w / 2 - 0.182, gpuY + 0.01, -0.05);
  // GPU braided cable looping downward into PSU shroud
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(w / 2 - 0.15, gpuY + 0.015, 0.06),
      new THREE.Vector3(-0.04, gpuY - 0.03, 0.1),
      new THREE.Vector3(-0.02, 0.04 + psuH, 0.09),
    ]), 10, 0.007, 6, false),
    isWhite ? caseMat : rgbMat,
  );
  group.add(gpuBody, gpuLed, cable);

  // --- Spinning RGB Fans (Front 3 + Rear 1) ---
  const spinners: THREE.Object3D[] = [];
  const makeFan = (x: number, y: number, z: number, ry: number, rad = 0.055) => {
    const f = new THREE.Group();
    f.position.set(x, y, z);
    f.rotation.y = ry;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.007, 8, 18), rgbMat);
    const hub = new THREE.Group();
    const center = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 10), innerMat);
    center.rotation.x = Math.PI / 2;
    hub.add(center);
    for (let b = 0; b < 5; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.72, 0.016, 0.005), metalMat);
      const a = (b / 5) * Math.PI * 2;
      blade.position.set(Math.cos(a) * rad * 0.45, Math.sin(a) * rad * 0.45, 0);
      blade.rotation.z = a;
      blade.rotation.x = 0.35;
      hub.add(blade);
    }
    f.add(ring, hub);
    spinners.push(hub);
    return f;
  };
  const fanCount = isMini ? 2 : 3;
  for (let i = 0; i < fanCount; i++) {
    group.add(makeFan(0, 0.04 + psuH + 0.02 + i * (isMini ? 0.1 : 0.12), d / 2 - 0.036, 0, isMini ? 0.042 : 0.054));
  }
  group.add(makeFan(0, cpuY + 0.02, -d / 2 + 0.04, 0, isMini ? 0.038 : 0.048));

  // --- HINGED TEMPERED GLASS SIDE PANEL (left side -X, pivots from rear edge!) ---
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-w / 2, cy, -d / 2 + 0.02);
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.012, h - 0.03, d - 0.04), glassMat);
  glassPane.position.set(0, 0, d / 2 - 0.02);
  // Thin dark bezel border around glass
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, d - 0.03), innerMat);
  frameTop.position.set(0, h / 2 - 0.026, d / 2 - 0.02);
  const frameBot = frameTop.clone();
  frameBot.position.y = -h / 2 + 0.026;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.06, 0.02), metalMat);
  tab.position.set(-0.01, 0, d - 0.06);
  doorPivot.add(glassPane, frameTop, frameBot, tab);
  group.add(doorPivot);

  let isOpen = openInitial;
  let openAngle = openInitial ? -1.45 : 0;
  doorPivot.rotation.y = openAngle;

  return {
    group,
    toggleCase: (open) => {
      isOpen = open ?? !isOpen;
      return isOpen;
    },
    animate: (dt) => {
      const target = isOpen ? -1.45 : 0;
      openAngle = THREE.MathUtils.lerp(openAngle, target, Math.min(1, dt * 7));
      doorPivot.rotation.y = openAngle;
      spinners.forEach((s) => { s.rotation.z += dt * 7.5; });
    },
    dispose: () => disposeGroupResources(group, [moboTex, meshTex]),
  };
}

// =====================================================================
// KEYBOARD BUILDER (InstancedMesh individual keycaps + RGB underglow!)
// =====================================================================
function buildKeyboard3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const is60 = variant.includes('60');
  const is65 = variant.includes('65');
  const is75 = variant.includes('75');
  const isTkl = variant.includes('tkl') || variant.includes('retro');
  const isSplit = variant.includes('split');
  const isWireless = variant.includes('wireless') || variant.includes('65') || variant.includes('slim');
  const hasWrist = variant.includes('full_pro') || variant.includes('luxury') || variant.includes('walnut');

  const cols = is60 ? 14 : is65 ? 15 : is75 ? 15 : isTkl ? 17 : 20;
  const rows = is60 || is65 ? 5 : 6;
  const pitch = 0.022;
  const kw = cols * pitch + 0.028;
  const kd = rows * pitch + 0.028;
  const kh = 0.022;

  const frameMat = new THREE.MeshStandardMaterial({ color: item.colorHex, roughness: 0.35, metalness: 0.35 });
  const keyMat = new THREE.MeshStandardMaterial({ color: item.colorHex === '#09090b' || item.colorHex === '#0f172a' ? '#27272a' : '#f8fafc', roughness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: item.tier >= 2 ? 1.15 : 0.25, roughness: 0.25 });

  const makeBoardHalf = (cCount: number, xOffset: number, rotY = 0) => {
    const sub = new THREE.Group();
    const bw = cCount * pitch + 0.026;
    const base = new THREE.Mesh(new THREE.BoxGeometry(bw, kh, kd), frameMat);
    base.position.y = kh / 2;
    sub.add(base);
    // RGB underglow skirt
    const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.004, 0.005, kd + 0.004), accentMat);
    rgbStrip.position.y = 0.004;
    sub.add(rgbStrip);

    // Individual sculpted keycaps via InstancedMesh!
    const total = cCount * rows;
    const capGeo = new THREE.BoxGeometry(pitch * 0.82, 0.011, pitch * 0.82);
    const caps = new THREE.InstancedMesh(capGeo, keyMat, total);
    const dummy = new THREE.Object3D();
    const colObj = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cCount; c++) {
        dummy.position.set(
          -bw / 2 + 0.013 + (c + 0.5) * pitch,
          kh + 0.004 + (rows - r) * 0.001,
          -kd / 2 + 0.013 + (r + 0.5) * pitch,
        );
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        caps.setMatrixAt(idx, dummy.matrix);
        // Escape / Enter / Arrow accents
        if ((r === 0 && c === 0) || (r === rows - 2 && c === cCount - 1) || (r === rows - 1 && c >= 3 && c <= 6)) {
          colObj.set(accent);
        } else {
          colObj.set(item.colorHex === '#fdf2f8' ? '#fce7f3' : item.colorHex === '#fef3c7' ? '#fde68a' : '#334155');
        }
        caps.setColorAt(idx, colObj);
        idx++;
      }
    }
    caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    sub.add(caps);

    // Spacebar highlight
    const space = new THREE.Mesh(new THREE.BoxGeometry(pitch * 4.5, 0.012, pitch * 0.82), keyMat);
    space.position.set(-bw * 0.06, kh + 0.006, kd / 2 - 0.024);
    sub.add(space);

    // Rotary CNC volume knob for 75% gasket/cyber models
    if (variant.includes('knob') || variant.includes('cyber')) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 16), accentMat);
      knob.position.set(bw / 2 - 0.02, kh + 0.01, -kd / 2 + 0.022);
      sub.add(knob);
    }

    sub.position.x = xOffset;
    sub.rotation.y = rotY;
    sub.rotation.x = 0.09; // realistic typing tilt
    return sub;
  };

  if (isSplit) {
    group.add(makeBoardHalf(7, -0.14, 0.14), makeBoardHalf(7, 0.14, -0.14));
  } else {
    group.add(makeBoardHalf(cols, 0, 0));
  }

  // Optional padded wrist rest
  if (hasWrist) {
    const rest = new THREE.Mesh(new THREE.BoxGeometry(kw, 0.016, 0.075), new THREE.MeshStandardMaterial({ color: variant.includes('walnut') ? '#78350f' : '#1e293b', roughness: 0.78 }));
    rest.position.set(0, 0.008, kd / 2 + 0.044);
    group.add(rest);
  }

  // Coiled aviator USB cable or tiny wireless receiver
  if (!isWireless) {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-kw * 0.28, 0.014, -kd / 2),
      new THREE.Vector3(-kw * 0.28, 0.012, -kd / 2 - 0.08),
      new THREE.Vector3(-kw * 0.14, 0.012, -kd / 2 - 0.09),
      new THREE.Vector3(0, 0.012, -kd / 2 - 0.09),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 14, 0.005, 8, false), accentMat);
    group.add(cable);
  } else {
    const dongle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.012), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85 }));
    dongle.position.set(kw / 2 + 0.03, 0.006, -0.02);
    group.add(dongle);
  }

  return { group, dispose: () => disposeGroupResources(group) };
}

// =====================================================================
// SCULPTED GAMING MOUSE BUILDER
// =====================================================================
function buildMouse3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const isVertical = variant.includes('vertical');
  const isHoney = variant.includes('honey') || variant.includes('mag');
  const isMmo = variant.includes('mmo');
  const isWired = variant.includes('wired');

  const bodyMat = new THREE.MeshStandardMaterial({
    color: item.colorHex,
    roughness: variant.includes('gold') || variant.includes('mag') ? 0.22 : 0.34,
    metalness: variant.includes('gold') || variant.includes('mag') ? 0.78 : 0.18,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: item.tier >= 2 ? 1.3 : 0.2,
    roughness: 0.25,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.5 });

  // Sculpted dome shell
  const shellGeo = new THREE.SphereGeometry(0.036, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const shell = new THREE.Mesh(shellGeo, bodyMat);
  if (isVertical) {
    shell.scale.set(0.95, 1.55, 1.68);
    shell.rotation.z = -0.78;
    shell.position.set(0, 0.028, 0);
  } else {
    shell.scale.set(0.94, 0.96, 1.66);
    shell.position.set(0, 0.008, 0);
  }
  group.add(shell);

  // Flat PTFE skate base plate + RGB underglow trim
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.008, 20), isWired ? darkMat : accentMat);
  basePlate.scale.set(0.92, 1, 1.62);
  basePlate.position.y = 0.005;
  group.add(basePlate);

  // Split L/R button groove & knurled scroll wheel
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.012, 0.044), darkMat);
  seam.position.set(0, isVertical ? 0.056 : 0.037, -0.028);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.007, 14), accentMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(isVertical ? 0.022 : 0, isVertical ? 0.054 : 0.037, -0.024);
  const dpiBtn = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.005, 0.009), darkMat);
  dpiBtn.position.set(0, isVertical ? 0.062 : 0.04, -0.007);
  group.add(seam, wheel, dpiBtn);

  // Side thumb buttons (12 macro buttons for MMO!)
  if (isMmo) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const mb = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.007), accentMat);
        mb.position.set(-0.032, 0.016 + r * 0.007, -0.02 + c * 0.011);
        group.add(mb);
      }
    }
  } else {
    const sb1 = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.016), darkMat);
    sb1.position.set(-0.031, 0.022, -0.016);
    const sb2 = sb1.clone();
    sb2.position.z = 0.004;
    group.add(sb1, sb2);
  }

  // Honeycomb cutout dot pattern on palm
  if (isHoney) {
    for (let r = 0; r < 3; r++) {
      for (let c = -1; c <= 1; c++) {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 6), darkMat);
        hole.position.set(c * 0.012, 0.038 - Math.abs(c) * 0.002 - r * 0.003, 0.012 + r * 0.013);
        group.add(hole);
      }
    }
  }

  if (isWired) {
    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.012, -0.056),
        new THREE.Vector3(0, 0.006, -0.1),
        new THREE.Vector3(0.03, 0.006, -0.15),
      ]), 10, 0.003, 6, false),
      darkMat,
    );
    group.add(cord);
  }

  return { group, dispose: () => disposeGroupResources(group) };
}

// =====================================================================
// MONITOR BUILDER (flat, curved, ultrawide, superwide 49", dual, triple, vertical)
// =====================================================================
function buildMonitor3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const isDual = variant.includes('dual');
  const isTriple = variant.includes('triple');
  const isSuper = variant.includes('superwide') || variant.includes('49');
  const isUltra = variant.includes('ultra');
  const isCurved = variant.includes('curved') || isSuper || isUltra;
  const isHooded = variant.includes('360') || variant.includes('500');
  const isWhite = item.colorHex.toLowerCase() > '#bbbbbb' || variant.includes('white');

  const label = isSuper ? '49" OLED' : isUltra ? '34" OLED' : isTriple ? 'TRIPLE RIG' : isDual ? 'DUAL 144Hz' : item.specs?.split(' ')[0] || 'STUDIO';
  const screenTex = makeScreenTex(accent, label);
  const frameMat = new THREE.MeshStandardMaterial({ color: isWhite ? '#f1f5f9' : '#0f172a', roughness: 0.34, metalness: 0.45 });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: '#ffffff',
    emissiveMap: screenTex,
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.12,
  });
  const rgbMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.4 });
  const standMat = new THREE.MeshStandardMaterial({ color: isWhite ? '#cbd5e1' : '#334155', metalness: 0.72, roughness: 0.25 });

  const makePanel = (pw: number, ph: number, x: number, y: number, z: number, ry = 0, curved = false) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    p.rotation.y = ry;
    if (curved) {
      const segs = 16;
      const arc = 0.46;
      const radius = pw / arc;
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.015, radius + 0.015, ph + 0.025, segs, 1, true, Math.PI - arc / 2, arc),
        new THREE.MeshStandardMaterial({ color: isWhite ? '#f1f5f9' : '#0f172a', roughness: 0.35, side: THREE.DoubleSide }),
      );
      bezel.position.z = radius;
      const scr = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, ph - 0.01, segs, 1, true, Math.PI - (arc * 0.96) / 2, arc * 0.96),
        new THREE.MeshStandardMaterial({ map: screenTex, emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 0.55, side: THREE.BackSide }),
      );
      scr.position.z = radius - 0.002;
      p.add(bezel, scr);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.028), frameMat);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.032, ph - 0.036), screenMat);
      scr.position.z = 0.016;
      // Rear vent groove & RGB ring
      const rearGlow = new THREE.Mesh(new THREE.TorusGeometry(Math.min(pw, ph) * 0.24, 0.006, 8, 22), rgbMat);
      rearGlow.position.z = -0.017;
      p.add(body, scr, rearGlow);
      if (isHooded) {
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.012, ph, 0.14), frameMat);
        wingL.position.set(-pw / 2, 0, 0.06);
        const wingR = wingL.clone();
        wingR.position.x = pw / 2;
        p.add(wingL, wingR);
      }
    }
    return p;
  };

  // Weighted V-stand base + adjustable neck
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.045), standMat);
  neck.position.set(0, 0.18, -0.06);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.018, 0.24), standMat);
  legL.position.set(-0.1, 0.01, -0.01);
  legL.rotation.y = 0.42;
  const legR = legL.clone();
  legR.position.x = 0.1;
  legR.rotation.y = -0.42;
  group.add(neck, legL, legR);

  if (isTriple) {
    group.add(
      makePanel(0.62, 0.36, 0, 0.34, 0, 0, false),
      makePanel(0.56, 0.34, -0.56, 0.34, 0.14, 0.42, false),
      makePanel(0.56, 0.34, 0.56, 0.34, 0.14, -0.42, false),
    );
  } else if (isDual) {
    group.add(
      makePanel(0.62, 0.36, -0.32, 0.34, 0.04, 0.18, false),
      makePanel(0.62, 0.36, 0.32, 0.34, 0.04, -0.18, false),
    );
  } else if (isUltra) {
    // Ultrawide + Vertical Chat screen
    group.add(
      makePanel(0.92, 0.4, -0.12, 0.34, 0, 0, true),
      makePanel(0.32, 0.54, 0.52, 0.36, 0.08, -0.34, false),
    );
  } else if (isSuper) {
    group.add(makePanel(1.22, 0.38, 0, 0.34, -0.02, 0, true));
  } else if (isCurved) {
    group.add(makePanel(0.76, 0.42, 0, 0.34, 0, 0, true));
  } else {
    const pw = variant.includes('22') ? 0.54 : variant.includes('24') ? 0.6 : 0.72;
    const ph = variant.includes('22') ? 0.32 : variant.includes('24') ? 0.36 : 0.42;
    group.add(makePanel(pw, ph, 0, 0.34, 0, 0, false));
  }

  return { group, dispose: () => disposeGroupResources(group, [screenTex]) };
}

// =====================================================================
// GAMING DESK BUILDER
// =====================================================================
function buildDesk3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const isL = variant.includes('l_shape');
  const isStanding = variant.includes('standing');
  const isDualTier = variant.includes('dual_tier');
  const isCarbon = variant.includes('carbon') || variant.includes('esports') || variant.includes('ultimate');
  const isRgb = variant.includes('rgb') || variant.includes('ultimate') || variant.includes('carbon');
  const isLux = variant.includes('luxury') || variant.includes('walnut');

  const w = variant.includes('compact') ? 1.35 : variant.includes('xl') || variant.includes('ultimate') ? 2.1 : 1.7;
  const d = 0.82;
  const h = 0.76;

  const topTex = isCarbon ? makeCarbonTex() : makeWoodTex(item.colorHex);
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: isCarbon ? 0.34 : 0.46, metalness: isCarbon ? 0.25 : 0.08 });
  const legMat = new THREE.MeshStandardMaterial({ color: isLux ? '#1c1917' : '#1f2937', metalness: 0.7, roughness: 0.28 });
  const rgbMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.5 });

  // Thick beveled tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), topMat);
  top.position.set(0, h, 0);
  group.add(top);

  if (isRgb) {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, d * 0.92), rgbMat);
    railL.position.set(-w / 2 - 0.005, h + 0.012, 0);
    const railR = railL.clone();
    railR.position.x = w / 2 + 0.005;
    group.add(railL, railR);
  }

  // L-shape side extension wing
  if (isL) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.92), topMat);
    wing.position.set(-w / 2 + 0.34, h, 0.82);
    const wingLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.6), legMat);
    wingLeg.position.set(-w / 2 + 0.34, h / 2, 1.2);
    group.add(wing, wingLeg);
  }

  // Raised monitor riser shelf
  if (isDualTier) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.032, 0.26), topMat);
    riser.position.set(0, h + 0.13, -d / 2 + 0.14);
    [-w * 0.32, 0, w * 0.32].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), legMat);
      p.position.set(px, h + 0.07, -d / 2 + 0.14);
      group.add(p);
    });
    group.add(riser);
  }

  // Side drawer pedestals (wood/luxury/ultimate) OR Z/T gaming legs
  if (isLux || variant.includes('ultimate')) {
    [-w / 2 + 0.22, w / 2 - 0.22].forEach((px) => {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.38, h - 0.03, d - 0.08), isLux ? topMat : legMat);
      ped.position.set(px, (h - 0.03) / 2, 0);
      group.add(ped);
      [0.2, 0.44, 0.64].forEach((dy) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.02), new THREE.MeshStandardMaterial({ color: isLux ? '#fbbf24' : '#94a3b8', metalness: 0.9 }));
        handle.position.set(px, dy, d / 2 - 0.035);
        group.add(handle);
      });
    });
  } else {
    [-w / 2 + 0.16, w / 2 - 0.16].forEach((lx) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, d - 0.1), legMat);
      foot.position.set(lx, 0.02, 0);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.065, h - 0.04, isStanding ? 0.12 : 0.07), legMat);
      col.position.set(lx, h / 2, 0);
      if (variant.includes('zleg')) col.rotation.x = 0.24;
      group.add(foot, col);
    });
    // Rear cable management tray
    const tray = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.08, 0.12), legMat);
    tray.position.set(0, h - 0.12, -d / 2 + 0.12);
    group.add(tray);
  }

  // Cup holder + headset hook + standing control keypad
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.055, 14), legMat);
  cup.position.set(w / 2 - 0.04, h - 0.02, 0.22);
  group.add(cup);
  if (isStanding) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.05), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.6 }));
    pad.position.set(w / 2 - 0.22, h - 0.025, d / 2 + 0.01);
    group.add(pad);
  }

  return { group, dispose: () => disposeGroupResources(group, [topTex]) };
}

// =====================================================================
// MICROPHONE BUILDER (boom arm, shock mount, pop filter, mesh grille)
// =====================================================================
function buildMic3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const isBoom = variant.includes('boom') || variant.includes('xlr');
  const isGold = variant.includes('gold') || variant.includes('tube');
  const isWhite = item.colorHex.toLowerCase() > '#bbbbbb' || variant.includes('white');
  const grilleTex = makeMeshGrilleTex(isGold ? '#fbbf24' : '#94a3b8', '#0f172a');

  const bodyMat = new THREE.MeshStandardMaterial({ color: item.colorHex, metalness: isWhite ? 0.2 : 0.72, roughness: 0.28 });
  const grilleMat = new THREE.MeshStandardMaterial({ map: grilleTex, metalness: 0.8, roughness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: item.tier >= 2 ? 1.2 : 0.3 });
  const armMat = new THREE.MeshStandardMaterial({ color: isWhite ? '#e2e8f0' : '#1e293b', metalness: 0.65, roughness: 0.3 });

  const micCap = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 16), bodyMat);
  const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.032, 0.085, 16), grilleMat);
  grille.position.y = 0.08;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), grilleMat);
  dome.position.y = 0.12;
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.004, 8, 18), accentMat);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.035;
  const gainKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10), armMat);
  gainKnob.rotation.x = Math.PI / 2;
  gainKnob.position.set(0, -0.025, 0.034);
  micCap.add(body, grille, dome, ledRing, gainKnob);

  if (variant.includes('condenser') || isGold || variant.includes('rgb')) {
    // Shock mount ring + pop filter
    const shock = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.006, 8, 20), armMat);
    shock.rotation.x = Math.PI / 2;
    shock.position.y = 0.01;
    const popFilter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.006, 20),
      new THREE.MeshStandardMaterial({ color: '#09090b', transparent: true, opacity: 0.72, roughness: 0.9 }),
    );
    popFilter.rotation.x = Math.PI / 2;
    popFilter.position.set(0, 0.08, 0.075);
    micCap.add(shock, popFilter);
  }

  if (isBoom) {
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.07), armMat);
    clamp.position.set(-0.22, 0.045, 0);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.08, 0),
      new THREE.Vector3(-0.18, 0.36, 0),
      new THREE.Vector3(0.04, 0.34, 0),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.012, 8, false), armMat);
    micCap.position.set(0.04, 0.28, 0);
    micCap.rotation.z = 0.32;
    group.add(clamp, arm, micCap);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.022, 20), armMat);
    base.position.y = 0.011;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 12), armMat);
    stem.position.y = 0.085;
    micCap.position.y = 0.18;
    group.add(base, stem, micCap);
  }

  return { group, dispose: () => disposeGroupResources(group, [grilleTex]) };
}

// =====================================================================
// HEADSET & HEADPHONES BUILDER
// =====================================================================
function buildHeadset3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const accent = item.accentHex || '#38bdf8';
  const isPro = item.tier >= 3 || (item.variant || '').includes('dac') || (item.variant || '').includes('gold');
  const bandMat = new THREE.MeshStandardMaterial({ color: item.colorHex, roughness: 0.36, metalness: 0.28 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: item.tier >= 2 ? 1.1 : 0.25, roughness: 0.25 });
  const forkMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.22 });

  // Sculpted display stand for pro/luxury headsets
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.018, 20), isPro ? accentMat : forkMat);
  stand.position.y = 0.009;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.32, 12), forkMat);
  pole.position.set(0, 0.16, -0.02);
  group.add(stand, pole);

  // Curved headband resting on stand
  const head = new THREE.Group();
  head.position.set(0, 0.19, 0);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 12, 26, Math.PI), bandMat);
  arch.position.y = 0.04;
  head.add(arch);

  [-0.112, 0.112].forEach((ex, i) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 8), forkMat);
    fork.position.set(ex, 0.015, 0);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.036, 20), bandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(ex, -0.035, 0);
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.016, 10, 20), cushionMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(ex + (i === 0 ? 0.018 : -0.018), -0.035, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.004, 8, 20), accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(ex + (i === 0 ? -0.019 : 0.019), -0.035, 0);
    head.add(fork, cup, cushion, ring);
  });

  // Detachable boom mic on left cup
  const boomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, -0.05, 0.01),
    new THREE.Vector3(-0.11, -0.075, 0.075),
    new THREE.Vector3(-0.045, -0.075, 0.115),
  ]);
  const boom = new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 12, 0.005, 6, false), forkMat);
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), cushionMat);
  foam.position.set(-0.042, -0.075, 0.118);
  head.add(boom, foam);
  group.add(head);

  return { group, dispose: () => disposeGroupResources(group) };
}

// =====================================================================
// GAME CONTROLLER BUILDER (Xbox/PS/Retro/Arcade Stick/Racing Mini-Wheel)
// =====================================================================
function buildController3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const accent = item.accentHex || '#38bdf8';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: item.colorHex,
    roughness: variant.includes('gold') ? 0.2 : 0.34,
    metalness: variant.includes('gold') ? 0.8 : 0.22,
    transparent: variant.includes('clear'),
    opacity: variant.includes('clear') ? 0.72 : 1,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: item.tier >= 2 ? 1.0 : 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.55 });

  if (variant.includes('arcade')) {
    // FighterPro Arcade Stick Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.068, 0.22), bodyMat);
    deck.position.y = 0.034;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 10), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9 }));
    shaft.position.set(-0.11, 0.095, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.18 }));
    ball.position.set(-0.11, 0.132, 0);
    group.add(deck, shaft, ball);
    const bCols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.012, 14), new THREE.MeshStandardMaterial({ color: bCols[c], roughness: 0.25 }));
        btn.position.set(0.01 + c * 0.042, 0.072, -0.028 + r * 0.044);
        group.add(btn);
      }
    }
    return { group, dispose: () => disposeGroupResources(group) };
  }

  if (variant.includes('racing')) {
    // MiniApex Racing Sim Wheel
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.16), darkMat);
    base.position.set(0, 0.06, -0.04);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 12, 28), bodyMat);
    rim.position.set(0, 0.16, 0.06);
    rim.rotation.x = -0.3;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.046, 0.044), accentMat);
    stripe.position.set(0, 0.295, 0.02);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 16), darkMat);
    hub.rotation.x = Math.PI / 2 - 0.3;
    hub.position.set(0, 0.16, 0.05);
    group.add(base, rim, stripe, hub);
    return { group, dispose: () => disposeGroupResources(group) };
  }

  // Standard sculpted twin-grip gamepad
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.095), bodyMat);
  bridge.position.y = 0.032;
  bridge.rotation.x = 0.18;
  [-0.088, 0.088].forEach((gx, i) => {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.075, 8, 12), bodyMat);
    grip.position.set(gx, 0.022, 0.045);
    grip.rotation.x = 1.25;
    grip.rotation.z = i === 0 ? -0.32 : 0.32;
    group.add(grip);
  });
  // Lightbar / touchpad
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.008, 0.042), accentMat);
  bar.position.set(0, 0.05, -0.022);
  // Dual thumbsticks
  [[-0.042, 0.014], [0.034, 0.02]].forEach(([sx, sz]) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.018, 12), darkMat);
    stalk.position.set(sx, 0.056, sz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 14), darkMat);
    cap.position.set(sx, 0.066, sz);
    group.add(stalk, cap);
  });
  // D-pad cross
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.01), darkMat);
  d1.position.set(-0.058, 0.052, -0.015);
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.03), darkMat);
  d2.position.set(-0.058, 0.052, -0.015);
  // ABXY colored buttons
  [[0.062, -0.026, '#22c55e'], [0.074, -0.014, '#ef4444'], [0.05, -0.014, '#38bdf8'], [0.062, -0.002, '#f59e0b']].forEach(([bx, bz, bc]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), new THREE.MeshStandardMaterial({ color: bc as string, roughness: 0.25 }));
    btn.position.set(bx as number, 0.052, bz as number);
    group.add(btn);
  });
  group.add(bridge, bar, d1, d2);
  return { group, dispose: () => disposeGroupResources(group) };
}

// =====================================================================
// GENERIC FURNITURE / DECOR / APPLIANCE PREVIEW
// =====================================================================
function buildMisc3d(item: CatalogItem): BuiltEquipment3d {
  const group = new THREE.Group();
  const variant = item.variant || item.id;
  const mat = new THREE.MeshStandardMaterial({ color: item.colorHex, roughness: 0.45, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.2 });
  const accentHex = item.accentHex || item.colorHex;
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: item.slot === 'lighting' || item.slot === 'decor' || item.slot === 'ceiling_light' || item.slot === 'floor_lamp' ? 1.15 : 0.12,
  });

  switch (item.slot) {
    case 'chair': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.34), darkMat);
        sp.position.set(Math.sin(a) * 0.16, 0.07, Math.cos(a) * 0.16);
        sp.rotation.y = a;
        group.add(sp);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.38, 12), darkMat);
      post.position.y = 0.26;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.52), mat);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.78, 0.08), mat);
      back.position.set(0, 0.88, -0.24);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.07), darkMat);
      pillow.position.set(0, 1.18, -0.2);
      group.add(post, seat, back, pillow);
      break;
    }
    case 'sofa': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.38, 0.84), mat);
      seat.position.y = 0.22;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.56, 0.18), mat);
      back.position.set(0, 0.56, -0.33);
      const aL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.84), mat);
      aL.position.set(-0.84, 0.34, 0);
      const aR = aL.clone();
      aR.position.x = 0.84;
      group.add(seat, back, aL, aR);
      break;
    }
    case 'bed': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.0), darkMat);
      frame.position.y = 0.16;
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.96, 0.12), mat);
      head.position.set(0, 0.48, -0.96);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 1.82), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
      mattress.position.y = 0.42;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.15), mat);
      blanket.position.set(0, 0.5, 0.34);
      group.add(frame, head, mattress, blanket);
      break;
    }
    case 'camera': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), darkMat);
      body.position.y = 0.12;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 20), new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.9, roughness: 0.12 }));
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.12, 0.12);
      const rec = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 }));
      rec.position.set(0.08, 0.16, 0.085);
      group.add(body, lens, rec);
      break;
    }
    case 'speakers': {
      [-0.14, 0.14].forEach((sx) => {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.18), darkMat);
        cab.position.set(sx, 0.14, 0);
        const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35 }));
        woofer.rotation.x = Math.PI / 2;
        woofer.position.set(sx, 0.1, 0.09);
        const tweet = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 14), accentMat);
        tweet.rotation.x = Math.PI / 2;
        tweet.position.set(sx, 0.21, 0.09);
        group.add(cab, woofer, tweet);
      });
      break;
    }
    case 'green_screen': {
      const greenMat = new THREE.MeshStandardMaterial({ color: item.colorHex || '#16a34a', roughness: 0.88, metalness: 0.02 });
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 0.26), darkMat);
      standBase.position.y = 0.045;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.72, 0.025), greenMat);
      screen.position.y = 0.96;
      [-0.72, 0.72].forEach((px) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.82, 10), chromeMat);
        pole.position.set(px, 0.94, -0.02);
        group.add(pole);
      });
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.54, 10), chromeMat);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 1.83, -0.02);
      group.add(standBase, screen, topBar);
      break;
    }
    case 'bathtub': {
      const tubMat = new THREE.MeshStandardMaterial({ color: item.colorHex || '#f8fafc', roughness: 0.22, metalness: 0.08 });
      const waterMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.58, roughness: 0.08 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.78), tubMat);
      base.position.y = 0.07;
      const wallF = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.09), tubMat);
      wallF.position.set(0, 0.34, 0.345);
      const wallB = wallF.clone();
      wallB.position.z = -0.345;
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.78), tubMat);
      wallL.position.set(-0.705, 0.34, 0);
      const wallR = wallL.clone();
      wallR.position.x = 0.705;
      const water = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.58), waterMat);
      water.position.y = 0.42;
      const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 10), chromeMat);
      faucetStem.position.set(0.68, 0.64, 0);
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), chromeMat);
      spout.position.set(0.62, 0.73, 0);
      group.add(base, wallF, wallB, wallL, wallR, water, faucetStem, spout);
      break;
    }
    case 'oven': {
      const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.64), mat);
      ovenBody.position.y = 0.44;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.04), darkMat);
      door.position.set(0, 0.36, 0.325);
      const windowGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.28, 0.02),
        new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#ea580c', emissiveIntensity: 0.45, roughness: 0.2 }),
      );
      windowGlass.position.set(0, 0.36, 0.34);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), chromeMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, 0.56, 0.365);
      [-0.18, 0.18].forEach((bx) => {
        [-0.14, 0.14].forEach((bz) => {
          const burner = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 18), darkMat);
          burner.rotation.x = Math.PI / 2;
          burner.position.set(bx, 0.89, bz);
          group.add(burner);
        });
      });
      group.add(ovenBody, door, windowGlass, handle);
      break;
    }
    case 'sink': {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.78, 0.54), mat);
      cab.position.y = 0.39;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.58), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.24 }));
      counter.position.y = 0.8;
      const basin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.36), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.22 }));
      basin.position.set(0, 0.82, 0.03);
      const tapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.83, -0.2),
        new THREE.Vector3(0, 1.04, -0.2),
        new THREE.Vector3(0, 1.06, -0.06),
        new THREE.Vector3(0, 0.99, -0.04),
      ]);
      const tap = new THREE.Mesh(new THREE.TubeGeometry(tapCurve, 12, 0.014, 8, false), chromeMat);
      group.add(cab, counter, basin, tap);
      break;
    }
    case 'mirror': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.045), darkMat);
      frame.position.y = 0.5;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.88, 0.025),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.95, roughness: 0.06 }),
      );
      glass.position.set(0, 0.5, 0.02);
      if (variant.includes('led')) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.92, 0.015), accentMat);
        rim.position.set(0, 0.5, 0.015);
        group.add(rim);
      }
      group.add(frame, glass);
      break;
    }
    case 'ceiling_light': {
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 16), darkMat);
      canopy.position.y = 0.24;
      const diffuser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.28, 0.06, 20),
        accentMat,
      );
      diffuser.position.y = 0.14;
      if (variant.includes('hex') || variant.includes('halo')) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, variant.includes('hex') ? 6 : 24), accentMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.12;
        group.add(ring);
      }
      group.add(canopy, diffuser);
      break;
    }
    case 'floor_lamp':
    case 'lighting': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 18), darkMat);
      base.position.y = 0.02;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.44, 12), chromeMat);
      pole.position.y = 0.74;
      const isCornerBar = variant.includes('rgb') || variant.includes('bar');
      if (isCornerBar) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.38, 0.032), accentMat);
        bar.position.set(0, 0.74, 0.02);
        group.add(base, bar);
      } else {
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 18), accentMat);
        shade.position.y = 1.46;
        group.add(base, pole, shade);
      }
      break;
    }
    case 'window': {
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.16, 0.1), darkMat);
      outer.position.y = 0.6;
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 1.02, 0.03),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.25, transparent: true, opacity: 0.45, roughness: 0.08 }),
      );
      pane.position.y = 0.6;
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.04, 0.06), darkMat);
      mullionV.position.y = 0.6;
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 0.06), darkMat);
      mullionH.position.y = 0.6;
      group.add(outer, pane, mullionV, mullionH);
      break;
    }
    case 'wardrobe': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.92, 0.58), mat);
      body.position.y = 0.96;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.84, 0.03), darkMat);
      seam.position.set(0, 0.96, 0.295);
      [-0.1, 0.1].forEach((hx) => {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.035), chromeMat);
        h.position.set(hx, 1.02, 0.305);
        group.add(h);
      });
      group.add(body, seam);
      break;
    }
    case 'storage_unit':
    case 'cabinet': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.48, 0.44), mat);
      frame.position.y = 0.74;
      for (let r = 0; r < 3; r++) {
        const drawer = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.38, 0.03), darkMat);
        drawer.position.set(0, 0.28 + r * 0.46, 0.22);
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.028), chromeMat);
        h.position.set(0, 0.28 + r * 0.46, 0.245);
        group.add(drawer, h);
      }
      group.add(frame);
      break;
    }
    case 'shelf': {
      [-0.44, 0.44].forEach((px) => {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.34), darkMat);
        side.position.set(px, 0.66, 0);
        group.add(side);
      });
      [0.24, 0.66, 1.08].forEach((sy) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.34), mat);
        plank.position.y = sy;
        group.add(plank);
      });
      const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), accentMat);
      trophy.position.set(-0.2, 0.78, 0);
      group.add(trophy);
      break;
    }
    case 'curtains': {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.46, 10), chromeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.y = 1.82;
      [-0.5, 0.5].forEach((cx) => {
        const drape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.76, 0.09), mat);
        drape.position.set(cx, 0.92, 0);
        group.add(drape);
      });
      group.add(rod);
      break;
    }
    case 'carpet': {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.035, 1.5), mat);
      rug.position.y = 0.018;
      const border = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.3), accentMat);
      border.position.y = 0.02;
      group.add(rug, border);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 14), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 }));
      pot.position.y = 0.16;
      const leafMat = new THREE.MeshStandardMaterial({ color: item.colorHex || '#16a34a', roughness: 0.65 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 6), leafMat);
        leaf.position.set(Math.cos(a) * 0.1, 0.54, Math.sin(a) * 0.1);
        leaf.rotation.z = Math.cos(a) * 0.4;
        leaf.rotation.x = Math.sin(a) * 0.4;
        group.add(leaf);
      }
      group.add(pot);
      break;
    }
    case 'painting':
    case 'poster': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.045), darkMat);
      frame.position.y = 0.42;
      const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.03), mat);
      canvas.position.set(0, 0.42, 0.018);
      const artAccent = new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), accentMat);
      artAccent.position.set(0, 0.42, 0.035);
      group.add(frame, canvas, artAccent);
      break;
    }
    default: {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.08), mat);
      block.position.y = 0.24;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.45, 0.04), accentMat);
      trim.position.set(0, 0.24, -0.025);
      group.add(trim, block);
      break;
    }
  }

  return { group, dispose: () => disposeGroupResources(group) };
}

/**
 * Primary factory: creates a genuinely detailed, multi-part PBR 3D mesh for ANY CatalogItem.
 */
export function buildEquipment3d(item: CatalogItem, options?: { openCase?: boolean }): BuiltEquipment3d {
  switch (item.slot) {
    case 'pc':
      return buildPc3d(item, options?.openCase);
    case 'keyboard':
      return buildKeyboard3d(item);
    case 'mouse':
      return buildMouse3d(item);
    case 'monitor':
      return buildMonitor3d(item);
    case 'desk':
      return buildDesk3d(item);
    case 'mic':
      return buildMic3d(item);
    case 'headset':
      return buildHeadset3d(item);
    case 'controller':
      return buildController3d(item);
    case 'kitchen': {
      const k = buildKitchen3d(item.variant || 'modern_white');
      return { group: k.group, animate: k.animate, dispose: k.dispose };
    }
    case 'bathroom': {
      const b = buildBathroom3d(item.variant || 'modern_marble');
      return { group: b.group, animate: b.animate, dispose: b.dispose };
    }
    case 'water_cooler': {
      const wc = buildWaterCooler3d(item.variant || 'classic_white');
      return { group: wc.group, animate: wc.animate, dispose: wc.dispose };
    }
    default:
      return buildMisc3d(item);
  }
}
