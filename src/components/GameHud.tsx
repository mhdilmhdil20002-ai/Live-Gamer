import { useRef } from 'react';
import {
  Smartphone,
  Pause,
  Volume2,
  VolumeX,
  Save,
  Monitor,
  Building2,
  BedDouble,
  Utensils,
  Droplets,
  Waves,
  LogOut,
  Play,
  CloudRain,
  Sun,
  Cloud,
  Package,
  X,
  CloudFog,
  UserCog,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  RotateCw,
  ArrowUp,
  Camera,
  Check,
  Send,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  RefreshCw,
  Tv,
  ShoppingCart,
  Armchair,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../data/catalog';
import {
  ApprovedYouTubeVideo,
  FoodKind,
  GameSaveData,
  InteractableHint,
  PendingDelivery,
  RandomEvent,
  TransformAxisMode,
} from '../types/game';
import type { FurnitureModeStatus } from '../game/world';
import { formatCompact, formatTime } from '../game/rules';
import { isRtl, t } from '../data/i18n';
import { ProductVisual } from './os/apps/ProductVisual';

interface GameHudProps {
  save: GameSaveData;
  hint: InteractableHint | null;
  nearbyActions?: InteractableHint[];
  furnitureStatus?: FurnitureModeStatus | null;
  paused: boolean;
  seatedAtPc: boolean;
  sleepFade: number;
  toast: string | null;
  activeEvent: RandomEvent | null;
  unreadMessages: number;
  foodMenuOpen: boolean;
  unboxingDelivery: PendingDelivery | null;
  immersiveFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onCloseWindow?: () => void;
  backgroundYtVideo?: ApprovedYouTubeVideo | null;
  backgroundYtPlaying?: boolean;
  onOpenTrayMenu?: () => void;
  onInteract: (action: InteractableHint['action']) => void;
  onJump?: () => void;
  onToggleFurnitureMode?: () => void;
  onSetTransformMode?: (mode: TransformAxisMode) => void;
  onUndoFurniture?: () => void;
  onRedoFurniture?: () => void;
  onSaveFurniture?: () => void;
  onRestoreSelectedFurniture?: () => void;
  onRestoreAllFurniture?: () => void;
  onZoomFurniture?: (delta: number) => void;
  onRotateCarried?: (deg: number) => void;
  onPlaceCarried?: (throwSpeed?: number) => void;
  onCancelCarried?: () => void;
  onToggleCamera?: () => void;
  onTogglePhone: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onSaveNow: () => void;
  onEditCharacter?: () => void;
  onQuitToMenu: () => void;
  onResolveEvent: (accept: boolean) => void;
  onSelectFood: (food: FoodKind) => void;
  onCloseFoodMenu: () => void;
  onCollectDelivery: (delivery: PendingDelivery) => void;
  onCloseUnboxing: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLook: (dx: number, dy: number) => void;
}

export function GameHud({
  save,
  hint,
  nearbyActions = [],
  furnitureStatus = null,
  paused,
  seatedAtPc,
  sleepFade,
  toast,
  activeEvent,
  unreadMessages,
  foodMenuOpen,
  unboxingDelivery,
  immersiveFullscreen = false,
  onToggleFullscreen,
  onCloseWindow,
  backgroundYtVideo = null,
  backgroundYtPlaying = false,
  onOpenTrayMenu,
  onInteract,
  onJump,
  onToggleFurnitureMode,
  onSetTransformMode,
  onUndoFurniture,
  onRedoFurniture,
  onSaveFurniture,
  onRestoreSelectedFurniture,
  onRestoreAllFurniture,
  onZoomFurniture,
  onRotateCarried,
  onPlaceCarried,
  onCancelCarried,
  onToggleCamera,
  onTogglePhone,
  onToggleMute,
  onTogglePause,
  onSaveNow,
  onEditCharacter,
  onQuitToMenu,
  onResolveEvent,
  onSelectFood,
  onCloseFoodMenu,
  onCollectDelivery,
  onCloseUnboxing,
  onTouchMove,
  onTouchLook,
}: GameHudProps) {
  const lang = save.settings.language;
  const isAr = lang === 'ar';
  const rtl = isRtl(lang);
  const lookRef = useRef<{ x: number; y: number } | null>(null);
  const joyRef = useRef<{ x: number; y: number } | null>(null);

  const WeatherIcon = save.weather === 'rain' ? CloudRain : save.weather === 'fog' ? CloudFog : save.weather === 'cloudy' ? Cloud : Sun;
  const unboxItem = unboxingDelivery ? CATALOG_ITEMS.find((i) => i.id === unboxingDelivery.itemId) : null;
  const arrivedCount = (save.pendingDeliveries ?? []).filter((d) => d.status === 'arrived').length;

  const sevenNeeds: { key: string; label: string; value: number; color: string }[] = [
    { key: 'health', label: t(lang, 'health'), value: save.needs.health, color: '#f43f5e' },
    { key: 'hunger', label: t(lang, 'hunger'), value: save.needs.hunger, color: '#f59e0b' },
    { key: 'thirst', label: t(lang, 'thirst'), value: save.needs.thirst, color: '#38bdf8' },
    { key: 'hygiene', label: t(lang, 'hygiene'), value: save.needs.hygiene, color: '#06b6d4' },
    { key: 'energy', label: t(lang, 'energy'), value: save.needs.energy, color: '#10b981' },
    { key: 'sleep', label: t(lang, 'sleep'), value: save.needs.sleep, color: '#818cf8' },
    { key: 'mood', label: t(lang, 'mood'), value: save.needs.mood ?? 85, color: '#e879f9' },
  ];

  const contextActions = nearbyActions.length > 0 ? nearbyActions : hint ? [hint] : [];

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* First-person eye-lid sleep fade */}
      {sleepFade > 0.01 && (
        <div
          className="fixed inset-0 z-50 bg-black pointer-events-none transition-opacity duration-300 flex items-center justify-center"
          style={{ opacity: sleepFade }}
        >
          <span className="font-display text-xl text-slate-200">{t(lang, 'autoSaveSleep')}</span>
        </div>
      )}

      {immersiveFullscreen ? (
        <>
          {/* Fullscreen HUD: Clean 7-need survival indicators + Exit Fullscreen toggle (zero blur over WebGL) */}
          <div
            data-testid="fullscreen-needs-hud"
            className="fixed top-3 right-3 z-50 flex flex-col items-end gap-1.5 pointer-events-none"
          >
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div className="glass-panel px-2.5 py-1.5 rounded-xl text-[11px] font-mono-num flex items-center gap-2">
                <span className="text-emerald-400 font-bold">${Math.round(save.cash)}</span>
                <span className="text-slate-500">·</span>
                <span>{formatTime(save.minuteOfDay)}</span>
              </div>
              {onToggleFullscreen && (
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  aria-label={isAr ? 'خروج من ملء الشاشة' : 'Exit Fullscreen'}
                  data-testid="exit-immersive-btn"
                  className="glass-btn px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" style={{ color: 'var(--lg-highlight)' }} />
                  <span>{isAr ? 'خروج' : 'Exit Fullscreen'}</span>
                </button>
              )}
              {onCloseWindow && (
                <button
                  type="button"
                  data-testid="app-close-button"
                  aria-label={t(lang, 'closeWindow')}
                  onClick={onCloseWindow}
                  className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer hover:bg-rose-600/80"
                >
                  <X className="w-3.5 h-3.5 text-rose-200" />
                </button>
              )}
            </div>
            <div className="glass-panel rounded-xl px-3 py-2 grid grid-cols-2 gap-x-3 gap-y-1.5 w-[216px]">
              {sevenNeeds.map((n, idx) => (
                <div key={n.key} className={idx === sevenNeeds.length - 1 ? 'col-span-2' : ''}>
                  <MiniNeed label={n.label} value={n.value} color={n.color} />
                </div>
              ))}
            </div>
          </div>

          {contextActions.length > 0 && (
            <div className="fixed left-1/2 top-[65%] -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
              {contextActions.slice(0, 3).map((act, idx) => (
                <button
                  key={`${act.id}_${act.action}`}
                  type="button"
                  onClick={() => onInteract(act.action)}
                  className="glass-btn px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <span className="glass-accent px-1.5 py-0.5 rounded font-mono-num">
                    {idx === 0 ? 'E' : idx + 1}
                  </span>
                  <span>{isAr ? act.labelAr : act.label}</span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : !seatedAtPc && (
        <>
          {/* Top-left Economy + Top-right Utility Buttons & All 7 Survival HUD Bars */}
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
            <div className="glass-panel rounded-xl px-3 py-2 flex items-center gap-3 text-xs pointer-events-auto">
              <div>
                <div className="text-[9px] text-slate-400 uppercase">{t(lang, 'cash')}</div>
                <div className="font-mono-num text-sm font-bold text-emerald-400">${Math.round(save.cash)}</div>
              </div>
              <div className="h-5 w-px bg-white/10" />
              <div>
                <div className="text-[9px] text-slate-400 uppercase">{t(lang, 'subs')}</div>
                <div className="font-mono-num text-sm font-bold text-white">{formatCompact(save.channel.subscribers)}</div>
              </div>
              <div className="hidden sm:block h-5 w-px bg-white/10" />
              <div className="hidden sm:flex items-center gap-1.5 text-slate-200 font-mono-num text-[11px]">
                <WeatherIcon className="w-3.5 h-3.5" style={{ color: 'var(--lg-highlight)' }} />
                <span>{t(lang, 'day')} {save.day}</span>
                <span className="text-slate-500">·</span>
                <span>{formatTime(save.minuteOfDay)}</span>
                <span className="text-slate-500">·</span>
                <span>{t(lang, save.zone === 'city' ? 'city' : 'apartment')}</span>
              </div>
            </div>

            {/* Right column: Utility icons + 7 Survival Status Bars */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {arrivedCount > 0 && save.zone === 'apartment' && (
                  <button
                    type="button"
                    onClick={() => onInteract('delivery')}
                    className="px-2.5 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer shadow-lg"
                  >
                    <Package className="w-3.5 h-3.5" /> {arrivedCount}
                  </button>
                )}
                <button type="button" aria-label={t(lang, 'phone')} onClick={onTogglePhone} className="glass-btn relative w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
                  <Smartphone className="w-4 h-4" />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-[9px] font-bold flex items-center justify-center text-white">
                      {unreadMessages}
                    </span>
                  )}
                </button>
                <button type="button" aria-label={t(lang, 'save')} onClick={onSaveNow} className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
                  <Save className="w-4 h-4" />
                </button>
                <button type="button" aria-label={save.settings.muted ? 'Unmute' : 'Mute'} onClick={onToggleMute} className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
                  {save.settings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                {backgroundYtVideo && onOpenTrayMenu && (
                  <button
                    type="button"
                    data-testid="hud-tray-btn"
                    aria-label="System Tray YouTube Control"
                    onClick={onOpenTrayMenu}
                    className="glass-btn relative px-2.5 h-9 rounded-xl flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold"
                    title={backgroundYtVideo.title}
                  >
                    <span className={`w-2 h-2 rounded-full ${backgroundYtPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                    <Tv className="w-3.5 h-3.5 text-red-400" />
                  </button>
                )}
                {onToggleFullscreen && (
                  <button type="button" aria-label={isAr ? 'ملء الشاشة' : 'Fullscreen'} data-testid="enter-immersive-btn" onClick={onToggleFullscreen} className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
                    <Maximize2 className="w-4 h-4" style={{ color: 'var(--lg-highlight)' }} />
                  </button>
                )}
                <button type="button" aria-label={t(lang, 'paused')} onClick={onTogglePause} className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
                  <Pause className="w-4 h-4" />
                </button>
                {onCloseWindow && (
                  <button
                    type="button"
                    data-testid="app-close-button"
                    aria-label={t(lang, 'closeWindow')}
                    onClick={onCloseWindow}
                    className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer hover:bg-rose-600/80"
                    title={t(lang, 'closeWindow')}
                  >
                    <X className="w-4 h-4 text-rose-200" />
                  </button>
                )}
              </div>

              {/* 7-Need Upper-Right Survival HUD (Health, Hunger, Thirst, Hygiene, Energy, Sleep, Happiness) */}
              <div
                data-testid="needs-hud"
                className="glass-panel rounded-xl px-3 py-2 grid grid-cols-2 gap-x-3 gap-y-1.5 w-[216px] pointer-events-none"
              >
                {sevenNeeds.map((n, idx) => (
                  <div key={n.key} className={idx === sevenNeeds.length - 1 ? 'col-span-2' : ''}>
                    <MiniNeed label={n.label} value={n.value} color={n.color} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Advanced 3D Furniture Mode & Carrying HUD Bar */}
          {furnitureStatus?.active && (
            <div
              data-testid="furniture-mode-hud"
              className="glass-panel fixed top-16 left-1/2 -translate-x-1/2 z-30 rounded-2xl px-3.5 py-2.5 flex flex-col gap-2 text-xs pointer-events-auto max-w-[95vw]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--lg-highlight)' }}>
                  <Move className="w-4 h-4" />
                  <span>{t(lang, 'furnitureMode')}</span>
                  {furnitureStatus.selectedIds.length > 0 && !furnitureStatus.carryingId && (
                    <span className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[11px] font-semibold">
                      {furnitureStatus.selectedIds.length > 1
                        ? (isAr ? `محدد (${furnitureStatus.selectedIds.length})` : `${furnitureStatus.selectedIds.length} Selected`)
                        : (isAr ? furnitureStatus.selectedLabelAr : furnitureStatus.selectedLabel)}
                    </span>
                  )}
                </div>
                {furnitureStatus.selectedTransform && !furnitureStatus.carryingId && (
                  <span className="text-[10px] font-mono-num text-slate-300">
                    X:{furnitureStatus.selectedTransform.x.toFixed(2)} Y:{furnitureStatus.selectedTransform.y.toFixed(2)} Z:{furnitureStatus.selectedTransform.z.toFixed(2)} · S:{furnitureStatus.selectedTransform.scaleX.toFixed(2)}×
                  </span>
                )}
                {onToggleFurnitureMode && (
                  <button
                    type="button"
                    onClick={onToggleFurnitureMode}
                    className="glass-btn px-2 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" /> {isAr ? 'خروج (R)' : 'Exit (R)'}
                  </button>
                )}
              </div>

              {furnitureStatus.carryingId ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-white/10 font-semibold">
                    {isAr ? furnitureStatus.carryingNameAr : furnitureStatus.carryingName} · {furnitureStatus.carryingMassKg.toFixed(1)} kg
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold ${
                      furnitureStatus.placementValid
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                    }`}
                  >
                    {furnitureStatus.placementValid
                      ? (isAr ? 'موضع صالح' : 'Valid Spot')
                      : (isAr ? 'مساحة محجوبة' : 'Blocked')}
                  </span>
                  {onRotateCarried && (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => onRotateCarried(-15)} className="glass-btn px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer" title="Rotate Left">
                        <RotateCcw className="w-3.5 h-3.5" /> -15°
                      </button>
                      <button type="button" onClick={() => onRotateCarried(15)} className="glass-btn px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer" title="Rotate Right">
                        <RotateCw className="w-3.5 h-3.5" /> +15°
                      </button>
                    </div>
                  )}
                  {onPlaceCarried && (
                    <>
                      <button type="button" onClick={() => onPlaceCarried(0)} className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer">
                        <Check className="w-3.5 h-3.5" /> {isAr ? 'وضع' : 'Place'}
                      </button>
                      <button type="button" onClick={() => onPlaceCarried(3.8)} className="px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 font-semibold flex items-center gap-1 cursor-pointer">
                        <Send className="w-3.5 h-3.5" /> {isAr ? 'رمي' : 'Toss'}
                      </button>
                    </>
                  )}
                  {onCancelCarried && (
                    <button type="button" onClick={onCancelCarried} className="px-2 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 font-semibold cursor-pointer">
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {onSetTransformMode && (
                      <div className="flex items-center gap-1 border-r border-white/15 pr-1.5">
                        {([
                          ['translate', Move, isAr ? 'تحريك' : 'Move', '1'],
                          ['rotate', RotateCw, isAr ? 'تدوير' : 'Rotate', '2'],
                          ['scale', Maximize, isAr ? 'حجم' : 'Scale', '3'],
                        ] as const).map(([mode, Icon, lbl, keyHint]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`furniture-mode-${mode}`}
                            onClick={() => onSetTransformMode(mode)}
                            className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                              furnitureStatus.transformMode === mode ? 'glass-accent' : 'glass-btn'
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{lbl}</span>
                            <span className="text-[9px] opacity-70 font-mono-num">({keyHint})</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {onZoomFurniture && (
                      <div className="flex items-center gap-1 border-r border-white/15 pr-1.5">
                        <button type="button" aria-label="Zoom In" onClick={() => onZoomFurniture(-0.8)} className="glass-btn p-1.5 rounded-lg cursor-pointer" title={isAr ? 'تكبير' : 'Zoom In'}>
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" aria-label="Zoom Out" onClick={() => onZoomFurniture(0.8)} className="glass-btn p-1.5 rounded-lg cursor-pointer" title={isAr ? 'تصغير' : 'Zoom Out'}>
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {onUndoFurniture && onRedoFurniture && (
                      <div className="flex items-center gap-1 border-r border-white/15 pr-1.5">
                        <button
                          type="button"
                          disabled={!furnitureStatus.canUndo}
                          onClick={onUndoFurniture}
                          className={`glass-btn px-2 py-1 rounded-lg flex items-center gap-1 ${furnitureStatus.canUndo ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}
                          title="Ctrl+Z"
                        >
                          <Undo2 className="w-3.5 h-3.5" /> {isAr ? 'تراجع' : 'Undo'}
                        </button>
                        <button
                          type="button"
                          disabled={!furnitureStatus.canRedo}
                          onClick={onRedoFurniture}
                          className={`glass-btn px-2 py-1 rounded-lg flex items-center gap-1 ${furnitureStatus.canRedo ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}
                          title="Ctrl+Y"
                        >
                          <Redo2 className="w-3.5 h-3.5" /> {isAr ? 'إعادة' : 'Redo'}
                        </button>
                      </div>
                    )}

                    {onRestoreSelectedFurniture && (
                      <button
                        type="button"
                        disabled={furnitureStatus.selectedIds.length === 0}
                        onClick={onRestoreSelectedFurniture}
                        className={`glass-btn px-2 py-1 rounded-lg flex items-center gap-1 ${furnitureStatus.selectedIds.length > 0 ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}
                      >
                        <RotateCcw className="w-3 h-3" /> {isAr ? 'استرجاع المحدد' : 'Restore Item'}
                      </button>
                    )}

                    {onRestoreAllFurniture && (
                      <button type="button" onClick={onRestoreAllFurniture} className="glass-btn px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3 h-3" /> {isAr ? 'استعادة الكل' : 'Restore All'}
                      </button>
                    )}

                    {onSaveFurniture && (
                      <button type="button" onClick={onSaveFurniture} className="glass-accent px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer">
                        <Save className="w-3 h-3" /> {isAr ? 'حفظ التصميم' : 'Save Layout'}
                      </button>
                    )}
                  </div>
                  <div className="text-[10.5px] text-slate-300 text-center">
                    {t(lang, 'furnitureActiveHint')}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Center reticle */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div className={`w-2 h-2 rounded-full border border-white/80 ${contextActions.length > 0 ? 'scale-150 bg-white/80' : 'bg-white/40'}`} />
          </div>

          {/* Multi-option Contextual Interaction Prompt */}
          {contextActions.length > 0 && (
            <div className="fixed left-1/2 top-[63%] -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
              {contextActions.slice(0, 3).map((act, idx) => (
                <button
                  key={`${act.id}_${act.action}`}
                  type="button"
                  onClick={() => onInteract(act.action)}
                  className="glass-btn px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <span className="glass-accent px-1.5 py-0.5 rounded font-mono-num">
                    {idx === 0 ? 'E' : idx + 1}
                  </span>
                  <span>{isAr ? act.labelAr : act.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Bottom quick room/city action & movement shortcuts */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(97vw,920px)] flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto">
            {save.zone === 'apartment' ? (
              <>
                <QuickBtn icon={Monitor} label={isAr ? 'الحاسوب' : 'PC Desk'} onClick={() => onInteract('pc')} />
                <QuickBtn icon={BedDouble} label={isAr ? 'نوم' : 'Sleep'} onClick={() => onInteract('bed')} />
                <QuickBtn icon={Utensils} label={isAr ? 'الثلاجة' : 'Fridge'} onClick={() => onInteract('fridge')} />
                <QuickBtn icon={Droplets} label={isAr ? 'ماء' : 'Drink'} onClick={() => onInteract('water')} />
                <QuickBtn icon={Waves} label={isAr ? 'استحمام' : 'Shower'} onClick={() => onInteract('shower')} />
                {onToggleFurnitureMode && (
                  <QuickBtn
                    icon={Move}
                    label={`${t(lang, 'furnitureMode')} (R)`}
                    active={Boolean(furnitureStatus?.active)}
                    onClick={onToggleFurnitureMode}
                  />
                )}
                {arrivedCount > 0 && (
                  <QuickBtn icon={Package} label={isAr ? 'افتح الطرد' : 'Open Box'} onClick={() => onInteract('delivery')} />
                )}
                <QuickBtn icon={Building2} label={isAr ? 'المدينة' : 'Go to City'} onClick={() => onInteract('door_city')} />
              </>
            ) : (
              <>
                <QuickBtn icon={Building2} label={isAr ? 'العودة للشقة' : 'Apartment'} onClick={() => onInteract('door_home')} />
                <QuickBtn icon={ShoppingCart} label={isAr ? 'سوبرماركت' : 'Supermarket'} onClick={() => onInteract('supermarket')} />
                <QuickBtn icon={Armchair} label={isAr ? 'متجر الأثاث' : 'Furniture'} onClick={() => onInteract('furniture_store')} />
                <QuickBtn icon={Monitor} label={isAr ? 'متجر الإلكترونيات' : 'Electronics Store'} onClick={() => onInteract('store')} />
                <QuickBtn icon={Utensils} label={isAr ? 'المطعم -$25' : 'Restaurant -$25'} onClick={() => onInteract('restaurant')} />
                <QuickBtn icon={Waves} label={isAr ? 'المسبح' : 'Swim Pool'} onClick={() => onInteract('enter_pool')} />
              </>
            )}
            {onJump && <QuickBtn icon={ArrowUp} label={`${t(lang, 'jump')} (Space)`} onClick={onJump} />}
            {onToggleCamera && <QuickBtn icon={Camera} label={(save.cameraMode ?? 'fpp').toUpperCase()} onClick={onToggleCamera} />}
          </div>

          {/* Mobile / Android Touch Joystick & Look Area */}
          <div
            className="md:hidden fixed bottom-24 left-4 w-24 h-24 rounded-full bg-slate-950/55 border border-white/25 pointer-events-auto touch-none flex items-center justify-center"
            onPointerDown={(e) => { joyRef.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (!joyRef.current) return;
              const dx = Math.max(-1, Math.min(1, (e.clientX - joyRef.current.x) / 36));
              const dy = Math.max(-1, Math.min(1, (e.clientY - joyRef.current.y) / 36));
              onTouchMove(dx, dy);
            }}
            onPointerUp={() => { joyRef.current = null; onTouchMove(0, 0); }}
            onPointerCancel={() => { joyRef.current = null; onTouchMove(0, 0); }}
          >
            <div className="w-9 h-9 rounded-full bg-white/35" />
          </div>
          <div
            className="md:hidden fixed bottom-24 right-4 w-24 h-24 rounded-2xl bg-slate-950/45 border border-white/20 pointer-events-auto touch-none flex items-center justify-center text-[10px] font-medium text-slate-200"
            onPointerDown={(e) => { lookRef.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (!lookRef.current) return;
              const dx = e.clientX - lookRef.current.x;
              const dy = e.clientY - lookRef.current.y;
              lookRef.current = { x: e.clientX, y: e.clientY };
              onTouchLook(dx, dy);
            }}
            onPointerUp={() => { lookRef.current = null; }}
          >
            {isAr ? 'اسحب للنظر' : 'Swipe Look'}
          </div>
        </>
      )}

      {/* Fridge Food & Drink Picker Modal */}
      {foodMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/55 flex items-center justify-center p-4 pointer-events-auto">
          <div className="glass-panel rounded-2xl p-4 max-w-sm w-full flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">{isAr ? 'اختر الطعام أو الشراب' : 'Choose Food & Drink'}</span>
              <button type="button" onClick={onCloseFoodMenu} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([
                ['snack', isAr ? 'وجبة خفيفة' : 'Quick Snack', isAr ? '+22 جوع · +8 سعادة' : '+22 Hunger · +8 Happiness'],
                ['meal', isAr ? 'وجبة ساخنة' : 'Hot Meal', isAr ? '+48 جوع · +14 طاقة' : '+48 Hunger · +14 Energy'],
                ['salad', isAr ? 'سلطة صحية' : 'Fresh Salad', isAr ? '+34 جوع · +12 صحة' : '+34 Hunger · +12 Health'],
                ['water', isAr ? 'ماء بارد' : 'Cold Water', isAr ? '+52 عطش · +4 صحة' : '+52 Thirst · +4 Health'],
                ['coffee', isAr ? 'قهوة' : 'Coffee', isAr ? '+28 طاقة · +10 سعادة' : '+28 Energy · +10 Happiness'],
                ['energy_drink', isAr ? 'مشروب طاقة' : 'Energy Drink', isAr ? '+38 طاقة · +14 سعادة' : '+38 Energy · +14 Happiness'],
              ] as [FoodKind, string, string][]).map(([id, label, desc]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectFood(id)}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-sky-500/25 border border-white/15 text-left cursor-pointer"
                >
                  <div className="font-bold text-white">{label}</div>
                  <div className="text-[10px] text-emerald-300 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3D Amazon Delivery Box Unboxing Modal */}
      {unboxingDelivery && unboxItem && (
        <div className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4 pointer-events-auto">
          <div className="glass-panel rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3 text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {isAr ? 'تم فتح طرد أمازون!' : 'Amazon Package Opened!'}
            </div>
            <ProductVisual slot={unboxItem.slot} itemId={unboxItem.id} item={unboxItem} className="w-full h-32" />
            <div className="font-display text-lg font-bold text-white">{isAr ? unboxItem.nameAr : unboxItem.name}</div>
            <div className="text-xs text-slate-300">{isAr ? unboxItem.descriptionAr : unboxItem.description}</div>
            <div className="flex gap-2 mt-1">
              <button type="button" onClick={onCloseUnboxing} className="flex-1 py-2 rounded-xl bg-white/10 text-xs text-slate-200 font-semibold cursor-pointer">
                {isAr ? 'لاحقاً' : 'Later'}
              </button>
              <button type="button" onClick={() => onCollectDelivery(unboxingDelivery)} className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer">
                {isAr ? 'استلام وتركيب بالغرفة' : 'Collect & Place in Room'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast feedback */}
      {toast && (
        <div className="glass-panel fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl text-xs font-medium pointer-events-none" style={{ color: 'var(--lg-highlight)' }}>
          {toast}
        </div>
      )}

      {/* Random Event Modal */}
      {activeEvent && (
        <div className="fixed inset-0 z-40 bg-black/55 flex items-center justify-center p-4 pointer-events-auto">
          <div className="glass-panel rounded-2xl p-6 max-w-md w-full flex flex-col gap-4">
            <h3 className="font-display text-lg font-bold text-white">{isAr ? activeEvent.titleAr : activeEvent.title}</h3>
            <p className="text-sm text-slate-300">{isAr ? activeEvent.descriptionAr : activeEvent.description}</p>
            <div className="flex gap-2 justify-end">
              {activeEvent.secondaryLabel && (
                <button type="button" onClick={() => onResolveEvent(false)} className="glass-btn px-4 py-2 rounded-xl text-xs font-medium cursor-pointer">
                  {isAr ? activeEvent.secondaryLabelAr : activeEvent.secondaryLabel}
                </button>
              )}
              <button type="button" onClick={() => onResolveEvent(true)} className="glass-accent px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                {isAr ? activeEvent.primaryLabelAr : activeEvent.primaryLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {paused && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 pointer-events-auto">
          <div className="glass-panel rounded-2xl p-6 max-w-xs w-full flex flex-col gap-3">
            <h2 className="font-display text-2xl font-bold text-center text-white">{t(lang, 'paused')}</h2>
            <button type="button" onClick={onTogglePause} className="glass-accent w-full min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer">
              <Play className="w-4 h-4 fill-current" /> {t(lang, 'resume')}
            </button>
            {onEditCharacter && (
              <button type="button" onClick={onEditCharacter} className="glass-btn w-full min-h-[42px] rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
                <UserCog className="w-4 h-4" style={{ color: 'var(--lg-highlight)' }} /> {isAr ? 'تخصيص الشخصية' : 'Edit Character'}
              </button>
            )}
            <button type="button" onClick={onSaveNow} className="glass-btn w-full min-h-[42px] rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
              <Save className="w-4 h-4" /> {t(lang, 'save')}
            </button>
            <button type="button" onClick={onQuitToMenu} className="glass-btn w-full min-h-[42px] rounded-xl text-rose-300 text-sm flex items-center justify-center gap-2 cursor-pointer">
              <LogOut className="w-4 h-4" /> {t(lang, 'quitToMenu')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuickBtn({ icon: Icon, label, active = false, onClick }: { icon: typeof Monitor; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
        active ? 'glass-accent font-bold' : 'glass-btn'
      }`}
    >
      <Icon className="w-3.5 h-3.5" style={active ? undefined : { color: 'var(--lg-highlight)' }} />
      <span>{label}</span>
    </button>
  );
}

function MiniNeed({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="min-w-0">
      <div className="flex justify-between gap-1 text-[9.5px] text-slate-200 mb-0.5 leading-tight">
        <span className="truncate">{label}</span>
        <span className="font-mono-num">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

