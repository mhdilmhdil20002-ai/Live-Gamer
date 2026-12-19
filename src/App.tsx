import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AiCompanionState,
  AiPreferences,
  AppScreen,
  ApprovedYouTubeVideo,
  CameraMode,
  CapCutDraft,
  CatalogItem,
  CharacterCustomization,
  ExternalVideoEntry,
  FoodKind,
  FootballCareerState,
  GameSaveData,
  GameSettings,
  InstagramProfile,
  InteractableHint,
  LiveChatWindowState,
  LiveStreamConfig,
  LiveStreamState,
  MahdiGame,
  OpenWorldSaveState,
  OSAppId,
  PendingDelivery,
  RandomEvent,
  RecycleItem,
  TikTokProfile,
  TransformAxisMode,
  UpgradeSlot,
  VideoCategory,
} from './types/game';
import {
  acceptFriendRequestState,
  advanceCompetitorsDaily,
  appendLedger,
  applyDailyAction,
  applyDailyBankInterest,
  applyFoodAction,
  applyGroceryPurchase,
  applyUiThemeVariables,
  buildDynamicMessage,
  calculateVideoProjection,
  computeFameLevel,
  computePcTier,
  computeSetupQuality,
  createInitialBankState,
  createInstagramPost,
  createNewGameSave,
  decayNeeds,
  DEFAULT_CHARACTER,
  DEFAULT_KEY_BINDINGS,
  DEFAULT_SETTINGS,
  formatCompact,
  formatTime,
  generateCommentsForVideo,
  generateContextualSocialReply,
  generateDelayedTikTokComment,
  generateLiveChatLine,
  generateNpcStreetDialogue,
  generateProactiveFriendMessage,
  generateTrendingTopics,
  getSellRefund,
  getTrendingMultiplierForCategory,
  isSponsorReadyToClaim,
  loadFromSlot,
  loadSaveFromStorage,
  loadSettingsPreference,
  maybeIssueRecurringBills,
  parseSave,
  payUtilityBill,
  persistSaveToStorage,
  persistSettingsPreference,
  pickRandomEvent,
  saveToSlot,
  SUPERMARKET_ITEMS,
  tickDeliveries,
  transferCashBank,
  updateMissionProgress,
} from './game/rules';
import { clampSettingsToHardware, getCachedHardwareCapabilities } from './game/hardware';
import { FurnitureModeStatus, GameWorldController } from './game/world';
import { soundEngine } from './game/audio';
import { isRtl, t } from './data/i18n';
import { CATALOG_ITEMS, GAMES_LIST, MAHDI_GAMES } from './data/catalog';
import { MainMenu } from './components/MainMenu';
import { CharacterCreator } from './components/CharacterCreator';
import { GameHud } from './components/GameHud';
import { PhoneOverlay } from './components/PhoneOverlay';
import { DesktopOS } from './components/os/DesktopOS';
import { PerformanceStats } from './components/os/apps/PcSpecsApp';
import { YouTubeTabId } from './components/os/apps/YouTubeApp';
import {
  PersistentYouTubeSlotRect,
  PersistentYouTubeStage,
  PersistentYouTubeStageHandle,
} from './components/PersistentYouTubeStage';
import { SystemTrayDock, SystemTrayMenu } from './components/SystemTrayDock';

const INITIAL_LIVE: LiveStreamState = {
  active: false,
  config: {
    title: 'Late Night Ranked Stream!',
    thumbnailTheme: 0,
    game: GAMES_LIST[0],
    quality: '1080p',
    fps: 60,
    micEnabled: true,
    camEnabled: true,
    chatEnabled: true,
    privacy: 'public',
    targetDurationMin: 60,
    slowMode: false,
    wordFilter: true,
    micVolume: 85,
    gameAudioVolume: 65,
    camPosition: 'br',
    camSize: 'md',
    captureMode: 'game',
  },
  durationSec: 0,
  elapsedSec: 0,
  viewers: 0,
  peakViewers: 0,
  likes: 0,
  shares: 0,
  newSubs: 0,
  earnings: 0,
  giftsReceived: 0,
  chatLines: [],
  lastEventLabel: 'Ready',
  notifications: [],
};

export default function App() {
  const existingSaveRef = useRef<GameSaveData | null>(loadSaveFromStorage());
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<GameWorldController | null>(null);
  const ytStageRef = useRef<PersistentYouTubeStageHandle | null>(null);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screen, setScreen] = useState<AppScreen>(isAutostart ? 'playing' : 'title');
  const [settings, setSettings] = useState<GameSettings>(() =>
    clampSettingsToHardware(
      existingSaveRef.current?.settings ?? loadSettingsPreference() ?? DEFAULT_SETTINGS,
      getCachedHardwareCapabilities(),
    ),
  );
  const [save, setSave] = useState<GameSaveData>(() => {
    const initialSettings = clampSettingsToHardware(
      existingSaveRef.current?.settings ?? loadSettingsPreference() ?? DEFAULT_SETTINGS,
      getCachedHardwareCapabilities(),
    );
    return (
      existingSaveRef.current ??
      createNewGameSave(DEFAULT_CHARACTER, initialSettings)
    );
  });
  const [hint, setHint] = useState<InteractableHint | null>(null);
  const [nearbyActions, setNearbyActions] = useState<InteractableHint[]>([]);
  const [furnitureStatus, setFurnitureStatus] = useState<FurnitureModeStatus | null>(null);
  const [editingCharacter, setEditingCharacter] = useState(false);
  const [seatedAtPc, setSeatedAtPc] = useState(false);
  const [initialOsApp, setInitialOsApp] = useState<OSAppId | null>(null);
  const [osOpenNonce, setOsOpenNonce] = useState(0);
  const [initialYouTubeTab, setInitialYouTubeTab] = useState<YouTubeTabId>('home');
  const [ytTabNonce, setYtTabNonce] = useState(0);
  const [activeYtVideo, setActiveYtVideo] = useState<ApprovedYouTubeVideo | null>(null);
  const [ytIsPlaying, setYtIsPlaying] = useState(false);
  const [ytDurationMap, setYtDurationMap] = useState<Record<string, number>>({});
  const [ytSlotEl, setYtSlotEl] = useState<HTMLDivElement | null>(null);
  const [ytSlotRect, setYtSlotRect] = useState<PersistentYouTubeSlotRect | null>(null);
  const [trayMinimized, setTrayMinimized] = useState(false);
  const [trayMenuOpen, setTrayMenuOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [sleepFade, setSleepFade] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [activeEvent, setActiveEvent] = useState<RandomEvent | null>(null);
  const [live, setLive] = useState<LiveStreamState>(INITIAL_LIVE);
  const [foodMenuOpen, setFoodMenuOpen] = useState(false);
  const [supermarketOpen, setSupermarketOpen] = useState(false);
  const [npcDialogue, setNpcDialogue] = useState<{
    name: string;
    role: 'neighbor' | 'creator' | 'friend' | 'pedestrian';
    color: string;
    line: string;
    bonusMood: number;
    bonusSubs: number;
  } | null>(null);
  const [unboxingDelivery, setUnboxingDelivery] = useState<PendingDelivery | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [immersiveFullscreen, setImmersiveFullscreen] = useState(false);
  const [perfStats, setPerfStats] = useState<PerformanceStats>({
    fps: 60,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    culledCount: 0,
    memoryMbEstimate: 96,
  });

  const liveTickRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const toggleFullscreen = useCallback(async () => {
    const entering = !immersiveFullscreen;
    setImmersiveFullscreen(entering);
    try {
      if (entering && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (!entering && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Browser/iFrame may reject programmatic fullscreen; immersive UI hiding still works cleanly.
    }
  }, [immersiveFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setImmersiveFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Mirror state to document.body for testability & RTL
  useEffect(() => {
    document.body.dataset.state =
      screen === 'title' || screen === 'creator' || screen === 'exit'
        ? 'title'
        : screen === 'paused'
          ? 'paused'
          : 'playing';
    document.documentElement.dir = isRtl(settings.language) ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
  }, [screen, settings.language]);

  // Apply UI Theme variables whenever settings.uiTheme changes
  useEffect(() => {
    applyUiThemeVariables(settings.uiTheme);
  }, [settings.uiTheme]);

  // Apply audio settings & weather ambience
  useEffect(() => {
    soundEngine.applySettings(settings);
    if (screen === 'exit') {
      soundEngine.stopAll();
      return;
    }
    if (screen === 'title') {
      if (activeYtVideo && ytIsPlaying) {
        soundEngine.stopMusic();
      } else {
        soundEngine.startMusic(0);
      }
      soundEngine.setWeatherAmbience('clear');
    } else if (screen === 'playing') {
      soundEngine.setWeatherAmbience(save.weather);
    }
  }, [settings, screen, save.weather, activeYtVideo, ytIsPlaying]);

  // Track persistent YouTube player overlay slot bounds cleanly while YouTube window is visible
  useEffect(() => {
    if (!ytSlotEl || screen !== 'playing' || !seatedAtPc || trayMinimized) {
      setYtSlotRect(null);
      return;
    }

    let rafId = 0;
    const syncRect = () => {
      if (!ytSlotEl.isConnected) {
        setYtSlotRect(null);
        return;
      }
      const r = ytSlotEl.getBoundingClientRect();
      if (r.width <= 12 || r.height <= 12) {
        setYtSlotRect(null);
        return;
      }
      setYtSlotRect((prev) => {
        const next = {
          left: Math.round(r.left),
          top: Math.round(r.top),
          width: Math.round(r.width),
          height: Math.round(r.height),
        };
        if (
          prev &&
          prev.left === next.left &&
          prev.top === next.top &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
    };

    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncRect);
    };

    syncRect();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null;
    ro?.observe(ytSlotEl);
    window.addEventListener('resize', scheduleSync);
    window.addEventListener('scroll', scheduleSync, true);
    const interval = window.setInterval(syncRect, 180);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('scroll', scheduleSync, true);
      window.clearInterval(interval);
    };
  }, [ytSlotEl, screen, seatedAtPc, trayMinimized]);

  // Mount Three.js First-Person World ONCE
  const onInteractRef = useRef<(h: InteractableHint) => void>(() => {});

  useEffect(() => {
    if (!mountRef.current) return;
    const ctrl = new GameWorldController({
      container: mountRef.current,
      mode: isAutostart ? 'play' : 'menu',
      zone: save.zone,
      equipped: save.equipped,
      character: save.character,
      settings,
      minuteOfDay: save.minuteOfDay,
      weather: save.weather,
      seatedAtPc: false,
      savedTransforms: save.apartmentTransforms,
      onHintChange: (next) => setHint(next),
      onNearbyActionsChange: (actions) => setNearbyActions(actions),
      onInteract: (h) => onInteractRef.current(h),
      onPlacedItemsChange: (items) => setSave((prev) => ({ ...prev, placedItems: items })),
      onFurnitureStateChange: (status) => setFurnitureStatus(status),
      onApartmentTransformsChange: (transforms) =>
        setSave((prev) => ({ ...prev, apartmentTransforms: transforms })),
    });
    worldRef.current = ctrl;
    return () => {
      ctrl.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync changes to 3D world controller
  useEffect(() => {
    const w = worldRef.current;
    if (!w) return;
    w.setMode(screen === 'playing' || screen === 'paused' ? 'play' : 'menu');
    w.setZone(save.zone);
    w.setSeatedAtPc(seatedAtPc);
    w.applyUpgrades(save.equipped);
    w.applyCharacterHands(save.character);
    w.setSettings(settings);
    w.setTimeAndWeather(save.minuteOfDay, save.weather);
    const hasArrived = (save.pendingDeliveries ?? []).some((d) => d.status === 'arrived');
    w.setDeliveryBoxState(hasArrived, Boolean(unboxingDelivery));
    w.applyDeskRotations(save.deskRotations ?? {});
    w.setCompanionState(save.companion ?? null);
    w.setCameraMode(save.cameraMode ?? 'fpp');
    w.applyPlacedItems(save.placedItems ?? []);
  }, [screen, save.zone, seatedAtPc, save.equipped, save.character, settings, save.minuteOfDay, save.weather, save.pendingDeliveries, unboxingDelivery, save.deskRotations, save.companion, save.cameraMode, save.placedItems]);

  const toggleCameraMode = useCallback(() => {
    setSave((prev) => {
      const cur: CameraMode = prev.cameraMode ?? 'fpp';
      const next: CameraMode = cur === 'fpp' ? 'tpp' : cur === 'tpp' ? 'free' : 'fpp';
      showToast(
        next === 'fpp'
          ? (settings.language === 'ar' ? 'منظور الشخص الأول (FPP)' : 'Camera: First-Person (FPP)')
          : next === 'tpp'
            ? (settings.language === 'ar' ? 'منظور الشخص الثالث (TPP)' : 'Camera: Third-Person (TPP)')
            : (settings.language === 'ar' ? 'كاميرا حرة (Free)' : 'Camera: Free Orbit'),
      );
      return { ...prev, cameraMode: next };
    });
  }, [settings.language, showToast]);

  // Toggle camera mode with custom keybinding (default V)
  useEffect(() => {
    if (screen !== 'playing' || seatedAtPc) return;
    const camKey = settings.keyBindings?.cameraToggle ?? DEFAULT_KEY_BINDINGS.cameraToggle;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== camKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      toggleCameraMode();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, seatedAtPc, settings.keyBindings?.cameraToggle, toggleCameraMode]);

  // Lightweight live WebGL stats polling + subtle PC fan hum when seated
  useEffect(() => {
    soundEngine.setPcFanActive(seatedAtPc && screen === 'playing');
    if (!seatedAtPc || screen !== 'playing') return;
    const id = window.setInterval(() => {
      if (worldRef.current) setPerfStats(worldRef.current.getPerformanceStats());
    }, 1000);
    return () => {
      window.clearInterval(id);
      soundEngine.setPcFanActive(false);
    };
  }, [seatedAtPc, screen]);

  // Proactive delayed AI friends messaging (respects EN/AR strictly, gentle cadence)
  const proactiveIdxRef = useRef(0);
  useEffect(() => {
    if (screen !== 'playing') return;
    const timer = window.setInterval(() => {
      setSave((prev) => {
        const friends = prev.aiFriendsState ?? [];
        if (friends.length === 0) return prev;
        const fr = friends[proactiveIdxRef.current % friends.length];
        proactiveIdxRef.current += 1;
        const text = generateProactiveFriendMessage({
          friendName: prev.settings.language === 'ar' ? fr.nameAr : fr.name,
          lang: prev.settings.language,
          subscribers: prev.channel.subscribers,
          videosCount: prev.channel.videos.length,
          installedGamesCount: prev.installedGameIds.length,
          seed: proactiveIdxRef.current + prev.day,
        });
        soundEngine.playMessagePing();
        const msgTime = formatTime(prev.minuteOfDay);
        const existingThread = prev.threads[0];
        const nextThreads = existingThread
          ? prev.threads.map((th, i) =>
              i === 0
                ? {
                    ...th,
                    unread: th.unread + 1,
                    messages: [
                      ...th.messages,
                      {
                        id: `pro_${Date.now()}`,
                        senderId: fr.id,
                        senderName: prev.settings.language === 'ar' ? fr.nameAr : fr.name,
                        text,
                        timestamp: msgTime,
                        type: 'text' as const,
                      },
                    ],
                  }
                : th,
            )
          : prev.threads;
        return {
          ...prev,
          threads: nextThreads,
          osNotifications: [
            {
              id: `notif_pro_${Date.now()}`,
              title: prev.settings.language === 'ar' ? `رسالة من ${fr.nameAr}` : `Message from ${fr.name}`,
              body: text,
              time: msgTime,
              read: false,
              appId: 'messages',
              kind: 'message',
            },
            ...(prev.osNotifications ?? []).slice(0, 14),
          ],
        };
      });
    }, 95000);
    return () => window.clearInterval(timer);
  }, [screen]);

  // Keyboard shortcuts (Esc/custom Pause, Tab/custom Phone, Enter/Space Title start)
  useEffect(() => {
    const phoneKey = settings.keyBindings?.phone ?? DEFAULT_KEY_BINDINGS.phone;
    const pauseKey = settings.keyBindings?.pause ?? DEFAULT_KEY_BINDINGS.pause;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        setScreen('creator');
        return;
      }
      if (screen === 'playing' && e.code === phoneKey) {
        e.preventDefault();
        setPhoneOpen((v) => !v);
        return;
      }
      if ((screen === 'playing' || screen === 'paused') && (e.code === 'Escape' || e.code === 'KeyP' || e.code === pauseKey)) {
        if (immersiveFullscreen && e.code === 'Escape') {
          void toggleFullscreen();
          return;
        }
        if (seatedAtPc && e.code === 'Escape') {
          setSeatedAtPc(false);
          return;
        }
        setScreen((s) => (s === 'paused' ? 'playing' : 'paused'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, seatedAtPc, immersiveFullscreen, toggleFullscreen, settings.keyBindings?.phone, settings.keyBindings?.pause]);

  const commitSave = useCallback((updater: (prev: GameSaveData) => GameSaveData) => {
    setSave((prev) => {
      const raw = updater(prev);
      const missions = updateMissionProgress(raw.missions, raw);
      const fameLevel = computeFameLevel(raw.channel.subscribers);
      const next: GameSaveData = {
        ...raw,
        missions,
        channel: { ...raw.channel, fameLevel },
      };
      return next;
    });
  }, []);

  const handleSaveNow = useCallback(() => {
    const playerPos = worldRef.current?.getPlayerTransform() ?? save.playerPos;
    const payload: GameSaveData = { ...save, settings, playerPos };
    const ok = persistSaveToStorage(payload);
    existingSaveRef.current = payload;
    if (ok) {
      soundEngine.playNotification();
      showToast(t(settings.language, 'savedToast'));
    }
  }, [save, settings, showToast]);

  // Passive life simulation clock (time, needs, scheduled videos, weather, daily economy rollover)
  useEffect(() => {
    if (screen !== 'playing') return;
    const timer = window.setInterval(() => {
      commitSave((prev) => {
        const nextMin = prev.minuteOfDay + 2;
        const rolledDay = nextMin >= 1440;
        const day = rolledDay ? prev.day + 1 : prev.day;
        const minuteOfDay = nextMin % 1440;
        const weather = rolledDay
          ? (['clear', 'clear', 'cloudy', 'fog', 'rain'] as const)[day % 5]
          : prev.weather;
        const needs = decayNeeds(prev.needs, 2, prev.equipped.chair === 'chair_gaming');
        if (!rolledDay) {
          return { ...prev, day, minuteOfDay, weather, needs };
        }
        const nextBank = applyDailyBankInterest(prev.bank ?? createInitialBankState(), day);
        const billed = maybeIssueRecurringBills(
          prev.utilityBills ?? [],
          day,
          prev.lastBilledDay ?? prev.day,
          computePcTier(prev.equipped),
        );
        return {
          ...prev,
          day,
          minuteOfDay,
          weather,
          needs,
          bank: nextBank,
          utilityBills: billed.bills,
          lastBilledDay: billed.lastBilledDay,
          trendingTopics: generateTrendingTopics(day),
          competitors: advanceCompetitorsDaily(prev.competitors ?? []),
        };
      });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [screen, commitSave]);

  // 1-second Amazon 10s delivery countdown ticker
  useEffect(() => {
    if (screen !== 'playing') return;
    const hasDelivering = (save.pendingDeliveries ?? []).some((d) => d.status === 'delivering');
    if (!hasDelivering) return;
    const timer = window.setInterval(() => {
      setSave((prev) => {
        const nextDeliveries = tickDeliveries(prev.pendingDeliveries ?? [], 1);
        const justArrived = nextDeliveries.find(
          (d, i) => d.status === 'arrived' && prev.pendingDeliveries?.[i]?.status === 'delivering',
        );
        if (justArrived) {
          soundEngine.playNotification();
          showToast(
            settings.language === 'ar'
              ? `وصل طلب أمازون عند باب الشقة: ${justArrived.itemName}`
              : `Amazon package arrived at your front door: ${justArrived.itemName}`,
          );
          return {
            ...prev,
            pendingDeliveries: nextDeliveries,
            osNotifications: [
              {
                id: `notif_del_${Date.now()}`,
                title: settings.language === 'ar' ? 'وصل الطلب!' : 'Delivery Arrived!',
                body: justArrived.itemName,
                appId: 'amazon',
                time: formatTime(prev.minuteOfDay),
                read: false,
              },
              ...(prev.osNotifications ?? []).slice(0, 14),
            ],
          };
        }
        return { ...prev, pendingDeliveries: nextDeliveries };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, save.pendingDeliveries, settings.language, showToast]);

  // 1-second Game Store active downloads ticker
  useEffect(() => {
    if (screen !== 'playing') return;
    const active = save.activeDownloads ?? [];
    if (!active.some((d) => !d.paused)) return;
    const timer = window.setInterval(() => {
      setSave((prev) => {
        const list = prev.activeDownloads ?? [];
        if (list.length === 0) return prev;
        const completedIds: string[] = [];
        const remaining: typeof list = [];
        for (const item of list) {
          if (item.paused) {
            remaining.push(item);
            continue;
          }
          const game = MAHDI_GAMES.find((g) => g.id === item.gameId);
          const sizeGb = Math.max(2, game?.sizeGb ?? 12);
          const stepPct = Math.max(7, Math.min(28, (item.speedMbps / sizeGb) * 1.4));
          const nextProg = Math.min(100, item.progress + stepPct);
          if (nextProg >= 100) {
            completedIds.push(item.gameId);
          } else {
            remaining.push({ ...item, progress: Number(nextProg.toFixed(1)) });
          }
        }
        if (completedIds.length === 0) {
          return { ...prev, activeDownloads: remaining };
        }
        const nextInstalled = Array.from(new Set([...prev.installedGameIds, ...completedIds]));
        const firstGame = MAHDI_GAMES.find((g) => g.id === completedIds[0]);
        const titleStr = firstGame
          ? (settings.language === 'ar' ? firstGame.titleAr : firstGame.title)
          : completedIds[0];
        soundEngine.playNotification();
        showToast(
          settings.language === 'ar'
            ? `اكتمل تثبيت ${titleStr}! جاهزة للعب.`
            : `${titleStr} finished installing! Ready to play.`,
        );
        return {
          ...prev,
          activeDownloads: remaining,
          installedGameIds: nextInstalled,
          osNotifications: [
            {
              id: `notif_dl_${Date.now()}`,
              title: settings.language === 'ar' ? 'اكتمل التحميل' : 'Download Complete',
              body: titleStr,
              time: formatTime(prev.minuteOfDay),
              read: false,
              appId: 'gamestore',
              kind: 'download',
            },
            ...(prev.osNotifications ?? []).slice(0, 14),
          ],
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, save.activeDownloads, settings.language, showToast]);

  // Active LIVE stream loop: TRUE background streaming continues when LIVE window closes or player leaves Windows!
  useEffect(() => {
    if (!live.active || screen !== 'playing') return;
    const interval = live.config.slowMode ? 3200 : 1700;
    const timer = window.setInterval(() => {
      liveTickRef.current += 1;
      const idx = liveTickRef.current;
      const line = live.config.chatEnabled
        ? generateLiveChatLine({
            eventType: 'general',
            tickIndex: idx,
            modIds: save.modIds,
            bannedIds: save.bannedIds,
            wordFilter: live.config.wordFilter,
            gameTitle: live.config.game,
            lang: settings.language,
          })
        : null;

      const qualityBoost = computeSetupQuality(save.equipped) / 60;
      const viewerDelta = Math.round((Math.random() - 0.32) * 8 + qualityBoost * 2);
      const giftEarn = line?.giftAmount ?? 0;
      const subGain = idx % 4 === 0 ? 1 : 0;
      const shareGain = idx % 3 === 0 ? 1 : 0;

      setLive((prev) => {
        if (!prev.active) return prev;
        const viewers = Math.max(8, prev.viewers + viewerDelta);
        return {
          ...prev,
          durationSec: prev.durationSec + interval / 1000,
          elapsedSec: prev.elapsedSec + Math.round(interval / 1000),
          viewers,
          peakViewers: Math.max(prev.peakViewers, viewers),
          likes: prev.likes + Math.floor(Math.random() * 6) + 1,
          shares: (prev.shares ?? 0) + shareGain,
          newSubs: prev.newSubs + subGain,
          giftsReceived: prev.giftsReceived + (giftEarn > 0 ? 1 : 0),
          earnings: prev.earnings + giftEarn + (viewers * 0.02),
          chatLines: line ? [...prev.chatLines.slice(-45), line] : prev.chatLines,
        };
      });

      if (giftEarn > 0 || subGain > 0) {
        commitSave((prev) => ({
          ...prev,
          cash: prev.cash + giftEarn,
          channel: { ...prev.channel, subscribers: prev.channel.subscribers + subGain },
        }));
      }
    }, interval);
    return () => window.clearInterval(timer);
  }, [live.active, live.config.chatEnabled, live.config.slowMode, live.config.wordFilter, live.config.game, screen, save.modIds, save.bannedIds, save.equipped, settings.language, commitSave]);

  const handleAction = useCallback((action: InteractableHint['action'], hint?: InteractableHint) => {
    soundEngine.playClick();
    switch (action) {
      case 'pc':
        soundEngine.playChairCreak();
        setPhoneOpen(false);
        setInitialOsApp(null);
        setSeatedAtPc(true);
        break;
      case 'desk_drawer': {
        soundEngine.playDrawer();
        const opened = worldRef.current?.toggleDeskDrawer() ?? false;
        showToast(
          opened
            ? (settings.language === 'ar' ? 'تم فتح درج المكتب (ذاكرة USB ومفكرة)' : 'Opened desk drawer (USB drive & notepad)')
            : (settings.language === 'ar' ? 'تم إغلاق درج المكتب' : 'Closed desk drawer'),
        );
        break;
      }
      case 'store':
      case 'furniture_store':
        soundEngine.playChairCreak();
        setPhoneOpen(false);
        setSave((prev) => ({ ...prev, zone: 'apartment' }));
        setInitialOsApp('amazon');
        setOsOpenNonce((n) => n + 1);
        setSeatedAtPc(true);
        showToast(
          settings.language === 'ar'
            ? 'تم فتح متجر الأثاث والمعدات'
            : 'Opened Furniture & Electronics Catalog',
        );
        break;
      case 'supermarket':
        soundEngine.playDoor();
        setSupermarketOpen(true);
        break;
      case 'npc_talk': {
        const meta = hint?.npcMeta ?? { name: 'Creator Neighbor', role: 'neighbor' as const, color: '#0ea5e9' };
        const diag = generateNpcStreetDialogue({
          name: meta.name,
          role: meta.role,
          hour: Math.floor((save.minuteOfDay % 1440) / 60),
          weather: save.weather,
          subscribers: save.channel.subscribers,
          fameLevel: save.channel.fameLevel,
          lang: settings.language,
        });
        soundEngine.playNpcGreet();
        setNpcDialogue({ ...meta, ...diag });
        commitSave((prev) => ({
          ...prev,
          needs: { ...prev.needs, mood: Math.min(100, prev.needs.mood + diag.bonusMood) },
          channel: { ...prev.channel, subscribers: prev.channel.subscribers + diag.bonusSubs },
        }));
        break;
      }
      case 'bed':
        soundEngine.playSleep();
        worldRef.current?.triggerActivityAnimation('sleep', 750);
        setSleepFade(1);
        window.setTimeout(() => {
          commitSave((prev) => {
            const nextDay = prev.day + 1;
            const nextBank = applyDailyBankInterest(prev.bank ?? createInitialBankState(), nextDay);
            const billed = maybeIssueRecurringBills(
              prev.utilityBills ?? [],
              nextDay,
              prev.lastBilledDay ?? prev.day,
              computePcTier(prev.equipped),
            );
            const next: GameSaveData = {
              ...prev,
              day: nextDay,
              minuteOfDay: 8 * 60,
              weather: (['clear', 'cloudy', 'rain', 'clear'] as const)[nextDay % 4],
              needs: applyDailyAction(prev.needs, 'sleep'),
              bank: nextBank,
              utilityBills: billed.bills,
              lastBilledDay: billed.lastBilledDay,
              trendingTopics: generateTrendingTopics(nextDay),
              competitors: advanceCompetitorsDaily(prev.competitors ?? []),
              playerPos: worldRef.current?.getPlayerTransform() ?? prev.playerPos,
            };
            persistSaveToStorage({ ...next, settings });
            existingSaveRef.current = next;
            return next;
          });
          setSleepFade(0);
          showToast(t(settings.language, 'autoSaveSleep'));
          // Occasional morning random event
          if (save.day >= 1) {
            setActiveEvent(pickRandomEvent(save.day + 1, save.channel.subscribers));
          }
        }, 650);
        break;
      case 'sit_bed':
        worldRef.current?.triggerActivityAnimation('sit', 2200);
        commitSave((prev) => ({ ...prev, needs: applyDailyAction(prev.needs, 'sit_bed') }));
        showToast(settings.language === 'ar' ? 'استرحت على السرير (+طاقة، +سعادة)' : 'Rested on the bed (+Energy, +Happiness)');
        break;
      case 'pc_panel': {
        const opened = worldRef.current?.togglePcPanel() ?? false;
        showToast(
          opened
            ? (settings.language === 'ar' ? 'تم فتح اللوح الزجاجي للحاسوب' : 'Opened PC tempered glass panel')
            : (settings.language === 'ar' ? 'تم إغلاق اللوح الزجاجي للحاسوب' : 'Closed PC tempered glass panel'),
        );
        break;
      }
      case 'fridge':
        worldRef.current?.toggleFridgeDoor(true);
        setFoodMenuOpen(true);
        break;
      case 'prepare_food':
      case 'eat_food':
        worldRef.current?.triggerActivityAnimation('eat', 1800);
        commitSave((prev) => ({ ...prev, needs: applyDailyAction(prev.needs, action) }));
        showToast(
          action === 'prepare_food'
            ? (settings.language === 'ar' ? 'حضرت وجبة ساخنة! (+جوع، +طاقة)' : 'Cooked a fresh meal! (+Hunger, +Energy)')
            : (settings.language === 'ar' ? 'تناولت وجبة شهية! (+جوع، +سعادة)' : 'Enjoyed a meal! (+Hunger, +Happiness)'),
        );
        break;
      case 'kitchen_cabinet': {
        const opened = worldRef.current?.toggleKitchenCabinet() ?? false;
        showToast(
          opened
            ? (settings.language === 'ar' ? 'تم فتح خزانة المطبخ' : 'Opened kitchen cabinet')
            : (settings.language === 'ar' ? 'تم إغلاق خزانة المطبخ' : 'Closed kitchen cabinet'),
        );
        break;
      }
      case 'faucet': {
        const on = worldRef.current?.toggleKitchenFaucet() ?? false;
        showToast(
          on
            ? (settings.language === 'ar' ? 'صنبور المطبخ قيد التشغيل' : 'Kitchen faucet running')
            : (settings.language === 'ar' ? 'تم إغلاق صنبور المطبخ' : 'Kitchen faucet off'),
        );
        break;
      }
      case 'delivery': {
        const arrived = (save.pendingDeliveries ?? []).find((d) => d.status === 'arrived');
        if (arrived) {
          soundEngine.playNotification();
          setUnboxingDelivery(arrived);
        }
        break;
      }
      case 'water':
      case 'water_fill': {
        worldRef.current?.triggerActivityAnimation('drink', 1500);
        commitSave((prev) => {
          const cur = prev.waterBottleLevel ?? 1;
          const next = cur <= 0.14 ? 1 : Math.max(0.08, Number((cur - 0.12).toFixed(2)));
          worldRef.current?.triggerWaterFill(next);
          return {
            ...prev,
            waterBottleLevel: next,
            needs: applyDailyAction(prev.needs, 'drink'),
          };
        });
        showToast(settings.language === 'ar' ? 'ملأت كوباً وشربت ماءً بارداً! +عطش' : 'Filled a glass at the cooler (+Thirst)');
        break;
      }
      case 'shower': {
        worldRef.current?.triggerActivityAnimation('wash', 2400);
        const spraying = worldRef.current?.toggleShowerSpray(true);
        commitSave((prev) => ({ ...prev, needs: applyDailyAction(prev.needs, 'shower') }));
        if (spraying) {
          window.setTimeout(() => worldRef.current?.toggleShowerSpray(false), 3200);
        }
        showToast(settings.language === 'ar' ? 'استحممت وانتعشت! +نظافة' : 'Shower complete (+Hygiene)');
        break;
      }
      case 'wash_hands':
        worldRef.current?.triggerActivityAnimation('wash', 1600);
        commitSave((prev) => ({ ...prev, needs: applyDailyAction(prev.needs, 'wash_hands') }));
        showToast(settings.language === 'ar' ? 'غسلت يديك (+نظافة، +صحة)' : 'Washed hands (+Hygiene, +Health)');
        break;
      case 'toilet':
        commitSave((prev) => ({ ...prev, needs: { ...prev.needs, hygiene: Math.min(100, prev.needs.hygiene + 8), mood: Math.min(100, prev.needs.mood + 4) } }));
        showToast(settings.language === 'ar' ? 'تم استخدام الحمام (+نظافة)' : 'Freshened up in bathroom (+Hygiene)');
        break;
      case 'door_city':
        soundEngine.playDoor();
        worldRef.current?.toggleApartmentDoor(true);
        window.setTimeout(() => worldRef.current?.toggleApartmentDoor(false), 600);
        commitSave((prev) => ({ ...prev, zone: 'city', playerPos: worldRef.current?.getPlayerTransform() ?? prev.playerPos }));
        showToast(settings.language === 'ar' ? 'خرجت إلى شارع المدينة' : 'Entered Open City Street');
        break;
      case 'door_home':
        soundEngine.playDoor();
        worldRef.current?.toggleApartmentDoor(true);
        window.setTimeout(() => worldRef.current?.toggleApartmentDoor(false), 600);
        commitSave((prev) => ({ ...prev, zone: 'apartment', playerPos: worldRef.current?.getPlayerTransform() ?? prev.playerPos }));
        showToast(settings.language === 'ar' ? 'عدت إلى شقتك' : 'Returned to Apartment');
        break;
      case 'restaurant':
        if (save.cash < 25) {
          soundEngine.playErrorBuzz();
          showToast(settings.language === 'ar' ? 'تحتاج $25 لوجبة المطعم' : 'Need $25 for a restaurant meal');
          return;
        }
        soundEngine.playCashRegister();
        worldRef.current?.triggerActivityAnimation('eat', 2000);
        commitSave((prev) => ({
          ...prev,
          cash: prev.cash - 25,
          needs: applyDailyAction(prev.needs, 'restaurant'),
          bank: appendLedger(prev.bank ?? createInitialBankState(), {
            day: prev.day,
            time: formatTime(prev.minuteOfDay),
            label: 'Restaurant Meal',
            labelAr: 'وجبة في المطعم',
            amount: -25,
            category: 'grocery',
          }),
        }));
        showToast(settings.language === 'ar' ? 'وجبة رائعة في المطعم! (-$25)' : 'Enjoyed a restaurant meal! (-$25)');
        break;
      case 'enter_pool':
        worldRef.current?.enterPool();
        showToast(settings.language === 'ar' ? 'دخلت المسبح! اسبح لرفع الصحة والسعادة.' : 'Entered pool! Swim to boost Health & Happiness.');
        break;
      case 'exit_pool':
        worldRef.current?.exitPool();
        showToast(settings.language === 'ar' ? 'خرجت من المسبح' : 'Stepped out of the pool');
        break;
      case 'swim_pool':
      case 'pool':
        worldRef.current?.enterPool();
        worldRef.current?.triggerActivityAnimation('swim', 2200);
        commitSave((prev) => ({ ...prev, needs: applyDailyAction(prev.needs, 'swim') }));
        showToast(settings.language === 'ar' ? 'سباحة منعشة! (+صحة، +سعادة)' : 'Great swim! (+Health, +Happiness)');
        break;
    }
  }, [commitSave, save.cash, save.day, save.minuteOfDay, save.weather, save.channel.subscribers, save.channel.fameLevel, save.pendingDeliveries, settings, showToast]);

  onInteractRef.current = (h) => handleAction(h.action, h);

  const handleUpdateSettings = (next: GameSettings) => {
    const clamped = clampSettingsToHardware(next, getCachedHardwareCapabilities());
    setSettings(clamped);
    persistSettingsPreference(clamped);
    setSave((prev) => {
      const updated = { ...prev, settings: clamped };
      if (existingSaveRef.current) {
        persistSaveToStorage(updated);
        existingSaveRef.current = updated;
      }
      return updated;
    });
  };

  const handleCompleteShutdown = useCallback(() => {
    ytStageRef.current?.stopAndDestroy();
    setActiveYtVideo(null);
    setYtIsPlaying(false);
    setYtSlotEl(null);
    setYtSlotRect(null);
    soundEngine.stopAll();
    setTrayMinimized(false);
    setTrayMenuOpen(false);
    setSeatedAtPc(false);
    setPhoneOpen(false);
    setImmersiveFullscreen(false);
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    setSave((prev) => {
      const updated = { ...prev, settings };
      persistSaveToStorage(updated);
      existingSaveRef.current = updated;
      return updated;
    });
    setScreen('exit');
  }, [settings]);

  const handleAppCloseRequest = useCallback(() => {
    const behavior = settings.closeBehavior ?? 'minimize_to_tray';
    if (behavior === 'exit_app') {
      handleCompleteShutdown();
      return;
    }
    setImmersiveFullscreen(false);
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    setTrayMenuOpen(false);
    setTrayMinimized(true);
    showToast(
      settings.language === 'ar'
        ? 'تم التصغير إلى شريط النظام (الصوت مستمر في الخلفية)'
        : 'Minimized to System Tray (Audio continues playing)',
    );
  }, [settings.closeBehavior, settings.language, handleCompleteShutdown, showToast]);

  const handleRestoreFromTray = useCallback(() => {
    setTrayMinimized(false);
    setTrayMenuOpen(false);
    if (screen === 'exit') {
      setScreen('title');
    }
  }, [screen]);

  const handleShowYouTubeFromTray = useCallback(() => {
    setTrayMinimized(false);
    setTrayMenuOpen(false);
    soundEngine.stopMusic();
    if (screen === 'title' || screen === 'exit' || screen === 'creator') {
      const loaded = loadSaveFromStorage();
      if (loaded) {
        setSave(loaded);
        setSettings(loaded.settings);
        worldRef.current?.applySavedTransforms(loaded.apartmentTransforms);
      }
      setScreen('playing');
    } else if (screen === 'paused') {
      setScreen('playing');
    }
    setPhoneOpen(false);
    setInitialOsApp('youtube');
    setInitialYouTubeTab('real_yt');
    setOsOpenNonce((n) => n + 1);
    setYtTabNonce((n) => n + 1);
    setSeatedAtPc(true);
  }, [screen]);

  const handleToggleYtPlayback = useCallback(() => {
    if (!activeYtVideo) return;
    ytStageRef.current?.togglePlayPause();
  }, [activeYtVideo]);

  const handleConfirmCreator = (char: CharacterCustomization, roster?: CharacterCustomization[]) => {
    if (editingCharacter) {
      commitSave((prev) => ({
        ...prev,
        character: char,
        savedCharacters: roster ?? prev.savedCharacters,
        activeCharacterId: char.id,
      }));
      worldRef.current?.applyCharacterHands(char);
      setEditingCharacter(false);
      setScreen('playing');
      showToast(settings.language === 'ar' ? 'تم حفظ مظهر شخصيتك!' : 'Character appearance saved!');
      return;
    }
    const fresh = createNewGameSave(char, settings);
    if (roster && roster.length > 0) {
      fresh.savedCharacters = roster;
      fresh.activeCharacterId = char.id;
    }
    setSave(fresh);
    persistSaveToStorage(fresh);
    existingSaveRef.current = fresh;
    soundEngine.stopMusic();
    setSeatedAtPc(false);
    setPhoneOpen(false);
    setScreen('playing');
  };

  const handleContinue = () => {
    const loaded = loadSaveFromStorage();
    if (!loaded) return;
    setSave(loaded);
    setSettings(loaded.settings);
    worldRef.current?.applySavedTransforms(loaded.apartmentTransforms);
    if (loaded.playerPos) {
      const pos = loaded.playerPos;
      window.setTimeout(() => worldRef.current?.setPlayerTransform(pos), 120);
    }
    soundEngine.stopMusic();
    setScreen('playing');
  };

  const fetchContextualSocialReply = useCallback(
    async (params: {
      senderName: string;
      platform: 'instagram' | 'tiktok' | 'friends' | 'group';
      message: string;
      history?: string[];
      playerName: string;
      subscribers: number;
    }): Promise<string> => {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 4500);
        const resp = await fetch('/api/ai/social-reply', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName: params.senderName,
            platform: params.platform,
            lang: settings.language,
            message: params.message,
            history: params.history,
            playerName: params.playerName,
            subscribers: params.subscribers,
          }),
        }).finally(() => window.clearTimeout(timer));
        if (resp.ok) {
          const json = (await resp.json()) as { reply?: string };
          if (json.reply?.trim()) return json.reply.trim();
        }
      } catch {
        // Fallback to contextual offline generator
      }
      return generateContextualSocialReply({
        senderName: params.senderName,
        userMessage: params.message,
        recentHistory: params.history,
        platform: params.platform,
        lang: settings.language,
        playerName: params.playerName,
        subscribers: params.subscribers,
      });
    },
    [settings.language],
  );

  const handleAcceptFriendRequest = useCallback(
    (requestId: string) => {
      soundEngine.playNotification();
      commitSave((prev) => {
        const res = acceptFriendRequestState(
          prev.friendsList ?? [],
          prev.friendRequests ?? [],
          prev.threads,
          requestId,
          settings.language,
        );
        return {
          ...prev,
          friendsList: res.friendsList,
          friendRequests: res.friendRequests,
          threads: res.threads,
        };
      });
      showToast(settings.language === 'ar' ? 'تم قبول طلب الصداقة!' : 'Friend request accepted!');
    },
    [commitSave, settings.language, showToast],
  );

  const handleDeclineFriendRequest = useCallback(
    (requestId: string) => {
      commitSave((prev) => ({
        ...prev,
        friendRequests: (prev.friendRequests ?? []).map((r) =>
          r.id === requestId ? { ...r, status: 'declined' as const } : r,
        ),
      }));
    },
    [commitSave],
  );

  const handleAddFriend = useCallback(
    (friendId: string) => {
      soundEngine.playNotification();
      commitSave((prev) => {
        const list = prev.friendsList ?? [];
        const target = list.find((f) => f.id === friendId);
        if (!target) return prev;
        const display = settings.language === 'ar' ? target.nameAr : target.name;
        const hasThread = prev.threads.some((th) => !th.isGroup && th.participantIds.includes(friendId));
        const nextThreads = hasThread
          ? prev.threads
          : [
              {
                id: `th_fr_${friendId}`,
                title: `${display} (${target.handle})`,
                isGroup: false,
                participantIds: [friendId],
                archetype: 'friend' as const,
                muted: false,
                blocked: false,
                unread: 1,
                lastSeenLabel: target.online ? (settings.language === 'ar' ? 'متصل الآن' : 'Online now') : '1h ago',
                online: target.online,
                avatarColor: target.avatarColor,
                messages: [
                  {
                    id: `dm_add_${Date.now()}`,
                    senderId: friendId,
                    senderName: display,
                    text:
                      settings.language === 'ar'
                        ? `تمت الإضافة! أهلاً بك ${prev.character.name}، متى نصور تحدي مشترك؟`
                        : `Connected! Hey ${prev.character.name}, let's record a collab soon!`,
                    timestamp: formatTime(prev.minuteOfDay),
                    type: 'text' as const,
                  },
                ],
              },
              ...prev.threads,
            ];
        return {
          ...prev,
          friendsList: list.map((f) => (f.id === friendId ? { ...f, isAdded: true } : f)),
          friendRequests: (prev.friendRequests ?? []).map((r) =>
            r.fromId === friendId ? { ...r, status: 'accepted' as const } : r,
          ),
          threads: nextThreads,
        };
      });
      showToast(settings.language === 'ar' ? 'تمت إضافة الصديق!' : 'Friend added!');
    },
    [commitSave, settings.language, showToast],
  );

  const handleStartFriendDm = useCallback(
    (friendId: string) => {
      commitSave((prev) => {
        const hasThread = prev.threads.some((th) => !th.isGroup && th.participantIds.includes(friendId));
        if (hasThread) return prev;
        const fr = (prev.friendsList ?? []).find((f) => f.id === friendId);
        if (!fr) return prev;
        const display = settings.language === 'ar' ? fr.nameAr : fr.name;
        return {
          ...prev,
          threads: [
            {
              id: `th_fr_${friendId}`,
              title: `${display} (${fr.handle})`,
              isGroup: false,
              participantIds: [friendId],
              archetype: 'friend' as const,
              muted: false,
              blocked: false,
              unread: 0,
              lastSeenLabel: fr.online ? (settings.language === 'ar' ? 'متصل الآن' : 'Online now') : '1h ago',
              online: fr.online,
              avatarColor: fr.avatarColor,
              messages: [
                {
                  id: `dm_hi_${Date.now()}`,
                  senderId: friendId,
                  senderName: display,
                  text:
                    settings.language === 'ar'
                      ? `أهلاً ${prev.character.name}! أخبرني عن آخر فيديو تشتغل عليه.`
                      : `Hey ${prev.character.name}! What are you working on today?`,
                  timestamp: formatTime(prev.minuteOfDay),
                  type: 'text' as const,
                },
              ],
            },
            ...prev.threads,
          ],
        };
      });
    },
    [commitSave, settings.language],
  );

  const handleCreateGroupChat = useCallback(
    (title: string, memberIds: string[]) => {
      soundEngine.playNotification();
      commitSave((prev) => {
        const firstMember = (prev.friendsList ?? []).find((f) => memberIds.includes(f.id));
        const senderDisplay = firstMember
          ? (settings.language === 'ar' ? firstMember.nameAr : firstMember.name)
          : 'Squad';
        return {
          ...prev,
          threads: [
            {
              id: `th_grp_${Date.now()}`,
              title,
              isGroup: true,
              participantIds: memberIds,
              archetype: 'group' as const,
              muted: false,
              blocked: false,
              unread: 0,
              lastSeenLabel: `${memberIds.length} members`,
              online: true,
              avatarColor: '#dc2626',
              messages: [
                {
                  id: `grp_msg_${Date.now()}`,
                  senderId: firstMember?.id ?? 'fr_ali',
                  senderName: senderDisplay,
                  text:
                    settings.language === 'ar'
                      ? `تم إنشاء قروب "${title}"! يلا ننسق بثوثنا وتحدياتنا هنا.`
                      : `Welcome to "${title}"! Let's coordinate streams and collabs here.`,
                  timestamp: formatTime(prev.minuteOfDay),
                  type: 'text' as const,
                },
              ],
            },
            ...prev.threads,
          ],
        };
      });
      showToast(settings.language === 'ar' ? `تم إنشاء القروب "${title}"` : `Created group "${title}"`);
    },
    [commitSave, settings.language, showToast],
  );

  const handleOrderItem = (item: CatalogItem) => {
    const owned = save.ownedItemIds.includes(item.id);
    if (owned) {
      handleEquipOwned(item);
      return;
    }
    if (save.cash < item.price) {
      showToast(settings.language === 'ar' ? 'لا يوجد رصيد كافٍ!' : 'Not enough cash!');
      return;
    }
    if ((save.pendingDeliveries ?? []).some((d) => d.itemId === item.id)) return;
    soundEngine.playCashRegister();
    const label = settings.language === 'ar' ? item.nameAr : item.name;
    commitSave((prev) => ({
      ...prev,
      cash: prev.cash - item.price,
      bank: appendLedger(prev.bank ?? createInitialBankState(), {
        day: prev.day,
        time: formatTime(prev.minuteOfDay),
        label: `Amazon Order: ${item.name}`,
        labelAr: `طلب أمازون: ${item.nameAr}`,
        amount: -item.price,
        category: 'shop',
      }),
      pendingDeliveries: [
        ...(prev.pendingDeliveries ?? []),
        {
          id: `del_${Date.now()}`,
          itemId: item.id,
          itemName: label,
          remainingSec: 10,
          totalSec: 10,
          status: 'delivering',
        },
      ],
    }));
    showToast(
      settings.language === 'ar'
        ? `تم الطلب! سيصل "${label}" خلال 10 ثوانٍ عند الباب.`
        : `Ordered "${label}"! Arriving at your front door in 10s.`,
    );
  };

  const handleEquipOwned = (item: CatalogItem) => {
    commitSave((prev) => ({
      ...prev,
      equipped: { ...prev.equipped, [item.slot]: item.id },
    }));
    showToast(
      settings.language === 'ar'
        ? `تم تركيب ${item.nameAr} في الغرفة!`
        : `Equipped ${item.name} in your 3D room!`,
    );
  };

  const handleCollectDelivery = (delivery: PendingDelivery) => {
    const item = CATALOG_ITEMS.find((c) => c.id === delivery.itemId);
    if (!item) return;
    soundEngine.playCash();
    commitSave((prev) => {
      const nextOwned = prev.ownedItemIds.includes(item.id) ? prev.ownedItemIds : [...prev.ownedItemIds, item.id];
      return {
        ...prev,
        ownedItemIds: nextOwned,
        equipped: { ...prev.equipped, [item.slot]: item.id },
        pendingDeliveries: (prev.pendingDeliveries ?? []).filter((d) => d.id !== delivery.id),
        channel: { ...prev.channel, reputation: Math.min(100, prev.channel.reputation + 2) },
      };
    });
    setUnboxingDelivery(null);
    showToast(
      settings.language === 'ar'
        ? `تم تركيب ${item.nameAr} داخل الغرفة!`
        : `Collected & installed ${item.name} in your 3D room!`,
    );
  };

  const handleUploadVideo = (payload: {
    title: string;
    description: string;
    category: VideoCategory;
    tags: string[];
    thumbnailTheme: number;
    gameTitle: string;
    durationMin: number;
    scheduleDay?: number;
    editedWithCapCut: boolean;
    capCutEffect?: string;
    capCutCaption?: string;
  }) => {
    soundEngine.playKeyTap();
    const quality = Math.min(100, computeSetupQuality(save.equipped) + (payload.editedWithCapCut ? 12 : 0));
    const viralBoost = Math.random() < 0.14;
    const trendingMultiplier = getTrendingMultiplierForCategory(save.trendingTopics, payload.category);
    const proj = payload.scheduleDay
      ? { views: 0, likes: 0, dislikes: 0, revenue: 0, newSubs: 0, retention: 0 }
      : calculateVideoProjection({
          quality,
          subscribers: save.channel.subscribers,
          reputation: save.channel.reputation,
          editedWithCapCut: payload.editedWithCapCut,
          category: payload.category,
          viralBoost,
          trendingMultiplier,
        });
    const vidId = `vid_${Date.now()}`;
    const comments = payload.scheduleDay
      ? []
      : generateCommentsForVideo({
          video: {
            id: vidId,
            title: payload.title,
            gameTitle: payload.gameTitle,
            quality,
            category: payload.category,
            editedWithCapCut: payload.editedWithCapCut,
          },
          subscribers: save.channel.subscribers + proj.newSubs,
          hasGoodMic: save.equipped.mic !== 'mic_none',
          memories: save.characterMemories,
          day: save.day,
          seedOffset: save.channel.videos.length,
          lang: settings.language,
        });

    commitSave((prev) => {
      const video = {
        id: vidId,
        ...payload,
        quality,
        status: (payload.scheduleDay ? 'scheduled' : 'published') as 'scheduled' | 'published',
        scheduledDay: payload.scheduleDay,
        publishedDay: prev.day,
        publishedMinute: prev.minuteOfDay,
        ...proj,
        comments,
        viralBoost,
      };
      const nextSubs = prev.channel.subscribers + proj.newSubs;
      const nextMemories = { ...prev.characterMemories };
      if (comments[0]) {
        nextMemories[comments[0].authorId] = [
          ...(nextMemories[comments[0].authorId] ?? []).slice(-3),
          payload.gameTitle,
        ];
      }
      const nextThreads = !payload.scheduleDay
        ? prev.threads.map((th, idx) =>
            idx === 0
              ? {
                  ...th,
                  unread: th.unread + 1,
                  messages: [
                    ...th.messages,
                    {
                      id: `dyn_up_${Date.now()}`,
                      senderId: 'friend',
                      senderName: th.title.split(' ')[0],
                      text: buildDynamicMessage('upload', settings.language, payload.title),
                      timestamp: formatTime(prev.minuteOfDay),
                      type: 'text' as const,
                    },
                  ],
                }
              : th,
          )
        : prev.threads;
      return {
        ...prev,
        cash: prev.cash + proj.revenue,
        lastUploadDay: prev.day,
        needs: { ...prev.needs, energy: Math.max(5, prev.needs.energy - 10) },
        characterMemories: nextMemories,
        threads: nextThreads,
        bank: proj.revenue > 0
          ? appendLedger(prev.bank ?? createInitialBankState(), {
              day: prev.day,
              time: formatTime(prev.minuteOfDay),
              label: `YouTube Ad Revenue: ${payload.title}`,
              labelAr: `أرباح يوتيوب: ${payload.title}`,
              amount: proj.revenue,
              category: 'youtube',
            })
          : prev.bank,
        channel: {
          ...prev.channel,
          subscribers: nextSubs,
          totalViews: prev.channel.totalViews + proj.views,
          totalRevenue: prev.channel.totalRevenue + proj.revenue,
          reputation: Math.min(100, prev.channel.reputation + (viralBoost ? 5 : 2)),
          videos: [video, ...prev.channel.videos],
        },
      };
    });

    if (!payload.scheduleDay) {
      soundEngine.playCash();
      showToast(`Published! ${formatCompact(proj.views)} views · +$${proj.revenue.toFixed(2)} · +${proj.newSubs} subs`);
    } else {
      showToast(`Scheduled for Day ${payload.scheduleDay}`);
    }
  };

  const unreadMessages = save.threads.reduce((acc, th) => acc + (th.blocked || th.muted ? 0 : th.unread), 0);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated WebGL canvas mount container (never re-created on HUD state changes) */}
      <div ref={mountRef} data-testid="three-canvas-mount" className="fixed inset-0 z-0" />

      {screen === 'title' && (
        <MainMenu
          hasSave={Boolean(existingSaveRef.current)}
          saveSummary={
            existingSaveRef.current
              ? `Day ${existingSaveRef.current.day} · $${Math.round(existingSaveRef.current.cash)} · ${formatCompact(existingSaveRef.current.channel.subscribers)} subs`
              : undefined
          }
          save={existingSaveRef.current ?? save}
          settings={settings}
          isFullscreen={isFullscreen || immersiveFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onCloseWindow={handleAppCloseRequest}
          onNewGame={() => {
            setEditingCharacter(false);
            setScreen('creator');
          }}
          onContinue={handleContinue}
          onOpenApp={(appId) => {
            const loaded = loadSaveFromStorage();
            if (loaded) {
              setSave(loaded);
              setSettings(loaded.settings);
              worldRef.current?.applySavedTransforms(loaded.apartmentTransforms);
            }
            soundEngine.stopMusic();
            setPhoneOpen(false);
            setInitialOsApp(appId);
            setOsOpenNonce((n) => n + 1);
            setSeatedAtPc(true);
            setScreen('playing');
          }}
          onEditCharacter={() => {
            setEditingCharacter(true);
            setScreen('creator');
          }}
          onResetSettings={() => {
            handleUpdateSettings(DEFAULT_SETTINGS);
            showToast(settings.language === 'ar' ? 'تمت استعادة الإعدادات الافتراضية' : 'Default settings restored');
          }}
          onUpdateSettings={handleUpdateSettings}
          onExit={handleCompleteShutdown}
        />
      )}

      {screen === 'creator' && (
        <CharacterCreator
          initial={save.character}
          savedCharacters={save.savedCharacters}
          lang={settings.language}
          editMode={editingCharacter}
          onBack={() => {
            if (editingCharacter) {
              setEditingCharacter(false);
              setScreen('playing');
            } else {
              setScreen('title');
            }
          }}
          onConfirm={handleConfirmCreator}
        />
      )}

      {screen === 'exit' && (
        <div
          data-testid="complete-shutdown-screen"
          className="fixed inset-0 z-40 bg-slate-950/95 flex items-center justify-center p-6"
        >
          <div className="glass-panel rounded-2xl p-8 max-w-md text-center flex flex-col gap-4">
            <h2 className="font-display text-2xl font-bold text-white">{t(settings.language, 'title')}</h2>
            <p className="text-sm text-slate-300">{t(settings.language, 'completeShutdownMessage')}</p>
            <button
              type="button"
              onClick={() => setScreen('title')}
              className="px-5 py-2.5 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm cursor-pointer"
            >
              {t(settings.language, 'returnMenu')}
            </button>
          </div>
        </div>
      )}

      {(screen === 'playing' || screen === 'paused') && (
        <>
          <GameHud
            save={save}
            hint={hint}
            nearbyActions={nearbyActions}
            furnitureStatus={furnitureStatus}
            paused={screen === 'paused'}
            seatedAtPc={seatedAtPc}
            sleepFade={sleepFade}
            toast={toast}
            activeEvent={activeEvent}
            unreadMessages={unreadMessages}
            foodMenuOpen={foodMenuOpen}
            unboxingDelivery={unboxingDelivery}
            immersiveFullscreen={immersiveFullscreen}
            onToggleFullscreen={() => void toggleFullscreen()}
            onCloseWindow={handleAppCloseRequest}
            backgroundYtVideo={activeYtVideo}
            backgroundYtPlaying={ytIsPlaying}
            onOpenTrayMenu={() => setTrayMenuOpen((v) => !v)}
            onInteract={handleAction}
            onJump={() => worldRef.current?.triggerJump()}
            onToggleFurnitureMode={() => {
              if (save.zone !== 'apartment') return;
              worldRef.current?.toggleFurnitureMode();
            }}
            onRotateCarried={(deg) => worldRef.current?.rotateCarried(deg)}
            onPlaceCarried={(throwSpeed = 0) => worldRef.current?.placeCarried(throwSpeed)}
            onCancelCarried={() => worldRef.current?.cancelCarried()}
            onSetTransformMode={(mode: TransformAxisMode) => worldRef.current?.setFurnitureTransformMode(mode)}
            onUndoFurniture={() => {
              if (worldRef.current?.undoFurnitureEdit()) {
                showToast(settings.language === 'ar' ? 'تم التراجع عن التعديل' : 'Undid furniture edit');
              }
            }}
            onRedoFurniture={() => {
              if (worldRef.current?.redoFurnitureEdit()) {
                showToast(settings.language === 'ar' ? 'تمت إعادة التعديل' : 'Redid furniture edit');
              }
            }}
            onSaveFurniture={() => {
              const saved = worldRef.current?.saveFurnitureLayout();
              if (saved) {
                persistSaveToStorage({ ...save, apartmentTransforms: saved, settings });
                soundEngine.playNotification();
                showToast(settings.language === 'ar' ? 'تم حفظ تخطيط الغرفة ثلاثي الأبعاد!' : 'Saved 3D room layout!');
              }
            }}
            onRestoreSelectedFurniture={() => {
              if (worldRef.current?.restoreSelectedFurniture()) {
                showToast(settings.language === 'ar' ? 'تمت استعادة العنصر المحدد' : 'Restored selected object');
              }
            }}
            onRestoreAllFurniture={() => {
              if (worldRef.current?.restoreAllFurniture()) {
                showToast(settings.language === 'ar' ? 'تمت استعادة كل الأثاث' : 'Restored all furniture to defaults');
              }
            }}
            onZoomFurniture={(delta) => worldRef.current?.nudgeEditZoom(delta)}
            onToggleCamera={toggleCameraMode}
            onTogglePhone={() => setPhoneOpen((v) => !v)}
            onToggleMute={() => handleUpdateSettings({ ...settings, muted: !settings.muted })}
            onTogglePause={() => setScreen((s) => (s === 'paused' ? 'playing' : 'paused'))}
            onSaveNow={handleSaveNow}
            onEditCharacter={() => {
              setEditingCharacter(true);
              setScreen('creator');
            }}
            onSelectFood={(food: FoodKind) => {
              worldRef.current?.triggerActivityAnimation(food === 'water' || food === 'coffee' || food === 'energy_drink' ? 'drink' : 'eat', 1800);
              commitSave((prev) => ({ ...prev, needs: applyFoodAction(prev.needs, food) }));
              setFoodMenuOpen(false);
              showToast(settings.language === 'ar' ? 'بالعافية! تم تحديث الحالة والسعادة.' : 'Refreshed! Needs & Happiness updated.');
            }}
            onCloseFoodMenu={() => {
              worldRef.current?.toggleFridgeDoor(false);
              setFoodMenuOpen(false);
            }}
            onCollectDelivery={handleCollectDelivery}
            onCloseUnboxing={() => setUnboxingDelivery(null)}
            onQuitToMenu={() => {
              handleSaveNow();
              setSeatedAtPc(false);
              setScreen('title');
            }}
            onResolveEvent={(accept) => {
              if (!activeEvent) return;
              if (accept) {
                commitSave((prev) => ({
                  ...prev,
                  cash: Math.max(0, prev.cash + (activeEvent.rewardCash ?? 0)),
                  sponsorshipsCompleted: prev.sponsorshipsCompleted + (activeEvent.kind === 'sponsor' ? 1 : 0),
                  collabsCompleted: prev.collabsCompleted + (activeEvent.kind === 'collab' ? 1 : 0),
                  channel: {
                    ...prev.channel,
                    subscribers: prev.channel.subscribers + (activeEvent.subsDelta ?? 0),
                    reputation: Math.min(100, Math.max(0, prev.channel.reputation + (activeEvent.reputationDelta ?? 0))),
                  },
                }));
                soundEngine.playCash();
              }
              setActiveEvent(null);
            }}
            onTouchMove={(x, y) => worldRef.current?.setTouchMove(x, y)}
            onTouchLook={(dx, dy) => worldRef.current?.nudgeLook(dx, dy)}
          />

          {seatedAtPc && screen === 'playing' && (
            <DesktopOS
              save={save}
              live={live}
              initialOpenApp={initialOsApp}
              openNonce={osOpenNonce}
              initialYouTubeTab={initialYouTubeTab}
              ytTabNonce={ytTabNonce}
              activeYtVideo={activeYtVideo}
              ytIsPlaying={ytIsPlaying}
              ytDurationMap={ytDurationMap}
              onSelectYtVideo={(video) => {
                setActiveYtVideo(video);
                setYtIsPlaying(true);
              }}
              onToggleYtPlayback={handleToggleYtPlayback}
              onStopYtPlayback={() => {
                ytStageRef.current?.stopAndDestroy();
                setActiveYtVideo(null);
                setYtIsPlaying(false);
                setYtSlotEl(null);
                setYtSlotRect(null);
              }}
              onYtSlotElementChange={setYtSlotEl}
              onYtCatalogLoaded={(videos) => {
                setYtDurationMap((prev) => {
                  const next = { ...prev };
                  let changed = false;
                  for (const v of videos) {
                    if (v.durationSec && !next[v.videoId]) {
                      next[v.videoId] = v.durationSec;
                      changed = true;
                    }
                  }
                  return changed ? next : prev;
                });
              }}
              onCloseWindow={handleAppCloseRequest}
              onOpenTrayMenu={() => setTrayMenuOpen((v) => !v)}
              onStandUp={() => {
                soundEngine.playChairCreak();
                setSeatedAtPc(false);
              }}
              onSeatedLook={(dx, dy) => worldRef.current?.nudgeSeatedLook(dx, dy)}
              onUpdateSettings={handleUpdateSettings}
              onCreateChannel={(name, handle, description, bannerTheme) => {
                commitSave((prev) => ({
                  ...prev,
                  channel: { ...prev.channel, created: true, name, handle, description, bannerTheme },
                }));
                soundEngine.playCash();
                showToast(`Channel "${name}" launched!`);
              }}
              onUploadVideo={handleUploadVideo}
              onPublishScheduled={(videoId) => {
                const target = save.channel.videos.find((v) => v.id === videoId);
                if (!target) return;
                const proj = calculateVideoProjection({
                  quality: target.quality,
                  subscribers: save.channel.subscribers,
                  reputation: save.channel.reputation,
                  editedWithCapCut: target.editedWithCapCut,
                  category: target.category,
                  viralBoost: false,
                });
                const comments = generateCommentsForVideo({
                  video: target,
                  subscribers: save.channel.subscribers + proj.newSubs,
                  hasGoodMic: save.equipped.mic !== 'mic_none',
                  memories: save.characterMemories,
                  day: save.day,
                  lang: settings.language,
                });
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + proj.revenue,
                  channel: {
                    ...prev.channel,
                    subscribers: prev.channel.subscribers + proj.newSubs,
                    totalViews: prev.channel.totalViews + proj.views,
                    totalRevenue: prev.channel.totalRevenue + proj.revenue,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId ? { ...v, ...proj, comments, status: 'published' as const } : v,
                    ),
                  },
                }));
                soundEngine.playCash();
              }}
              onToggleLikeComment={(videoId, commentId) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId
                        ? {
                            ...v,
                            comments: v.comments.map((c) =>
                              c.id === commentId
                                ? { ...c, likedByOwner: !c.likedByOwner, likes: c.likes + (c.likedByOwner ? -1 : 1) }
                                : c,
                            ),
                          }
                        : v,
                    ),
                  },
                }))
              }
              onPinComment={(videoId, commentId) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId
                        ? { ...v, comments: v.comments.map((c) => (c.id === commentId ? { ...c, pinned: !c.pinned } : c)) }
                        : v,
                    ),
                  },
                }))
              }
              onReportComment={(videoId, commentId) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId
                        ? { ...v, comments: v.comments.map((c) => (c.id === commentId ? { ...c, reported: true } : c)) }
                        : v,
                    ),
                  },
                }))
              }
              onDeleteComment={(videoId, commentId) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId ? { ...v, comments: v.comments.filter((c) => c.id !== commentId) } : v,
                    ),
                  },
                }))
              }
              onReplyComment={(videoId, commentId, text) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    videos: prev.channel.videos.map((v) =>
                      v.id === videoId
                        ? {
                            ...v,
                            comments: v.comments.map((c) =>
                              c.id === commentId
                                ? {
                                    ...c,
                                    replies: [
                                      ...c.replies,
                                      {
                                        id: `rep_owner_${Date.now()}`,
                                        authorId: 'owner',
                                        authorName: prev.channel.name,
                                        authorColor: '#dc2626',
                                        initials: prev.character.name.slice(0, 2).toUpperCase(),
                                        isOwner: true,
                                        text,
                                        likes: 0,
                                        likedByOwner: false,
                                        createdAtDay: prev.day,
                                        createdAtMinute: prev.minuteOfDay,
                                      },
                                    ],
                                  }
                                : c,
                            ),
                          }
                        : v,
                    ),
                  },
                }))
              }
              onStartStream={(cfg: LiveStreamConfig) => {
                liveTickRef.current = 1;
                const startViewers = Math.max(14, Math.round(save.channel.subscribers * 0.16 + computeSetupQuality(save.equipped) * 0.4));
                setLive({
                  ...INITIAL_LIVE,
                  active: true,
                  config: cfg,
                  viewers: startViewers,
                  peakViewers: startViewers,
                  lastEventLabel: 'Stream Started',
                  chatLines: [
                    generateLiveChatLine({
                      eventType: 'general',
                      tickIndex: 1,
                      modIds: save.modIds,
                      bannedIds: save.bannedIds,
                      wordFilter: cfg.wordFilter,
                      gameTitle: cfg.game,
                      lang: settings.language,
                    }),
                  ],
                });
                soundEngine.playLiveAlert();
              }}
              onDismissTutorial={() => commitSave((prev) => ({ ...prev, channel: { ...prev.channel, tutorialSeen: true } }))}
              onWatchVideo={(title) =>
                commitSave((prev) => ({
                  ...prev,
                  channel: {
                    ...prev.channel,
                    watchHistory: [title, ...(prev.channel.watchHistory ?? []).filter((t) => t !== title)].slice(0, 20),
                  },
                }))
              }
              onToggleMonetize={() => {
                commitSave((prev) => ({ ...prev, channel: { ...prev.channel, monetized: true } }));
                soundEngine.playCash();
                showToast(settings.language === 'ar' ? 'تم تفعيل تحقيق الدخل!' : 'Monetization enabled!');
              }}
              onUpdateLiveConfig={(patch) => setLive((prev) => ({ ...prev, config: { ...prev.config, ...patch } }))}
              onEndStream={() => {
                const earned = Math.round(live.earnings * 100) / 100;
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + earned,
                  streamsCompleted: prev.streamsCompleted + 1,
                  needs: { ...prev.needs, energy: Math.max(5, prev.needs.energy - 14) },
                  bank: earned > 0
                    ? appendLedger(prev.bank ?? createInitialBankState(), {
                        day: prev.day,
                        time: formatTime(prev.minuteOfDay),
                        label: `Livestream Earnings (${live.peakViewers} peak)`,
                        labelAr: `أرباح البث المباشر (${live.peakViewers} مشاهد)`,
                        amount: earned,
                        category: 'live',
                      })
                    : prev.bank,
                }));
                setLive((prev) => ({ ...prev, active: false }));
                soundEngine.playCash();
                showToast(`Stream ended! Peak ${live.peakViewers} viewers · +$${earned.toFixed(2)}`);
              }}
              onStreamEvent={(ev) => {
                const batch = [0, 1, 2].map((o) =>
                  generateLiveChatLine({
                    eventType: ev,
                    tickIndex: liveTickRef.current + o + 1,
                    modIds: save.modIds,
                    bannedIds: save.bannedIds,
                    wordFilter: live.config.wordFilter,
                    gameTitle: live.config.game,
                    lang: settings.language,
                  }),
                );
                liveTickRef.current += 3;
                const labelMap = { win: 'Won Match!', lose: 'Lost Match', funny: 'Funny Moment', gear: 'Showed Setup', afk: 'Away/AFK', milestone: 'Milestone!' };
                setLive((prev) => ({
                  ...prev,
                  lastEventLabel: labelMap[ev],
                  viewers: Math.max(5, prev.viewers + (ev === 'win' || ev === 'milestone' ? 9 : ev === 'funny' ? 6 : ev === 'afk' ? -4 : 1)),
                  likes: prev.likes + (ev === 'win' || ev === 'milestone' ? 14 : 5),
                  chatLines: [...prev.chatLines.slice(-42), ...batch],
                }));
              }}
              onToggleSlowMode={() => setLive((p) => ({ ...p, config: { ...p.config, slowMode: !p.config.slowMode } }))}
              onToggleWordFilter={() => setLive((p) => ({ ...p, config: { ...p.config, wordFilter: !p.config.wordFilter } }))}
              onPinChat={(lineId) =>
                setLive((p) => ({ ...p, chatLines: p.chatLines.map((l) => (l.id === lineId ? { ...l, pinned: !l.pinned } : l)) }))
              }
              onDeleteChat={(lineId) =>
                setLive((p) => ({ ...p, chatLines: p.chatLines.map((l) => (l.id === lineId ? { ...l, isDeleted: true } : l)) }))
              }
              onToggleMod={(charId) =>
                commitSave((prev) => ({
                  ...prev,
                  modIds: prev.modIds.includes(charId) ? prev.modIds.filter((x) => x !== charId) : [...prev.modIds, charId],
                }))
              }
              onMuteUser={(charId) =>
                commitSave((prev) => ({
                  ...prev,
                  mutedIds: prev.mutedIds.includes(charId) ? prev.mutedIds : [...prev.mutedIds, charId],
                }))
              }
              onBanUser={(charId) => {
                commitSave((prev) => ({
                  ...prev,
                  bannedIds: prev.bannedIds.includes(charId) ? prev.bannedIds : [...prev.bannedIds, charId],
                }));
                setLive((p) => ({ ...p, chatLines: p.chatLines.filter((l) => l.authorId !== charId) }));
              }}
              onSendMessage={(threadId, text, type = 'text', attachmentTitle) => {
                const targetThread = save.threads.find((th) => th.id === threadId);
                const senderName = targetThread?.title.split(' ')[0] ?? 'Friend';
                const recent = targetThread?.messages.slice(-5).map((m) => m.text) ?? [];
                commitSave((prev) => ({
                  ...prev,
                  threads: prev.threads.map((th) =>
                    th.id === threadId
                      ? {
                          ...th,
                          unread: 0,
                          messages: [
                            ...th.messages,
                            {
                              id: `pm_${Date.now()}`,
                              senderId: 'player',
                              senderName: prev.character.name,
                              text,
                              timestamp: formatTime(prev.minuteOfDay),
                              type,
                              attachmentTitle,
                            },
                          ],
                        }
                      : th,
                  ),
                }));
                void fetchContextualSocialReply({
                  senderName,
                  platform: targetThread?.isGroup ? 'group' : 'friends',
                  message: text,
                  history: recent,
                  playerName: save.character.name,
                  subscribers: save.channel.subscribers,
                }).then((replyText) => {
                  commitSave((prev) => ({
                    ...prev,
                    threads: prev.threads.map((th) =>
                      th.id === threadId
                        ? {
                            ...th,
                            messages: [
                              ...th.messages,
                              {
                                id: `pm_reply_${Date.now()}`,
                                senderId: th.participantIds[0] ?? 'npc',
                                senderName: th.title.split(' ')[0],
                                text: replyText,
                                timestamp: formatTime(prev.minuteOfDay + 1),
                                type: 'text',
                              },
                            ],
                          }
                        : th,
                    ),
                  }));
                });
              }}
              onToggleMuteThread={(threadId) =>
                commitSave((prev) => ({
                  ...prev,
                  threads: prev.threads.map((th) => (th.id === threadId ? { ...th, muted: !th.muted } : th)),
                }))
              }
              onBlockThread={(threadId) =>
                commitSave((prev) => ({
                  ...prev,
                  threads: prev.threads.map((th) => (th.id === threadId ? { ...th, blocked: true } : th)),
                }))
              }
              onDeleteThread={(threadId) =>
                commitSave((prev) => ({ ...prev, threads: prev.threads.filter((th) => th.id !== threadId) }))
              }
              onRespondOffer={(threadId, messageId, accept) => {
                let reward = 0;
                let isCollab = false;
                commitSave((prev) => ({
                  ...prev,
                  threads: prev.threads.map((th) =>
                    th.id === threadId
                      ? {
                          ...th,
                          unread: 0,
                          messages: th.messages.map((m) => {
                            if (m.id === messageId) {
                              reward = m.offerReward ?? 0;
                              isCollab = m.type === 'collab_offer';
                              return { ...m, offerAccepted: accept, offerDeclined: !accept };
                            }
                            return m;
                          }),
                        }
                      : th,
                  ),
                  cash: accept ? prev.cash + reward : prev.cash,
                  sponsorshipsCompleted: prev.sponsorshipsCompleted + (accept && !isCollab ? 1 : 0),
                  collabsCompleted: prev.collabsCompleted + (accept && isCollab ? 1 : 0),
                  channel: {
                    ...prev.channel,
                    subscribers: prev.channel.subscribers + (accept && isCollab ? 45 : 0),
                  },
                }));
                if (accept) {
                  soundEngine.playCash();
                  showToast(isCollab ? 'Collab accepted! +45 subs & cash' : 'Sponsorship accepted!');
                }
              }}
              onOrderItem={handleOrderItem}
              onEquipOwned={handleEquipOwned}
              onSellItem={(item) => {
                const refund = getSellRefund(item);
                soundEngine.playCash();
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + refund,
                  ownedItemIds: prev.ownedItemIds.filter((id) => id !== item.id),
                }));
                showToast(
                  settings.language === 'ar'
                    ? `تم بيع ${item.nameAr} مقابل +$${refund}`
                    : `Sold ${item.name} for +$${refund}`,
                );
              }}
              onExportDraft={(draft: CapCutDraft) => {
                commitSave((prev) => ({
                  ...prev,
                  capCutDrafts: [draft, ...prev.capCutDrafts],
                  capCutExports: prev.capCutExports + 1,
                }));
                soundEngine.playNotification();
                showToast(settings.language === 'ar' ? `تم تصدير "${draft.title}" إلى يوتيوب!` : `Exported "${draft.title}" to YouTube Studio!`);
              }}
              onLikeTikTok={(id) =>
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p,
                  ),
                }))
              }
              onFollowTikTok={(id) =>
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === id ? { ...p, following: !p.following } : p,
                  ),
                }))
              }
              onShareTikTok={(id) => {
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === id ? { ...p, shares: (p.shares ?? 0) + 1 } : p,
                  ),
                }));
                showToast(settings.language === 'ar' ? 'تمت مشاركة المقطع!' : 'Shared clip!');
              }}
              onCommentTikTok={(postId, text) => {
                const post = save.tiktokPosts.find((p) => p.id === postId);
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          comments: [...p.comments, text],
                          richComments: [
                            ...(p.richComments ?? []),
                            { id: `ttc_me_${Date.now()}`, author: prev.tiktokProfile.displayName, color: '#dc2626', text, time: settings.language === 'ar' ? 'الآن' : 'Now', likes: 1, replies: [] },
                          ],
                        }
                      : p,
                  ),
                }));
                if (post) {
                  void fetchContextualSocialReply({
                    senderName: post.author,
                    platform: 'tiktok',
                    message: text,
                    history: post.comments.slice(-4),
                    playerName: save.character.name,
                    subscribers: save.channel.subscribers,
                  }).then((replyText) => {
                    commitSave((prev) => ({
                      ...prev,
                      tiktokPosts: prev.tiktokPosts.map((p) =>
                        p.id === postId
                          ? {
                              ...p,
                              comments: [...p.comments, replyText],
                              richComments: [
                                ...(p.richComments ?? []),
                                { id: `ttc_ai_${Date.now()}`, author: post.author, color: '#ef4444', text: replyText, time: settings.language === 'ar' ? 'الآن' : 'Now', likes: 2, replies: [] },
                              ],
                            }
                          : p,
                      ),
                    }));
                  });
                }
              }}
              onReplyTikTok={(postId, commentId, text) =>
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          richComments: (p.richComments ?? []).map((c) =>
                            c.id === commentId
                              ? { ...c, replies: [...c.replies, { id: `ttr_me_${Date.now()}`, author: prev.tiktokProfile.displayName, text }] }
                              : c,
                          ),
                        }
                      : p,
                  ),
                }))
              }
              onUploadShort={(caption) => {
                const postId = `tt_mine_${Date.now()}`;
                const newFollowers = 8 + Math.floor(Math.random() * 18);
                commitSave((prev) => ({
                  ...prev,
                  tiktokFollowers: prev.tiktokFollowers + newFollowers,
                  channel: { ...prev.channel, subscribers: prev.channel.subscribers + 3 },
                  tiktokPosts: [
                    {
                      id: postId,
                      author: prev.tiktokProfile.displayName,
                      handle: prev.tiktokProfile.handle,
                      caption,
                      color: 'linear-gradient(160deg, #172554 0%, #0284c7 100%)',
                      likes: 24 + Math.floor(Math.random() * 80),
                      liked: false,
                      shares: 0,
                      following: true,
                      views: 420 + Math.floor(Math.random() * 900),
                      comments: [],
                      richComments: [],
                      isMine: true,
                    },
                    ...prev.tiktokPosts,
                  ],
                }));
                soundEngine.playNotification();
                showToast(settings.language === 'ar' ? `تم نشر المقطع! +${newFollowers} متابع` : `Short posted! +${newFollowers} TikTok followers`);
                // Schedule realistic delayed AI viewer comments (3s, 7s, 11s)
                [3000, 7000, 11000].forEach((delay, idx) => {
                  window.setTimeout(() => {
                    const aiComment = generateDelayedTikTokComment(caption, idx + 1, settings.language);
                    setSave((prev) => ({
                      ...prev,
                      tiktokPosts: prev.tiktokPosts.map((p) =>
                        p.id === postId
                          ? {
                              ...p,
                              likes: p.likes + 4 + idx * 3,
                              views: p.views + 90 + idx * 60,
                              comments: [...p.comments, aiComment.text],
                              richComments: [...(p.richComments ?? []), aiComment],
                            }
                          : p,
                      ),
                    }));
                  }, delay);
                });
              }}
              onUpdateTikTokProfile={(tiktokProfile: TikTokProfile) => {
                commitSave((prev) => ({ ...prev, tiktokProfile }));
                showToast(settings.language === 'ar' ? 'تم حفظ الملف الشخصي!' : 'Profile updated!');
              }}
              onViewSnap={(id) =>
                commitSave((prev) => ({
                  ...prev,
                  snapStories: prev.snapStories.map((s) => (s.id === id ? { ...s, viewed: true } : s)),
                }))
              }
              onClaimMission={(missionId) => {
                const m = save.missions.find((x) => x.id === missionId);
                if (!m || m.claimed || m.progress < m.target) return;
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + m.rewardCash,
                  missions: prev.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : x)),
                }));
                soundEngine.playCash();
                showToast(settings.language === 'ar' ? `تم استلام المكافأة! +$${m.rewardCash}` : `Mission claimed! +$${m.rewardCash}`);
              }}
              onSaveNow={handleSaveNow}
              onInstallMahdiGame={(game: MahdiGame) => {
                if (save.cash < game.price) return;
                soundEngine.playCash();
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash - game.price,
                  installedGameIds: prev.installedGameIds.includes(game.id) ? prev.installedGameIds : [...prev.installedGameIds, game.id],
                  osNotifications: [
                    {
                      id: `notif_game_${Date.now()}`,
                      title: settings.language === 'ar' ? 'تم تثبيت اللعبة' : 'Game Installed',
                      body: settings.language === 'ar' ? game.titleAr : game.title,
                      appId: 'browser',
                      time: formatTime(prev.minuteOfDay),
                      read: false,
                    },
                    ...(prev.osNotifications ?? []).slice(0, 14),
                  ],
                }));
                showToast(settings.language === 'ar' ? `تم تثبيت ${game.titleAr}!` : `Installed ${game.title}!`);
              }}
              onUninstallMahdiGame={(gameId: string) => {
                commitSave((prev) => ({ ...prev, installedGameIds: prev.installedGameIds.filter((id) => id !== gameId) }));
              }}
              onDeleteToRecycle={(item: RecycleItem) => {
                commitSave((prev) => ({ ...prev, recycleBin: [item, ...(prev.recycleBin ?? [])] }));
                showToast(settings.language === 'ar' ? 'تم النقل إلى سلة المحذوفات.' : 'Moved to Recycle Bin.');
              }}
              onRestoreRecycle={(id: string) => {
                commitSave((prev) => ({ ...prev, recycleBin: (prev.recycleBin ?? []).filter((x) => x.id !== id) }));
                showToast(settings.language === 'ar' ? 'تمت الاستعادة!' : 'Restored item!');
              }}
              onEmptyRecycle={() => {
                commitSave((prev) => ({ ...prev, recycleBin: [] }));
              }}
              onMarkNotifsRead={() => {
                commitSave((prev) => ({
                  ...prev,
                  osNotifications: (prev.osNotifications ?? []).map((n) => ({ ...n, read: true })),
                }));
              }}
              perfStats={perfStats}
              onRotateItem={(slot: UpgradeSlot, deg: number) => {
                commitSave((prev) => ({
                  ...prev,
                  deskRotations: { ...(prev.deskRotations ?? {}), [slot]: deg },
                }));
              }}
              onUpdateCompanion={(next: AiCompanionState, speakingMs = 0) => {
                commitSave((prev) => ({ ...prev, companion: next }));
                worldRef.current?.setCompanionState(next, speakingMs);
              }}
              onUpdateLiveChatWindow={(next: LiveChatWindowState) => {
                commitSave((prev) => ({ ...prev, liveChatWindow: next }));
              }}
              onSaveResumeTime={(url: string, sec: number) => {
                setSave((prev) => ({
                  ...prev,
                  videoResumeTimes: { ...(prev.videoResumeTimes ?? {}), [url]: sec },
                }));
              }}
              onAddExternalHistory={(entry: ExternalVideoEntry) => {
                commitSave((prev) => ({
                  ...prev,
                  externalVideoHistory: [entry, ...(prev.externalVideoHistory ?? []).filter((h) => h.url !== entry.url)].slice(0, 20),
                }));
              }}
              onAddToPlaylist={(playlistId: string, item) => {
                commitSave((prev) => ({
                  ...prev,
                  externalPlaylists: (prev.externalPlaylists ?? []).map((pl) =>
                    pl.id === playlistId && !pl.items.some((x) => x.url === item.url)
                      ? { ...pl, items: [...pl.items, item] }
                      : pl,
                  ),
                }));
                showToast(settings.language === 'ar' ? 'تمت الإضافة إلى القائمة!' : 'Added to playlist!');
              }}
              onCreatePlaylist={(name: string) => {
                commitSave((prev) => ({
                  ...prev,
                  externalPlaylists: [...(prev.externalPlaylists ?? []), { id: `pl_${Date.now()}`, name, items: [] }],
                }));
              }}
              onRemoveFromPlaylist={(playlistId: string, url: string) => {
                commitSave((prev) => ({
                  ...prev,
                  externalPlaylists: (prev.externalPlaylists ?? []).map((pl) =>
                    pl.id === playlistId ? { ...pl, items: pl.items.filter((x) => x.url !== url) } : pl,
                  ),
                }));
              }}
              onAddSearchHistory={(q: string) => {
                commitSave((prev) => ({
                  ...prev,
                  youtubeSearchHistory: [q, ...(prev.youtubeSearchHistory ?? []).filter((x) => x !== q)].slice(0, 12),
                }));
              }}
              onUpdateFootballCareer={(next: FootballCareerState, creatorRewardCash = 0) => {
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + creatorRewardCash,
                  footballCareer: next,
                }));
                if (creatorRewardCash > 0) {
                  soundEngine.playCash();
                  showToast(settings.language === 'ar' ? `مكافأة مباراة! +$${creatorRewardCash}` : `Match payout! +$${creatorRewardCash}`);
                }
              }}
              onSaveOpenWorld={(next: OpenWorldSaveState, creatorRewardCash = 0) => {
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + creatorRewardCash,
                  openWorldSave: next,
                }));
                if (creatorRewardCash > 0) {
                  soundEngine.playCash();
                  showToast(settings.language === 'ar' ? `مكافأة مهمة! +$${creatorRewardCash}` : `Mission payout! +$${creatorRewardCash}`);
                }
              }}
              onPlaceItemInRoom={(item: CatalogItem) => {
                setSeatedAtPc(false);
                commitSave((prev) => ({
                  ...prev,
                  zone: 'apartment',
                  ownedItemIds: prev.ownedItemIds.includes(item.id) ? prev.ownedItemIds : [...prev.ownedItemIds, item.id],
                }));
                window.setTimeout(() => {
                  worldRef.current?.spawnOrPickupItem(item.id);
                }, 60);
                showToast(
                  settings.language === 'ar'
                    ? `ضع ${item.nameAr} في الغرفة (اضغط E للتثبيت أو Q للتدوير)`
                    : `Placing ${item.name} — press E to drop or Q to rotate`,
                );
              }}
              onLikeInstagram={(postId: string) => {
                commitSave((prev) => ({
                  ...prev,
                  instagramPosts: (prev.instagramPosts ?? []).map((p) =>
                    p.id === postId ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p,
                  ),
                }));
              }}
              onBookmarkInstagram={(postId: string) => {
                commitSave((prev) => ({
                  ...prev,
                  instagramPosts: (prev.instagramPosts ?? []).map((p) =>
                    p.id === postId ? { ...p, bookmarked: !p.bookmarked } : p,
                  ),
                }));
              }}
              onCommentInstagram={(postId: string, text: string) => {
                const targetPost = (save.instagramPosts ?? []).find((p) => p.id === postId);
                commitSave((prev) => {
                  const prof = prev.instagramProfile;
                  return {
                    ...prev,
                    instagramPosts: (prev.instagramPosts ?? []).map((p) =>
                      p.id === postId
                        ? {
                            ...p,
                            comments: [
                              ...p.comments,
                              {
                                id: `igc_me_${Date.now()}`,
                                author: prof?.displayName ?? prev.character.name,
                                handle: prof?.handle ?? 'creator',
                                text,
                                time: settings.language === 'ar' ? 'الآن' : 'Now',
                              },
                            ],
                          }
                        : p,
                    ),
                  };
                });
                if (targetPost) {
                  void fetchContextualSocialReply({
                    senderName: targetPost.author,
                    platform: 'instagram',
                    message: text,
                    history: targetPost.comments.slice(-4).map((c) => c.text),
                    playerName: save.character.name,
                    subscribers: save.channel.subscribers,
                  }).then((replyText) => {
                    commitSave((prev) => ({
                      ...prev,
                      instagramPosts: (prev.instagramPosts ?? []).map((p) =>
                        p.id === postId
                          ? {
                              ...p,
                              comments: [
                                ...p.comments,
                                {
                                  id: `igc_ai_${Date.now()}`,
                                  author: targetPost.author,
                                  handle: targetPost.handle,
                                  text: replyText,
                                  time: settings.language === 'ar' ? 'الآن' : 'Now',
                                },
                              ],
                            }
                          : p,
                      ),
                    }));
                  });
                }
              }}
              onCreateInstagramPost={(caption: string, kind: 'post' | 'reel' | 'story', themeColor: string, accentColor: string) => {
                const prof = save.instagramProfile;
                const setupQuality = computeSetupQuality(save.equipped);
                const result = createInstagramPost({
                  author: prof?.displayName ?? save.character.name,
                  handle: prof?.handle ?? 'creator',
                  avatarColor: prof?.avatarColor ?? '#ec4899',
                  caption,
                  kind,
                  themeColor,
                  accentColor,
                  setupQuality,
                  followers: save.instagramFollowers ?? 145,
                  lang: settings.language,
                });
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + result.sponsorCash,
                  instagramFollowers: (prev.instagramFollowers ?? 145) + result.newFollowers,
                  instagramPosts: [result.post, ...(prev.instagramPosts ?? [])],
                  instagramNotifications: [
                    {
                      id: `ign_new_${Date.now()}`,
                      author: prof?.displayName ?? prev.character.name,
                      handle: prof?.handle ?? 'creator',
                      text: settings.language === 'ar'
                        ? `منشورك الجديد حقق +${result.newFollowers} متابع!`
                        : `Your new ${kind} gained +${result.newFollowers} followers!`,
                      time: settings.language === 'ar' ? 'الآن' : 'Just now',
                      kind: 'like',
                      read: false,
                    },
                    ...(prev.instagramNotifications ?? []).slice(0, 14),
                  ],
                }));
                soundEngine.playNotification();
                showToast(
                  settings.language === 'ar'
                    ? `تم النشر على Instagram! +${result.newFollowers} متابع · +$${result.sponsorCash}`
                    : `Posted on Instagram! +${result.newFollowers} followers · +$${result.sponsorCash}`,
                );
              }}
              onUpdateInstagramProfile={(profile: InstagramProfile) => {
                commitSave((prev) => ({ ...prev, instagramProfile: profile }));
                showToast(settings.language === 'ar' ? 'تم تحديث ملف Instagram!' : 'Instagram profile saved!');
              }}
              onSendInstagramDM={(dmId: string, text: string) => {
                const targetDm = (save.instagramDMs ?? []).find((d) => d.id === dmId);
                commitSave((prev) => ({
                  ...prev,
                  instagramDMs: (prev.instagramDMs ?? []).map((dm) =>
                    dm.id === dmId
                      ? {
                          ...dm,
                          unread: 0,
                          messages: [
                            ...dm.messages,
                            { id: `igm_me_${Date.now()}`, fromMe: true, text, time: formatTime(prev.minuteOfDay) },
                          ],
                        }
                      : dm,
                  ),
                }));
                void fetchContextualSocialReply({
                  senderName: targetDm?.senderName ?? 'Creator',
                  platform: 'instagram',
                  message: text,
                  history: targetDm?.messages.slice(-4).map((m) => m.text),
                  playerName: save.character.name,
                  subscribers: save.channel.subscribers,
                }).then((replyText) => {
                  commitSave((prev) => ({
                    ...prev,
                    instagramDMs: (prev.instagramDMs ?? []).map((dm) =>
                      dm.id === dmId
                        ? {
                            ...dm,
                            messages: [
                              ...dm.messages,
                              {
                                id: `igm_re_${Date.now()}`,
                                fromMe: false,
                                text: replyText,
                                time: formatTime(prev.minuteOfDay + 1),
                              },
                            ],
                          }
                        : dm,
                    ),
                  }));
                });
              }}
              onViewInstagramStory={(storyId: string) => {
                commitSave((prev) => ({
                  ...prev,
                  instagramStories: (prev.instagramStories ?? []).map((st) =>
                    st.id === storyId ? { ...st, viewed: true } : st,
                  ),
                }));
              }}
              onMarkInstagramNotifsRead={() => {
                commitSave((prev) => ({
                  ...prev,
                  instagramNotifications: (prev.instagramNotifications ?? []).map((n) => ({ ...n, read: true })),
                }));
              }}
              onUpdateAiPreferences={(prefs: AiPreferences) => {
                commitSave((prev) => ({ ...prev, aiPreferences: prefs }));
                showToast(settings.language === 'ar' ? 'تم حفظ تفضيلات رفيق AI' : 'Rafeek AI preferences saved');
              }}
              onToggleWishlist={(gameId: string) => {
                commitSave((prev) => {
                  const list = prev.wishlistGameIds ?? [];
                  return {
                    ...prev,
                    wishlistGameIds: list.includes(gameId) ? list.filter((id) => id !== gameId) : [...list, gameId],
                  };
                });
              }}
              onStartDownload={(game: MahdiGame) => {
                if (save.installedGameIds.includes(game.id)) return;
                if ((save.activeDownloads ?? []).some((d) => d.gameId === game.id)) return;
                if (save.cash < game.price) {
                  showToast(settings.language === 'ar' ? 'رصيد المحفظة غير كافٍ!' : 'Insufficient wallet cash!');
                  return;
                }
                if (game.price > 0) soundEngine.playCash();
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash - game.price,
                  activeDownloads: [
                    ...(prev.activeDownloads ?? []),
                    {
                      gameId: game.id,
                      progress: 4,
                      speedMbps: Math.max(14, Math.round(16 + computeSetupQuality(prev.equipped) * 0.35)),
                      paused: false,
                      queuedAt: Date.now(),
                    },
                  ],
                }));
                showToast(
                  settings.language === 'ar'
                    ? `بدأ تحميل ${game.titleAr}...`
                    : `Downloading ${game.title}...`,
                );
              }}
              onTogglePauseDownload={(gameId: string) => {
                commitSave((prev) => ({
                  ...prev,
                  activeDownloads: (prev.activeDownloads ?? []).map((d) =>
                    d.gameId === gameId ? { ...d, paused: !d.paused } : d,
                  ),
                }));
              }}
              onCancelDownload={(gameId: string) => {
                const game = MAHDI_GAMES.find((g) => g.id === gameId);
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + (game?.price ?? 0),
                  activeDownloads: (prev.activeDownloads ?? []).filter((d) => d.gameId !== gameId),
                }));
              }}
              onTransferCreatorPayout={(amount: number) => {
                const bonus = Math.max(0, Math.min(250, Math.round(amount)));
                if (bonus <= 0) return;
                soundEngine.playCash();
                commitSave((prev) => ({ ...prev, cash: prev.cash + bonus }));
                showToast(
                  settings.language === 'ar'
                    ? `تم إيداع +$${bonus} من محفظة صانع المحتوى!`
                    : `Transferred +$${bonus} creator studio advance to Wallet!`,
                );
              }}
              onAcceptFriendRequest={handleAcceptFriendRequest}
              onDeclineFriendRequest={handleDeclineFriendRequest}
              onAddFriend={handleAddFriend}
              onStartFriendDm={handleStartFriendDm}
              onCreateGroupChat={handleCreateGroupChat}
              onBankTransfer={(direction, amount) => {
                const res = transferCashBank(
                  save.cash,
                  save.bank ?? createInitialBankState(),
                  direction,
                  amount,
                  save.day,
                  save.minuteOfDay,
                );
                if (!res.ok) {
                  soundEngine.playErrorBuzz();
                  showToast(settings.language === 'ar' ? 'رصيد غير كافٍ للتحويل!' : 'Insufficient funds for transfer!');
                  return;
                }
                soundEngine.playCashRegister();
                commitSave((prev) => ({ ...prev, cash: res.cash, bank: res.bank }));
                showToast(
                  direction === 'deposit'
                    ? (settings.language === 'ar' ? `تم إيداع $${amount} في البنك` : `Deposited $${amount} to bank`)
                    : (settings.language === 'ar' ? `تم سحب $${amount} نقداً` : `Withdrew $${amount} cash`),
                );
              }}
              onPayBill={(billId, source) => {
                const res = payUtilityBill(
                  save.cash,
                  save.bank ?? createInitialBankState(),
                  save.utilityBills ?? [],
                  billId,
                  source,
                  save.day,
                  save.minuteOfDay,
                );
                if (!res.ok) {
                  soundEngine.playErrorBuzz();
                  showToast(settings.language === 'ar' ? 'الرصيد غير كافٍ لسداد الفاتورة!' : 'Insufficient funds to pay bill!');
                  return;
                }
                soundEngine.playCashRegister();
                commitSave((prev) => ({ ...prev, cash: res.cash, bank: res.bank, utilityBills: res.bills }));
                showToast(settings.language === 'ar' ? 'تم سداد الفاتورة وارتفع التقييم الائتماني!' : 'Bill paid! Credit score improved.');
              }}
              onAcceptSponsor={(sponsorId) => {
                commitSave((prev) => {
                  const publishedCount = prev.channel.videos.filter((v) => v.status === 'published').length;
                  return {
                    ...prev,
                    sponsorContracts: (prev.sponsorContracts ?? []).map((sp) =>
                      sp.id === sponsorId && sp.status === 'available'
                        ? { ...sp, status: 'active' as const, startVideos: publishedCount, startStreams: prev.streamsCompleted }
                        : sp,
                    ),
                  };
                });
                soundEngine.playNotification();
                showToast(settings.language === 'ar' ? 'تم قبول عقد الرعاية!' : 'Sponsor contract accepted!');
              }}
              onClaimSponsor={(sponsorId) => {
                const contract = (save.sponsorContracts ?? []).find((s) => s.id === sponsorId);
                const publishedCount = save.channel.videos.filter((v) => v.status === 'published').length;
                if (!contract || !isSponsorReadyToClaim(contract, publishedCount, save.streamsCompleted)) return;
                soundEngine.playCashRegister();
                commitSave((prev) => ({
                  ...prev,
                  cash: prev.cash + contract.rewardCash,
                  sponsorshipsCompleted: prev.sponsorshipsCompleted + 1,
                  channel: {
                    ...prev.channel,
                    reputation: Math.min(100, prev.channel.reputation + contract.rewardRep),
                  },
                  bank: appendLedger(prev.bank ?? createInitialBankState(), {
                    day: prev.day,
                    time: formatTime(prev.minuteOfDay),
                    label: `Sponsor Payout: ${contract.brand}`,
                    labelAr: `مكافأة رعاية: ${contract.brandAr}`,
                    amount: contract.rewardCash,
                    category: 'sponsor',
                  }),
                  sponsorContracts: (prev.sponsorContracts ?? []).map((sp) =>
                    sp.id === sponsorId ? { ...sp, status: 'completed' as const } : sp,
                  ),
                }));
                showToast(
                  settings.language === 'ar'
                    ? `تم استلام $${contract.rewardCash} من ${contract.brandAr}!`
                    : `Claimed $${contract.rewardCash} from ${contract.brand}!`,
                );
              }}
              onSaveToSlot={(slotId) => {
                const payload: GameSaveData = {
                  ...save,
                  settings,
                  playerPos: worldRef.current?.getPlayerTransform() ?? save.playerPos,
                };
                if (saveToSlot(slotId, payload)) {
                  soundEngine.playNotification();
                  showToast(settings.language === 'ar' ? 'تم الحفظ في الخانة!' : 'Saved to slot!');
                }
              }}
              onLoadFromSlot={(slotId) => {
                const loaded = loadFromSlot(slotId);
                if (!loaded) {
                  soundEngine.playErrorBuzz();
                  showToast(settings.language === 'ar' ? 'فشل تحميل الخانة' : 'Could not load slot');
                  return;
                }
                setSave(loaded);
                setSettings(loaded.settings);
                worldRef.current?.applySavedTransforms(loaded.apartmentTransforms);
                if (loaded.playerPos) {
                  const pos = loaded.playerPos;
                  window.setTimeout(() => worldRef.current?.setPlayerTransform(pos), 120);
                }
                soundEngine.playNotification();
                showToast(settings.language === 'ar' ? `تم تحميل اليوم ${loaded.day}!` : `Loaded Day ${loaded.day}!`);
              }}
              onImportSaveJson={(json) => {
                const parsed = parseSave(json);
                if (!parsed) {
                  soundEngine.playErrorBuzz();
                  return false;
                }
                setSave(parsed);
                setSettings(parsed.settings);
                persistSaveToStorage(parsed);
                worldRef.current?.applySavedTransforms(parsed.apartmentTransforms);
                if (parsed.playerPos) {
                  const pos = parsed.playerPos;
                  window.setTimeout(() => worldRef.current?.setPlayerTransform(pos), 120);
                }
                soundEngine.playNotification();
                return true;
              }}
            />
          )}

          {phoneOpen && !seatedAtPc && screen === 'playing' && (
            <PhoneOverlay
              save={save}
              onClose={() => setPhoneOpen(false)}
              onSendMessage={(threadId, text) => {
                const targetThread = save.threads.find((th) => th.id === threadId);
                commitSave((prev) => ({
                  ...prev,
                  threads: prev.threads.map((th) =>
                    th.id === threadId
                      ? {
                          ...th,
                          unread: 0,
                          messages: [
                            ...th.messages,
                            {
                              id: `pm_ph_${Date.now()}`,
                              senderId: 'player',
                              senderName: prev.character.name,
                              text,
                              timestamp: formatTime(prev.minuteOfDay),
                              type: 'text',
                            },
                          ],
                        }
                      : th,
                  ),
                }));
                void fetchContextualSocialReply({
                  senderName: targetThread?.title.split(' ')[0] ?? 'Friend',
                  platform: targetThread?.isGroup ? 'group' : 'friends',
                  message: text,
                  history: targetThread?.messages.slice(-5).map((m) => m.text),
                  playerName: save.character.name,
                  subscribers: save.channel.subscribers,
                }).then((replyText) => {
                  commitSave((prev) => ({
                    ...prev,
                    threads: prev.threads.map((th) =>
                      th.id === threadId
                        ? {
                            ...th,
                            messages: [
                              ...th.messages,
                              {
                                id: `pm_ph_re_${Date.now()}`,
                                senderId: th.participantIds[0] ?? 'npc',
                                senderName: th.title.split(' ')[0],
                                text: replyText,
                                timestamp: formatTime(prev.minuteOfDay + 1),
                                type: 'text',
                              },
                            ],
                          }
                        : th,
                    ),
                  }));
                });
              }}
              onLikeTikTok={(id) =>
                commitSave((prev) => ({
                  ...prev,
                  tiktokPosts: prev.tiktokPosts.map((p) =>
                    p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p,
                  ),
                }))
              }
              onViewSnap={(id) =>
                commitSave((prev) => ({
                  ...prev,
                  snapStories: prev.snapStories.map((s) => (s.id === id ? { ...s, viewed: true } : s)),
                }))
              }
              onSaveNow={handleSaveNow}
              onOpenPcApp={(app) => {
                setPhoneOpen(false);
                setInitialOsApp(app);
                setSeatedAtPc(true);
              }}
              onAcceptFriendRequest={handleAcceptFriendRequest}
              onDeclineFriendRequest={handleDeclineFriendRequest}
              onStartFriendDm={handleStartFriendDm}
              onGameLanguageChange={(lang) => {
                setSettings((prev) => ({ ...prev, language: lang }));
                commitSave((prev) => ({ ...prev, settings: { ...prev.settings, language: lang } }));
              }}
            />
          )}
          {/* Supermarket Grocery Modal */}
          {supermarketOpen && screen === 'playing' && (
            <div
              className="fixed inset-0 z-[72] flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
              onClick={() => setSupermarketOpen(false)}
            >
              <div
                className="w-full max-w-lg rounded-2xl bg-[#111520] border border-emerald-500/35 shadow-2xl p-4 space-y-3 text-white text-xs"
                onClick={(e) => e.stopPropagation()}
                data-testid="supermarket-modal"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <h3 className="font-display text-base font-bold text-emerald-300">
                      {settings.language === 'ar' ? 'سوبرماركت المدينة' : 'FreshMart Supermarket'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {settings.language === 'ar'
                        ? `رصيدك النقدي: $${Math.round(save.cash)}`
                        : `Wallet Cash: $${Math.round(save.cash)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSupermarketOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
                  >
                    {settings.language === 'ar' ? 'إغلاق' : 'Close'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto os-scroll">
                  {SUPERMARKET_ITEMS.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#171c2b] border border-white/10 p-3 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            {settings.language === 'ar' ? item.nameAr : item.name}
                          </span>
                          <span className="font-mono-num font-bold text-emerald-400">${item.price}</span>
                        </div>
                        <p className="text-[10.5px] text-slate-400 mt-1">
                          {settings.language === 'ar' ? item.descriptionAr : item.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={save.cash < item.price}
                        onClick={() => {
                          if (save.cash < item.price) {
                            soundEngine.playErrorBuzz();
                            return;
                          }
                          soundEngine.playCashRegister();
                          commitSave((prev) => ({
                            ...prev,
                            cash: prev.cash - item.price,
                            needs: applyGroceryPurchase(prev.needs, item),
                            bank: appendLedger(prev.bank ?? createInitialBankState(), {
                              day: prev.day,
                              time: formatTime(prev.minuteOfDay),
                              label: `Supermarket: ${item.name}`,
                              labelAr: `سوبرماركت: ${item.nameAr}`,
                              amount: -item.price,
                              category: 'grocery',
                            }),
                          }));
                          showToast(
                            settings.language === 'ar'
                              ? `اشتريت ${item.nameAr} (-$${item.price})`
                              : `Bought ${item.name} (-$${item.price})`,
                          );
                        }}
                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                      >
                        {settings.language === 'ar' ? `شراء $${item.price}` : `Buy $${item.price}`}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Street NPC Dialogue Card */}
          {npcDialogue && screen === 'playing' && (
            <div
              className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[71] w-[min(92vw,520px)] rounded-2xl bg-[#11131d] border border-white/20 shadow-2xl p-4 text-white text-xs space-y-2 pointer-events-auto"
              data-testid="npc-dialogue-card"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                    style={{ backgroundColor: npcDialogue.color }}
                  >
                    {npcDialogue.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <div className="font-bold text-sm">{npcDialogue.name}</div>
                    <div className="text-[10px] text-slate-400 uppercase">{npcDialogue.role}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono-num text-[10px]">
                  {npcDialogue.bonusMood > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-600/25 text-emerald-300">+{npcDialogue.bonusMood} Mood</span>
                  )}
                  {npcDialogue.bonusSubs > 0 && (
                    <span className="px-2 py-0.5 rounded bg-rose-600/25 text-rose-300">+{npcDialogue.bonusSubs} Subs</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setNpcDialogue(null)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
                  >
                    {settings.language === 'ar' ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
              <p className="text-slate-100 leading-relaxed">{npcDialogue.line}</p>
            </div>
          )}
        </>
      )}

      {/* Persistent Singleton YouTube IFrame Stage (stays mounted for continuous background playback) */}
      {screen !== 'exit' && (
        <PersistentYouTubeStage
          ref={ytStageRef}
          video={activeYtVideo}
          slotRect={trayMenuOpen ? null : ytSlotRect}
          settings={settings}
          lang={settings.language}
          isPlaying={ytIsPlaying}
          onPlaybackChange={setYtIsPlaying}
          onDurationResolved={(videoId, durationSec) => {
            setYtDurationMap((prev) => (prev[videoId] === durationSec ? prev : { ...prev, [videoId]: durationSec }));
          }}
        />
      )}

      {/* Floating System Tray Menu when invoked from HUD or CreatorOS taskbar while not minimized */}
      {!trayMinimized && trayMenuOpen && screen !== 'exit' && (
        <div
          className="fixed inset-0 z-[75] pointer-events-auto"
          onClick={() => setTrayMenuOpen(false)}
        >
          <div
            className="fixed bottom-14 right-4 z-[80]"
            onClick={(e) => e.stopPropagation()}
          >
            <SystemTrayMenu
              lang={settings.language}
              activeVideo={activeYtVideo}
              isPlaying={ytIsPlaying}
              onRestoreGame={handleRestoreFromTray}
              onShowYouTubePlayer={handleShowYouTubeFromTray}
              onTogglePlayback={handleToggleYtPlayback}
              onExitCompletely={handleCompleteShutdown}
            />
          </div>
        </div>
      )}

      {/* System Tray Minimized Dock & Taskbar */}
      <SystemTrayDock
        lang={settings.language}
        trayMinimized={trayMinimized}
        menuOpen={trayMenuOpen}
        activeVideo={activeYtVideo}
        isPlaying={ytIsPlaying}
        onToggleMenu={() => setTrayMenuOpen((v) => !v)}
        onRestoreGame={handleRestoreFromTray}
        onShowYouTubePlayer={handleShowYouTubeFromTray}
        onTogglePlayback={handleToggleYtPlayback}
        onExitCompletely={handleCompleteShutdown}
      />
    </div>
  );
}
