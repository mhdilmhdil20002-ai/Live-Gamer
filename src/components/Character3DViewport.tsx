import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { CharacterCustomization } from '../types/game';
import { RealisticHumanRig, createRealisticHuman } from '../game/human3d';

export type CameraFocusPreset = 'full' | 'upper' | 'face';

interface Character3DViewportProps {
  character: CharacterCustomization;
  rotationDeg: number;
  tiltDeg: number;
  focusPreset: CameraFocusPreset;
  onRotate: (yawDeg: number, tiltDeg: number) => void;
  onChangeFocus: (preset: CameraFocusPreset) => void;
  lang: 'en' | 'ar';
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export function Character3DViewport({
  character,
  rotationDeg,
  tiltDeg,
  focusPreset,
  onRotate,
  onChangeFocus,
  lang,
}: Character3DViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<RealisticHumanRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const isAr = lang === 'ar';

  const [zoomDist, setZoomDist] = useState(3.65);
  const targetStateRef = useRef({
    yawRad: (rotationDeg * Math.PI) / 180,
    tiltRad: (tiltDeg * Math.PI) / 180,
    dist: 3.65,
    targetY: 0.9,
  });

  // Sync incoming rotation slider / button props
  useEffect(() => {
    targetStateRef.current.yawRad = (rotationDeg * Math.PI) / 180;
    targetStateRef.current.tiltRad = (tiltDeg * Math.PI) / 180;
  }, [rotationDeg, tiltDeg]);

  // Sync camera focus preset
  useEffect(() => {
    const h = rigRef.current?.totalHeight ?? 1.72;
    const headY = rigRef.current?.headWorldY ?? 1.56;
    const shoulderY = rigRef.current?.shoulderWorldY ?? 1.38;
    if (focusPreset === 'face') {
      targetStateRef.current.targetY = headY + 0.015;
      targetStateRef.current.dist = 0.72;
      setZoomDist(0.72);
    } else if (focusPreset === 'upper') {
      targetStateRef.current.targetY = shoulderY - 0.04;
      targetStateRef.current.dist = 1.5;
      setZoomDist(1.5);
    } else {
      targetStateRef.current.targetY = h * 0.49;
      targetStateRef.current.dist = 3.65;
      setZoomDist(3.65);
    }
  }, [focusPreset]);

  // Mount Three.js studio scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const isSwGl = detectSoftwareGl(renderer.getContext());
    renderer.setPixelRatio(isSwGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = !isSwGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1220');
    scene.fog = new THREE.Fog('#0c1220', 7, 16);
    sceneRef.current = scene;

    // RoomEnvironment PMREM tuned so dark hair/clothes stay rich while eyes/skin stay lively
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.34;
    }

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);

    // 3-point warm portrait studio lighting
    const hemi = new THREE.HemisphereLight('#f1f5f9', '#1e293b', 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff3e4', 1.65);
    key.position.set(2.0, 2.8, 3.0);
    if (!isSwGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 0.5;
      key.shadow.camera.far = 10;
      const d = 1.6;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d + 0.6;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const fill = new THREE.DirectionalLight('#bae6fd', 0.55);
    fill.position.set(-2.5, 1.8, 1.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.95);
    rim.position.set(-1.2, 2.2, -2.8);
    scene.add(rim);

    // Studio cyclorama floor + turntable pedestal
    const floorGeo = new THREE.CircleGeometry(7, 48);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.86, metalness: 0.08 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.055;
    floor.receiveShadow = true;
    scene.add(floor);

    const pedGeo = new THREE.CylinderGeometry(0.58, 0.66, 0.055, 48);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.35 });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.0275;
    ped.receiveShadow = true;
    scene.add(ped);

    const glowRingGeo = new THREE.TorusGeometry(0.585, 0.006, 8, 64);
    const glowRingMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.15,
      roughness: 0.25,
    });
    const glowRing = new THREE.Mesh(glowRingGeo, glowRingMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.003;
    scene.add(glowRing);

    // Soft contact shadow disc directly beneath shoes
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const contactGeo = new THREE.PlaneGeometry(0.75, 0.75);
    const contact = new THREE.Mesh(contactGeo, contactMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.002;
    scene.add(contact);

    // Build initial character immediately
    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.dispose();
    }
    const rig = createRealisticHuman(character);
    scene.add(rig.group);
    rigRef.current = rig;

    const resizeObs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    });
    resizeObs.observe(container);

    // Smooth camera state
    let curYaw = targetStateRef.current.yawRad;
    let curTilt = targetStateRef.current.tiltRad;
    let curDist = targetStateRef.current.dist;
    let curTargetY = targetStateRef.current.targetY;
    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const afterDraw = (cb: () => void) => {
      if (!isSwGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl2.fenceSync === 'function' ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      const poll = () => {
        if (disposed) return;
        if (!sync || gl2.clientWaitSync(sync, 0, 0) !== gl2.TIMEOUT_EXPIRED) {
          if (sync) gl2.deleteSync(sync);
          timerId = window.setTimeout(cb, 85);
        } else {
          timerId = window.setTimeout(poll, 20);
        }
      };
      poll();
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      const lerpF = isSwGl ? 1 : 1 - Math.exp(-dt * 10);
      curYaw += (targetStateRef.current.yawRad - curYaw) * lerpF;
      curTilt += (targetStateRef.current.tiltRad - curTilt) * lerpF;
      curDist += (targetStateRef.current.dist - curDist) * lerpF;
      curTargetY += (targetStateRef.current.targetY - curTargetY) * lerpF;

      if (rigRef.current) {
        rigRef.current.animate(elapsed, dt);
        rigRef.current.group.rotation.y = curYaw;
      }

      const camY = curTargetY + Math.sin(curTilt) * curDist;
      const horiz = Math.cos(curTilt) * curDist;
      camera.position.set(0, Math.max(0.2, camY), horiz);
      camera.lookAt(0, curTargetY, 0);

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObs.disconnect();
      if (rigRef.current) {
        scene.remove(rigRef.current.group);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      glowRingGeo.dispose();
      glowRingMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      shadowTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild 3D human mesh whenever character customization changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.dispose();
    }
    const nextRig = createRealisticHuman(character);
    nextRig.group.rotation.y = targetStateRef.current.yawRad;
    scene.add(nextRig.group);
    rigRef.current = nextRig;
    if (focusPreset === 'face') {
      targetStateRef.current.targetY = nextRig.headWorldY + 0.01;
    } else if (focusPreset === 'upper') {
      targetStateRef.current.targetY = nextRig.shoulderWorldY - 0.06;
    } else {
      targetStateRef.current.targetY = nextRig.totalHeight * 0.5;
    }
  }, [character, focusPreset]);

  // Pointer drag rotation + mouse wheel zoom
  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; tilt: number }>({
    active: false,
    x: 0,
    y: 0,
    yaw: rotationDeg,
    tilt: tiltDeg,
  });

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.56, Math.min(4.2, targetStateRef.current.dist + delta));
    targetStateRef.current.dist = next;
    setZoomDist(next);
  };

  return (
    <div className="relative w-full h-[360px] lg:h-[420px] rounded-2xl overflow-hidden border border-sky-400/25 bg-[#0c1220] shadow-inner select-none">
      <div
        ref={containerRef}
        data-testid="character-3d-canvas-wrap"
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = {
            active: true,
            x: e.clientX,
            y: e.clientY,
            yaw: rotationDeg,
            tilt: tiltDeg,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          const nextYaw = (((dragRef.current.yaw + dx * 0.65) + 180) % 360 + 360) % 360 - 180;
          const nextTilt = Math.max(-20, Math.min(32, dragRef.current.tilt + dy * 0.28));
          onRotate(Math.round(nextYaw), Math.round(nextTilt));
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        onWheel={(e) => {
          e.preventDefault();
          adjustZoom(e.deltaY > 0 ? 0.24 : -0.24);
        }}
      />

      {/* Subtle focus preset pills (top-left) */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-lg p-1 text-[10px]">
        {(
          [
            { id: 'full', label: isAr ? 'كامل' : 'Full' },
            { id: 'upper', label: isAr ? 'علوي' : 'Upper' },
            { id: 'face', label: isAr ? 'الوجه' : 'Face' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeFocus(item.id)}
            className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
              focusPreset === item.id
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Subtle zoom controls (bottom-right) */}
      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-lg p-1">
        <button
          type="button"
          aria-label={isAr ? 'تصغير' : 'Zoom out'}
          onClick={() => adjustZoom(0.35)}
          className="p-1 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] font-mono-num text-sky-300 w-9 text-center">
          {Math.round((3.65 / zoomDist) * 100)}%
        </span>
        <button
          type="button"
          aria-label={isAr ? 'تكبير' : 'Zoom in'}
          onClick={() => adjustZoom(-0.35)}
          className="p-1 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
