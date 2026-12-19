import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Cloud,
  CloudFog,
  CloudRain,
  Delete,
  Heart,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  SkipBack,
  SkipForward,
  Sun,
  Trash2,
} from 'lucide-react';
import { GameSaveData } from '../../../types/game';
import { MAHDI_GAMES, MUSIC_TRACKS } from '../../../data/catalog';
import { formatTime } from '../../../game/rules';
import { IOSCallLogItem, IOSPhotoItem, IOSSystemState } from '../types';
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
      <div className="min-w-[40px] flex justify-end">{right}</div>
    </div>
  );
}

/* ==================== PHOTOS ==================== */
export function IOSPhotosApp({
  state,
  onToggleFav,
  onDeletePhoto,
  onBack,
}: {
  state: IOSSystemState;
  onToggleFav: (id: string) => void;
  onDeletePhoto: (id: string) => void;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'fav' | 'camera'>('all');
  const [selected, setSelected] = useState<IOSPhotoItem | null>(null);
  const t = ThemeManager.getTokens(state.settings.theme);

  const list = state.photos.filter((p) => {
    if (filter === 'fav') return p.favorite;
    if (filter === 'camera') return p.source === 'camera';
    return true;
  });

  return (
    <div data-testid="ios-photos-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar
        title={`Photos (${state.photos.length})`}
        onBack={selected ? () => setSelected(null) : onBack}
        theme={state.settings.theme}
      />

      {selected ? (
        <div className="flex-1 flex flex-col p-3 gap-3">
          <div
            className="flex-1 rounded-2xl relative overflow-hidden shadow-xl flex items-end p-4 text-white"
            style={{ background: selected.gradient, filter: selected.filter }}
          >
            <div className="bg-black/45 backdrop-blur-md rounded-xl p-2.5 w-full">
              <div className="text-xs font-bold">{selected.title}</div>
              <div className="text-[10px] opacity-80">{selected.takenAt} · {selected.caption}</div>
            </div>
          </div>
          <div className="flex items-center justify-around">
            <button
              type="button"
              onClick={() => {
                onToggleFav(selected.id);
                setSelected({ ...selected, favorite: !selected.favorite });
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-500 cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${selected.favorite ? 'fill-rose-500' : ''}`} />
              {selected.favorite ? 'Favorited' : 'Favorite'}
            </button>
            <button
              type="button"
              onClick={() => {
                onDeletePhoto(selected.id);
                setSelected(null);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-red-500 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2.5">
          <div className={`rounded-xl p-1 grid grid-cols-3 gap-1 ${t.subtleSurface}`}>
            {(['all', 'fav', 'camera'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`py-1 rounded-lg text-[10px] font-semibold capitalize cursor-pointer ${
                  filter === f ? 'bg-sky-500 text-white' : ''
                }`}
              >
                {f === 'fav' ? 'Favorites' : f}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {list.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p)}
                className="relative aspect-square rounded-2xl overflow-hidden text-left shadow cursor-pointer"
                style={{ background: p.gradient, filter: p.filter }}
              >
                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/70 to-transparent text-white">
                  <div className="text-[10px] font-semibold truncate">{p.title}</div>
                </div>
                {p.favorite && <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 absolute top-2 right-2" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== CAMERA ==================== */
const CAMERA_FILTERS = [
  { id: 'none', label: 'Vivid', gradient: 'linear-gradient(135deg, #1d4ed8 0%, #9333ea 50%, #ec4899 100%)', css: 'none' },
  { id: 'warm', label: 'Warm', gradient: 'linear-gradient(145deg, #7c2d12 0%, #ea580c 55%, #facc15 100%)', css: 'sepia(0.35) saturate(1.3)' },
  { id: 'mono', label: 'Mono', gradient: 'linear-gradient(145deg, #09090b 0%, #52525b 55%, #e4e4e7 100%)', css: 'grayscale(1) contrast(1.15)' },
  { id: 'cool', label: 'Cool', gradient: 'linear-gradient(145deg, #082f49 0%, #0284c7 55%, #22d3ee 100%)', css: 'hue-rotate(15deg) saturate(1.2)' },
];

export function IOSCameraApp({
  state,
  gameDay,
  minuteOfDay,
  onCapture,
  onOpenPhotos,
  onBack,
}: {
  state: IOSSystemState;
  gameDay: number;
  minuteOfDay: number;
  onCapture: (photo: IOSPhotoItem) => void;
  onOpenPhotos: () => void;
  onBack: () => void;
}) {
  const [filterIdx, setFilterIdx] = useState(0);
  const [flash, setFlash] = useState(false);
  const [shotCount, setShotCount] = useState(0);
  const activeFilter = CAMERA_FILTERS[filterIdx];

  const shoot = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    setShotCount((n) => n + 1);
    onCapture({
      id: `cam_${Date.now()}`,
      title: `Snapshot ${activeFilter.label}`,
      caption: 'Captured with CreatorPhone Camera (simulated).',
      gradient: activeFilter.gradient,
      accent: '#38bdf8',
      filter: activeFilter.css,
      takenAt: `Day ${gameDay} · ${formatTime(minuteOfDay)}`,
      favorite: false,
      source: 'camera',
    });
  };

  return (
    <div data-testid="ios-camera-app" className="flex-1 flex flex-col bg-black text-white relative overflow-hidden">
      <AppBar title="Camera" onBack={onBack} theme="dark" />
      <div className="flex-1 p-3 flex flex-col gap-3">
        <div
          className="flex-1 rounded-3xl relative overflow-hidden border border-white/15 flex items-center justify-center"
          style={{ background: activeFilter.gradient, filter: activeFilter.css }}
        >
          {flash && <div className="absolute inset-0 bg-white z-20" />}
          <div className="w-24 h-24 rounded-2xl border border-amber-300/75" aria-hidden="true" />
          <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-black/45 text-[10px] font-semibold">
            {activeFilter.label} · Simulated Viewfinder
          </div>
          {shotCount > 0 && (
            <div className="absolute bottom-3 px-2.5 py-1 rounded-full bg-black/55 text-[10px] font-mono-num">
              Saved {shotCount} to Photos
            </div>
          )}
        </div>

        <div className="flex justify-center gap-2">
          {CAMERA_FILTERS.map((f, idx) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterIdx(idx)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${
                idx === filterIdx ? 'bg-amber-400 text-black' : 'bg-white/12 text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-around pb-2">
          <button
            type="button"
            onClick={onOpenPhotos}
            className="w-11 h-11 rounded-xl border border-white/30 overflow-hidden cursor-pointer"
            style={{ background: state.photos[0]?.gradient ?? activeFilter.gradient }}
            aria-label="Open Photos library"
          />
          <button
            type="button"
            onClick={shoot}
            data-testid="ios-camera-shutter"
            aria-label="Take photo"
            className="w-16 h-16 rounded-full border-4 border-white p-1 flex items-center justify-center cursor-pointer active:scale-90 transition"
          >
            <span className="w-full h-full rounded-full bg-white flex items-center justify-center text-slate-900">
              <Camera className="w-5 h-5" />
            </span>
          </button>
          <span className="w-11 h-11" />
        </div>
      </div>
    </div>
  );
}

/* ==================== MUSIC ==================== */
export function IOSMusicApp({
  state,
  onSelectTrack,
  onTogglePlay,
  onPrev,
  onNext,
  onBack,
}: {
  state: IOSSystemState;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const t = ThemeManager.getTokens(state.settings.theme);
  const current =
    MUSIC_TRACKS.find((tr) => tr.id === state.audio.playingTrackId) ??
    MUSIC_TRACKS[state.audio.trackIndex] ??
    MUSIC_TRACKS[0];

  return (
    <div data-testid="ios-music-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar title="Music" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-3">
        <div className="rounded-3xl p-4 bg-gradient-to-br from-rose-600 via-pink-600 to-orange-500 text-white shadow-xl flex flex-col items-center text-center gap-2">
          <div className="text-[10px] uppercase tracking-wider opacity-80">
            {state.audio.isPlaying ? 'Now Playing' : 'Paused'}
          </div>
          <div className="text-base font-bold">{current.title}</div>
          <div className="text-xs opacity-85">{current.artist} · {current.mood}</div>
          <div className="flex items-center gap-4 pt-2">
            <button type="button" onClick={onPrev} aria-label="Previous track" className="cursor-pointer hover:scale-110 transition">
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={state.audio.isPlaying ? 'Pause' : 'Play'}
              className="w-12 h-12 rounded-full bg-white text-rose-600 flex items-center justify-center shadow cursor-pointer active:scale-95"
            >
              {state.audio.isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button type="button" onClick={onNext} aria-label="Next track" className="cursor-pointer hover:scale-110 transition">
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
          {MUSIC_TRACKS.map((tr, idx) => {
            const active = state.audio.playingTrackId === tr.id && state.audio.isPlaying;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => onSelectTrack(idx)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-left cursor-pointer hover:opacity-85"
              >
                <div className="min-w-0">
                  <div className={`text-xs font-semibold truncate ${active ? 'text-rose-500' : ''}`}>{tr.title}</div>
                  <div className={`text-[10px] truncate ${t.mutedText}`}>{tr.artist}</div>
                </div>
                <span className="text-[10px] font-mono-num opacity-70">{active ? 'Playing' : tr.duration}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== WEATHER ==================== */
export function IOSWeatherApp({
  save,
  state,
  onBack,
}: {
  save: GameSaveData;
  state: IOSSystemState;
  onBack: () => void;
}) {
  const temp = save.weather === 'rain' ? 18 : save.weather === 'cloudy' ? 21 : save.weather === 'fog' ? 16 : 26;
  const Icon =
    save.weather === 'rain' ? CloudRain : save.weather === 'cloudy' ? Cloud : save.weather === 'fog' ? CloudFog : Sun;

  return (
    <div
      data-testid="ios-weather-app"
      className="flex-1 flex flex-col bg-gradient-to-b from-sky-600 via-blue-700 to-slate-900 text-white"
    >
      <AppBar title="Weather" onBack={onBack} theme="dark" />
      <div className="flex-1 overflow-y-auto os-scroll p-4 flex flex-col items-center gap-4">
        <div className="text-center pt-2">
          <div className="text-xs uppercase tracking-wider opacity-80">Creator District</div>
          <div className="text-6xl font-mono-num font-light mt-1">{temp}°</div>
          <div className="flex items-center justify-center gap-1.5 text-sm capitalize opacity-90">
            <Icon className="w-5 h-5" />
            <span>{save.weather}</span>
          </div>
          <div className="text-[11px] opacity-75 mt-1">
            Day {save.day} · {formatTime(save.minuteOfDay)}
          </div>
        </div>

        <div className="w-full rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-3 space-y-2 text-xs">
          <div className="font-semibold opacity-80">Hourly Forecast</div>
          <div className="grid grid-cols-5 gap-1 text-center font-mono-num text-[11px]">
            {[0, 2, 4, 6, 8].map((h) => (
              <div key={h} className="rounded-xl bg-white/10 py-2">
                <div className="opacity-70">{h === 0 ? 'Now' : `+${h}h`}</div>
                <div className="font-bold mt-1">{temp + (h === 4 ? 2 : h === 8 ? -2 : 0)}°</div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-2xl bg-white/12 p-3">
            <div className="text-[10px] opacity-70">Humidity</div>
            <div className="text-lg font-mono-num font-bold">{save.weather === 'rain' ? '82%' : '48%'}</div>
          </div>
          <div className="rounded-2xl bg-white/12 p-3">
            <div className="text-[10px] opacity-70">Stream Vibe</div>
            <div className="text-sm font-bold mt-1">{save.weather === 'rain' ? 'Cozy Lo-Fi' : 'City Vlog'}</div>
          </div>
        </div>
        <div className="text-[10px] opacity-60">Synced live with game weather ({state.settings.deviceName})</div>
      </div>
    </div>
  );
}

/* ==================== APP STORE ==================== */
export function IOSAppStoreApp({
  state,
  onInstall,
  onOpenPcApp,
  onBack,
}: {
  state: IOSSystemState;
  onInstall: (id: string) => void;
  onOpenPcApp: (app: 'messages' | 'tiktok' | 'snapchat' | 'spotify') => void;
  onBack: () => void;
}) {
  const t = ThemeManager.getTokens(state.settings.theme);

  return (
    <div data-testid="ios-appstore-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar title="App Store" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2.5">
        <div className="rounded-2xl p-3 bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
          <div className="text-[10px] uppercase tracking-wider opacity-80">Featured Library</div>
          <div className="text-sm font-bold mt-0.5">Creator Games & Companion Apps</div>
          <div className="text-[10px] opacity-80 mt-0.5">Synced with your Mahdi Game Store catalog</div>
        </div>

        <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
          {MAHDI_GAMES.map((game) => {
            const installed = state.installedStoreAppIds.includes(game.id);
            return (
              <div key={game.id} className="p-2.5 flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl shrink-0 border border-white/15"
                  style={{ background: game.color }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{game.title}</div>
                  <div className={`text-[10px] truncate ${t.mutedText}`}>
                    {game.category} · ★ {game.rating} · {game.sizeGb}GB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (installed ? onOpenPcApp('spotify') : onInstall(game.id))}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer shrink-0 ${
                    installed ? 'bg-slate-500/20 text-sky-500' : 'bg-sky-500 text-white'
                  }`}
                >
                  {installed ? 'Installed' : 'Get'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== PHONE DIALER ==================== */
export function IOSPhoneApp({
  save,
  state,
  onAddCallLog,
  onBack,
}: {
  save: GameSaveData;
  state: IOSSystemState;
  onAddCallLog: (entry: IOSCallLogItem) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<'keypad' | 'recents' | 'contacts'>('keypad');
  const [digits, setDigits] = useState('');
  const [activeCall, setActiveCall] = useState<{ name: string; number: string; sec: number } | null>(null);
  const t = ThemeManager.getTokens(state.settings.theme);

  useEffect(() => {
    if (!activeCall) return;
    const id = window.setInterval(() => {
      setActiveCall((c) => (c ? { ...c, sec: c.sec + 1 } : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeCall]);

  const startCall = (name: string, number: string) => {
    setActiveCall({ name, number, sec: 0 });
  };

  const endCall = () => {
    if (!activeCall) return;
    onAddCallLog({
      id: `call_${Date.now()}`,
      contactName: activeCall.name,
      number: activeCall.number,
      direction: 'outgoing',
      durationSec: activeCall.sec,
      timestamp: formatTime(save.minuteOfDay),
    });
    setActiveCall(null);
  };

  const fmtDur = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (activeCall) {
    return (
      <div
        data-testid="ios-active-call"
        className="flex-1 flex flex-col items-center justify-between py-12 px-6 bg-gradient-to-b from-slate-900 to-black text-white"
      >
        <div className="text-center">
          <div className="text-xs text-emerald-400 uppercase tracking-wider">Simulated Call</div>
          <div className="text-2xl font-bold mt-2">{activeCall.name}</div>
          <div className="text-xs text-slate-400 font-mono-num mt-1">{activeCall.number}</div>
          <div className="text-lg font-mono-num mt-4">{fmtDur(activeCall.sec)}</div>
        </div>
        <button
          type="button"
          onClick={endCall}
          aria-label="End call"
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-xl cursor-pointer"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    );
  }

  return (
    <div data-testid="ios-phone-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <AppBar title="Phone" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3">
        {tab === 'keypad' && (
          <div className="flex flex-col items-center gap-3 pt-2">
            <div className="h-10 text-2xl font-mono-num font-bold tracking-wider truncate max-w-full">
              {digits || 'Enter Number'}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDigits((d) => (d + k).slice(0, 15))}
                  className={`w-14 h-14 rounded-full text-xl font-mono-num font-semibold cursor-pointer ${t.subtleSurface}`}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 pt-1">
              <span className="w-10" />
              <button
                type="button"
                disabled={!digits}
                aria-label="Call number"
                onClick={() => startCall(digits, digits)}
                className="w-14 h-14 rounded-full bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer shadow-lg"
              >
                <PhoneCall className="w-6 h-6" />
              </button>
              <button
                type="button"
                aria-label="Backspace"
                onClick={() => setDigits((d) => d.slice(0, -1))}
                className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${t.mutedText}`}
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {tab === 'recents' && (
          <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
            {state.callLog.map((c) => (
              <div key={c.id} className="px-3 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className={`font-semibold ${c.direction === 'missed' ? 'text-red-500' : ''}`}>
                    {c.contactName}
                  </div>
                  <div className={`text-[10px] font-mono-num ${t.mutedText}`}>
                    {c.direction} · {fmtDur(c.durationSec)}
                  </div>
                </div>
                <span className={`text-[10px] font-mono-num ${t.mutedText}`}>{c.timestamp}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'contacts' && (
          <div className={`rounded-2xl border divide-y ${t.surface} ${t.hairline}`}>
            {(save.friendsList ?? []).map((fr, idx) => (
              <button
                key={fr.id}
                type="button"
                onClick={() => startCall(fr.name, `+1 555-01${String(10 + idx).padStart(2, '0')}`)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-left text-xs cursor-pointer hover:opacity-85"
              >
                <div>
                  <div className="font-semibold">{fr.name}</div>
                  <div className={`text-[10px] ${t.mutedText}`}>{fr.role}</div>
                </div>
                <PhoneCall className="w-4 h-4 text-emerald-500" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`grid grid-cols-3 border-t py-2 text-[10px] font-semibold ${t.hairline}`}>
        {(['keypad', 'recents', 'contacts'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`capitalize cursor-pointer ${tab === k ? 'text-emerald-500' : t.mutedText}`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
