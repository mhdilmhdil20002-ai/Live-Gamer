import { useRef } from 'react';
import { Camera, Flashlight, LockOpen, X } from 'lucide-react';
import { IOSAppId, IOSSystemState } from './types';
import { WallpaperManager } from './wallpapers';
import { GestureController } from './managers';
import { IOSAppIcon } from './IOSAppIcon';

interface LockScreenViewProps {
  state: IOSSystemState;
  clockText: string;
  dateText: string;
  onUnlock: () => void;
  onToggleFlashlight: () => void;
  onOpenCamera: () => void;
  onOpenNotificationApp: (appId: IOSAppId) => void;
  onDismissNotification: (id: string) => void;
}

export function LockScreenView({
  state,
  clockText,
  dateText,
  onUnlock,
  onToggleFlashlight,
  onOpenCamera,
  onOpenNotificationApp,
  onDismissNotification,
}: LockScreenViewProps) {
  const dragStartY = useRef<number | null>(null);
  const wpStyle = WallpaperManager.buildStyle(
    state.settings.lockWallpaperId,
    state.settings.wallpaperScale,
    state.settings.wallpaperPosition,
  );
  const wpMeta = WallpaperManager.getById(state.settings.lockWallpaperId);
  const textTone = wpMeta.darkTextPreferred ? 'text-slate-900' : 'text-white';
  const subTone = wpMeta.darkTextPreferred ? 'text-slate-700' : 'text-white/85';
  const isAr = state.settings.language === 'ar';
  const previewItems = state.settings.notificationsEnabled ? state.notifications.slice(0, 3) : [];

  return (
    <div
      data-testid="ios-lock-screen"
      onPointerDown={(e) => {
        dragStartY.current = e.clientY;
      }}
      onPointerUp={(e) => {
        if (dragStartY.current !== null && GestureController.shouldUnlock(e.clientY - dragStartY.current)) {
          onUnlock();
        }
        dragStartY.current = null;
      }}
      className="relative flex-1 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Dynamic Wallpaper Layer */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-300"
        style={wpStyle}
        aria-hidden="true"
      />

      {/* Clock & Date */}
      <div className={`relative z-10 pt-10 px-5 text-center ${textTone}`}>
        <div className={`text-[13px] font-medium tracking-wide ${subTone}`}>{dateText}</div>
        <div
          className={`mt-0.5 text-[60px] leading-none font-mono-num tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.3)] ${
            state.settings.boldText ? 'font-bold' : 'font-semibold'
          }`}
        >
          {clockText}
        </div>
      </div>

      {/* Notification Previews */}
      <div className="relative z-10 px-3.5 my-auto space-y-2 max-h-[260px] overflow-y-auto os-scroll">
        {previewItems.map((n) => (
          <div
            key={n.id}
            className="rounded-2xl bg-black/48 backdrop-blur-md border border-white/15 p-2.5 text-white flex items-start gap-2.5 shadow-lg"
          >
            <button
              type="button"
              onClick={() => onOpenNotificationApp(n.appId)}
              className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
            >
              <IOSAppIcon appId={n.appId} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold truncate">{n.title}</span>
                  <span className="text-[9px] text-white/65 font-mono-num shrink-0">{n.time}</span>
                </div>
                <p className="text-[10px] text-white/80 line-clamp-2 leading-snug mt-0.5">{n.body}</p>
              </div>
            </button>
            <button
              type="button"
              aria-label={`Dismiss notification ${n.title}`}
              onClick={() => onDismissNotification(n.id)}
              className="p-0.5 rounded-full text-white/55 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Bottom Shortcuts & Swipe Up Unlock */}
      <div className="relative z-10 px-6 pb-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleFlashlight}
            aria-label="Toggle flashlight"
            className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
              state.controls.flashlight
                ? 'bg-white text-slate-900 border-white shadow-[0_0_20px_rgba(255,255,255,0.65)]'
                : 'bg-black/45 text-white border-white/20 hover:bg-black/60'
            }`}
          >
            <Flashlight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onUnlock}
            data-testid="ios-unlock-btn"
            className="px-4 py-2 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-black/65 transition-colors cursor-pointer shadow-lg"
          >
            <LockOpen className="w-3.5 h-3.5" />
            <span>{isAr ? 'اسحب أو اضغط للفتح' : 'Swipe or Tap to Unlock'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCamera}
            aria-label="Open Camera"
            className="w-11 h-11 rounded-full bg-black/45 text-white border border-white/20 hover:bg-black/60 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
          >
            <Camera className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
