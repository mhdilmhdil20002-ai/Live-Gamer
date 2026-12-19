import {
  IOSAlarm,
  IOSAppId,
  IOSAppMeta,
  IOSCallLogItem,
  IOSControlCenterState,
  IOSFolder,
  IOSNote,
  IOSNotification,
  IOSPersistentData,
  IOSPhotoItem,
  IOSSettingsState,
  IOSSystemState,
  IOSThemeMode,
} from './types';

export const IOS_APPS_CATALOG: IOSAppMeta[] = [
  // Page 0
  { id: 'settings', label: 'Settings', labelAr: 'الإعدادات', color: '#64748b', gradient: 'linear-gradient(145deg,#94a3b8,#475569)', page: 0 },
  { id: 'photos', label: 'Photos', labelAr: 'الصور', color: '#ec4899', gradient: 'linear-gradient(145deg,#fb923c,#ec4899,#6366f1)', page: 0 },
  { id: 'camera', label: 'Camera', labelAr: 'الكاميرا', color: '#334155', gradient: 'linear-gradient(145deg,#475569,#1e293b)', page: 0 },
  { id: 'weather', label: 'Weather', labelAr: 'الطقس', color: '#0ea5e9', gradient: 'linear-gradient(145deg,#38bdf8,#0284c7)', page: 0 },
  { id: 'clock', label: 'Clock', labelAr: 'الساعة', color: '#111827', gradient: 'linear-gradient(145deg,#27272a,#09090b)', page: 0 },
  { id: 'calendar', label: 'Calendar', labelAr: 'التقويم', color: '#ef4444', gradient: 'linear-gradient(145deg,#f87171,#dc2626)', page: 0 },
  { id: 'notes', label: 'Notes', labelAr: 'الملاحظات', color: '#eab308', gradient: 'linear-gradient(145deg,#facc15,#d97706)', page: 0 },
  { id: 'calculator', label: 'Calculator', labelAr: 'الحاسبة', color: '#f97316', gradient: 'linear-gradient(145deg,#fb923c,#ea580c)', page: 0 },
  { id: 'appstore', label: 'App Store', labelAr: 'المتجر', color: '#2563eb', gradient: 'linear-gradient(145deg,#38bdf8,#2563eb)', page: 0 },
  { id: 'friends', label: 'Friends', labelAr: 'الأصدقاء', color: '#e11d48', gradient: 'linear-gradient(145deg,#fb7185,#be123c)', page: 0 },
  // Page 1
  { id: 'tiktok', label: 'TikTok', labelAr: 'تيك توك', color: '#0f172a', gradient: 'linear-gradient(145deg,#f43f5e,#0f172a,#06b6d4)', page: 1 },
  { id: 'snap', label: 'Snap', labelAr: 'سناب', color: '#facc15', gradient: 'linear-gradient(145deg,#fde047,#eab308)', page: 1 },
  // Dock
  { id: 'phone', label: 'Phone', labelAr: 'الهاتف', color: '#22c55e', gradient: 'linear-gradient(145deg,#4ade80,#16a34a)', page: 'dock' },
  { id: 'messages', label: 'Messages', labelAr: 'الرسائل', color: '#10b981', gradient: 'linear-gradient(145deg,#34d399,#059669)', page: 'dock' },
  { id: 'music', label: 'Music', labelAr: 'الموسيقى', color: '#f43f5e', gradient: 'linear-gradient(145deg,#fb7185,#e11d48)', page: 'dock' },
  { id: 'settings', label: 'Settings', labelAr: 'الإعدادات', color: '#64748b', gradient: 'linear-gradient(145deg,#94a3b8,#475569)', page: 'dock' },
];

export const IOS_FOLDERS: IOSFolder[] = [
  {
    id: 'folder_creator',
    name: 'Creator',
    nameAr: 'الإبداع',
    appIds: ['tiktok', 'snap', 'friends'],
  },
  {
    id: 'folder_utilities',
    name: 'Utilities',
    nameAr: 'الأدوات',
    appIds: ['calculator', 'clock', 'calendar', 'notes'],
  },
];

export const ThemeManager = {
  getTokens(theme: IOSThemeMode) {
    const isDark = theme === 'dark';
    return {
      isDark,
      appBg: isDark ? 'bg-[#09090d] text-white' : 'bg-[#f2f2f7] text-[#111827]',
      surface: isDark ? 'bg-[#1c1c22] text-white border-white/10' : 'bg-white text-[#111827] border-black/10',
      subtleSurface: isDark ? 'bg-[#2c2c35] text-slate-200' : 'bg-[#e5e5ea] text-slate-800',
      mutedText: isDark ? 'text-slate-400' : 'text-slate-500',
      hairline: isDark ? 'border-white/10' : 'border-black/10',
      glassDark: 'bg-[#16161d]/82 text-white border border-white/15',
      glassLight: 'bg-white/76 text-slate-900 border border-white/65',
    };
  },
};

export const AnimationController = {
  springTransition(reduceMotion: boolean, durationMs = 260): string {
    if (reduceMotion) return 'none';
    return `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.min(200, durationMs)}ms ease`;
  },
};

export const GestureController = {
  SWIPE_UNLOCK_PX: 52,
  SWIPE_PAGE_PX: 42,
  SWIPE_DISMISS_PX: 72,
  shouldUnlock(deltaY: number): boolean {
    return deltaY <= -GestureController.SWIPE_UNLOCK_PX;
  },
  horizontalPageDelta(deltaX: number): -1 | 0 | 1 {
    if (deltaX <= -GestureController.SWIPE_PAGE_PX) return 1;
    if (deltaX >= GestureController.SWIPE_PAGE_PX) return -1;
    return 0;
  },
  shouldDismissNotification(deltaX: number): boolean {
    return Math.abs(deltaX) >= GestureController.SWIPE_DISMISS_PX;
  },
};

export const SettingsManager = {
  update(settings: IOSSettingsState, patch: Partial<IOSSettingsState>): IOSSettingsState {
    return {
      ...settings,
      ...patch,
      wallpaperScale: Math.max(100, Math.min(135, patch.wallpaperScale ?? settings.wallpaperScale)),
      ringVolume: Math.max(0, Math.min(100, patch.ringVolume ?? settings.ringVolume)),
      batteryLevel: Math.max(1, Math.min(100, patch.batteryLevel ?? settings.batteryLevel)),
    };
  },
};

export const ControlCenterController = {
  toggle(controls: IOSControlCenterState, key: keyof IOSControlCenterState): IOSControlCenterState {
    if (key === 'airplaneMode') {
      const nextAir = !controls.airplaneMode;
      return {
        ...controls,
        airplaneMode: nextAir,
        wifi: nextAir ? false : true,
        bluetooth: nextAir ? false : true,
        cellular: nextAir ? false : true,
      };
    }
    if (key === 'wifi' || key === 'bluetooth' || key === 'cellular') {
      const nextVal = !controls[key];
      return {
        ...controls,
        [key]: nextVal,
        airplaneMode: nextVal ? false : controls.airplaneMode,
      };
    }
    if (key === 'screenRecording') {
      const nextRec = !controls.screenRecording;
      return { ...controls, screenRecording: nextRec, recordingSeconds: 0 };
    }
    if (typeof controls[key] === 'boolean') {
      return { ...controls, [key]: !controls[key] };
    }
    return controls;
  },

  setBrightness(controls: IOSControlCenterState, value: number): IOSControlCenterState {
    return { ...controls, brightness: Math.max(20, Math.min(100, Math.round(value))) };
  },

  setVolume(controls: IOSControlCenterState, value: number): IOSControlCenterState {
    return { ...controls, volume: Math.max(0, Math.min(100, Math.round(value))) };
  },
};

export const DynamicIslandController = {
  getActivityLabel(state: IOSSystemState): 'toast' | 'recording' | 'music' | 'charging' | 'flashlight' | 'focus' | 'idle' {
    if (state.island.activeToast && state.island.activeToast.expiresAt > Date.now()) return 'toast';
    if (state.controls.screenRecording) return 'recording';
    if (state.audio.isPlaying && state.audio.playingTrackId) return 'music';
    if (state.settings.charging) return 'charging';
    if (state.controls.flashlight) return 'flashlight';
    if (state.controls.focusMode) return 'focus';
    return 'idle';
  },
};

export const NotificationManager = {
  groupByApp(notifications: IOSNotification[]): { appId: IOSAppId; appLabel: string; items: IOSNotification[] }[] {
    const map = new Map<IOSAppId, { appId: IOSAppId; appLabel: string; items: IOSNotification[] }>();
    for (const n of notifications) {
      const group = map.get(n.appId);
      if (group) group.items.push(n);
      else map.set(n.appId, { appId: n.appId, appLabel: n.appLabel, items: [n] });
    }
    return Array.from(map.values());
  },

  add(notifications: IOSNotification[], incoming: IOSNotification): IOSNotification[] {
    if (notifications.some((n) => n.id === incoming.id)) return notifications;
    return [incoming, ...notifications].slice(0, 30);
  },

  dismiss(notifications: IOSNotification[], id: string): IOSNotification[] {
    return notifications.filter((n) => n.id !== id);
  },

  unreadCountForApp(notifications: IOSNotification[], appId: IOSAppId): number {
    return notifications.filter((n) => n.appId === appId && !n.read).length;
  },
};

export const ApplicationManager = {
  getAppMeta(appId: IOSAppId): IOSAppMeta {
    return IOS_APPS_CATALOG.find((a) => a.id === appId && a.page !== 'dock') ?? IOS_APPS_CATALOG[0];
  },

  open(state: IOSSystemState, appId: IOSAppId): IOSSystemState {
    const recent = [appId, ...state.recentApps.filter((id) => id !== appId)].slice(0, 6);
    const nextNotifs = state.notifications.map((n) => (n.appId === appId ? { ...n, read: true } : n));
    return {
      ...state,
      isLocked: false,
      activeApp: appId,
      recentApps: recent,
      expandedFolderId: null,
      controlCenterOpen: false,
      notificationCenterOpen: false,
      appSwitcherOpen: false,
      jiggleMode: false,
      appAnimating: state.settings.reduceMotion ? null : 'opening',
      notifications: nextNotifs,
    };
  },

  closeToHome(state: IOSSystemState): IOSSystemState {
    return {
      ...state,
      activeApp: null,
      expandedFolderId: null,
      controlCenterOpen: false,
      notificationCenterOpen: false,
      appSwitcherOpen: false,
      appAnimating: state.settings.reduceMotion ? null : 'closing',
    };
  },
};

export function createInitialIOSState(persisted: IOSPersistentData): IOSSystemState {
  return {
    isLocked: true,
    unlocking: false,
    controlCenterOpen: false,
    notificationCenterOpen: false,
    appSwitcherOpen: false,
    expandedFolderId: null,
    homePage: 0,
    jiggleMode: false,
    activeApp: null,
    recentApps: ['messages', 'music', 'settings'],
    appAnimating: null,
    expandedSize: false,
    notifications: [],
    settings: persisted.settings,
    controls: {
      ...persisted.controls,
      screenRecording: false,
      recordingSeconds: 0,
    },
    island: {
      expanded: false,
      activeToast: null,
    },
    audio: {
      playingTrackId: null,
      trackIndex: 0,
      isPlaying: false,
      muted: false,
    },
    notes: persisted.notes,
    alarms: persisted.alarms,
    photos: persisted.photos,
    callLog: persisted.callLog,
    installedStoreAppIds: persisted.installedStoreAppIds,
    dismissedGameNotifIds: persisted.dismissedGameNotifIds,
  };
}

export function extractPersistentData(state: IOSSystemState): IOSPersistentData {
  const { screenRecording: _sr, recordingSeconds: _rs, ...persistedControls } = state.controls;
  void _sr;
  void _rs;
  return {
    settings: state.settings,
    controls: persistedControls,
    notes: state.notes,
    alarms: state.alarms,
    photos: state.photos,
    callLog: state.callLog,
    installedStoreAppIds: state.installedStoreAppIds,
    dismissedGameNotifIds: state.dismissedGameNotifIds,
  };
}

export type IOSAction =
  | { type: 'UNLOCK' }
  | { type: 'LOCK' }
  | { type: 'SET_PAGE'; page: number }
  | { type: 'OPEN_APP'; appId: IOSAppId }
  | { type: 'CLOSE_APP' }
  | { type: 'CLEAR_APP_ANIM' }
  | { type: 'TOGGLE_CONTROL_CENTER'; open?: boolean }
  | { type: 'TOGGLE_NOTIFICATION_CENTER'; open?: boolean }
  | { type: 'TOGGLE_APP_SWITCHER'; open?: boolean }
  | { type: 'TOGGLE_FOLDER'; folderId: string | null }
  | { type: 'TOGGLE_JIGGLE'; enabled?: boolean }
  | { type: 'TOGGLE_SIZE' }
  | { type: 'TOGGLE_CONTROL'; key: keyof IOSControlCenterState }
  | { type: 'SET_BRIGHTNESS'; value: number }
  | { type: 'SET_VOLUME'; value: number }
  | { type: 'TICK_RECORDING' }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<IOSSettingsState> }
  | { type: 'TOGGLE_ISLAND'; expanded?: boolean }
  | { type: 'ISLAND_TOAST'; title: string; subtitle: string; appId?: IOSAppId; durationMs?: number }
  | { type: 'CLEAR_ISLAND_TOAST' }
  | { type: 'SYNC_NOTIFICATIONS'; items: IOSNotification[] }
  | { type: 'PUSH_NOTIFICATION'; item: IOSNotification }
  | { type: 'DISMISS_NOTIFICATION'; id: string }
  | { type: 'CLEAR_NOTIFICATIONS' }
  | { type: 'SET_AUDIO'; trackId: string | null; trackIndex?: number; isPlaying: boolean }
  | { type: 'UPSERT_NOTE'; note: IOSNote }
  | { type: 'DELETE_NOTE'; id: string }
  | { type: 'TOGGLE_ALARM'; id: string }
  | { type: 'ADD_ALARM'; alarm: IOSAlarm }
  | { type: 'ADD_PHOTO'; photo: IOSPhotoItem }
  | { type: 'TOGGLE_PHOTO_FAV'; id: string }
  | { type: 'DELETE_PHOTO'; id: string }
  | { type: 'ADD_CALL_LOG'; entry: IOSCallLogItem }
  | { type: 'INSTALL_STORE_APP'; id: string }
  | { type: 'RESET_PERSISTED'; data: IOSPersistentData };

export const IOSSystemManager = {
  reduce(state: IOSSystemState, action: IOSAction): IOSSystemState {
    switch (action.type) {
      case 'UNLOCK':
        return { ...state, isLocked: false, unlocking: false, notificationCenterOpen: false, controlCenterOpen: false };
      case 'LOCK':
        return {
          ...state,
          isLocked: true,
          activeApp: null,
          expandedFolderId: null,
          controlCenterOpen: false,
          notificationCenterOpen: false,
          appSwitcherOpen: false,
          jiggleMode: false,
          island: { ...state.island, expanded: false },
        };
      case 'SET_PAGE':
        return { ...state, homePage: Math.max(0, Math.min(1, action.page)) };
      case 'OPEN_APP':
        return ApplicationManager.open(state, action.appId);
      case 'CLOSE_APP':
        return ApplicationManager.closeToHome(state);
      case 'CLEAR_APP_ANIM':
        return { ...state, appAnimating: null };
      case 'TOGGLE_CONTROL_CENTER': {
        const next = action.open ?? !state.controlCenterOpen;
        return { ...state, controlCenterOpen: next, notificationCenterOpen: next ? false : state.notificationCenterOpen, island: { ...state.island, expanded: false } };
      }
      case 'TOGGLE_NOTIFICATION_CENTER': {
        const next = action.open ?? !state.notificationCenterOpen;
        return { ...state, notificationCenterOpen: next, controlCenterOpen: next ? false : state.controlCenterOpen, island: { ...state.island, expanded: false } };
      }
      case 'TOGGLE_APP_SWITCHER': {
        const next = action.open ?? !state.appSwitcherOpen;
        return { ...state, appSwitcherOpen: next, controlCenterOpen: false, notificationCenterOpen: false };
      }
      case 'TOGGLE_FOLDER':
        return { ...state, expandedFolderId: action.folderId };
      case 'TOGGLE_JIGGLE':
        return { ...state, jiggleMode: action.enabled ?? !state.jiggleMode };
      case 'TOGGLE_SIZE':
        return { ...state, expandedSize: !state.expandedSize };
      case 'TOGGLE_CONTROL': {
        const nextControls = ControlCenterController.toggle(state.controls, action.key);
        const toastTitle =
          action.key === 'flashlight'
            ? nextControls.flashlight ? 'Flashlight On' : 'Flashlight Off'
            : action.key === 'airplaneMode'
              ? nextControls.airplaneMode ? 'Airplane Mode On' : 'Airplane Mode Off'
              : action.key === 'focusMode'
                ? nextControls.focusMode ? 'Do Not Disturb On' : 'Focus Off'
                : action.key === 'screenRecording'
                  ? nextControls.screenRecording ? 'Recording Screen' : 'Saved Recording to Photos'
                  : '';
        return {
          ...state,
          controls: nextControls,
          island: toastTitle
            ? {
                ...state.island,
                activeToast: { title: toastTitle, subtitle: 'Control Center', expiresAt: Date.now() + 2200 },
              }
            : state.island,
        };
      }
      case 'SET_BRIGHTNESS':
        return { ...state, controls: ControlCenterController.setBrightness(state.controls, action.value) };
      case 'SET_VOLUME':
        return {
          ...state,
          controls: ControlCenterController.setVolume(state.controls, action.value),
          audio: { ...state.audio, muted: action.value <= 0 },
        };
      case 'TICK_RECORDING':
        return state.controls.screenRecording
          ? { ...state, controls: { ...state.controls, recordingSeconds: state.controls.recordingSeconds + 1 } }
          : state;
      case 'UPDATE_SETTINGS':
        return { ...state, settings: SettingsManager.update(state.settings, action.patch) };
      case 'TOGGLE_ISLAND':
        return { ...state, island: { ...state.island, expanded: action.expanded ?? !state.island.expanded } };
      case 'ISLAND_TOAST':
        if (state.controls.focusMode) return state;
        return {
          ...state,
          island: {
            ...state.island,
            activeToast: {
              title: action.title,
              subtitle: action.subtitle,
              appId: action.appId,
              expiresAt: Date.now() + (action.durationMs ?? 2800),
            },
          },
        };
      case 'CLEAR_ISLAND_TOAST':
        return { ...state, island: { ...state.island, activeToast: null } };
      case 'SYNC_NOTIFICATIONS': {
        const dismissed = new Set(state.dismissedGameNotifIds);
        let merged = [...state.notifications];
        for (const item of action.items) {
          if (dismissed.has(item.id)) continue;
          merged = NotificationManager.add(merged, item);
        }
        return { ...state, notifications: merged };
      }
      case 'PUSH_NOTIFICATION':
        return {
          ...state,
          notifications: NotificationManager.add(state.notifications, action.item),
          island:
            state.settings.notificationsEnabled && state.settings.bannerPreviews && !state.controls.focusMode
              ? {
                  ...state.island,
                  activeToast: {
                    title: action.item.title,
                    subtitle: action.item.appLabel,
                    appId: action.item.appId,
                    expiresAt: Date.now() + 2800,
                  },
                }
              : state.island,
        };
      case 'DISMISS_NOTIFICATION': {
        const target = state.notifications.find((n) => n.id === action.id);
        return {
          ...state,
          notifications: NotificationManager.dismiss(state.notifications, action.id),
          dismissedGameNotifIds:
            target?.source === 'game'
              ? [...state.dismissedGameNotifIds.slice(-59), action.id]
              : state.dismissedGameNotifIds,
        };
      }
      case 'CLEAR_NOTIFICATIONS': {
        const gameIds = state.notifications.filter((n) => n.source === 'game').map((n) => n.id);
        return {
          ...state,
          notifications: [],
          dismissedGameNotifIds: Array.from(new Set([...state.dismissedGameNotifIds, ...gameIds])).slice(-60),
        };
      }
      case 'SET_AUDIO':
        return {
          ...state,
          audio: {
            ...state.audio,
            playingTrackId: action.trackId,
            trackIndex: action.trackIndex ?? state.audio.trackIndex,
            isPlaying: action.isPlaying,
          },
        };
      case 'UPSERT_NOTE': {
        const exists = state.notes.some((n) => n.id === action.note.id);
        return {
          ...state,
          notes: exists
            ? state.notes.map((n) => (n.id === action.note.id ? action.note : n))
            : [action.note, ...state.notes],
        };
      }
      case 'DELETE_NOTE':
        return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
      case 'TOGGLE_ALARM':
        return {
          ...state,
          alarms: state.alarms.map((a) => (a.id === action.id ? { ...a, enabled: !a.enabled } : a)),
        };
      case 'ADD_ALARM':
        return { ...state, alarms: [...state.alarms, action.alarm] };
      case 'ADD_PHOTO':
        return { ...state, photos: [action.photo, ...state.photos].slice(0, 40) };
      case 'TOGGLE_PHOTO_FAV':
        return {
          ...state,
          photos: state.photos.map((p) => (p.id === action.id ? { ...p, favorite: !p.favorite } : p)),
        };
      case 'DELETE_PHOTO':
        return { ...state, photos: state.photos.filter((p) => p.id !== action.id) };
      case 'ADD_CALL_LOG':
        return { ...state, callLog: [action.entry, ...state.callLog].slice(0, 30) };
      case 'INSTALL_STORE_APP':
        return state.installedStoreAppIds.includes(action.id)
          ? state
          : { ...state, installedStoreAppIds: [...state.installedStoreAppIds, action.id] };
      case 'RESET_PERSISTED':
        return createInitialIOSState(action.data);
      default:
        return state;
    }
  },
};
