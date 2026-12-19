import React, { useEffect, useRef, useState } from 'react';
import { Shield, Trophy, User, Zap } from 'lucide-react';
import { FootballCareerState, Language } from '../../../types/game';
import {
  advanceTournamentStage,
  computeBallShotTrajectory,
  evaluateGoalkeeperDive,
} from '../../../game/rules';

interface FootballGameProps {
  lang: Language;
  career: FootballCareerState;
  onUpdateCareer: (next: FootballCareerState, creatorRewardCash?: number) => void;
}

const TEAMS = ['Baghdad United', 'Tigris FC', 'Basra Eagles', 'Erbil Stars', 'Mesopotamia Pro'];
const KIT_COLORS = ['#0284c7', '#dc2626', '#16a34a', '#7c3aed', '#f59e0b'];

export const FootballGame: React.FC<FootballGameProps> = ({ lang, career, onUpdateCareer }) => {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<'pitch' | 'career' | 'training'>('pitch');

  // Interactive match state (Penalty / 1v1 / Goalkeeper Reflexes)
  const [aimX, setAimX] = useState(0); // -1..1
  const [power, setPower] = useState(0.72); // 0.2..1
  const [spin, setSpin] = useState(0.2); // -1..1
  const [keeperPos, setKeeperPos] = useState(0); // -1..1 for goalkeeper career
  const [roundResult, setRoundResult] = useState<string>('');
  const [scoreMe, setScoreMe] = useState(0);
  const [scoreCpu, setScoreCpu] = useState(0);
  const [roundNum, setRoundNum] = useState(1);

  const animRef = useRef({
    ballX: 0,
    ballY: 1, // 1 = spot, 0 = goal line
    ballCurve: 0,
    aiKeeperX: 0,
    moving: false,
    progress: 0,
  });

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (c && ctx) {
        const w = c.width;
        const h = c.height;
        const a = animRef.current;

        // Stadium sky & pitch
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h * 0.28);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(0, h * 0.28, w, h * 0.72);
        // Grass stripes
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        for (let i = 0; i < 8; i += 2) {
          ctx.fillRect((i * w) / 8, h * 0.28, w / 8, h * 0.72);
        }

        // Goal frame
        const gx = w * 0.22;
        const gw = w * 0.56;
        const gy = h * 0.16;
        const gh = h * 0.2;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        for (let x = gx; x <= gx + gw; x += 22) {
          ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke();
        }
        for (let y = gy; y <= gy + gh; y += 18) {
          ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.strokeRect(gx, gy, gw, gh);

        // Penalty box lines
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.12, h * 0.36, w * 0.76, h * 0.36);

        // Goalkeeper rendering
        const keeperVal = career.mode === 'goalkeeper' ? keeperPos : a.aiKeeperX;
        const kx = w / 2 + keeperVal * (gw * 0.44);
        const ky = gy + gh * 0.62;
        ctx.fillStyle = career.mode === 'goalkeeper' ? career.kitColor : '#f59e0b';
        ctx.fillRect(kx - 14, ky - 24, 28, 36);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(kx, ky - 32, 9, 0, Math.PI * 2);
        ctx.fill();
        // Gloves
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(kx - 20, ky - 10, 6, 0, Math.PI * 2);
        ctx.arc(kx + 20, ky - 10, 6, 0, Math.PI * 2);
        ctx.fill();

        // Aim target indicator in Player mode
        if (career.mode === 'player' && !a.moving) {
          const tx = w / 2 + aimX * (gw * 0.44);
          const ty = gy + gh * (0.8 - power * 0.55);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(tx, ty, 12, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Ball with curve & scale
        const bx = w / 2 + (a.ballX + a.ballCurve * Math.sin(a.progress * Math.PI)) * (gw * 0.44);
        const by = h * 0.84 - (1 - a.ballY) * (h * 0.61);
        const radius = 14 - (1 - a.ballY) * 6;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(bx, by + radius + 3, radius * 0.9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Subtle player / goalkeeper shirt badge
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${career.teamName} · #${career.shirtNumber} ${career.playerName} (${career.mode === 'goalkeeper' ? 'GK' : career.position})`,
          w / 2,
          26,
        );
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [aimX, career.kitColor, career.mode, career.playerName, career.position, career.shirtNumber, career.teamName, keeperPos, power]);

  const finishMatchIfNeeded = (nextMe: number, nextCpu: number, nextRound: number, deltaGoals: number, deltaSaves: number) => {
    if (nextRound <= 5) {
      setScoreMe(nextMe);
      setScoreCpu(nextCpu);
      setRoundNum(nextRound);
      return;
    }
    const won = nextMe >= nextCpu;
    const reward = won ? 180 : 75;
    const nextStage = advanceTournamentStage(career.tournamentStage, won);
    const updated: FootballCareerState = {
      ...career,
      matchesPlayed: career.matchesPlayed + 1,
      goals: career.goals + deltaGoals,
      saves: career.saves + deltaSaves,
      wins: career.wins + (won ? 1 : 0),
      earnings: career.earnings + reward,
      tournamentStage: nextStage,
    };
    onUpdateCareer(updated, Math.round(reward * 0.35));
    setRoundResult(
      isAr
        ? `${won ? 'فوز!' : 'خسارة'} (${nextMe}-${nextCpu}) · +$${reward} · المرحلة: ${nextStage}`
        : `${won ? 'VICTORY!' : 'DEFEAT'} (${nextMe}-${nextCpu}) · +$${reward} · Stage: ${nextStage}`,
    );
    setScoreMe(0);
    setScoreCpu(0);
    setRoundNum(1);
  };

  const shootPenalty = () => {
    if (animRef.current.moving) return;
    const traj = computeBallShotTrajectory({
      power,
      aimX,
      spin,
      shootingSkill: career.shooting,
    });
    const finalBallX = Math.max(-1, Math.min(1, aimX + spin * 0.14 + (Math.random() - 0.5) * traj.accuracyError));
    const cpuKeeperX = (Math.random() * 2 - 1) * 0.85;
    const diveCheck = evaluateGoalkeeperDive({
      keeperX: cpuKeeperX,
      ballX: finalBallX,
      diveReach: 0.34,
      reflexSkill: 62,
      positioningSkill: 60,
    });

    animRef.current = {
      ballX: 0,
      ballY: 1,
      ballCurve: spin * 0.25,
      aiKeeperX: 0,
      moving: true,
      progress: 0,
    };

    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 620);
      animRef.current.progress = t;
      animRef.current.ballX = finalBallX * t;
      animRef.current.ballY = 1 - t;
      animRef.current.aiKeeperX = cpuKeeperX * Math.min(1, t * 1.15);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        animRef.current.moving = false;
        const scored = !diveCheck.saved;
        setRoundResult(scored ? (isAr ? 'هدف رائع!' : 'GOAL! Top strike!') : (isAr ? 'تصدى لها الحارس!' : 'Saved by the keeper!'));
        finishMatchIfNeeded(scoreMe + (scored ? 1 : 0), scoreCpu + (scored ? 0 : 1), roundNum + 1, scored ? 1 : 0, 0);
        window.setTimeout(() => {
          animRef.current.ballX = 0;
          animRef.current.ballY = 1;
          animRef.current.ballCurve = 0;
        }, 700);
      }
    };
    requestAnimationFrame(step);
  };

  const diveAsKeeper = (targetDiveX: number) => {
    if (animRef.current.moving) return;
    setKeeperPos(targetDiveX);
    const shotX = (Math.random() * 2 - 1) * 0.88;
    const diveCheck = evaluateGoalkeeperDive({
      keeperX: targetDiveX,
      ballX: shotX,
      diveReach: 0.36 + (career.diving / 260),
      reflexSkill: career.reflexes,
      positioningSkill: career.positioning,
    });
    animRef.current = {
      ballX: 0,
      ballY: 1,
      ballCurve: (Math.random() - 0.5) * 0.25,
      aiKeeperX: targetDiveX,
      moving: true,
      progress: 0,
    };
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 560);
      animRef.current.progress = t;
      animRef.current.ballX = shotX * t;
      animRef.current.ballY = 1 - t;
      if (t < 1) requestAnimationFrame(step);
      else {
        animRef.current.moving = false;
        const saved = diveCheck.saved;
        setRoundResult(
          saved
            ? diveCheck.catchClean
              ? (isAr ? 'إمساك نظيف رائع!' : 'CLEAN CATCH! Great reflexes!')
              : (isAr ? 'تصدي وتشتيت ممتاز!' : 'PUNCHED AWAY! Brilliant save!')
            : (isAr ? 'دخلت المرمى!' : 'Goal conceded! Read the curve.'),
        );
        finishMatchIfNeeded(scoreMe + (saved ? 1 : 0), scoreCpu + (saved ? 0 : 1), roundNum + 1, 0, saved ? 1 : 0);
        window.setTimeout(() => {
          animRef.current.ballX = 0;
          animRef.current.ballY = 1;
          animRef.current.ballCurve = 0;
        }, 700);
      }
    };
    requestAnimationFrame(step);
  };

  const trainSkill = (key: 'speed' | 'shooting' | 'passing' | 'reflexes' | 'diving' | 'positioning') => {
    const cost = 60;
    if (career.earnings < cost) return;
    const nextVal = Math.min(99, career[key] + 3);
    const updated: FootballCareerState = {
      ...career,
      [key]: nextVal,
      earnings: career.earnings - cost,
    };
    updated.rating = Math.round((updated.speed + updated.shooting + updated.passing + updated.reflexes + updated.diving + updated.positioning) / 6);
    onUpdateCareer(updated);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-white text-xs overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-emerald-400" />
          <span className="font-bold">Pro Striker & Keeper 26</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono-num">OVR {career.rating}</span>
          <span className="text-amber-300 font-mono-num">${career.earnings}</span>
        </div>
        <div className="flex items-center gap-1">
          {([
            ['pitch', isAr ? 'الملعب' : 'Match'],
            ['career', isAr ? 'المسيرة' : 'Career'],
            ['training', isAr ? 'التدريب' : 'Training'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${tab === id ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-200'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'pitch' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            <canvas ref={canvasRef} width={720} height={360} className="w-full h-full object-contain" />
            <div className="absolute top-2 right-3 px-2.5 py-1 rounded bg-black/70 font-mono-num text-[11px]">
              R{roundNum}/5 · {scoreMe} - {scoreCpu} · {career.tournamentStage}
            </div>
            {roundResult && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-xl bg-slate-900/95 border border-emerald-400/50 text-emerald-300 font-bold">
                {roundResult}
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-900 border-t border-white/10 space-y-2 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateCareer({ ...career, mode: 'player' })}
                  className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${career.mode === 'player' ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/10'}`}
                >
                  <User className="w-3.5 h-3.5" /> {isAr ? 'مسيرة لاعب' : 'Player Mode'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCareer({ ...career, mode: 'goalkeeper', position: 'GK' })}
                  className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${career.mode === 'goalkeeper' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-white/10'}`}
                >
                  <Shield className="w-3.5 h-3.5" /> {isAr ? 'مسيرة حارس مرمى' : 'Goalkeeper Mode'}
                </button>
              </div>
            </div>

            {career.mode === 'player' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400">{isAr ? 'الاتجاه' : 'Aim'} ({aimX.toFixed(1)})</span>
                  <input type="range" min={-1} max={1} step={0.1} value={aimX} onChange={(e) => setAimX(Number(e.target.value))} />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400">{isAr ? 'القوة' : 'Power'} ({Math.round(power * 100)}%)</span>
                  <input type="range" min={0.25} max={1} step={0.05} value={power} onChange={(e) => setPower(Number(e.target.value))} />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400">{isAr ? 'الدوران' : 'Spin'} ({spin.toFixed(1)})</span>
                  <input type="range" min={-1} max={1} step={0.1} value={spin} onChange={(e) => setSpin(Number(e.target.value))} />
                </label>
                <button type="button" onClick={shootPenalty} className="py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer">
                  {isAr ? 'سدد!' : 'SHOOT!'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {([
                  [-0.85, isAr ? 'غوص يسار' : 'Dive Left'],
                  [-0.42, isAr ? 'يسار' : 'Low Left'],
                  [0, isAr ? 'تثبيت وسط' : 'Hold Center'],
                  [0.42, isAr ? 'يمين' : 'Low Right'],
                  [0.85, isAr ? 'غوص يمين' : 'Dive Right'],
                ] as const).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => diveAsKeeper(val)}
                    className="py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'career' && (
        <div className="flex-1 p-4 overflow-y-auto space-y-3 max-w-xl">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'اسم اللاعب' : 'Player Name'}</span>
              <input
                value={career.playerName}
                onChange={(e) => onUpdateCareer({ ...career, playerName: e.target.value.slice(0, 18) })}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'الفريق' : 'Team'}</span>
              <select
                value={career.teamName}
                onChange={(e) => onUpdateCareer({ ...career, teamName: e.target.value })}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10"
              >
                {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'المركز' : 'Position'}</span>
              <select
                value={career.position}
                onChange={(e) => {
                  const pos = e.target.value as FootballCareerState['position'];
                  onUpdateCareer({ ...career, position: pos, mode: pos === 'GK' ? 'goalkeeper' : 'player' });
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10"
              >
                {(['ST', 'CAM', 'LW', 'RW', 'CM', 'GK'] as const).map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'رقم القميص' : 'Shirt Number'}</span>
              <input
                type="number"
                min={1}
                max={99}
                value={career.shirtNumber}
                onChange={(e) => onUpdateCareer({ ...career, shirtNumber: Math.max(1, Math.min(99, Number(e.target.value))) })}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 font-mono-num"
              />
            </label>
          </div>
          <div className="flex gap-2">
            {KIT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdateCareer({ ...career, kitColor: c })}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${career.kitColor === c ? 'border-white' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2 pt-2 font-mono-num">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10"><div className="text-[10px] text-slate-400">{isAr ? 'مباريات' : 'Matches'}</div><div className="text-base font-bold">{career.matchesPlayed}</div></div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10"><div className="text-[10px] text-slate-400">{isAr ? 'أهداف' : 'Goals'}</div><div className="text-base font-bold text-emerald-400">{career.goals}</div></div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10"><div className="text-[10px] text-slate-400">{isAr ? 'تصديات' : 'Saves'}</div><div className="text-base font-bold text-amber-400">{career.saves}</div></div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10"><div className="text-[10px] text-slate-400">{isAr ? 'فوز' : 'Wins'}</div><div className="text-base font-bold text-sky-400">{career.wins}</div></div>
          </div>
        </div>
      )}

      {tab === 'training' && (
        <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {([
            ['speed', isAr ? 'السرعة' : 'Speed'],
            ['shooting', isAr ? 'التسديد' : 'Shooting'],
            ['passing', isAr ? 'التمرير' : 'Passing'],
            ['reflexes', isAr ? 'رد الفعل' : 'Reflexes'],
            ['diving', isAr ? 'الغوص' : 'Diving'],
            ['positioning', isAr ? 'التمركز' : 'Positioning'],
          ] as const).map(([key, label]) => (
            <div key={key} className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2">
              <div className="flex justify-between font-bold">
                <span>{label}</span>
                <span className="text-emerald-400 font-mono-num">{career[key]}</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-400" style={{ width: `${career[key]}%` }} />
              </div>
              <button
                type="button"
                disabled={career.earnings < 60}
                onClick={() => trainSkill(key)}
                className="py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Zap className="w-3 h-3" /> {isAr ? 'تدريب ($60)' : 'Train ($60)'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
