export type AppScreen = 'title' | 'creator' | 'playing' | 'paused' | 'exit';

export type Language = 'en' | 'ar';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra' | 'custom';

export type WeatherType = 'clear' | 'cloudy' | 'fog' | 'rain';

export type WorldZone = 'apartment' | 'city';

export type ViewerDialect =
  | 'en'
  | 'ar'
  | 'ar-iq'
  | 'ar-gulf'
  | 'ar-eg'
  | 'ar-lev';

export type CommentPersonality =
  | 'loyal'
  | 'new'
  | 'critical'
  | 'funny'
  | 'supportive'
  | 'sarcastic'
  | 'angry'
  | 'competitor'
  | 'technical'
  | 'curious';

export type LivePersonality =
  | 'quiet'
  | 'excited'
  | 'funny'
  | 'technical'
  | 'longtime'
  | 'new'
  | 'critical'
  | 'supportive'
  | 'provocative'
  | 'expert'
  | 'silent'
  | 'curious';

export type ContactArchetype =
  | 'friend'
  | 'new_sub'
  | 'loyal_sub'
  | 'famous_yt'
  | 'beginner_yt'
  | 'manager'
  | 'sponsor'
  | 'collaborator'
  | 'critical'
  | 'helper'
  | 'business'
  | 'invite';

export interface VirtualCharacter {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarAccent: string;
  initials: string;
  dialect: ViewerDialect;
  commentPersonality: CommentPersonality;
  livePersonality: LivePersonality;
  writingStyle: 'short' | 'expressive' | 'detailed' | 'emoji';
  interests: string[];
  favoriteGames: string[];
  activityLevel: number; // 0-1
  loyaltyLevel: number; // 0-1
  excitementLevel: number; // 0-1
  criticismLevel: number; // 0-1
  accountAgeDays: number;
  relationship: number; // -100 to 100
  isSubscribed: boolean;
  isModerator: boolean;
  isMuted: boolean;
  isBanned: boolean;
  memories: string[];
  lastSeenLabel: string;
  online: boolean;
  contactArchetype?: ContactArchetype;
  commentCount: number;
}

export type CharacterHairStyle =
  | 'short'
  | 'fade'
  | 'curly'
  | 'long'
  | 'bob'
  | 'ponytail'
  | 'wavy'
  | 'buzz'
  | 'twin_buns'
  | 'pigtails'
  | 'top_bun'
  | 'curly_bob'
  | 'fluffy_wavy'
  | 'afro_curls'
  | 'messy_bangs';

export type BeardStyle =
  | 'none'
  | 'stubble'
  | 'goatee'
  | 'short_beard'
  | 'full_beard'
  | 'mustache'
  | 'handlebar'
  | 'beard_mustache';

export type CharacterTopStyle =
  | 'tshirt'
  | 'shirt'
  | 'hoodie'
  | 'jacket'
  | 'coat'
  | 'sweater'
  | 'jersey';

export type CharacterBottomStyle = 'jeans' | 'trousers' | 'shorts' | 'joggers' | 'skirt';

export type CharacterShoeStyle = 'sneakers' | 'boots' | 'loafers' | 'high_tops';

export type CharacterSkinTexture = 'smooth' | 'natural' | 'freckled';

export interface CharacterCustomization {
  id?: string;
  gender: 'male' | 'female';
  name: string;
  portraitId?: string;
  portraitSrc?: string;
  faceShape: 'oval' | 'round' | 'square' | 'heart' | 'diamond';
  skinColor: string;
  skinTexture?: CharacterSkinTexture;
  hairStyle: CharacterHairStyle;
  hairColor: string;
  eyebrows: 'natural' | 'thick' | 'arched' | 'sharp';
  eyebrowColor?: string;
  eyeShape: 'almond' | 'round' | 'hooded' | 'wide';
  eyeColor: string;
  noseShape: 'straight' | 'button' | 'wide' | 'sharp';
  mouthShape: 'smile' | 'neutral' | 'wide' | 'full';
  eyelashes: 'subtle' | 'long' | 'bold';
  freckles: 'none' | 'freckles' | 'beauty_mark';
  clothing: 'hoodie' | 'tshirt' | 'jacket' | 'sweater' | 'jersey';
  topStyle?: CharacterTopStyle;
  clothingColor: string;
  bottomStyle?: CharacterBottomStyle;
  bottomColor?: string;
  shoeStyle?: CharacterShoeStyle;
  shoeColor?: string;
  accessory: 'none' | 'glasses' | 'headphones' | 'cap' | 'watch' | 'earrings';
  beardStyle?: BeardStyle;
  beardColor?: string;
  faceWidth?: number; // 0.85 - 1.18
  jawHeight?: number; // 0.88 - 1.14
  eyeSize?: number; // 0.85 - 1.2
  noseSize?: number; // 0.8 - 1.25
  lipSize?: number; // 0.8 - 1.28
  browThickness?: number; // 0.75 - 1.4
  blush?: number; // 0 - 1
  bodyBuild?: number; // 0.86 - 1.16
  heightScale?: number; // 0.94 - 1.06
}

export interface PlayerNeeds {
  hunger: number; // 0-100
  thirst: number; // 0-100
  energy: number; // 0-100
  hygiene: number; // 0-100
  sleep: number; // 0-100
  health: number; // 0-100
  mood: number; // 0-100
}

export type FoodKind = 'snack' | 'meal' | 'salad' | 'coffee' | 'water' | 'energy_drink';

export type UpgradeSlot =
  | 'wall'
  | 'floor'
  | 'ceiling'
  | 'lighting'
  | 'curtains'
  | 'carpet'
  | 'plant'
  | 'painting'
  | 'shelf'
  | 'decor'
  | 'chair'
  | 'pc'
  | 'monitor'
  | 'mic'
  | 'camera'
  | 'keyboard'
  | 'headset'
  | 'speakers'
  | 'desk'
  | 'bed'
  | 'mouse'
  | 'mousepad'
  | 'controller'
  | 'sofa'
  | 'cabinet'
  | 'poster'
  | 'kitchen'
  | 'bathroom'
  | 'water_cooler'
  | 'green_screen'
  | 'bathtub'
  | 'oven'
  | 'sink'
  | 'mirror'
  | 'ceiling_light'
  | 'floor_lamp'
  | 'window'
  | 'wardrobe'
  | 'storage_unit';

export interface PendingDelivery {
  id: string;
  itemId: string;
  itemName: string;
  itemNameAr?: string;
  orderedAt?: number; // timestamp ms
  remainingSec: number; // 10 -> 0
  totalSec?: number;
  status: 'shipping' | 'delivering' | 'arrived' | 'opened';
}

export interface MahdiGame {
  id: string;
  title: string;
  titleAr: string;
  category:
    | 'Action'
    | 'RPG'
    | 'Racing'
    | 'Horror'
    | 'Simulation'
    | 'Indie'
    | 'Open-world'
    | 'Football'
    | 'Shooting'
    | 'Adventure'
    | 'Sports'
    | 'GTA-style';
  price: number;
  rating: number;
  sizeGb: number;
  requirements: string;
  description: string;
  descriptionAr: string;
  color: string;
  unofficial?: boolean;
  hasMalwareRisk?: boolean;
  launchApp?: 'openworld' | 'football' | 'arcade';
  miniGameKind?: 'racing' | 'shooter' | 'horror' | 'rpg' | 'indie';
  screenshots?: string[];
}

export interface OsNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  appId?: OSAppId;
  kind?: 'delivery' | 'youtube' | 'tiktok' | 'live' | 'message' | 'system' | 'download' | 'game';
}

export interface RecycleItem {
  id: string;
  name: string;
  type: 'comment' | 'file' | 'video';
  sizeLabel: string;
  deletedAt: string;
}

export type PriceTier =
  | 'cheap'
  | 'budget'
  | 'standard'
  | 'midrange'
  | 'highend'
  | 'premium'
  | 'pro'
  | 'luxury';

export type CameraMode = 'fpp' | 'tpp' | 'free';

export interface PlacedRoomItem {
  id: string;
  itemId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  rotX?: number;
  rotZ?: number;
  scale?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  mass?: number;
  width?: number;
  height?: number;
  depth?: number;
  settled?: boolean;
}

export interface PcComponentSpecs {
  cpu: string;
  gpu: string;
  ram: string;
  storage: string;
  motherboard: string;
  cooling: string;
  psu: string;
  caseName: string;
  perfRating: number; // 1 - 100
}

export interface CatalogItem {
  id: string;
  name: string;
  nameAr: string;
  category: 'pc' | 'peripherals' | 'apartment' | 'furniture' | 'decor' | 'lighting' | 'kitchen' | 'bathroom' | 'water_cooler';
  slot: UpgradeSlot;
  tier: number;
  price: number;
  qualityBonus: number;
  fameBonus: number;
  colorHex: string;
  description: string;
  descriptionAr: string;
  specs?: string;
  pcSpecs?: PcComponentSpecs;
  variant?: string;
  accentHex?: string;
  priceTier?: PriceTier;
}

export type VideoCategory = 'Gaming' | 'Vlog' | 'Tech' | 'Tutorial' | 'Challenge' | 'Review';

export interface CommentReply {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  initials: string;
  isOwner: boolean;
  text: string;
  likes: number;
  likedByOwner: boolean;
  createdAtDay: number;
  createdAtMinute: number;
}

export interface VideoComment {
  id: string;
  videoId: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  initials: string;
  personality: CommentPersonality;
  dialect: ViewerDialect;
  text: string;
  likes: number;
  likedByOwner: boolean;
  pinned: boolean;
  reported: boolean;
  createdAtLabel: string;
  replies: CommentReply[];
}

export interface VideoRecord {
  id: string;
  title: string;
  description: string;
  category: VideoCategory;
  tags: string[];
  thumbnailTheme: number;
  gameTitle: string;
  durationMin: number;
  quality: number; // 0-100
  editedWithCapCut: boolean;
  capCutEffect?: string;
  capCutCaption?: string;
  musicTrack?: string;
  status: 'scheduled' | 'published';
  scheduledDay?: number;
  publishedDay: number;
  publishedMinute: number;
  views: number;
  likes: number;
  dislikes: number;
  revenue: number;
  newSubs: number;
  retention: number; // 0-100
  comments: VideoComment[];
  viralBoost: boolean;
}

export interface ChannelState {
  created: boolean;
  name: string;
  handle: string;
  description: string;
  avatarColor: string;
  bannerTheme: number;
  subscribers: number;
  totalViews: number;
  totalRevenue: number;
  reputation: number; // 0-100
  fameLevel: number; // 1-10
  monetized: boolean;
  watchHistory: string[];
  playlists: { id: string; name: string; videoIds: string[] }[];
  tutorialSeen: boolean;
  videos: VideoRecord[];
}

export interface ChatMessage {
  id: string;
  senderId: string; // 'player' or character id
  senderName: string;
  text: string;
  timestamp: string;
  type: 'text' | 'image' | 'video_link' | 'collab_offer' | 'sponsor_offer';
  attachmentTitle?: string;
  attachmentColor?: string;
  offerReward?: number;
  offerAccepted?: boolean;
  offerDeclined?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  isGroup: boolean;
  participantIds: string[];
  archetype: ContactArchetype | 'group';
  muted: boolean;
  blocked: boolean;
  unread: number;
  lastSeenLabel: string;
  online: boolean;
  avatarColor: string;
  messages: ChatMessage[];
}

export interface LiveChatLine {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  initials: string;
  personality: LivePersonality;
  text: string;
  badge?: 'mod' | 'sub' | 'vip' | 'gift';
  giftAmount?: number;
  pinned?: boolean;
  isDeleted?: boolean;
}

export interface LiveStreamConfig {
  title: string;
  thumbnailTheme: number;
  game: string;
  quality: '720p' | '1080p' | '1440p' | '4K';
  fps: 30 | 60 | 120 | 144;
  micEnabled: boolean;
  micVolume: number;
  gameAudioVolume: number;
  camEnabled: boolean;
  camPosition: 'tl' | 'tr' | 'bl' | 'br';
  camSize: 'sm' | 'md' | 'lg';
  captureMode: 'game' | 'screen';
  chatEnabled: boolean;
  privacy: 'public' | 'unlisted' | 'members';
  targetDurationMin: number;
  slowMode: boolean;
  wordFilter: boolean;
  screenSharePaused?: boolean;
  streamCategory?: string;
  useRealWebcam?: boolean;
}

export interface LiveStreamState {
  active: boolean;
  config: LiveStreamConfig;
  elapsedSec: number;
  durationSec: number;
  viewers: number;
  peakViewers: number;
  likes: number;
  shares: number;
  newSubs: number;
  earnings: number;
  giftsReceived: number;
  chatLines: LiveChatLine[];
  lastEventLabel: string;
  notifications: string[];
}

export interface Mission {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  period: 'daily' | 'weekly';
  target: number;
  progress: number;
  rewardCash: number;
  rewardFame: number;
  claimed: boolean;
  metric:
    | 'videos_published'
    | 'total_views'
    | 'subscribers'
    | 'has_mic'
    | 'pc_tier'
    | 'streams_done'
    | 'sponsorships'
    | 'room_upgrades'
    | 'collabs'
    | 'capcut_exports';
}

export interface RandomEvent {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  kind: 'viral' | 'sponsor' | 'glitch' | 'sub_wave' | 'criticism' | 'collab';
  rewardCash?: number;
  subsDelta?: number;
  reputationDelta?: number;
  primaryLabel: string;
  primaryLabelAr: string;
  secondaryLabel?: string;
  secondaryLabelAr?: string;
}

export interface TikTokComment {
  id: string;
  author: string;
  color?: string;
  text: string;
  time?: string;
  likes: number;
  replies: { id: string; author: string; text: string }[];
}

export interface TikTokPost {
  id: string;
  author: string;
  handle: string;
  caption: string;
  color: string;
  likes: number;
  liked: boolean;
  shares: number;
  following?: boolean;
  comments: string[];
  richComments?: TikTokComment[];
  views: number;
  isMine?: boolean;
}

export interface TikTokProfile {
  displayName: string;
  handle: string;
  bio: string;
  avatarColor?: string;
  followingCount?: number;
}

export interface SnapStory {
  id: string;
  author: string;
  color: string;
  initials: string;
  caption: string;
  timeAgo: string;
  viewed: boolean;
}

export interface CapCutDraft {
  id: string;
  title: string;
  game: string;
  trimStart: number;
  trimEnd: number;
  captionText: string;
  effect: 'none' | 'cinematic' | 'vibrant' | 'retro' | 'glow';
  musicTrack: string;
  exported: boolean;
}

export type CompanionPersonality = 'sweet' | 'playful' | 'gamer' | 'supportive' | 'witty';

export type CompanionEmotion = 'happy' | 'excited' | 'shy' | 'supportive' | 'funny' | 'curious' | 'calm';

export type AiProviderKind = 'auto' | 'ollama' | 'opensource' | 'gemini' | 'offline';

export interface CompanionMessage {
  id: string;
  sender: 'player' | 'companion';
  text: string;
  timestamp: string;
  emotion?: CompanionEmotion;
  source?: 'gemini' | 'ollama' | 'opensource_api' | 'offline';
  modelName?: string;
}

export interface AiCompanionState {
  enabled: boolean;
  name: string;
  hairStyle: 'long' | 'bob' | 'ponytail' | 'wavy';
  hairColor: string;
  skinColor: string;
  outfit: 'hoodie' | 'jacket' | 'sweater' | 'casual';
  outfitColor: string;
  personality: CompanionPersonality;
  emotion: CompanionEmotion;
  affection: number; // 0-100
  followPlayer: boolean;
  memories: string[];
  messages: CompanionMessage[];
}

export interface LiveChatWindowState {
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number; // 0.45 - 1
  minimized: boolean;
  theme: 'dark' | 'neon' | 'glass';
  fontSize: 'sm' | 'md';
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  jump: string;
  interact: string;
  furnitureMode: string;
  cameraToggle: string;
  phone: string;
  pause: string;
}

export interface HardwareCapabilities {
  tier: 'low' | 'mid' | 'high' | 'ultra';
  cpuCores: number;
  memoryGb: number;
  estimatedHz: number;
  maxFps: 30 | 60 | 120 | 144;
  maxResolution: '720p' | '1080p' | '1440p' | '4K';
  supportedFps: (30 | 60 | 120 | 144)[];
  supportedResolutions: ('720p' | '1080p' | '1440p' | '4K')[];
  gpuLabel: string;
  isSoftware: boolean;
  recommendedPreset: GraphicsPreset;
}

export interface InstagramComment {
  id: string;
  author: string;
  handle: string;
  text: string;
  time: string;
}

export interface InstagramPost {
  id: string;
  author: string;
  handle: string;
  avatarColor: string;
  verified?: boolean;
  caption: string;
  themeColor: string;
  accentColor: string;
  kind: 'post' | 'reel' | 'story';
  likes: number;
  liked: boolean;
  bookmarked: boolean;
  shares: number;
  comments: InstagramComment[];
  createdAtLabel: string;
  isMine?: boolean;
}

export interface InstagramStory {
  id: string;
  author: string;
  handle: string;
  avatarColor: string;
  caption: string;
  viewed: boolean;
  timeAgo: string;
}

export interface InstagramDM {
  id: string;
  senderName: string;
  handle: string;
  avatarColor: string;
  online: boolean;
  unread: number;
  messages: { id: string; fromMe: boolean; text: string; time: string }[];
}

export interface InstagramNotification {
  id: string;
  author: string;
  handle: string;
  text: string;
  time: string;
  kind: 'like' | 'comment' | 'follow' | 'mention';
  read: boolean;
}

export interface InstagramProfile {
  displayName: string;
  handle: string;
  bio: string;
  website?: string;
  avatarColor: string;
  followingCount: number;
}

export type ThemePresetId =
  | 'obsidian_crimson'
  | 'midnight_cyan'
  | 'royal_violet'
  | 'emerald_carbon'
  | 'custom';

export interface UiThemeConfig {
  presetId: ThemePresetId;
  boxColor: string;
  buttonColor: string;
  accentColor: string;
  highlightColor: string;
  textColor: string;
  glassOpacity: number; // 0.65 - 0.96
}

export type TransformAxisMode = 'translate' | 'rotate' | 'scale';

export interface EditableObjectTransform {
  id: string;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
}

export interface ApprovedYouTubeVideo {
  videoId: string;
  shareUrl: string;
  embedUrl: string;
  watchUrl: string;
  title: string;
  authorName: string;
  thumbnail: string;
  durationSec?: number;
  durationLabel?: string;
  collection?: 'user_10' | 'curated_4';
  isApprovedOfficial: true;
}

export type CloseBehavior = 'minimize_to_tray' | 'exit_app';

export interface FriendProfile {
  id: string;
  name: string;
  nameAr: string;
  handle: string;
  avatarColor: string;
  online: boolean;
  role: string;
  roleAr: string;
  bio: string;
  bioAr: string;
  isAdded: boolean;
}

export interface FriendRequest {
  id: string;
  fromId: string;
  name: string;
  nameAr: string;
  handle: string;
  avatarColor: string;
  role: string;
  roleAr: string;
  message: string;
  messageAr: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface AiPreferences {
  favoriteGenre: string;
  setupGoal: 'streaming' | 'esports' | 'editing' | 'casual';
  adviceStyle: 'concise' | 'detailed' | 'motivating';
  voiceEnabled: boolean;
  aiProvider?: AiProviderKind;
  aiModel?: string;
  saveMemory?: boolean;
}

export interface GameDownloadItem {
  gameId: string;
  progress: number; // 0 - 100
  speedMbps: number;
  paused: boolean;
  queuedAt: number;
}

export interface GameSettings {
  language: Language;
  sensitivity: number; // 0.3 - 2.5
  fov: number; // 60 - 95
  masterVolume: number; // 0 - 1
  musicVolume: number; // 0 - 1
  sfxVolume: number; // 0 - 1
  voiceVolume?: number; // 0 - 1
  notifVolume?: number; // 0 - 1
  ambientVolume?: number; // 0 - 1
  pcFanVolume?: number; // 0 - 1
  muted: boolean;
  autoLanguage?: boolean;
  graphics: GraphicsPreset;
  targetFps: 30 | 60 | 90 | 120 | 144;
  preferredResolution?: '720p' | '1080p' | '1440p' | '4K';
  keyBindings?: KeyBindings;
  lowMemoryMode?: boolean;
  resolutionScale?: number; // 0.5 - 1.0
  textureQuality?: 'low' | 'medium' | 'high';
  shadowQuality?: 'off' | 'low' | 'high';
  lightingQuality?: 'low' | 'medium' | 'high';
  viewDistance?: number; // 45 - 180
  antiAliasing?: boolean;
  vsync?: boolean;
  motionBlur?: boolean;
  ambientOcclusion?: boolean;
  frustumCulling?: boolean;
  occlusionCulling?: boolean;
  lodEnabled?: boolean;
  osTheme: 'dark' | 'light';
  osWallpaper: number;
  touchControlsAuto: boolean;
  uiTheme?: UiThemeConfig;
  closeBehavior?: CloseBehavior;
}

export type OSAppId =
  | 'youtube'
  | 'live'
  | 'messages'
  | 'amazon'
  | 'tiktok'
  | 'instagram'
  | 'gamestore'
  | 'companion'
  | 'pcspecs'
  | 'explorer'
  | 'player'
  | 'recycle'
  | 'settings'
  | 'openworld'
  | 'football'
  | 'finance'
  // Legacy aliases kept for backward compatibility with older saves
  | 'capcut'
  | 'spotify'
  | 'snapchat'
  | 'mahdi'
  | 'browser'
  | 'store';

export interface BankTransaction {
  id: string;
  day: number;
  time: string;
  label: string;
  labelAr: string;
  amount: number; // positive = income, negative = expense
  category: 'youtube' | 'live' | 'sponsor' | 'shop' | 'bill' | 'bank' | 'grocery' | 'game';
  balanceAfter: number;
}

export interface BankAccountState {
  balance: number;
  savingsApr: number; // e.g. 0.015 (1.5% daily simulated yield / capped)
  creditScore: number; // 300 - 850
  totalDeposited: number;
  totalWithdrawn: number;
  ledger: BankTransaction[];
}

export interface UtilityBill {
  id: string;
  kind: 'rent' | 'electricity' | 'internet';
  title: string;
  titleAr: string;
  amount: number;
  issuedDay: number;
  dueDay: number;
  paid: boolean;
}

export interface TrendingTopic {
  id: string;
  category: VideoCategory;
  title: string;
  titleAr: string;
  multiplier: number; // e.g. 1.45 - 1.75
  tag: string;
}

export interface CompetitorChannel {
  id: string;
  name: string;
  handle: string;
  specialty: VideoCategory;
  subscribers: number;
  totalViews: number;
  dailyGrowthRate: number;
  avatarColor: string;
}

export interface SponsorContract {
  id: string;
  brand: string;
  brandAr: string;
  title: string;
  titleAr: string;
  requiredSubs: number;
  requiredVideos: number;
  requiredStreams: number;
  startVideos: number;
  startStreams: number;
  rewardCash: number;
  rewardRep: number;
  deadlineDay: number;
  status: 'available' | 'active' | 'completed' | 'declined';
}

export interface PcTelemetry {
  wattDraw: number;
  psuCapacity: number;
  thermalC: number;
  stabilityPct: number;
  renderSpeedMult: number;
  streamQualityCap: '720p' | '1080p' | '1440p' | '4K';
  bottleneckWarning?: string;
  bottleneckWarningAr?: string;
  compatible: boolean;
}

export interface SavedPlayerTransform {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  zone: WorldZone;
}

export interface SupermarketItem {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  description: string;
  descriptionAr: string;
  effects: { hunger?: number; thirst?: number; energy?: number; hygiene?: number; sleep?: number; health?: number; mood?: number };
  color: string;
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  day: number;
  cash: number;
  bankBalance: number;
  subscribers: number;
  savedAt: string;
  playerName: string;
}

export interface OSWindowState {
  id: OSAppId;
  title: string;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
}

export interface EquippedUpgrades {
  wall: string;
  floor: string;
  ceiling: string;
  lighting: string;
  curtains: string;
  carpet: string;
  plant: string;
  painting: string;
  shelf: string;
  decor: string;
  chair: string;
  pc: string;
  monitor: string;
  mic: string;
  camera: string;
  keyboard: string;
  headset: string;
  speakers: string;
  desk: string;
  bed: string;
  mouse?: string;
  mousepad?: string;
  controller?: string;
  sofa?: string;
  cabinet?: string;
  poster?: string;
  kitchen?: string;
  bathroom?: string;
  water_cooler?: string;
  green_screen?: string;
  bathtub?: string;
  oven?: string;
  sink?: string;
  mirror?: string;
  ceiling_light?: string;
  floor_lamp?: string;
  window?: string;
  wardrobe?: string;
  storage_unit?: string;
}

export interface GameSaveData {
  version: number;
  day: number;
  minuteOfDay: number; // 0 - 1439
  weather: WeatherType;
  zone: WorldZone;
  cash: number;
  character: CharacterCustomization;
  savedCharacters?: CharacterCustomization[];
  activeCharacterId?: string;
  needs: PlayerNeeds;
  channel: ChannelState;
  ownedItemIds: string[];
  equipped: EquippedUpgrades;
  pendingDeliveries: PendingDelivery[];
  installedGameIds: string[];
  tiktokProfile: TikTokProfile;
  osNotifications: OsNotification[];
  recycleBin: RecycleItem[];
  threads: ChatThread[];
  missions: Mission[];
  tiktokPosts: TikTokPost[];
  tiktokFollowers: number;
  snapStories: SnapStory[];
  capCutDrafts: CapCutDraft[];
  streamsCompleted: number;
  sponsorshipsCompleted: number;
  collabsCompleted: number;
  capCutExports: number;
  settings: GameSettings;
  savedAt: string;
  lastUploadDay: number;
  characterMemories: Record<string, string[]>;
  modIds: string[];
  bannedIds: string[];
  mutedIds: string[];
  companion?: AiCompanionState;
  deskRotations?: Partial<Record<UpgradeSlot, number>>;
  liveChatWindow?: LiveChatWindowState;
  // Mega Realism Update additive fields
  videoResumeTimes?: Record<string, number>;
  youtubeSearchHistory?: string[];
  externalVideoHistory?: ExternalVideoEntry[];
  externalPlaylists?: ExternalPlaylist[];
  footballCareer?: FootballCareerState;
  openWorldSave?: OpenWorldSaveState;
  aiFriendsState?: AiFriendProfile[];
  activeArcadeGame?: { id: string; title: string; kind: 'racing' | 'shooter' | 'horror' | 'rpg' | 'indie' } | null;
  // Ultimate 3D Simulator Update additive fields
  placedItems?: PlacedRoomItem[];
  cameraMode?: CameraMode;
  waterBottleLevel?: number; // 0..1
  // LIFE GAMER Expansion additive fields
  instagramPosts?: InstagramPost[];
  instagramStories?: InstagramStory[];
  instagramFollowers?: number;
  instagramProfile?: InstagramProfile;
  instagramDMs?: InstagramDM[];
  instagramNotifications?: InstagramNotification[];
  aiPreferences?: AiPreferences;
  wishlistGameIds?: string[];
  activeDownloads?: GameDownloadItem[];
  // Advanced 3D Expansion additive fields
  apartmentTransforms?: Record<string, EditableObjectTransform>;
  friendsList?: FriendProfile[];
  friendRequests?: FriendRequest[];
  // Master Directive AAA Life Simulation additive fields
  bank?: BankAccountState;
  utilityBills?: UtilityBill[];
  trendingTopics?: TrendingTopic[];
  competitors?: CompetitorChannel[];
  sponsorContracts?: SponsorContract[];
  playerPos?: SavedPlayerTransform;
  lastBilledDay?: number;
}

export interface ExternalVideoEntry {
  id: string;
  title: string;
  url: string;
  source: 'youtube' | 'direct';
  channel?: string;
  thumbnail?: string;
  watchedAt: string;
}

export interface ExternalPlaylist {
  id: string;
  name: string;
  items: { title: string; url: string; source: 'youtube' | 'direct' }[];
}

export interface FootballCareerState {
  playerName: string;
  shirtNumber: number;
  kitColor: string;
  mode: 'player' | 'goalkeeper';
  position: 'ST' | 'CAM' | 'LW' | 'RW' | 'CM' | 'GK';
  teamName: string;
  rating: number;
  speed: number;
  shooting: number;
  passing: number;
  reflexes: number;
  diving: number;
  positioning: number;
  matchesPlayed: number;
  goals: number;
  assists: number;
  saves: number;
  wins: number;
  earnings: number;
  tournamentStage: 'Group Stage' | 'Quarterfinal' | 'Semifinal' | 'Final' | 'Champion';
}

export interface OpenWorldSaveState {
  cash: number;
  missionsDone: number;
  vehicleColor: string;
  bestTimeLabel?: string;
}

export interface AiFriendProfile {
  id: string;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  color: string;
  interests: string[];
  scheduleNote: string;
  scheduleNoteAr: string;
  personality: CompanionPersonality;
  lastProactiveMin: number;
}

export interface InteractableHint {
  id: string;
  label: string;
  labelAr: string;
  npcMeta?: { name: string; role: 'neighbor' | 'creator' | 'friend' | 'pedestrian'; color: string };
  action:
    | 'pc'
    | 'pc_panel'
    | 'bed'
    | 'sit_bed'
    | 'desk_drawer'
    | 'fridge'
    | 'prepare_food'
    | 'eat_food'
    | 'kitchen_cabinet'
    | 'faucet'
    | 'water'
    | 'water_fill'
    | 'shower'
    | 'toilet'
    | 'wash_hands'
    | 'delivery'
    | 'door_city'
    | 'door_home'
    | 'store'
    | 'supermarket'
    | 'furniture_store'
    | 'restaurant'
    | 'pool'
    | 'enter_pool'
    | 'swim_pool'
    | 'exit_pool'
    | 'npc_talk';
}
