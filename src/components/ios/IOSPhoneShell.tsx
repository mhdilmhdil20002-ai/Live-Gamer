import { useEffect, useMemo, useReducer, useRef } from 'react';
import {
  BatteryCharging,
  Bell,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Plane,
  Signal,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { GameSaveData } from '../../types/game';
import { MUSIC_TRACKS } from '../../data/catalog';
import { formatTime } from '../../game/rules';
import { IOSAppId, IOSNotification } from './types';
import {
  ApplicationManager,
  createInitialIOSState,
  extractPersistentData,
  IOSSystemManager,
} from './managers';
import { PersistentStorageManager } from './storage';
import { IOSAudioController } from './audioController';
import { DynamicIslandView } from './DynamicIslandView';
import { LockScreenView } from './LockScreenView';
import { HomeScreenView } from './HomeScreenView';
import { ControlCenterView } from './ControlCenterView';
import { NotificationCenterView } from './NotificationCenterView';
import { IOSSettingsApp } from './apps/IOSSettingsApp';
import { IOSCalendarApp, IOSCalculatorApp, IOSClockApp, IOSNotesApp } from './apps/IOSCoreApps';
import {
  IOSAppStoreApp,
  IOSCameraApp,
  IOSMusicApp,
  IOSPhoneApp,
  IOSPhotosApp,
  IOSWeatherApp,
} from './apps/IOSMediaUtilityApps';
import { IOSFriendsApp, IOSMessagesApp, IOSSnapApp, IOSTikTokApp } from './apps/IOSGameSocialApps';
import { IOSAppIcon } from './IOSAppIcon';
import { WallpaperManager } from './wallpapers';

export interface IOSPhoneShellProps {
  save: GameSaveData;
  onClose: () => void;
  onSendMessage: (threadId: string, text: string) => void;
  onLikeTikTok: (postId: string) => void;
  onViewSnap: (snapId: string) => void;
  onSaveNow: () => void;
  onOpenPcApp: (app: 'messages' | 'tiktok' | 'snapchat' | 'spotify') => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onStartFriendDm?: (friendId: string) => void;
  onGameLanguageChange?: (lang: 'en' | 'ar') => void;
}

const ALWAYS_DARK_APPS: IOSAppId[] = ['calculator', 'camera', 'weather', 'tiktok'];

export function IOSPhoneShell(props: IOSPhoneShellProps) {
  const { save, onClose, onSaveNow, onGameLanguageChange } = props;
  const [state, dispatch] = useReducer(
    IOSSystemManager.reduce,
    undefined,
    () => createInitialIOSState(PersistentStorageManager.load(save.settings.language)),
  );
  const homeBarDragY = useRef<number | null>(null);

  // Sync game notifications & unread DMs into iOS Notification Center
  useEffect(() => {
    const incoming: IOSNotification[] = [];
    for (const n of (save.osNotifications ?? []).slice(0, 8)) {
      incoming.push({
        id: `game_${n.id}`,
        appId: n.appId === 'messages' ? 'messages' : n.appId === 'tiktok' ? 'tiktok' : n.appId === 'snapchat' ? 'snap' : 'settings',
        appLabel: n.appId === 'messages' ? 'Messages' : n.appId === 'tiktok' ? 'TikTok' : n.appId === 'snapchat' ? 'Snap' : 'Studio',
        title: n.title,
        body: n.body,
        time: n.time,
        createdAt: Date.now(),
        read: false,
        source: 'game',
      });
    }
    if (incoming.length === 0) {
      incoming.push({
        id: 'sys_welcome',
        appId: 'settings',
        appLabel: 'CreatorOS',
        title: 'CreatorPhone Ready',
        body: 'Swipe up or tap Unlock. Drag top corners or use toolbar icons for Controls & Alerts.',
        time: formatTime(save.minuteOfDay),
        createdAt: Date.now(),
        read: false,
        source: 'system',
      });
    }
    dispatch({ type: 'SYNC_NOTIFICATIONS', items: incoming });
  }, [save.osNotifications, save.minuteOfDay]);

  // Persist user preferences, notes, alarms, photos, call log, installed apps
  useEffect(() => {
    PersistentStorageManager.save(extractPersistentData(state));
  }, [
    state.settings,
    state.controls.wifi,
    state.controls.bluetooth,
    state.controls.airplaneMode,
    state.controls.cellular,
    state.controls.brightness,
    state.controls.volume,
    state.controls.flashlight,
    state.controls.focusMode,
    state.controls.orientationLock,
    state.notes,
    state.alarms,
    state.photos,
    state.callLog,
    state.installedStoreAppIds,
    state.dismissedGameNotifIds,
  ]);

  // Screen recording live timer (runs strictly while recording is active)
  useEffect(() => {
    if (!state.controls.screenRecording) return;
    const id = window.setInterval(() => dispatch({ type: 'TICK_RECORDING' }), 1000);
    return () => window.clearInterval(id);
  }, [state.controls.screenRecording]);

  // Auto-clear Dynamic Island toast
  useEffect(() => {
    if (!state.island.activeToast) return;
    const delay = Math.max(200, state.island.activeToast.expiresAt - Date.now());
    const id = window.setTimeout(() => dispatch({ type: 'CLEAR_ISLAND_TOAST' }), delay);
    return () => window.clearTimeout(id);
  }, [state.island.activeToast]);

  // Clear open/close animation flag
  useEffect(() => {
    if (!state.appAnimating) return;
    const id = window.setTimeout(() => dispatch({ type: 'CLEAR_APP_ANIM' }), 260);
    return () => window.clearTimeout(id);
  }, [state.appAnimating]);

  // Compute display clock & date
  const now = new Date();
  const clockText = state.settings.useGameClock
    ? formatTime(save.minuteOfDay)
    : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dateText = state.settings.useGameClock
    ? `Day ${save.day} · Studio Calendar`
    : now.toLocaleDateString(state.settings.language === 'ar' ? 'ar' : 'en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

  const lightOnLockOrHome = useMemo(() => {
    if (state.activeApp) {
      if (ALWAYS_DARK_APPS.includes(state.activeApp)) return false;
      return state.settings.theme === 'light';
    }
    const wpId = state.isLocked ? state.settings.lockWallpaperId : state.settings.homeWallpaperId;
    return Boolean(WallpaperManager.getById(wpId).darkTextPreferred);
  }, [state.activeApp, state.isLocked, state.settings.theme, state.settings.lockWallpaperId, state.settings.homeWallpaperId]);

  const statusTone =
    state.controlCenterOpen || state.notificationCenterOpen
      ? state.settings.theme === 'light'
        ? 'text-slate-900'
        : 'text-white'
      : lightOnLockOrHome
        ? 'text-slate-900'
        : 'text-white';

  const handleOpenApp = (appId: IOSAppId) => {
    IOSAudioController.playClick(state.settings.hapticsEnabled);
    dispatch({ type: 'OPEN_APP', appId });
  };

  const handleCloseToHome = () => {
    IOSAudioController.playClick(state.settings.hapticsEnabled);
    if (state.controlCenterOpen) {
      dispatch({ type: 'TOGGLE_CONTROL_CENTER', open: false });
      return;
    }
    if (state.notificationCenterOpen) {
      dispatch({ type: 'TOGGLE_NOTIFICATION_CENTER', open: false });
      return;
    }
    if (state.appSwitcherOpen) {
      dispatch({ type: 'TOGGLE_APP_SWITCHER', open: false });
      return;
    }
    if (state.isLocked) {
      dispatch({ type: 'UNLOCK' });
      return;
    }
    dispatch({ type: 'CLOSE_APP' });
  };

  const handleSelectTrack = (idx: number) => {
    const safeIdx = ((idx % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    const track = MUSIC_TRACKS[safeIdx];
    IOSAudioController.applyVolume(save.settings, state.controls.volume);
    IOSAudioController.playTrack(safeIdx);
    dispatch({ type: 'SET_AUDIO', trackId: track.id, trackIndex: safeIdx, isPlaying: true });
    dispatch({
      type: 'ISLAND_TOAST',
      title: track.title,
      subtitle: 'Now Playing',
      appId: 'music',
    });
  };

  const handleToggleMusic = () => {
    if (state.audio.isPlaying) {
      IOSAudioController.stopTrack();
      dispatch({
        type: 'SET_AUDIO',
        trackId: state.audio.playingTrackId ?? MUSIC_TRACKS[state.audio.trackIndex].id,
        trackIndex: state.audio.trackIndex,
        isPlaying: false,
      });
    } else {
      handleSelectTrack(state.audio.trackIndex);
    }
  };

  const handleSetVolume = (value: number) => {
    dispatch({ type: 'SET_VOLUME', value });
    IOSAudioController.applyVolume(save.settings, value);
  };

  const handleSaveWithToast = () => {
    onSaveNow();
    IOSAudioController.playNotification(state.settings.hapticsEnabled);
    dispatch({
      type: 'ISLAND_TOAST',
      title: state.settings.language === 'ar' ? 'تم حفظ اللعبة' : 'Game Saved',
      subtitle: 'Quick Save',
      durationMs: 2200,
    });
  };

  const brightnessOverlayOpacity = Math.max(0, Math.min(0.72, (100 - state.controls.brightness) / 110));

  const renderActiveApp = () => {
    switch (state.activeApp) {
      case 'settings':
        return (
          <IOSSettingsApp
            state={state}
            onUpdateSettings={(patch) => dispatch({ type: 'UPDATE_SETTINGS', patch })}
            onToggleControl={(key) => dispatch({ type: 'TOGGLE_CONTROL', key })}
            onSetBrightness={(value) => dispatch({ type: 'SET_BRIGHTNESS', value })}
            onSetVolume={handleSetVolume}
            onResetIOS={() => dispatch({ type: 'RESET_PERSISTED', data: PersistentStorageManager.reset(save.settings.language) })}
            onBackHome={handleCloseToHome}
            onGameLanguageChange={onGameLanguageChange}
          />
        );
      case 'calculator':
        return <IOSCalculatorApp state={state} onBack={handleCloseToHome} />;
      case 'clock':
        return (
          <IOSClockApp
            state={state}
            onToggleAlarm={(id) => dispatch({ type: 'TOGGLE_ALARM', id })}
            onAddAlarm={(alarm) => dispatch({ type: 'ADD_ALARM', alarm })}
            onBack={handleCloseToHome}
          />
        );
      case 'calendar':
        return <IOSCalendarApp state={state} gameDay={save.day} onBack={handleCloseToHome} />;
      case 'notes':
        return (
          <IOSNotesApp
            state={state}
            onUpsertNote={(note) => dispatch({ type: 'UPSERT_NOTE', note })}
            onDeleteNote={(id) => dispatch({ type: 'DELETE_NOTE', id })}
            onBack={handleCloseToHome}
          />
        );
      case 'photos':
        return (
          <IOSPhotosApp
            state={state}
            onToggleFav={(id) => dispatch({ type: 'TOGGLE_PHOTO_FAV', id })}
            onDeletePhoto={(id) => dispatch({ type: 'DELETE_PHOTO', id })}
            onBack={handleCloseToHome}
          />
        );
      case 'camera':
        return (
          <IOSCameraApp
            state={state}
            gameDay={save.day}
            minuteOfDay={save.minuteOfDay}
            onCapture={(photo) => {
              dispatch({ type: 'ADD_PHOTO', photo });
              dispatch({ type: 'ISLAND_TOAST', title: 'Photo Saved', subtitle: 'Camera Roll', appId: 'photos', durationMs: 1800 });
            }}
            onOpenPhotos={() => handleOpenApp('photos')}
            onBack={handleCloseToHome}
          />
        );
      case 'music':
        return (
          <IOSMusicApp
            state={state}
            onSelectTrack={handleSelectTrack}
            onTogglePlay={handleToggleMusic}
            onPrev={() => handleSelectTrack(state.audio.trackIndex - 1)}
            onNext={() => handleSelectTrack(state.audio.trackIndex + 1)}
            onBack={handleCloseToHome}
          />
        );
      case 'weather':
        return <IOSWeatherApp save={save} state={state} onBack={handleCloseToHome} />;
      case 'appstore':
        return (
          <IOSAppStoreApp
            state={state}
            onInstall={(id) => {
              dispatch({ type: 'INSTALL_STORE_APP', id });
              dispatch({ type: 'ISLAND_TOAST', title: 'App Installed', subtitle: 'App Store', appId: 'appstore', durationMs: 2000 });
            }}
            onOpenPcApp={props.onOpenPcApp}
            onBack={handleCloseToHome}
          />
        );
      case 'phone':
        return (
          <IOSPhoneApp
            save={save}
            state={state}
            onAddCallLog={(entry) => dispatch({ type: 'ADD_CALL_LOG', entry })}
            onBack={handleCloseToHome}
          />
        );
      case 'messages':
        return (
          <IOSMessagesApp
            save={save}
            state={state}
            onBack={handleCloseToHome}
            onSendMessage={props.onSendMessage}
            onLikeTikTok={props.onLikeTikTok}
            onViewSnap={props.onViewSnap}
            onOpenPcApp={props.onOpenPcApp}
          />
        );
      case 'friends':
        return (
          <IOSFriendsApp
            save={save}
            state={state}
            onBack={handleCloseToHome}
            onSendMessage={props.onSendMessage}
            onLikeTikTok={props.onLikeTikTok}
            onViewSnap={props.onViewSnap}
            onOpenPcApp={props.onOpenPcApp}
            onAcceptFriendRequest={props.onAcceptFriendRequest}
            onDeclineFriendRequest={props.onDeclineFriendRequest}
            onStartFriendDm={props.onStartFriendDm}
            onOpenMessages={() => handleOpenApp('messages')}
          />
        );
      case 'tiktok':
        return (
          <IOSTikTokApp
            save={save}
            state={state}
            onBack={handleCloseToHome}
            onSendMessage={props.onSendMessage}
            onLikeTikTok={props.onLikeTikTok}
            onViewSnap={props.onViewSnap}
            onOpenPcApp={props.onOpenPcApp}
          />
        );
      case 'snap':
        return (
          <IOSSnapApp
            save={save}
            state={state}
            onBack={handleCloseToHome}
            onSendMessage={props.onSendMessage}
            onLikeTikTok={props.onLikeTikTok}
            onViewSnap={props.onViewSnap}
            onOpenPcApp={props.onOpenPcApp}
          />
        );
      default:
        return null;
    }
  };

  const sizeClass = state.expandedSize
    ? 'w-[376px] h-[656px]'
    : 'w-[330px] h-[596px]';

  return (
    <div
      className="fixed bottom-14 right-3 z-40 flex flex-col items-end gap-1.5 pointer-events-auto max-w-[calc(100vw-1rem)]"
      data-testid="ios-phone-container"
    >
      {/* Slim external frame toolbar for instant mouse access */}
      <div className="flex items-center gap-1 rounded-full bg-[#11131a]/92 border border-white/15 px-2 py-1 text-white shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_NOTIFICATION_CENTER' })}
          aria-label="Open Notification Center"
          title="Notifications"
          className="relative p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" />
          {state.notifications.length > 0 && (
            <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-red-500" />
          )}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_CONTROL_CENTER' })}
          aria-label="Open Control Center"
          title="Control Center"
          className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_APP_SWITCHER' })}
          aria-label="App Switcher"
          title="App Switcher"
          className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: state.isLocked ? 'UNLOCK' : 'LOCK' })}
          aria-label={state.isLocked ? 'Unlock phone' : 'Lock phone'}
          title={state.isLocked ? 'Unlock' : 'Lock'}
          className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_SIZE' })}
          aria-label={state.expandedSize ? 'Compact phone size' : 'Expand phone size'}
          title="Toggle size"
          className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
        >
          {state.expandedSize ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close phone"
          title="Close"
          className="p-1.5 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/40 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Realistic Titanium Smartphone Chassis */}
      <div
        className={`relative ${sizeClass} max-h-[calc(100vh-4.25rem)] max-w-[calc(100vw-1rem)] rounded-[2.85rem] p-[7px] bg-gradient-to-b from-[#3f4450] via-[#1c1f26] to-[#2c303a] shadow-[0_26px_64px_rgba(0,0,0,0.72),inset_0_1px_1px_rgba(255,255,255,0.28)] border border-white/15 transition-[width,height] duration-300`}
        style={{ fontSize: state.settings.textScale === 'large' ? '1.05rem' : undefined }}
      >
        {/* Flashlight glow halo on top bezel */}
        {state.controls.flashlight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-40 h-10 rounded-full bg-amber-100/75 blur-2xl"
          />
        )}

        {/* Inner Display */}
        <div
          dir={state.settings.language === 'ar' ? 'rtl' : 'ltr'}
          className="relative w-full h-full rounded-[2.45rem] overflow-hidden bg-black flex flex-col"
        >
          {/* Floating Status Bar + Dynamic Island */}
          <div
            className={`absolute inset-x-0 top-0 z-40 h-10 px-4 flex items-center justify-between text-[11px] font-semibold select-none ${statusTone}`}
          >
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_NOTIFICATION_CENTER' })}
              aria-label="Status bar time notifications"
              className="font-mono-num w-14 text-left cursor-pointer hover:opacity-80"
            >
              {clockText}
            </button>

            <div className="absolute left-1/2 -translate-x-1/2 top-1.5">
              <DynamicIslandView
                state={state}
                onToggleExpand={() => dispatch({ type: 'TOGGLE_ISLAND' })}
                onToggleMusic={handleToggleMusic}
                onNextTrack={() => handleSelectTrack(state.audio.trackIndex + 1)}
                onStopRecording={() => dispatch({ type: 'TOGGLE_CONTROL', key: 'screenRecording' })}
                onOpenApp={(appId) => {
                  dispatch({ type: 'TOGGLE_ISLAND', expanded: false });
                  if (appId) handleOpenApp(appId);
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_CONTROL_CENTER' })}
              aria-label="Status bar controls"
              className="flex items-center gap-1 cursor-pointer hover:opacity-80"
            >
              {state.controls.airplaneMode ? (
                <Plane className="w-3 h-3" />
              ) : (
                <>
                  {state.controls.cellular && <Signal className="w-3 h-3" />}
                  {state.controls.wifi ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3 opacity-60" />}
                </>
              )}
              <span className="flex items-center gap-0.5 font-mono-num text-[10px]">
                {state.settings.charging && <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />}
                <span className={state.settings.lowPowerMode ? 'text-amber-400' : ''}>
                  {state.settings.batteryLevel}
                </span>
              </span>
            </button>
          </div>

          {/* Screen Body */}
          <div className="relative flex-1 flex flex-col overflow-hidden">
            {state.isLocked ? (
              <LockScreenView
                state={state}
                clockText={clockText}
                dateText={dateText}
                onUnlock={() => {
                  IOSAudioController.playClick(state.settings.hapticsEnabled);
                  dispatch({ type: 'UNLOCK' });
                }}
                onToggleFlashlight={() => dispatch({ type: 'TOGGLE_CONTROL', key: 'flashlight' })}
                onOpenCamera={() => handleOpenApp('camera')}
                onOpenNotificationApp={handleOpenApp}
                onDismissNotification={(id) => dispatch({ type: 'DISMISS_NOTIFICATION', id })}
              />
            ) : state.activeApp ? (
              <div
                className={`flex-1 flex flex-col overflow-hidden pt-9 ${
                  ALWAYS_DARK_APPS.includes(state.activeApp)
                    ? state.activeApp === 'weather'
                      ? 'bg-sky-600'
                      : 'bg-black'
                    : state.settings.theme === 'dark'
                      ? 'bg-[#09090d]'
                      : 'bg-[#f2f2f7]'
                } ${state.appAnimating === 'opening' ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'} transition-[transform,opacity] duration-200`}
              >
                {renderActiveApp()}
              </div>
            ) : (
              <HomeScreenView
                save={save}
                state={state}
                onOpenApp={handleOpenApp}
                onSetPage={(page) => dispatch({ type: 'SET_PAGE', page })}
                onOpenFolder={(folderId) => dispatch({ type: 'TOGGLE_FOLDER', folderId })}
                onToggleJiggle={(enabled) => dispatch({ type: 'TOGGLE_JIGGLE', enabled })}
                onSaveNow={handleSaveWithToast}
              />
            )}

            {/* App Switcher Overlay */}
            {state.appSwitcherOpen && (
              <div
                data-testid="ios-app-switcher"
                className="absolute inset-0 z-30 bg-black/78 backdrop-blur-2xl p-4 pt-12 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between text-white text-xs font-bold">
                  <span>Recent Apps</span>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'TOGGLE_APP_SWITCHER', open: false })}
                    className="px-2.5 py-0.5 rounded-full bg-white/15 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto os-scroll grid grid-cols-2 gap-3 content-start">
                  {state.recentApps.map((aid) => {
                    const meta = ApplicationManager.getAppMeta(aid);
                    return (
                      <button
                        key={aid}
                        type="button"
                        onClick={() => handleOpenApp(aid)}
                        className="h-32 rounded-2xl border border-white/20 p-3 flex flex-col items-center justify-center gap-2 text-white cursor-pointer hover:scale-[1.03] transition"
                        style={{ background: meta.gradient }}
                      >
                        <IOSAppIcon appId={aid} size="md" />
                        <span className="text-xs font-bold">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Control Center Overlay */}
            {state.controlCenterOpen && (
              <ControlCenterView
                state={state}
                onClose={() => dispatch({ type: 'TOGGLE_CONTROL_CENTER', open: false })}
                onToggleControl={(key) => dispatch({ type: 'TOGGLE_CONTROL', key })}
                onSetBrightness={(value) => dispatch({ type: 'SET_BRIGHTNESS', value })}
                onSetVolume={handleSetVolume}
                onToggleTheme={() =>
                  dispatch({
                    type: 'UPDATE_SETTINGS',
                    patch: { theme: state.settings.theme === 'dark' ? 'light' : 'dark' },
                  })
                }
                onToggleMusic={handleToggleMusic}
                onNextTrack={() => handleSelectTrack(state.audio.trackIndex + 1)}
                onOpenApp={handleOpenApp}
              />
            )}

            {/* Notification Center Overlay */}
            {state.notificationCenterOpen && (
              <NotificationCenterView
                state={state}
                clockText={clockText}
                dateText={dateText}
                onClose={() => dispatch({ type: 'TOGGLE_NOTIFICATION_CENTER', open: false })}
                onOpenApp={handleOpenApp}
                onDismiss={(id) => dispatch({ type: 'DISMISS_NOTIFICATION', id })}
                onClearAll={() => dispatch({ type: 'CLEAR_NOTIFICATIONS' })}
              />
            )}
          </div>

          {/* Persistent Bottom Home Bar */}
          <div
            onPointerDown={(e) => {
              homeBarDragY.current = e.clientY;
            }}
            onPointerUp={(e) => {
              if (homeBarDragY.current !== null && e.clientY - homeBarDragY.current < -32) {
                handleCloseToHome();
              }
              homeBarDragY.current = null;
            }}
            className={`relative z-40 h-5 shrink-0 flex items-center justify-center ${
              state.activeApp && state.settings.theme === 'light' ? 'bg-[#f2f2f7]' : 'bg-transparent'
            }`}
          >
            <button
              type="button"
              aria-label="Phone Home"
              onClick={handleCloseToHome}
              className={`w-28 h-1 rounded-full cursor-pointer transition-opacity hover:opacity-100 opacity-75 ${
                state.activeApp && state.settings.theme === 'light' ? 'bg-slate-900' : 'bg-white'
              }`}
            />
          </div>

          {/* Hardware Brightness Dimmer Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-150"
            style={{ opacity: brightnessOverlayOpacity }}
          />
        </div>
      </div>
    </div>
  );
}
