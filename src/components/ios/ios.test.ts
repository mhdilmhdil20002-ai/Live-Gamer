import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ControlCenterController,
  createInitialIOSState,
  DynamicIslandController,
  extractPersistentData,
  GestureController,
  IOS_APPS_CATALOG,
  IOSSystemManager,
  NotificationManager,
  SettingsManager,
} from './managers';
import { createDefaultPersistentData } from './storage';
import { WallpaperManager } from './wallpapers';

test('iOS catalog includes all 11 core apps plus preserved social apps', () => {
  const ids = new Set(IOS_APPS_CATALOG.map((a) => a.id));
  for (const required of [
    'settings',
    'photos',
    'camera',
    'music',
    'calculator',
    'clock',
    'calendar',
    'notes',
    'weather',
    'appstore',
    'phone',
    'messages',
    'friends',
    'tiktok',
    'snap',
  ]) {
    assert.ok(ids.has(required as never), `Missing app: ${required}`);
  }
});

test('Airplane Mode disables Wi-Fi, Bluetooth, and Cellular; toggling Wi-Fi clears Airplane Mode', () => {
  const initial = createDefaultPersistentData().controls;
  const full = { ...initial, screenRecording: false, recordingSeconds: 0 };
  const air = ControlCenterController.toggle(full, 'airplaneMode');
  assert.equal(air.airplaneMode, true);
  assert.equal(air.wifi, false);
  assert.equal(air.bluetooth, false);
  assert.equal(air.cellular, false);

  const wifiBack = ControlCenterController.toggle(air, 'wifi');
  assert.equal(wifiBack.wifi, true);
  assert.equal(wifiBack.airplaneMode, false);
});

test('WallpaperManager clamps scale and sets origin safely', () => {
  const style = WallpaperManager.buildStyle('aurora_twilight', 200, 'top');
  assert.equal(style.transform, 'scale(1.4)');
  assert.equal(style.transformOrigin, '50% 15%');
  assert.ok(style.backgroundImage.includes('radial-gradient'));
});

test('Gesture thresholds behave predictably', () => {
  assert.equal(GestureController.shouldUnlock(-60), true);
  assert.equal(GestureController.shouldUnlock(-20), false);
  assert.equal(GestureController.horizontalPageDelta(-80), 1);
  assert.equal(GestureController.horizontalPageDelta(80), -1);
  assert.equal(GestureController.horizontalPageDelta(10), 0);
  assert.equal(GestureController.shouldDismissNotification(-90), true);
});

test('IOSSystemManager handles unlock, apps, notes CRUD, dark mode, screen recording, and persistence extraction', () => {
  let state = createInitialIOSState(createDefaultPersistentData());
  assert.equal(state.isLocked, true);

  state = IOSSystemManager.reduce(state, { type: 'UNLOCK' });
  assert.equal(state.isLocked, false);

  state = IOSSystemManager.reduce(state, { type: 'OPEN_APP', appId: 'notes' });
  assert.equal(state.activeApp, 'notes');
  assert.equal(state.recentApps[0], 'notes');

  state = IOSSystemManager.reduce(state, {
    type: 'UPSERT_NOTE',
    note: { id: 'n_test', title: 'Test Note', body: 'Persist me', updatedAt: 123 },
  });
  assert.ok(state.notes.some((n) => n.id === 'n_test'));

  state = IOSSystemManager.reduce(state, { type: 'UPDATE_SETTINGS', patch: { theme: 'light' } });
  assert.equal(state.settings.theme, 'light');

  state = IOSSystemManager.reduce(state, { type: 'TOGGLE_CONTROL', key: 'screenRecording' });
  assert.equal(state.controls.screenRecording, true);
  assert.equal(DynamicIslandController.getActivityLabel(state), 'toast');

  state = IOSSystemManager.reduce(state, { type: 'TICK_RECORDING' });
  assert.equal(state.controls.recordingSeconds, 1);

  const persisted = extractPersistentData(state);
  assert.equal(persisted.settings.theme, 'light');
  assert.ok(persisted.notes.some((n) => n.id === 'n_test'));
  assert.equal('screenRecording' in persisted.controls, false);
});

test('SettingsManager clamps numeric bounds safely', () => {
  const s = SettingsManager.update(createDefaultPersistentData().settings, {
    wallpaperScale: 999,
    batteryLevel: -5,
    ringVolume: 150,
  });
  assert.equal(s.wallpaperScale, 135);
  assert.equal(s.batteryLevel, 1);
  assert.equal(s.ringVolume, 100);
});

test('NotificationManager groups, deduplicates, and dismisses cleanly', () => {
  let list = NotificationManager.add([], {
    id: 'n1',
    appId: 'messages',
    appLabel: 'Messages',
    title: 'Hi',
    body: 'Hello',
    time: '12:00',
    createdAt: 1,
    read: false,
    source: 'game',
  });
  list = NotificationManager.add(list, { ...list[0] });
  assert.equal(list.length, 1);
  assert.equal(NotificationManager.groupByApp(list).length, 1);
  assert.equal(NotificationManager.unreadCountForApp(list, 'messages'), 1);

  list = NotificationManager.dismiss(list, 'n1');
  assert.equal(list.length, 0);
});
