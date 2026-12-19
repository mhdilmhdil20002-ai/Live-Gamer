import { useRef } from 'react';
import { CloudSun, Save, TrendingUp, X } from 'lucide-react';
import { GameSaveData } from '../../types/game';
import { formatCompact } from '../../game/rules';
import { IOSAppId, IOSFolder, IOSSystemState } from './types';
import {
  AnimationController,
  GestureController,
  IOS_APPS_CATALOG,
  IOS_FOLDERS,
  NotificationManager,
} from './managers';
import { WallpaperManager } from './wallpapers';
import { IOSAppIcon } from './IOSAppIcon';

interface HomeScreenViewProps {
  save: GameSaveData;
  state: IOSSystemState;
  onOpenApp: (appId: IOSAppId) => void;
  onSetPage: (page: number) => void;
  onOpenFolder: (folderId: string | null) => void;
  onToggleJiggle: (enabled: boolean) => void;
  onSaveNow: () => void;
}

export function HomeScreenView({
  save,
  state,
  onOpenApp,
  onSetPage,
  onOpenFolder,
  onToggleJiggle,
  onSaveNow,
}: HomeScreenViewProps) {
  const dragStartX = useRef<number | null>(null);
  const longPressTimer = useRef<number | null>(null);

  const isAr = state.settings.language === 'ar';
  const wpStyle = WallpaperManager.buildStyle(
    state.settings.homeWallpaperId,
    state.settings.wallpaperScale,
    state.settings.wallpaperPosition,
  );
  const wpMeta = WallpaperManager.getById(state.settings.homeWallpaperId);
  const labelColorClass = wpMeta.darkTextPreferred
    ? 'text-slate-900 font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.75)]'
    : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]';

  const page0Apps = IOS_APPS_CATALOG.filter((a) => a.page === 0);
  const page1Apps = IOS_APPS_CATALOG.filter((a) => a.page === 1);
  const dockApps = IOS_APPS_CATALOG.filter((a) => a.page === 'dock');

  const pendingRequests = (save.friendRequests ?? []).filter((r) => r.status === 'pending').length;
  const unreadMessages = save.threads.reduce((acc, th) => acc + th.unread, 0);

  const badgeFor = (appId: IOSAppId): number => {
    const sysUnread = NotificationManager.unreadCountForApp(state.notifications, appId);
    if (appId === 'messages') return Math.max(unreadMessages, sysUnread);
    if (appId === 'friends') return Math.max(pendingRequests, sysUnread);
    return sysUnread;
  };

  const expandedFolder: IOSFolder | undefined = IOS_FOLDERS.find((f) => f.id === state.expandedFolderId);

  const weatherTemp =
    save.weather === 'rain' ? 18 : save.weather === 'cloudy' ? 21 : save.weather === 'fog' ? 16 : 26;

  const startLongPress = () => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
    longPressTimer.current = window.setTimeout(() => {
      onToggleJiggle(true);
    }, 520);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <div
      data-testid="ios-home-screen"
      onPointerDown={(e) => {
        dragStartX.current = e.clientX;
        startLongPress();
      }}
      onPointerMove={() => {
        cancelLongPress();
      }}
      onPointerUp={(e) => {
        cancelLongPress();
        if (dragStartX.current !== null && !expandedFolder) {
          const delta = GestureController.horizontalPageDelta(e.clientX - dragStartX.current);
          if (delta !== 0) onSetPage(state.homePage + delta);
        }
        dragStartX.current = null;
      }}
      onPointerCancel={cancelLongPress}
      className="relative flex-1 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Home Wallpaper */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-300"
        style={wpStyle}
        aria-hidden="true"
      />

      {/* Jiggle Done Pill */}
      {state.jiggleMode && (
        <div className="relative z-20 flex justify-end px-4 pt-9">
          <button
            type="button"
            onClick={() => onToggleJiggle(false)}
            className="px-3 py-1 rounded-full bg-white/85 text-slate-900 text-[11px] font-bold shadow cursor-pointer"
          >
            {isAr ? 'تم' : 'Done'}
          </button>
        </div>
      )}

      {/* Swipeable Pages Viewport */}
      <div className={`relative z-10 flex-1 overflow-hidden ${state.jiggleMode ? 'pt-2' : 'pt-10'}`}>
        <div
          className="flex h-full w-[200%]"
          style={{
            transform: `translateX(-${state.homePage * 50}%)`,
            transition: AnimationController.springTransition(state.settings.reduceMotion, 280),
          }}
        >
          {/* Page 0 */}
          <div className="w-1/2 px-3.5 flex flex-col gap-3.5 overflow-y-auto os-scroll">
            {/* Widgets Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenApp('weather')}
                className="rounded-2xl p-2.5 text-left bg-gradient-to-br from-sky-500/80 to-blue-700/85 backdrop-blur-md border border-white/25 text-white shadow-lg cursor-pointer hover:brightness-110 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold opacity-90">{isAr ? 'الطقس' : 'City Studio'}</span>
                  <CloudSun className="w-4 h-4 text-amber-200" />
                </div>
                <div className="text-2xl font-mono-num font-bold leading-tight mt-1">{weatherTemp}°</div>
                <div className="text-[10px] opacity-80 capitalize">{save.weather} · Day {save.day}</div>
              </button>

              <button
                type="button"
                onClick={onSaveNow}
                className="rounded-2xl p-2.5 text-left bg-[#14141d]/78 backdrop-blur-md border border-white/20 text-white shadow-lg cursor-pointer hover:bg-[#1f1f2b]/85 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-emerald-300">{isAr ? 'القناة' : 'Creator'}</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-base font-mono-num font-bold leading-tight mt-1 truncate">
                  {formatCompact(save.channel.subscribers)}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono-num mt-0.5">
                  <span className="text-emerald-400 font-semibold">${Math.round(save.cash)}</span>
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-white/75">
                    <Save className="w-2.5 h-2.5" />
                    {isAr ? 'حفظ' : 'Save'}
                  </span>
                </div>
              </button>
            </div>

            {/* App Grid Page 0 */}
            <div className="grid grid-cols-4 gap-y-3 gap-x-1.5">
              {page0Apps.map((app) => (
                <IOSAppIcon
                  key={`${app.page}_${app.id}`}
                  appId={app.id}
                  label={isAr ? app.labelAr : app.label}
                  labelColorClass={labelColorClass}
                  badgeCount={badgeFor(app.id)}
                  showLabel
                  jiggle={state.jiggleMode}
                  boldText={state.settings.boldText}
                  onClick={() => onOpenApp(app.id)}
                />
              ))}
            </div>
          </div>

          {/* Page 1: Folders & Extra Apps */}
          <div className="w-1/2 px-3.5 flex flex-col gap-4 overflow-y-auto os-scroll">
            <div className="grid grid-cols-4 gap-y-4 gap-x-2">
              {page1Apps.map((app) => (
                <IOSAppIcon
                  key={`${app.page}_${app.id}`}
                  appId={app.id}
                  label={isAr ? app.labelAr : app.label}
                  labelColorClass={labelColorClass}
                  badgeCount={badgeFor(app.id)}
                  showLabel
                  jiggle={state.jiggleMode}
                  boldText={state.settings.boldText}
                  onClick={() => onOpenApp(app.id)}
                />
              ))}

              {IOS_FOLDERS.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onOpenFolder(folder.id)}
                  aria-label={`Open folder ${folder.name}`}
                  className="flex flex-col items-center gap-1 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-xl"
                >
                  <div
                    className={`w-[52px] h-[52px] rounded-[14px] p-1.5 grid grid-cols-2 gap-1 bg-white/25 backdrop-blur-md border border-white/30 shadow-lg group-hover:scale-105 transition-transform ${
                      state.jiggleMode ? 'animate-[pulse_1.1s_ease-in-out_infinite]' : ''
                    }`}
                  >
                    {folder.appIds.slice(0, 4).map((aid) => (
                      <div key={aid} className="flex items-center justify-center">
                        <IOSAppIcon appId={aid} size="xs" />
                      </div>
                    ))}
                  </div>
                  <span className={`text-[10px] leading-tight truncate max-w-[66px] ${labelColorClass}`}>
                    {isAr ? folder.nameAr : folder.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 p-3 text-white text-xs space-y-2 mt-2">
              <div className="font-semibold text-[11px] text-white/90">
                {isAr ? 'معلومات سريعة' : 'Studio Quick Actions'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onSaveNow}
                  className="py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/35 text-emerald-100 text-[11px] font-semibold cursor-pointer hover:bg-emerald-500/35"
                >
                  {isAr ? 'حفظ اللعبة' : 'Quick Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenApp('appstore')}
                  className="py-2 rounded-xl bg-sky-500/25 border border-sky-400/35 text-sky-100 text-[11px] font-semibold cursor-pointer hover:bg-sky-500/35"
                >
                  {isAr ? 'متجر الألعاب' : 'App Store'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Page Indicator Dots */}
      <div className="relative z-10 flex items-center justify-center py-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/28 backdrop-blur-sm border border-white/10">
          {[0, 1].map((p) => (
            <button
              key={p}
              type="button"
              aria-label={`Home page ${p + 1}`}
              onClick={() => onSetPage(p)}
              className={`rounded-full transition-all cursor-pointer h-1.5 ${
                state.homePage === p ? 'bg-white/95 w-4' : 'bg-white/40 hover:bg-white/65 w-1.5'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Translucent Dock */}
      <div className="relative z-10 px-3 pb-2">
        <div className="rounded-[24px] bg-white/22 backdrop-blur-xl border border-white/28 px-3 py-2.5 flex items-center justify-between shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
          {dockApps.map((app) => (
            <IOSAppIcon
              key={`${app.page}_${app.id}`}
              appId={app.id}
              ariaLabel={isAr ? app.labelAr : app.label}
              badgeCount={badgeFor(app.id)}
              jiggle={state.jiggleMode}
              onClick={() => onOpenApp(app.id)}
            />
          ))}
        </div>
      </div>

      {/* Expanded Folder Overlay */}
      {expandedFolder && (
        <div
          className="absolute inset-0 z-30 bg-black/55 backdrop-blur-xl flex items-center justify-center p-5"
          onClick={() => onOpenFolder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-3xl bg-white/20 border border-white/30 backdrop-blur-2xl p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {isAr ? expandedFolder.nameAr : expandedFolder.name}
              </h3>
              <button
                type="button"
                aria-label="Close folder"
                onClick={() => onOpenFolder(null)}
                className="w-7 h-7 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {expandedFolder.appIds.map((aid) => (
                <IOSAppIcon
                  key={`folder_${aid}`}
                  appId={aid}
                  label={isAr ? IOS_APPS_CATALOG.find((a) => a.id === aid)?.labelAr : IOS_APPS_CATALOG.find((a) => a.id === aid)?.label}
                  showLabel
                  onClick={() => onOpenApp(aid)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
