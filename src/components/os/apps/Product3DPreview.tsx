import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Box, DoorOpen, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CatalogItem } from '../../../types/game';
import { BuiltEquipment3d, buildEquipment3d } from '../../../game/equipment3d';
import { getPriceTierLabel } from '../../../game/rules';

interface Product3DPreviewProps {
  item: CatalogItem;
  isAr: boolean;
  onClose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Product3DPreview({ item, isAr, onClose }: Product3DPreviewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const builtRef = useRef<BuiltEquipment3d | null>(null);
  const camDistRef = useRef(1.8);
  const [panelOpen, setPanelOpen] = useState(item.slot === 'pc');
  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  autoSpinRef.current = autoSpin;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const swGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({ antialias: !swGl, alpha: false, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(swGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 520, host.clientHeight || 340);
    renderer.setClearColor('#0b1120');
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, (host.clientWidth || 520) / (host.clientHeight || 340), 0.05, 50);

    // Three-point studio lighting + glowing floor pedestal
    const hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.9);
    const key = new THREE.DirectionalLight('#fff7ed', 2.4);
    key.position.set(2.8, 3.6, 3.2);
    const rim = new THREE.DirectionalLight('#38bdf8', 1.4);
    rim.position.set(-2.6, 2.0, -2.5);
    const fill = new THREE.DirectionalLight('#f8fafc', 0.9);
    fill.position.set(-2.2, 1.4, 2.4);
    scene.add(hemi, key, rim, fill);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.16, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.6, roughness: 0.3 }),
    );
    pedestal.position.y = -0.04;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.012, 8, 48),
      new THREE.MeshStandardMaterial({ color: item.accentHex || '#38bdf8', emissive: item.accentHex || '#38bdf8', emissiveIntensity: 1.4 }),
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.005;
    scene.add(pedestal, pedRing);

    const built = buildEquipment3d(item, { openCase: item.slot === 'pc' });
    builtRef.current = built;

    // Auto-frame bounding box cleanly to the turntable
    const box = new THREE.Box3().setFromObject(built.group);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    const targetScale = 1.05 / maxDim;
    built.group.scale.setScalar(targetScale);
    built.group.position.set(-center.x * targetScale, -box.min.y * targetScale, -center.z * targetScale);
    const holder = new THREE.Group();
    holder.add(built.group);
    // Start PC showing its tempered glass/interior side!
    holder.rotation.y = item.slot === 'pc' ? 1.15 : item.slot === 'kitchen' || item.slot === 'bathroom' || item.slot === 'water_cooler' ? 2.85 : 0.48;
    scene.add(holder);

    const centerY = (size.y * targetScale) * 0.46;
    camDistRef.current = item.slot === 'kitchen' || item.slot === 'bathroom' ? 2.25 : 1.78;
    let yaw = holder.rotation.y;
    let pitch = 0.26;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.012;
      pitch = Math.max(-0.2, Math.min(1.15, pitch + (e.clientY - lastY) * 0.008));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDistRef.current = Math.max(0.85, Math.min(3.8, camDistRef.current + e.deltaY * 0.0018));
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 520;
      const h = host.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      if (autoSpinRef.current && !dragging) yaw += dt * 0.45;
      holder.rotation.y = yaw;
      const dist = camDistRef.current;
      camera.position.set(0, centerY + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
      camera.lookAt(0, centerY, 0);
      built.animate?.(dt, elapsed);
      renderer.render(scene, camera);
      if (swGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      built.dispose();
      builtRef.current = null;
      pedestal.geometry.dispose();
      pedRing.geometry.dispose();
      (scene.environment as THREE.Texture | null)?.dispose?.();
      renderer.dispose();
    };
  }, [item]);

  const handleTogglePanel = () => {
    const next = builtRef.current?.toggleCase?.();
    if (typeof next === 'boolean') setPanelOpen(next);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/60">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="truncate font-bold text-white text-sm">
              {isAr ? item.nameAr : item.name}
            </div>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold shrink-0">
              {getPriceTierLabel(item.priceTier, isAr ? 'ar' : 'en')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={hostRef} className="w-full h-[340px] relative cursor-grab active:cursor-grabbing bg-[#0b1120]" />

        <div className="px-4 py-3 border-t border-white/10 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <div className="text-amber-300 font-semibold">
              ${item.price} · {item.specs || (isAr ? `+${item.qualityBonus} جودة` : `+${item.qualityBonus} quality`)}
            </div>
            <div className="text-slate-300 text-[11px] truncate max-w-sm">
              {isAr ? item.descriptionAr : item.description}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {item.slot === 'pc' && (
              <button
                type="button"
                onClick={handleTogglePanel}
                className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                {panelOpen
                  ? (isAr ? 'إغلاق الزجاج' : 'Close Glass Panel')
                  : (isAr ? 'فتح الزجاج' : 'Open Glass Panel')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              title={isAr ? 'دوران تلقائي' : 'Auto Rotate'}
              className={`p-1.5 rounded-lg cursor-pointer ${autoSpin ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-white'}`}
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => { camDistRef.current = Math.max(0.85, camDistRef.current - 0.35); }}
              title={isAr ? 'تقريب' : 'Zoom In'}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => { camDistRef.current = Math.min(3.8, camDistRef.current + 0.35); }}
              title={isAr ? 'تصغير' : 'Zoom Out'}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
