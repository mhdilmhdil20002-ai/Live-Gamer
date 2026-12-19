import { useEffect, useState } from 'react';
import { ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { IOSAlarm, IOSNote, IOSSystemState } from '../types';
import { ThemeManager } from '../managers';

function AppBar({
  title,
  onBack,
  right,
  theme,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
  theme: 'dark' | 'light';
}) {
  const t = ThemeManager.getTokens(theme);
  return (
    <div className={`flex items-center justify-between px-3 py-2.5 border-b ${t.hairline} shrink-0`}>
      <button type="button" onClick={onBack} className="flex items-center gap-0.5 text-xs font-semibold text-sky-500 cursor-pointer">
        <ChevronLeft className="w-4 h-4" />
        <span>Home</span>
      </button>
      <span className="text-xs font-bold">{title}</span>
      <div className="min-w-[44px] flex justify-end">{right}</div>
    </div>
  );
}

/* ==================== CALCULATOR ==================== */
export function IOSCalculatorApp({ state, onBack }: { state: IOSSystemState; onBack: () => void }) {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<'+' | '-' | '*' | '/' | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const inputDigit = (d: string) => {
    if (resetNext) {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
      return;
    }
    if (d === '.' && display.includes('.')) return;
    setDisplay((cur) => (cur === '0' && d !== '.' ? d : cur + d));
  };

  const compute = (a: number, b: number, operator: '+' | '-' | '*' | '/'): number => {
    if (operator === '+') return a + b;
    if (operator === '-') return a - b;
    if (operator === '*') return a * b;
    return b === 0 ? NaN : a / b;
  };

  const chooseOp = (nextOp: '+' | '-' | '*' | '/') => {
    const val = Number(display);
    if (prev !== null && op && !resetNext) {
      const result = compute(prev, val, op);
      setDisplay(Number.isFinite(result) ? String(Number(result.toFixed(8))) : 'Error');
      setPrev(Number.isFinite(result) ? result : null);
    } else {
      setPrev(val);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const equals = () => {
    if (prev === null || !op) return;
    const result = compute(prev, Number(display), op);
    setDisplay(Number.isFinite(result) ? String(Number(result.toFixed(8))) : 'Error');
    setPrev(null);
    setOp(null);
    setResetNext(true);
  };

  const clear = () => {
    setDisplay('0');
    setPrev(null);
    setOp(null);
    setResetNext(false);
  };

  const rows: { label: string; kind: 'util' | 'op' | 'num'; action: () => void; wide?: boolean }[][] = [
    [
      { label: 'AC', kind: 'util', action: clear },
      { label: '±', kind: 'util', action: () => setDisplay((d) => String(-Number(d))) },
      { label: '%', kind: 'util', action: () => setDisplay((d) => String(Number(d) / 100)) },
      { label: '÷', kind: 'op', action: () => chooseOp('/') },
    ],
    [
      { label: '7', kind: 'num', action: () => inputDigit('7') },
      { label: '8', kind: 'num', action: () => inputDigit('8') },
      { label: '9', kind: 'num', action: () => inputDigit('9') },
      { label: '×', kind: 'op', action: () => chooseOp('*') },
    ],
    [
      { label: '4', kind: 'num', action: () => inputDigit('4') },
      { label: '5', kind: 'num', action: () => inputDigit('5') },
      { label: '6', kind: 'num', action: () => inputDigit('6') },
      { label: '−', kind: 'op', action: () => chooseOp('-') },
    ],
    [
      { label: '1', kind: 'num', action: () => inputDigit('1') },
      { label: '2', kind: 'num', action: () => inputDigit('2') },
      { label: '3', kind: 'num', action: () => inputDigit('3') },
      { label: '+', kind: 'op', action: () => chooseOp('+') },
    ],
    [
      { label: '0', kind: 'num', action: () => inputDigit('0'), wide: true },
      { label: '.', kind: 'num', action: () => inputDigit('.') },
      { label: '=', kind: 'op', action: equals },
    ],
  ];

  return (
    <div data-testid="ios-calculator-app" className="flex-1 flex flex-col bg-black text-white">
      <AppBar title="Calculator" onBack={onBack} theme="dark" />
      <div className="flex-1 flex flex-col justify-end px-4 pb-2">
        {op && prev !== null && (
          <div className="text-right text-xs text-slate-400 font-mono-num">
            {prev} {op}
          </div>
        )}
        <div
          data-testid="ios-calc-display"
          className="text-right text-5xl font-mono-num font-light tracking-tight truncate"
        >
          {display}
        </div>
      </div>
      <div className="p-3 grid gap-2">
        {rows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-4 gap-2">
            {row.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.action}
                className={`h-14 rounded-full text-xl font-medium cursor-pointer active:brightness-125 transition ${
                  btn.wide ? 'col-span-2 text-left pl-6' : ''
                } ${
                  btn.kind === 'op'
                    ? 'bg-amber-500 text-white'
                    : btn.kind === 'util'
                      ? 'bg-zinc-400 text-black'
                      : 'bg-zinc-800 text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== CLOCK ==================== */
export function IOSClockApp({
  state,
  onToggleAlarm,
  onAddAlarm,
  onBack,
}: {
  state: IOSSystemState;
  onToggleAlarm: (id: string) => void;
  onAddAlarm: (alarm: IOSAlarm) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<'world' | 'alarm' | 'stopwatch' | 'timer'>('world');
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [newAlarmTime, setNewAlarmTime] = useState('07:30');
  const t = ThemeManager.getTokens(state.settings.theme);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => setSwMs((v) => v + 100), 100);
    return () => window.clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const fmtSw = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  };

  const now = new Date();
  const zones = [
    { city: 'Local', offset: -now.getTimezoneOffset() / 60 },
    { city: 'London', offset: 0 },
    { city: 'Baghdad', offset: 3 },
    { city: 'Tokyo', offset: 9 },
  ];

  return (
    <div data-testid="ios-clock-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar title="Clock" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-3">
        {tab === 'world' && (
          <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
            {zones.map((z) => {
              const dt = new Date(now.getTime() + (z.offset * 60 + now.getTimezoneOffset()) * 60000);
              return (
                <div key={z.city} className="flex items-center justify-between px-3 py-3">
                  <span className="text-xs font-semibold">{z.city}</span>
                  <span className="text-lg font-mono-num font-bold">
                    {dt.toTimeString().slice(0, 5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'alarm' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="time"
                value={newAlarmTime}
                onChange={(e) => setNewAlarmTime(e.target.value)}
                className={`flex-1 rounded-xl border px-3 py-1.5 text-xs font-mono-num ${t.surface}`}
              />
              <button
                type="button"
                onClick={() =>
                  onAddAlarm({
                    id: `alm_${Date.now()}`,
                    time: newAlarmTime,
                    label: 'Custom Alarm',
                    enabled: true,
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
              {state.alarms.map((alm) => (
                <div key={alm.id} className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <div className="text-lg font-mono-num font-bold leading-none">{alm.time}</div>
                    <div className={`text-[10px] ${t.mutedText}`}>{alm.label}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alm.enabled}
                    aria-label={`Alarm ${alm.label}`}
                    onClick={() => onToggleAlarm(alm.id)}
                    className={`w-10 h-6 rounded-full p-0.5 cursor-pointer ${
                      alm.enabled ? 'bg-emerald-500' : 'bg-slate-500/40'
                    }`}
                  >
                    <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${alm.enabled ? 'translate-x-4' : ''}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="flex flex-col items-center gap-4 pt-6">
            <div className="text-4xl font-mono-num font-bold">{fmtSw(swMs)}</div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => (swRunning ? setLaps((l) => [swMs, ...l].slice(0, 6)) : setSwMs(0))}
                className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${t.subtleSurface}`}
              >
                {swRunning ? 'Lap' : 'Reset'}
              </button>
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className={`px-5 py-2 rounded-full text-xs font-bold text-white cursor-pointer ${
                  swRunning ? 'bg-red-500' : 'bg-emerald-500'
                }`}
              >
                {swRunning ? 'Stop' : 'Start'}
              </button>
            </div>
            {laps.length > 0 && (
              <div className={`w-full rounded-2xl border divide-y text-xs ${t.surface} ${t.hairline}`}>
                {laps.map((l, i) => (
                  <div key={i} className="flex justify-between px-3 py-2 font-mono-num">
                    <span>Lap {laps.length - i}</span>
                    <span>{fmtSw(l)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'timer' && (
          <div className="flex flex-col items-center gap-4 pt-6">
            <div className="text-4xl font-mono-num font-bold">
              {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
            </div>
            <div className="flex gap-2">
              {[30, 60, 180].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(preset);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${t.subtleSurface}`}
                >
                  {preset}s
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`px-6 py-2 rounded-full text-xs font-bold text-white cursor-pointer ${
                timerRunning ? 'bg-red-500' : 'bg-amber-500'
              }`}
            >
              {timerRunning ? 'Pause' : 'Start Timer'}
            </button>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-4 border-t py-2 text-[10px] font-semibold ${t.hairline}`}>
        {(['world', 'alarm', 'stopwatch', 'timer'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`capitalize cursor-pointer ${tab === k ? 'text-amber-500' : t.mutedText}`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ==================== CALENDAR ==================== */
export function IOSCalendarApp({
  state,
  gameDay,
  onBack,
}: {
  state: IOSSystemState;
  gameDay: number;
  onBack: () => void;
}) {
  const t = ThemeManager.getTokens(state.settings.theme);
  const activeDay = ((gameDay - 1) % 30) + 1;
  const days = Array.from({ length: 30 }, (_, i) => i + 1);
  const weekLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div data-testid="ios-calendar-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar title="Calendar" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-3">
        <div className="text-base font-bold text-red-500">Creator Month · Day {gameDay}</div>
        <div className={`rounded-2xl border p-3 ${t.surface}`}>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold opacity-60 mb-2">
            {weekLabels.map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-mono-num">
            {days.map((d) => (
              <div
                key={d}
                className={`aspect-square rounded-full flex items-center justify-center ${
                  d === activeDay ? 'bg-red-500 text-white font-bold' : ''
                }`}
              >
                {d}
              </div>
            ))}
          </div>
        </div>
        <div className={`rounded-2xl border p-3 space-y-2 text-xs ${t.surface}`}>
          <div className="font-bold">Upcoming Schedule</div>
          <div className="border-l-2 border-sky-500 pl-2">
            <div className="font-semibold">YouTube Upload Window</div>
            <div className={`text-[10px] ${t.mutedText}`}>Today · 18:00</div>
          </div>
          <div className="border-l-2 border-emerald-500 pl-2">
            <div className="font-semibold">Livestream Prime Time</div>
            <div className={`text-[10px] ${t.mutedText}`}>Today · 21:00</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== NOTES ==================== */
export function IOSNotesApp({
  state,
  onUpsertNote,
  onDeleteNote,
  onBack,
}: {
  state: IOSSystemState;
  onUpsertNote: (note: IOSNote) => void;
  onDeleteNote: (id: string) => void;
  onBack: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const t = ThemeManager.getTokens(state.settings.theme);

  const openNote = (note: IOSNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setBody(note.body);
  };

  const createNew = () => {
    setEditingId('__new__');
    setTitle('');
    setBody('');
  };

  const saveCurrent = () => {
    const cleanTitle = title.trim() || 'Untitled Note';
    onUpsertNote({
      id: editingId && editingId !== '__new__' ? editingId : `note_${Date.now()}`,
      title: cleanTitle,
      body: body.trim(),
      updatedAt: Date.now(),
    });
    setEditingId(null);
  };

  return (
    <div data-testid="ios-notes-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar
        title="Notes"
        onBack={editingId ? () => setEditingId(null) : onBack}
        theme={state.settings.theme}
        right={
          editingId ? (
            <button type="button" onClick={saveCurrent} className="text-xs font-bold text-amber-500 cursor-pointer">
              Save
            </button>
          ) : (
            <button
              type="button"
              aria-label="New note"
              onClick={createNew}
              className="text-amber-500 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          )
        }
      />

      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2">
        {editingId ? (
          <div className="flex flex-col gap-2 h-full">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${t.surface}`}
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your ideas..."
              className={`flex-1 min-h-[240px] rounded-xl border p-3 text-xs resize-none ${t.surface}`}
            />
          </div>
        ) : state.notes.length === 0 ? (
          <div className={`text-center py-12 text-xs ${t.mutedText}`}>No notes yet. Tap + to create one.</div>
        ) : (
          state.notes.map((n) => (
            <div key={n.id} className={`rounded-2xl border p-3 flex items-start gap-2 ${t.surface}`}>
              <button type="button" onClick={() => openNote(n)} className="flex-1 min-w-0 text-left cursor-pointer">
                <div className="text-xs font-bold truncate">{n.title}</div>
                <div className={`text-[11px] line-clamp-2 mt-0.5 ${t.mutedText}`}>{n.body || 'Empty note'}</div>
              </button>
              <button
                type="button"
                aria-label={`Delete note ${n.title}`}
                onClick={() => onDeleteNote(n.id)}
                className="p-1 text-red-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
