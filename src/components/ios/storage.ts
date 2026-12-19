import {
  IOSAlarm,
  IOSCallLogItem,
  IOSNote,
  IOSPersistentData,
  IOSPhotoItem,
  IOSSettingsState,
} from './types';

export const IOS_STORAGE_KEY = 'lifegamer_ios_os_v1';

export function createDefaultIOSSettings(lang: 'en' | 'ar' = 'en'): IOSSettingsState {
  return {
    theme: 'dark',
    language: lang,
    lockWallpaperId: 'aurora_twilight',
    homeWallpaperId: 'crimson_studio',
    wallpaperScale: 100,
    wallpaperPosition: 'center',
    useGameClock: true,
    notificationsEnabled: true,
    bannerPreviews: true,
    hapticsEnabled: true,
    ringVolume: 75,
    autoLockSec: 120,
    batteryLevel: 84,
    charging: false,
    lowPowerMode: false,
    reduceMotion: false,
    boldText: false,
    textScale: 'normal',
    wifiNetworkName: 'StudioFiber_5G',
    bluetoothDevicesConnected: ['CreatorPods Pro'],
    deviceName: 'CreatorPhone 16 Pro',
  };
}

export const DEFAULT_IOS_NOTES: IOSNote[] = [
  {
    id: 'note_welcome',
    title: 'Stream Schedule Ideas',
    body: '1. Ranked climb night at 21:00\n2. Tech setup tour on Sunday\n3. Check trending topics in YouTube Studio before filming.',
    updatedAt: Date.now() - 3600_000,
  },
  {
    id: 'note_gear',
    title: 'PC Upgrade Checklist',
    body: 'Monitor wattage vs PSU inside PC Specs, upgrade Studio Mic first for clearer audio.',
    updatedAt: Date.now() - 86400_000,
  },
];

export const DEFAULT_IOS_ALARMS: IOSAlarm[] = [
  { id: 'alm_1', time: '08:00', label: 'Morning Edit Session', enabled: true },
  { id: 'alm_2', time: '19:30', label: 'Go Live Warmup', enabled: true },
  { id: 'alm_3', time: '23:45', label: 'Wrap Up & Sleep', enabled: false },
];

export const DEFAULT_IOS_PHOTOS: IOSPhotoItem[] = [
  {
    id: 'ph_1',
    title: 'Dual Monitor Desk',
    caption: 'Nighttime studio glow after filming.',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #312e81 48%, #dc2626 100%)',
    accent: '#ef4444',
    filter: 'none',
    takenAt: 'Day 1 · 22:10',
    favorite: true,
    source: 'gallery',
  },
  {
    id: 'ph_2',
    title: 'City Sunset',
    caption: 'Walked outside by the park bench.',
    gradient: 'linear-gradient(160deg, #1e1b4b 0%, #9d174d 55%, #f59e0b 100%)',
    accent: '#f59e0b',
    filter: 'none',
    takenAt: 'Day 1 · 18:45',
    favorite: false,
    source: 'gallery',
  },
  {
    id: 'ph_3',
    title: 'Ocean Breeze',
    caption: 'Cool morning light over the pool.',
    gradient: 'linear-gradient(145deg, #0284c7 0%, #06b6d4 52%, #0f172a 100%)',
    accent: '#22d3ee',
    filter: 'none',
    takenAt: 'Day 1 · 09:20',
    favorite: false,
    source: 'gallery',
  },
  {
    id: 'ph_4',
    title: 'Emerald Terrace',
    caption: 'Quiet break between editing cuts.',
    gradient: 'linear-gradient(140deg, #064e3b 0%, #10b981 58%, #022c22 100%)',
    accent: '#34d399',
    filter: 'none',
    takenAt: 'Day 1 · 14:05',
    favorite: false,
    source: 'gallery',
  },
];

export const DEFAULT_IOS_CALL_LOG: IOSCallLogItem[] = [
  {
    id: 'call_1',
    contactName: 'Tariq (Editor)',
    number: '+1 555-0142',
    direction: 'incoming',
    durationSec: 185,
    timestamp: '09:12',
  },
  {
    id: 'call_2',
    contactName: 'MiraStreams',
    number: '+1 555-0198',
    direction: 'missed',
    durationSec: 0,
    timestamp: 'Yesterday',
  },
];

export function createDefaultPersistentData(lang: 'en' | 'ar' = 'en'): IOSPersistentData {
  return {
    settings: createDefaultIOSSettings(lang),
    controls: {
      wifi: true,
      bluetooth: true,
      airplaneMode: false,
      cellular: true,
      brightness: 95,
      volume: 75,
      flashlight: false,
      focusMode: false,
      orientationLock: false,
    },
    notes: DEFAULT_IOS_NOTES,
    alarms: DEFAULT_IOS_ALARMS,
    photos: DEFAULT_IOS_PHOTOS,
    callLog: DEFAULT_IOS_CALL_LOG,
    installedStoreAppIds: ['notes', 'weather', 'calculator'],
    dismissedGameNotifIds: [],
  };
}

export const PersistentStorageManager = {
  load(defaultLang: 'en' | 'ar' = 'en'): IOSPersistentData {
    const fallback = createDefaultPersistentData(defaultLang);
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(IOS_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<IOSPersistentData>;
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
        controls: { ...fallback.controls, ...(parsed.controls ?? {}) },
        notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
        alarms: Array.isArray(parsed.alarms) ? parsed.alarms : fallback.alarms,
        photos: Array.isArray(parsed.photos) && parsed.photos.length > 0 ? parsed.photos : fallback.photos,
        callLog: Array.isArray(parsed.callLog) ? parsed.callLog : fallback.callLog,
        installedStoreAppIds: Array.isArray(parsed.installedStoreAppIds)
          ? parsed.installedStoreAppIds
          : fallback.installedStoreAppIds,
        dismissedGameNotifIds: Array.isArray(parsed.dismissedGameNotifIds)
          ? parsed.dismissedGameNotifIds.slice(-60)
          : [],
      };
    } catch {
      return fallback;
    }
  },

  save(data: IOSPersistentData): boolean {
    if (typeof window === 'undefined') return false;
    try {
      window.localStorage.setItem(IOS_STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },

  reset(defaultLang: 'en' | 'ar' = 'en'): IOSPersistentData {
    const fresh = createDefaultPersistentData(defaultLang);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(IOS_STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore storage quota errors
      }
    }
    return fresh;
  },
};
