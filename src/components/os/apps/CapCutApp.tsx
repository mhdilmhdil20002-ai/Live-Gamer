import { useState } from 'react';
import { Scissors, Sparkles, Music, Download } from 'lucide-react';
import { CapCutDraft, GameSaveData } from '../../../types/game';
import { GAMES_LIST, MUSIC_TRACKS } from '../../../data/catalog';

interface CapCutAppProps {
  save: GameSaveData;
  onExportDraft: (draft: CapCutDraft) => void;
}

const EFFECTS: CapCutDraft['effect'][] = ['none', 'cinematic', 'vibrant', 'retro', 'glow'];

export function CapCutApp({ save, onExportDraft }: CapCutAppProps) {
  const [title, setTitle] = useState('Epic Clutch Edit');
  const [game, setGame] = useState(GAMES_LIST[0]);
  const [trimStart, setTrimStart] = useState(10);
  const [trimEnd, setTrimEnd] = useState(85);
  const [captionText, setCaptionText] = useState('INSANE ENDING!');
  const [effect, setEffect] = useState<CapCutDraft['effect']>('vibrant');
  const [musicTrack, setMusicTrack] = useState(MUSIC_TRACKS[3].id);

  const previewFilter =
    effect === 'cinematic'
      ? 'contrast(1.18) saturate(0.9)'
      : effect === 'vibrant'
        ? 'saturate(1.45) brightness(1.06)'
        : effect === 'retro'
          ? 'sepia(0.55) contrast(1.05)'
          : effect === 'glow'
            ? 'brightness(1.15) contrast(1.1)'
            : 'none';

  return (
    <div className="p-4 flex flex-col gap-4 h-full overflow-y-auto os-scroll">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-display font-bold text-white">
          <Scissors className="w-4 h-4 text-sky-400" /> CapCut Studio
        </div>
        <span className="text-xs text-slate-400">Exported clips give +38% YouTube views</span>
      </div>

      {/* Preview frame */}
      <div
        className="h-36 rounded-xl bg-gradient-to-br from-slate-900 via-sky-900 to-rose-900 border border-white/15 flex items-center justify-center relative overflow-hidden"
        style={{ filter: previewFilter }}
      >
        <div className="text-center px-4">
          <div className="text-xs uppercase tracking-wider text-sky-200">{game}</div>
          <div className="font-display text-2xl font-extrabold text-white drop-shadow">{captionText || title}</div>
        </div>
        <span className="absolute bottom-2 right-3 text-[10px] font-mono-num bg-black/55 px-2 py-0.5 rounded text-white">
          {trimStart}s → {trimEnd}s ({Math.max(5, trimEnd - trimStart)}s)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <label className="flex flex-col gap-1">
          <span className="text-slate-400">Project Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-white" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-400">Source Gameplay</span>
          <select value={game} onChange={(e) => setGame(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-white">
            {GAMES_LIST.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-400">On-Screen Caption</span>
          <input value={captionText} onChange={(e) => setCaptionText(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-white" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-400 flex items-center gap-1"><Music className="w-3 h-3" /> Background Music</span>
          <select value={musicTrack} onChange={(e) => setMusicTrack(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-white">
            {MUSIC_TRACKS.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.mood})</option>)}
          </select>
        </label>
      </div>

      {/* Cut / Trim timeline */}
      <div className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex flex-col gap-2 text-xs">
        <div className="flex justify-between text-slate-300">
          <span>Trim Timeline</span>
          <span className="font-mono-num">{trimStart}s – {trimEnd}s</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input type="range" min={0} max={50} value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} className="accent-sky-400" />
          <input type="range" min={55} max={100} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className="accent-sky-400" />
        </div>
      </div>

      {/* Effects */}
      <div>
        <div className="text-xs text-slate-400 mb-1.5 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Visual Effect</div>
        <div className="flex flex-wrap gap-1.5">
          {EFFECTS.map((ef) => (
            <button
              key={ef}
              type="button"
              onClick={() => setEffect(ef)}
              className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                effect === ef ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {ef}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onExportDraft({
            id: `draft_${Date.now()}`,
            title: title.trim() || 'Edited Video',
            game,
            trimStart,
            trimEnd,
            captionText,
            effect,
            musicTrack,
            exported: true,
          })
        }
        className="py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" /> Export to YouTube Studio
      </button>

      {save.capCutDrafts.length > 0 && (
        <div className="border-t border-white/10 pt-3">
          <div className="text-xs text-slate-400 mb-2">Recent Exports ({save.capCutDrafts.length})</div>
          <div className="flex flex-wrap gap-2">
            {save.capCutDrafts.slice(0, 4).map((d) => (
              <div key={d.id} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200">
                {d.title} · {d.effect}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
