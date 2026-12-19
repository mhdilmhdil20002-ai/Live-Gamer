import React, { useEffect, useRef, useState } from 'react';
import { Car, Footprints, MapPin, Moon, ShoppingBag, Sun, Trophy, Zap } from 'lucide-react';
import { Language, OpenWorldSaveState } from '../../../types/game';

interface OpenWorldGameProps {
  lang: Language;
  saved: OpenWorldSaveState;
  onSaveProgress: (next: OpenWorldSaveState, creatorRewardCash?: number) => void;
}

interface Building {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  label?: string;
  isShop?: boolean;
}

interface TrafficCar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

interface Ped {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

const WORLD_W = 1600;
const WORLD_H = 1200;

const BUILDINGS: Building[] = [
  { x: 80, y: 80, w: 240, h: 180, color: '#334155', label: 'MARKET', isShop: true },
  { x: 420, y: 80, w: 260, h: 180, color: '#475569', label: 'PLAZA' },
  { x: 820, y: 80, w: 280, h: 180, color: '#1e3a5f', label: 'GARAGE', isShop: true },
  { x: 1220, y: 80, w: 280, h: 180, color: '#3f2a1d', label: 'CAFE', isShop: true },
  { x: 80, y: 400, w: 240, h: 240, color: '#1e293b', label: 'TOWER A' },
  { x: 420, y: 400, w: 260, h: 240, color: '#0f766e', label: 'STUDIO HQ' },
  { x: 820, y: 400, w: 280, h: 240, color: '#4c1d95', label: 'ARCADE', isShop: true },
  { x: 1220, y: 400, w: 280, h: 240, color: '#334155', label: 'APTS' },
  { x: 80, y: 780, w: 240, h: 260, color: '#451a03', label: 'DEPOT' },
  { x: 420, y: 780, w: 260, h: 260, color: '#1f2937', label: 'BANK' },
  { x: 820, y: 780, w: 280, h: 260, color: '#0c4a6e', label: 'SHOWROOM', isShop: true },
  { x: 1220, y: 780, w: 280, h: 260, color: '#365314', label: 'PARK' },
];

const MISSION_SPOTS = [
  { x: 370, y: 330, label: 'Drop Package @ Market', reward: 120 },
  { x: 1150, y: 330, label: 'Pick Up Gear @ Garage', reward: 160 },
  { x: 750, y: 710, label: 'Deliver Cash @ Bank', reward: 200 },
  { x: 1150, y: 1090, label: 'Showroom Express Run', reward: 240 },
];

export const OpenWorldGame: React.FC<OpenWorldGameProps> = ({ lang, saved, onSaveProgress }) => {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inVehicle, setInVehicle] = useState(true);
  const [isNight, setIsNight] = useState(false);
  const [cash, setCash] = useState(saved.cash ?? 250);
  const [missionsDone, setMissionsDone] = useState(saved.missionsDone ?? 0);
  const [vehicleColor, setVehicleColor] = useState(saved.vehicleColor || '#f59e0b');
  const [missionIdx, setMissionIdx] = useState((saved.missionsDone ?? 0) % MISSION_SPOTS.length);
  const [hudSpeed, setHudSpeed] = useState(0);
  const [banner, setBanner] = useState('');
  const [turboLevel, setTurboLevel] = useState(0);
  const [nearbyShop, setNearbyShop] = useState<string | null>(null);

  const stateRef = useRef({
    px: 370,
    py: 710,
    angle: -Math.PI / 2,
    speed: 0,
    carX: 370,
    carY: 710,
    carAngle: -Math.PI / 2,
    inCar: true,
    keys: new Set<string>(),
    traffic: [
      { x: 370, y: 200, vx: 0, vy: 120, color: '#38bdf8' },
      { x: 750, y: 900, vx: 0, vy: -140, color: '#ef4444' },
      { x: 1150, y: 180, vx: 0, vy: 130, color: '#10b981' },
      { x: 240, y: 330, vx: 135, vy: 0, color: '#e2e8f0' },
      { x: 1100, y: 710, vx: -150, vy: 0, color: '#a855f7' },
    ] as TrafficCar[],
    peds: [
      { x: 335, y: 450, vx: 0, vy: 34, color: '#f472b6' },
      { x: 700, y: 420, vx: 0, vy: -28, color: '#fbbf24' },
      { x: 520, y: 280, vx: 32, vy: 0, color: '#60a5fa' },
      { x: 960, y: 660, vx: -30, vy: 0, color: '#34d399' },
      { x: 1120, y: 880, vx: 0, vy: 38, color: '#fb923c' },
    ] as Ped[],
  });

  useEffect(() => {
    stateRef.current.inCar = inVehicle;
  }, [inVehicle]);

  const buyShopUpgrade = (shopLabel: string) => {
    const cost = shopLabel === 'GARAGE' ? 100 : shopLabel === 'SHOWROOM' ? 140 : 60;
    if (cash < cost) {
      setBanner(isAr ? `تحتاج $${cost} للشراء من ${shopLabel}` : `Need $${cost} to shop at ${shopLabel}`);
      window.setTimeout(() => setBanner(''), 2000);
      return;
    }
    const nextCash = cash - cost;
    setCash(nextCash);
    if (shopLabel === 'GARAGE' || shopLabel === 'SHOWROOM') {
      setTurboLevel((lv) => Math.min(3, lv + 1));
      setBanner(isAr ? `ترقية التيربو! +سرعة (-$${cost})` : `Turbo Upgrade Installed! (-$${cost})`);
      onSaveProgress({ cash: nextCash, missionsDone, vehicleColor }, 15);
    } else {
      const nextColor = ['#ef4444', '#0ea5e9', '#10b981', '#a855f7', '#f59e0b'][(missionsDone + turboLevel + 1) % 5];
      setVehicleColor(nextColor);
      setBanner(isAr ? `تم شراء خدمة من ${shopLabel}! (-$${cost})` : `${shopLabel} Special Purchased! (-$${cost})`);
      onSaveProgress({ cash: nextCash, missionsDone, vehicleColor: nextColor }, 10);
    }
    window.setTimeout(() => setBanner(''), 2200);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      stateRef.current.keys.add(e.code);
      if (e.code === 'KeyF') {
        setInVehicle((v) => !v);
      }
      if (e.code === 'KeyB' && nearbyShop) {
        buyShopUpgrade(nearbyShop);
      }
    };
    const onUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.code);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [nearbyShop, cash, missionsDone, turboLevel, vehicleColor]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let frame = 0;

    const hitsBuilding = (x: number, y: number, pad: number) =>
      BUILDINGS.some((b) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame++;
      const s = stateRef.current;

      // Player / Vehicle movement physics
      if (s.inCar) {
        const accel = (s.keys.has('KeyW') || s.keys.has('ArrowUp') ? 1 : 0) - (s.keys.has('KeyS') || s.keys.has('ArrowDown') ? 1 : 0);
        const steer = (s.keys.has('KeyD') || s.keys.has('ArrowRight') ? 1 : 0) - (s.keys.has('KeyA') || s.keys.has('ArrowLeft') ? 1 : 0);
        const brake = s.keys.has('Space');
        const maxSpd = 290 + turboLevel * 55;
        if (accel !== 0) s.speed += accel * (290 + turboLevel * 50) * dt;
        else s.speed *= Math.pow(0.28, dt);
        if (brake) s.speed *= Math.pow(0.04, dt);
        s.speed = Math.max(-130, Math.min(maxSpd, s.speed));
        if (Math.abs(s.speed) > 12) {
          s.carAngle += steer * 2.5 * (s.speed >= 0 ? 1 : -1) * dt;
        }
        const nx = Math.max(24, Math.min(WORLD_W - 24, s.carX + Math.cos(s.carAngle) * s.speed * dt));
        const ny = Math.max(24, Math.min(WORLD_H - 24, s.carY + Math.sin(s.carAngle) * s.speed * dt));
        if (!hitsBuilding(nx, s.carY, 16)) s.carX = nx;
        else s.speed *= -0.35;
        if (!hitsBuilding(s.carX, ny, 16)) s.carY = ny;
        else s.speed *= -0.35;
        s.px = s.carX;
        s.py = s.carY;
        s.angle = s.carAngle;
      } else {
        let mx = (s.keys.has('KeyD') || s.keys.has('ArrowRight') ? 1 : 0) - (s.keys.has('KeyA') || s.keys.has('ArrowLeft') ? 1 : 0);
        let my = (s.keys.has('KeyS') || s.keys.has('ArrowDown') ? 1 : 0) - (s.keys.has('KeyW') || s.keys.has('ArrowUp') ? 1 : 0);
        if (mx !== 0 || my !== 0) {
          const l = Math.hypot(mx, my);
          mx /= l; my /= l;
          s.angle = Math.atan2(my, mx);
          const nx = Math.max(16, Math.min(WORLD_W - 16, s.px + mx * 115 * dt));
          const ny = Math.max(16, Math.min(WORLD_H - 16, s.py + my * 115 * dt));
          if (!hitsBuilding(nx, s.py, 10)) s.px = nx;
          if (!hitsBuilding(s.px, ny, 10)) s.py = ny;
        }
        s.speed = Math.hypot(mx, my) * 18;
      }

      // Update traffic & check vehicle collision bounce
      for (const c of s.traffic) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y > WORLD_H + 30) c.y = -30;
        if (c.y < -30) c.y = WORLD_H + 30;
        if (c.x > WORLD_W + 30) c.x = -30;
        if (c.x < -30) c.x = WORLD_W + 30;
        if (s.inCar && Math.hypot(s.carX - c.x, s.carY - c.y) < 28) {
          const dx = s.carX - c.x || 1;
          const dy = s.carY - c.y || 1;
          const dist = Math.hypot(dx, dy) || 1;
          s.carX += (dx / dist) * 14;
          s.carY += (dy / dist) * 14;
          s.px = s.carX;
          s.py = s.carY;
          s.speed *= -0.45;
        }
      }

      // Update pedestrians
      for (const p of s.peds) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 120 || p.x > WORLD_W - 120) p.vx *= -1;
        if (p.y < 120 || p.y > WORLD_H - 120) p.vy *= -1;
      }

      // Check mission pickup
      const target = MISSION_SPOTS[missionIdx];
      if (target && Math.hypot(s.px - target.x, s.py - target.y) < 38) {
        const nextCash = cash + target.reward;
        const nextDone = missionsDone + 1;
        setCash(nextCash);
        setMissionsDone(nextDone);
        setMissionIdx((i) => (i + 1) % MISSION_SPOTS.length);
        setBanner(isAr ? `تمت المهمة! +$${target.reward}` : `Mission Complete! +$${target.reward}`);
        window.setTimeout(() => setBanner(''), 2200);
        onSaveProgress({ cash: nextCash, missionsDone: nextDone, vehicleColor }, Math.round(target.reward * 0.25));
      }

      if (frame % 6 === 0) {
        setHudSpeed(Math.round(Math.abs(s.speed) * 0.42));
        const foundShop = BUILDINGS.find(
          (b) => b.isShop && s.px > b.x - 52 && s.px < b.x + b.w + 52 && s.py > b.y - 52 && s.py < b.y + b.h + 52,
        );
        setNearbyShop(foundShop?.label ?? null);
      }

      // Render world
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const vw = canvas.width;
        const vh = canvas.height;
        const camX = Math.max(0, Math.min(WORLD_W - vw, s.px - vw / 2));
        const camY = Math.max(0, Math.min(WORLD_H - vh, s.py - vh / 2));

        ctx.fillStyle = isNight ? '#111827' : '#2f5e3b';
        ctx.fillRect(0, 0, vw, vh);

        ctx.save();
        ctx.translate(-camX, -camY);

        // Roads
        ctx.fillStyle = isNight ? '#1f2937' : '#374151';
        [330, 710, 1090].forEach((ry) => ctx.fillRect(0, ry - 48, WORLD_W, 96));
        [370, 750, 1150].forEach((rx) => ctx.fillRect(rx - 48, 0, 96, WORLD_H));

        // Dashed lane markings
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.setLineDash([16, 16]);
        [330, 710, 1090].forEach((ry) => {
          ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(WORLD_W, ry); ctx.stroke();
        });
        [370, 750, 1150].forEach((rx) => {
          ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, WORLD_H); ctx.stroke();
        });
        ctx.setLineDash([]);

        // Buildings & Shops
        for (const b of BUILDINGS) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(b.x + 8, b.y + 8, b.w, b.h);
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.strokeStyle = b.isShop ? '#38bdf8' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          if (b.label) {
            ctx.fillStyle = b.isShop ? '#7dd3fc' : 'rgba(255,255,255,0.75)';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
          }
        }

        // Active mission marker
        if (target) {
          const pulse = 18 + Math.sin(now * 0.008) * 6;
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(34,197,94,0.28)';
          ctx.fill();
        }

        // Traffic cars
        for (const c of s.traffic) {
          ctx.fillStyle = c.color;
          if (Math.abs(c.vx) > Math.abs(c.vy)) ctx.fillRect(c.x - 16, c.y - 9, 32, 18);
          else ctx.fillRect(c.x - 9, c.y - 16, 18, 32);
        }

        // Pedestrians
        for (const p of s.peds) {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Parked player car if walking
        ctx.save();
        ctx.translate(s.carX, s.carY);
        ctx.rotate(s.carAngle);
        ctx.fillStyle = vehicleColor;
        ctx.fillRect(-19, -11, 38, 22);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-4, -8, 14, 16);
        // Headlights at night
        if (isNight) {
          ctx.fillStyle = 'rgba(253,224,71,0.25)';
          ctx.beginPath();
          ctx.moveTo(19, -9); ctx.lineTo(95, -28); ctx.lineTo(95, 28); ctx.lineTo(19, 9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Player dot when walking outside vehicle
        if (!s.inCar) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(s.px, s.py, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.restore();

        // Mini-map
        const mw = 110;
        const mh = 82;
        const mx = vw - mw - 12;
        const my = vh - mh - 12;
        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.strokeRect(mx, my, mw, mh);
        if (target) {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(mx + (target.x / WORLD_W) * mw - 3, my + (target.y / WORLD_H) * mh - 3, 6, 6);
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(mx + (s.px / WORLD_W) * mw, my + (s.py / WORLD_H) * mh, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cash, isAr, isNight, missionIdx, missionsDone, onSaveProgress, turboLevel, vehicleColor]);

  const currentMission = MISSION_SPOTS[missionIdx];

  return (
    <div className="h-full flex flex-col bg-slate-950 text-white text-xs overflow-hidden">
      <div className="px-3 py-2 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-bold text-amber-400">Baghdad Open City V</span>
          <span className="text-emerald-400 font-mono-num">${cash}</span>
          <span className="flex items-center gap-1 text-sky-300 font-mono-num">
            <Trophy className="w-3.5 h-3.5" /> {missionsDone}
          </span>
          <span className="flex items-center gap-1 text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {currentMission.label} (+${currentMission.reward})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInVehicle((v) => !v)}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
          >
            {inVehicle ? <Car className="w-3.5 h-3.5 text-amber-300" /> : <Footprints className="w-3.5 h-3.5 text-sky-300" />}
            {inVehicle ? (isAr ? 'سيارة (F)' : 'Drive (F)') : (isAr ? 'مشي (F)' : 'Walk (F)')}
          </button>
          <button
            type="button"
            onClick={() => setIsNight((n) => !n)}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
          >
            {isNight ? <Moon className="w-3.5 h-3.5 text-indigo-300" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
            {isNight ? (isAr ? 'ليل' : 'Night') : (isAr ? 'نهار' : 'Day')}
          </button>
          {['#f59e0b', '#ef4444', '#0ea5e9', '#10b981'].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => {
                setVehicleColor(col);
                onSaveProgress({ cash, missionsDone, vehicleColor: col });
              }}
              className={`w-5 h-5 rounded-full border cursor-pointer ${vehicleColor === col ? 'border-white' : 'border-transparent'}`}
              style={{ backgroundColor: col }}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        <canvas ref={canvasRef} width={760} height={440} className="w-full h-full object-contain" />
        <div className="absolute bottom-2 left-3 flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-slate-900/85 border border-white/15 font-mono-num text-[11px] flex items-center gap-2">
            <span>{inVehicle ? `${hudSpeed} km/h · WASD / Space · F Exit` : 'Walking · WASD · F Enter Car'}</span>
            {turboLevel > 0 && (
              <span className="text-amber-300 flex items-center gap-0.5"><Zap className="w-3 h-3" />T{turboLevel}</span>
            )}
          </div>
          {nearbyShop && (
            <button
              type="button"
              onClick={() => buyShopUpgrade(nearbyShop)}
              className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer shadow-lg"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {isAr ? `شراء من ${nearbyShop} (B)` : `Shop @ ${nearbyShop} (B)`}
            </button>
          )}
        </div>
        {banner && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold shadow-xl">
            {banner}
          </div>
        )}
      </div>
    </div>
  );
};
