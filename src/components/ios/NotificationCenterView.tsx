import { useRef, useState } from 'react';
import { BellOff, Trash2, X } from 'lucide-react';
import { IOSAppId, IOSSystemState } from './types';
import { GestureController, NotificationManager } from './managers';
import { IOSAppIcon } from './IOSAppIcon';

interface NotificationCenterViewProps {
  state: IOSSystemState;
  clockText: string;
  dateText: string;
  onClose: () => void;
  onOpenApp: (appId: IOSAppId) => void;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
}

export function NotificationCenterView({
  state,
  clockText,
  dateText,
  onClose,
  onOpenApp,
  onDismiss,
  onClearAll,
}: NotificationCenterViewProps) {
  const isDark = state.settings.theme === 'dark';
  const isAr = state.settings.language === 'ar';
  const groups = NotificationManager.groupByApp(state.notifications);
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const startXRef = useRef<number | null>(null);

  return (
    <div
      data-testid="ios-notification-center"
      className={`absolute inset-0 z-30 flex flex-col p-4 pt-11 gap-3 backdrop-blur-2xl overflow-y-auto os-scroll ${
        isDark ? 'bg-black/74 text-white' : 'bg-slate-100/80 text-slate-900'
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[11px] opacity-70">{dateText}</div>
          <div className="text-3xl font-mono-num font-bold leading-none">{clockText}</div>
        </div>
        <div className="flex items-center gap-1.5">
          {state.notifications.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                isDark ? 'bg-white/15 hover:bg-white/25' : 'bg-slate-900/10 hover:bg-slate-900/20'
              }`}
            >
              <Trash2 className="w-3 h-3" />
              {isAr ? 'مسح الكل' : 'Clear All'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Notification Center"
            className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
              isDark ? 'bg-white/15 hover:bg-white/25' : 'bg-slate-900/10 hover:bg-slate-900/20'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 opacity-65 py-12">
          <BellOff className="w-8 h-8" />
          <div className="text-xs font-semibold">
            {isAr ? 'لا توجد إشعارات جديدة' : 'No Older Notifications'}
          </div>
          <p className="text-[11px] max-w-[200px]">
            {isAr
              ? 'ستظهر إشعارات اللعبة والرسائل والنظام هنا.'
              : 'Messages, game updates, and phone alerts appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <div key={group.appId} className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider opacity-70">
                <IOSAppIcon appId={group.appId} size="xs" />
                <span>{group.appLabel}</span>
                <span className="font-mono-num">({group.items.length})</span>
              </div>
              {group.items.map((n) => {
                const offset = swipingId === n.id ? swipeX : 0;
                return (
                  <div
                    key={n.id}
                    onPointerDown={(e) => {
                      startXRef.current = e.clientX;
                      setSwipingId(n.id);
                      setSwipeX(0);
                    }}
                    onPointerMove={(e) => {
                      if (startXRef.current === null || swipingId !== n.id) return;
                      setSwipeX(e.clientX - startXRef.current);
                    }}
                    onPointerUp={() => {
                      if (swipingId === n.id && GestureController.shouldDismissNotification(swipeX)) {
                        onDismiss(n.id);
                      }
                      startXRef.current = null;
                      setSwipingId(null);
                      setSwipeX(0);
                    }}
                    onPointerCancel={() => {
                      startXRef.current = null;
                      setSwipingId(null);
                      setSwipeX(0);
                    }}
                    style={{
                      transform: `translateX(${offset}px)`,
                      opacity: Math.max(0.3, 1 - Math.abs(offset) / 140),
                      transition: swipingId === n.id ? 'none' : 'transform 200ms ease, opacity 200ms ease',
                    }}
                    className={`rounded-2xl p-3 flex items-start gap-2.5 border shadow-sm select-none ${
                      isDark
                        ? 'bg-[#1c1c26]/90 border-white/12 text-white'
                        : 'bg-white/90 border-slate-900/10 text-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenApp(n.appId)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{n.title}</span>
                        <span className="text-[9px] font-mono-num opacity-60 shrink-0">{n.time}</span>
                      </div>
                      <p className="text-[11px] opacity-80 leading-snug mt-0.5">{n.body}</p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Dismiss ${n.title}`}
                      onClick={() => onDismiss(n.id)}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer shrink-0"
                    >
                      {isAr ? 'إغلاق' : 'Dismiss'}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
