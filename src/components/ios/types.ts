export type IOSAppId =
  | 'phone'
  | 'messages'
  | 'friends'
  | 'tiktok'
  | 'snap'
  | 'settings'
  | 'photos'
  | 'camera'
  | 'music'
  | 'calculator'
  | 'clock'
  | 'calendar'
  | 'notes'
  | 'weather'
  | 'appstore';

export type IOSThemeMode = 'dark' | 'light';
export type IOSTextScale = 'normal' | 'large';
export type IOSWallpaperPosition = 'center' | 'top' | 'bottom';

export interface IOSWallpaper {
  id: string;
  name: string;
  nameAr: string;
  category: 'Dynamic' | 'Minimal' | 'Studio';
  background: string;
  overlayGradient: string;
  previewAccent: string;
  darkTextPreferred?: boolean;
}

export interface IOSNotification {
  id: string;
  appId: IOSAppId;
  appLabel: string;
  title: string;
  body: string;
  time: string;
  createdAt: number;
  read: boolean;
  source: 'game' | 'system';
}

export interface IOSNote {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export interface IOSAlarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

export interface IOSPhotoItem {
  id: string;
  title: string;
  caption: string;
  gradient: string;
  accent: string;
  filter: string;
  takenAt: string;
  favorite: boolean;
  source: 'gallery' | 'camera';
}

export interface IOSCallLogItem {
  id: string;
  contactName: string;
  number: string;
  direction: 'outgoing' | 'incoming' | 'missed';
  durationSec: number;
  timestamp: string;
}

export interface IOSFolder {
  id: string;
  name: string;
  nameAr: string;
  appIds: IOSAppId[];
}

export interface IOSControlCenterState {
  wifi: boolean;
  bluetooth: boolean;
  airplaneMode: boolean;
  cellular: boolean;
  brightness: number; // 20..100
  volume: number; // 0..100
  flashlight: boolean;
  screenRecording: boolean;
  recordingSeconds: number;
  focusMode: boolean;
  orientationLock: boolean;
}

export interface IOSSettingsState {
  theme: IOSThemeMode;
  language: 'en' | 'ar';
  lockWallpaperId: string;
  homeWallpaperId: string;
  wallpaperScale: number; // 100..135
  wallpaperPosition: IOSWallpaperPosition;
  useGameClock: boolean;
  notificationsEnabled: boolean;
  bannerPreviews: boolean;
  hapticsEnabled: boolean;
  ringVolume: number; // 0..100
  autoLockSec: number;
  batteryLevel: number; // 1..100
  charging: boolean;
  lowPowerMode: boolean;
  reduceMotion: boolean;
  boldText: boolean;
  textScale: IOSTextScale;
  wifiNetworkName: string;
  bluetoothDevicesConnected: string[];
  deviceName: string;
}

export interface IOSDynamicIslandState {
  expanded: boolean;
  activeToast: { title: string; subtitle: string; appId?: IOSAppId; expiresAt: number } | null;
}

export interface IOSAudioState {
  playingTrackId: string | null;
  trackIndex: number;
  isPlaying: boolean;
  muted: boolean;
}

export interface IOSPersistentData {
  settings: IOSSettingsState;
  controls: Omit<IOSControlCenterState, 'screenRecording' | 'recordingSeconds'>;
  notes: IOSNote[];
  alarms: IOSAlarm[];
  photos: IOSPhotoItem[];
  callLog: IOSCallLogItem[];
  installedStoreAppIds: string[];
  dismissedGameNotifIds: string[];
}

export interface IOSAppMeta {
  id: IOSAppId;
  label: string;
  labelAr: string;
  color: string;
  gradient: string;
  page: 0 | 1 | 'dock';
}

export interface IOSSystemState {
  isLocked: boolean;
  unlocking: boolean;
  controlCenterOpen: boolean;
  notificationCenterOpen: boolean;
  appSwitcherOpen: boolean;
  expandedFolderId: string | null;
  homePage: number;
  jiggleMode: boolean;
  activeApp: IOSAppId | null;
  recentApps: IOSAppId[];
  appAnimating: 'opening' | 'closing' | null;
  expandedSize: boolean;
  notifications: IOSNotification[];
  settings: IOSSettingsState;
  controls: IOSControlCenterState;
  island: IOSDynamicIslandState;
  audio: IOSAudioState;
  notes: IOSNote[];
  alarms: IOSAlarm[];
  photos: IOSPhotoItem[];
  callLog: IOSCallLogItem[];
  installedStoreAppIds: string[];
  dismissedGameNotifIds: string[];
}
