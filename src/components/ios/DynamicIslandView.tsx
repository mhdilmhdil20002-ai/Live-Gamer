import {
  Bell,
  Flashlight,
  Moon,
  Pause,
  Play,
  SkipForward,
  Zap,
  Disc,
} from 'lucide-react';
import { IOSSystemState } from './types';
import { AnimationController, DynamicIslandController } from './managers';
import { MUSIC_TRACKS } from '../../data/catalog';

interface DynamicIslandViewProps {
  state: IOSSystemState;
  onToggleExpand: () => void;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onStopRecording: () => void;
  onOpenApp: (appId: IOSSystemState['activeApp']) => void;
}

function formatRecTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DynamicIslandView({
  state,
  onToggleExpand,
  onToggleMusic,
  onNextTrack,
  onStopRecording,
  onOpenApp,
}: DynamicIslandViewProps) {
  const activity = DynamicIslandController.getActivityLabel(state);
  const currentTrack =
    MUSIC_TRACKS.find((t) => t.id === state.audio.playingTrackId) ?? MUSIC_TRACKS[state.audio.trackIndex] ?? MUSIC_TRACKS[0];
  const isExpanded = state.island.expanded;
  const isAr = state.settings.language === 'ar';

  const compactWidth =
    activity === 'toast'
      ? 'w-[214px]'
      : activity === 'recording'
        ? 'w-[144px]'
        : activity === 'music'
          ? 'w-[156px]'
          : activity !== 'idle'
            ? 'w-[132px]'
            : 'w-[96px]';

  return (
    <div className="relative z-40 flex justify-center">
      {isExpanded ? (
        <div
          role="region"
          aria-label="Dynamic Island expanded"
          data-testid="ios-dynamic-island-expanded"
          style={{ transition: AnimationController.springTransition(state.settings.reduceMotion, 260) }}
          className="w-[292px] rounded-[26px] bg-black text-white px-4 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.65)] border border-white/15"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {activity === 'recording'
                ? isAr
                  ? 'تسجيل الشاشة'
                  : 'Screen Recording'
                : activity === 'music'
                  ? isAr
                    ? 'قيد التشغيل الآن'
                    : 'Now Playing'
                  : activity === 'toast'
                    ? state.island.activeToast?.subtitle
                    : activity === 'charging'
                      ? isAr
                        ? 'جاري الشحن'
                        : 'Charging'
                      : activity === 'flashlight'
                        ? isAr
                          ? 'المصباح يعمل'
                          : 'Flashlight On'
                        : activity === 'focus'
                          ? isAr
                            ? 'عدم الإزعاج'
                            : 'Focus Mode'
                          : state.settings.deviceName}
            </span>
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label="Collapse Dynamic Island"
              className="text-[10px] text-slate-300 hover:text-white px-2 py-0.5 rounded-full bg-white/10 cursor-pointer"
            >
              {isAr ? 'إغلاق' : 'Done'}
            </button>
          </div>

          {activity === 'recording' ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                <span className="font-mono-num text-sm font-bold text-red-400">
                  {formatRecTime(state.controls.recordingSeconds)}
                </span>
              </div>
              <button
                type="button"
                onClick={onStopRecording}
                className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer hover:bg-red-500"
              >
                {isAr ? 'إيقاف' : 'Stop'}
              </button>
            </div>
          ) : activity === 'music' ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenApp('music')}
                className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 flex items-center justify-center shrink-0">
                  <Disc className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '4s' }} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{currentTrack.title}</div>
                  <div className="text-[10px] text-slate-400 truncate">{currentTrack.artist}</div>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleMusic}
                  aria-label={state.audio.isPlaying ? 'Pause music' : 'Play music'}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  {state.audio.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={onNextTrack}
                  aria-label="Next track"
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : activity === 'toast' && state.island.activeToast ? (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-sky-500/25 flex items-center justify-center text-sky-300 shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{state.island.activeToast.title}</div>
                <div className="text-[10px] text-slate-400 truncate">{state.island.activeToast.subtitle}</div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {state.settings.charging && <Zap className="w-4 h-4 text-emerald-400" />}
                {state.controls.flashlight && <Flashlight className="w-4 h-4 text-amber-300" />}
                {state.controls.focusMode && <Moon className="w-4 h-4 text-violet-400" />}
                <span className="font-mono-num text-slate-200">{state.settings.batteryLevel}%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenApp('music')}
                  className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-[10px] cursor-pointer"
                >
                  {isAr ? 'الموسيقى' : 'Music'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenApp('settings')}
                  className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-[10px] cursor-pointer"
                >
                  {isAr ? 'الإعدادات' : 'Settings'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label="Dynamic Island"
          data-testid="ios-dynamic-island"
          style={{ transition: AnimationController.springTransition(state.settings.reduceMotion, 240) }}
          className={`${compactWidth} h-[26px] rounded-full bg-black text-white px-2.5 flex items-center justify-between gap-2 shadow-[0_3px_12px_rgba(0,0,0,0.45)] cursor-pointer hover:scale-[1.03] border border-white/10`}
        >
          {activity === 'toast' && state.island.activeToast ? (
            <>
              <Bell className="w-3 h-3 text-sky-300 shrink-0" />
              <span className="text-[10px] font-semibold truncate">{state.island.activeToast.title}</span>
            </>
          ) : activity === 'recording' ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
              <span className="text-[10px] font-mono-num font-bold text-red-400">
                {formatRecTime(state.controls.recordingSeconds)}
              </span>
            </>
          ) : activity === 'music' ? (
            <>
              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-500 to-orange-400 shrink-0" />
              <span className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                <span className="w-[2px] h-2 bg-rose-400 rounded-full animate-pulse" />
                <span className="w-[2px] h-3 bg-orange-300 rounded-full animate-pulse" style={{ animationDelay: '120ms' }} />
                <span className="w-[2px] h-1.5 bg-rose-300 rounded-full animate-pulse" style={{ animationDelay: '220ms' }} />
              </span>
            </>
          ) : activity === 'charging' ? (
            <>
              <Zap className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="text-[10px] font-mono-num font-semibold text-emerald-300">{state.settings.batteryLevel}%</span>
            </>
          ) : activity === 'flashlight' ? (
            <>
              <Flashlight className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="text-[10px] text-amber-200 font-medium">{isAr ? 'مصباح' : 'Beam'}</span>
            </>
          ) : activity === 'focus' ? (
            <>
              <Moon className="w-3 h-3 text-violet-300 shrink-0" />
              <span className="text-[10px] text-violet-200 font-medium">{isAr ? 'تركيز' : 'Focus'}</span>
            </>
          ) : (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-[#131722] ring-1 ring-white/10" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#101828] ring-1 ring-sky-400/20" />
            </>
          )}
        </button>
      )}
    </div>
  );
}
