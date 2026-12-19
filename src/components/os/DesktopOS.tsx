import { useEffect, useRef, useState } from 'react';
import {
  PlaySquare,
  Radio,
  MessageCircle,
  ShoppingBag,
  Video,
  Camera,
  Settings,
  Minus,
  Square,
  X,
  LogOut,
  LayoutGrid,
  Folder,
  Gamepad2,
  Trash2,
  Bell,
  Bot,
  Cpu,
  PlayCircle,
  Car,
  Trophy,
  Power,
  RotateCw,
  Wifi,
  WifiOff,
  Eye,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Crosshair,
  Tv,
  Landmark,
} from 'lucide-react';
import {
  AiCompanionState,
  AiPreferences,
  ApprovedYouTubeVideo,
  CapCutDraft,
  CatalogItem,
  ExternalVideoEntry,
  FootballCareerState,
  GameSaveData,
  GameSettings,
  InstagramProfile,
  LiveChatWindowState,
  LiveStreamConfig,
  LiveStreamState,
  MahdiGame,
  OpenWorldSaveState,
  OSAppId,
  OSWindowState,
  RecycleItem,
  TikTokProfile,
  UpgradeSlot,
  VideoCategory,
} from '../../types/game';
import { DEFAULT_COMPANION, DEFAULT_FOOTBALL_CAREER, DEFAULT_LIVE_CHAT_WIN, OS_WALLPAPERS } from '../../data/catalog';
import { soundEngine } from '../../game/audio';
import { formatTime } from '../../game/rules';
import { isRtl, t } from '../../data/i18n';
import { YouTubeApp, YouTubeTabId } from './apps/YouTubeApp';
import { LiveApp } from './apps/LiveApp';
import { MessagesApp } from './apps/MessagesApp';
import { AmazonApp } from './apps/AmazonApp';
import { TikTokApp } from './apps/TikTokApp';
import { InstagramApp } from './apps/InstagramApp';
import { GameStoreApp } from './apps/GameStoreApp';
import { FileExplorerApp, RecycleBinApp } from './apps/Win11Apps';
import { OsSettingsApp } from './apps/ExtraApps';
import { CompanionApp } from './apps/CompanionApp';
import { PcSpecsApp, PerformanceStats } from './apps/PcSpecsApp';
import { VideoPlayerApp } from './apps/VideoPlayerApp';
import { OpenWorldGame } from './apps/OpenWorldGame';
import { FootballGame } from './apps/FootballGame';
import { FinanceCareerApp } from './apps/FinanceCareerApp';
import { FloatingLiveChat } from './FloatingLiveChat';
import { FacecamCanvas } from './FacecamCanvas';

interface DesktopOSProps {
  save: GameSaveData;
  live: LiveStreamState;
  initialOpenApp?: OSAppId | null;
  openNonce?: number;
  initialYouTubeTab?: YouTubeTabId;
  ytTabNonce?: number;
  activeYtVideo?: ApprovedYouTubeVideo | null;
  ytIsPlaying?: boolean;
  ytDurationMap?: Record<string, number>;
  onSelectYtVideo?: (video: ApprovedYouTubeVideo) => void;
  onToggleYtPlayback?: () => void;
  onStopYtPlayback?: () => void;
  onYtSlotElementChange?: (el: HTMLDivElement | null) => void;
  onYtCatalogLoaded?: (videos: ApprovedYouTubeVideo[]) => void;
  onCloseWindow?: () => void;
  onOpenTrayMenu?: () => void;
  onStandUp: () => void;
  onSeatedLook?: (dx: number, dy: number) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onCreateChannel: (name: string, handle: string, description: string, bannerTheme: number) => void;
  onUploadVideo: (payload: {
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
  }) => void;
  onPublishScheduled: (videoId: string) => void;
  onToggleLikeComment: (videoId: string, commentId: string) => void;
  onPinComment: (videoId: string, commentId: string) => void;
  onReportComment: (videoId: string, commentId: string) => void;
  onDeleteComment: (videoId: string, commentId: string) => void;
  onReplyComment: (videoId: string, commentId: string, text: string) => void;
  onDismissTutorial: () => void;
  onWatchVideo: (title: string) => void;
  onToggleMonetize: () => void;
  onStartStream: (cfg: LiveStreamConfig) => void;
  onUpdateLiveConfig: (patch: Partial<LiveStreamConfig>) => void;
  onEndStream: () => void;
  onStreamEvent: (ev: 'win' | 'lose' | 'funny' | 'gear' | 'afk' | 'milestone') => void;
  onToggleSlowMode: () => void;
  onToggleWordFilter: () => void;
  onPinChat: (lineId: string) => void;
  onDeleteChat: (lineId: string) => void;
  onToggleMod: (charId: string) => void;
  onMuteUser: (charId: string) => void;
  onBanUser: (charId: string) => void;
  onSendMessage: (threadId: string, text: string, type?: 'text' | 'image' | 'video_link', attachmentTitle?: string) => void;
  onToggleMuteThread: (threadId: string) => void;
  onBlockThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onRespondOffer: (threadId: string, messageId: string, accept: boolean) => void;
  onOrderItem: (item: CatalogItem) => void;
  onEquipOwned: (item: CatalogItem) => void;
  onSellItem?: (item: CatalogItem) => void;
  onPlaceItemInRoom?: (item: CatalogItem) => void;
  onExportDraft: (draft: CapCutDraft) => void;
  onLikeTikTok: (id: string) => void;
  onFollowTikTok: (id: string) => void;
  onShareTikTok: (id: string) => void;
  onCommentTikTok: (id: string, text: string) => void;
  onReplyTikTok: (postId: string, commentId: string, text: string) => void;
  onUploadShort: (caption: string) => void;
  onUpdateTikTokProfile: (profile: TikTokProfile) => void;
  onLikeInstagram: (postId: string) => void;
  onBookmarkInstagram: (postId: string) => void;
  onCommentInstagram: (postId: string, text: string) => void;
  onCreateInstagramPost: (caption: string, kind: 'post' | 'reel' | 'story', themeColor: string, accentColor: string) => void;
  onUpdateInstagramProfile: (profile: InstagramProfile) => void;
  onSendInstagramDM: (dmId: string, text: string) => void;
  onViewInstagramStory: (storyId: string) => void;
  onMarkInstagramNotifsRead: () => void;
  onViewSnap: (id: string) => void;
  onClaimMission: (missionId: string) => void;
  onSaveNow: () => void;
  onInstallMahdiGame: (game: MahdiGame) => void;
  onUninstallMahdiGame: (gameId: string) => void;
  onToggleWishlist: (gameId: string) => void;
  onStartDownload: (game: MahdiGame) => void;
  onTogglePauseDownload: (gameId: string) => void;
  onCancelDownload: (gameId: string) => void;
  onTransferCreatorPayout: (amount: number) => void;
  onDeleteToRecycle: (item: RecycleItem) => void;
  onRestoreRecycle: (id: string) => void;
  onEmptyRecycle: () => void;
  onMarkNotifsRead: () => void;
  perfStats: PerformanceStats;
  onRotateItem: (slot: UpgradeSlot, deg: number) => void;
  onUpdateCompanion: (next: AiCompanionState, speakingMs?: number) => void;
  onUpdateAiPreferences: (prefs: AiPreferences) => void;
  onUpdateLiveChatWindow: (next: LiveChatWindowState) => void;
  onSaveResumeTime: (url: string, sec: number) => void;
  onAddExternalHistory: (entry: ExternalVideoEntry) => void;
  onAddToPlaylist: (playlistId: string, item: { title: string; url: string; source: 'youtube' | 'direct' }) => void;
  onCreatePlaylist: (name: string) => void;
  onRemoveFromPlaylist: (playlistId: string, url: string) => void;
  onAddSearchHistory: (q: string) => void;
  onUpdateFootballCareer: (next: FootballCareerState, creatorRewardCash?: number) => void;
  onSaveOpenWorld: (next: OpenWorldSaveState, creatorRewardCash?: number) => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onAddFriend?: (friendId: string) => void;
  onStartFriendDm?: (friendId: string) => void;
  onCreateGroupChat?: (title: string, memberIds: string[]) => void;
  onBankTransfer?: (direction: 'deposit' | 'withdraw', amount: number) => void;
  onPayBill?: (billId: string, source: 'cash' | 'bank') => void;
  onAcceptSponsor?: (sponsorId: string) => void;
  onClaimSponsor?: (sponsorId: string) => void;
  onSaveToSlot?: (slotId: string) => void;
  onLoadFromSlot?: (slotId: string) => void;
  onImportSaveJson?: (json: string) => boolean;
}

const APP_META: { id: OSAppId; label: string; labelAr: string; color: string; icon: typeof PlaySquare }[] = [
  { id: 'youtube', label: 'YouTube', labelAr: 'يوتيوب', color: '#dc2626', icon: PlaySquare },
  { id: 'tiktok', label: 'TikTok', labelAr: 'تيك توك', color: '#e11d48', icon: Video },
  { id: 'instagram', label: 'Instagram', labelAr: 'إنستغرام', color: '#c026d3', icon: Camera },
  { id: 'gamestore', label: 'Game Store', labelAr: 'متجر الألعاب', color: '#6366f1', icon: Gamepad2 },
  { id: 'companion', label: 'Rafeek AI', labelAr: 'رفيق AI', color: '#7c3aed', icon: Bot },
  { id: 'live', label: 'LIVE', labelAr: 'بث مباشر', color: '#9333ea', icon: Radio },
  { id: 'amazon', label: 'Amazon 3D', labelAr: 'أمازون 3D', color: '#d97706', icon: ShoppingBag },
  { id: 'finance', label: 'Bank & Career', labelAr: 'البنك والمسيرة', color: '#10b981', icon: Landmark },
  { id: 'messages', label: 'Messages', labelAr: 'الرسائل', color: '#0ea5e9', icon: MessageCircle },
  { id: 'pcspecs', label: 'PC Specs', labelAr: 'مواصفات الجهاز', color: '#0f766e', icon: Cpu },
  { id: 'explorer', label: 'Files', labelAr: 'الملفات', color: '#eab308', icon: Folder },
  { id: 'player', label: 'Video Player', labelAr: 'مشغل الفيديو', color: '#0891b2', icon: PlayCircle },
  { id: 'recycle', label: 'Recycle Bin', labelAr: 'المحذوفات', color: '#64748b', icon: Trash2 },
  { id: 'settings', label: 'Settings', labelAr: 'الإعدادات', color: '#475569', icon: Settings },
  { id: 'openworld', label: 'Open City V', labelAr: 'مدينة مفتوحة', color: '#b45309', icon: Car },
  { id: 'football', label: 'Football 26', labelAr: 'كرة القدم 26', color: '#16a34a', icon: Trophy },
];

function resolveAppId(id?: OSAppId | null): OSAppId {
  if (!id) return 'youtube';
  switch (id) {
    case 'capcut':
      return 'youtube';
    case 'spotify':
      return 'tiktok';
    case 'snapchat':
      return 'instagram';
    case 'store':
    case 'mahdi':
    case 'browser':
      return 'gamestore';
    default:
      return APP_META.some((m) => m.id === id) ? id : 'youtube';
  }
}

function makeInitialWindows(initial?: OSAppId | null): OSWindowState[] {
  const openApp = resolveAppId(initial);
  return APP_META.map((meta, idx) => ({
    id: meta.id,
    title: meta.label,
    open: meta.id === openApp,
    minimized: false,
    maximized: meta.id === openApp && typeof window !== 'undefined' && window.innerWidth < 820,
    x: (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 292 : 84) + (idx % 4) * 18,
    y: 26 + (idx % 4) * 16,
    w: 840,
    h: 540,
    zIndex: meta.id === openApp ? 20 : 10,
  }));
}

export function DesktopOS(props: DesktopOSProps) {
  const {
    save,
    live,
    initialOpenApp,
    openNonce = 0,
    initialYouTubeTab = 'home',
    ytTabNonce = 0,
    activeYtVideo = null,
    ytIsPlaying = false,
    ytDurationMap = {},
    onSelectYtVideo,
    onToggleYtPlayback,
    onStopYtPlayback,
    onYtSlotElementChange,
    onYtCatalogLoaded,
    onCloseWindow,
    onOpenTrayMenu,
    onStandUp,
  } = props;
  const [windows, setWindows] = useState<OSWindowState[]>(() => makeInitialWindows(initialOpenApp));
  const [startOpen, setStartOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [booting, setBooting] = useState(true);
  const [shuttingDown, setShuttingDown] = useState(false);
  const [peekMode, setPeekMode] = useState(false);
  const [showLiveChat, setShowLiveChat] = useState(true);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [playerTarget, setPlayerTarget] = useState<{ url: string; title: string }>({ url: '', title: '' });
  const topZ = useRef(22);
  const dragRef = useRef<{ id: OSAppId; offX: number; offY: number } | null>(null);
  const resizeRef = useRef<{ id: OSAppId; startX: number; startY: number; startW: number; startH: number } | null>(null);
  const peekDragRef = useRef<{ x: number; y: number } | null>(null);
  const ytSlotRawRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openNonce > 0 && initialOpenApp) {
      const targetId = resolveAppId(initialOpenApp);
      topZ.current += 1;
      setBooting(false);
      setPeekMode(false);
      setStartOpen(false);
      setNotifOpen(false);
      setWindows((prev) =>
        prev.map((w) =>
          w.id === targetId
            ? {
                ...w,
                open: true,
                minimized: false,
                zIndex: topZ.current,
                maximized: typeof window !== 'undefined' && window.innerWidth < 820 ? true : w.maximized,
              }
            : w,
        ),
      );
    }
  }, [openNonce, initialOpenApp]);

  const handleYtSlotForward = useRef(onYtSlotElementChange);
  handleYtSlotForward.current = onYtSlotElementChange;

  useEffect(() => {
    if (startOpen || notifOpen || peekMode || booting || shuttingDown) {
      handleYtSlotForward.current?.(null);
    } else if (ytSlotRawRef.current) {
      handleYtSlotForward.current?.(ytSlotRawRef.current);
    }
  }, [startOpen, notifOpen, peekMode, booting, shuttingDown]);

  const triggerShutdown = () => {
    setStartOpen(false);
    setNotifOpen(false);
    setShuttingDown(true);
    soundEngine.playShutdown();
    window.setTimeout(() => {
      onStandUp();
    }, 900);
  };

  const triggerBoot = () => {
    setBooting(true);
    soundEngine.playStartupChime();
    window.setTimeout(() => setBooting(false), 900);
  };

  useEffect(() => {
    soundEngine.playStartupChime();
    const t = window.setTimeout(() => setBooting(false), 900);
    const checkNet = async () => {
      try {
        const resp = await fetch('/api/status');
        setOnline(resp.ok && navigator.onLine);
      } catch {
        setOnline(false);
      }
    };
    void checkNet();
    const onOn = () => void checkNet();
    const onOff = () => setOnline(false);
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('online', onOn);
      window.removeEventListener('offline', onOff);
    };
  }, []);

  const wallpaper = OS_WALLPAPERS[save.settings.osWallpaper % OS_WALLPAPERS.length].css;
  const isLight = save.settings.osTheme === 'light';
  const lang = save.settings.language;
  const isAr = lang === 'ar';
  const rtl = isRtl(lang);

  const unreadNotifs = (save.osNotifications ?? []).filter((n) => !n.read).length;
  const liveWin = windows.find((w) => w.id === 'live');
  const liveMinimizedOrClosed = live.active && (!liveWin?.open || liveWin?.minimized);
  const showFloatingLiveChat = liveMinimizedOrClosed && showLiveChat && !peekMode;
  const showPersistentFacecam = liveMinimizedOrClosed && Boolean(live.config.camEnabled) && !peekMode;

  const persistentCamPosClass =
    live.config.camPosition === 'tl' ? 'top-3 left-3'
      : live.config.camPosition === 'tr' ? 'top-3 right-3'
        : live.config.camPosition === 'bl' ? 'bottom-3 left-3'
          : 'bottom-3 right-3';

  const openApp = (rawId: OSAppId) => {
    const id = resolveAppId(rawId);
    topZ.current += 1;
    setStartOpen(false);
    setNotifOpen(false);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              open: true,
              minimized: false,
              zIndex: topZ.current,
              maximized: window.innerWidth < 820 ? true : w.maximized,
            }
          : w,
      ),
    );
  };

  const focusWin = (id: OSAppId) => {
    topZ.current += 1;
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, zIndex: topZ.current, minimized: false } : w)));
  };

  const toggleMin = (id: OSAppId) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w)));
  };

  const toggleMax = (id: OSAppId) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
  };

  const closeWin = (id: OSAppId) => {
    if (id === 'youtube' && (save.settings.closeBehavior ?? 'minimize_to_tray') === 'exit_app') {
      onStopYtPlayback?.();
    }
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, open: false, minimized: false } : w)));
  };

  const getAppLabel = (rawId: OSAppId) => {
    const id = resolveAppId(rawId);
    const meta = APP_META.find((m) => m.id === id);
    return meta ? (isAr ? meta.labelAr : meta.label) : id;
  };

  const renderAppContent = (rawId: OSAppId) => {
    const id = resolveAppId(rawId);
    switch (id) {
      case 'youtube':
        return (
          <YouTubeApp
            save={save}
            initialTab={initialYouTubeTab}
            tabNonce={ytTabNonce}
            activeYtVideo={activeYtVideo}
            ytIsPlaying={ytIsPlaying}
            ytDurationMap={ytDurationMap}
            onSelectYtVideo={onSelectYtVideo}
            onToggleYtPlayback={onToggleYtPlayback}
            onSlotElementChange={(el) => {
              ytSlotRawRef.current = el;
              if (startOpen || notifOpen || peekMode || booting || shuttingDown) {
                onYtSlotElementChange?.(null);
              } else {
                onYtSlotElementChange?.(el);
              }
            }}
            onCatalogLoaded={onYtCatalogLoaded}
            onCreateChannel={props.onCreateChannel}
            onUploadVideo={props.onUploadVideo}
            onToggleLikeComment={props.onToggleLikeComment}
            onPinComment={props.onPinComment}
            onReportComment={props.onReportComment}
            onDeleteComment={props.onDeleteComment}
            onReplyComment={props.onReplyComment}
            onPublishScheduled={props.onPublishScheduled}
            onDismissTutorial={props.onDismissTutorial}
            onWatchVideo={props.onWatchVideo}
            onOpenApp={openApp}
            onToggleMonetize={props.onToggleMonetize}
            onExportDraft={props.onExportDraft}
            onOpenInPlayer={(url, title) => {
              setPlayerTarget({ url, title: title || 'YouTube Video' });
              openApp('player');
            }}
            onAddSearchHistory={props.onAddSearchHistory}
          />
        );
      case 'live':
        return (
          <LiveApp
            save={save}
            live={live}
            onStartStream={props.onStartStream}
            onUpdateConfig={props.onUpdateLiveConfig}
            onEndStream={props.onEndStream}
            onStreamEvent={props.onStreamEvent}
            onToggleSlowMode={props.onToggleSlowMode}
            onToggleWordFilter={props.onToggleWordFilter}
            onPinChat={props.onPinChat}
            onDeleteChat={props.onDeleteChat}
            onToggleMod={props.onToggleMod}
            onMuteUser={props.onMuteUser}
            onBanUser={props.onBanUser}
            onResetChatWindow={() => props.onUpdateLiveChatWindow({ ...DEFAULT_LIVE_CHAT_WIN })}
          />
        );
      case 'companion':
        return (
          <CompanionApp
            save={save}
            companion={save.companion ?? DEFAULT_COMPANION}
            onUpdate={props.onUpdateCompanion}
            onUpdateAiPreferences={props.onUpdateAiPreferences}
          />
        );
      case 'pcspecs':
        return (
          <PcSpecsApp
            save={save}
            perfStats={props.perfStats}
            deskRotations={save.deskRotations ?? {}}
            onRotateItem={props.onRotateItem}
            onOpenApp={openApp}
          />
        );
      case 'messages':
        return (
          <MessagesApp
            save={save}
            onSendMessage={props.onSendMessage}
            onToggleMuteThread={props.onToggleMuteThread}
            onBlockThread={props.onBlockThread}
            onDeleteThread={props.onDeleteThread}
            onRespondOffer={props.onRespondOffer}
            onAcceptFriendRequest={props.onAcceptFriendRequest}
            onDeclineFriendRequest={props.onDeclineFriendRequest}
            onAddFriend={props.onAddFriend}
            onStartFriendDm={props.onStartFriendDm}
            onCreateGroupChat={props.onCreateGroupChat}
          />
        );
      case 'amazon':
        return (
          <AmazonApp
            save={save}
            onOrderItem={props.onOrderItem}
            onEquipOwned={props.onEquipOwned}
            onSellItem={props.onSellItem}
            onPlaceItemInRoom={props.onPlaceItemInRoom}
          />
        );
      case 'finance':
        return (
          <FinanceCareerApp
            save={save}
            onTransfer={(dir, amt) => props.onBankTransfer?.(dir, amt)}
            onPayBill={(id, src) => props.onPayBill?.(id, src)}
            onAcceptSponsor={(id) => props.onAcceptSponsor?.(id)}
            onClaimSponsor={(id) => props.onClaimSponsor?.(id)}
            onEquipItem={props.onEquipOwned}
            onSellItem={(it) => props.onSellItem?.(it)}
          />
        );
      case 'tiktok':
        return (
          <TikTokApp
            lang={lang}
            posts={save.tiktokPosts}
            followers={save.tiktokFollowers}
            profile={save.tiktokProfile}
            onLike={props.onLikeTikTok}
            onFollow={props.onFollowTikTok}
            onShare={props.onShareTikTok}
            onComment={props.onCommentTikTok}
            onReply={props.onReplyTikTok}
            onUpload={props.onUploadShort}
            onUpdateProfile={props.onUpdateTikTokProfile}
          />
        );
      case 'instagram':
        return (
          <InstagramApp
            save={save}
            onLike={props.onLikeInstagram}
            onBookmark={props.onBookmarkInstagram}
            onComment={props.onCommentInstagram}
            onCreatePost={props.onCreateInstagramPost}
            onUpdateProfile={props.onUpdateInstagramProfile}
            onSendDM={props.onSendInstagramDM}
            onViewStory={props.onViewInstagramStory}
            onMarkNotifsRead={props.onMarkInstagramNotifsRead}
          />
        );
      case 'gamestore':
        return (
          <GameStoreApp
            save={save}
            onStartDownload={props.onStartDownload}
            onTogglePauseDownload={props.onTogglePauseDownload}
            onCancelDownload={props.onCancelDownload}
            onUninstall={props.onUninstallMahdiGame}
            onToggleWishlist={props.onToggleWishlist}
            onTransferCreatorPayout={props.onTransferCreatorPayout}
            onUpdateSettings={props.onUpdateSettings}
            onLaunchGame={(game) => {
              if (game.launchApp === 'openworld') openApp('openworld');
              else if (game.launchApp === 'football') openApp('football');
            }}
          />
        );
      case 'explorer':
        return (
          <FileExplorerApp
            lang={lang}
            videos={save.channel.videos}
            installedGameIds={save.installedGameIds}
            onDeleteToRecycle={props.onDeleteToRecycle}
          />
        );
      case 'player':
        return (
          <VideoPlayerApp
            lang={lang}
            initialUrl={playerTarget.url}
            initialTitle={playerTarget.title}
            resumeTimes={save.videoResumeTimes ?? {}}
            history={save.externalVideoHistory ?? []}
            playlists={save.externalPlaylists ?? []}
            onSaveResumeTime={props.onSaveResumeTime}
            onAddHistory={props.onAddExternalHistory}
            onAddToPlaylist={props.onAddToPlaylist}
            onCreatePlaylist={props.onCreatePlaylist}
            onRemoveFromPlaylist={props.onRemoveFromPlaylist}
          />
        );
      case 'openworld':
        return (
          <OpenWorldGame
            lang={lang}
            saved={save.openWorldSave ?? { cash: 250, missionsDone: 0, vehicleColor: '#f59e0b' }}
            onSaveProgress={props.onSaveOpenWorld}
          />
        );
      case 'football':
        return (
          <FootballGame
            lang={lang}
            career={save.footballCareer ?? { ...DEFAULT_FOOTBALL_CAREER }}
            onUpdateCareer={props.onUpdateFootballCareer}
          />
        );
      case 'recycle':
        return (
          <RecycleBinApp
            lang={lang}
            items={save.recycleBin}
            onRestore={props.onRestoreRecycle}
            onEmpty={props.onEmptyRecycle}
          />
        );
      case 'settings':
      default:
        return (
          <OsSettingsApp
            save={save}
            onUpdateSettings={props.onUpdateSettings}
            onClaimMission={props.onClaimMission}
            onSaveNow={props.onSaveNow}
            onSaveToSlot={props.onSaveToSlot}
            onLoadFromSlot={props.onLoadFromSlot}
            onImportSaveJson={props.onImportSaveJson}
          />
        );
    }
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-30 flex flex-col overflow-hidden pointer-events-auto"
      style={{ background: peekMode ? 'transparent' : wallpaper }}
      onPointerMove={(e) => {
        if (peekMode && peekDragRef.current) {
          const dx = e.clientX - peekDragRef.current.x;
          const dy = e.clientY - peekDragRef.current.y;
          peekDragRef.current = { x: e.clientX, y: e.clientY };
          props.onSeatedLook?.(dx, dy);
          return;
        }
        if (dragRef.current) {
          const { id, offX, offY } = dragRef.current;
          setWindows((prev) =>
            prev.map((w) =>
              w.id === id
                ? {
                    ...w,
                    x: Math.max(0, Math.min(window.innerWidth - 180, e.clientX - offX)),
                    y: Math.max(0, Math.min(window.innerHeight - 100, e.clientY - offY)),
                  }
                : w,
            ),
          );
        } else if (resizeRef.current) {
          const { id, startX, startY, startW, startH } = resizeRef.current;
          const dw = e.clientX - startX;
          const dh = e.clientY - startY;
          setWindows((prev) =>
            prev.map((w) =>
              w.id === id
                ? { ...w, w: Math.max(420, Math.min(window.innerWidth - 20, startW + dw)), h: Math.max(300, Math.min(window.innerHeight - 80, startH + dh)) }
                : w,
            ),
          );
        }
      }}
      onPointerUp={() => {
        dragRef.current = null;
        resizeRef.current = null;
        peekDragRef.current = null;
      }}
    >
      {/* Desktop workspace area */}
      <div
        className={`relative flex-1 overflow-hidden p-3 ${peekMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={(e) => {
          if (peekMode) {
            peekDragRef.current = { x: e.clientX, y: e.clientY };
          }
        }}
      >
        {/* Peek Room FPP look controls while seated */}
        {peekMode && (
          <div
            className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-2 rounded-2xl border border-red-500/40 shadow-xl text-xs text-white"
            style={{ background: 'rgba(8,8,12,0.92)' }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <Eye className="w-4 h-4 text-red-400 shrink-0" />
            <span className="font-semibold hidden sm:inline">
              {isAr ? 'اسحب للنظر حول الغرفة' : 'Drag to look around room'}
            </span>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Look left" onClick={() => props.onSeatedLook?.(-48, 0)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label="Look up" onClick={() => props.onSeatedLook?.(0, -32)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label="Look down" onClick={() => props.onSeatedLook?.(0, 32)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label="Look right" onClick={() => props.onSeatedLook?.(48, 0)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronRight className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label="Center view" onClick={() => props.onSeatedLook?.(0, 0)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer" title={isAr ? 'توسيط' : 'Center'}><Crosshair className="w-3.5 h-3.5" /></button>
            </div>
            <button
              type="button"
              onClick={() => setPeekMode(false)}
              className="px-2.5 py-1 rounded-lg glass-accent text-white font-bold cursor-pointer"
            >
              {isAr ? 'عودة للنظام' : 'Back to OS'}
            </button>
          </div>
        )}

        {/* Windows 11 Desktop icons (clean 15-app grid) */}
        <div className={`grid grid-flow-col grid-rows-6 gap-1.5 w-fit ${peekMode ? 'hidden' : ''}`}>
          {APP_META.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id)}
                className="flex flex-col items-center gap-1 p-1.5 w-[84px] rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg border border-white/15"
                  style={{ backgroundColor: app.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-medium leading-tight text-center drop-shadow ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {isAr ? app.labelAr : app.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Independent Movable, Resizable & Translucent Floating Live Chat Window */}
        {showFloatingLiveChat && (
          <FloatingLiveChat
            lang={lang}
            viewers={live.viewers}
            chatLines={live.chatLines}
            state={save.liveChatWindow ?? DEFAULT_LIVE_CHAT_WIN}
            onChange={props.onUpdateLiveChatWindow}
            onReopenLive={() => openApp('live')}
          />
        )}

        {/* Persistent compact Facecam overlay while LIVE window is closed/minimized */}
        {showPersistentFacecam && (
          <div
            className={`absolute ${persistentCamPosClass} z-40 rounded-xl border border-rose-500/70 shadow-2xl overflow-hidden bg-slate-950/90`}
            aria-label="Persistent Facecam"
          >
            <div className="relative">
              <FacecamCanvas
                character={save.character}
                speaking={Boolean(live.config.micEnabled)}
                mood={live.lastEventLabel.includes('Won') || live.lastEventLabel.includes('Milestone') ? 'excited' : 'happy'}
                width={136}
                height={98}
                className="border-0 rounded-none"
              />
              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rose-600 text-[9px] font-bold text-white flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
              <button
                type="button"
                onClick={() => openApp('live')}
                className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 hover:bg-sky-500 hover:text-slate-950 text-[9px] font-bold text-white cursor-pointer"
              >
                {isAr ? 'فتح' : 'LIVE'}
              </button>
            </div>
          </div>
        )}

        {/* Open Windows 11 Styled Windows */}
        {!peekMode && windows.filter((w) => w.open && !w.minimized).map((w) => (
          <div
            key={w.id}
            role="dialog"
            aria-label={getAppLabel(w.id)}
            onPointerDown={() => focusWin(w.id)}
            style={
              w.maximized
                ? { left: 8, top: 8, right: 8, bottom: 8, zIndex: w.zIndex, background: isLight ? 'rgba(241,245,249,0.96)' : 'linear-gradient(180deg, rgba(15,23,42,0.95), rgba(10,15,28,0.97))' }
                : {
                    left: Math.min(w.x, Math.max(0, window.innerWidth - 360)),
                    top: Math.min(w.y, Math.max(0, window.innerHeight - 240)),
                    width: Math.min(w.w, window.innerWidth - 20),
                    height: Math.min(w.h, window.innerHeight - 86),
                    zIndex: w.zIndex,
                    background: isLight ? 'rgba(241,245,249,0.96)' : 'linear-gradient(180deg, rgba(15,23,42,0.95), rgba(10,15,28,0.97))',
                  }
            }
            className="absolute rounded-2xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden text-slate-100"
          >
            {/* Title bar */}
            <div
              onPointerDown={(e) => {
                if (w.maximized) return;
                focusWin(w.id);
                dragRef.current = { id: w.id, offX: e.clientX - w.x, offY: e.clientY - w.y };
              }}
              className="h-9 px-3 bg-white/[0.04] border-b border-white/10 flex items-center justify-between cursor-move shrink-0"
            >
              <span className="text-xs font-semibold text-white">{getAppLabel(w.id)}</span>
              <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
                <button type="button" aria-label={`Minimize ${w.title}`} onClick={() => toggleMin(w.id)} className="w-7 h-6 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer">
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button type="button" aria-label={`Maximize ${w.title}`} onClick={() => toggleMax(w.id)} className="w-7 h-6 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer">
                  <Square className="w-3 h-3" />
                </button>
                <button type="button" aria-label={`Close ${w.title}`} onClick={() => closeWin(w.id)} className="w-7 h-6 rounded-md hover:bg-rose-600 flex items-center justify-center cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">{renderAppContent(w.id)}</div>
            {/* Resize corner handle */}
            {!w.maximized && (
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  resizeRef.current = { id: w.id, startX: e.clientX, startY: e.clientY, startW: w.w, startH: w.h };
                }}
                className="w-4 h-4 absolute bottom-0 right-0 cursor-nwse-resize"
              />
            )}
          </div>
        ))}

        {/* Windows 11 Start Menu */}
        {startOpen && (
          <div
            className="absolute bottom-2 left-1/2 -translate-x-1/2 z-50 w-80 rounded-2xl border border-white/20 shadow-2xl p-4 flex flex-col gap-3"
            style={{ background: 'linear-gradient(180deg, rgba(15,23,42,0.96), rgba(9,13,22,0.98))' }}
          >
            <div className="text-xs font-semibold text-slate-300 flex justify-between">
              <span>LIFE GAMER · CreatorOS</span>
              <span className="text-sky-400">{save.character.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
              {APP_META.map((app) => {
                const Icon = app.icon;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openApp(app.id)}
                    className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-xs text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: app.color }} />
                    <span className="truncate">{isAr ? app.labelAr : app.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => { setStartOpen(false); triggerBoot(); }}
                className="py-2 rounded-xl bg-slate-800 hover:bg-sky-600/80 text-xs text-sky-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" /> {isAr ? 'إعادة تشغيل' : 'Restart'}
              </button>
              <button
                type="button"
                onClick={triggerShutdown}
                className="py-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-xs text-rose-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" /> {isAr ? 'إيقاف / قيام' : 'Shut Down'}
              </button>
            </div>
          </div>
        )}

        {/* Notification Center Drawer */}
        {notifOpen && (
          <div
            className="absolute bottom-2 right-2 z-50 w-72 rounded-2xl border border-white/20 shadow-2xl p-3 flex flex-col gap-2"
            style={{ background: 'linear-gradient(180deg, rgba(15,23,42,0.97), rgba(9,13,22,0.98))' }}
          >
            <div className="flex items-center justify-between text-xs font-bold text-white border-b border-white/10 pb-2">
              <span>{isAr ? 'مركز الإشعارات' : 'Notifications'}</span>
              <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto text-xs">
              {(save.osNotifications ?? []).length === 0 && (
                <div className="text-slate-400 text-center py-6">{isAr ? 'لا توجد إشعارات.' : 'No notifications.'}</div>
              )}
              {(save.osNotifications ?? []).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => n.appId && openApp(n.appId)}
                  className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                >
                  <div className="font-semibold text-sky-300 flex justify-between">
                    <span>{n.title}</span>
                    <span className="text-[10px] text-slate-400">{n.time}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{n.body}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Windows 11 Modern Centered Taskbar */}
      <div
        className="h-12 px-3 border-t border-white/15 flex items-center gap-2 shrink-0"
        style={{ background: 'linear-gradient(180deg, var(--lg-box-bg, rgba(12,12,18,0.94)), rgba(6,6,10,0.98))' }}
      >
        <div className="flex items-center gap-1.5 flex-1 justify-center overflow-x-auto">
          <button
            type="button"
            onClick={() => { setStartOpen((v) => !v); setNotifOpen(false); }}
            className="px-3 h-8 rounded-lg glass-accent text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{isAr ? 'ابدأ' : 'Start'}</span>
          </button>

          {windows.filter((w) => w.open).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => (w.minimized ? focusWin(w.id) : toggleMin(w.id))}
              className={`px-2.5 h-8 rounded-lg text-xs font-medium shrink-0 cursor-pointer border ${
                !w.minimized ? 'bg-white/15 border-[var(--lg-accent)] text-white' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              {getAppLabel(w.id)}
            </button>
          ))}
        </div>

        {/* System tray */}
        <div className="flex items-center gap-2 text-xs font-mono-num text-slate-300 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPeekMode((v) => !v);
              setStartOpen(false);
              setNotifOpen(false);
            }}
            className={`px-2 h-7 rounded-lg text-[10px] font-semibold flex items-center gap-1 border cursor-pointer whitespace-nowrap ${
              peekMode ? 'glass-accent text-white' : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
            }`}
            title={isAr ? 'النظر حول الغرفة' : 'Look around your 3D room'}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{peekMode ? (isAr ? 'عرض النظام' : 'Show OS') : (isAr ? 'نظرة للغرفة' : 'Look Room')}</span>
          </button>
          {live.active && (
            <button
              type="button"
              onClick={() => setShowLiveChat((v) => !v)}
              className={`px-2 h-7 rounded-lg text-[10px] font-semibold flex items-center gap-1 border cursor-pointer whitespace-nowrap ${
                showLiveChat ? 'bg-rose-600/25 border-rose-400/50 text-rose-200' : 'bg-white/5 border-white/15 text-slate-400'
              }`}
              title={isAr ? 'إظهار/إخفاء دردشة البث' : 'Toggle floating live chat'}
            >
              <MessageSquare className="w-3 h-3" />
              <span className="hidden md:inline">{showLiveChat ? (isAr ? 'الدردشة: ظاهرة' : 'Chat On') : (isAr ? 'الدردشة: مخفية' : 'Chat Off')}</span>
            </button>
          )}
          <button
            type="button"
            title={online ? (isAr ? 'متصل بالإنترنت' : 'Online') : (isAr ? 'غير متصل — اضغط للمحاولة' : 'Offline — Click to retry')}
            onClick={() => {
              void fetch('/api/status').then((r) => setOnline(r.ok)).catch(() => setOnline(false));
            }}
            className={`hidden sm:flex items-center gap-1 px-1.5 h-7 rounded-lg text-[10px] border cursor-pointer ${
              online ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300' : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
            }`}
          >
            {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span>{online ? (isAr ? 'متصل' : 'Online') : (isAr ? 'محلي' : 'Offline')}</span>
          </button>
          {activeYtVideo && onOpenTrayMenu && (
            <button
              type="button"
              data-testid="os-tray-youtube-btn"
              onClick={onOpenTrayMenu}
              title={activeYtVideo.title}
              aria-label="YouTube System Tray Control"
              className="px-2 h-7 rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-white text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer max-w-[140px]"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${ytIsPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <Tv className="w-3 h-3 text-red-400 shrink-0" />
              <span className="truncate hidden lg:inline">{activeYtVideo.title}</span>
            </button>
          )}
          <span className="hidden sm:inline text-emerald-400 font-bold">${Math.round(save.cash)}</span>
          <span className="hidden md:inline">{formatTime(save.minuteOfDay)}</span>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => { setNotifOpen((v) => !v); setStartOpen(false); props.onMarkNotifsRead(); }}
            className="relative w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold flex items-center justify-center text-white">
                {unreadNotifs}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onStandUp}
            className="px-2.5 h-8 rounded-lg bg-white/10 hover:bg-rose-600/80 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(lang, 'standUp')}</span>
          </button>
          {onCloseWindow && (
            <button
              type="button"
              data-testid="app-close-button"
              aria-label={t(lang, 'closeWindow')}
              onClick={onCloseWindow}
              title={t(lang, 'closeWindow')}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-600 text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Windows 11 Startup Boot Animation Overlay */}
      {booting && (
        <div
          onClick={() => setBooting(false)}
          className="absolute inset-0 z-[90] bg-slate-950 flex flex-col items-center justify-center gap-4 text-white cursor-pointer"
        >
          <div className="grid grid-cols-2 gap-1.5">
            <div className="w-7 h-7 rounded-sm bg-sky-500" />
            <div className="w-7 h-7 rounded-sm bg-sky-400" />
            <div className="w-7 h-7 rounded-sm bg-sky-400" />
            <div className="w-7 h-7 rounded-sm bg-sky-300" />
          </div>
          <div className="font-display text-lg font-bold tracking-wide">Windows 11 CreatorOS</div>
          <div className="w-7 h-7 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
        </div>
      )}

      {/* Windows 11 Shutdown Animation Overlay */}
      {shuttingDown && (
        <div
          className="absolute inset-0 z-[95] bg-slate-950 flex flex-col items-center justify-center gap-4 text-white"
          role="status"
          aria-live="polite"
        >
          <div className="w-8 h-8 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <div className="font-display text-lg font-bold tracking-wide">
            {isAr ? 'جاري إيقاف التشغيل...' : 'Shutting down...'}
          </div>
          <div className="text-xs text-slate-400">Windows 11 CreatorOS</div>
        </div>
      )}
    </div>
  );
}
