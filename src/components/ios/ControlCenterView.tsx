import {
  Bluetooth,
  Calculator,
  Camera,
  Disc,
  Flashlight,
  Lock,
  Moon,
  Pause,
  Plane,
  Play,
  Radio,
  Signal,
  SkipForward,
  Sun,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { IOSAppId, IOSControlCenterState, IOSSystemState } from './types';
import { MUSIC_TRACKS } from '../../data/catalog';

interface ControlCenterViewProps {
  state: IOSSystemState;
  onClose: () => void;
  onToggleControl: (key: keyof IOSControlCenterState) => void;
  onSetBrightness: (value: number) => void;
  onSetVolume: (value: number) => void;
  onToggleTheme: () => void;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onOpenApp: (appId: IOSAppId) => void;
}

export function ControlCenterView({
  state,
  onClose,
  onToggleControl,
  onSetBrightness,
  onSetVolume,
  onToggleTheme,
  onToggleMusic,
  onNextTrack,
  onOpenApp,
}: ControlCenterViewProps) {
  const isDark = state.settings.theme === 'dark';
  const isAr = state.settings.language === 'ar';
  const c = state.controls;
  const track =
    MUSIC_TRACKS.find((t) => t.id === state.audio.playingTrackId) ?? MUSIC_TRACKS[state.audio.trackIndex] ?? MUSIC_TRACKS[0];

  const cardClass = isDark
    ? 'bg-[#1c1c26]/82 border border-white/15 text-white'
    : 'bg-white/80 border border-white/70 text-slate-900';

  const inactiveBtn = isDark
    ? 'bg-white/12 text-white hover:bg-white/20'
    : 'bg-slate-900/10 text-slate-800 hover:bg-slate-900/18';

  return (
    <div
      data-testid="ios-control-center"
      className={`absolute inset-0 z-30 flex flex-col p-4 pt-11 gap-3 overflow-y-auto os-scroll backdrop-blur-2xl ${
        isDark ? 'bg-black/68 text-white' : 'bg-slate-100/72 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide opacity-80">
          {isAr ? 'مركز التحكم' : 'Control Center'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Control Center"
          className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${inactiveBtn}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top Row: Connectivity + Music Card */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className={`rounded-2xl p-2.5 grid grid-cols-2 gap-2 ${cardClass}`}>
          <button
            type="button"
            aria-label="Airplane Mode"
            aria-pressed={c.airplaneMode}
            onClick={() => onToggleControl('airplaneMode')}
            className={`aspect-square rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              c.airplaneMode ? 'bg-amber-500 text-white' : inactiveBtn
            }`}
          >
            <Plane className="w-4 h-4" />
            <span className="text-[8px] font-semibold">{isAr ? 'طيران' : 'Plane'}</span>
          </button>
          <button
            type="button"
            aria-label="Cellular"
            aria-pressed={c.cellular}
            onClick={() => onToggleControl('cellular')}
            className={`aspect-square rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              c.cellular ? 'bg-emerald-500 text-white' : inactiveBtn
            }`}
          >
            <Signal className="w-4 h-4" />
            <span className="text-[8px] font-semibold">5G</span>
          </button>
          <button
            type="button"
            aria-label="Wi-Fi"
            aria-pressed={c.wifi}
            onClick={() => onToggleControl('wifi')}
            className={`aspect-square rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              c.wifi ? 'bg-sky-500 text-white' : inactiveBtn
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span className="text-[8px] font-semibold">Wi-Fi</span>
          </button>
          <button
            type="button"
            aria-label="Bluetooth"
            aria-pressed={c.bluetooth}
            onClick={() => onToggleControl('bluetooth')}
            className={`aspect-square rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              c.bluetooth ? 'bg-blue-600 text-white' : inactiveBtn
            }`}
          >
            <Bluetooth className="w-4 h-4" />
            <span className="text-[8px] font-semibold">BT</span>
          </button>
        </div>

        {/* Music Card */}
        <div className={`rounded-2xl p-3 flex flex-col justify-between ${cardClass}`}>
          <button
            type="button"
            onClick={() => onOpenApp('music')}
            className="text-left cursor-pointer"
          >
            <div className="text-[10px] opacity-65 font-medium truncate">
              {state.audio.isPlaying ? (isAr ? 'قيد التشغيل' : 'Now Playing') : isAr ? 'غير مشغّل' : 'Not Playing'}
            </div>
            <div className="text-xs font-bold truncate mt-0.5">{track.title}</div>
            <div className="text-[10px] opacity-70 truncate">{track.artist}</div>
          </button>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={state.audio.isPlaying ? 'Pause music' : 'Play music'}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${inactiveBtn}`}
            >
              {state.audio.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onNextTrack}
              aria-label="Next track"
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${inactiveBtn}`}
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Quick State Toggles */}
      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          aria-label="Orientation Lock"
          aria-pressed={c.orientationLock}
          onClick={() => onToggleControl('orientationLock')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${
            c.orientationLock ? 'bg-rose-500 text-white' : cardClass
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>{isAr ? 'تدوير' : 'Rotate'}</span>
        </button>

        <button
          type="button"
          aria-label="Focus Mode"
          aria-pressed={c.focusMode}
          onClick={() => onToggleControl('focusMode')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${
            c.focusMode ? 'bg-violet-600 text-white' : cardClass
          }`}
        >
          <Moon className="w-4 h-4" />
          <span>{isAr ? 'التركيز' : 'Focus'}</span>
        </button>

        <button
          type="button"
          aria-label="Dark Mode"
          aria-pressed={isDark}
          onClick={onToggleTheme}
          data-testid="ios-cc-theme-toggle"
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${
            isDark ? 'bg-indigo-600 text-white' : 'bg-amber-400 text-slate-900'
          }`}
        >
          <Sun className="w-4 h-4" />
          <span>{isDark ? (isAr ? 'داكن' : 'Dark') : isAr ? 'فاتح' : 'Light'}</span>
        </button>

        <button
          type="button"
          aria-label="Screen Recording"
          aria-pressed={c.screenRecording}
          onClick={() => onToggleControl('screenRecording')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${
            c.screenRecording ? 'bg-red-600 text-white animate-pulse' : cardClass
          }`}
        >
          <Disc className="w-4 h-4" />
          <span>{isAr ? 'تسجيل' : 'Record'}</span>
        </button>
      </div>

      {/* Brightness & Volume Sliders */}
      <div className={`rounded-2xl p-3 space-y-3 ${cardClass}`}>
        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium">
            <span className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              {isAr ? 'السطوع' : 'Brightness'}
            </span>
            <span className="font-mono-num">{c.brightness}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={c.brightness}
            aria-label="Display Brightness"
            onChange={(e) => onSetBrightness(Number(e.target.value))}
            className="w-full accent-sky-500 cursor-pointer"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              {isAr ? 'الصوت' : 'Volume'}
            </span>
            <span className="font-mono-num">{c.volume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={c.volume}
            aria-label="System Volume"
            onChange={(e) => onSetVolume(Number(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Bottom Shortcuts */}
      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          aria-label="Flashlight"
          aria-pressed={c.flashlight}
          onClick={() => onToggleControl('flashlight')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${
            c.flashlight ? 'bg-amber-300 text-slate-950' : cardClass
          }`}
        >
          <Flashlight className="w-4 h-4" />
          <span>{isAr ? 'مصباح' : 'Light'}</span>
        </button>

        <button
          type="button"
          aria-label="Open Calculator"
          onClick={() => onOpenApp('calculator')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${cardClass}`}
        >
          <Calculator className="w-4 h-4" />
          <span>{isAr ? 'حاسبة' : 'Calc'}</span>
        </button>

        <button
          type="button"
          aria-label="Open Camera"
          onClick={() => onOpenApp('camera')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${cardClass}`}
        >
          <Camera className="w-4 h-4" />
          <span>{isAr ? 'كاميرا' : 'Camera'}</span>
        </button>

        <button
          type="button"
          aria-label="Open Weather"
          onClick={() => onOpenApp('weather')}
          className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold cursor-pointer ${cardClass}`}
        >
          <Radio className="w-4 h-4" />
          <span>{isAr ? 'الطقس' : 'Weather'}</span>
        </button>
      </div>

      <p className="text-[10px] text-center opacity-55 mt-auto">
        {isAr
          ? 'محاكاة نظام: الواي فاي والبلوتوث والشبكة والتسجيل داخل اللعبة.'
          : 'Simulated controls: Wi-Fi, Bluetooth, Cellular, Flashlight & Recording.'}
      </p>
    </div>
  );
}
