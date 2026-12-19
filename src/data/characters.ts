import {
  ChatThread,
  CommentPersonality,
  ContactArchetype,
  LivePersonality,
  SnapStory,
  TikTokPost,
  ViewerDialect,
  VirtualCharacter,
} from '../types/game';
import { GAMES_LIST } from './catalog';

const EN_FIRST = [
  'Alex', 'Jordan', 'Sam', 'Taylor', 'Chris', 'Maya', 'Liam', 'Noah', 'Chloe', 'Ethan',
  'Zoe', 'Leo', 'Kai', 'Mia', 'Owen', 'Nora', 'Dylan', 'Ruby', 'Max', 'Eva',
  'Lucas', 'Aria', 'Caleb', 'Hannah', 'Nate', 'Isla', 'Ryan', 'Emma', 'Cole', 'Sienna',
];

const AR_FIRST = [
  'علي', 'حسين', 'أحمد', 'محمد', 'يوسف', 'عمر', 'كريم', 'زيد', 'سيف', 'مصطفى',
  'نور', 'زهراء', 'مريم', 'سارة', 'ريم', 'فاطمة', 'خالد', 'باسم', 'طارق', 'حسن',
  'راشد', 'فهد', 'ناصر', 'بلال', 'رامي', 'أنس', 'دانة', 'لجين', 'وليد', 'حيدر',
];

const HANDLES_SUFFIX = [
  'Gaming', 'Plays', 'TV', 'Pro', 'Clips', 'HQ', 'Live', 'FPS', 'Studio', 'XD',
  '99', '2026', 'GG', 'Zone', 'Daily', 'Real', 'Tech', 'Craft', 'Beats', 'Edit',
];

const AVATAR_PALETTES: [string, string][] = [
  ['#2563eb', '#93c5fd'],
  ['#0d9488', '#5eead4'],
  ['#d97706', '#fde68a'],
  ['#be123c', '#fda4af'],
  ['#4f46e5', '#a5b4fc'],
  ['#059669', '#6ee7b7'],
  ['#dc2626', '#fca5a5'],
  ['#0284c7', '#7dd3fc'],
  ['#7c3aed', '#c4b5fd'],
  ['#475569', '#cbd5e1'],
];

const COMMENT_PERSONALITIES: CommentPersonality[] = [
  'loyal', 'new', 'critical', 'funny', 'supportive',
  'sarcastic', 'angry', 'competitor', 'technical', 'curious',
];

const LIVE_PERSONALITIES: LivePersonality[] = [
  'quiet', 'excited', 'funny', 'technical', 'longtime', 'new',
  'critical', 'supportive', 'provocative', 'expert', 'silent', 'curious',
];

const DIALECTS: ViewerDialect[] = ['en', 'en', 'en', 'ar', 'ar-iq', 'ar-gulf', 'ar-eg', 'ar-lev'];

const INTERESTS = ['FPS Games', 'PC Builds', 'Editing', 'Esports', 'Streaming', 'Setups', 'Horror Games', 'Tech Reviews', 'Challenges', 'Vlogs'];

function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

let _cachedCharacters: VirtualCharacter[] | null = null;

export function getVirtualCharacters(): VirtualCharacter[] {
  if (_cachedCharacters) return _cachedCharacters;

  const rng = seeded(20261214);
  const list: VirtualCharacter[] = [];

  for (let i = 0; i < 240; i++) {
    const dialect = DIALECTS[i % DIALECTS.length];
    const isArabic = dialect !== 'en';
    const first = isArabic
      ? AR_FIRST[i % AR_FIRST.length]
      : EN_FIRST[i % EN_FIRST.length];
    const suffix = HANDLES_SUFFIX[(i * 3 + Math.floor(rng() * 5)) % HANDLES_SUFFIX.length];
    const handleBase = isArabic
      ? `${['Ali', 'Hassan', 'Omar', 'Zaid', 'Kareem', 'Saif', 'Noor', 'Sara', 'Haidar', 'Tariq', 'Rami', 'Fahad'][i % 12]}_${suffix}${i > 29 ? i : ''}`
      : `${first}${suffix}${i > 29 ? i : ''}`;

    const palette = AVATAR_PALETTES[i % AVATAR_PALETTES.length];
    const commentPersonality = COMMENT_PERSONALITIES[i % COMMENT_PERSONALITIES.length];
    const livePersonality = LIVE_PERSONALITIES[i % LIVE_PERSONALITIES.length];
    const fav1 = GAMES_LIST[Math.floor(rng() * GAMES_LIST.length)];
    const fav2 = GAMES_LIST[Math.floor(rng() * GAMES_LIST.length)];
    const int1 = INTERESTS[Math.floor(rng() * INTERESTS.length)];

    list.push({
      id: `vc_${i + 1}`,
      username: `@${handleBase}`,
      displayName: isArabic ? `${first} ${suffix}` : `${first} ${suffix}`,
      avatarColor: palette[0],
      avatarAccent: palette[1],
      initials: isArabic ? first.slice(0, 1) : first.slice(0, 2).toUpperCase(),
      dialect,
      commentPersonality,
      livePersonality,
      writingStyle: (['short', 'expressive', 'detailed', 'emoji'] as const)[i % 4],
      interests: [int1, fav1],
      favoriteGames: fav1 === fav2 ? [fav1] : [fav1, fav2],
      activityLevel: 0.25 + rng() * 0.75,
      loyaltyLevel: commentPersonality === 'loyal' ? 0.8 + rng() * 0.2 : 0.1 + rng() * 0.75,
      excitementLevel: livePersonality === 'excited' ? 0.85 + rng() * 0.15 : 0.2 + rng() * 0.7,
      criticismLevel: commentPersonality === 'critical' || commentPersonality === 'angry' ? 0.75 + rng() * 0.25 : 0.05 + rng() * 0.45,
      accountAgeDays: 14 + Math.floor(rng() * 1450),
      relationship: commentPersonality === 'loyal' ? 45 : commentPersonality === 'angry' ? -20 : 10,
      isSubscribed: commentPersonality === 'loyal' || commentPersonality === 'supportive' || rng() > 0.65,
      isModerator: false,
      isMuted: false,
      isBanned: false,
      memories: [],
      lastSeenLabel: rng() > 0.55 ? 'Online' : `${Math.floor(rng() * 55) + 2}m ago`,
      online: rng() > 0.55,
      commentCount: 0,
    });
  }

  _cachedCharacters = list;
  return list;
}

export function createInitialThreads(lang: 'en' | 'ar'): ChatThread[] {
  const chars = getVirtualCharacters();
  const defs: {
    id: string;
    title: string;
    archetype: ContactArchetype | 'group';
    isGroup: boolean;
    idx: number[];
    greeting: string;
    greetingAr: string;
    offer?: { type: 'collab_offer' | 'sponsor_offer'; title: string; titleAr: string; reward: number };
  }[] = [
    {
      id: 'th_friend',
      title: lang === 'ar' ? 'يوسف (صديق مقرب)' : 'Youssef (Best Friend)',
      archetype: 'friend',
      isGroup: false,
      idx: [1],
      greeting: 'Yo! Heard you finally turned on the old PC. Upload something today, I will be your first view!',
      greetingAr: 'هلا والله! سمعت شغّلت الحاسبة القديمة، نزل أول فيديو اليوم وراح أكون أول واحد يشوفه!',
    },
    {
      id: 'th_loyal',
      title: lang === 'ar' ? 'نور (متابعة وفية)' : 'Noor (Loyal Sub)',
      archetype: 'loyal_sub',
      isGroup: false,
      idx: [4],
      greeting: 'Hey creator! Waiting for a Warzone or Horror Manor video whenever you are ready.',
      greetingAr: 'مرحباً! ننتظر فيديو حرب أو رعب أول ما تخلص المونتاج.',
    },
    {
      id: 'th_famous',
      title: lang === 'ar' ? 'طارق برو (صانع محتوى مشهور)' : 'TariqPro (Famous Creator)',
      archetype: 'famous_yt',
      isGroup: false,
      idx: [7],
      greeting: 'Respect the grind from a small apartment. Keep posting consistently and upgrade that mic early.',
      greetingAr: 'بداية قوية من شقة صغيرة، استمر بالنشر وطور المايكروفون بأقرب وقت.',
    },
    {
      id: 'th_sponsor',
      title: lang === 'ar' ? 'سارة (مديرة إعلانات)' : 'Sara (Brand Sponsor)',
      archetype: 'sponsor',
      isGroup: false,
      idx: [10],
      greeting: 'Hello! Our gaming peripherals brand sponsors rising channels. Interested in a starter shoutout deal?',
      greetingAr: 'أهلاً! شركتنا لإكسسوارات الألعاب ترعى القنوات الصاعدة. هل ترغب بعرض إعلاني؟',
      offer: {
        type: 'sponsor_offer',
        title: 'HyperPulse Headset Shoutout',
        titleAr: 'إعلان سماعة هايبر بلس للألعاب',
        reward: 220,
      },
    },
    {
      id: 'th_collab',
      title: lang === 'ar' ? 'أليكس (تعاون مشترك)' : 'AlexPlays (Collaborator)',
      archetype: 'collaborator',
      isGroup: false,
      idx: [12],
      greeting: 'Down to record a duo challenge together? Both channels win new subscribers!',
      greetingAr: 'شرايك نسجل تحدي مشترك؟ القناتين راح تكسب مشتركين جدد!',
      offer: {
        type: 'collab_offer',
        title: 'Duo Warzone Challenge',
        titleAr: 'تحدي اللعب الثنائي المشترك',
        reward: 140,
      },
    },
    {
      id: 'th_group',
      title: lang === 'ar' ? 'مجموعة صناع المحتوى' : 'Creator Squad Group',
      archetype: 'group',
      isGroup: true,
      idx: [1, 12, 15],
      greeting: 'Welcome to the Creator Squad! Drop your video links and PC specs here.',
      greetingAr: 'أهلاً في مجموعة صناع المحتوى! شاركوا روابط فيديوهاتكم ومواصفات الأجهزة هنا.',
    },
    {
      id: 'th_invite',
      title: lang === 'ar' ? 'مصطفى (دعوة للخروج)' : 'Mustafa (Outside Hangout)',
      archetype: 'invite',
      isGroup: false,
      idx: [19],
      greeting: 'Walk outside to the city restaurant or pool later! Fresh air helps energy and mood.',
      greetingAr: 'اطلع للشارع للمطعم أو المسبح بعد شوية، تغيير الجو يرجع الطاقة والمزاج!',
    },
  ];

  return defs.map((d) => {
    const c = chars[d.idx[0]];
    const messages: ChatThread['messages'] = [
      {
        id: `msg_${d.id}_1`,
        senderId: c.id,
        senderName: d.isGroup ? c.displayName : d.title.split(' ')[0],
        text: lang === 'ar' ? d.greetingAr : d.greeting,
        timestamp: '10:15',
        type: 'text',
      },
    ];
    if (d.offer) {
      messages.push({
        id: `msg_${d.id}_offer`,
        senderId: c.id,
        senderName: d.title.split(' ')[0],
        text:
          d.offer.type === 'sponsor_offer'
            ? (lang === 'ar' ? `عرض رعاية بقيمة $${d.offer.reward}: ${d.offer.titleAr}` : `Paid sponsorship offer ($${d.offer.reward}): ${d.offer.title}`)
            : (lang === 'ar' ? `دعوة تعاون مع مكافأة $${d.offer.reward}: ${d.offer.titleAr}` : `Collab invite ($${d.offer.reward} + subs): ${d.offer.title}`),
        timestamp: '10:18',
        type: d.offer.type,
        attachmentTitle: lang === 'ar' ? d.offer.titleAr : d.offer.title,
        offerReward: d.offer.reward,
      });
    }
    return {
      id: d.id,
      title: d.title,
      isGroup: d.isGroup,
      participantIds: d.idx.map((ix) => chars[ix].id),
      archetype: d.archetype,
      muted: false,
      blocked: false,
      unread: d.offer ? 1 : 0,
      lastSeenLabel: c.online
        ? (lang === 'ar' ? 'متصل الآن' : 'Online')
        : (lang === 'ar' ? 'منذ 12 دقيقة' : '12m ago'),
      online: c.online,
      avatarColor: c.avatarColor,
      messages,
    };
  });
}

export function createInitialTikTokPosts(lang: 'en' | 'ar' = 'en'): TikTokPost[] {
  const isAr = lang === 'ar';
  return [
    {
      id: 'tt_1',
      author: isAr ? 'طارق برو' : 'TariqPro',
      handle: isAr ? '@tariq_pro' : '@tariq_pro',
      caption: isAr
        ? 'انتصار 1 ضد 4 في منتصف الليل. بدون نوم، أعلى أداء ممكن.'
        : '1v4 clutch in Warzone at 3 AM. Zero sleep, maximum FPS.',
      color: 'linear-gradient(160deg, #1e1b4b 0%, #be123c 100%)',
      likes: 48200,
      liked: false,
      shares: 3420,
      following: true,
      views: 310000,
      comments: isAr
        ? ['تصويب أسطوري!', 'ما هي الحساسية التي تستخدمها؟', 'تحياتي من العراق!']
        : ['Legendary aim!', 'What sensitivity?', 'Greetings from Iraq!'],
      richComments: isAr
        ? [
            { id: 'ttc_1', author: 'أحمد', color: '#2563eb', text: 'تصويب أسطوري!', time: '12m', likes: 48, replies: [{ id: 'ttr_1', author: 'نور', text: 'أتفق معك، لقطة خرافية!' }] },
            { id: 'ttc_2', author: 'خالد', color: '#0d9488', text: 'ما هي الحساسية التي تستخدمها؟', time: '28m', likes: 15, replies: [] },
          ]
        : [
            { id: 'ttc_1', author: 'Alex', color: '#2563eb', text: 'Legendary aim!', time: '12m', likes: 48, replies: [{ id: 'ttr_1', author: 'Chloe', text: 'Agreed, that flick was insane!' }] },
            { id: 'ttc_2', author: 'Noah', color: '#0d9488', text: 'What sensitivity are you running?', time: '28m', likes: 15, replies: [] },
          ],
    },
    {
      id: 'tt_2',
      author: isAr ? 'مايا إيديت' : 'MayaEdits',
      handle: '@maya_edits',
      caption: isAr
        ? 'خدعة انتقال سريع ضاعفت مدة المشاهدة خلال 48 ساعة.'
        : 'CapCut speed ramp trick that doubled my retention in 48 hours.',
      color: 'linear-gradient(160deg, #064e3b 0%, #0d9488 100%)',
      likes: 19400,
      liked: false,
      shares: 1850,
      following: false,
      views: 145000,
      comments: isAr
        ? ['سأجربها الليلة!', 'انتقال نظيف جداً']
        : ['Trying this tonight!', 'Clean transition'],
      richComments: isAr
        ? [
            { id: 'ttc_3', author: 'مريم', color: '#be123c', text: 'سأجربها الليلة!', time: '5m', likes: 22, replies: [] },
          ]
        : [
            { id: 'ttc_3', author: 'Liam', color: '#be123c', text: 'Trying this tonight!', time: '5m', likes: 22, replies: [] },
          ],
    },
    {
      id: 'tt_3',
      author: isAr ? 'ستوديو لاب' : 'StudioLab',
      handle: '@studiolab_iq',
      caption: isAr
        ? 'قبل وبعد تحويل غرفة قديمة إلى استوديو احترافي لصناعة المحتوى.'
        : 'Before & after upgrading an old apartment room into a creator studio.',
      color: 'linear-gradient(160deg, #431407 0%, #d97706 100%)',
      likes: 62500,
      liked: false,
      shares: 5120,
      following: true,
      views: 490000,
      comments: isAr
        ? ['تطوير الإضاءة خيالي!', 'أحتاج هذا المكتب الخشبي']
        : ['That lighting upgrade is wild!', 'Need that walnut desk'],
      richComments: isAr
        ? [
            { id: 'ttc_4', author: 'يوسف', color: '#4f46e5', text: 'تطوير الإضاءة خيالي!', time: '1h', likes: 91, replies: [] },
          ]
        : [
            { id: 'ttc_4', author: 'Ryan', color: '#4f46e5', text: 'That lighting upgrade is wild!', time: '1h', likes: 91, replies: [] },
          ],
    },
  ];
}

export function createInitialSnapStories(lang: 'en' | 'ar' = 'en'): SnapStory[] {
  if (lang === 'ar') {
    return [
      { id: 'sn_1', author: 'يوسف', color: '#2563eb', initials: 'ي', caption: 'في مقهى المدينة بانتظار الفيديو القادم!', timeAgo: '8m', viewed: false },
      { id: 'sn_2', author: 'طارق برو', color: '#be123c', initials: 'ط', caption: 'وصلني كارت الشاشة الجديد الآن.', timeAgo: '24m', viewed: false },
      { id: 'sn_3', author: 'نور', color: '#0d9488', initials: 'ن', caption: 'أعيد مشاهدة مقطع اللعب الأخير.', timeAgo: '1h', viewed: false },
      { id: 'sn_4', author: 'أليكس', color: '#d97706', initials: 'أ', caption: 'من جاهز لبث مشترك الليلة؟', timeAgo: '2h', viewed: false },
    ];
  }
  return [
    { id: 'sn_1', author: 'Youssef', color: '#2563eb', initials: 'YO', caption: 'At the city cafe waiting for your next upload!', timeAgo: '8m', viewed: false },
    { id: 'sn_2', author: 'TariqPro', color: '#be123c', initials: 'TP', caption: 'New RTX 4090 box just arrived.', timeAgo: '24m', viewed: false },
    { id: 'sn_3', author: 'Noor', color: '#0d9488', initials: 'NR', caption: 'Rewatching your last gaming clip.', timeAgo: '1h', viewed: false },
    { id: 'sn_4', author: 'AlexPlays', color: '#d97706', initials: 'AP', caption: 'Who is ready for a duo stream tonight?', timeAgo: '2h', viewed: false },
  ];
}
