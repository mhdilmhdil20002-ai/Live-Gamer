import {
  CATALOG_ITEMS,
  DEFAULT_AI_FRIENDS,
  DEFAULT_COMPANION,
  DEFAULT_EQUIPPED,
  DEFAULT_FOOTBALL_CAREER,
  DEFAULT_LIVE_CHAT_WIN,
  createInitialMissions,
} from '../data/catalog';
import {
  createInitialSnapStories,
  createInitialThreads,
  createInitialTikTokPosts,
  getVirtualCharacters,
} from '../data/characters';
import {
  AiPreferences,
  ApprovedYouTubeVideo,
  BankAccountState,
  BankTransaction,
  CatalogItem,
  CharacterCustomization,
  ChatThread,
  CommentPersonality,
  CommentReply,
  CompanionEmotion,
  CompanionPersonality,
  CompetitorChannel,
  EditableObjectTransform,
  EquippedUpgrades,
  FoodKind,
  FriendProfile,
  FriendRequest,
  GameSaveData,
  GameSettings,
  InstagramDM,
  InstagramNotification,
  InstagramPost,
  InstagramProfile,
  InstagramStory,
  KeyBindings,
  Language,
  LiveChatLine,
  LivePersonality,
  Mission,
  PcTelemetry,
  PendingDelivery,
  PlayerNeeds,
  PriceTier,
  RandomEvent,
  SaveSlotMeta,
  SponsorContract,
  SupermarketItem,
  ThemePresetId,
  TikTokComment,
  TrendingTopic,
  UiThemeConfig,
  UtilityBill,
  VideoCategory,
  VideoComment,
  VideoRecord,
  ViewerDialect,
  VirtualCharacter,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'youtuber_simulator_3d_save_v1';

export const DEFAULT_CHARACTER: CharacterCustomization = {
  id: 'char_default',
  gender: 'male',
  name: 'Creator',
  faceShape: 'oval',
  skinColor: '#e0b08a',
  skinTexture: 'natural',
  hairStyle: 'fade',
  hairColor: '#1f1b18',
  eyebrows: 'natural',
  eyebrowColor: '#1f1b18',
  eyeShape: 'almond',
  eyeColor: '#4b2e19',
  noseShape: 'straight',
  mouthShape: 'smile',
  eyelashes: 'subtle',
  freckles: 'none',
  clothing: 'hoodie',
  topStyle: 'hoodie',
  clothingColor: '#1e3a5f',
  bottomStyle: 'jeans',
  bottomColor: '#1e293b',
  shoeStyle: 'sneakers',
  shoeColor: '#e2e8f0',
  accessory: 'watch',
  beardStyle: 'none',
  beardColor: '#1f1b18',
  faceWidth: 1,
  jawHeight: 1,
  eyeSize: 1,
  noseSize: 1,
  lipSize: 1,
  browThickness: 1,
  blush: 0.2,
  bodyBuild: 1,
  heightScale: 1,
};

export function normalizeCharacter(char: CharacterCustomization): CharacterCustomization {
  const topStyle = char.topStyle ?? char.clothing ?? 'hoodie';
  const baseClothing: CharacterCustomization['clothing'] =
    topStyle === 'shirt' || topStyle === 'coat'
      ? (topStyle === 'coat' ? 'jacket' : 'tshirt')
      : topStyle;
  return {
    ...DEFAULT_CHARACTER,
    ...char,
    id: char.id && char.id.trim().length > 0 ? char.id : 'char_default',
    name: char.name?.trim() || DEFAULT_CHARACTER.name,
    eyebrowColor: char.eyebrowColor || char.hairColor || DEFAULT_CHARACTER.hairColor,
    beardColor: char.beardColor || char.hairColor || DEFAULT_CHARACTER.hairColor,
    beardStyle: char.gender === 'female' ? 'none' : (char.beardStyle ?? 'none'),
    topStyle,
    clothing: baseClothing,
    bottomStyle: char.bottomStyle ?? (char.gender === 'female' ? 'jeans' : 'jeans'),
    bottomColor: char.bottomColor ?? '#1e293b',
    shoeStyle: char.shoeStyle ?? 'sneakers',
    shoeColor: char.shoeColor ?? '#e2e8f0',
    skinTexture: char.skinTexture ?? (char.freckles === 'freckles' ? 'freckled' : 'natural'),
    bodyBuild: char.bodyBuild ?? 1,
    heightScale: char.heightScale ?? 1,
  };
}

export function upsertSavedCharacter(
  list: CharacterCustomization[],
  char: CharacterCustomization,
): CharacterCustomization[] {
  const normalized = normalizeCharacter(char);
  const idx = list.findIndex((c) => c.id === normalized.id);
  if (idx >= 0) {
    const next = list.slice();
    next[idx] = normalized;
    return next;
  }
  return [...list, normalized];
}

export function deleteSavedCharacter(
  list: CharacterCustomization[],
  id: string,
): CharacterCustomization[] {
  if (list.length <= 1) return list;
  const filtered = list.filter((c) => c.id !== id);
  return filtered.length > 0 ? filtered : list;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  interact: 'KeyE',
  furnitureMode: 'KeyR',
  cameraToggle: 'KeyV',
  phone: 'Tab',
  pause: 'Escape',
};

export const DEFAULT_AI_PREFERENCES: AiPreferences = {
  favoriteGenre: 'Open-world & FPS',
  setupGoal: 'streaming',
  adviceStyle: 'motivating',
  voiceEnabled: true,
  aiProvider: 'auto',
  aiModel: 'qwen2.5:7b',
  saveMemory: true,
};

export const UI_THEME_PRESETS: Record<Exclude<ThemePresetId, 'custom'>, UiThemeConfig> = {
  obsidian_crimson: {
    presetId: 'obsidian_crimson',
    boxColor: '#08080c',
    buttonColor: '#111117',
    accentColor: '#dc2626',
    highlightColor: '#ef4444',
    textColor: '#ffffff',
    glassOpacity: 0.9,
  },
  midnight_cyan: {
    presetId: 'midnight_cyan',
    boxColor: '#090f1d',
    buttonColor: '#111a2e',
    accentColor: '#0ea5e9',
    highlightColor: '#38bdf8',
    textColor: '#f8fafc',
    glassOpacity: 0.9,
  },
  royal_violet: {
    presetId: 'royal_violet',
    boxColor: '#0c0816',
    buttonColor: '#171029',
    accentColor: '#8b5cf6',
    highlightColor: '#a78bfa',
    textColor: '#ffffff',
    glassOpacity: 0.9,
  },
  emerald_carbon: {
    presetId: 'emerald_carbon',
    boxColor: '#070c0a',
    buttonColor: '#0f1915',
    accentColor: '#10b981',
    highlightColor: '#34d399',
    textColor: '#ffffff',
    glassOpacity: 0.9,
  },
};

export const DEFAULT_UI_THEME: UiThemeConfig = { ...UI_THEME_PRESETS.obsidian_crimson };

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'en',
  sensitivity: 1.0,
  fov: 72,
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  voiceVolume: 0.85,
  notifVolume: 0.75,
  ambientVolume: 0.55,
  pcFanVolume: 0.25,
  muted: false,
  autoLanguage: false,
  graphics: 'medium',
  targetFps: 60,
  preferredResolution: '1080p',
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
  lowMemoryMode: false,
  resolutionScale: 1,
  textureQuality: 'medium',
  shadowQuality: 'low',
  lightingQuality: 'medium',
  viewDistance: 140,
  antiAliasing: true,
  vsync: true,
  motionBlur: false,
  ambientOcclusion: true,
  frustumCulling: true,
  occlusionCulling: true,
  lodEnabled: true,
  osTheme: 'dark',
  osWallpaper: 0,
  touchControlsAuto: true,
  uiTheme: { ...DEFAULT_UI_THEME },
  closeBehavior: 'minimize_to_tray',
};

export function createInitialInstagramState(lang: Language, playerName: string): {
  profile: InstagramProfile;
  followers: number;
  stories: InstagramStory[];
  posts: InstagramPost[];
  dms: InstagramDM[];
  notifications: InstagramNotification[];
} {
  const isAr = lang === 'ar';
  const cleanHandle = (playerName || 'lifegamer').toLowerCase().replace(/[^a-z0-9]/g, '') || 'lifegamer';
  const profile: InstagramProfile = {
    displayName: playerName || 'Life Gamer',
    handle: cleanHandle,
    bio: isAr
      ? 'صانع محتوى وستريمر | يوميات الغرفة والألعاب 🎮🔥'
      : 'Gamer • Streamer • Content Creator | Building my dream 3D studio 🎮🔥',
    website: `lifegamer.gg/${cleanHandle}`,
    avatarColor: '#ec4899',
    followingCount: 184,
  };
  const stories: InstagramStory[] = [
    { id: 'igs_1', author: isAr ? 'علي جيمز' : 'AliPlays', handle: 'aliplays', avatarColor: '#2563eb', caption: isAr ? 'جلسة بث جديدة!' : 'Live setup check!', viewed: false, timeAgo: isAr ? '12 د' : '12m' },
    { id: 'igs_2', author: isAr ? 'سارة فيكس' : 'SaraEdits', handle: 'saraedits', avatarColor: '#db2777', caption: isAr ? 'تجهيز مونتاج اليوم' : 'Editing marathon today', viewed: false, timeAgo: isAr ? '1 س' : '1h' },
    { id: 'igs_3', author: isAr ? 'تيك برو' : 'TechMaster', handle: 'techmaster', avatarColor: '#7c3aed', caption: isAr ? 'فتح صندوق RTX 4090' : 'RTX 4090 unboxing', viewed: false, timeAgo: isAr ? '3 س' : '3h' },
    { id: 'igs_4', author: isAr ? 'نور ستريم' : 'NoorLive', handle: 'noorlive', avatarColor: '#059669', caption: isAr ? 'أقوى أهداف اليوم' : 'Matchday highlights', viewed: true, timeAgo: isAr ? '5 س' : '5h' },
  ];
  const posts: InstagramPost[] = [
    {
      id: 'igp_1',
      author: isAr ? 'سارة إيديتس' : 'AlexCreator',
      handle: 'alexcreator',
      avatarColor: '#f43f5e',
      verified: true,
      caption: isAr
        ? 'تحديث السيت أب الجديد بإضاءة RGB وشاشة عريضة! شنو رأيكم؟ #سيت_أب #جيمرز'
        : 'Just upgraded the studio desk with panoramic glass & RGB lighting! Thoughts? #gaming #setup #lifegamer',
      themeColor: '#312e81',
      accentColor: '#38bdf8',
      kind: 'post',
      likes: 1842,
      liked: false,
      bookmarked: false,
      shares: 124,
      comments: [
        { id: 'igc_1', author: isAr ? 'علي جيمز' : 'AliPlays', handle: 'aliplays', text: isAr ? 'السيت أب ناري جداً!' : 'That cable management is clean!', time: isAr ? '18 د' : '18m' },
      ],
      createdAtLabel: isAr ? 'منذ 45 دقيقة' : '45 minutes ago',
    },
    {
      id: 'igp_2',
      author: isAr ? 'تيك ماستر' : 'TechGamerz',
      handle: 'techgamerz',
      avatarColor: '#7c3aed',
      verified: true,
      caption: isAr
        ? 'أهم 3 نصائح لرفع الفريمات وجودة البث المباشر على الحاسوب 💻⚡ #تطوير #بث_مباشر'
        : 'Top 3 tips to hit 120 FPS while streaming live! Which GPU are you running? #pcgaming #streaming',
      themeColor: '#0f172a',
      accentColor: '#a855f7',
      kind: 'reel',
      likes: 4210,
      liked: false,
      bookmarked: false,
      shares: 390,
      comments: [
        { id: 'igc_2', author: isAr ? 'مصطفى' : 'ProKeeper', handle: 'prokeeper', text: isAr ? 'شكراً على الشرح السريع!' : 'Helped my bitrate immediately!', time: isAr ? '2 س' : '2h' },
      ],
      createdAtLabel: isAr ? 'منذ 3 ساعات' : '3 hours ago',
    },
  ];
  const dms: InstagramDM[] = [
    {
      id: 'igdm_1',
      senderName: isAr ? 'علي جيمز' : 'AliPlays',
      handle: 'aliplays',
      avatarColor: '#2563eb',
      online: true,
      unread: 1,
      messages: [
        {
          id: 'igm_1',
          fromMe: false,
          text: isAr ? 'هلا! ناوي تنزل بوست للسيت أب الجديد اليوم؟' : 'Yo! Dropping a studio photo on Instagram today?',
          time: '10:15',
        },
      ],
    },
    {
      id: 'igdm_2',
      senderName: isAr ? 'راعي العلامات' : 'PixelBrand Sponsors',
      handle: 'pixelbrand',
      avatarColor: '#f59e0b',
      online: true,
      unread: 0,
      messages: [
        {
          id: 'igm_2',
          fromMe: false,
          text: isAr ? 'نحب نتابع منشوراتك، استمر برفع المتابعين للرعايات القادمة!' : 'Keep posting reels and photos — brand deals unlock fast as your followers grow!',
          time: '09:30',
        },
      ],
    },
  ];
  const notifications: InstagramNotification[] = [
    {
      id: 'ign_1',
      author: isAr ? 'سارة إيديتس' : 'AlexCreator',
      handle: 'alexcreator',
      text: isAr ? 'أعجب بصورتك الجديدة' : 'liked your studio highlight',
      time: isAr ? '5 د' : '5m',
      kind: 'like',
      read: false,
    },
    {
      id: 'ign_2',
      author: isAr ? 'علي جيمز' : 'AliPlays',
      handle: 'aliplays',
      text: isAr ? 'بدأ بمتابعتك الآن' : 'started following you',
      time: isAr ? '20 د' : '20m',
      kind: 'follow',
      read: false,
    },
  ];
  return { profile, followers: 145, stories, posts, dms, notifications };
}

export function createInstagramPost(params: {
  author: string;
  handle: string;
  avatarColor: string;
  caption: string;
  kind: 'post' | 'reel' | 'story';
  themeColor: string;
  accentColor: string;
  setupQuality: number;
  followers: number;
  lang: Language;
}): {
  post: InstagramPost;
  newFollowers: number;
  sponsorCash: number;
} {
  const reachMult = params.kind === 'reel' ? 1.55 : params.kind === 'story' ? 0.75 : 1.15;
  const likes = Math.max(14, Math.round((params.followers * 0.28 + params.setupQuality * 1.9) * reachMult));
  const shares = Math.max(2, Math.round(likes * 0.08));
  const newFollowers = Math.max(6, Math.round((likes * 0.14 + params.setupQuality * 0.35)));
  const sponsorCash = Math.round((likes * 0.22 + newFollowers * 0.6));
  const isAr = params.lang === 'ar';

  const post: InstagramPost = {
    id: `igp_${Date.now()}`,
    author: params.author,
    handle: params.handle,
    avatarColor: params.avatarColor,
    verified: params.followers >= 1000,
    caption: params.caption,
    themeColor: params.themeColor,
    accentColor: params.accentColor,
    kind: params.kind,
    likes,
    liked: false,
    bookmarked: false,
    shares,
    comments: [
      {
        id: `igc_${Date.now()}_1`,
        author: isAr ? 'علي جيمز' : 'AliPlays',
        handle: 'aliplays',
        text: isAr ? 'منشور أسطوري! استمر 🔥' : 'Fire post! Keep grinding 🔥',
        time: isAr ? 'الآن' : 'Just now',
      },
    ],
    createdAtLabel: isAr ? 'الآن' : 'Just now',
    isMine: true,
  };
  return { post, newFollowers, sponsorCash };
}

export function generateSmartRafeekResponse(params: {
  prompt: string;
  tool?: 'chat' | 'script' | 'title' | 'pc' | 'decor' | 'study' | 'hashtags';
  lang: Language;
  cash?: number;
  setupQuality?: number;
  subscribers?: number;
}): string {
  const isAr = params.lang === 'ar';
  const q = params.prompt.trim();
  const cash = Math.round(params.cash ?? 450);
  const qScore = Math.round(params.setupQuality ?? 35);
  const subs = Math.round(params.subscribers ?? 12);

  switch (params.tool) {
    case 'script':
      return isAr
        ? `🎬 **مخطط سيناريو فيديو (${q || 'تحدي ألعاب'}):**\n1. الهوك (0:00–0:20): ابدأ بأقوى لقطة حماسية بدون مقدمات طويلة.\n2. التصعيد (0:20–3:00): اشرح التحدي وحدد هدفاً واضحاً أمام المشاهدين.\n3. الذروة والخاتمة (3:00+): أظهر ردة فعلك واطلب من المتابعين اختيار تحدي الحلقة القادمة.`
        : `🎬 **Creator Video Script (${q || 'Gaming Challenge'}):**\n1. Hook (0:00–0:20): Open immediately with the highest-stakes clip.\n2. Progression (0:20–3:00): Narrate your strategy with tight CapCut cuts every 6 seconds.\n3. Climax & CTA (3:00+): Deliver the payoff reaction and pin a question for comments.`;
    case 'title':
      return isAr
        ? `⚡ **عناوين مقترحة عالية النقر لـ "${q || 'فيديو الألعاب'}":**\n• جربت ${q || 'هذا التحدي'} لأول مرة والنتيجة صدمتني!\n• الطريق إلى الاحتراف: كيف تغلبت على أصعب جولة في ${q || 'اللعبة'}؟\n• أخطاء يدفع ثمنها الجميع في ${q || 'الألعاب'} (لا تفعلها!)`
        : `⚡ **High-CTR Title Ideas for "${q || 'Your Next Upload'}":**\n• I Tried ${q || 'This Setup'} For 24 Hours… Everything Changed!\n• The Secret Settings Pro Players Use in ${q || 'Ranked Matches'}\n• From $0 Apartment to ${q || 'Pro Studio'} — Worth It?`;
    case 'pc':
      return isAr
        ? `🖥️ **توصية رفيق لتطوير الحاسوب (ميزانيتك الحالية $${cash}):**\n${cash < 400 ? '• الأولوية الآن: مايكروفون USB اقتصادي ($29–$110) أو كيبورد RGB مدمج لرفع جودة الصوت والصورة.' : cash < 900 ? '• خيار ممتاز لميزانيتك: Core Streamer PC (RTX 4060) بـ $650 أو Dual 144Hz Monitors بـ $390.' : '• ميزانيتك تسمح بالاحتراف: RTX 4080/4090 Panoramic Rig مع كاميرا 4K وبث 144 FPS سلس!'}`
        : `🖥️ **Rafeek PC Upgrade Plan (Current Cash: $${cash}):**\n${cash < 400 ? '• Best value right now: Grab a Condenser USB Mic ($110) or Desktop Mic ($29) + XL Mousepad ($42) for fast quality gains.' : cash < 900 ? '• Sweet spot upgrade: Core Streamer PC ($650, RTX 4060) or Dual 144Hz IPS Monitors ($390).' : '• High-tier unlocked: Crystal Panoramic RTX 4080 Rig ($1480) or Mirrorless 4K Studio Camera ($690)!'}`;
    case 'decor':
      return isAr
        ? `🏠 **خطة تصميم الغرفة وتوزيع الأثاث (جودة الاستوديو ${qScore}%):**\n• أضف كروما خضراء (Green Screen) خلف كرسي البث واضغط R لتوجيهها.\n• اجمع بين إضاءة السقف HexGrid وعمود إضاءة الزاوية RGB لإبراز الوجه.\n• ضع نبتة ومنظم تخزين بجانب الخزانة لإعطاء عمق سينمائي للتصوير.`
        : `🏠 **Room & Studio Layout Plan (Current Score ${qScore}%):**\n• Place a Retractable Green Screen behind your chair and press R to angle it cleanly.\n• Combine Ceiling HexGrid Lights + Smart Corner RGB Lamp for depth bokeh.\n• Drop a Monstera plant & Illuminated Display Case along the wall for instant channel prestige.`;
    case 'study':
      return isAr
        ? `📚 **مساعد الجدول والدراسة للمبدعين:**\n• قاعدة 50/10: 50 دقيقة مونتاج أو دراسة مركزة ثم 10 دقائق راحة وشرب ماء.\n• خصص أوقات الصباح للمهام الهادئة والمساء للبث المباشر مع أصدقائك.\n• لا تنسَ متابعة مؤشرات الصحة والنظافة والنوم في الشقة!`
        : `📚 **Creator Schedule & Focus Guide:**\n• Use 50/10 blocks: 50 min focused editing/practice, then 10 min hydration & stretch.\n• Record scripted videos when Sleep & Energy > 75% for maximum retention.\n• Swim in the city pool or shower in the bathroom to keep Health & Happiness topped up!`;
    case 'hashtags':
      return isAr
        ? `#لايف_جيمر #صناع_المحتوى #جيمرز #بث_مباشر #سيت_أب #مونتاج #ألعاب #يوتيوب #تيك_توك`
        : `#LifeGamer #GamingSetup #ContentCreator #StreamerLife #PCGaming #YouTubeStudio #FPS #CreatorGrind`;
    default: {
      const lower = q.toLowerCase();
      if (lower.includes('gpu') || lower.includes('كارت') || lower.includes('pc') || lower.includes('حاسوب')) {
        return isAr
          ? `برأيي لميزانيتك الحالية ($${cash}): RTX 4060 خيار ممتاز لبداية قوية بدقة 1080p، وإذا ارتفعت ميزانيتك اتجه إلى RTX 4080 أو RTX 4090 للبث بأعلى إطارات!`
          : `For your current budget ($${cash}), RTX 4060 hits the best 1080p60 value, while an RTX 4080 Super / RTX 4090 unlocks effortless 1440p & 4K120 encoding.`;
      }
      if (lower.includes('sub') || lower.includes('view') || lower.includes('مشترك') || lower.includes('مشاهد')) {
        return isAr
          ? `لرفع عدد مشتركيك الحالي (${subs}): استخدم محرر الفيديو المدمج في استوديو يوتيوب لزيادة الاحتفاظ بالمشاهد +38%، وانشر مقاطع سريعة على TikTok و Instagram!`
          : `To grow fast past ${subs} subscribers: polish uploads inside the integrated YouTube Video Editor (+38% views/retention boost) and cross-post highlights to TikTok & Instagram!`;
      }
      return isAr
        ? `أهلاً بك في رفيق AI! أستطيع مساعدتك في كتابة سيناريو فيديو، اقتراح عناوين جذابة، ترشيح أفضل قطع الحاسوب لميزانيتك ($${cash})، أو تنظيم غرفتك الثلاثية الأبعاد. جرّب أدوات الذكاء الاصطناعي في القائمة!`
        : `Hey! I'm Rafeek, your LIFE GAMER AI assistant. Ask me for video scripts, viral titles, PC upgrade picks for your $${cash} budget, room layout advice, or try any of the 6 AI Tools!`;
    }
  }
}

export function createNewGameSave(
  character: CharacterCustomization = DEFAULT_CHARACTER,
  settings: GameSettings = DEFAULT_SETTINGS,
): GameSaveData {
  const normalizedChar = normalizeCharacter(character);
  const ig = createInitialInstagramState(settings.language, normalizedChar.name);
  const friendsInit = createInitialFriendsState(settings.language);
  const mergedSettings: GameSettings = {
    ...DEFAULT_SETTINGS,
    ...settings,
    keyBindings: { ...DEFAULT_KEY_BINDINGS, ...(settings.keyBindings ?? {}) },
    uiTheme: { ...DEFAULT_UI_THEME, ...(settings.uiTheme ?? {}) },
  };
  const baseThreads = createInitialThreads(mergedSettings.language);
  const mergedThreads = baseThreads.some((th) => th.isGroup)
    ? baseThreads
    : [friendsInit.starterGroupThread, ...baseThreads];
  return {
    version: 1,
    day: 1,
    minuteOfDay: 9 * 60, // 09:00 AM
    weather: 'clear',
    zone: 'apartment',
    cash: 450,
    character: normalizedChar,
    savedCharacters: [normalizedChar],
    activeCharacterId: normalizedChar.id,
    needs: {
      hunger: 78,
      thirst: 76,
      energy: 88,
      hygiene: 82,
      sleep: 90,
      health: 95,
      mood: 85,
    },
    channel: {
      created: false,
      name: mergedSettings.language === 'ar' ? `قناة ${character.name}` : `${character.name} Gaming`,
      handle: `@${character.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'creator'}`,
      description: mergedSettings.language === 'ar'
        ? 'أبدأ من شقة صغيرة في الطابق الثاني في طريقي إلى 1,000,000 مشترك!'
        : 'Starting from a small second-floor apartment on the road to 1,000,000 subscribers!',
      avatarColor: '#2563eb',
      bannerTheme: 0,
      subscribers: 12,
      totalViews: 0,
      totalRevenue: 0,
      reputation: 50,
      fameLevel: 1,
      videos: [],
      monetized: false,
      watchHistory: [],
      playlists: [
        {
          id: 'pl_fav',
          name: mergedSettings.language === 'ar' ? 'المفضلة' : 'Favorites',
          videoIds: [],
        },
      ],
      tutorialSeen: false,
    },
    ownedItemIds: [],
    equipped: { ...DEFAULT_EQUIPPED },
    threads: mergedThreads,
    missions: createInitialMissions(),
    tiktokPosts: createInitialTikTokPosts(mergedSettings.language),
    tiktokFollowers: 28,
    tiktokProfile: {
      displayName: character.name,
      handle: `@${character.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'creator'}`,
      bio: mergedSettings.language === 'ar'
        ? 'صانع محتوى ألعاب في طريقي للقمة!'
        : 'Gaming creator grinding from a small room!',
      avatarColor: '#2563eb',
    },
    snapStories: createInitialSnapStories(mergedSettings.language),
    capCutDrafts: [
      {
        id: 'draft_starter',
        title: mergedSettings.language === 'ar' ? 'أفضل لقطات البداية' : 'First Clutch Highlights',
        game: 'Warzone',
        trimStart: 5,
        trimEnd: 85,
        captionText: mergedSettings.language === 'ar' ? 'انتظر النهاية!' : 'WAIT FOR THE END!',
        effect: 'vibrant',
        musicTrack: 't4',
        exported: false,
      },
    ],
    streamsCompleted: 0,
    sponsorshipsCompleted: 0,
    collabsCompleted: 0,
    capCutExports: 0,
    settings: mergedSettings,
    savedAt: new Date().toISOString(),
    lastUploadDay: 0,
    characterMemories: {},
    modIds: [],
    bannedIds: [],
    mutedIds: [],
    pendingDeliveries: [],
    installedGameIds: ['mg_gta_city', 'mg_football_pro'],
    osNotifications: [
      {
        id: 'notif_welcome',
        title: mergedSettings.language === 'ar' ? 'مرحباً في نظام Windows 11' : 'Welcome to LIFE GAMER Windows 11',
        body: mergedSettings.language === 'ar'
          ? 'افتح متجر الألعاب أو أمازون أو رفيق AI لبدء رحلتك نحو النجومية.'
          : 'Open Game Store, Amazon 3D, or Rafeek AI to start building your creator life.',
        appId: 'gamestore',
        time: '09:00',
        read: false,
      },
    ],
    recycleBin: [
      {
        id: 'rec_1',
        name: mergedSettings.language === 'ar' ? 'فيديو_تجريبي_قديم.mp4' : 'old_test_recording.mp4',
        type: 'video',
        sizeLabel: '142 MB',
        deletedAt: mergedSettings.language === 'ar' ? 'اليوم' : 'Today',
      },
    ],
    companion: { ...DEFAULT_COMPANION, name: mergedSettings.language === 'ar' ? 'رفيق' : 'Rafeek' },
    deskRotations: {},
    liveChatWindow: { ...DEFAULT_LIVE_CHAT_WIN },
    videoResumeTimes: {},
    youtubeSearchHistory: [],
    externalVideoHistory: [],
    externalPlaylists: [
      {
        id: 'ext_pl_fav',
        name: mergedSettings.language === 'ar' ? 'المفضلة' : 'Favorites',
        items: [],
      },
    ],
    footballCareer: { ...DEFAULT_FOOTBALL_CAREER },
    openWorldSave: { cash: 250, missionsDone: 0, vehicleColor: '#f59e0b' },
    aiFriendsState: DEFAULT_AI_FRIENDS.map((f) => ({ ...f })),
    activeArcadeGame: null,
    placedItems: [],
    cameraMode: 'fpp',
    waterBottleLevel: 1,
    instagramPosts: ig.posts,
    instagramStories: ig.stories,
    instagramFollowers: ig.followers,
    instagramProfile: ig.profile,
    instagramDMs: ig.dms,
    instagramNotifications: ig.notifications,
    aiPreferences: { ...DEFAULT_AI_PREFERENCES },
    wishlistGameIds: ['mg_fc_25'],
    activeDownloads: [],
    apartmentTransforms: {},
    friendsList: friendsInit.friendsList,
    friendRequests: friendsInit.friendRequests,
    bank: createInitialBankState(),
    utilityBills: createInitialBills(1),
    trendingTopics: generateTrendingTopics(1),
    competitors: createInitialCompetitors(),
    sponsorContracts: createInitialSponsors(1),
    lastBilledDay: 1,
  };
}

export function generateOfflineCompanionReply(
  name: string,
  personality: CompanionPersonality,
  userText: string,
  lang: Language,
  memories: string[] = [],
  tick = 0,
  playerGender: 'male' | 'female' = 'male',
  playerName = '',
): { reply: string; emotion: CompanionEmotion; memoryHint: string } {
  const lower = userText.toLowerCase();
  const isAr = lang === 'ar';
  const isFem = playerGender === 'female';
  const cleanName = playerName.trim();
  const callEn = cleanName ? `${cleanName}` : (isFem ? 'queen' : 'champ');
  const callAr = cleanName ? `${cleanName}` : (isFem ? 'يا بطلة' : 'يا بطل');
  let memoryHint = '';

  if (lower.includes('subscribe') || lower.includes('مشترك') || lower.includes('sub')) {
    memoryHint = isAr ? 'احتفلنا بتقدم المشتركين' : 'Celebrated subscriber growth';
    return {
      reply: isAr
        ? `فخورة فيك جداً ${callAr}! متأكدة إن قناتك راح توصل لأرقام كبيرة قريباً. ${isFem ? 'شنو خطتك' : 'شو خطتك'} للفيديو الجاي؟`
        : `I'm so proud of you, ${callEn}! That subscriber climb is awesome — what's the plan for your next upload?`,
      emotion: 'excited',
      memoryHint,
    };
  }
  if (lower.includes('live') || lower.includes('stream') || lower.includes('بث') || lower.includes('لايف')) {
    memoryHint = isAr ? 'تحدثنا عن البث المباشر' : 'Talked about going LIVE';
    return {
      reply: isAr
        ? `${isFem ? 'يلا افتحي البث' : 'يلا افتح البث'} ${callAr} وأنا راح أتابع معاك وأشجعك من هنا! لا ${isFem ? 'تنسي تفعلي' : 'تنسى تفعل'} كاميرا الوجه.`
        : `Go LIVE whenever you're ready, ${callEn}! I'll be cheering right beside you — turn on that Facecam too.`,
      emotion: 'excited',
      memoryHint,
    };
  }
  if (lower.includes('pc') || lower.includes('setup') || lower.includes('desk') || lower.includes('حاسوب') || lower.includes('مكتب')) {
    memoryHint = isAr ? 'طورنا تجهيزات المكتب' : 'Discussed PC setup upgrades';
    return {
      reply: isAr
        ? `السيت أب بدأ يصير رهيب ${callAr}! برأيي شاشة منحنية أو كيس زجاجي RGB راح يغير الشكل بالكامل.`
        : `The setup is looking sharper every day, ${callEn}! A glass RGB tower or curved monitor would look incredible here.`,
      emotion: 'happy',
      memoryHint,
    };
  }
  if (lower.includes('love') || lower.includes('like you') || lower.includes('أحبك') || lower.includes('حلوة')) {
    return {
      reply: isAr
        ? `شكراً لكلامك اللطيف ${callAr}! وجودي بجنبك ${isFem ? 'وأنتِ تحققين حلمك' : 'وأنت تحقق حلمك'} يسعدني جداً.`
        : `Aww, that made me smile, ${callEn}! Hanging out while you build your dream studio is the best.`,
      emotion: 'shy',
      memoryHint: isAr ? 'لحظة لطيفة معاً' : 'Shared a sweet moment',
    };
  }

  const memNote = memories.length > 0 && tick % 2 === 1
    ? (isAr ? ` (أتذكر لما ${memories[memories.length - 1]})` : ` (Still thinking about when we ${memories[memories.length - 1].toLowerCase()}!)`)
    : '';

  const bankEn: Record<CompanionPersonality, string[]> = {
    sweet: [
      `Hey ${callEn}! Take a quick stretch if you've been editing long. How's your energy?${memNote}`,
      `You're doing amazing today, ${name === 'Luna' ? `${callEn}` : 'really'}. Want to plan a new vlog or relax?`,
    ],
    playful: [
      `Race you to the next viral video, ${callEn}! Just kidding — I'm rooting for you.${memNote}`,
      `If you pull off another wild clutch on stream, I expect a celebratory coffee run!`,
    ],
    gamer: [
      `Ready to grind some ranked matches, ${callEn}? Better check our mic and mouse DPI first.${memNote}`,
      `High FPS, clean aim, and zero lag — today feels like a record-breaking gaming session!`,
    ],
    supportive: [
      `Every big YouTuber started in a room just like this, ${callEn}. Keep showing up — I believe in you.${memNote}`,
      `Even slow days count as progress. What's one tiny thing we can finish right now?`,
    ],
    witty: [
      `Bold move trusting the algorithm today, ${callEn}. Luckily your editing skills carry the whole channel.${memNote}`,
      `Reminder: hydrated creators make better thumbnails. Did you grab water yet?`,
    ],
  };

  const bankAr: Record<CompanionPersonality, string[]> = {
    sweet: [
      `هلا ${callAr}! لا ${isFem ? 'تنسي ترتاحي' : 'تنسى ترتاح'} شوية إذا كنت تشتغل على المونتاج فترة طويلة. كيف طاقتك الحين؟${memNote}`,
      `أداؤك اليوم رائع جداً ${callAr}. ${isFem ? 'تحبي نخطط' : 'تحب نخطط'} لفيديو جديد ولا نرتاح شوي؟`,
    ],
    playful: [
      `أتحدى إذا الفيديو الجاي ما يضرب ترند ${callAr}! يلا ${isFem ? 'وريني إبداعك' : 'وريني إبداعك'}.${memNote}`,
      `إذا فزت بأول جيم في البث، لازم نحتفل بقهوة بعدين!`,
    ],
    gamer: [
      `${isFem ? 'جاهزة' : 'جاهز'} نلعب جيمات قوية اليوم ${callAr}؟ خلينا نتأكد من إعدادات المايك والماوس أول.${memNote}`,
      `فريمات عالية وتصويب نظيف، اليوم شكله يوم أرقام قياسية!`,
    ],
    supportive: [
      `كل يوتيوبر كبير بدأ من غرفة صغيرة مثل هذي. ${isFem ? 'استمري' : 'استمر'} وأنا دايماً معاك ${callAr}.${memNote}`,
      `كل خطوة صغيرة تقربك من المليون مشترك. شو نبدأ فيه الآن؟`,
    ],
    witty: [
      `قرار جريء تراهن على الخوارزمية اليوم ${callAr}، بس مونتاجك يغطي على الكل.${memNote}`,
      `تذكير سريع: شرب الماء يحسّن أفكار الصور المصغرة. شربت ماء؟`,
    ],
  };

  const list = isAr ? bankAr[personality] : bankEn[personality];
  return {
    reply: list[tick % list.length],
    emotion: personality === 'playful' ? 'funny' : personality === 'gamer' ? 'excited' : 'supportive',
    memoryHint,
  };
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function formatTime(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(Math.round(num));
}

export function computeSetupQuality(equipped: EquippedUpgrades): number {
  let score = 26; // Starter damaged PC baseline
  const values = Object.values(equipped);
  for (const id of values) {
    const item = CATALOG_ITEMS.find((c) => c.id === id);
    if (item) score += item.qualityBonus;
  }
  return clamp(score, 10, 100);
}

export function computePcTier(equipped: EquippedUpgrades): number {
  const item = CATALOG_ITEMS.find((c) => c.id === equipped.pc);
  return item ? item.tier : 1;
}

export function computeRoomUpgradeCount(ownedItemIds: string[]): number {
  return ownedItemIds.filter((id) => {
    const item = CATALOG_ITEMS.find((c) => c.id === id);
    return item && (item.category === 'apartment' || item.category === 'decor' || item.category === 'furniture' || item.category === 'lighting');
  }).length;
}

export function computeFameLevel(subs: number): number {
  if (subs >= 1_000_000) return 10;
  if (subs >= 500_000) return 9;
  if (subs >= 250_000) return 8;
  if (subs >= 100_000) return 7;
  if (subs >= 50_000) return 6;
  if (subs >= 10_000) return 5;
  if (subs >= 2_500) return 4;
  if (subs >= 500) return 3;
  if (subs >= 100) return 2;
  return 1;
}

export function decayNeeds(needs: PlayerNeeds, gameMinutesDelta: number, hasGamingChair: boolean): PlayerNeeds {
  const hours = Math.max(0, gameMinutesDelta) / 60;
  const energyRate = hasGamingChair ? 3.2 : 4.4;
  const hunger = clamp(needs.hunger - hours * 3.8, 0, 100);
  const thirst = clamp(needs.thirst - hours * 5.2, 0, 100);
  const energy = clamp(needs.energy - hours * energyRate, 0, 100);
  const hygiene = clamp(needs.hygiene - hours * 2.5, 0, 100);
  const sleep = clamp(needs.sleep - hours * 3.6, 0, 100);

  let healthDelta = 0.2 * hours;
  if (hunger < 15) healthDelta -= 4 * hours;
  if (thirst < 15) healthDelta -= 6 * hours;
  if (sleep < 10) healthDelta -= 3 * hours;
  if (hygiene < 10) healthDelta -= 1.5 * hours;

  let moodDelta = -1.6 * hours;
  if (hunger < 25) moodDelta -= 3.2 * hours;
  if (thirst < 25) moodDelta -= 2.8 * hours;
  if (sleep < 20) moodDelta -= 3.5 * hours;
  if (energy < 20) moodDelta -= 2.4 * hours;
  if (hygiene < 20) moodDelta -= 2.0 * hours;
  if (hasGamingChair) moodDelta += 0.9 * hours;

  return {
    hunger,
    thirst,
    energy,
    hygiene,
    sleep,
    health: clamp(needs.health + healthDelta, 5, 100),
    mood: clamp((needs.mood ?? 80) + moodDelta, 5, 100),
  };
}

export function applyFoodAction(needs: PlayerNeeds, food: FoodKind): PlayerNeeds {
  const m = needs.mood ?? 80;
  switch (food) {
    case 'snack':
      return { ...needs, hunger: clamp(needs.hunger + 22, 0, 100), energy: clamp(needs.energy + 6, 0, 100), mood: clamp(m + 8, 0, 100) };
    case 'meal':
      return { ...needs, hunger: clamp(needs.hunger + 48, 0, 100), energy: clamp(needs.energy + 14, 0, 100), health: clamp(needs.health + 4, 0, 100), mood: clamp(m + 12, 0, 100) };
    case 'salad':
      return { ...needs, hunger: clamp(needs.hunger + 34, 0, 100), thirst: clamp(needs.thirst + 14, 0, 100), health: clamp(needs.health + 12, 0, 100), mood: clamp(m + 9, 0, 100) };
    case 'water':
      return { ...needs, thirst: clamp(needs.thirst + 52, 0, 100), health: clamp(needs.health + 4, 0, 100), mood: clamp(m + 4, 0, 100) };
    case 'coffee':
      return { ...needs, thirst: clamp(needs.thirst + 24, 0, 100), energy: clamp(needs.energy + 28, 0, 100), sleep: clamp(needs.sleep + 10, 0, 100), mood: clamp(m + 10, 0, 100) };
    case 'energy_drink':
      return { ...needs, thirst: clamp(needs.thirst + 30, 0, 100), energy: clamp(needs.energy + 38, 0, 100), health: clamp(needs.health - 3, 5, 100), mood: clamp(m + 14, 0, 100) };
  }
}

export function applyDailyAction(
  needs: PlayerNeeds,
  action: 'eat' | 'eat_food' | 'prepare_food' | 'drink' | 'shower' | 'wash_hands' | 'sleep' | 'sit_bed' | 'swim' | 'restaurant',
): PlayerNeeds {
  const m = needs.mood ?? 80;
  switch (action) {
    case 'eat':
    case 'eat_food':
      return { ...needs, hunger: clamp(needs.hunger + 38, 0, 100), energy: clamp(needs.energy + 8, 0, 100), mood: clamp(m + 10, 0, 100) };
    case 'prepare_food':
      return { ...needs, hunger: clamp(needs.hunger + 54, 0, 100), energy: clamp(needs.energy + 14, 0, 100), health: clamp(needs.health + 6, 0, 100), mood: clamp(m + 14, 0, 100) };
    case 'restaurant':
      return { ...needs, hunger: clamp(needs.hunger + 65, 0, 100), thirst: clamp(needs.thirst + 35, 0, 100), energy: clamp(needs.energy + 18, 0, 100), health: clamp(needs.health + 10, 0, 100), mood: clamp(m + 22, 0, 100) };
    case 'drink':
      return { ...needs, thirst: clamp(needs.thirst + 48, 0, 100), energy: clamp(needs.energy + 6, 0, 100), mood: clamp(m + 6, 0, 100) };
    case 'shower':
      return { ...needs, hygiene: 100, energy: clamp(needs.energy + 14, 0, 100), health: clamp(needs.health + 5, 0, 100), mood: clamp(m + 16, 0, 100) };
    case 'wash_hands':
      return { ...needs, hygiene: clamp(needs.hygiene + 28, 0, 100), health: clamp(needs.health + 3, 0, 100), mood: clamp(m + 6, 0, 100) };
    case 'sleep':
      return { ...needs, sleep: 100, energy: 100, health: clamp(needs.health + 22, 0, 100), hunger: clamp(needs.hunger - 12, 0, 100), thirst: clamp(needs.thirst - 14, 0, 100), mood: clamp(m + 24, 0, 100) };
    case 'sit_bed':
      return { ...needs, energy: clamp(needs.energy + 22, 0, 100), sleep: clamp(needs.sleep + 12, 0, 100), mood: clamp(m + 9, 0, 100) };
    case 'swim':
      return { ...needs, health: clamp(needs.health + 24, 0, 100), energy: clamp(needs.energy - 10, 0, 100), hygiene: clamp(needs.hygiene + 24, 0, 100), thirst: clamp(needs.thirst - 12, 0, 100), mood: clamp(m + 28, 0, 100) };
  }
}

export function tickDeliveries(deliveries: PendingDelivery[], dtSec: number): PendingDelivery[] {
  if (deliveries.length === 0) return deliveries;
  return deliveries.map((d) => {
    if (d.status !== 'delivering') return d;
    const next = Math.max(0, d.remainingSec - dtSec);
    if (next <= 0) {
      return { ...d, remainingSec: 0, status: 'arrived' };
    }
    return { ...d, remainingSec: next };
  });
}

export function calculateVideoProjection(params: {
  quality: number;
  subscribers: number;
  reputation: number;
  editedWithCapCut: boolean;
  category: VideoCategory;
  viralBoost: boolean;
  trendingMultiplier?: number;
}): { views: number; likes: number; dislikes: number; revenue: number; newSubs: number; retention: number } {
  const { quality, subscribers, reputation, editedWithCapCut, category, viralBoost, trendingMultiplier = 1.0 } = params;
  const categoryMult: Record<VideoCategory, number> = {
    Gaming: 1.18,
    Challenge: 1.25,
    Tech: 1.08,
    Tutorial: 1.0,
    Vlog: 0.96,
    Review: 1.12,
  };
  const editMult = editedWithCapCut ? 1.38 : 1.0;
  const viralMult = viralBoost ? 3.4 : 1.0;
  const trendMult = clamp(trendingMultiplier, 0.85, 2.2);
  const baseAudience = Math.max(45, subscribers * (0.42 + quality / 160));
  const views = Math.max(
    25,
    Math.round(baseAudience * (0.65 + quality / 95) * categoryMult[category] * editMult * viralMult * trendMult),
  );
  const likeRate = clamp(0.055 + quality / 1600 + reputation / 2600, 0.04, 0.16);
  const dislikeRate = clamp(0.018 - quality / 6500, 0.002, 0.035);
  const likes = Math.max(3, Math.round(views * likeRate));
  const dislikes = Math.max(0, Math.round(views * dislikeRate));
  const retention = clamp(Math.round(34 + quality * 0.45 + (editedWithCapCut ? 10 : 0)), 25, 92);
  const rpm = 2.4 + (category === 'Tech' || category === 'Review' ? 2.1 : 0.6) + (reputation / 45);
  const revenue = Math.round((views / 1000) * rpm * 100) / 100;
  const newSubs = Math.max(2, Math.round(views * clamp(0.035 + quality / 1800, 0.025, 0.12)));

  return { views, likes, dislikes, revenue, newSubs, retention };
}

// ---------- Dynamic Offline AI Comment & Chat Engine ----------

const COMMENT_TEMPLATES: Record<CommentPersonality, Record<'en' | 'ar' | 'ar-iq' | 'ar-gulf' | 'ar-eg' | 'ar-lev', string[]>> = {
  loyal: {
    en: ['Finally, a new video! Always here early.', 'Best video on your channel so far!', 'Never stop uploading. You deserve success.', 'Been here since day one!'],
    ar: ['أخيراً فيديو جديد! دائماً في الانتظار.', 'أفضل فيديو في قناتك حتى الآن!', 'لا تتوقف عن النشر، تستاهل كل النجاح.'],
    'ar-iq': ['أخيراً نزل فيديو جديد! چنت منتظره والله', 'أحلى فيديو بالقناة لحد هسة يا بطل!', 'استمر ولا توكف، راح توصل مليون!'],
    'ar-gulf': ['أخيراً نزل الفيديو! يعطيك العافية.', 'والله أبدعت، من أفضل الفيديوهات.', 'مستمرين بدعمك يا بطل!'],
    'ar-eg': ['أخيراً يا نجم! كنا مستنيين الفيديو ده.', 'أحلى فيديو عملته لحد دلوقتي، كمل!', 'أول تعليق ومن أول يوم معاك!'],
    'ar-lev': ['أخيراً نزل فيديو جديد! كتير اشتقنالك.', 'أحلى محتوى والله، كمل هيك!'],
  },
  new: {
    en: ['First time watching your channel. Keep going!', 'Just discovered this video, instant subscribe!', 'Is this your full-time channel?'],
    ar: ['أول مرة أتابع قناتك، استمر!', 'اكتشفت قناتك بالصدفة واشتركت فوراً!'],
    'ar-iq': ['أول مرة أشوف قناتك، خوش محتوى والله!', 'هسة اشتركت، استمر حبيبي.'],
    'ar-gulf': ['أول مرة أشوفك، محتواك رهيب!', 'تم الاشتراك، بالتوفيق!'],
    'ar-eg': ['أول مرة أتابعك، شغلك جامد بصراحة.', 'اشتركت علطول، نزل تاني!'],
    'ar-lev': ['أول مرة بمر على قناتك، حبيت الجو كتير!'],
  },
  critical: {
    en: ['The microphone quality needs improvement.', 'Good idea, but try faster pacing in the intro.', 'Your audio was slightly low compared to {game}.'],
    ar: ['جودة المايكروفون تحتاج تحسين قليلاً.', 'الفكرة جميلة لكن المونتاج يحتاج سرعة أكثر في البداية.'],
    'ar-iq': ['المايك يرادله شوية تطوير، بس الفكرة كلش حلوة.', 'الصوت مال لعبة شوية عالي على صوتك.'],
    'ar-gulf': ['التصوير زين بس المايك يحتاج ترقية.', 'لو تقصر المقدمة يكون الفيديو أروع.'],
    'ar-eg': ['فكرة جامدة بس المايك محتاج يتظبط شوية.', 'حاول تسرّع الإيقاع في أول دقيقة.'],
    'ar-lev': ['الفيديو حلو بس لو تحسن المايك بصير احترافي أكتر.'],
  },
  funny: {
    en: ['Why is this video so short? I finished my snacks!', 'That last moment was hilarious!', 'My Wi-Fi lagged just watching that play.'],
    ar: ['ليش الفيديو قصير؟ خلصت أكلي بسرعة!', 'اللقطة الأخيرة مو طبيعية ضحكتني!'],
    'ar-iq': ['شكد قصير الفيديو، بعدني ما خلصت الجاي!', 'هاذ آخر مشهد متت من الضحك!'],
    'ar-gulf': ['ليش قصير ياخوي؟ توني بديت أندمج!', 'آخر لقطة خرافية والله!'],
    'ar-eg': ['هو خلص بسرعة ليه؟ لسه ما كملتش الأكل!', 'آخر حتة دي فصلتني ضحك!'],
    'ar-lev': ['ليش خلص بسرعة؟ كتير اندمجت معه!'],
  },
  supportive: {
    en: ['Your content keeps getting better every upload!', 'Ignore the haters, you are doing great.', 'Huge improvement in editing!'],
    ar: ['محتواك يتحسن مع كل فيديو جديد!', 'لا تهتم للنقد السلبي، أنت مبدع.'],
    'ar-iq': ['والله يوم عن يوم شغلك يصير أقوى!', 'لا تباوع للسلبيين، استمر يا بطل.'],
    'ar-gulf': ['تطور كبير جداً بالمونتاج، كفو!', 'مبدع كالعادة، بالتوفيق!'],
    'ar-eg': ['مستواك بيعلى جامد كل فيديو!', 'ملكش دعوة بالكلام الوحش، أنت صح!'],
    'ar-lev': ['كتير عم تتطور بالمونتاج، يعطيك العافية!'],
  },
  sarcastic: {
    en: ['Nice upload schedule… see you next century!', 'Pro gamer move… right after missing twice. Still subscribed.', 'Did you edit this on a toaster? Kinda iconic though.'],
    ar: ['جدول نشر ممتاز… نشوفك السنة الجاية!', 'حركة أسطورية بعد ثلاث محاولات، بس لسه أحب القناة.'],
    'ar-iq': ['خوش التزام بالنشر، نشوفك بالعطلة الجاية!', 'مونتاج خفيف بس الجو يضحك، اشتركت.'],
    'ar-gulf': ['ملتزم ما شاء الله، نشوفك الشهر الجاي!', 'اللعب يبيله قهوة، بس استمتعت صراحة.'],
    'ar-eg': ['إيه الحلاوة دي، نشوف الفيديو الجاي في رمضان!', 'التصوير تعبان شوية بس دمك خفيف.'],
    'ar-lev': ['ما شاء الله شو ملتزم بالتنزيل، بس عنجد استمتعت!'],
  },
  angry: {
    en: ['Where have you been? Stop delaying uploads!', 'Play {game} properly next time!', 'Too repetitive, try a new challenge!'],
    ar: ['وين كنت؟ تأخرت كثير عن النشر!', 'المحتوى بدأ يتكرر، نريد تحدياً جديداً!'],
    'ar-iq': ['وينك صارلك فترة مختفي؟ لا تتأخر هيج!', 'نريد تحدي جديد ومختلف مو نفس الفكرة.'],
    'ar-gulf': ['تأخرت علينا كثير، نبغى التزام أكثر.', 'غير اللعبة المرة الجاية!'],
    'ar-eg': ['بتغيب ليه كده؟ نزل فيديوهات أكتر!', 'غير الفكرة شوية يا عم!'],
    'ar-lev': ['ليه عم تتأخر كتير بالتنزيل؟ نزل أكثر!'],
  },
  competitor: {
    en: ['Solid {game} video! Let us run a collab soon.', 'Good framing, though my edit was a bit faster. Respect!', 'Want to do a head-to-head challenge?'],
    ar: ['فيديو قوي في {game}! شرايك نتعاون قريب؟', 'شغل نظيف ومنافسة حلوة بين القنوات.'],
    'ar-iq': ['خوش فيديو بـ {game}، شرايك نطلع بث مشترك؟', 'منافسة شريفة يا بطل، شغلك حلو.'],
    'ar-gulf': ['أداء قوي! لو تبغى تعاون قريب كلمني.', 'شغل نظيف والله، بالتوفيق لك.'],
    'ar-eg': ['جامد الفيديو ده! إيه رأيك في كولاب قريب؟', 'منافسة قوية بس شغل محترم.'],
    'ar-lev': ['برافو عليك، شو رأيك نعمل فيديو مشترك قريب؟'],
  },
  technical: {
    en: ['What are your PC specifications?', 'Looks like crisp 60fps. Are you using an RTX card?', 'Drop your OBS bitrate and mic settings!'],
    ar: ['ما هي مواصفات حاسوبك؟', 'الأداء سلس 60 إطار، شنو كارت الشاشة اللي تستخدمه؟'],
    'ar-iq': ['شنو مواصفات حاسبتك؟ الأداء كلش سلس.', 'شنو إعدادات المونتاج والمايك اللي عندك؟'],
    'ar-gulf': ['وش مواصفات البي سي عندك؟ ما شاء الله ناعم.', 'كم الفريمات في {game}؟'],
    'ar-eg': ['إيه مواصفات الجهاز بتاعك؟ الفريمات ثابتة ما شاء الله.', 'بتصور ببرنامج إيه وإعدادات إيه؟'],
    'ar-lev': ['شو مواصفات جهازك؟ الأداء كتير سلس.'],
  },
  curious: {
    en: ['We need a part two! When are you going live?', 'Show us your gaming room setup next!', 'How long did this video take to edit?'],
    ar: ['نحتاج جزءاً ثانياً! متى البث المباشر القادم؟', 'ورّينا جولة في غرفتك وتجهيزاتك!'],
    'ar-iq': ['نريد جزء ثاني! شوكت تفتح بث مباشر؟', 'صورلنا غرفتك والتجهيزات الجديدة.'],
    'ar-gulf': ['نبغى جزء ثاني! متى اللايف؟', 'كم ساعة أخذ منك المونتاج؟'],
    'ar-eg': ['عايزين جزء تاني! هتطلع لايف إمتى؟', 'فرجنا على السيت أب بتاعك!'],
    'ar-lev': ['بدنا جزء تاني! إيمتى اللايف الجاي؟'],
  },
};

function pick<T>(arr: T[], seedIndex: number): T {
  return arr[Math.abs(seedIndex) % arr.length];
}

const ARABIC_DIALECTS: ViewerDialect[] = ['ar', 'ar-iq', 'ar-gulf', 'ar-eg', 'ar-lev'];

export function generateCommentsForVideo(params: {
  video: Pick<VideoRecord, 'id' | 'title' | 'gameTitle' | 'quality' | 'category' | 'editedWithCapCut'>;
  subscribers: number;
  hasGoodMic: boolean;
  memories: Record<string, string[]>;
  day: number;
  seedOffset?: number;
  lang?: Language;
}): VideoComment[] {
  const { video, subscribers, hasGoodMic, memories, day, seedOffset = 0, lang = 'en' } = params;
  const allChars = getVirtualCharacters();
  // Strictly enforce selected game language: EN -> English profiles & text; AR -> Arabic profiles & text
  const langChars = lang === 'ar'
    ? allChars.filter((c) => c.dialect !== 'en')
    : allChars.filter((c) => c.dialect === 'en');
  const pool = langChars.length > 0 ? langChars : allChars;

  const count = clamp(Math.round(5 + video.quality / 14 + Math.log10(Math.max(10, subscribers)) * 2.5), 5, 16);
  const comments: VideoComment[] = [];

  for (let i = 0; i < count; i++) {
    const idx = (i * 17 + seedOffset * 13 + video.title.length * 7 + day * 5) % pool.length;
    const viewer: VirtualCharacter = pool[idx];
    let personality = viewer.commentPersonality;
    if (video.quality < 42 && i % 3 === 0) personality = 'critical';
    if (video.quality >= 70 && (personality === 'angry' || personality === 'critical') && i % 2 === 0) {
      personality = 'supportive';
    }
    const dialect: ViewerDialect = lang === 'en' ? 'en' : (viewer.dialect === 'en' ? ARABIC_DIALECTS[i % ARABIC_DIALECTS.length] : viewer.dialect);
    let text = pick(COMMENT_TEMPLATES[personality][dialect], idx + i);
    text = text.replace('{game}', video.gameTitle);

    if (personality === 'critical' && hasGoodMic && (text.toLowerCase().includes('mic') || text.includes('المايك'))) {
      text = lang === 'en'
        ? 'Your new mic sounds super clean! Maybe add a bit more b-roll.'
        : 'المايك الجديد صوته صافي جداً! لو تضيف لقطات أكثر يكون خيالي.';
    }

    const mem = memories[viewer.id];
    if (mem && mem.length > 0 && i === 0) {
      text = lang === 'en'
        ? `${text} Glad you remembered ${mem[mem.length - 1]}!`
        : `${text} شكراً إنك تذكرت ${mem[mem.length - 1]}!`;
    }

    const replies: CommentReply[] = [];
    if (i % 2 === 0) {
      const replier = pool[(idx + 7) % pool.length];
      const agree = replier.criticismLevel < 0.5;
      const rText = lang === 'en'
        ? (agree ? 'Totally agree with this!' : 'Actually I thought the pacing was really solid.')
        : (agree ? 'أتفق معاك 100%!' : 'الصراحة أشوف الإيقاع والمونتاج رهيبين.');
      replies.push({
        id: `rep_${video.id}_${i}_1`,
        authorId: replier.id,
        authorName: replier.displayName,
        authorColor: replier.avatarColor,
        initials: replier.initials,
        isOwner: false,
        text: rText,
        likes: 1 + (idx % 9),
        likedByOwner: false,
        createdAtDay: day,
        createdAtMinute: (i * 13) % 60,
      });
    }

    comments.push({
      id: `cmt_${video.id}_${i}`,
      videoId: video.id,
      authorId: viewer.id,
      authorName: viewer.displayName,
      authorColor: viewer.avatarColor,
      initials: viewer.initials,
      personality,
      dialect,
      text,
      likes: Math.max(0, Math.round((video.quality / 12) + ((idx + 3) % 18))),
      likedByOwner: false,
      pinned: false,
      reported: false,
      createdAtLabel: i === 0
        ? (lang === 'ar' ? 'الآن' : 'Just now')
        : (lang === 'ar' ? `منذ ${i * 7} د` : `${i * 7}m ago`),
      replies,
    });
  }

  return comments;
}

const LIVE_EVENT_LINES_EN: Record<string, string[]> = {
  general: [
    'Hello everyone!', 'Welcome to the stream!', 'What is up chat!', 'First time joining your stream!',
    'Everyone, hit the like button!', 'This stream is amazing!', 'Greetings from Iraq!',
    'Who has been here since the beginning?', 'Read my comment!', 'What are your PC specs?',
  ],
  win: ['Amazing! You are a beast!', 'Legendary victory!', 'LET’S GOOOO!', 'Clutch king right here!'],
  lose: ['It is okay, you will win next time.', 'What was that gameplay?', 'NOOO, YOU LOST!', 'Focus on the next match!'],
  funny: ['HAHA that reaction cracked me up!', 'Clip that moment immediately!', 'Chat is going wild right now!'],
  gear: ['Show us the new setup!', 'How much did it cost?', 'Those specifications are insane!', 'Audio sounds SO crisp now!'],
  afk: ['Where did you go?', 'Is your microphone disconnected?', 'Everything okay?'],
  milestone: ['W STREAM! Huge milestone!', 'Congrats on growing so fast!', 'Don’t end the stream!'],
};

const LIVE_EVENT_LINES_AR: Record<string, string[]> = {
  general: [
    'هلا بالجميع!', 'منور البث يا بطل!', 'تحياتي من العراق!', 'كم فريم عندك؟',
    'أول مرة أحضر بثك، استمر!', 'الكل يضغط لايك للبث!', 'شنو مواصفات حاسبتك؟', 'اقرأ تعليقي يا مبدع!',
  ],
  win: ['والله أسطورة! فوز خيالي!', 'يا وحش ما شاء الله!', 'كفو عليك، أداء جبار!'],
  lose: ['ما عليه الجاية أحسن!', 'ركز بالگيم الجاي!', 'لقطة قريبة جداً، تعوضها!'],
  funny: ['متت من الضحك، قصوا اللقطة!', 'مو طبيعي هاذ الموقف!', 'الشات مولع ضحك!'],
  gear: ['ورّينا التجهيزات الجديدة!', 'مواصفات جبارة ما شاء الله!', 'الصوت صار صافي جداً!'],
  afk: ['وين رحت؟ المايك طفى؟', 'كلشي تمام؟', 'ننتظرك ترجع للبث!'],
  milestone: ['مبروك الإنجاز الكبير!', 'لا تنهي البث!', 'بث أسطوري وتطور سريع!'],
};

export function generateLiveChatLine(params: {
  eventType: 'general' | 'win' | 'lose' | 'funny' | 'gear' | 'afk' | 'milestone';
  tickIndex: number;
  modIds: string[];
  bannedIds: string[];
  wordFilter: boolean;
  gameTitle: string;
  lang?: Language;
}): LiveChatLine {
  const { eventType, tickIndex, modIds, bannedIds, wordFilter, gameTitle, lang = 'en' } = params;
  const allChars = getVirtualCharacters().filter((c) => !bannedIds.includes(c.id));
  const langChars = lang === 'ar'
    ? allChars.filter((c) => c.dialect !== 'en')
    : allChars.filter((c) => c.dialect === 'en');
  const pool = langChars.length > 0 ? langChars : (allChars.length > 0 ? allChars : getVirtualCharacters());
  const viewer = pool[(tickIndex * 23 + eventType.length * 11) % pool.length];

  const bank = lang === 'ar' ? LIVE_EVENT_LINES_AR : LIVE_EVENT_LINES_EN;
  let lines = bank[eventType] ?? bank.general;
  if (wordFilter) {
    lines = lines.filter((l) => !/NOOO|What was that|المايك طفى/i.test(l));
    if (lines.length === 0) lines = bank.general;
  }

  let text = pick(lines, tickIndex + viewer.accountAgeDays);
  if (eventType === 'general' && tickIndex % 5 === 0) {
    text = lang === 'en' ? `Play ${gameTitle} harder! How much FPS?` : `أبدعت في ${gameTitle}! كم الفريمات؟`;
  }

  const isGift = tickIndex > 0 && tickIndex % 9 === 0;
  const isMod = modIds.includes(viewer.id);
  const badge: LiveChatLine['badge'] = isGift
    ? 'gift'
    : isMod
      ? 'mod'
      : viewer.isSubscribed
        ? 'sub'
        : undefined;

  const giftPrefix = lang === 'ar' ? 'أرسل هدية دعم! ' : 'Sent a Super Gift! ';

  return {
    id: `live_${Date.now()}_${tickIndex}`,
    authorId: viewer.id,
    authorName: viewer.displayName,
    authorColor: viewer.avatarColor,
    initials: viewer.initials,
    personality: viewer.livePersonality as LivePersonality,
    text: isGift ? `${giftPrefix}${text}` : text,
    badge,
    giftAmount: isGift ? [5, 10, 20, 50][tickIndex % 4] : undefined,
  };
}

export function generateDelayedTikTokComment(postCaption: string, tickIndex: number, lang: Language): TikTokComment {
  const all = getVirtualCharacters();
  const pool = lang === 'ar' ? all.filter((c) => c.dialect !== 'en') : all.filter((c) => c.dialect === 'en');
  const viewer = pool[(tickIndex * 19 + postCaption.length) % pool.length];
  const enLines = [
    'This just hit my For You page! Instant follow.',
    'Wait that transition was actually insane!',
    'Can you drop a tutorial on how you recorded this?',
    'Underrated creator right here!',
    'Commenting early before this hits 100K views!',
    'Bro what camera/mic setup is this?',
  ];
  const arLines = [
    'ظهر لي في صفحة لك! متابعة فورية.',
    'والله المونتاج والانتقال خيالي!',
    'ممكن شرح كيف صورت هذا المقطع؟',
    'صانع محتوى مظلوم إعلامياً، استمر!',
    'تعليق مبكر قبل ما يوصل 100K مشاهدة!',
    'شو نوع المايك والكاميرا اللي تستخدمهم؟',
  ];
  return {
    id: `ttc_ai_${Date.now()}_${tickIndex}`,
    author: viewer.displayName,
    color: viewer.avatarColor,
    text: pick(lang === 'ar' ? arLines : enLines, tickIndex),
    time: lang === 'ar' ? 'الآن' : 'Just now',
    likes: 1 + (tickIndex % 7),
    replies: [],
  };
}

export function generateMessageReply(
  archetype: string,
  userText: string,
  lang: Language,
  playerGender: 'male' | 'female' = 'male',
  playerName = '',
): string {
  const lower = userText.toLowerCase();
  const isFem = playerGender === 'female';
  const cleanName = playerName.trim();
  const tagEn = cleanName ? `, ${cleanName}` : (isFem ? ', sis' : ', bro');
  const tagAr = cleanName ? ` يا ${cleanName}` : (isFem ? ' يا بطلة' : ' يا بطل');
  if (lang === 'ar') {
    if (lower.includes('فيديو') || lower.includes('قناة')) return `حماسي عالي للفيديو القادم${tagAr}! خبرني أول ما ينزل.`;
    if (lower.includes('بث') || lower.includes('لايف')) return `أكيد راح أحضر البث المباشر! بالتوفيق${tagAr}.`;
    if (lower.includes('سعر') || lower.includes('رعاية') || archetype === 'sponsor') return `ممتاز${tagAr}، إذا قبلت العرض راح يتم تحويل المكافأة فوراً.`;
    if (archetype === 'famous_yt') return `${isFem ? 'استمري' : 'استمر'} بهذا الالتزام${tagAr}، الجودة والصوت أهم شي بالنمو السريع.`;
    return `سمعتك${tagAr}! كل التوفيق في تطوير قناتك اليوم.`;
  }
  if (lower.includes('video') || lower.includes('upload')) return `Hyped for the next upload${tagEn}! Let me know when it drops.`;
  if (lower.includes('live') || lower.includes('stream')) return `Count me in for the stream${tagEn}! Drop a link when you go live.`;
  if (lower.includes('deal') || lower.includes('sponsor') || archetype === 'sponsor') return `Awesome${tagEn} — accept the offer card above and the payout transfers right away.`;
  if (archetype === 'famous_yt') return `Keep grinding daily${tagEn}. Audio clarity and consistency win long term.`;
  return `Got you${tagEn}! Good luck leveling up the channel today.`;
}

export function buildDynamicMessage(
  reason: 'upload' | 'milestone' | 'new_pc' | 'inactivity' | 'stream_glitch',
  lang: Language,
  detail: string,
): string {
  const dict = {
    upload: {
      en: `I just watched "${detail}"! That one is going to rack up views fast.`,
      ar: `توني شفت "${detail}"! أتوقع هذا الفيديو يجيب مشاهدات قوية.`,
    },
    milestone: {
      en: `Congratulations on reaching ${detail} subscribers! Don't forget us at 1M!`,
      ar: `مبروك وصولك إلى ${detail} مشترك! لا تنسانا بالمليون!`,
    },
    new_pc: {
      en: `Congrats on the new setup (${detail})! Now we expect pro editing!`,
      ar: `مبروك الجهاز الجديد (${detail})! هسة ننتظر مونتاج أسطوري!`,
    },
    inactivity: {
      en: `Where have you been? You haven't uploaded in a while — come back soon!`,
      ar: `وينك صارلك فترة ما تنزل؟ ننتظرك ترجع قريب!`,
    },
    stream_glitch: {
      en: `Heard there was a glitch during your stream. Don't stress, check audio settings!`,
      ar: `سمعت صار خلل بسيط بالبث، لا تهتم وتأكد من إعدادات الصوت.`,
    },
  };
  return dict[reason][lang];
}

export function updateMissionProgress(missions: Mission[], state: Pick<
  GameSaveData,
  'channel' | 'ownedItemIds' | 'equipped' | 'streamsCompleted' | 'sponsorshipsCompleted' | 'collabsCompleted' | 'capCutExports'
>): Mission[] {
  const hasMic = state.equipped.mic !== 'mic_none';
  const pcTier = computePcTier(state.equipped);
  const roomCount = computeRoomUpgradeCount(state.ownedItemIds);

  return missions.map((m) => {
    let progress = m.progress;
    switch (m.metric) {
      case 'videos_published':
        progress = state.channel.videos.filter((v) => v.status === 'published').length;
        break;
      case 'total_views':
        progress = state.channel.totalViews;
        break;
      case 'subscribers':
        progress = state.channel.subscribers;
        break;
      case 'has_mic':
        progress = hasMic ? 1 : 0;
        break;
      case 'pc_tier':
        progress = pcTier;
        break;
      case 'streams_done':
        progress = state.streamsCompleted;
        break;
      case 'sponsorships':
        progress = state.sponsorshipsCompleted;
        break;
      case 'room_upgrades':
        progress = roomCount;
        break;
      case 'collabs':
        progress = state.collabsCompleted;
        break;
      case 'capcut_exports':
        progress = state.capCutExports;
        break;
    }
    return { ...m, progress: Math.min(m.target, progress) };
  });
}

export function pickRandomEvent(day: number, subscribers: number): RandomEvent {
  const pool: RandomEvent[] = [
    {
      id: `ev_viral_${day}`,
      title: 'A video went viral!',
      titleAr: 'انتشر أحد فيديوهاتك بشكل واسع!',
      description: 'The algorithm pushed your latest upload to thousands of new feeds.',
      descriptionAr: 'الخوارزمية رفعت آخر فيديو لك لآلاف المشاهدين الجدد.',
      kind: 'viral',
      subsDelta: Math.max(25, Math.round(subscribers * 0.25)),
      rewardCash: 160,
      reputationDelta: 6,
      primaryLabel: 'Celebrate & Pin Comment',
      primaryLabelAr: 'احتفل وثبّت تعليقاً',
    },
    {
      id: `ev_sponsor_${day}`,
      title: 'Brand Sponsorship Offer',
      titleAr: 'عرض رعاية إعلانية جديد',
      description: 'A gaming energy drink brand wants a quick 30-second mention.',
      descriptionAr: 'شركة ألعاب تطلب إعلاناً سريعاً لمدة 30 ثانية.',
      kind: 'sponsor',
      rewardCash: Math.max(200, Math.round(180 + Math.sqrt(subscribers) * 14)),
      reputationDelta: 2,
      primaryLabel: 'Accept Deal',
      primaryLabelAr: 'قبول العرض',
      secondaryLabel: 'Decline',
      secondaryLabelAr: 'رفض',
    },
    {
      id: `ev_sub_wave_${day}`,
      title: 'Sudden Subscriber Wave',
      titleAr: 'موجة مشتركين مفاجئة',
      description: 'A clip of your gameplay was shared in a big community group.',
      descriptionAr: 'تمت مشاركة مقطع من لعبك في مجموعة كبيرة.',
      kind: 'sub_wave',
      subsDelta: Math.max(18, Math.round(18 + subscribers * 0.12)),
      reputationDelta: 4,
      primaryLabel: 'Thank Viewers',
      primaryLabelAr: 'اشكر المتابعين',
    },
    {
      id: `ev_glitch_${day}`,
      title: 'Minor Audio Glitch',
      titleAr: 'مشكلة تقنية بسيطة بالصوت',
      description: 'Viewers noticed a hum in your recording setup. Fix it for reputation.',
      descriptionAr: 'لاحظ المشاهدون تشويشاً بسيطاً بالصوت.',
      kind: 'glitch',
      rewardCash: -40,
      reputationDelta: -4,
      primaryLabel: 'Quick Audio Fix (-$40)',
      primaryLabelAr: 'إصلاح سريع (-$40)',
      secondaryLabel: 'Ignore for Now',
      secondaryLabelAr: 'تجاهل حالياً',
    },
    {
      id: `ev_collab_${day}`,
      title: 'Creator Collab Invite',
      titleAr: 'دعوة تعاون من يوتيوبر',
      description: 'A rising creator invited you to a weekend challenge stream.',
      descriptionAr: 'صانع محتوى صاعد يدعوك لتحدي نهاية الأسبوع.',
      kind: 'collab',
      subsDelta: Math.max(30, Math.round(25 + subscribers * 0.18)),
      rewardCash: 130,
      reputationDelta: 5,
      primaryLabel: 'Join Challenge',
      primaryLabelAr: 'انضم للتحدي',
      secondaryLabel: 'Maybe Later',
      secondaryLabelAr: 'لاحقاً',
    },
  ];
  return pool[day % pool.length];
}

export function serializeSave(data: GameSaveData): string {
  return JSON.stringify({ ...data, savedAt: new Date().toISOString() });
}

export function parseSave(raw: string | null): GameSaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    if (!parsed || typeof parsed.cash !== 'number' || !parsed.channel || !parsed.needs || !parsed.character) {
      return null;
    }
    const normalizedChar = normalizeCharacter(parsed.character);
    const savedCharsRaw = Array.isArray(parsed.savedCharacters) && parsed.savedCharacters.length > 0
      ? parsed.savedCharacters.map(normalizeCharacter)
      : [normalizedChar];
    const savedCharacters = upsertSavedCharacter(savedCharsRaw, normalizedChar);
    const fresh = createNewGameSave(normalizedChar, { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) });
    return {
      ...fresh,
      ...parsed,
      character: normalizedChar,
      savedCharacters,
      activeCharacterId: parsed.activeCharacterId || normalizedChar.id,
      equipped: { ...DEFAULT_EQUIPPED, ...(parsed.equipped ?? {}) },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        keyBindings: {
          ...DEFAULT_KEY_BINDINGS,
          ...(parsed.settings?.keyBindings ?? {}),
        },
        uiTheme: {
          ...DEFAULT_UI_THEME,
          ...(parsed.settings?.uiTheme ?? {}),
        },
      },
      needs: { ...fresh.needs, ...parsed.needs, mood: parsed.needs.mood ?? 85 },
      channel: {
        ...fresh.channel,
        ...parsed.channel,
        watchHistory: parsed.channel.watchHistory ?? [],
        playlists: parsed.channel.playlists ?? fresh.channel.playlists,
        monetized: parsed.channel.monetized ?? false,
        tutorialSeen: parsed.channel.tutorialSeen ?? false,
      },
      pendingDeliveries: parsed.pendingDeliveries ?? [],
      installedGameIds: parsed.installedGameIds ?? fresh.installedGameIds,
      tiktokProfile: parsed.tiktokProfile ?? fresh.tiktokProfile,
      osNotifications: parsed.osNotifications ?? fresh.osNotifications,
      recycleBin: parsed.recycleBin ?? fresh.recycleBin,
      companion: parsed.companion ? { ...fresh.companion!, ...parsed.companion } : fresh.companion,
      deskRotations: parsed.deskRotations ?? {},
      liveChatWindow: parsed.liveChatWindow ? { ...DEFAULT_LIVE_CHAT_WIN, ...parsed.liveChatWindow } : { ...DEFAULT_LIVE_CHAT_WIN },
      videoResumeTimes: parsed.videoResumeTimes ?? {},
      youtubeSearchHistory: parsed.youtubeSearchHistory ?? [],
      externalVideoHistory: parsed.externalVideoHistory ?? [],
      externalPlaylists: parsed.externalPlaylists ?? fresh.externalPlaylists,
      footballCareer: parsed.footballCareer ? { ...DEFAULT_FOOTBALL_CAREER, ...parsed.footballCareer } : { ...DEFAULT_FOOTBALL_CAREER },
      openWorldSave: parsed.openWorldSave ?? fresh.openWorldSave,
      aiFriendsState: parsed.aiFriendsState?.length ? parsed.aiFriendsState : DEFAULT_AI_FRIENDS.map((f) => ({ ...f })),
      activeArcadeGame: parsed.activeArcadeGame ?? null,
      placedItems: Array.isArray(parsed.placedItems) ? parsed.placedItems : [],
      cameraMode: parsed.cameraMode === 'tpp' || parsed.cameraMode === 'free' ? parsed.cameraMode : 'fpp',
      waterBottleLevel: typeof parsed.waterBottleLevel === 'number'
        ? Math.max(0, Math.min(1, parsed.waterBottleLevel))
        : 1,
      instagramPosts: parsed.instagramPosts?.length ? parsed.instagramPosts : fresh.instagramPosts,
      instagramStories: parsed.instagramStories?.length ? parsed.instagramStories : fresh.instagramStories,
      instagramFollowers: typeof parsed.instagramFollowers === 'number' ? parsed.instagramFollowers : fresh.instagramFollowers,
      instagramProfile: parsed.instagramProfile ? { ...fresh.instagramProfile!, ...parsed.instagramProfile } : fresh.instagramProfile,
      instagramDMs: parsed.instagramDMs?.length ? parsed.instagramDMs : fresh.instagramDMs,
      instagramNotifications: parsed.instagramNotifications?.length ? parsed.instagramNotifications : fresh.instagramNotifications,
      aiPreferences: parsed.aiPreferences ? { ...DEFAULT_AI_PREFERENCES, ...parsed.aiPreferences } : fresh.aiPreferences,
      wishlistGameIds: parsed.wishlistGameIds ?? fresh.wishlistGameIds,
      activeDownloads: parsed.activeDownloads ?? [],
      apartmentTransforms: parsed.apartmentTransforms ?? {},
      friendsList: parsed.friendsList?.length ? parsed.friendsList : fresh.friendsList,
      friendRequests: parsed.friendRequests?.length ? parsed.friendRequests : fresh.friendRequests,
      bank: parsed.bank ? { ...fresh.bank!, ...parsed.bank, ledger: Array.isArray(parsed.bank.ledger) ? parsed.bank.ledger : [] } : fresh.bank,
      utilityBills: Array.isArray(parsed.utilityBills) && parsed.utilityBills.length > 0 ? parsed.utilityBills : fresh.utilityBills,
      trendingTopics: Array.isArray(parsed.trendingTopics) && parsed.trendingTopics.length > 0 ? parsed.trendingTopics : generateTrendingTopics(parsed.day ?? 1),
      competitors: Array.isArray(parsed.competitors) && parsed.competitors.length > 0 ? parsed.competitors : fresh.competitors,
      sponsorContracts: Array.isArray(parsed.sponsorContracts) && parsed.sponsorContracts.length > 0 ? parsed.sponsorContracts : fresh.sponsorContracts,
      playerPos: parsed.playerPos && typeof parsed.playerPos.x === 'number' && typeof parsed.playerPos.z === 'number'
        ? parsed.playerPos
        : undefined,
      lastBilledDay: typeof parsed.lastBilledDay === 'number' ? parsed.lastBilledDay : (parsed.day ?? 1),
    };
  } catch {
    return null;
  }
}

export function parseExternalMediaUrl(raw: string): {
  kind: 'youtube' | 'mp4' | 'webm' | 'hls' | 'unknown';
  embedId?: string;
  safeUrl: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'unknown', safeUrl: '' };
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { kind: 'unknown', safeUrl: '' };
    const host = u.hostname.toLowerCase();
    if (host.includes('youtube.com') || host === 'youtu.be') {
      let id = '';
      if (host === 'youtu.be') id = u.pathname.replace('/', '');
      else if (u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2] || '';
      else id = u.searchParams.get('v') || '';
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'youtube', embedId: id, safeUrl: u.toString() };
      }
    }
    const lowerPath = u.pathname.toLowerCase();
    if (lowerPath.endsWith('.m3u8')) return { kind: 'hls', safeUrl: u.toString() };
    if (lowerPath.endsWith('.webm')) return { kind: 'webm', safeUrl: u.toString() };
    if (lowerPath.endsWith('.mp4') || lowerPath.endsWith('.mov')) return { kind: 'mp4', safeUrl: u.toString() };
    return { kind: 'unknown', safeUrl: u.toString() };
  } catch {
    return { kind: 'unknown', safeUrl: '' };
  }
}

export function computeBallShotTrajectory(params: {
  power: number; // 0..1
  aimX: number; // -1..1
  spin: number; // -1..1
  shootingSkill: number; // 1..99
}): { vx: number; vy: number; curve: number; accuracyError: number } {
  const p = Math.max(0.2, Math.min(1, params.power));
  const skillFactor = Math.max(0.25, params.shootingSkill / 99);
  const accuracyError = (1 - skillFactor) * 0.08 * (params.power > 0.85 ? 1.5 : 0.7);
  return {
    vx: (params.aimX + params.spin * 0.16) * (6.2 + p * 5.2),
    vy: -(7.2 + p * 7.8),
    curve: params.spin * 3.8,
    accuracyError,
  };
}

export function evaluateGoalkeeperDive(params: {
  keeperX: number;
  ballX: number;
  diveReach: number; // 0.35..1.2
  reflexSkill: number; // 1..99
  positioningSkill: number; // 1..99
}): { saved: boolean; catchClean: boolean; distance: number } {
  const effectiveReach = params.diveReach + (params.reflexSkill + params.positioningSkill) / 420;
  const distance = Math.abs(params.keeperX - params.ballX);
  const saved = distance <= effectiveReach;
  const catchClean = saved && distance <= effectiveReach * 0.58;
  return { saved, catchClean, distance };
}

export function advanceTournamentStage(
  stage: 'Group Stage' | 'Quarterfinal' | 'Semifinal' | 'Final' | 'Champion',
  won: boolean,
): 'Group Stage' | 'Quarterfinal' | 'Semifinal' | 'Final' | 'Champion' {
  if (!won) return 'Group Stage';
  switch (stage) {
    case 'Group Stage': return 'Quarterfinal';
    case 'Quarterfinal': return 'Semifinal';
    case 'Semifinal': return 'Final';
    case 'Final': return 'Champion';
    case 'Champion': return 'Champion';
  }
}

export function generateProactiveFriendMessage(params: {
  friendName: string;
  lang: Language;
  subscribers: number;
  videosCount: number;
  installedGamesCount: number;
  seed: number;
}): string {
  const isAr = params.lang === 'ar';
  const arPool = [
    `هلا! شفت قناتك وصلت ${params.subscribers} مشترك، شو خطتك للفيديو الجاي؟`,
    `كيف يومك اليوم؟ صار عندك ${params.videosCount} فيديو، لا تنسى تاخذ استراحة وتشرب مي.`,
    params.installedGamesCount > 0
      ? `جربت تفتح لعبة عالم مفتوح أو كرة قدم من مكتبتك؟ راح تطلع لقطات رهيبة للبث!`
      : `شفت متجر MAHDI TV الجديد؟ بيه لعبة عالم مفتوح ولعبة كرة قدم وحارس مرمى!`,
    `متى ناوي تفتح بث مباشر؟ أنا جاهز أدخل وأشجعك من أول دقيقة!`,
  ];
  const enPool = [
    `Hey! Your channel just hit ${params.subscribers} subscribers — what's next on the schedule?`,
    `How's your day going? You already have ${params.videosCount} videos uploaded. Remember to hydrate!`,
    params.installedGamesCount > 0
      ? `Ready to stream one of your installed games? Football Career or Open City would make awesome content!`
      : `Have you checked MAHDI TV lately? There is a free Open World city game and a Football/Goalkeeper career!`,
    `When are you going LIVE next? Drop the stream whenever you're ready, I'll hop in chat!`,
  ];
  const pool = isAr ? arPool : enPool;
  return pool[Math.abs(params.seed) % pool.length];
}

export function loadSaveFromStorage(): GameSaveData | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseSave(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export const SETTINGS_STORAGE_KEY = 'lifegamer_settings_v1';

export function loadSettingsPreference(): GameSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      closeBehavior: parsed.closeBehavior === 'exit_app' ? 'exit_app' : 'minimize_to_tray',
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings ?? {}),
      },
      uiTheme: {
        ...DEFAULT_UI_THEME,
        ...(parsed.uiTheme ?? {}),
      },
    };
  } catch {
    return null;
  }
}

export function persistSettingsPreference(settings: GameSettings): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function persistSaveToStorage(data: GameSaveData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(data));
    return true;
  } catch {
    return false;
  }
}

/** Returns 60% resale cash value for an owned catalog item. */
export function getSellRefund(item: Pick<CatalogItem, 'price'>): number {
  return Math.max(5, Math.round(item.price * 0.6));
}

export function getPriceTierLabel(tier: PriceTier | undefined, lang: Language = 'en'): string {
  const labels: Record<PriceTier, { en: string; ar: string }> = {
    cheap: { en: 'Cheap', ar: 'اقتصادي' },
    budget: { en: 'Budget', ar: 'مناسب' },
    standard: { en: 'Standard', ar: 'قياسي' },
    midrange: { en: 'Mid-Range', ar: 'متوسط' },
    highend: { en: 'High-End', ar: 'متقدم' },
    premium: { en: 'Premium', ar: 'فاخر' },
    pro: { en: 'Pro', ar: 'احترافي' },
    luxury: { en: 'Luxury', ar: 'ملكي' },
  };
  const entry = labels[tier ?? 'standard'];
  return lang === 'ar' ? entry.ar : entry.en;
}

/** Clamps a placed furniture/equipment position safely inside the apartment floor area. */
export function clampPlacement(x: number, z: number, margin = 0.55): { x: number; z: number } {
  const minX = -5.5 + margin;
  const maxX = 5.5 - margin;
  const minZ = -4.0 + margin;
  const maxZ = 6.7 - margin;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}

// ---------- UI Glassmorphism Theme Helpers ----------

function hexToRgbTuple(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function applyUiThemeVariables(input?: Partial<UiThemeConfig>): UiThemeConfig {
  const merged: UiThemeConfig = {
    ...DEFAULT_UI_THEME,
    ...(input ?? {}),
    glassOpacity: clamp(typeof input?.glassOpacity === 'number' ? input.glassOpacity : DEFAULT_UI_THEME.glassOpacity, 0.65, 0.96),
  };
  if (typeof document !== 'undefined') {
    const root = document.documentElement.style;
    const [bxR, bxG, bxB] = hexToRgbTuple(merged.boxColor, [8, 8, 12]);
    const [btR, btG, btB] = hexToRgbTuple(merged.buttonColor, [17, 17, 23]);
    const [acR, acG, acB] = hexToRgbTuple(merged.accentColor, [220, 38, 38]);
    const [hiR, hiG, hiB] = hexToRgbTuple(merged.highlightColor, [239, 68, 68]);
    const op = merged.glassOpacity;
    root.setProperty('--lg-box-bg', `rgba(${bxR}, ${bxG}, ${bxB}, ${op.toFixed(2)})`);
    root.setProperty('--lg-box-bg-deep', `rgba(${Math.max(0, bxR - 4)}, ${Math.max(0, bxG - 4)}, ${Math.max(0, bxB - 4)}, ${Math.min(0.97, op + 0.04).toFixed(2)})`);
    root.setProperty('--lg-btn-bg', `rgba(${btR}, ${btG}, ${btB}, ${Math.min(0.95, op).toFixed(2)})`);
    root.setProperty('--lg-btn-hover', `rgba(${acR}, ${acG}, ${acB}, 0.24)`);
    root.setProperty('--lg-accent', merged.accentColor);
    root.setProperty('--lg-accent-rgb', `${acR}, ${acG}, ${acB}`);
    root.setProperty('--lg-accent-soft', `rgba(${acR}, ${acG}, ${acB}, 0.18)`);
    root.setProperty('--lg-highlight', merged.highlightColor);
    root.setProperty('--lg-highlight-rgb', `${hiR}, ${hiG}, ${hiB}`);
    root.setProperty('--lg-text', merged.textColor);
    root.setProperty('--lg-border', `rgba(${acR}, ${acG}, ${acB}, 0.36)`);
    root.setProperty('--lg-glow', `rgba(${acR}, ${acG}, ${acB}, 0.28)`);
  }
  return merged;
}

// ---------- Official YouTube Catalog (User 10 + 4 Curated, Auto-Deduplicated) ----------

export function extractYouTubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    let id = '';
    if (host === 'youtu.be') {
      id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (host.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2] || '';
      else if (u.pathname.startsWith('/embed/')) id = u.pathname.split('/')[2] || '';
      else id = u.searchParams.get('v') || '';
    }
    return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function formatVideoDuration(totalSeconds?: number): string | undefined {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return undefined;
  }
  const sec = Math.floor(totalSeconds);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function deduplicateYouTubeVideos<T extends { videoId?: string; shareUrl?: string; watchUrl?: string }>(
  items: readonly T[],
): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    const resolvedId =
      (item.videoId && extractYouTubeId(item.videoId)) ||
      (item.shareUrl && extractYouTubeId(item.shareUrl)) ||
      (item.watchUrl && extractYouTubeId(item.watchUrl)) ||
      item.videoId?.trim() ||
      '';
    if (!resolvedId || seen.has(resolvedId)) continue;
    seen.add(resolvedId);
    unique.push(item);
  }
  return unique;
}

const RAW_APPROVED_YOUTUBE_VIDEOS: ApprovedYouTubeVideo[] = [
  {
    videoId: 'e5Sm9i4VnT0',
    shareUrl: 'https://youtu.be/e5Sm9i4VnT0',
    embedUrl: 'https://www.youtube.com/embed/e5Sm9i4VnT0?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=e5Sm9i4VnT0',
    title: 'YouTube Video #1 (e5Sm9i4VnT0)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/e5Sm9i4VnT0/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'd-RtBbS3MQ0',
    shareUrl: 'https://youtu.be/d-RtBbS3MQ0',
    embedUrl: 'https://www.youtube.com/embed/d-RtBbS3MQ0?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=d-RtBbS3MQ0',
    title: 'YouTube Video #2 (d-RtBbS3MQ0)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/d-RtBbS3MQ0/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'BOvF9w5W47U',
    shareUrl: 'https://youtu.be/BOvF9w5W47U',
    embedUrl: 'https://www.youtube.com/embed/BOvF9w5W47U?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=BOvF9w5W47U',
    title: 'YouTube Video #3 (BOvF9w5W47U)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/BOvF9w5W47U/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'WEAbp4m7Q3o',
    shareUrl: 'https://youtu.be/WEAbp4m7Q3o',
    embedUrl: 'https://www.youtube.com/embed/WEAbp4m7Q3o?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=WEAbp4m7Q3o',
    title: 'YouTube Video #4 (WEAbp4m7Q3o)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/WEAbp4m7Q3o/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'OncrTaLfqpg',
    shareUrl: 'https://youtu.be/OncrTaLfqpg',
    embedUrl: 'https://www.youtube.com/embed/OncrTaLfqpg?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=OncrTaLfqpg',
    title: 'YouTube Video #5 (OncrTaLfqpg)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/OncrTaLfqpg/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'ub6jcubUJYE',
    shareUrl: 'https://youtu.be/ub6jcubUJYE',
    embedUrl: 'https://www.youtube.com/embed/ub6jcubUJYE?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=ub6jcubUJYE',
    title: 'YouTube Video #6 (ub6jcubUJYE)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/ub6jcubUJYE/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: '0uAa1zGJ7T4',
    shareUrl: 'https://youtu.be/0uAa1zGJ7T4',
    embedUrl: 'https://www.youtube.com/embed/0uAa1zGJ7T4?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=0uAa1zGJ7T4',
    title: 'YouTube Video #7 (0uAa1zGJ7T4)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/0uAa1zGJ7T4/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'ojF_0_exBAI',
    shareUrl: 'https://youtu.be/ojF_0_exBAI',
    embedUrl: 'https://www.youtube.com/embed/ojF_0_exBAI?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=ojF_0_exBAI',
    title: 'YouTube Video #8 (ojF_0_exBAI)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/ojF_0_exBAI/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'ltnBAwefvXI',
    shareUrl: 'https://youtu.be/ltnBAwefvXI',
    embedUrl: 'https://www.youtube.com/embed/ltnBAwefvXI?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=ltnBAwefvXI',
    title: 'YouTube Video #9 (ltnBAwefvXI)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/ltnBAwefvXI/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: 'oePg-W2XILg',
    shareUrl: 'https://youtu.be/oePg-W2XILg',
    embedUrl: 'https://www.youtube.com/embed/oePg-W2XILg?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=oePg-W2XILg',
    title: 'YouTube Video #10 (oePg-W2XILg)',
    authorName: 'YouTube Creator',
    thumbnail: 'https://i.ytimg.com/vi/oePg-W2XILg/hqdefault.jpg',
    collection: 'user_10',
    isApprovedOfficial: true,
  },
  {
    videoId: '5K7MA_VSqa0',
    shareUrl: 'https://youtu.be/5K7MA_VSqa0?si=WfFtJB5-19gwSsqJ',
    embedUrl: 'https://www.youtube.com/embed/5K7MA_VSqa0?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=5K7MA_VSqa0',
    title: 'Featured Creator Stream #1',
    authorName: 'YouTube',
    thumbnail: 'https://i.ytimg.com/vi/5K7MA_VSqa0/hqdefault.jpg',
    collection: 'curated_4',
    isApprovedOfficial: true,
  },
  {
    videoId: 'du35irXFKFo',
    shareUrl: 'https://youtu.be/du35irXFKFo?si=pyFJ2QfeUZK7OfZP',
    embedUrl: 'https://www.youtube.com/embed/du35irXFKFo?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=du35irXFKFo',
    title: 'Featured Creator Stream #2',
    authorName: 'YouTube',
    thumbnail: 'https://i.ytimg.com/vi/du35irXFKFo/hqdefault.jpg',
    collection: 'curated_4',
    isApprovedOfficial: true,
  },
  {
    videoId: 'SzvZgcTqGq8',
    shareUrl: 'https://youtu.be/SzvZgcTqGq8?si=enUbMXLWImjA7u7Y',
    embedUrl: 'https://www.youtube.com/embed/SzvZgcTqGq8?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=SzvZgcTqGq8',
    title: 'Featured Creator Stream #3',
    authorName: 'YouTube',
    thumbnail: 'https://i.ytimg.com/vi/SzvZgcTqGq8/hqdefault.jpg',
    collection: 'curated_4',
    isApprovedOfficial: true,
  },
  {
    videoId: 'CM-Gx4VRALU',
    shareUrl: 'https://youtu.be/CM-Gx4VRALU?si=SDff7RLMYiHuEevd',
    embedUrl: 'https://www.youtube.com/embed/CM-Gx4VRALU?autoplay=1&rel=0&enablejsapi=1',
    watchUrl: 'https://www.youtube.com/watch?v=CM-Gx4VRALU',
    title: 'Featured Creator Stream #4',
    authorName: 'YouTube',
    thumbnail: 'https://i.ytimg.com/vi/CM-Gx4VRALU/hqdefault.jpg',
    collection: 'curated_4',
    isApprovedOfficial: true,
  },
];

export const APPROVED_YOUTUBE_VIDEOS: readonly ApprovedYouTubeVideo[] = deduplicateYouTubeVideos(
  RAW_APPROVED_YOUTUBE_VIDEOS,
);

export function isApprovedYouTubeId(videoId: string): boolean {
  return APPROVED_YOUTUBE_VIDEOS.some((v) => v.videoId === videoId);
}

export function getApprovedYouTubeVideos(): ApprovedYouTubeVideo[] {
  return APPROVED_YOUTUBE_VIDEOS.map((v) => ({ ...v }));
}

// ---------- Advanced 3D Furniture Editor Pure Helpers ----------

const IMMUTABLE_STRUCTURE_TOKENS = [
  'wall',
  'floor',
  'ceiling',
  'window_frame',
  'window_glass',
  'sky_diorama',
  'ceiling_bulb',
];

export function isImmutableStructureId(id: string): boolean {
  const clean = id.trim().toLowerCase();
  return IMMUTABLE_STRUCTURE_TOKENS.some(
    (tok) => clean === tok || clean.startsWith(`${tok}_`) || clean.endsWith(`_${tok}`),
  );
}

export function clampEditableTransform(
  t: EditableObjectTransform,
  margin = 0.35,
): EditableObjectTransform {
  const pos = clampPlacement(t.x, t.z, margin);
  return {
    id: t.id,
    x: Number(pos.x.toFixed(3)),
    y: Number(clamp(t.y, 0, 2.75).toFixed(3)),
    z: Number(pos.z.toFixed(3)),
    rotX: Number(clamp(t.rotX, -Math.PI, Math.PI).toFixed(4)),
    rotY: Number(t.rotY.toFixed(4)),
    rotZ: Number(clamp(t.rotZ, -Math.PI, Math.PI).toFixed(4)),
    scaleX: Number(clamp(t.scaleX, 0.45, 2.2).toFixed(3)),
    scaleY: Number(clamp(t.scaleY, 0.45, 2.2).toFixed(3)),
    scaleZ: Number(clamp(t.scaleZ, 0.45, 2.2).toFixed(3)),
  };
}

export interface FurnitureHistorySnapshot {
  transforms: Record<string, EditableObjectTransform>;
}

export interface FurnitureHistoryStack {
  undoStack: FurnitureHistorySnapshot[];
  redoStack: FurnitureHistorySnapshot[];
}

export function pushFurnitureUndo(
  stack: FurnitureHistoryStack,
  snapshot: Record<string, EditableObjectTransform>,
  maxDepth = 30,
): FurnitureHistoryStack {
  const cloned: Record<string, EditableObjectTransform> = {};
  for (const [k, v] of Object.entries(snapshot)) {
    cloned[k] = { ...v };
  }
  const nextUndo = [...stack.undoStack, { transforms: cloned }].slice(-maxDepth);
  return { undoStack: nextUndo, redoStack: [] };
}

export function stepFurnitureUndo(
  stack: FurnitureHistoryStack,
  current: Record<string, EditableObjectTransform>,
): { stack: FurnitureHistoryStack; transforms: Record<string, EditableObjectTransform> | null } {
  if (stack.undoStack.length === 0) return { stack, transforms: null };
  const prev = stack.undoStack[stack.undoStack.length - 1];
  const curClone: Record<string, EditableObjectTransform> = {};
  for (const [k, v] of Object.entries(current)) curClone[k] = { ...v };
  return {
    stack: {
      undoStack: stack.undoStack.slice(0, -1),
      redoStack: [...stack.redoStack, { transforms: curClone }],
    },
    transforms: prev.transforms,
  };
}

export function stepFurnitureRedo(
  stack: FurnitureHistoryStack,
  current: Record<string, EditableObjectTransform>,
): { stack: FurnitureHistoryStack; transforms: Record<string, EditableObjectTransform> | null } {
  if (stack.redoStack.length === 0) return { stack, transforms: null };
  const next = stack.redoStack[stack.redoStack.length - 1];
  const curClone: Record<string, EditableObjectTransform> = {};
  for (const [k, v] of Object.entries(current)) curClone[k] = { ...v };
  return {
    stack: {
      undoStack: [...stack.undoStack, { transforms: curClone }],
      redoStack: stack.redoStack.slice(0, -1),
    },
    transforms: next.transforms,
  };
}

// ---------- Unified Friends, Group Chat & Contextual Social Reply ----------

export function createInitialFriendsState(lang: Language): {
  friendsList: FriendProfile[];
  friendRequests: FriendRequest[];
  starterGroupThread: ChatThread;
} {
  const isAr = lang === 'ar';
  const friendsList: FriendProfile[] = [
    {
      id: 'fr_ali',
      name: 'AliPlays',
      nameAr: 'علي جيمز',
      handle: '@aliplays',
      avatarColor: '#dc2626',
      online: true,
      role: 'FPS Streamer & Squad Partner',
      roleAr: 'ستريمر ألعاب شوتنغ وشريكك بالسكواد',
      bio: 'Grinding ranked playlists and co-op challenges daily.',
      bioAr: 'بثوث يومية وتحديات جماعية.',
      isAdded: true,
    },
    {
      id: 'fr_sara',
      name: 'SaraEdits',
      nameAr: 'سارة إيديتس',
      handle: '@saraedits',
      avatarColor: '#e11d48',
      online: true,
      role: 'Video Editor & Thumbnail Designer',
      roleAr: 'مصممة مونتاج وصور مصغرة',
      bio: 'Helping creators double retention with crisp pacing.',
      bioAr: 'مونتاج سينمائي ورفع نسب النقر.',
      isAdded: true,
    },
    {
      id: 'fr_omar',
      name: 'OmarTech',
      nameAr: 'عمر تيك',
      handle: '@omartech',
      avatarColor: '#2563eb',
      online: false,
      role: 'PC Hardware Reviewer',
      roleAr: 'مراجع هاردوير وتجميعات بي سي',
      bio: 'Benchmarks, RTX builds, and studio acoustics.',
      bioAr: 'تقييم كروت الشاشة وهندسة الصوت.',
      isAdded: false,
    },
    {
      id: 'fr_noor',
      name: 'NoorLive',
      nameAr: 'نور ستريم',
      handle: '@noorlive',
      avatarColor: '#059669',
      online: true,
      role: 'Football & Variety Creator',
      roleAr: 'صانعة محتوى كرة قدم وتحديات',
      bio: 'Always down for weekend collabs & tournament streams.',
      bioAr: 'جاهزة دائماً للتحديات والتعاون بالبثوث.',
      isAdded: false,
    },
  ];

  const friendRequests: FriendRequest[] = [
    {
      id: 'req_omar',
      fromId: 'fr_omar',
      name: 'OmarTech',
      nameAr: 'عمر تيك',
      handle: '@omartech',
      avatarColor: '#2563eb',
      role: 'PC Hardware Reviewer',
      roleAr: 'مراجع هاردوير',
      message: 'Saw your 3D studio glow-up! Want to add me for hardware advice & collabs?',
      messageAr: 'شفت تطوير غرفتك الثلاثية الأبعاد! تضيفني للأصدقاء حتى نتعاون بمراجعات الأجهزة؟',
      status: 'pending',
    },
    {
      id: 'req_noor',
      fromId: 'fr_noor',
      name: 'NoorLive',
      nameAr: 'نور ستريم',
      handle: '@noorlive',
      avatarColor: '#059669',
      role: 'Football & Variety Creator',
      roleAr: 'ستريمر بطولات وألعاب',
      message: 'Hey! Let us squad up on Football 26 and Open City streams soon.',
      messageAr: 'هلا! نلعب سكواد قريباً في بثوث كرة القدم والعالم المفتوح؟',
      status: 'pending',
    },
  ];

  const starterGroupThread: ChatThread = {
    id: 'th_creators_squad',
    title: isAr ? 'قروب صناع المحتوى 🔥' : 'Creator Squad Group 🔥',
    isGroup: true,
    participantIds: ['fr_ali', 'fr_sara'],
    archetype: 'group',
    muted: false,
    blocked: false,
    unread: 1,
    lastSeenLabel: isAr ? 'متصل الآن' : '2 online',
    online: true,
    avatarColor: '#dc2626',
    messages: [
      {
        id: 'grp_init_1',
        senderId: 'fr_ali',
        senderName: isAr ? 'علي جيمز' : 'AliPlays',
        text: isAr
          ? 'يا شباب، الليلة في تحدي بث مباشر! من جاهز يشارك؟'
          : 'Squad check! Who is down for a late-night collab stream tonight?',
        timestamp: '09:05',
        type: 'text',
      },
      {
        id: 'grp_init_2',
        senderId: 'fr_sara',
        senderName: isAr ? 'سارة إيديتس' : 'SaraEdits',
        text: isAr
          ? 'أنا جاهزة، وإذا صورتوا لقطات قوية أرتب لكم المونتاج!'
          : 'I am in — send me the best clips and I will help cut the highlight reel!',
        timestamp: '09:07',
        type: 'text',
      },
    ],
  };

  return { friendsList, friendRequests, starterGroupThread };
}

export function acceptFriendRequestState(
  friends: FriendProfile[],
  requests: FriendRequest[],
  threads: ChatThread[],
  requestId: string,
  lang: Language,
): { friendsList: FriendProfile[]; friendRequests: FriendRequest[]; threads: ChatThread[] } {
  const req = requests.find((r) => r.id === requestId);
  if (!req || req.status === 'accepted') {
    return { friendsList: friends, friendRequests: requests, threads };
  }
  const nextRequests = requests.map((r) =>
    r.id === requestId ? { ...r, status: 'accepted' as const } : r,
  );
  const exists = friends.some((f) => f.id === req.fromId);
  const nextFriends = exists
    ? friends.map((f) => (f.id === req.fromId ? { ...f, isAdded: true } : f))
    : [
        ...friends,
        {
          id: req.fromId,
          name: req.name,
          nameAr: req.nameAr,
          handle: req.handle,
          avatarColor: req.avatarColor,
          online: true,
          role: req.role,
          roleAr: req.roleAr,
          bio: '',
          bioAr: '',
          isAdded: true,
        },
      ];
  const hasThread = threads.some((th) => !th.isGroup && th.participantIds.includes(req.fromId));
  const display = lang === 'ar' ? req.nameAr : req.name;
  const nextThreads = hasThread
    ? threads
    : [
        {
          id: `th_fr_${req.fromId}`,
          title: `${display} (${req.handle})`,
          isGroup: false,
          participantIds: [req.fromId],
          archetype: 'friend' as const,
          muted: false,
          blocked: false,
          unread: 1,
          lastSeenLabel: lang === 'ar' ? 'متصل الآن' : 'Online now',
          online: true,
          avatarColor: req.avatarColor,
          messages: [
            {
              id: `dm_acc_${Date.now()}`,
              senderId: req.fromId,
              senderName: display,
              text:
                lang === 'ar'
                  ? `تم قبول الصداقة! أهلاً بك ${display} معاك في الشبكة.`
                  : `Awesome, we're connected now! Hit me up anytime to game or collab.`,
              timestamp: '09:15',
              type: 'text' as const,
            },
          ],
        },
        ...threads,
      ];
  return { friendsList: nextFriends, friendRequests: nextRequests, threads: nextThreads };
}

export function generateContextualSocialReply(params: {
  senderName: string;
  userMessage: string;
  recentHistory?: string[];
  platform: 'instagram' | 'tiktok' | 'friends' | 'group';
  lang: Language;
  playerName?: string;
  subscribers?: number;
}): string {
  const isAr = params.lang === 'ar';
  const msg = params.userMessage.trim();
  const lower = msg.toLowerCase();
  const who = params.playerName?.trim() || (isAr ? 'يا مبدع' : 'creator');
  const subs = params.subscribers ?? 12;

  if (lower.includes('?') || msg.includes('؟')) {
    if (/fps|gpu|pc|setup|ram|monitor|كرت|حاسوب|مواصف|شاشة|مايك/.test(lower)) {
      return isAr
        ? `${params.senderName}: برأيي لمستوى قناتك (${subs} مشترك)، ركز على ثبات الصوت والـ 60 FPS أولاً وبعدها طوّر الشاشة أو الكرت!`
        : `${params.senderName}: Honestly for a ${subs}-sub channel, crystal mic audio + locked 60 FPS beats overpriced hardware every time!`;
    }
    if (/collab|play|game|stream|live|تعاون|نلعب|بث|لايف|قروب/.test(lower)) {
      return isAr
        ? `${params.senderName}: أي وقت تفتح بث أو تسجل تحدي خبرني فوراً، أنا جاهز أدخل معاك يا ${who}!`
        : `${params.senderName}: I'm 100% down to squad up! Ping me right before you hit Go Live, ${who}.`;
    }
    return isAr
      ? `${params.senderName}: سؤال ممتاز يا ${who} — أنا أشوف إن الخطوة الجاية هي مقطع قصير سريع مع عنوان يجذب الانتباه.`
      : `${params.senderName}: Great question, ${who} — I'd test a punchy highlight clip first and watch how engagement reacts!`;
  }

  if (/fire|lit|awesome|gg|nice|love|thanks|thank|🔥|❤️|😂|رائع|نار|أسطور|شكر|ممتاز|حلو|كفو/.test(lower)) {
    return isAr
      ? `${params.senderName}: تسلم يا ${who}! طاقتك اليوم حماسية جداً، ننتظر الإبداع الجاي 🔥`
      : `${params.senderName}: Appreciate the vibes, ${who}! Keep that momentum rolling into the next upload 🔥`;
  }

  const prevCount = params.recentHistory?.length ?? 0;
  const snippet = msg.slice(0, 32);
  if (params.platform === 'tiktok') {
    return isAr
      ? `ردّاً على "${snippet}": المقطع فعلاً يستحق الانتشار، استمر بنشر اللقطات السريعة!`
      : `Replying to "${snippet}": That pacing hooks viewers right away — keep dropping shorts!`;
  }
  if (params.platform === 'group') {
    return isAr
      ? `${params.senderName}: شفت كلامك عن "${snippet}" — فكرة رهيبة للقروب، خلينا نرتبها بعد البث!`
      : `${params.senderName}: Just saw "${snippet}" in chat — let's lock that plan in for our next group stream!`;
  }
  return prevCount % 2 === 0
    ? (isAr
        ? `${params.senderName}: وصلتني رسالتك "${snippet}" — متحمس أشوف خطوتك الجاية يا ${who}!`
        : `${params.senderName}: Got your note about "${snippet}" — hyped to see what you drop next, ${who}!`)
    : (isAr
        ? `${params.senderName}: أتفق معاك تماماً في "${snippet}"، استمر وراح تشوف فرق واضح بالمتابعين.`
        : `${params.senderName}: Totally agree on "${snippet}" — stay consistent and watch your feed blow up.`);
}

// ---------- Master Directive: Banking, Ledger, Bills, Trends, Rivals, Sponsors, PC Telemetry, NPC & Save Slots ----------

export function createInitialBankState(): BankAccountState {
  return {
    balance: 250,
    savingsApr: 0.015,
    creditScore: 680,
    totalDeposited: 250,
    totalWithdrawn: 0,
    ledger: [
      {
        id: 'tx_init',
        day: 1,
        time: '09:00',
        label: 'Opening Creator Checking Account',
        labelAr: 'افتتاح حساب صانع المحتوى البنكي',
        amount: 250,
        category: 'bank',
        balanceAfter: 250,
      },
    ],
  };
}

export function appendLedger(
  bank: BankAccountState,
  entry: Omit<BankTransaction, 'id' | 'balanceAfter'>,
  overrideBalance?: number,
): BankAccountState {
  const nextBalance = overrideBalance !== undefined ? Math.round(overrideBalance * 100) / 100 : bank.balance;
  const tx: BankTransaction = {
    ...entry,
    id: `tx_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    amount: Math.round(entry.amount * 100) / 100,
    balanceAfter: nextBalance,
  };
  return {
    ...bank,
    balance: nextBalance,
    ledger: [tx, ...bank.ledger].slice(0, 60),
  };
}

export function transferCashBank(
  cash: number,
  bank: BankAccountState,
  direction: 'deposit' | 'withdraw',
  amount: number,
  day: number,
  minuteOfDay: number,
): { cash: number; bank: BankAccountState; ok: boolean } {
  const cleanAmt = Math.floor(amount);
  if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) return { cash, bank, ok: false };
  if (direction === 'deposit') {
    if (cash < cleanAmt) return { cash, bank, ok: false };
    const nextCash = cash - cleanAmt;
    const nextBal = Math.round((bank.balance + cleanAmt) * 100) / 100;
    return {
      ok: true,
      cash: nextCash,
      bank: {
        ...appendLedger(
          bank,
          {
            day,
            time: formatTime(minuteOfDay),
            label: `Deposit to Bank`,
            labelAr: `إيداع في البنك`,
            amount: cleanAmt,
            category: 'bank',
          },
          nextBal,
        ),
        totalDeposited: bank.totalDeposited + cleanAmt,
      },
    };
  }
  if (bank.balance < cleanAmt) return { cash, bank, ok: false };
  const nextCash = cash + cleanAmt;
  const nextBal = Math.round((bank.balance - cleanAmt) * 100) / 100;
  return {
    ok: true,
    cash: nextCash,
    bank: {
      ...appendLedger(
        bank,
        {
          day,
          time: formatTime(minuteOfDay),
          label: `ATM Withdrawal`,
          labelAr: `سحب نقدي من البنك`,
          amount: -cleanAmt,
          category: 'bank',
        },
        nextBal,
      ),
      totalWithdrawn: bank.totalWithdrawn + cleanAmt,
    },
  };
}

export function applyDailyBankInterest(bank: BankAccountState, day: number): BankAccountState {
  if (bank.balance < 50) return bank;
  const yieldAmt = Math.min(250, Math.round(bank.balance * bank.savingsApr * 100) / 100);
  if (yieldAmt <= 0) return bank;
  return appendLedger(
    bank,
    {
      day,
      time: '08:00',
      label: `Daily Savings Interest (${(bank.savingsApr * 100).toFixed(1)}%)`,
      labelAr: `عائد ادخار يومي (${(bank.savingsApr * 100).toFixed(1)}%)`,
      amount: yieldAmt,
      category: 'bank',
    },
    Math.round((bank.balance + yieldAmt) * 100) / 100,
  );
}

export function createInitialBills(day: number): UtilityBill[] {
  return [
    {
      id: `bill_rent_${day}`,
      kind: 'rent',
      title: 'Studio Apartment Rent',
      titleAr: 'إيجار الشقة والاستوديو',
      amount: 120,
      issuedDay: day,
      dueDay: day + 3,
      paid: false,
    },
    {
      id: `bill_elec_${day}`,
      kind: 'electricity',
      title: 'Electricity & PC Power Bill',
      titleAr: 'فاتورة الكهرباء وتشغيل الجهاز',
      amount: 38,
      issuedDay: day,
      dueDay: day + 3,
      paid: false,
    },
    {
      id: `bill_net_${day}`,
      kind: 'internet',
      title: 'Fiber Internet (Streaming Line)',
      titleAr: 'فاتورة الإنترنت السريع للبث',
      amount: 45,
      issuedDay: day,
      dueDay: day + 3,
      paid: false,
    },
  ];
}

export function maybeIssueRecurringBills(
  bills: UtilityBill[],
  currentDay: number,
  lastBilledDay: number,
  pcTier: number,
): { bills: UtilityBill[]; lastBilledDay: number } {
  if (currentDay - lastBilledDay < 3) {
    return { bills, lastBilledDay };
  }
  const elecAmt = 34 + Math.max(0, pcTier - 1) * 16;
  const fresh: UtilityBill[] = [
    {
      id: `bill_rent_${currentDay}`,
      kind: 'rent',
      title: `Studio Apartment Rent (Cycle D${currentDay})`,
      titleAr: `إيجار الشقة والاستوديو (دورة يوم ${currentDay})`,
      amount: 120,
      issuedDay: currentDay,
      dueDay: currentDay + 3,
      paid: false,
    },
    {
      id: `bill_elec_${currentDay}`,
      kind: 'electricity',
      title: `Electricity Bill (${pcTier >= 3 ? 'High-Watt Rig' : 'Standard'})`,
      titleAr: `فاتورة الكهرباء (${pcTier >= 3 ? 'تجميعة قوية' : 'قياسي'})`,
      amount: elecAmt,
      issuedDay: currentDay,
      dueDay: currentDay + 3,
      paid: false,
    },
    {
      id: `bill_net_${currentDay}`,
      kind: 'internet',
      title: `Fiber Internet (1 Gbps)`,
      titleAr: `فاتورة الإنترنت (فايبر 1Gbps)`,
      amount: 45,
      issuedDay: currentDay,
      dueDay: currentDay + 3,
      paid: false,
    },
  ];
  // Keep latest unpaid + last 9 paid bills for clean UI
  const retained = [...fresh, ...bills.filter((b) => !b.paid || currentDay - b.issuedDay <= 12)].slice(0, 18);
  return { bills: retained, lastBilledDay: currentDay };
}

export function payUtilityBill(
  cash: number,
  bank: BankAccountState,
  bills: UtilityBill[],
  billId: string,
  source: 'cash' | 'bank',
  day: number,
  minuteOfDay: number,
): { ok: boolean; cash: number; bank: BankAccountState; bills: UtilityBill[] } {
  const target = bills.find((b) => b.id === billId && !b.paid);
  if (!target) return { ok: false, cash, bank, bills };
  if (source === 'cash') {
    if (cash < target.amount) return { ok: false, cash, bank, bills };
    const nextBills = bills.map((b) => (b.id === billId ? { ...b, paid: true } : b));
    return {
      ok: true,
      cash: cash - target.amount,
      bank: {
        ...appendLedger(bank, {
          day,
          time: formatTime(minuteOfDay),
          label: `Paid ${target.title} (Cash)`,
          labelAr: `دفع ${target.titleAr} (نقداً)`,
          amount: -target.amount,
          category: 'bill',
        }),
        creditScore: Math.min(850, bank.creditScore + (day <= target.dueDay ? 6 : 2)),
      },
      bills: nextBills,
    };
  }
  if (bank.balance < target.amount) return { ok: false, cash, bank, bills };
  const nextBills = bills.map((b) => (b.id === billId ? { ...b, paid: true } : b));
  const nextBal = Math.round((bank.balance - target.amount) * 100) / 100;
  return {
    ok: true,
    cash,
    bank: {
      ...appendLedger(
        bank,
        {
          day,
          time: formatTime(minuteOfDay),
          label: `Paid ${target.title} (Bank)`,
          labelAr: `دفع ${target.titleAr} (بنك)`,
          amount: -target.amount,
          category: 'bill',
        },
        nextBal,
      ),
      creditScore: Math.min(850, bank.creditScore + (day <= target.dueDay ? 8 : 3)),
    },
    bills: nextBills,
  };
}

const TRENDING_POOL: Omit<TrendingTopic, 'id'>[] = [
  { category: 'Gaming', title: 'Ranked Zero-Build Finals', titleAr: 'نهائيات التحدي المصنّف', multiplier: 1.65, tag: '#Ranked' },
  { category: 'Challenge', title: '24H Only-Pistol Challenge', titleAr: 'تحدي 24 ساعة بسلاح واحد', multiplier: 1.72, tag: '#Challenge' },
  { category: 'Tech', title: 'Budget vs RTX Studio Build', titleAr: 'مقارنة تجميعة اقتصادية ضد RTX', multiplier: 1.58, tag: '#PCBuild' },
  { category: 'Review', title: 'Honest 2026 Setup Tour', titleAr: 'تقييم شامل لتجهيزات 2026', multiplier: 1.52, tag: '#SetupTour' },
  { category: 'Tutorial', title: 'Pro Mic & Audio Secrets', titleAr: 'أسرار هندسة الصوت والمايك', multiplier: 1.48, tag: '#CreatorTips' },
  { category: 'Vlog', title: 'Day In My Creator Apartment', titleAr: 'يوم كامل داخل شقة صانع محتوى', multiplier: 1.45, tag: '#Vlog' },
];

export function generateTrendingTopics(day: number): TrendingTopic[] {
  const idxA = Math.abs(day * 2) % TRENDING_POOL.length;
  const idxB = (idxA + 2) % TRENDING_POOL.length;
  return [
    { ...TRENDING_POOL[idxA], id: `trend_${day}_a` },
    { ...TRENDING_POOL[idxB], id: `trend_${day}_b` },
  ];
}

export function getTrendingMultiplierForCategory(
  topics: TrendingTopic[] | undefined,
  category: VideoCategory,
): number {
  if (!topics || topics.length === 0) return 1.0;
  const hit = topics.find((t) => t.category === category);
  return hit ? hit.multiplier : 1.0;
}

export function createInitialCompetitors(): CompetitorChannel[] {
  return [
    { id: 'cmp_1', name: 'ApexNova', handle: '@apexnova', specialty: 'Gaming', subscribers: 148000, totalViews: 19200000, dailyGrowthRate: 0.014, avatarColor: '#dc2626' },
    { id: 'cmp_2', name: 'PixelMira', handle: '@pixelmira', specialty: 'Challenge', subscribers: 64200, totalViews: 7850000, dailyGrowthRate: 0.019, avatarColor: '#db2777' },
    { id: 'cmp_3', name: 'RigLab Pro', handle: '@riglabpro', specialty: 'Tech', subscribers: 28500, totalViews: 3100000, dailyGrowthRate: 0.016, avatarColor: '#0284c7' },
    { id: 'cmp_4', name: 'OmarVlogs', handle: '@omarvlogs', specialty: 'Vlog', subscribers: 11200, totalViews: 940000, dailyGrowthRate: 0.021, avatarColor: '#16a34a' },
    { id: 'cmp_5', name: 'KareemFPS', handle: '@kareemfps', specialty: 'Gaming', subscribers: 2450, totalViews: 195000, dailyGrowthRate: 0.028, avatarColor: '#ea580c' },
    { id: 'cmp_6', name: 'ZeroLatency', handle: '@zerolatency', specialty: 'Review', subscribers: 420, totalViews: 18500, dailyGrowthRate: 0.036, avatarColor: '#7c3aed' },
  ];
}

export function advanceCompetitorsDaily(competitors: CompetitorChannel[]): CompetitorChannel[] {
  return competitors.map((c, idx) => {
    const gainSubs = Math.max(6, Math.round(c.subscribers * c.dailyGrowthRate * (0.85 + (idx % 3) * 0.1)));
    const gainViews = gainSubs * (18 + (idx % 4) * 5);
    return {
      ...c,
      subscribers: c.subscribers + gainSubs,
      totalViews: c.totalViews + gainViews,
    };
  });
}

export function getChannelRank(playerSubs: number, competitors: CompetitorChannel[]): number {
  let rank = 1;
  for (const c of competitors) {
    if (c.subscribers > playerSubs) rank++;
  }
  return rank;
}

export function createInitialSponsors(day: number): SponsorContract[] {
  return [
    {
      id: 'sp_energy_starter',
      brand: 'VoltSip Energy',
      brandAr: 'فولت سيب إنيرجي',
      title: 'Starter Creator Shoutout',
      titleAr: 'إعلان انطلاقة صانع المحتوى',
      requiredSubs: 15,
      requiredVideos: 1,
      requiredStreams: 0,
      startVideos: 0,
      startStreams: 0,
      rewardCash: 160,
      rewardRep: 6,
      deadlineDay: day + 5,
      status: 'available',
    },
    {
      id: 'sp_mic_gear',
      brand: 'EchoCore Audio',
      brandAr: 'إيكو كور للصوتيات',
      title: 'Studio Mic & Live Test',
      titleAr: 'تجربة المايك والبث المباشر',
      requiredSubs: 120,
      requiredVideos: 1,
      requiredStreams: 1,
      startVideos: 0,
      startStreams: 0,
      rewardCash: 380,
      rewardRep: 10,
      deadlineDay: day + 7,
      status: 'available',
    },
    {
      id: 'sp_gpu_pro',
      brand: 'NovaSilicon RTX',
      brandAr: 'نوفا سيليكون RTX',
      title: '4K Rig Benchmark Series',
      titleAr: 'سلسلة اختبارات أجهزة 4K',
      requiredSubs: 800,
      requiredVideos: 2,
      requiredStreams: 1,
      startVideos: 0,
      startStreams: 0,
      rewardCash: 950,
      rewardRep: 14,
      deadlineDay: day + 10,
      status: 'available',
    },
    {
      id: 'sp_esports_cup',
      brand: 'Skyline Esports',
      brandAr: 'سكاي لاين إي سبورتس',
      title: 'Headline Tournament Partner',
      titleAr: 'شريك البطولة الرئيسي',
      requiredSubs: 4000,
      requiredVideos: 2,
      requiredStreams: 2,
      startVideos: 0,
      startStreams: 0,
      rewardCash: 2400,
      rewardRep: 18,
      deadlineDay: day + 12,
      status: 'available',
    },
  ];
}

export function isSponsorReadyToClaim(
  contract: SponsorContract,
  videosCount: number,
  streamsCount: number,
): boolean {
  if (contract.status !== 'active') return false;
  return (
    videosCount - contract.startVideos >= contract.requiredVideos &&
    streamsCount - contract.startStreams >= contract.requiredStreams
  );
}

/** Pure PC thermal, wattage, stability, and streaming performance model derived from equipped hardware. */
export function computePcTelemetry(equipped: EquippedUpgrades): PcTelemetry {
  const pcItem = CATALOG_ITEMS.find((c) => c.id === equipped.pc);
  const monItem = CATALOG_ITEMS.find((c) => c.id === equipped.monitor);
  const camItem = CATALOG_ITEMS.find((c) => c.id === equipped.camera);
  const pcTier = Math.max(1, pcItem?.tier ?? 1);
  const monTier = Math.max(1, monItem?.tier ?? 1);
  const camTier = Math.max(1, camItem?.tier ?? 1);

  const wattMap: Record<number, number> = { 1: 240, 2: 390, 3: 540, 4: 680, 5: 760, 6: 820 };
  const psuMap: Record<number, number> = { 1: 400, 2: 550, 3: 750, 4: 1000, 5: 1000, 6: 1200 };
  const baseWatts = wattMap[pcTier] ?? Math.min(840, 240 + pcTier * 110);
  const wattDraw = baseWatts + (monTier >= 3 ? 65 : 35) + (camTier >= 3 ? 18 : 8);
  const psuCapacity = psuMap[pcTier] ?? Math.max(650, pcTier * 220);
  const loadRatio = wattDraw / psuCapacity;

  const thermalC = Math.round(clamp(54 + loadRatio * 26 - (pcTier >= 4 ? 14 : pcTier >= 3 ? 7 : 0), 42, 92));
  const stabilityPct = Math.round(clamp(100 - Math.max(0, thermalC - 68) * 1.15 - Math.max(0, loadRatio - 0.8) * 35, 62, 100));
  const renderSpeedMult = Math.round((0.8 + pcTier * 0.42 + (stabilityPct >= 92 ? 0.15 : 0)) * 100) / 100;
  const streamQualityCap: PcTelemetry['streamQualityCap'] =
    pcTier >= 4 ? '4K' : pcTier === 3 ? '1440p' : pcTier === 2 ? '1080p' : '720p';

  let bottleneckWarning: string | undefined;
  let bottleneckWarningAr: string | undefined;
  if (monTier >= pcTier + 2) {
    bottleneckWarning = 'Display outpaces GPU — upgrade PC tower to hit full monitor FPS.';
    bottleneckWarningAr = 'الشاشة أقوى بكثير من الجهاز — طوّر صندوق الحاسوب لتحقيق الإطارات الكاملة.';
  } else if (loadRatio > 0.88) {
    bottleneckWarning = 'PSU running near peak load — consider a higher-tier studio rig.';
    bottleneckWarningAr = 'مزود الطاقة يعمل قريباً من الحد الأقصى — يُنصح بترقية الجهاز.';
  } else if (camTier >= pcTier + 2) {
    bottleneckWarning = '4K camera may drop frames on current CPU/RAM during live streams.';
    bottleneckWarningAr = 'كاميرا 4K قد تسبب تقطيعاً مع المعالج والذاكرة الحالية أثناء البث.';
  }

  return {
    wattDraw,
    psuCapacity,
    thermalC,
    stabilityPct,
    renderSpeedMult,
    streamQualityCap,
    bottleneckWarning,
    bottleneckWarningAr,
    compatible: loadRatio <= 0.98,
  };
}

export const SUPERMARKET_ITEMS: SupermarketItem[] = [
  {
    id: 'gro_water_pack',
    name: 'Spring Water 6-Pack',
    nameAr: 'عبوة مياه معدنية (6 زجاجات)',
    price: 8,
    description: 'Clean hydration for long editing and streaming marathons.',
    descriptionAr: 'ترطيب سريع لجلسات المونتاج والبث الطويلة.',
    effects: { thirst: 48, health: 4, mood: 3 },
    color: '#0ea5e9',
  },
  {
    id: 'gro_fresh_box',
    name: 'Fresh Meal Prep Box',
    nameAr: 'صندوق وجبات صحية طازجة',
    price: 18,
    description: 'Balanced protein, greens, and rice to restore hunger & health.',
    descriptionAr: 'وجبة متوازنة لرفع الشبع والصحة والطاقة.',
    effects: { hunger: 56, health: 12, energy: 14, mood: 8 },
    color: '#16a34a',
  },
  {
    id: 'gro_energy_pack',
    name: 'Creator Energy Cans',
    nameAr: 'مشروبات طاقة لصناع المحتوى',
    price: 14,
    description: 'Big energy & sleep boost for late-night streams (small health trade-off).',
    descriptionAr: 'دفعة طاقة كبيرة للبثوث الليلية.',
    effects: { energy: 46, sleep: 22, thirst: 12, health: -3, mood: 6 },
    color: '#eab308',
  },
  {
    id: 'gro_hygiene_kit',
    name: 'Studio Hygiene Care Kit',
    nameAr: 'مجموعة العناية والنظافة الشخصية',
    price: 15,
    description: 'Fresh soap, shampoo, and skincare for maximum camera confidence.',
    descriptionAr: 'عناية يومية كاملة لرفع النظافة والمزاج أمام الكاميرا.',
    effects: { hygiene: 55, mood: 10, health: 5 },
    color: '#8b5cf6',
  },
  {
    id: 'gro_snack_bundle',
    name: 'Gaming Night Snack Bundle',
    nameAr: 'باقة سناكات سهرة الجيمينج',
    price: 11,
    description: 'Crunchy snacks & juice to keep vibes high while editing.',
    descriptionAr: 'سناكات وعصير لرفع المزاج بسرعة أثناء اللعب.',
    effects: { hunger: 32, thirst: 18, mood: 14, energy: 8 },
    color: '#f97316',
  },
];

export function applyGroceryPurchase(
  needs: PlayerNeeds,
  item: SupermarketItem,
): PlayerNeeds {
  return {
    hunger: clamp(needs.hunger + (item.effects.hunger ?? 0), 0, 100),
    thirst: clamp(needs.thirst + (item.effects.thirst ?? 0), 0, 100),
    energy: clamp(needs.energy + (item.effects.energy ?? 0), 0, 100),
    hygiene: clamp(needs.hygiene + (item.effects.hygiene ?? 0), 0, 100),
    sleep: clamp(needs.sleep + (item.effects.sleep ?? 0), 0, 100),
    health: clamp(needs.health + (item.effects.health ?? 0), 0, 100),
    mood: clamp(needs.mood + (item.effects.mood ?? 0), 0, 100),
  };
}

export function generateNpcStreetDialogue(params: {
  name: string;
  role: 'neighbor' | 'creator' | 'friend' | 'pedestrian';
  hour: number;
  weather: string;
  subscribers: number;
  fameLevel: number;
  lang: Language;
}): { line: string; bonusMood: number; bonusSubs: number } {
  const isAr = params.lang === 'ar';
  const weatherNote = params.weather === 'rain'
    ? (isAr ? ' الجو ممطر اليوم، ممتاز لبث مباشر هادئ!' : ' Rainy vibes today — awesome weather for a cozy stream!')
    : params.hour >= 20
      ? (isAr ? ' الليل هادئ، وقت ذهبي لتصوير التحديات.' : ' Quiet night out — prime hours for late-night streams.')
      : '';

  if (params.role === 'creator') {
    const subs = params.subscribers;
    return {
      line: isAr
        ? `${params.name}: هلا يا زميلي! عندك ${subs} مشترك الحين — لو صورت على الترند اليومي في YouTube راح تتضاعف المشاهدات!` + weatherNote
        : `${params.name}: Yo fellow creator! At ${subs} subs, jumping on today's Trending Topic inside YouTube gives a massive boost!` + weatherNote,
      bonusMood: 6,
      bonusSubs: Math.max(1, Math.min(8, Math.floor(params.fameLevel * 1.5))),
    };
  }
  if (params.role === 'friend') {
    return {
      line: isAr
        ? `${params.name}: منور الشارع! مرّ على متجر الأثاث أو السوبرماركت قبل جلستك الجاية، وبانتظار إشعار البث!` + weatherNote
        : `${params.name}: Good seeing you out! Stock up at the Supermarket or check the Furniture Store before your next marathon!` + weatherNote,
      bonusMood: 8,
      bonusSubs: 1,
    };
  }
  if (params.role === 'neighbor') {
    return {
      line: isAr
        ? `${params.name}: أسمع حماس التصوير من شقتك! لا تنسَ تدفع فواتير الإيجار والكهرباء من تطبيق البنك.` + weatherNote
        : `${params.name}: Love seeing the hustle next door! Remember to stay on top of rent and power bills in the Bank app.` + weatherNote,
      bonusMood: 4,
      bonusSubs: 0,
    };
  }
  return {
    line: isAr
      ? `${params.name}: يوم جميل! تقدر تكسب سمعة كبيرة لو واصلت رفع فيديوهات بجودة عالية.` + weatherNote
      : `${params.name}: Hey! Keep dropping high-quality uploads — everyone on this block is rooting for you.` + weatherNote,
    bonusMood: 3,
    bonusSubs: 1,
  };
}

// ---------- Manual Save / Load Slots with Corruption Protection ----------

export const MANUAL_SAVE_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3'] as const;
const SAVE_SLOT_PREFIX = 'lifegamer_manual_save_';

export function listSaveSlots(): (SaveSlotMeta | null)[] {
  if (typeof window === 'undefined') return [null, null, null];
  return MANUAL_SAVE_SLOT_IDS.map((slotId, idx) => {
    try {
      const raw = window.localStorage.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
      const parsed = parseSave(raw);
      if (!parsed) return null;
      return {
        slotId,
        label: `Slot ${idx + 1}`,
        day: parsed.day,
        cash: parsed.cash,
        bankBalance: parsed.bank?.balance ?? 0,
        subscribers: parsed.channel.subscribers,
        savedAt: parsed.savedAt,
        playerName: parsed.character.name,
      };
    } catch {
      return null;
    }
  });
}

export function saveToSlot(slotId: string, data: GameSaveData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(`${SAVE_SLOT_PREFIX}${slotId}`, serializeSave(data));
    return true;
  } catch {
    return false;
  }
}

export function loadFromSlot(slotId: string): GameSaveData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    return parseSave(raw);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    return true;
  } catch {
    return false;
  }
}

