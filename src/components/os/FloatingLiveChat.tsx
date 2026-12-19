import { useRef, useState } from 'react';
import { GripHorizontal, Minus, Maximize2, SlidersHorizontal, Radio } from 'lucide-react';
import { Language, LiveChatLine, LiveChatWindowState } from '../../types/game';
import { formatCompact } from '../../game/rules';

interface FloatingLiveChatProps {
  lang: Language;
  viewers: number;
  chatLines: LiveChatLine[];
  state: LiveChatWindowState;
  onChange: (next: LiveChatWindowState) => void;
  onReopenLive: () => void;
}

export function FloatingLiveChat({
  lang,
  viewers,
  chatLines,
  state,
  onChange,
  onReopenLive,
}: FloatingLiveChatProps) {
  const isAr = lang === 'ar';
  const [showPrefs, setShowPrefs] = useState(false);
  const dragRef = useRef<{ offX: number; offY: number } | null>(null);
  const resizeRef = useRef<{ sx: number; sy: number; sw: number; sh: number } | null>(null);

  const bg =
    state.theme === 'neon'
      ? `linear-gradient(180deg, rgba(24,8,48,${state.opacity}), rgba(10,16,36,${state.opacity}))`
      : state.theme === 'glass'
        ? `linear-gradient(180deg, rgba(30,41,59,${Math.min(0.86, state.opacity)}), rgba(15,23,42,${Math.min(0.86, state.opacity)}))`
        : `linear-gradient(180deg, rgba(10,14,24,${state.opacity}), rgba(15,23,42,${state.opacity}))`;

  const borderClass =
    state.theme === 'neon'
      ? 'border-fuchsia-500/60'
      : state.theme === 'glass'
        ? 'border-sky-300/40'
        : 'border-rose-500/45';

  const leftPos = Math.max(4, Math.min(typeof window !== 'undefined' ? window.innerWidth - 180 : 900, state.x));
  const topPos = Math.max(4, Math.min(typeof window !== 'undefined' ? window.innerHeight - 90 : 500, state.y));

  return (
    <div
      data-testid="floating-live-chat"
      style={{
        left: leftPos,
        top: topPos,
        width: state.minimized ? 210 : state.w,
        height: state.minimized ? 'auto' : state.h,
        background: bg,
      }}
      className={`fixed z-45 rounded-2xl border ${borderClass} shadow-2xl flex flex-col overflow-hidden text-slate-100 select-none`}
      onPointerMove={(e) => {
        if (dragRef.current) {
          e.stopPropagation();
          onChange({
            ...state,
            x: Math.max(0, Math.min(window.innerWidth - 140, e.clientX - dragRef.current.offX)),
            y: Math.max(0, Math.min(window.innerHeight - 70, e.clientY - dragRef.current.offY)),
          });
        } else if (resizeRef.current) {
          e.stopPropagation();
          onChange({
            ...state,
            w: Math.max(210, Math.min(480, resizeRef.current.sw + (e.clientX - resizeRef.current.sx))),
            h: Math.max(150, Math.min(540, resizeRef.current.sh + (e.clientY - resizeRef.current.sy))),
          });
        }
      }}
      onPointerUp={(e) => {
        if (dragRef.current || resizeRef.current) {
          e.stopPropagation();
          dragRef.current = null;
          resizeRef.current = null;
        }
      }}
    >
      {/* Draggable header */}
      <div
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = { offX: e.clientX - leftPos, offY: e.clientY - topPos };
        }}
        className="px-2.5 py-2 border-b border-white/10 flex items-center justify-between gap-1.5 cursor-move shrink-0"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <span className="text-[10px] font-bold text-rose-300 truncate">
            {isAr ? 'دردشة البث' : 'LIVE CHAT'}
          </span>
          <span className="text-[10px] font-mono-num text-slate-300">{formatCompact(viewers)}</span>
        </div>
        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            title={isAr ? 'تخصيص النافذة' : 'Customize Chat'}
            onClick={() => setShowPrefs((v) => !v)}
            className="w-5 h-5 rounded hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" />
          </button>
          <button
            type="button"
            title={state.minimized ? (isAr ? 'توسيع' : 'Expand') : (isAr ? 'تصغير' : 'Minimize')}
            onClick={() => onChange({ ...state, minimized: !state.minimized })}
            className="w-5 h-5 rounded hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            {state.minimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Inline Preferences */}
      {showPrefs && !state.minimized && (
        <div className="px-2.5 py-2 border-b border-white/10 bg-black/35 flex flex-col gap-1.5 text-[10px] shrink-0">
          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-300">{isAr ? 'الشفافية' : 'Opacity'}</span>
            <input
              type="range"
              min={0.45}
              max={1}
              step={0.05}
              value={state.opacity}
              onChange={(e) => onChange({ ...state, opacity: Number(e.target.value) })}
              className="w-24"
            />
          </label>
          <div className="flex items-center justify-between gap-1">
            {(['dark', 'neon', 'glass'] as const).map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => onChange({ ...state, theme: th })}
                className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                  state.theme === th ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/10 text-slate-300'
                }`}
              >
                {th}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...state, fontSize: state.fontSize === 'sm' ? 'md' : 'sm' })}
              className="px-2 py-0.5 rounded bg-white/10 text-slate-200 cursor-pointer"
            >
              {state.fontSize === 'sm' ? 'A-' : 'A+'}
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      {!state.minimized && (
        <>
          <div className="flex-1 overflow-y-auto os-scroll p-2 space-y-1.5">
            {chatLines.filter((l) => !l.isDeleted).slice(-28).map((l) => (
              <div
                key={l.id}
                className={`rounded-lg px-2 py-1 leading-snug ${state.fontSize === 'md' ? 'text-xs' : 'text-[10.5px]'} ${
                  l.badge === 'gift' ? 'bg-amber-500/20 border border-amber-400/35' : 'bg-white/[0.06]'
                }`}
              >
                {l.badge === 'gift' && <span className="text-amber-300 font-bold mr-1">[${l.giftAmount}]</span>}
                <span className="font-bold" style={{ color: l.authorColor }}>{l.authorName}: </span>
                <span className="text-slate-100">{l.text}</span>
              </div>
            ))}
          </div>
          <div className="px-2.5 py-1.5 border-t border-white/10 flex items-center justify-between text-[10px] shrink-0">
            <button
              type="button"
              onClick={onReopenLive}
              className="text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer font-semibold"
            >
              <Radio className="w-3 h-3" /> {isAr ? 'فتح نافذة البث' : 'Open LIVE'}
            </button>
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                resizeRef.current = { sx: e.clientX, sy: e.clientY, sw: state.w, sh: state.h };
              }}
              className="w-4 h-4 border-r-2 border-b-2 border-white/40 cursor-nwse-resize"
              title={isAr ? 'تغيير الحجم' : 'Resize'}
            />
          </div>
        </>
      )}
    </div>
  );
}
