import * as THREE from 'three';

export interface BuiltKitchen {
  group: THREE.Group;
  toggleFridge: (open?: boolean) => boolean;
  toggleCabinet: (open?: boolean) => boolean;
  toggleFaucet: (on?: boolean) => boolean;
  animate: (dt: number, elapsed: number) => void;
  setVariant: (variant: string) => void;
  dispose: () => void;
}

export interface BuiltBathroom {
  group: THREE.Group;
  toggleShower: (on?: boolean) => boolean;
  toggleDoor: (open?: boolean) => boolean;
  toggleFaucet: (on?: boolean) => boolean;
  animate: (dt: number, elapsed: number) => void;
  setVariant: (variant: string) => void;
  dispose: () => void;
}

export interface BuiltWaterCooler {
  group: THREE.Group;
  setWaterLevel: (level: number) => void;
  triggerFillGlass: () => void;
  animate: (dt: number, elapsed: number) => void;
  setVariant: (variant: string) => void;
  dispose: () => void;
}

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeTileTex(base: string, grout: string, cols = 4, rows = 4, rx = 2, ry = 2): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, w, h);
    const tw = w / cols;
    const th = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = base;
        ctx.fillRect(c * tw + 3, r * th + 3, tw - 6, th - 6);
        const grad = ctx.createLinearGradient(c * tw, r * th, c * tw + tw, r * th + th);
        grad.addColorStop(0, 'rgba(255,255,255,0.08)');
        grad.addColorStop(1, 'rgba(0,0,0,0.06)');
        ctx.fillStyle = grad;
        ctx.fillRect(c * tw + 3, r * th + 3, tw - 6, th - 6);
      }
    }
  }, rx, ry);
}

function makeSubwayTileTex(base: string, grout: string, rx = 3, ry = 2): THREE.CanvasTexture {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, w, h);
    const rows = 4;
    const cols = 4;
    const tw = w / cols;
    const th = h / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (tw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = base;
        ctx.fillRect(c * tw + shift + 2, r * th + 2, tw - 4, th - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(c * tw + shift + 2, r * th + 2, tw - 4, 3);
      }
    }
  }, rx, ry);
}

function makeMarbleCounterTex(dark = false): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = dark ? '#1f2937' : '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = dark ? 'rgba(251,191,36,0.22)' : 'rgba(100,116,139,0.26)';
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      let x = Math.sin(i * 1.9) * w;
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) {
        x += Math.sin(y * 0.04 + i) * 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, 2, 1);
}

function disposeGroup(group: THREE.Group, extraTextures: THREE.Texture[] = []) {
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
  extraTextures.forEach((t) => t.dispose());
}

function makeShakerDoor(
  w: number,
  h: number,
  d: number,
  bodyMat: THREE.Material,
  recessMat: THREE.Material,
  handleMat: THREE.Material,
  handleSide: 'left' | 'right' = 'left',
  handleVert = true,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  g.add(base);
  const inset = new THREE.Mesh(new THREE.BoxGeometry(w - 0.09, h - 0.09, 0.014), recessMat);
  inset.position.z = d / 2 - 0.002;
  g.add(inset);
  // 4 trim rails
  const railW = 0.045;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, railW, 0.016), bodyMat);
  top.position.set(0, h / 2 - railW / 2, d / 2 + 0.004);
  const bot = top.clone();
  bot.position.y = -h / 2 + railW / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(railW, h, 0.016), bodyMat);
  left.position.set(-w / 2 + railW / 2, 0, d / 2 + 0.004);
  const right = left.clone();
  right.position.x = w / 2 - railW / 2;
  g.add(top, bot, left, right);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, handleVert ? 0.16 : 0.14, 10),
    handleMat,
  );
  if (!handleVert) handle.rotation.z = Math.PI / 2;
  const hx = handleSide === 'left' ? -w / 2 + 0.065 : w / 2 - 0.065;
  handle.position.set(handleVert ? hx : 0, handleVert ? 0.06 : -h / 2 + 0.065, d / 2 + 0.03);
  g.add(handle);
  return g;
}

/**
 * Complete detailed 3D Kitchen group oriented facing -Z (north into the room).
 * Local origin sits at floor center of the kitchen zone (~4.0m wide x 1.0m deep).
 */
export function buildKitchen3d(initialVariant = 'basic'): BuiltKitchen {
  const group = new THREE.Group();
  group.name = 'Kitchen3D';
  const extraTex: THREE.Texture[] = [];

  const floorTex = makeTileTex('#d6d3d1', '#78716c', 4, 4, 3.2, 2.0);
  const backsplashTex = makeSubwayTileTex('#f1f5f9', '#cbd5e1', 5, 2);
  const marbleLight = makeMarbleCounterTex(false);
  const marbleDark = makeMarbleCounterTex(true);
  extraTex.push(floorTex, backsplashTex, marbleLight, marbleDark);

  const cabMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.42, metalness: 0.05 });
  const cabRecessMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.48 });
  const counterMat = new THREE.MeshStandardMaterial({ map: marbleLight, roughness: 0.22, metalness: 0.08 });
  const handleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.2 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.26 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#dbeafe', transparent: true, opacity: 0.32, roughness: 0.08 });
  const ceramicWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.18, metalness: 0.04 });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 1.5, roughness: 0.4 });
  const faucetMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.16 });
  const waterStreamMat = new THREE.MeshPhysicalMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72, roughness: 0.06 });

  // Kitchen tiled floor zone
  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 2.35),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.46, metalness: 0.05 }),
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(0, 0.012, -0.35);
  kFloor.receiveShadow = true;
  group.add(kFloor);

  // Tiled backsplash along +Z wall (kitchen back wall is local z = +0.52)
  const splash = new THREE.Mesh(
    new THREE.PlaneGeometry(3.25, 0.66),
    new THREE.MeshStandardMaterial({ map: backsplashTex, roughness: 0.25, metalness: 0.06 }),
  );
  splash.rotation.y = Math.PI;
  splash.position.set(0.45, 1.24, 0.50);
  group.add(splash);

  // --- TWO-DOOR REFRIGERATOR + FREEZER (local x = -1.62) ---
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-1.62, 0, 0.12);
  const fridgeBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.98, 0.78), steelMat);
  fridgeBody.position.y = 0.99;
  fridgeGroup.add(fridgeBody);
  // Hollow-illusion bright interior behind door (hidden when door is closed so nothing pokes through)
  const fridgeContents = new THREE.Group();
  fridgeContents.visible = false;
  const fridgeInterior = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 1.18, 0.02),
    new THREE.MeshStandardMaterial({ color: '#f0f9ff', emissive: '#e0f2fe', emissiveIntensity: 0.55, roughness: 0.35 }),
  );
  fridgeInterior.position.set(0, 1.32, -0.4);
  fridgeContents.add(fridgeInterior);
  // Interior shelves + food items revealed when door opens
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.025, 0.16), glassMat);
    sh.position.set(0, 0.96 + i * 0.32, -0.45);
    fridgeContents.add(sh);
  }
  const milk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.1), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
  milk.position.set(-0.22, 1.09, -0.45);
  const oj = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.1), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
  oj.position.set(-0.07, 1.08, -0.45);
  const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 }));
  apple1.position.set(0.18, 1.35, -0.45);
  const apple2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.35 }));
  apple2.position.set(0.28, 1.34, -0.45);
  const mealBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 }));
  mealBox.position.set(-0.1, 1.66, -0.45);
  fridgeContents.add(milk, oj, apple1, apple2, mealBox);
  fridgeGroup.add(fridgeContents);

  // Lower Freezer drawer
  const freezerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.64, 0.06), steelMat);
  freezerDoor.position.set(0, 0.35, -0.41);
  const freezerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), handleMat);
  freezerHandle.rotation.z = Math.PI / 2;
  freezerHandle.position.set(0, 0.58, -0.47);
  fridgeGroup.add(freezerDoor, freezerHandle);

  // Hinged Upper Fridge Door (pivots on left hinge from room view: local x = +0.44)
  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(0.44, 1.32, -0.41);
  const fridgeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.24, 0.06), steelMat);
  fridgeDoor.position.x = -0.44;
  // Ice/water dispenser recess
  const iceRecess = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.03), darkMetal);
  iceRecess.position.set(-0.56, 0.06, -0.035);
  const iceLed = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.5 }));
  iceLed.position.set(-0.56, 0.19, -0.048);
  const fHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.68, 10), handleMat);
  fHandle.position.set(-0.8, 0.0, -0.065);
  fridgeDoorPivot.add(fridgeDoor, iceRecess, iceLed, fHandle);
  fridgeGroup.add(fridgeDoorPivot);
  // Rubber feet
  [-0.36, 0.36].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), darkMetal);
    foot.position.set(fx, 0.02, -0.32);
    fridgeGroup.add(foot);
  });
  group.add(fridgeGroup);

  // --- LOWER CABINETS + COUNTERTOP + APPLIANCES (local x = -1.1 to +2.05) ---
  const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.1, 0.66), darkMetal);
  kickPlate.position.set(0.45, 0.05, 0.14);
  group.add(kickPlate);

  // Lower cabinet base box
  const lowerCarcass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.78, 0.74), cabMat);
  lowerCarcass.position.set(-0.5, 0.49, 0.12);
  group.add(lowerCarcass);

  // Hinged cabinet door (interactive!)
  const cabDoorPivot = new THREE.Group();
  cabDoorPivot.position.set(-1.06, 0.49, -0.26);
  const cabDoor = makeShakerDoor(0.56, 0.72, 0.035, cabMat, cabRecessMat, handleMat, 'right', true);
  cabDoor.rotation.y = Math.PI;
  cabDoor.position.x = 0.28;
  cabDoorPivot.add(cabDoor);
  group.add(cabDoorPivot);

  const cabDoorStatic = makeShakerDoor(0.56, 0.72, 0.035, cabMat, cabRecessMat, handleMat, 'left', true);
  cabDoorStatic.rotation.y = Math.PI;
  cabDoorStatic.position.set(-0.22, 0.49, -0.26);
  group.add(cabDoorStatic);

  // Dishwasher (under right side of counter)
  const dw = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.78, 0.72), steelMat);
  dw.position.set(1.06, 0.49, 0.11);
  const dwBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.04), darkMetal);
  dwBar.position.set(1.06, 0.81, -0.26);
  const dwHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 10), handleMat);
  dwHandle.rotation.z = Math.PI / 2;
  dwHandle.position.set(1.06, 0.71, -0.29);
  const dwLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#10b981', emissiveIntensity: 1.4 }));
  dwLed.position.set(1.24, 0.81, -0.282);
  group.add(dw, dwBar, dwHandle, dwLed);

  // Drawer cabinet far right
  const rightCab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.78, 0.74), cabMat);
  rightCab.position.set(1.7, 0.49, 0.12);
  group.add(rightCab);
  [0.24, 0.5, 0.75].forEach((dy) => {
    const dr = makeShakerDoor(0.54, 0.22, 0.032, cabMat, cabRecessMat, handleMat, 'left', false);
    dr.rotation.y = Math.PI;
    dr.position.set(1.7, dy, -0.26);
    group.add(dr);
  });

  // --- STOVE / OVEN RANGE (local x = +0.4) ---
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(0.41, 0, 0.12);
  const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.88, 0.76), steelMat);
  ovenBody.position.y = 0.44;
  const ovenPanel = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.05), darkMetal);
  ovenPanel.position.set(0, 0.81, -0.37);
  // 5 burner knobs
  for (let i = 0; i < 5; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.04, 12), handleMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(-0.22 + i * 0.11, 0.81, -0.4);
    ovenGroup.add(knob);
  }
  const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.56, 0.04), darkMetal);
  ovenDoor.position.set(0, 0.42, -0.38);
  const ovenGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.34),
    new THREE.MeshStandardMaterial({ color: '#1f2937', emissive: '#7c2d12', emissiveIntensity: 0.38, roughness: 0.1, metalness: 0.4 }),
  );
  ovenGlass.rotation.y = Math.PI;
  ovenGlass.position.set(0, 0.42, -0.405);
  const ovenHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 10), handleMat);
  ovenHandle.rotation.z = Math.PI / 2;
  ovenHandle.position.set(0, 0.65, -0.44);
  // Gas stovetop grates + 4 burners
  const cookTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 0.72), darkMetal);
  cookTop.position.set(0, 0.895, 0);
  [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.14], [0.16, 0.14]].forEach(([bx, bz]) => {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.7 }));
    burner.position.set(bx, 0.918, bz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.01, 6, 16), darkMetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 0.922, bz);
    ovenGroup.add(burner, ring);
  });
  // Frying pan & Soup pot sitting on stove!
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.04, 16), darkMetal);
  pan.position.set(-0.16, 0.945, -0.15);
  const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.18), darkMetal);
  panHandle.position.set(-0.16, 0.955, -0.32);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.14, 16), steelMat);
  pot.position.set(0.16, 0.995, 0.14);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.018, 16), glassMat);
  potLid.position.set(0.16, 1.072, 0.14);
  const potKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), darkMetal);
  potKnob.position.set(0.16, 1.09, 0.14);
  ovenGroup.add(ovenBody, ovenPanel, ovenDoor, ovenGlass, ovenHandle, cookTop, pan, panHandle, pot, potLid, potKnob);
  group.add(ovenGroup);

  // Granite/Marble Countertops left & right of stove
  const cLeft = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.055, 0.8), counterMat);
  cLeft.position.set(-0.5, 0.908, 0.12);
  const cRight = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.055, 0.8), counterMat);
  cRight.position.set(1.38, 0.908, 0.12);
  group.add(cLeft, cRight);

  // --- STAINLESS SINK + CURVED GOOSENECK FAUCET (local x = +1.08) ---
  const sinkRim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.025, 0.48), steelMat);
  sinkRim.position.set(1.08, 0.94, 0.12);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.38), new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.25 }));
  sinkBasin.position.set(1.08, 0.935, 0.12);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12), darkMetal);
  drain.position.set(1.08, 0.945, 0.12);
  // Gooseneck curved faucet
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.08, 0.94, 0.33),
    new THREE.Vector3(1.08, 1.24, 0.33),
    new THREE.Vector3(1.08, 1.32, 0.25),
    new THREE.Vector3(1.08, 1.24, 0.16),
    new THREE.Vector3(1.08, 1.18, 0.16),
  ]);
  const faucetMesh = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 18, 0.016, 10, false), faucetMat);
  const faucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.03, 12), faucetMat);
  faucetBase.position.set(1.08, 0.955, 0.33);
  const faucetLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.016, 0.018), faucetMat);
  faucetLever.position.set(1.14, 1.02, 0.33);
  const waterStream = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.24, 8), waterStreamMat);
  waterStream.position.set(1.08, 1.06, 0.16);
  waterStream.visible = false;
  // Dish soap bottle next to sink
  const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.15, 12), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 }));
  soap.position.set(0.84, 1.01, 0.32);
  group.add(sinkRim, sinkBasin, drain, faucetMesh, faucetBase, faucetLever, waterStream, soap);

  // --- MICROWAVE (on left countertop, x = -0.68) ---
  const mw = new THREE.Group();
  mw.position.set(-0.68, 1.11, 0.18);
  const mwBody = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.31, 0.38), steelMat);
  const mwWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.22), darkMetal);
  mwWindow.rotation.y = Math.PI;
  mwWindow.position.set(0.06, 0, -0.193);
  const mwPad = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.22), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#0284c7', emissiveIntensity: 0.45 }));
  mwPad.rotation.y = Math.PI;
  mwPad.position.set(-0.17, 0, -0.193);
  const mwClock = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.035), new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.5 }));
  mwClock.rotation.y = Math.PI;
  mwClock.position.set(-0.17, 0.075, -0.196);
  mw.add(mwBody, mwWindow, mwPad, mwClock);
  group.add(mw);

  // --- UTENSILS, PLATES, GLASSES, CUPS, CUTTING BOARD & FRUIT BOWL ---
  // Cutting board & knife block
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.22), new THREE.MeshStandardMaterial({ color: '#9c6b43', roughness: 0.72 }));
  board.position.set(-0.15, 0.946, 0.05);
  const knifeBlock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.14), new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }));
  knifeBlock.position.set(-0.22, 1.025, 0.3);
  knifeBlock.rotation.x = 0.18;
  // Ceramic utensil crock with spoons/spatula
  const crock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.15, 12), ceramicWhite);
  crock.position.set(-0.04, 1.01, 0.32);
  [-0.02, 0, 0.02].forEach((ox, idx) => {
    const tool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6),
      idx === 1 ? new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 }) : handleMat,
    );
    tool.position.set(-0.04 + ox, 1.1, 0.32);
    tool.rotation.z = (idx - 1) * 0.18;
    group.add(tool);
  });
  // Stack of plates + bowls + coffee mugs + glasses on right counter
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.018, 16), ceramicWhite);
    plate.position.set(1.62, 0.948 + i * 0.022, 0.2);
    group.add(plate);
  }
  const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 12), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 }));
  mug1.position.set(1.86, 0.985, 0.02);
  const mug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 12), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3 }));
  mug2.position.set(1.86, 0.985, 0.16);
  const glassCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.11, 12), glassMat);
  glassCup.position.set(1.58, 0.99, -0.06);
  // Fruit bowl
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, side: THREE.DoubleSide }));
  bowl.position.set(-0.32, 1.0, -0.1);
  const orange = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.55 }));
  orange.position.set(-0.35, 0.98, -0.08);
  const lemon = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.5 }));
  lemon.position.set(-0.27, 0.98, -0.12);
  group.add(board, knifeBlock, crock, mug1, mug2, glassCup, bowl, orange, lemon);

  // --- PEDAL TRASH BIN (right side floor) ---
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.54, 16), steelMat);
  bin.position.set(2.22, 0.27, 0.16);
  const binLid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 16), darkMetal);
  binLid.position.set(2.22, 0.56, 0.16);
  const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.06), darkMetal);
  pedal.position.set(2.22, 0.03, 0.0);
  group.add(bin, binLid, pedal);

  // --- UPPER CABINETS + RANGE HOOD + UNDER-CABINET LEDS ---
  [-0.5, 1.4].forEach((ux, idx) => {
    const w = idx === 0 ? 1.15 : 1.18;
    const up = new THREE.Mesh(new THREE.BoxGeometry(w, 0.68, 0.36), cabMat);
    up.position.set(ux, 1.9, 0.32);
    const dL = makeShakerDoor(w / 2 - 0.03, 0.62, 0.03, cabMat, idx === 1 ? glassMat : cabRecessMat, handleMat, 'right', true);
    dL.rotation.y = Math.PI;
    dL.position.set(ux - w / 4, 1.9, 0.12);
    const dR = makeShakerDoor(w / 2 - 0.03, 0.62, 0.03, cabMat, idx === 1 ? glassMat : cabRecessMat, handleMat, 'left', true);
    dR.rotation.y = Math.PI;
    dR.position.set(ux + w / 4, 1.9, 0.12);
    const led = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.018, 0.04), ledStripMat);
    led.position.set(ux, 1.55, 0.24);
    group.add(up, dL, dR, led);
  });

  // Stainless chimney range hood above stove
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.52), steelMat);
  hoodBase.position.set(0.41, 1.72, 0.24);
  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.26), steelMat);
  hoodChimney.position.set(0.41, 2.11, 0.37);
  group.add(hoodBase, hoodChimney);

  // Small open floating shelf with spice jars
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.18), new THREE.MeshStandardMaterial({ color: '#9c6b43', roughness: 0.65 }));
  shelf.position.set(-0.5, 1.38, 0.4);
  group.add(shelf);
  ['#dc2626', '#eab308', '#16a34a', '#7c3aed'].forEach((sc, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 10), new THREE.MeshStandardMaterial({ color: sc, roughness: 0.35 }));
    jar.position.set(-0.7 + i * 0.13, 1.44, 0.4);
    group.add(jar);
  });

  let fridgeOpen = false;
  let cabOpen = false;
  let faucetOn = false;
  let fridgeAngle = 0;
  let cabAngle = 0;

  const setVariant = (variant: string) => {
    if (variant === 'dark_luxury') {
      cabMat.color.set('#1f2937');
      cabRecessMat.color.set('#111827');
      handleMat.color.set('#f59e0b');
      faucetMat.color.set('#f59e0b');
      counterMat.map = marbleDark;
      steelMat.color.set('#334155');
    } else if (variant === 'modern_white') {
      cabMat.color.set('#f8fafc');
      cabRecessMat.color.set('#e2e8f0');
      handleMat.color.set('#94a3b8');
      faucetMat.color.set('#cbd5e1');
      counterMat.map = marbleLight;
      steelMat.color.set('#e2e8f0');
    } else if (variant === 'stainless_pro') {
      cabMat.color.set('#94a3b8');
      cabRecessMat.color.set('#64748b');
      handleMat.color.set('#38bdf8');
      faucetMat.color.set('#e2e8f0');
      counterMat.map = marbleDark;
      steelMat.color.set('#cbd5e1');
    } else {
      cabMat.color.set('#e5e7eb');
      cabRecessMat.color.set('#d1d5db');
      handleMat.color.set('#94a3b8');
      faucetMat.color.set('#cbd5e1');
      counterMat.map = marbleLight;
      steelMat.color.set('#cbd5e1');
    }
    counterMat.needsUpdate = true;
  };
  setVariant(initialVariant);

  return {
    group,
    toggleFridge: (open) => {
      fridgeOpen = open ?? !fridgeOpen;
      return fridgeOpen;
    },
    toggleCabinet: (open) => {
      cabOpen = open ?? !cabOpen;
      return cabOpen;
    },
    toggleFaucet: (on) => {
      faucetOn = on ?? !faucetOn;
      waterStream.visible = faucetOn;
      return faucetOn;
    },
    setVariant,
    animate: (dt, elapsed) => {
      const targetFridge = fridgeOpen ? -1.55 : 0;
      fridgeAngle = THREE.MathUtils.lerp(fridgeAngle, targetFridge, Math.min(1, dt * 8));
      fridgeDoorPivot.rotation.y = fridgeAngle;
      fridgeContents.visible = Math.abs(fridgeAngle) > 0.05;

      const targetCab = cabOpen ? -1.4 : 0;
      cabAngle = THREE.MathUtils.lerp(cabAngle, targetCab, Math.min(1, dt * 8));
      cabDoorPivot.rotation.y = cabAngle;

      if (faucetOn) {
        const s = 0.9 + Math.sin(elapsed * 22) * 0.14;
        waterStream.scale.set(s, 1, s);
      }
    },
    dispose: () => disposeGroup(group, extraTex),
  };
}

/**
 * Complete detailed 3D Bathroom group oriented facing -Z (north into room).
 * Local origin at floor center (~3.8m wide x 2.3m deep).
 */
export function buildBathroom3d(initialVariant = 'basic'): BuiltBathroom {
  const group = new THREE.Group();
  group.name = 'Bathroom3D';
  const extraTex: THREE.Texture[] = [];

  const floorTile = makeTileTex('#e2e8f0', '#94a3b8', 4, 4, 3, 2.2);
  const wallTile = makeSubwayTileTex('#f8fafc', '#cbd5e1', 5, 3);
  extraTex.push(floorTile, wallTile);

  const ceramic = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.16, metalness: 0.04 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ map: floorTile, roughness: 0.36, metalness: 0.04 });
  const tileWallMat = new THREE.MeshStandardMaterial({ map: wallTile, roughness: 0.22, metalness: 0.04 });
  const vanityMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.92, roughness: 0.15 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.3, roughness: 0.08, depthWrite: false });
  const towelMat = new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.92 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.94, roughness: 0.06 });
  const ledMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#7dd3fc', emissiveIntensity: 1.4 });
  const matFabric = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95 });

  // Tiled floor overlay
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.5), tileFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.1, 0.014, -0.2);
  floor.receiveShadow = true;
  group.add(floor);

  // Tiled back wall wainscoting
  const wainscot = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.2), tileWallMat);
  wainscot.rotation.y = Math.PI;
  wainscot.position.set(0.1, 1.1, 0.68);
  group.add(wainscot);

  // --- SCULPTED PORCELAIN TOILET (local x = -1.28) ---
  const toilet = new THREE.Group();
  toilet.position.set(-1.28, 0, 0.32);
  const tBasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.12, 0.24),
    new THREE.Vector2(0.22, 0.36),
    new THREE.Vector2(0.21, 0.42),
    new THREE.Vector2(0.15, 0.41),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(tBasePts, 18), ceramic);
  bowl.scale.set(0.95, 1, 1.24);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.028, 10, 20), ceramic);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(0.96, 1.22, 1);
  seat.position.set(0, 0.425, 0.02);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.022, 18), ceramic);
  lid.scale.set(0.96, 1, 1.2);
  lid.rotation.x = -1.35;
  lid.position.set(0, 0.56, 0.19);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.2), ceramic);
  tank.position.set(0, 0.62, 0.27);
  const tankLid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), ceramic);
  tankLid.position.set(0, 0.855, 0.27);
  const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), chromeMat);
  flushBtn.position.set(0, 0.88, 0.27);
  toilet.add(bowl, seat, lid, tank, tankLid, flushBtn);
  group.add(toilet);

  // Toilet paper holder + roll
  const tpBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), chromeMat);
  tpBar.rotation.z = Math.PI / 2;
  tpBar.position.set(-0.92, 0.65, 0.58);
  const tpRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 14), ceramic);
  tpRoll.rotation.z = Math.PI / 2;
  tpRoll.position.set(-0.92, 0.65, 0.54);
  group.add(tpBar, tpRoll);

  // --- MODERN VANITY CABINET + SINK + LED MIRROR (local x = -0.35) ---
  const vanity = new THREE.Group();
  vanity.position.set(-0.35, 0, 0.34);
  const vBox = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.56, 0.54), vanityMat);
  vBox.position.y = 0.48;
  const vDraw1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.03), vanityMat);
  vDraw1.position.set(0, 0.36, -0.28);
  const vDraw2 = vDraw1.clone();
  vDraw2.position.y = 0.61;
  const vHandle1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.03), chromeMat);
  vHandle1.position.set(0, 0.42, -0.305);
  const vHandle2 = vHandle1.clone();
  vHandle2.position.y = 0.67;
  const vTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.055, 0.58), ceramic);
  vTop.position.set(0, 0.79, 0);
  const basinPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.24, 0.11),
    new THREE.Vector2(0.23, 0.12),
    new THREE.Vector2(0.14, 0.04),
  ];
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 20), ceramic);
  basin.scale.set(1.25, 1, 0.9);
  basin.position.set(0, 0.815, -0.02);
  // Sink faucet
  const bCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.82, 0.18),
    new THREE.Vector3(0, 1.0, 0.18),
    new THREE.Vector3(0, 1.04, 0.08),
    new THREE.Vector3(0, 0.98, 0.03),
  ]);
  const bFaucet = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 14, 0.014, 8, false), chromeMat);
  const sinkWater = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.14, 8), new THREE.MeshPhysicalMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72 }));
  sinkWater.position.set(0, 0.91, 0.03);
  sinkWater.visible = false;
  // Soap dispenser + toothbrush holder
  const soapBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.3 }));
  soapBottle.position.set(0.32, 0.88, 0.08);
  const soapPump = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), chromeMat);
  soapPump.position.set(0.32, 0.96, 0.08);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.1, 12), ceramic);
  cup.position.set(-0.34, 0.87, 0.1);
  const brush1 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
  brush1.position.set(-0.35, 0.94, 0.1);
  brush1.rotation.z = 0.2;
  const brush2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#38bdf8' }));
  brush2.position.set(-0.32, 0.94, 0.1);
  brush2.rotation.z = -0.18;
  // LED Backlit Mirror
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.88, 0.04), ledMat);
  mirrorFrame.position.set(0, 1.56, 0.3);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.8), mirrorMat);
  mirror.rotation.y = Math.PI;
  mirror.position.set(0, 1.56, 0.275);
  vanity.add(vBox, vDraw1, vDraw2, vHandle1, vHandle2, vTop, basin, bFaucet, sinkWater, soapBottle, soapPump, cup, brush1, brush2, mirrorFrame, mirror);
  group.add(vanity);

  // Towel rack + folded towels + Woven Bath Mat
  const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8), chromeMat);
  towelBar.rotation.z = Math.PI / 2;
  towelBar.position.set(-1.12, 1.38, 0.62);
  const towelHang = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.05), towelMat);
  towelHang.position.set(-1.12, 1.12, 0.6);
  const bathMat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.025, 0.58), matFabric);
  bathMat.position.set(-0.35, 0.02, -0.35);
  group.add(towelBar, towelHang, bathMat);

  // --- FREESTANDING BATHTUB (local x = +0.52, z = -0.45 rotated slightly? Wait, keep neat against right-front zone!) ---
  const tubGroup = new THREE.Group();
  tubGroup.position.set(1.22, 0, -0.82);
  tubGroup.rotation.y = Math.PI / 2;
  const tubOuter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 1.38), ceramic);
  tubOuter.position.y = 0.24;
  const tubRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 22), ceramic);
  tubRim.rotation.x = Math.PI / 2;
  tubRim.scale.set(0.98, 1.72, 1);
  tubRim.position.y = 0.49;
  const tubInnerWater = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 1.12),
    new THREE.MeshPhysicalMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45, roughness: 0.08 }),
  );
  tubInnerWater.rotation.x = -Math.PI / 2;
  tubInnerWater.position.y = 0.39;
  const tubFaucetPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.72, 10), chromeMat);
  tubFaucetPost.position.set(0, 0.36, 0.74);
  const tubSpout = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.22), chromeMat);
  tubSpout.position.set(0, 0.68, 0.64);
  tubGroup.add(tubOuter, tubRim, tubInnerWater, tubFaucetPost, tubSpout);
  group.add(tubGroup);

  // --- GLASS WALK-IN SHOWER CABIN (local x = +1.15, z = +0.08) ---
  const shower = new THREE.Group();
  shower.position.set(1.15, 0, 0.02);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.24), ceramic);
  sBase.position.y = 0.06;
  const sDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 12), chromeMat);
  sDrain.position.set(0, 0.126, 0);
  const sPanelSide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 1.24), glassMat);
  sPanelSide.position.set(-0.66, 1.14, 0);
  const sFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.04), chromeMat);
  sFrameTop.position.set(0, 2.18, -0.6);
  const sFrameSide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 0.04), chromeMat);
  sFrameSide.position.set(-0.66, 1.14, -0.6);
  // Sliding glass door
  const showerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.04, 0.035), glassMat);
  showerDoor.position.set(0.32, 1.12, -0.6);
  const sdHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), chromeMat);
  sdHandle.position.set(0.05, 1.12, -0.64);
  showerDoor.add(sdHandle);
  // Riser pipe + Rainfall shower head + valve dial
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 8), chromeMat);
  riser.position.set(0, 1.62, 0.56);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.42), chromeMat);
  arm.position.set(0, 2.18, 0.35);
  const rainHead = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 18), chromeMat);
  rainHead.position.set(0, 2.15, 0.18);
  const valvePlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.03), chromeMat);
  valvePlate.position.set(0, 1.12, 0.58);
  const caddy = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.12), chromeMat);
  caddy.position.set(0.42, 1.26, 0.54);
  const shampoo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.14, 10), new THREE.MeshStandardMaterial({ color: '#8b5cf6' }));
  shampoo.position.set(0.36, 1.35, 0.54);
  const conditioner = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.14, 10), new THREE.MeshStandardMaterial({ color: '#10b981' }));
  conditioner.position.set(0.47, 1.35, 0.54);
  shower.add(sBase, sDrain, sPanelSide, sFrameTop, sFrameSide, showerDoor, riser, arm, rainHead, valvePlate, caddy, shampoo, conditioner);

  // Shower water spray streams (instanced drops)
  const dropCount = 32;
  const dropGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.72 });
  const spray = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  spray.visible = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dropCount; i++) {
    const ang = (i / dropCount) * Math.PI * 2;
    const rad = 0.04 + (i % 4) * 0.032;
    dummy.position.set(Math.cos(ang) * rad, 0.3 + (i % 5) * 0.35, 0.18 + Math.sin(ang) * rad);
    dummy.updateMatrix();
    spray.setMatrixAt(i, dummy.matrix);
  }
  shower.add(spray);
  group.add(shower);

  // Ceiling exhaust fan vent grille flush against apartment ceiling (y = 3.2)
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.32), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));
  vent.position.set(0.05, 3.18, 0.1);
  group.add(vent);

  let showerOn = false;
  let doorOpen = false;
  let faucetOn = false;
  let doorOffset = 0;

  const setVariant = (variant: string) => {
    if (variant === 'dark_gold') {
      vanityMat.color.set('#1f2937');
      chromeMat.color.set('#fbbf24');
      towelMat.color.set('#b45309');
      matFabric.color.set('#1e293b');
      tileWallMat.color.set('#64748b');
    } else if (variant === 'modern_marble') {
      vanityMat.color.set('#f1f5f9');
      chromeMat.color.set('#e2e8f0');
      towelMat.color.set('#0284c7');
      matFabric.color.set('#cbd5e1');
      tileWallMat.color.set('#ffffff');
    } else {
      vanityMat.color.set('#334155');
      chromeMat.color.set('#e2e8f0');
      towelMat.color.set('#0d9488');
      matFabric.color.set('#475569');
      tileWallMat.color.set('#ffffff');
    }
  };
  setVariant(initialVariant);

  return {
    group,
    toggleShower: (on) => {
      showerOn = on ?? !showerOn;
      spray.visible = showerOn;
      return showerOn;
    },
    toggleDoor: (open) => {
      doorOpen = open ?? !doorOpen;
      return doorOpen;
    },
    toggleFaucet: (on) => {
      faucetOn = on ?? !faucetOn;
      sinkWater.visible = faucetOn;
      return faucetOn;
    },
    setVariant,
    animate: (dt, elapsed) => {
      const targetX = doorOpen ? -0.26 : 0.32;
      doorOffset = THREE.MathUtils.lerp(doorOffset || 0.32, targetX, Math.min(1, dt * 7));
      showerDoor.position.x = doorOffset;
      if (showerOn) {
        for (let i = 0; i < dropCount; i++) {
          const ang = (i / dropCount) * Math.PI * 2;
          const rad = 0.03 + (i % 4) * 0.032;
          const y = 2.08 - ((elapsed * 3.8 + i * 0.14) % 1.9);
          dummy.position.set(Math.cos(ang) * rad, y, 0.18 + Math.sin(ang) * rad);
          dummy.updateMatrix();
          spray.setMatrixAt(i, dummy.matrix);
        }
        spray.instanceMatrix.needsUpdate = true;
      }
      if (faucetOn) {
        const s = 0.9 + Math.sin(elapsed * 22) * 0.15;
        sinkWater.scale.set(s, 1, s);
      }
    },
    dispose: () => disposeGroup(group, extraTex),
  };
}

/**
 * Standalone interactive 3D Water Cooler / Dispenser with molded 5-gallon transparent bottle,
 * animated water volume, hot/cold spigots, drip tray, cup dispenser, and fill-glass animation!
 */
export function buildWaterCooler3d(initialVariant = 'classic_white'): BuiltWaterCooler {
  const group = new THREE.Group();
  group.name = 'WaterCooler3D';

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.4 });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.25, metalness: 0.2 });
  const bottleGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.02,
    depthWrite: false,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#0ea5e9',
    transparent: true,
    opacity: 0.78,
    roughness: 0.05,
  });

  // Main dispenser cabinet tower
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 0.38), bodyMat);
  base.position.y = 0.48;
  const frontRecess = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.06), trimMat);
  frontRecess.position.set(0, 0.74, -0.17);
  // Slotted drip tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.032, 0.16), trimMat);
  tray.position.set(0, 0.59, -0.2);
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 }));
  grate.position.set(0, 0.61, -0.2);
  // Hot (red) and Cold (blue) push levers + nozzles
  const hotLever = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.04), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }));
  hotLever.position.set(-0.07, 0.82, -0.21);
  const coldLever = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.04), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.3 }));
  coldLever.position.set(0.07, 0.82, -0.21);
  const hotLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.5 }));
  hotLed.position.set(-0.09, 0.92, -0.195);
  const coldLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.5 }));
  coldLed.position.set(0.09, 0.92, -0.195);
  // Bottle collar ring (glows on luxury model)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.06, 20), collarMat);
  collar.position.set(0, 0.98, 0);

  // Side cup dispenser tube + stacked paper cups
  const cupTube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.36, 12), bottleGlassMat);
  cupTube.position.set(0.22, 0.72, 0);
  const cupCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.025, 12), trimMat);
  cupCap.position.set(0.22, 0.9, 0);
  const stackedCups = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.22, 12), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }));
  stackedCups.position.set(0.22, 0.66, 0);

  // Molded 5-gallon transparent bottle using LatheGeometry
  const bPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.065, 0.06),
    new THREE.Vector2(0.155, 0.12),
    new THREE.Vector2(0.16, 0.21),
    new THREE.Vector2(0.148, 0.24),
    new THREE.Vector2(0.16, 0.27),
    new THREE.Vector2(0.16, 0.38),
    new THREE.Vector2(0.148, 0.41),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.155, 0.51),
    new THREE.Vector2(0.09, 0.54),
    new THREE.Vector2(0.0, 0.54),
  ];
  const bottle = new THREE.Mesh(new THREE.LatheGeometry(bPts, 20), bottleGlassMat);
  bottle.position.set(0, 0.98, 0);
  // Dynamic water level inside bottle
  const waterVol = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.144, 0.36, 18), waterMat);
  waterVol.position.set(0, 1.12, 0);

  // Glass on drip tray + filling stream
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.11, 14), bottleGlassMat);
  glass.position.set(0.07, 0.67, -0.2);
  const glassFill = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.026, 0.09, 12), waterMat);
  glassFill.position.set(0.07, 0.635, -0.2);
  glassFill.scale.y = 0.01;
  glassFill.visible = false;
  const pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 8), waterMat);
  pourStream.position.set(0.07, 0.75, -0.2);
  pourStream.visible = false;

  group.add(
    base, frontRecess, tray, grate, hotLever, coldLever, hotLed, coldLed, collar,
    cupTube, cupCap, stackedCups, waterVol, bottle, glass, glassFill, pourStream,
  );

  let level = 0.85;
  let fillTimer = 0;

  const setWaterLevel = (lv: number) => {
    level = Math.max(0.05, Math.min(1, lv));
    const h = 0.38 * level;
    waterVol.scale.y = level;
    waterVol.position.y = 1.07 + h * 0.5 - 0.19 * (1 - level) + (level - 1) * 0.02;
    waterVol.position.y = 1.08 + h * 0.42;
  };
  setWaterLevel(level);

  const setVariant = (variant: string) => {
    if (variant === 'luxury_black') {
      bodyMat.color.set('#0f172a');
      trimMat.color.set('#1e293b');
      collarMat.color.set('#22d3ee');
      (collarMat as THREE.MeshStandardMaterial).emissive = new THREE.Color('#22d3ee');
      (collarMat as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
    } else if (variant === 'stainless_smart') {
      bodyMat.color.set('#94a3b8');
      bodyMat.metalness = 0.72;
      bodyMat.roughness = 0.25;
      collarMat.color.set('#0ea5e9');
      (collarMat as THREE.MeshStandardMaterial).emissive = new THREE.Color('#000000');
    } else {
      bodyMat.color.set('#f1f5f9');
      bodyMat.metalness = 0.12;
      bodyMat.roughness = 0.35;
      collarMat.color.set('#0284c7');
      (collarMat as THREE.MeshStandardMaterial).emissive = new THREE.Color('#000000');
    }
  };
  setVariant(initialVariant);

  return {
    group,
    setWaterLevel,
    triggerFillGlass: () => {
      fillTimer = 1.6;
      pourStream.visible = true;
      glassFill.visible = true;
    },
    setVariant,
    animate: (dt, elapsed) => {
      if (fillTimer > 0) {
        fillTimer = Math.max(0, fillTimer - dt);
        const progress = 1 - fillTimer / 1.6;
        glassFill.scale.y = Math.max(0.05, progress);
        glassFill.position.y = 0.625 + progress * 0.04;
        coldLever.rotation.x = 0.28;
        pourStream.visible = fillTimer > 0.15;
        const s = 0.85 + Math.sin(elapsed * 26) * 0.18;
        pourStream.scale.set(s, 1, s);
      } else {
        coldLever.rotation.x = 0;
        pourStream.visible = false;
      }
    },
    dispose: () => disposeGroup(group),
  };
}
