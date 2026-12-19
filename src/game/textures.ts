import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function finalizeLinearTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createDamagedWallTexture(maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#a89f91';
  ctx.fillRect(0, 0, 512, 512);

  // Broad vertical roller & damp wall variation
  const gradV = ctx.createLinearGradient(0, 0, 0, 512);
  gradV.addColorStop(0, 'rgba(84, 72, 58, 0.25)');
  gradV.addColorStop(0.25, 'rgba(255,255,255,0.03)');
  gradV.addColorStop(0.85, 'rgba(58, 49, 39, 0.14)');
  gradV.addColorStop(1, 'rgba(38, 32, 26, 0.42)');
  ctx.fillStyle = gradV;
  ctx.fillRect(0, 0, 512, 512);

  // Fine plaster grain
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.04)' : 'rgba(40,34,26,0.05)';
    ctx.fillRect((i * 73) % 512, (i * 199) % 512, 4, 8);
  }

  // Organic dampness stains near corners/top
  const stains = [
    [95, 70, 90], [390, 120, 75], [220, 445, 110], [450, 410, 68],
  ];
  for (const [x, y, r] of stains) {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, 'rgba(72, 60, 46, 0.26)');
    g.addColorStop(1, 'rgba(72, 60, 46, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Subtle single plaster hairline cracks
  ctx.strokeStyle = 'rgba(52, 44, 36, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(155, 42);
  ctx.lineTo(162, 88);
  ctx.lineTo(148, 134);
  ctx.lineTo(158, 168);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(368, 280);
  ctx.lineTo(352, 330);
  ctx.lineTo(364, 372);
  ctx.stroke();

  // Baseboard shadow trim
  ctx.fillStyle = '#4e4338';
  ctx.fillRect(0, 488, 512, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 488, 512, 2);

  return finalizeColorTex(c, 1, 1, maxAniso);
}

export function createAcousticWallTexture(baseHex: string, acoustic: boolean, maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (acoustic) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    const size = 64;
    for (let y = 0; y < 512; y += size) {
      for (let x = 0; x < 512; x += size) {
        ctx.fillRect(x + 6, y + 6, size - 12, size - 12);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.strokeRect(x + 6, y + 6, size - 12, size - 12);
        // Pyramid rib lines
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 12);
        ctx.lineTo(x + size - 12, y + size - 12);
        ctx.moveTo(x + size - 12, y + 12);
        ctx.lineTo(x + 12, y + size - 12);
        ctx.stroke();
      }
    }
  } else {
    // Subtle matte roller texture
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect((i * 73) % 512, (i * 197) % 512, 6, 12);
    }
  }

  return finalizeColorTex(c, 2, 1, maxAniso);
}

export function createFloorTexture(variant: 'old' | 'oak' | 'walnut' | 'marble', maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);

  if (variant === 'marble') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 4;
    for (let v = 0; v < 7; v++) {
      ctx.beginPath();
      ctx.moveTo((v * 80) % 512, 0);
      ctx.bezierCurveTo(180, v * 70, 320, 512 - v * 50, (v * 140) % 512, 512);
      ctx.stroke();
    }
    return finalizeColorTex(c, 3, 3, maxAniso);
  }

  const base = variant === 'old' ? '#5e4b3c' : variant === 'oak' ? '#9c6b43' : '#4a3225';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shade = ((y / plankH) % 3) * 8 - 8;
    ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0}, ${shade > 0 ? 240 : 0}, ${shade > 0 ? 210 : 0}, ${Math.abs(shade) / 140})`;
    ctx.fillRect(0, y, 512, plankH - 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);

    const jointX = ((y * 3) + 140) % 512;
    ctx.fillRect(jointX, y, 2, plankH);

    // Grain streaks
    ctx.strokeStyle = variant === 'old' ? 'rgba(28,20,14,0.25)' : 'rgba(60,35,20,0.16)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      const gy = y + 8 + g * 9;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(512, gy + ((g % 2 === 0 ? 1 : -1) * 3));
      ctx.stroke();
    }
  }

  if (variant === 'old') {
    // Scuffs and water stains
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = 'rgba(30, 22, 16, 0.24)';
      ctx.beginPath();
      ctx.ellipse((i * 89) % 512, (i * 123) % 512, 28, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTex(c, 3, 3, maxAniso);
}

export function createCeilingTexture(variant: 'old' | 'clean' | 'cove', maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = variant === 'old' ? '#8f877b' : variant === 'clean' ? '#e2e8f0' : '#334155';
  ctx.fillRect(0, 0, 512, 512);

  if (variant === 'old') {
    // Water stains
    for (let i = 0; i < 12; i++) {
      const x = (i * 113) % 512;
      const y = (i * 197) % 512;
      const grad = ctx.createRadialGradient(x, y, 8, x, y, 65);
      grad.addColorStop(0, 'rgba(68, 52, 36, 0.36)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 65, y - 65, 130, 130);
    }
  } else if (variant === 'cove') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  return finalizeColorTex(c, 2, 2, maxAniso);
}

export function createRoadTexture(maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#272c34';
  ctx.fillRect(0, 0, 512, 512);

  // Asphalt noise
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 83) % 512, (i * 139) % 512, 3, 3);
  }
  // Dashed lane divider
  ctx.fillStyle = '#e2b93b';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(248, y, 16, 52);
  }
  // Edge lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
  ctx.fillRect(22, 0, 8, 512);
  ctx.fillRect(482, 0, 8, 512);

  return finalizeColorTex(c, 1, 10, maxAniso);
}

export function createBuildingFacadeTexture(baseColor: string, windowLitColor: string, maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = (row * 3 + col * 5) % 4 !== 0;
      ctx.fillStyle = lit ? windowLitColor : '#1e293b';
      ctx.fillRect(20 + col * 58, 22 + row * 60, 36, 40);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20 + col * 58, 22 + row * 60, 36, 40);
    }
  }
  return finalizeColorTex(c, 1, 1, maxAniso);
}

export function createMonitorScreenTexture(mode: 'menu' | 'creator'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);
  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  if (mode === 'menu') {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e3a5f');
    grad.addColorStop(1, '#312e81');
  } else {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#134e4a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  // Clean simulated OS desktop
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 254, 512, 34); // taskbar
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(16, 262, 18, 18); // start icon

  // Open YouTube Studio window mockup
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(68, 28, 376, 206);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(84, 42, 36, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('CreatorOS Studio', 132, 60);

  // Chart bars
  const bars = [48, 72, 60, 96, 118, 104, 134];
  bars.forEach((bh, i) => {
    ctx.fillStyle = i === bars.length - 1 ? '#38bdf8' : '#2563eb';
    ctx.fillRect(92 + i * 44, 210 - bh, 26, bh);
  });

  // Live dot + icon
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(344, 44, 82, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('LIVE READY', 353, 59);

  return finalizeColorTex(c, 1, 1, 4);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createPaintingTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  const grad = ctx.createLinearGradient(0, 0, 256, 192);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#d97706');
  grad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(178, 72, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.moveTo(0, 192);
  ctx.lineTo(78, 96);
  ctx.lineTo(156, 160);
  ctx.lineTo(256, 108);
  ctx.lineTo(256, 192);
  ctx.closePath();
  ctx.fill();
  return finalizeColorTex(c, 1, 1, 4);
}

export function createSignTexture(label: string, bg: string, fg = '#ffffff'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  return finalizeColorTex(c, 1, 1, 4);
}

export function createCardboardTexture(maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b98954';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle corrugated lines
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(92, 58, 28, 0.12)' : 'rgba(255, 232, 198, 0.08)';
    ctx.fillRect(0, y, 256, 3);
  }
  // Packing tape strip across top/middle
  ctx.fillStyle = '#d4ad75';
  ctx.fillRect(0, 108, 256, 40);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(82, 124);
  ctx.quadraticCurveTo(128, 146, 174, 124);
  ctx.stroke();

  // Shipping label sticker
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(24, 24, 96, 68);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(32, 34, 48, 8);
  ctx.fillStyle = '#475569';
  ctx.fillRect(32, 48, 66, 5);
  ctx.fillRect(32, 58, 54, 5);
  // Barcode lines
  for (let bx = 32; bx < 108; bx += 5) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, 70, (bx % 10 === 0 ? 3 : 1.5), 16);
  }
  return finalizeColorTex(c, 1, 1, maxAniso);
}

/**
 * Generates a subtle procedural tangent-space normal map so walls, planks,
 * tiles, and asphalt respond crisply to grazing window daylight and RGB strips.
 */
export function createSurfaceNormalMap(
  kind: 'plaster' | 'wood' | 'tile' | 'asphalt',
  repeatX = 1,
  repeatY = 1,
  maxAniso = 4,
): THREE.CanvasTexture {
  const size = 256;
  const [hCanvas, hCtx] = makeCanvas(size, size);
  const heights = new Float32Array(size * size);

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0.5;
      if (kind === 'plaster') {
        v = 0.5 + (hash(x, y) - 0.5) * 0.24 + Math.sin(x * 0.14) * Math.cos(y * 0.11) * 0.08;
      } else if (kind === 'wood') {
        const seamY = y % 32 === 0 || y % 32 === 31 ? -0.35 : 0;
        const seamX = (x + Math.floor(y / 32) * 73) % 128 === 0 ? -0.25 : 0;
        const grain = Math.sin((y + Math.sin(x * 0.04) * 3) * 0.45) * 0.09 + (hash(x, Math.floor(y / 4)) - 0.5) * 0.06;
        v = 0.55 + seamY + seamX + grain;
      } else if (kind === 'tile') {
        const grout = x % 64 < 3 || y % 64 < 3 ? -0.38 : 0.06;
        v = 0.5 + grout + (hash(x, y) - 0.5) * 0.04;
      } else {
        v = 0.5 + (hash(x, y) - 0.5) * 0.42 + (hash(x >> 1, y >> 1) - 0.5) * 0.2;
      }
      heights[y * size + x] = Math.max(0, Math.min(1, v));
    }
  }

  const img = hCtx.createImageData(size, size);
  const strength = kind === 'asphalt' ? 2.4 : kind === 'wood' ? 1.9 : 1.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = heights[y * size + ((x - 1 + size) % size)];
      const r = heights[y * size + ((x + 1) % size)];
      const u = heights[((y - 1 + size) % size) * size + x];
      const d = heights[((y + 1) % size) * size + x];
      const nx = (l - r) * strength;
      const ny = (u - d) * strength;
      const nz = 1.0;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  hCtx.putImageData(img, 0, 0);
  return finalizeLinearTex(hCanvas, repeatX, repeatY, maxAniso);
}

/**
 * Generates a linear roughness map so floors show subtle satin sheen while
 * seams, plaster, and asphalt scatter light realistically.
 */
export function createSurfaceRoughnessMap(
  kind: 'plaster' | 'wood' | 'marble' | 'asphalt',
  repeatX = 1,
  repeatY = 1,
  maxAniso = 4,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (kind === 'marble') {
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#8b8b8b';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#787878' : '#949494';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, y + 30, 256, 2);
    }
  } else if (kind === 'asphalt') {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#7c7c7c' : '#e0e0e0';
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 4, 4);
    }
  } else {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c4c4c4' : '#eaeaea';
      ctx.fillRect((i * 41) % 256, (i * 89) % 256, 8, 8);
    }
  }
  return finalizeLinearTex(c, repeatX, repeatY, maxAniso);
}
