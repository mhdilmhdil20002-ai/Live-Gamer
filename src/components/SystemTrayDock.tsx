import { Tv, Play, Pause, Maximize2, Power, Volume2, Gamepad2 } from 'lucide-react';
import { ApprovedYouTubeVideo, Language } from '../types/game';
import { isRtl, t } from '../data/i18n';

interface SystemTrayMenuProps {
  lang: Language;
  activeVideo: ApprovedYouTubeVideo | null;
  isPlaying: boolean;
  onRestoreGame: () => void;
  onShowYouTubePlayer: () => void;
  onTogglePlayback: () => void;
  onExitCompletely: () => void;
}

export function SystemTrayMenu({
  lang,
  activeVideo,
  isPlaying,
  onRestoreGame,
  onShowYouTubePlayer,
  onTogglePlayback,
  onExitCompletely,
}: SystemTrayMenuProps) {
  const rtl = isRtl(lang);
  const isAr = lang === 'ar';

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      data-testid="system-tray-menu"
      role="menu"
      aria-label="System Tray Menu"
      className="w-72 rounded-2xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-2 flex flex-col gap-1 text-xs text-white"
      style={{ background: 'rgba(10, 12, 18, 0.97)' }}
    >
      <div className="px-2.5 py-2 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-white truncate">LIFE GAMER</div>
            <div className="text-[10px] text-slate-400 truncate">
              {activeVideo
                ? `${isPlaying ? (isAr ? 'يعمل في الخلفية' : 'Audio Playing') : (isAr ? 'متوقف مؤقتاً' : 'Paused')} · ${activeVideo.title}`
                : (isAr ? 'قيد التشغيل في شريط النظام' : 'Running in System Tray')}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        role="menuitem"
        data-testid="tray-menu-restore"
        onClick={onRestoreGame}
        className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2.5 font-semibold text-start cursor-pointer"
      >
        <Maximize2 className="w-4 h-4 text-sky-400 shrink-0" />
        <span>{t(lang, 'trayOpenRestore')}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        data-testid="tray-menu-youtube"
        onClick={onShowYouTubePlayer}
        className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2.5 font-semibold text-start cursor-pointer"
      >
        <Tv className="w-4 h-4 text-red-400 shrink-0" />
        <span>{t(lang, 'trayShowYouTube')}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        data-testid="tray-menu-toggle-playback"
        onClick={onTogglePlayback}
        disabled={!activeVideo}
        className={`w-full px-3 py-2 rounded-xl flex items-center gap-2.5 font-semibold text-start ${
          activeVideo ? 'hover:bg-white/10 cursor-pointer text-white' : 'opacity-45 cursor-not-allowed text-slate-400'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 text-amber-400 shrink-0" />
        ) : (
          <Play className="w-4 h-4 text-emerald-400 shrink-0 fill-current" />
        )}
        <span>
          {activeVideo
            ? (isPlaying ? t(lang, 'trayPausePlayback') : t(lang, 'trayResumePlayback'))
            : (isAr ? 'إيقاف / استئناف التشغيل' : 'Pause / Resume Playback')}
        </span>
      </button>

      <div className="my-0.5 border-t border-white/10" />

      <button
        type="button"
        role="menuitem"
        data-testid="tray-menu-exit"
        onClick={onExitCompletely}
        className="w-full px-3 py-2 rounded-xl hover:bg-rose-600/25 text-rose-300 flex items-center gap-2.5 font-bold text-start cursor-pointer"
      >
        <Power className="w-4 h-4 shrink-0" />
        <span>{t(lang, 'trayExitApp')}</span>
      </button>
    </div>
  );
}

interface SystemTrayDockProps {
  lang: Language;
  trayMinimized: boolean;
  menuOpen: boolean;
  activeVideo: ApprovedYouTubeVideo | null;
  isPlaying: boolean;
  onToggleMenu: () => void;
  onRestoreGame: () => void;
  onShowYouTubePlayer: () => void;
  onTogglePlayback: () => void;
  onExitCompletely: () => void;
}

export function SystemTrayDock({
  lang,
  trayMinimized,
  menuOpen,
  activeVideo,
  isPlaying,
  onToggleMenu,
  onRestoreGame,
  onShowYouTubePlayer,
  onTogglePlayback,
  onExitCompletely,
}: SystemTrayDockProps) {
  const rtl = isRtl(lang);
  const isAr = lang === 'ar';

  if (!trayMinimized) return null;

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      data-testid="system-tray-minimized-screen"
      className="fixed inset-0 z-[70] bg-slate-950/95 flex flex-col p-6 pb-20 pointer-events-auto"
    >
      {/* Top Desktop Simulation Status */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-mono-num uppercase tracking-wider">
          {isAr ? 'بيئة شريط النظام · الصوت مستمر في الخلفية' : 'Desktop System Tray Mode · Background Playback Active'}
        </span>
        <button
          type="button"
          onClick={onRestoreGame}
          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
        >
          {t(lang, 'trayOpenRestore')}
        </button>
      </div>

      {/* Center Minimized Status Card */}
      <div className="max-w-md w-full m-auto glass-panel rounded-2xl p-6 flex flex-col gap-4 text-center shadow-2xl border border-white/15">
        <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center mx-auto">
          <Volume2 className={`w-6 h-6 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-slate-300'}`} />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">{t(lang, 'trayMinimizedBanner')}</h2>
          <p className="text-xs text-slate-300 mt-1">
            {activeVideo
              ? `${isPlaying ? (isAr ? 'جاري تشغيل الصوت في الخلفية:' : 'Background audio playing:') : (isAr ? 'التشغيل متوقف مؤقتاً:' : 'Playback paused:')} ${activeVideo.title}`
              : (isAr ? 'اللعبة مصغّرة في شريط النظام. اضغط على أيقونة شريط النظام في الأسفل للتحكم أو الاستعادة.' : 'Window minimized to tray. Click the LIFE GAMER tray icon in the bottom-right taskbar to manage or restore.')}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={onRestoreGame}
            className="glass-accent py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{t(lang, 'trayOpenRestore')}</span>
          </button>
          <button
            type="button"
            onClick={onShowYouTubePlayer}
            className="glass-btn py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5 text-red-400" />
            <span>{t(lang, 'trayShowYouTube')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Desktop Taskbar + System Tray Icon & Context Popover */}
      <div className="fixed bottom-0 left-0 right-0 h-12 bg-slate-900/95 border-t border-white/15 px-4 flex items-center justify-between text-xs text-slate-200">
        <span className="text-slate-400 font-semibold">
          {isAr ? 'شريط مهام النظام' : 'OS Taskbar · System Tray'}
        </span>

        <div className="relative flex items-center gap-2">
          {menuOpen && (
            <div className="absolute bottom-14 right-0 z-[80]">
              <SystemTrayMenu
                lang={lang}
                activeVideo={activeVideo}
                isPlaying={isPlaying}
                onRestoreGame={onRestoreGame}
                onShowYouTubePlayer={onShowYouTubePlayer}
                onTogglePlayback={onTogglePlayback}
                onExitCompletely={onExitCompletely}
              />
            </div>
          )}

          <button
            type="button"
            data-testid="system-tray-icon"
            onClick={onToggleMenu}
            onDoubleClick={onRestoreGame}
            aria-label="LIFE GAMER System Tray Icon"
            className="px-3 h-9 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/45 text-white font-bold flex items-center gap-2 cursor-pointer"
          >
            <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <Gamepad2 className="w-4 h-4 text-red-400" />
            <span>LIFE GAMER</span>
            {activeVideo && (
              <span className="text-[10px] font-normal text-slate-300 max-w-[140px] truncate hidden sm:inline">
                · {activeVideo.title}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
