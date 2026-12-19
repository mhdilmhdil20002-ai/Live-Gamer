import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Language } from '../../../types/game';
import { soundEngine } from '../../../game/audio';

export type MiniGameKind = 'racing' | 'shooter' | 'horror' | 'rpg' | 'indie';
type Difficulty = 'easy' | 'normal' | 'hard';

interface MiniArcadeGamesProps {
  lang: Language;
  title: string;
  kind: MiniGameKind;
  onBack: () => void;
}

interface GameProgress {
  bestScore: number;
  bestLevel: number;
  plays: number;
  achievements: string[];
  leaderboard: { score: number; level: number; diff: Difficulty; date: string }[];
}

const STORAGE_KEY = 'ys3d_arcade_progress_v2';

function loadAllProgress(): Record<string, GameProgress> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, GameProgress>) : {};
  } catch {
    return {};
  }
}

function saveGameResult(kind: MiniGameKind, score: number, level: number, diff: Difficulty, unlocked: string[]): GameProgress {
  const all = loadAllProgress();
  const prev = all[kind] ?? { bestScore: 0, bestLevel: 1, plays: 0, achievements: [], leaderboard: [] };
  const mergedAch = Array.from(new Set([...prev.achievements, ...unlocked]));
  const nextBoard = [...prev.leaderboard, { score, level, diff, date: new Date().toLocaleDateString() }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  const next: GameProgress = {
    bestScore: Math.max(prev.bestScore, score),
    bestLevel: Math.max(prev.bestLevel, level),
    plays: prev.plays + 1,
    achievements: mergedAch,
    leaderboard: nextBoard,
  };
  all[kind] = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

const GAME_META: Record<MiniGameKind, { controlsEn: string; controlsAr: string; achs: { id: string; en: string; ar: string }[] }> = {
  racing: {
    controlsEn: '← / → or A / D to steer · Space for Nitro',
    controlsAr: '← / → أو A / D للتوجيه · مسافة للنيترو',
    achs: [
      { id: 'race_300', en: 'Street Rookie (300 pts)', ar: 'متسابق مبتدئ (300 نقطة)' },
      { id: 'race_lv3', en: 'Highway Ace (Level 3)', ar: 'بطل الطريق (المستوى 3)' },
      { id: 'race_900', en: 'Nitro Legend (900 pts)', ar: 'أسطورة النيترو (900 نقطة)' },
    ],
  },
  shooter: {
    controlsEn: 'Move mouse to aim · Click to shoot targets',
    controlsAr: 'حرّك الماوس للتصويب · اضغط لإطلاق النار',
    achs: [
      { id: 'shoot_150', en: 'Sharpshooter (150 pts)', ar: 'قناص دقيق (150 نقطة)' },
      { id: 'shoot_c5', en: 'Hot Streak (5x Combo)', ar: 'سلسلة ضربات (5x)' },
      { id: 'shoot_lv3', en: 'Arena Pro (Level 3)', ar: 'محترف الميدان (المستوى 3)' },
    ],
  },
  horror: {
    controlsEn: 'WASD / Arrows move · Collect 5 fuses & avoid the watcher',
    controlsAr: 'WASD / الأسهم للحركة · اجمع 5 بطاريات وتجنب الشبح',
    achs: [
      { id: 'hor_200', en: 'Brave Explorer (200 pts)', ar: 'مستكشف شجاع (200 نقطة)' },
      { id: 'hor_lv2', en: 'Power Restored (Level 2)', ar: 'عودة الكهرباء (المستوى 2)' },
      { id: 'hor_500', en: 'Night Survivor (500 pts)', ar: 'ناجٍ من الظلام (500 نقطة)' },
    ],
  },
  rpg: {
    controlsEn: 'WASD / Arrows move · Space to slash enemies & grab gems',
    controlsAr: 'WASD / الأسهم للحركة · مسافة للهجوم وجمع الجواهر',
    achs: [
      { id: 'rpg_150', en: 'Slayer (150 pts)', ar: 'محارب (150 نقطة)' },
      { id: 'rpg_lv3', en: 'Dungeon Hero (Level 3)', ar: 'بطل السرداب (المستوى 3)' },
      { id: 'rpg_500', en: 'Relic Master (500 pts)', ar: 'سيد الآثار (500 نقطة)' },
    ],
  },
  indie: {
    controlsEn: 'Move mouse or ← / → to bounce ball & break neon bricks',
    controlsAr: 'الماوس أو ← / → لتحريك المضرب وتحطيم المكعبات',
    achs: [
      { id: 'ind_150', en: 'Brick Breaker (150 pts)', ar: 'محطم المكعبات (150 نقطة)' },
      { id: 'ind_lv2', en: 'Neon Clear (Level 2)', ar: 'المستوى 2' },
      { id: 'ind_500', en: 'Arcade King (500 pts)', ar: 'ملك الأركيد (500 نقطة)' },
    ],
  },
};

const W = 640;
const H = 360;

export const MiniArcadeGames: React.FC<MiniArcadeGamesProps> = ({ lang, title, kind, onBack }) => {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [sfxOn, setSfxOn] = useState(true);
  const [running, setRunning] = useState(true);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [hp, setHp] = useState(3);
  const [combo, setCombo] = useState(0);
  const [runId, setRunId] = useState(0);
  const [progress, setProgress] = useState<GameProgress>(() => {
    const all = loadAllProgress();
    return all[kind] ?? { bestScore: 0, bestLevel: 1, plays: 0, achievements: [], leaderboard: [] };
  });

  const pausedRef = useRef(false);
  const sfxRef = useRef(true);
  pausedRef.current = paused;
  sfxRef.current = sfxOn;

  const finishGame = (finalScore: number, finalLevel: number, maxCombo: number) => {
    setRunning(false);
    const ach: string[] = [];
    if (kind === 'racing') {
      if (finalScore >= 300) ach.push('race_300');
      if (finalLevel >= 3) ach.push('race_lv3');
      if (finalScore >= 900) ach.push('race_900');
    } else if (kind === 'shooter') {
      if (finalScore >= 150) ach.push('shoot_150');
      if (maxCombo >= 5) ach.push('shoot_c5');
      if (finalLevel >= 3) ach.push('shoot_lv3');
    } else if (kind === 'horror') {
      if (finalScore >= 200) ach.push('hor_200');
      if (finalLevel >= 2) ach.push('hor_lv2');
      if (finalScore >= 500) ach.push('hor_500');
    } else if (kind === 'rpg') {
      if (finalScore >= 150) ach.push('rpg_150');
      if (finalLevel >= 3) ach.push('rpg_lv3');
      if (finalScore >= 500) ach.push('rpg_500');
    } else {
      if (finalScore >= 150) ach.push('ind_150');
      if (finalLevel >= 2) ach.push('ind_lv2');
      if (finalScore >= 500) ach.push('ind_500');
    }
    const updated = saveGameResult(kind, finalScore, finalLevel, difficulty, ach);
    setProgress(updated);
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const diffMult = difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.32 : 1.0;
    let raf = 0;
    let last = performance.now();
    let curScore = 0;
    let curLevel = 1;
    let curHp = 3;
    let curCombo = 0;
    let maxCombo = 0;
    let over = false;
    const keys = new Set<string>();
    const pointer = { x: W / 2, y: H / 2 };

    const beep = (type: 'hit' | 'coin' | 'hurt') => {
      if (!sfxRef.current) return;
      if (type === 'coin') soundEngine.playCash();
      else if (type === 'hit') soundEngine.playKeyTap();
      else soundEngine.playDoor();
    };

    const syncHud = () => {
      setScore(curScore);
      setLevel(curLevel);
      setHp(curHp);
      setCombo(curCombo);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      keys.add(e.code);
      if (e.code === 'KeyP') setPaused((p) => !p);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * W;
      pointer.y = ((e.clientY - rect.top) / rect.height) * H;
    };

    // Per-game simulation state
    const laneX = (lane: number) => 170 + lane * 100;
    let carX = W / 2;
    let nitro = 100;
    let roadOffset = 0;
    let raceCars: { x: number; y: number; color: string; coin?: boolean }[] = [];
    let spawnT = 0;

    let targets: { x: number; y: number; r: number; ttl: number; dx: number; dy: number; gold: boolean }[] = [];
    let shots: { x: number; y: number; life: number }[] = [];

    let pX = 72;
    let pY = H / 2;
    let ghost = { x: W - 90, y: H / 2 };
    let fuses: { x: number; y: number }[] = [
      { x: 180, y: 76 }, { x: 320, y: 290 }, { x: 470, y: 95 }, { x: 520, y: 265 }, { x: 240, y: 185 },
    ];
    let hitCooldown = 0;

    let swordTimer = 0;
    let enemies: { x: number; y: number; hp: number; maxHp: number; boss: boolean }[] = [];
    let gems: { x: number; y: number }[] = [];

    let paddleX = W / 2;
    let ball = { x: W / 2, y: H - 64, vx: 215, vy: -240 };
    let bricks: { x: number; y: number; w: number; h: number; hp: number; color: string }[] = [];

    const initBricks = (lv: number) => {
      bricks = [];
      const rows = Math.min(5, 3 + Math.floor(lv / 2));
      const palette = ['#38bdf8', '#818cf8', '#f472b6', '#34d399', '#fbbf24'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 9; c++) {
          bricks.push({
            x: 38 + c * 63,
            y: 44 + r * 24,
            w: 56,
            h: 16,
            hp: r === 0 && lv >= 2 ? 2 : 1,
            color: palette[r % palette.length],
          });
        }
      }
    };
    if (kind === 'indie') initBricks(1);

    const onPointerDown = (e: PointerEvent) => {
      onPointerMove(e);
      if (pausedRef.current || over) return;
      if (kind === 'shooter') {
        shots.push({ x: pointer.x, y: pointer.y, life: 0.16 });
        let hit = false;
        targets = targets.filter((t) => {
          const d = Math.hypot(t.x - pointer.x, t.y - pointer.y);
          if (d <= t.r + 8) {
            hit = true;
            curCombo += 1;
            maxCombo = Math.max(maxCombo, curCombo);
            curScore += (t.gold ? 45 : 20) + curCombo * 3;
            curLevel = 1 + Math.floor(curScore / 180);
            beep(t.gold ? 'coin' : 'hit');
            return false;
          }
          return true;
        });
        if (!hit) curCombo = 0;
        syncHud();
      } else if (kind === 'rpg') {
        swordTimer = 0.22;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    const endRun = () => {
      if (over) return;
      over = true;
      syncHud();
      finishGame(curScore, curLevel, maxCombo);
    };

    const tick = (now: number) => {
      const rawDt = (now - last) / 1000;
      last = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!pausedRef.current && !over) {
        if (hitCooldown > 0) hitCooldown -= dt;

        // 1. RACING: Turbo Highway Drift
        if (kind === 'racing') {
          const boost = keys.has('Space') && nitro > 6 ? 1.55 : 1.0;
          if (boost > 1) nitro = Math.max(0, nitro - 38 * dt);
          else nitro = Math.min(100, nitro + 18 * dt);
          const spd = (240 + curLevel * 38) * diffMult * boost;
          roadOffset = (roadOffset + spd * dt) % 60;
          if (keys.has('ArrowLeft') || keys.has('KeyA')) carX -= 320 * dt;
          if (keys.has('ArrowRight') || keys.has('KeyD')) carX += 320 * dt;
          carX = Math.max(132, Math.min(W - 132, carX));

          spawnT -= dt * boost;
          if (spawnT <= 0) {
            spawnT = Math.max(0.32, (0.85 - curLevel * 0.06) / diffMult);
            const lane = Math.floor(Math.random() * 4);
            const isCoin = Math.random() < 0.34;
            raceCars.push({
              x: laneX(lane),
              y: -50,
              color: isCoin ? '#facc15' : ['#ef4444', '#a855f7', '#06b6d4', '#f97316'][lane],
              coin: isCoin,
            });
          }

          raceCars.forEach((c) => { c.y += spd * (c.coin ? 0.85 : 0.78) * dt; });
          raceCars = raceCars.filter((c) => {
            const dx = Math.abs(c.x - carX);
            const dy = Math.abs(c.y - (H - 64));
            if (dx < 30 && dy < 44) {
              if (c.coin) {
                curScore += 55;
                nitro = Math.min(100, nitro + 28);
                beep('coin');
                return false;
              }
              if (hitCooldown <= 0) {
                curHp -= 1;
                hitCooldown = 0.8;
                beep('hurt');
                if (curHp <= 0) endRun();
              }
              return false;
            }
            if (c.y > H + 55) {
              if (!c.coin) curScore += 18;
              curLevel = 1 + Math.floor(curScore / 260);
              return false;
            }
            return true;
          });
          syncHud();
        }

        // 2. SHOOTER: Cyber Range
        else if (kind === 'shooter') {
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnT = Math.max(0.38, (0.95 - curLevel * 0.08) / diffMult);
            const gold = Math.random() < 0.25;
            targets.push({
              x: 50 + Math.random() * (W - 100),
              y: 55 + Math.random() * (H - 110),
              r: gold ? 18 : 24,
              ttl: Math.max(1.2, 2.7 / diffMult),
              dx: (Math.random() - 0.5) * (60 + curLevel * 22),
              dy: (Math.random() - 0.5) * (35 + curLevel * 14),
              gold,
            });
          }
          targets.forEach((t) => {
            t.ttl -= dt;
            t.x += t.dx * dt;
            t.y += t.dy * dt;
            if (t.x < 36 || t.x > W - 36) t.dx *= -1;
            if (t.y < 44 || t.y > H - 36) t.dy *= -1;
          });
          targets = targets.filter((t) => {
            if (t.ttl <= 0) {
              curHp -= 1;
              curCombo = 0;
              beep('hurt');
              if (curHp <= 0) endRun();
              return false;
            }
            return true;
          });
          shots = shots.map((s) => ({ ...s, life: s.life - dt })).filter((s) => s.life > 0);
          syncHud();
        }

        // 3. HORROR: Midnight Corridor
        else if (kind === 'horror') {
          const spd = 195;
          if (keys.has('ArrowLeft') || keys.has('KeyA')) pX -= spd * dt;
          if (keys.has('ArrowRight') || keys.has('KeyD')) pX += spd * dt;
          if (keys.has('ArrowUp') || keys.has('KeyW')) pY -= spd * dt;
          if (keys.has('ArrowDown') || keys.has('KeyS')) pY += spd * dt;
          pX = Math.max(22, Math.min(W - 22, pX));
          pY = Math.max(22, Math.min(H - 22, pY));

          const gx = pX - ghost.x;
          const gy = pY - ghost.y;
          const gd = Math.hypot(gx, gy) || 1;
          const gSpd = (72 + curLevel * 22) * diffMult;
          ghost.x += (gx / gd) * gSpd * dt;
          ghost.y += (gy / gd) * gSpd * dt;

          fuses = fuses.filter((f) => {
            if (Math.hypot(f.x - pX, f.y - pY) < 26) {
              curScore += 80;
              beep('coin');
              return false;
            }
            return true;
          });
          if (fuses.length === 0) {
            curLevel += 1;
            curScore += 150;
            fuses = Array.from({ length: 5 }, () => ({
              x: 50 + Math.random() * (W - 100),
              y: 50 + Math.random() * (H - 100),
            }));
          }
          if (gd < 28 && hitCooldown <= 0) {
            curHp -= 1;
            hitCooldown = 1.2;
            ghost = { x: pX > W / 2 ? 40 : W - 40, y: Math.random() * (H - 80) + 40 };
            beep('hurt');
            if (curHp <= 0) endRun();
          }
          syncHud();
        }

        // 4. RPG: Relic Dungeon
        else if (kind === 'rpg') {
          const spd = 210;
          if (keys.has('ArrowLeft') || keys.has('KeyA')) pX -= spd * dt;
          if (keys.has('ArrowRight') || keys.has('KeyD')) pX += spd * dt;
          if (keys.has('ArrowUp') || keys.has('KeyW')) pY -= spd * dt;
          if (keys.has('ArrowDown') || keys.has('KeyS')) pY += spd * dt;
          pX = Math.max(24, Math.min(W - 24, pX));
          pY = Math.max(24, Math.min(H - 24, pY));
          if (keys.has('Space') && swordTimer <= 0) swordTimer = 0.24;
          if (swordTimer > 0) swordTimer -= dt;

          spawnT -= dt;
          if (spawnT <= 0 && enemies.length < 6 + curLevel) {
            spawnT = Math.max(0.75, 1.8 / diffMult);
            const isBoss = curLevel >= 2 && Math.random() < 0.18;
            enemies.push({
              x: Math.random() < 0.5 ? 16 : W - 16,
              y: 30 + Math.random() * (H - 60),
              hp: isBoss ? 3 : 1,
              maxHp: isBoss ? 3 : 1,
              boss: isBoss,
            });
          }

          enemies.forEach((e) => {
            const dx = pX - e.x;
            const dy = pY - e.y;
            const d = Math.hypot(dx, dy) || 1;
            const es = (e.boss ? 56 : 82 + curLevel * 8) * diffMult;
            e.x += (dx / d) * es * dt;
            e.y += (dy / d) * es * dt;
            if (swordTimer > 0 && d < (e.boss ? 70 : 62)) {
              e.hp -= 1;
              e.x -= (dx / d) * 34;
              e.y -= (dy / d) * 34;
              beep('hit');
              if (e.hp <= 0) {
                curScore += e.boss ? 120 : 35;
                curLevel = 1 + Math.floor(curScore / 200);
                gems.push({ x: e.x, y: e.y });
              }
            } else if (d < (e.boss ? 26 : 20) && hitCooldown <= 0) {
              curHp -= 1;
              hitCooldown = 0.9;
              beep('hurt');
              if (curHp <= 0) endRun();
            }
          });
          enemies = enemies.filter((e) => e.hp > 0);
          gems = gems.filter((g) => {
            if (Math.hypot(g.x - pX, g.y - pY) < 28) {
              curScore += 25;
              beep('coin');
              return false;
            }
            return true;
          });
          syncHud();
        }

        // 5. INDIE: Neon Breaker
        else {
          if (keys.has('ArrowLeft') || keys.has('KeyA')) paddleX -= 380 * dt;
          else if (keys.has('ArrowRight') || keys.has('KeyD')) paddleX += 380 * dt;
          else paddleX += (pointer.x - paddleX) * Math.min(1, dt * 14);
          paddleX = Math.max(54, Math.min(W - 54, paddleX));

          ball.x += ball.vx * diffMult * dt;
          ball.y += ball.vy * diffMult * dt;
          if (ball.x < 10 || ball.x > W - 10) { ball.vx *= -1; ball.x = Math.max(10, Math.min(W - 10, ball.x)); }
          if (ball.y < 10) { ball.vy = Math.abs(ball.vy); }
          if (ball.y > H - 36 && ball.y < H - 18 && Math.abs(ball.x - paddleX) < 58 && ball.vy > 0) {
            ball.vy = -Math.abs(ball.vy) * 1.02;
            ball.vx = (ball.x - paddleX) * 5.2;
            beep('hit');
          }
          bricks = bricks.filter((b) => {
            if (ball.x > b.x && ball.x < b.x + b.w && ball.y > b.y && ball.y < b.y + b.h) {
              ball.vy *= -1;
              b.hp -= 1;
              curScore += 30;
              beep('coin');
              return b.hp > 0;
            }
            return true;
          });
          if (bricks.length === 0) {
            curLevel += 1;
            curScore += 120;
            initBricks(curLevel);
            ball = { x: W / 2, y: H - 70, vx: 225, vy: -255 };
          }
          if (ball.y > H + 20) {
            curHp -= 1;
            beep('hurt');
            if (curHp <= 0) endRun();
            else ball = { x: W / 2, y: H - 70, vx: 210, vy: -245 };
          }
          syncHud();
        }
      }

      // RENDER FRAME
      ctx.clearRect(0, 0, W, H);
      if (kind === 'racing') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(110, 0, W - 220, H);
        ctx.fillStyle = '#e2b93b';
        for (let y = roadOffset - 60; y < H + 60; y += 60) {
          ctx.fillRect(W / 2 - 4, y, 8, 30);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(110, 0, 6, H);
        ctx.fillRect(W - 116, 0, 6, H);
        raceCars.forEach((c) => {
          if (c.coin) {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(c.x, c.y, 12, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = c.color;
            ctx.fillRect(c.x - 17, c.y - 28, 34, 56);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(c.x - 13, c.y + 22, 8, 5);
            ctx.fillRect(c.x + 5, c.y + 22, 8, 5);
          }
        });
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(carX - 18, H - 92, 36, 58);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(carX - 12, H - 80, 24, 16);
        ctx.fillStyle = 'rgba(15,23,42,0.8)';
        ctx.fillRect(16, H - 22, 100, 10);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(16, H - 22, nitro, 10);
      } else if (kind === 'shooter') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#091022');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        targets.forEach((t) => {
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fillStyle = t.gold ? '#facc15' : '#f43f5e';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.25, 0, Math.PI * 2);
          ctx.fillStyle = t.gold ? '#92400e' : '#881337';
          ctx.fill();
        });
        shots.forEach((s) => {
          ctx.strokeStyle = `rgba(56,189,248,${s.life * 5})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 18 * (1 - s.life * 4), 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
        ctx.moveTo(pointer.x - 18, pointer.y); ctx.lineTo(pointer.x + 18, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - 18); ctx.lineTo(pointer.x, pointer.y + 18);
        ctx.stroke();
      } else if (kind === 'horror') {
        ctx.fillStyle = '#05070d';
        ctx.fillRect(0, 0, W, H);
        const light = ctx.createRadialGradient(pX, pY, 12, pX, pY, 145);
        light.addColorStop(0, 'rgba(254, 240, 138, 0.26)');
        light.addColorStop(0.5, 'rgba(148, 163, 184, 0.08)');
        light.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = light;
        ctx.fillRect(0, 0, W, H);
        fuses.forEach((f) => {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(f.x - 7, f.y - 10, 14, 20);
        });
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ghost.x - 6, ghost.y - 4, 4, 4);
        ctx.fillRect(ghost.x + 2, ghost.y - 4, 4, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pX, pY, 12, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'rpg') {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        gems.forEach((g) => {
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.moveTo(g.x, g.y - 8); ctx.lineTo(g.x + 8, g.y); ctx.lineTo(g.x, g.y + 8); ctx.lineTo(g.x - 8, g.y);
          ctx.fill();
        });
        enemies.forEach((e) => {
          ctx.fillStyle = e.boss ? '#9333ea' : '#ef4444';
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.boss ? 22 : 14, 0, Math.PI * 2);
          ctx.fill();
        });
        if (swordTimer > 0) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(pX, pY, 44, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pX, pY, 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#09091a';
        ctx.fillRect(0, 0, W, H);
        bricks.forEach((b) => {
          ctx.fillStyle = b.hp > 1 ? '#ffffff' : b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        });
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(paddleX - 50, H - 30, 100, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pausedRef.current) {
        ctx.fillStyle = 'rgba(2,6,23,0.65)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isAr ? 'متوقف مؤقتاً' : 'PAUSED', W / 2, H / 2);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, runId, kind, difficulty, isAr]);

  const restart = () => {
    setScore(0);
    setLevel(1);
    setHp(3);
    setCombo(0);
    setPaused(false);
    setRunning(true);
    setRunId((n) => n + 1);
  };

  const meta = GAME_META[kind];

  return (
    <div className="h-full flex flex-col bg-slate-950 text-white p-3 gap-2.5 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button type="button" onClick={onBack} className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" /> {isAr ? 'العودة' : 'Library'}
        </button>
        <div className="font-bold text-sm text-sky-300">{title}</div>
        <div className="flex items-center gap-1.5">
          {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => { setDifficulty(d); restart(); }}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                difficulty === d ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-300'
              }`}
            >
              {d}
            </button>
          ))}
          <button type="button" onClick={() => setSfxOn((s) => !s)} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer" title="SFX">
            {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-rose-300" />}
          </button>
          <button type="button" onClick={() => setPaused((p) => !p)} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer">
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono-num">
        <span className="text-emerald-300">{isAr ? 'النقاط' : 'Score'}: <b>{score}</b></span>
        <span className="text-sky-300">{isAr ? 'المستوى' : 'Level'}: <b>{level}</b></span>
        <span className="text-rose-300">HP: <b>{'♥'.repeat(Math.max(0, hp))}</b></span>
        {kind === 'shooter' && <span className="text-amber-300">Combo: <b>{combo}x</b></span>}
        <span className="text-slate-300 flex items-center gap-1"><Trophy className="w-3.5 h-3.5 text-amber-400" /> Best: <b>{progress.bestScore}</b></span>
      </div>

      <div className="relative flex-1 min-h-[260px] flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-black">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full max-h-[380px] object-contain cursor-crosshair" />
        {!running && (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <div className="text-2xl font-display font-extrabold text-amber-300">
              {isAr ? 'انتهت الجولة!' : 'Round Complete!'}
            </div>
            <div className="text-sm text-slate-200 font-mono-num">
              {isAr ? `النقاط: ${score} · المستوى: ${level}` : `Score: ${score} · Level: ${level}`}
            </div>
            <button type="button" onClick={restart} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> {isAr ? 'إعادة اللعب' : 'Play Again'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg bg-slate-900/80 border border-white/10 p-2.5">
          <div className="font-bold text-slate-200 mb-1">{isAr ? 'الإنجازات' : 'Achievements'}</div>
          <div className="flex flex-wrap gap-1">
            {meta.achs.map((a) => {
              const ok = progress.achievements.includes(a.id);
              return (
                <span key={a.id} className={`px-2 py-0.5 rounded border text-[10px] ${ok ? 'bg-amber-500/20 border-amber-400/40 text-amber-200' : 'bg-white/5 border-white/10 text-slate-500'}`}>
                  {isAr ? a.ar : a.en}
                </span>
              );
            })}
          </div>
        </div>
        <div className="rounded-lg bg-slate-900/80 border border-white/10 p-2.5">
          <div className="font-bold text-slate-200 mb-1">{isAr ? 'التحكم وأعلى النتائج' : 'Controls & Top Scores'}</div>
          <div className="text-slate-400">{isAr ? meta.controlsAr : meta.controlsEn}</div>
          {progress.leaderboard.length > 0 && (
            <div className="mt-1 flex gap-2 font-mono-num text-[10px] text-emerald-300">
              {progress.leaderboard.slice(0, 3).map((e, i) => (
                <span key={i}>#{i + 1}: {e.score}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
