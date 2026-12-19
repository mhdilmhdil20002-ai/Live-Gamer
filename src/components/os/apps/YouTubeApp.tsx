import { useCallback, useEffect, useState } from 'react';
import {
  PlaySquare,
  Upload,
  BarChart3,
  MessageSquare,
  ThumbsUp,
  Pin,
  Flag,
  Trash2,
  Reply,
  CalendarClock,
  CheckCircle2,
  Home,
  Search,
  Film,
  Tv,
  Zap,
  ListVideo,
  History,
  DollarSign,
  Play,
  Pause,
  Share2,
  Sparkles,
  Scissors,
  Music,
  Download,
  ExternalLink,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { ApprovedYouTubeVideo, CapCutDraft, GameSaveData, OSAppId, VideoCategory, VideoRecord } from '../../../types/game';
import { GAMES_LIST, MUSIC_TRACKS, THUMBNAIL_THEMES } from '../../../data/catalog';
import {
  computeSetupQuality,
  deduplicateYouTubeVideos,
  formatCompact,
  formatVideoDuration,
  getApprovedYouTubeVideos,
  getChannelRank,
  getTrendingMultiplierForCategory,
  isApprovedYouTubeId,
} from '../../../game/rules';

export type YouTubeTabId =
  | 'home'
  | 'shorts'
  | 'movies'
  | 'real_yt'
  | 'studio'
  | 'upload'
  | 'editor'
  | 'comments'
  | 'analytics'
  | 'history';

interface YouTubeAppProps {
  save: GameSaveData;
  initialTab?: YouTubeTabId;
  tabNonce?: number;
  activeYtVideo?: ApprovedYouTubeVideo | null;
  ytIsPlaying?: boolean;
  ytDurationMap?: Record<string, number>;
  onSelectYtVideo?: (video: ApprovedYouTubeVideo) => void;
  onToggleYtPlayback?: () => void;
  onSlotElementChange?: (el: HTMLDivElement | null) => void;
  onCatalogLoaded?: (videos: ApprovedYouTubeVideo[]) => void;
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
  onToggleLikeComment: (videoId: string, commentId: string) => void;
  onPinComment: (videoId: string, commentId: string) => void;
  onReportComment: (videoId: string, commentId: string) => void;
  onDeleteComment: (videoId: string, commentId: string) => void;
  onReplyComment: (videoId: string, commentId: string, text: string) => void;
  onPublishScheduled: (videoId: string) => void;
  onDismissTutorial: () => void;
  onWatchVideo: (id: string) => void;
  onOpenApp: (id: OSAppId) => void;
  onToggleMonetize: () => void;
  onExportDraft?: (draft: CapCutDraft) => void;
  onOpenInPlayer?: (url: string, title?: string) => void;
  onAddSearchHistory?: (q: string) => void;
}

const EFFECTS: CapCutDraft['effect'][] = ['none', 'cinematic', 'vibrant', 'retro', 'glow'];

export function YouTubeApp({
  save,
  initialTab = 'home',
  tabNonce = 0,
  activeYtVideo = null,
  ytIsPlaying = false,
  ytDurationMap = {},
  onSelectYtVideo,
  onToggleYtPlayback,
  onSlotElementChange,
  onCatalogLoaded,
  onCreateChannel,
  onUploadVideo,
  onToggleLikeComment,
  onPinComment,
  onReportComment,
  onDeleteComment,
  onReplyComment,
  onPublishScheduled,
  onDismissTutorial,
  onWatchVideo,
  onOpenApp,
  onToggleMonetize,
  onExportDraft,
}: YouTubeAppProps) {
  const lang = save.settings.language;
  const isAr = lang === 'ar';

  const [tab, setTab] = useState<YouTubeTabId>(initialTab);
  const [searchQ, setSearchQ] = useState('');
  const [homeCategory, setHomeCategory] = useState<string>('All');
  const [ytCollectionFilter, setYtCollectionFilter] = useState<'all' | 'user_10' | 'curated_4'>('all');
  const [watchingTitle, setWatchingTitle] = useState<string | null>(null);
  const [approvedVideos, setApprovedVideos] = useState<ApprovedYouTubeVideo[]>(() => getApprovedYouTubeVideos());
  const [ytEmbedId, setYtEmbedId] = useState<string>(
    () => activeYtVideo?.videoId || getApprovedYouTubeVideos()[0]?.videoId || '',
  );
  const [ytLoading, setYtLoading] = useState(false);

  // Integrated CapCut Video Editor state
  const [edTitle, setEdTitle] = useState(isAr ? 'مونتاج لقطة أسطورية' : 'Epic Clutch Edit');
  const [edGame, setEdGame] = useState(GAMES_LIST[0]);
  const [edTrimStart, setEdTrimStart] = useState(10);
  const [edTrimEnd, setEdTrimEnd] = useState(85);
  const [edCaption, setEdCaption] = useState(isAr ? 'نهاية مجنونة!' : 'INSANE ENDING!');
  const [edEffect, setEdEffect] = useState<CapCutDraft['effect']>('vibrant');
  const [edMusicTrack, setEdMusicTrack] = useState(MUSIC_TRACKS[3].id);

  const onCatalogLoadedRef = useCallback(
    (videos: ApprovedYouTubeVideo[]) => {
      onCatalogLoaded?.(videos);
    },
    [onCatalogLoaded],
  );

  const refreshApprovedYouTube = useCallback(async () => {
    setYtLoading(true);
    try {
      const resp = await fetch('/api/youtube/approved');
      if (resp.ok) {
        const json = (await resp.json()) as { videos?: ApprovedYouTubeVideo[] };
        const filtered = deduplicateYouTubeVideos(
          (json.videos ?? []).filter((v) => isApprovedYouTubeId(v.videoId)),
        );
        if (filtered.length > 0) {
          setApprovedVideos(filtered);
          onCatalogLoadedRef(filtered);
        }
      }
    } catch {
      const fallback = getApprovedYouTubeVideos();
      setApprovedVideos(fallback);
      onCatalogLoadedRef(fallback);
    } finally {
      setYtLoading(false);
    }
  }, [onCatalogLoadedRef]);

  useEffect(() => {
    if (tabNonce > 0) {
      setTab(initialTab);
    }
  }, [tabNonce, initialTab]);

  useEffect(() => {
    if (activeYtVideo?.videoId) {
      setYtEmbedId(activeYtVideo.videoId);
    }
  }, [activeYtVideo?.videoId]);

  useEffect(() => {
    if (tab === 'real_yt') {
      void refreshApprovedYouTube();
    } else {
      onSlotElementChange?.(null);
    }
    return () => {
      if (tab === 'real_yt') {
        onSlotElementChange?.(null);
      }
    };
  }, [tab, refreshApprovedYouTube, onSlotElementChange]);

  const slotCallbackRef = useCallback(
    (el: HTMLDivElement | null) => {
      onSlotElementChange?.(el);
    },
    [onSlotElementChange],
  );

  const enrichedApprovedVideos = approvedVideos.map((v) => {
    const resolvedSec = ytDurationMap[v.videoId] ?? v.durationSec;
    return {
      ...v,
      durationSec: resolvedSec,
      durationLabel: v.durationLabel || formatVideoDuration(resolvedSec),
    };
  });

  const selectedApprovedVideo =
    (activeYtVideo && enrichedApprovedVideos.find((v) => v.videoId === activeYtVideo.videoId)) ??
    enrichedApprovedVideos.find((v) => v.videoId === ytEmbedId && isApprovedYouTubeId(v.videoId)) ??
    enrichedApprovedVideos[0];

  const handlePlayApprovedVideo = (v: ApprovedYouTubeVideo) => {
    if (!isApprovedYouTubeId(v.videoId)) return;
    setYtEmbedId(v.videoId);
    onSelectYtVideo?.(v);
    onWatchVideo(v.title);
  };

  // Channel creation form
  const [chName, setChName] = useState(save.channel.name);
  const [chHandle, setChHandle] = useState(save.channel.handle);
  const [chDesc, setChDesc] = useState(save.channel.description);
  const [chBanner, setChBanner] = useState(save.channel.bannerTheme);

  // Upload form
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [tagsText, setTagsText] = useState(isAr ? 'ألعاب, تحدي, لقطات' : 'gaming, highlights, 2026');
  const [category, setCategory] = useState<VideoCategory>('Gaming');
  const [gameTitle, setGameTitle] = useState(GAMES_LIST[0]);
  const [thumb, setThumb] = useState(0);
  const [duration, setDuration] = useState(12);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [useCapCutId, setUseCapCutId] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState(save.channel.videos[0]?.id ?? '');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [uploadErr, setUploadErr] = useState('');

  const setupQuality = computeSetupQuality(save.equipped);
  const exportedDrafts = save.capCutDrafts.filter((d) => d.exported);
  const activeVideo: VideoRecord | undefined =
    save.channel.videos.find((v) => v.id === selectedVideoId) ?? save.channel.videos[0];

  const feedItems = [
    { id: 'rec_1', title: isAr ? 'كيف تبدأ قناة ألعاب ناجحة من الصفر' : 'From Starter Room to 1M Subscribers Setup Tour', author: isAr ? 'ستوديو لاب' : 'StudioLab', views: '820K', bg: 'linear-gradient(135deg,#0f172a,#0284c7)', kind: 'home', cat: 'Tech' },
    { id: 'rec_2', title: isAr ? 'أفضل إعدادات المونتاج السريع لعام 2026' : 'Ultimate Editing Workflow for Higher Retention', author: isAr ? 'مايا إيديت' : 'MayaEdits', views: '412K', bg: 'linear-gradient(135deg,#064e3b,#10b981)', kind: 'home', cat: 'Tutorial' },
    { id: 'rec_3', title: isAr ? 'استعراض ألعاب متجر Game Store الجديدة' : 'Top PC Releases on Game Store Tested at 120 FPS', author: isAr ? 'طارق برو' : 'TariqPro', views: '640K', bg: 'linear-gradient(135deg,#312e81,#e11d48)', kind: 'home', cat: 'Gaming' },
    { id: 'rec_4', title: isAr ? 'فيلم وثائقي: عالم صناعة المحتوى' : 'Documentary: Inside Indie Game Studios', author: isAr ? 'أفلام يوتيوب' : 'Creator Cinema', views: '1.2M', bg: 'linear-gradient(135deg,#431407,#d97706)', kind: 'movies', cat: 'Review' },
    { id: 'rec_5', title: isAr ? 'مسلسل: تحدي الثلاثين يوماً - الحلقة 1' : 'Series: 30-Day Esports Challenge Ep. 1', author: isAr ? 'سلاسل الألعاب' : 'Pro Series TV', views: '530K', bg: 'linear-gradient(135deg,#1e1b4b,#7c3aed)', kind: 'movies', cat: 'Challenge' },
    { id: 'rec_6', title: isAr ? 'لقطة قصيرة: انتصار في الثانية الأخيرة!' : '1v4 Final Second Clutch #Shorts', author: isAr ? 'نور جيمز' : 'NoorPlays', views: '290K', bg: 'linear-gradient(135deg,#881337,#f43f5e)', kind: 'shorts', cat: 'Gaming' },
    { id: 'rec_7', title: isAr ? 'نصيحة مايكروفون في 15 ثانية #شورتس' : 'Mic Upgrade Audio Test in 15s #Shorts', author: isAr ? 'خالد تك' : 'TechDaily', views: '185K', bg: 'linear-gradient(135deg,#0c4a6e,#38bdf8)', kind: 'shorts', cat: 'Tech' },
  ].filter((item) => {
    const matchesQ = !searchQ.trim() || item.title.toLowerCase().includes(searchQ.toLowerCase());
    const matchesCat = homeCategory === 'All' || item.cat === homeCategory;
    return matchesQ && matchesCat;
  });

  const editorFilter =
    edEffect === 'cinematic'
      ? 'contrast(1.18) saturate(0.9)'
      : edEffect === 'vibrant'
        ? 'saturate(1.45) brightness(1.06)'
        : edEffect === 'retro'
          ? 'sepia(0.55) contrast(1.05)'
          : edEffect === 'glow'
            ? 'brightness(1.15) contrast(1.1)'
            : 'none';

  if (!save.channel.created) {
    return (
      <div className="p-5 max-w-xl mx-auto flex flex-col gap-4 bg-[#0f0f0f] h-full overflow-y-auto text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white">
            <PlaySquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'أنشئ قناتك على يوتيوب' : 'Create Your YouTube Channel'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr ? 'اختر اسم القناة والغلاف والوصف للبدء.' : 'Customize your name, handle, banner, and bio.'}
            </p>
          </div>
        </div>
        <div className="h-24 rounded-xl p-4 flex items-end justify-between text-white" style={{ background: THUMBNAIL_THEMES[chBanner].bg }}>
          <div>
            <div className="font-display font-bold text-lg">{chName || (isAr ? 'قناتي' : 'My Channel')}</div>
            <div className="text-xs opacity-80">{chHandle || '@creator'}</div>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {THUMBNAIL_THEMES.map((th) => (
            <button key={th.id} type="button" onClick={() => setChBanner(th.id)} className={`h-7 rounded-lg border-2 cursor-pointer ${chBanner === th.id ? 'border-white' : 'border-transparent'}`} style={{ background: th.bg }} />
          ))}
        </div>
        <input value={chName} onChange={(e) => setChName(e.target.value)} placeholder={isAr ? 'اسم القناة' : 'Channel Name'} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white text-xs" />
        <input value={chHandle} onChange={(e) => setChHandle(e.target.value)} placeholder={isAr ? 'المعرّف' : 'Handle'} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white text-xs" />
        <textarea rows={2} value={chDesc} onChange={(e) => setChDesc(e.target.value)} placeholder={isAr ? 'الوصف' : 'Description'} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white text-xs" />
        <button
          type="button"
          onClick={() => chName.trim() && onCreateChannel(chName.trim(), chHandle.trim() || '@creator', chDesc.trim(), chBanner)}
          className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold cursor-pointer"
        >
          {isAr ? 'إنشاء القناة والبدء' : 'Launch Channel'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#0f0f0f] text-slate-100 text-xs overflow-hidden">
      {/* Compact YouTube Left Sidebar */}
      <div className="w-36 shrink-0 bg-[#141414] border-r border-white/10 p-2 flex flex-col gap-1 overflow-y-auto">
        <div className="flex items-center gap-2 px-2 py-1.5 mb-1">
          <div className="w-6 h-6 rounded-md bg-red-600 flex items-center justify-center text-white shrink-0">
            <PlaySquare className="w-3.5 h-3.5" />
          </div>
          <span className="font-display font-bold text-sm text-white">YouTube</span>
        </div>

        {([
          ['home', Home, isAr ? 'الرئيسية' : 'Home'],
          ['shorts', Zap, isAr ? 'شورتس' : 'Shorts'],
          ['movies', Film, isAr ? 'أفلام' : 'Movies/TV'],
          ['real_yt', Tv, isAr ? 'يوتيوب مباشر' : 'Real YouTube'],
          ['studio', PlaySquare, isAr ? 'استوديو القناة' : 'Studio'],
          ['upload', Upload, isAr ? 'رفع فيديو' : 'Upload'],
          ['editor', Scissors, isAr ? 'محرر الفيديو' : 'Video Editor'],
          ['comments', MessageSquare, isAr ? 'التعليقات' : 'Comments'],
          ['analytics', BarChart3, isAr ? 'الأرباح' : 'Analytics'],
          ['history', History, isAr ? 'السجل' : 'History'],
        ] as const).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              if (id === 'real_yt') void refreshApprovedYouTube();
            }}
            className={`w-full px-2.5 py-2 rounded-lg text-[11px] font-medium flex items-center gap-2 cursor-pointer text-left ${
              tab === id ? 'bg-red-600 text-white font-bold' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Main Column */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Search & Action Bar */}
        <div className="px-3 py-2 border-b border-white/10 flex flex-wrap items-center gap-2 bg-[#161616] shrink-0">
          <div className="flex-1 min-w-[160px] flex items-center gap-2 bg-[#0f0f0f] border border-white/15 rounded-full px-3 py-1.5">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={isAr ? 'ابحث في الفيديوهات...' : 'Search YouTube & Studio...'}
              className="bg-transparent outline-none flex-1 text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setTab('editor')}
            className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" /> {isAr ? 'مونتاج (+38%)' : 'Editor (+38%)'}
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> {isAr ? 'رفع' : 'Create'}
          </button>
        </div>

        {/* First-time optional tip */}
        {!save.channel.tutorialSeen && tab !== 'real_yt' && (
          <div className="mx-3 mt-2 p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 text-sky-200">
              <Sparkles className="w-4 h-4 shrink-0 text-sky-400" />
              <span>
                {isAr
                  ? 'نصيحة: افتح Game Store لتحميل ألعاب جديدة، ثم استخدم محرر الفيديو المدمج لزيادة المشاهدات +38%!'
                  : 'Tip: Download games in Game Store, edit highlights inside the integrated Video Editor, and boost views +38%!'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => { onDismissTutorial(); onOpenApp('gamestore'); }} className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold whitespace-nowrap cursor-pointer">
                {isAr ? 'فتح Game Store' : 'Open Game Store'}
              </button>
              <button type="button" onClick={onDismissTutorial} className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 whitespace-nowrap cursor-pointer">
                {isAr ? 'تخطي' : 'Skip'}
              </button>
            </div>
          </div>
        )}

        {/* Mini player bar */}
        {watchingTitle && (
          <div className="mx-3 mt-2 rounded-xl bg-black border border-white/15 p-3 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 text-xs">
              <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center"><Play className="w-4 h-4 fill-white text-white" /></div>
              <div>
                <div className="font-bold text-white">{watchingTitle}</div>
                <div className="text-[10px] text-emerald-400">{isAr ? 'جاري التشغيل الآن · 1080p 60fps' : 'Playing now · 1080p 60fps'}</div>
              </div>
            </div>
            <button type="button" onClick={() => setWatchingTitle(null)} className="px-2.5 py-1 rounded bg-white/10 text-xs cursor-pointer">{isAr ? 'إغلاق' : 'Close'}</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto os-scroll p-3">
          {(tab === 'home' || tab === 'shorts' || tab === 'movies') && (
            <div className="space-y-3">
              {tab === 'home' && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {(['All', 'Gaming', 'Tech', 'Tutorial', 'Challenge', 'Review'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setHomeCategory(c)}
                      className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer ${
                        homeCategory === c ? 'bg-white text-slate-950' : 'bg-[#222222] text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <div className={`grid gap-3 ${tab === 'shorts' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
                {feedItems
                  .filter((x) => (tab === 'home' ? true : x.kind === tab))
                  .map((item) => (
                    <div
                      key={item.id}
                      onClick={() => { setWatchingTitle(item.title); onWatchVideo(item.title); }}
                      className="rounded-xl overflow-hidden bg-[#181818] border border-white/10 cursor-pointer hover:border-red-400/50 transition"
                    >
                      <div className={`${tab === 'shorts' ? 'h-36' : 'h-24'} p-3 flex items-end justify-between`} style={{ background: item.bg }}>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-black/55 text-white font-semibold flex items-center gap-1">
                          {item.kind === 'movies' ? <Tv className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          {item.views}
                        </span>
                        <Share2 className="w-3.5 h-3.5 text-white/80" />
                      </div>
                      <div className="p-2.5">
                        <div className="text-xs font-bold text-white line-clamp-2">{item.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{item.author}</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === 'editor' && (
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-white">
                  <Scissors className="w-4 h-4 text-sky-400" />
                  {isAr ? 'محرر الفيديو المدمج (YouTube Studio Editor)' : 'Integrated Video Editor (CapCut Pro Engine)'}
                </div>
                <span className="text-[11px] text-emerald-400 font-semibold">
                  {isAr ? 'التصدير يرفع المشاهدات +38%' : 'Export boosts views +38%'}
                </span>
              </div>

              <div
                className="h-36 rounded-xl bg-gradient-to-br from-slate-900 via-sky-900 to-rose-900 border border-white/15 flex items-center justify-center relative overflow-hidden"
                style={{ filter: editorFilter }}
              >
                <div className="text-center px-4">
                  <div className="text-xs uppercase tracking-wider text-sky-200">{edGame}</div>
                  <div className="font-display text-2xl font-extrabold text-white drop-shadow">{edCaption || edTitle}</div>
                </div>
                <span className="absolute bottom-2 right-3 text-[10px] font-mono-num bg-black/55 px-2 py-0.5 rounded text-white">
                  {edTrimStart}s → {edTrimEnd}s ({Math.max(5, edTrimEnd - edTrimStart)}s)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'اسم المشروع' : 'Project Title'}</span>
                  <input value={edTitle} onChange={(e) => setEdTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'اللعبة' : 'Source Gameplay'}</span>
                  <select value={edGame} onChange={(e) => setEdGame(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white">
                    {GAMES_LIST.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'الترجمة على الشاشة' : 'On-Screen Caption'}</span>
                  <input value={edCaption} onChange={(e) => setEdCaption(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400 flex items-center gap-1"><Music className="w-3 h-3" /> {isAr ? 'الموسيقى' : 'Music Track'}</span>
                  <select value={edMusicTrack} onChange={(e) => setEdMusicTrack(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white">
                    {MUSIC_TRACKS.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.mood})</option>)}
                  </select>
                </label>
              </div>

              <div className="rounded-xl bg-[#181818] border border-white/10 p-3 flex flex-col gap-2">
                <div className="flex justify-between text-slate-300">
                  <span>{isAr ? 'قص الخط الزمني' : 'Trim Timeline'}</span>
                  <span className="font-mono-num">{edTrimStart}s – {edTrimEnd}s</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="range" min={0} max={50} value={edTrimStart} onChange={(e) => setEdTrimStart(Number(e.target.value))} className="accent-sky-400" />
                  <input type="range" min={55} max={100} value={edTrimEnd} onChange={(e) => setEdTrimEnd(Number(e.target.value))} className="accent-sky-400" />
                </div>
              </div>

              <div>
                <div className="text-slate-400 mb-1.5 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> {isAr ? 'التأثير البصري' : 'Visual Effect'}</div>
                <div className="flex flex-wrap gap-1.5">
                  {EFFECTS.map((ef) => (
                    <button
                      key={ef}
                      type="button"
                      onClick={() => setEdEffect(ef)}
                      className={`px-3 py-1.5 rounded-lg capitalize cursor-pointer ${
                        edEffect === ef ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-[#222222] text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {ef}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const id = `draft_${Date.now()}`;
                  onExportDraft?.({
                    id,
                    title: edTitle.trim() || 'Edited Video',
                    game: edGame,
                    trimStart: edTrimStart,
                    trimEnd: edTrimEnd,
                    captionText: edCaption,
                    effect: edEffect,
                    musicTrack: edMusicTrack,
                    exported: true,
                  });
                  setUseCapCutId(id);
                  setGameTitle(edGame);
                  if (!title.trim()) setTitle(edTitle.trim());
                  setTab('upload');
                }}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" /> {isAr ? 'تصدير واستخدام في الرفع' : 'Export & Continue to Upload'}
              </button>
            </div>
          )}

          {tab === 'real_yt' && (() => {
            const visibleApproved = enrichedApprovedVideos.filter((v) => {
              if (!isApprovedYouTubeId(v.videoId)) return false;
              if (ytCollectionFilter !== 'all' && (v.collection ?? 'user_10') !== ytCollectionFilter) return false;
              if (!searchQ.trim()) return true;
              const q = searchQ.toLowerCase();
              return (
                v.title.toLowerCase().includes(q) ||
                v.authorName.toLowerCase().includes(q) ||
                v.videoId.toLowerCase().includes(q)
              );
            });
            const userCount = enrichedApprovedVideos.filter((v) => (v.collection ?? 'user_10') === 'user_10').length;
            const curatedCount = enrichedApprovedVideos.filter((v) => v.collection === 'curated_4').length;
            const playerTargetVideo = activeYtVideo
              ? enrichedApprovedVideos.find((v) => v.videoId === activeYtVideo.videoId) ?? activeYtVideo
              : selectedApprovedVideo;
            const activeDurLabel =
              playerTargetVideo?.durationLabel || formatVideoDuration(playerTargetVideo?.durationSec);

            return (
              <div className="space-y-3 text-xs max-w-3xl mx-auto" data-testid="youtube-approved-tab">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#16161c] border border-red-500/30 p-3">
                  <div>
                    <div className="font-bold text-sm text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-red-400" />
                      <span>
                        {isAr
                          ? `مكتبة يوتيوب الرسمية (${enrichedApprovedVideos.length} فيديو)`
                          : `YouTube Video Library (${enrichedApprovedVideos.length} Videos)`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isAr
                        ? 'يستمر الصوت بالعمل في الخلفية عند التصغير لشريط النظام أو إغلاق النافذة حسب الإعدادات.'
                        : 'Plays via official YouTube IFrame API with fullscreen support and continuous System Tray background audio.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ytLoading}
                    onClick={() => void refreshApprovedYouTube()}
                    className="px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-200 font-semibold cursor-pointer hover:bg-red-600/35"
                  >
                    {ytLoading ? '...' : (isAr ? 'تحديث القائمة' : 'Refresh List')}
                  </button>
                </div>

                {/* Collection filter chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    ['all', isAr ? `الكل (${enrichedApprovedVideos.length})` : `All (${enrichedApprovedVideos.length})`],
                    ['user_10', isAr ? `الفيديوهات المضافة (${userCount})` : `Added Videos (${userCount})`],
                    ['curated_4', isAr ? `مميزة (${curatedCount})` : `Featured (${curatedCount})`],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setYtCollectionFilter(key)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        ytCollectionFilter === key
                          ? 'bg-red-600 text-white'
                          : 'bg-[#1c1c24] text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Video Player Stage (aligned with singleton PersistentYouTubeStage when active, or interactive starter poster) */}
                {playerTargetVideo && isApprovedYouTubeId(playerTargetVideo.videoId) && (
                  <div className="rounded-xl bg-black border border-red-500/35 overflow-hidden">
                    {onSelectYtVideo ? (
                      activeYtVideo ? (
                        <div
                          ref={slotCallbackRef}
                          data-testid="youtube-player-slot"
                          className="w-full h-56 sm:h-64 bg-black"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePlayApprovedVideo(playerTargetVideo)}
                          className="relative w-full h-56 sm:h-64 bg-black group cursor-pointer block overflow-hidden"
                          aria-label={`Play ${playerTargetVideo.title}`}
                        >
                          <img
                            src={playerTargetVideo.thumbnail}
                            alt={playerTargetVideo.title}
                            className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col items-center justify-center gap-2">
                            <span className="w-14 h-14 rounded-full bg-red-600 group-hover:bg-red-500 text-white flex items-center justify-center shadow-2xl">
                              <Play className="w-6 h-6 fill-current ml-0.5" />
                            </span>
                            <span className="text-xs font-bold text-white px-3 py-1 rounded-lg bg-black/70">
                              {isAr ? 'اضغط لتشغيل الفيديو الآن' : 'Click to Play Video'}
                            </span>
                          </div>
                          {activeDurLabel && (
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono-num text-white">
                              {activeDurLabel}
                            </span>
                          )}
                        </button>
                      )
                    ) : (
                      <iframe
                        key={playerTargetVideo.videoId}
                        title={playerTargetVideo.title}
                        src={playerTargetVideo.embedUrl}
                        className="w-full h-56 sm:h-64 bg-black"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    )}
                    <div className="px-3 py-2.5 bg-[#121218] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{playerTargetVideo.title}</div>
                        <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                          <span>{playerTargetVideo.authorName}</span>
                          <span>· ID: {playerTargetVideo.videoId}</span>
                          {activeDurLabel && (
                            <span className="inline-flex items-center gap-1 font-mono-num text-slate-300">
                              <Clock className="w-3 h-3" /> {activeDurLabel}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {onSelectYtVideo && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeYtVideo?.videoId === playerTargetVideo.videoId && onToggleYtPlayback) {
                                onToggleYtPlayback();
                              } else {
                                handlePlayApprovedVideo(playerTargetVideo);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {activeYtVideo?.videoId === playerTargetVideo.videoId && ytIsPlaying ? (
                              <>
                                <Pause className="w-3.5 h-3.5" />
                                <span>{isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{isAr ? 'تشغيل' : 'Play'}</span>
                              </>
                            )}
                          </button>
                        )}
                        <a
                          href={playerTargetVideo.watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {isAr ? 'فتح في YouTube' : 'Open on YouTube'}
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Video Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="youtube-approved-grid">
                  {visibleApproved.map((v, index) => {
                    const isActive = playerTargetVideo?.videoId === v.videoId && Boolean(activeYtVideo);
                    const durLabel = v.durationLabel || formatVideoDuration(v.durationSec);
                    return (
                      <div
                        key={v.videoId}
                        data-testid={`approved-yt-card-${v.videoId}`}
                        className={`rounded-xl bg-[#16161c] border overflow-hidden flex flex-col transition ${
                          isActive ? 'border-red-500 shadow-lg shadow-red-600/20' : 'border-white/10 hover:border-red-400/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayApprovedVideo(v)}
                          aria-label={`Play ${v.title}`}
                          className="relative h-36 w-full bg-black overflow-hidden group cursor-pointer block text-start"
                        >
                          <img
                            src={v.thumbnail}
                            alt={v.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-black/75 group-hover:bg-red-600 text-white flex items-center justify-center transition-colors">
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </span>
                          </div>
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-bold text-white">
                            #{index + 1} · {v.videoId}
                          </span>
                          {durLabel && (
                            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-[10px] font-mono-num font-semibold text-white">
                              {durLabel}
                            </span>
                          )}
                        </button>
                        <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <div className="font-bold text-white line-clamp-2">{v.title}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center justify-between gap-2">
                              <span className="truncate">{v.authorName}</span>
                              {durLabel && <span className="font-mono-num shrink-0">{durLabel}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handlePlayApprovedVideo(v)}
                              className={`flex-1 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                isActive ? 'bg-red-600 text-white' : 'bg-white/10 hover:bg-red-600 text-white'
                              }`}
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              {isActive
                                ? (isAr ? 'يعمل الآن' : 'Playing')
                                : (isAr ? 'تشغيل الفيديو' : 'Watch Video')}
                            </button>
                            <a
                              href={v.shareUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold flex items-center gap-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>YouTube</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {tab === 'history' && (
            <div className="space-y-2 text-xs">
              <div className="font-bold flex items-center gap-1.5 mb-2"><ListVideo className="w-4 h-4 text-red-400" /> {isAr ? 'سجل المشاهدة' : 'Watch History'}</div>
              {(save.channel.watchHistory ?? []).length === 0 && (
                <div className="text-slate-400 py-8 text-center">{isAr ? 'لم تشاهد أي فيديو بعد.' : 'No watched videos yet.'}</div>
              )}
              {(save.channel.watchHistory ?? []).map((titleStr, idx) => (
                <div key={`${titleStr}_${idx}`} className="p-2.5 rounded-xl bg-[#181818] border border-white/10">{titleStr}</div>
              ))}
            </div>
          )}

          {tab === 'studio' && (() => {
            const rank = getChannelRank(save.channel.subscribers, save.competitors ?? []);
            const totalRanks = (save.competitors ?? []).length + 1;
            const trends = save.trendingTopics ?? [];
            return (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl p-4 text-white flex flex-wrap items-center justify-between gap-4" style={{ background: THUMBNAIL_THEMES[save.channel.bannerTheme].bg }}>
                <div>
                  <div className="font-display text-lg font-bold">{save.channel.name}</div>
                  <div className="text-xs opacity-85">
                    {save.channel.handle} · {isAr ? `جودة التجهيزات: ${setupQuality}/100` : `Setup Quality: ${setupQuality}/100`} · {isAr ? `الترتيب #${rank} من ${totalRanks}` : `Rank #${rank} of ${totalRanks}`}
                  </div>
                </div>
                <div className="flex gap-4 font-mono-num text-xs">
                  <div><div className="opacity-75">{isAr ? 'مشتركين' : 'Subs'}</div><div className="text-base font-bold">{formatCompact(save.channel.subscribers)}</div></div>
                  <div><div className="opacity-75">{isAr ? 'مشاهدات' : 'Views'}</div><div className="text-base font-bold">{formatCompact(save.channel.totalViews)}</div></div>
                  <div><div className="opacity-75">{isAr ? 'أرباح' : 'Earnings'}</div><div className="text-base font-bold text-emerald-300">${save.channel.totalRevenue.toFixed(0)}</div></div>
                </div>
              </div>
              {trends.length > 0 && (
                <div className="rounded-xl bg-[#181818] border border-red-500/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-bold text-red-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {isAr ? `ترندات اليوم ${save.day}:` : `Day ${save.day} Trending:`}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {trends.map((tr) => (
                      <span key={tr.id} className="px-2 py-0.5 rounded-md bg-red-600/20 border border-red-500/40 text-red-100 font-semibold font-mono-num">
                        {isAr ? tr.titleAr : tr.title} ({tr.multiplier.toFixed(2)}×)
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {save.channel.videos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
                  <p>{isAr ? 'لم ترفع أي فيديو بعد.' : 'No videos published yet.'}</p>
                  <button type="button" onClick={() => setTab('upload')} className="mt-3 px-4 py-2 rounded-lg bg-red-600 text-white font-semibold cursor-pointer">
                    {isAr ? 'ارفع أول فيديو' : 'Upload First Video'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {save.channel.videos.map((v) => (
                    <div key={v.id} className="rounded-xl bg-[#181818] border border-white/10 overflow-hidden flex flex-col">
                      <div className="h-20 p-2.5 flex items-end justify-between text-white" style={{ background: THUMBNAIL_THEMES[v.thumbnailTheme % THUMBNAIL_THEMES.length].bg }}>
                        <span className="text-[11px] font-bold bg-black/55 px-2 py-0.5 rounded">{v.gameTitle}</span>
                        <span className="text-[10px] font-mono-num bg-black/60 px-1.5 py-0.5 rounded">{v.durationMin}:00</span>
                      </div>
                      <div className="p-2.5 flex flex-col gap-1.5">
                        <div className="font-semibold text-xs text-white truncate">{v.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num flex flex-wrap gap-2">
                          <span>{v.status === 'scheduled' ? `${isAr ? 'مجدول' : 'Scheduled'} D${v.scheduledDay}` : `${formatCompact(v.views)}`}</span>
                          <span>·</span>
                          <span className="text-emerald-400">${v.revenue.toFixed(2)}</span>
                          <span>·</span>
                          <span>{v.comments.length} {isAr ? 'تعليق' : 'comments'}</span>
                        </div>
                        <div className="flex gap-2">
                          {v.status === 'scheduled' ? (
                            <button type="button" onClick={() => onPublishScheduled(v.id)} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
                              <CheckCircle2 className="w-3 h-3" /> {isAr ? 'نشر الآن' : 'Publish'}
                            </button>
                          ) : (
                            <button type="button" onClick={() => { setSelectedVideoId(v.id); setTab('comments'); }} className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-slate-200 cursor-pointer">
                              {isAr ? 'قراءة التعليقات' : 'Read Comments'} ({v.comments.length})
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            );
          })()}

          {tab === 'upload' && (
            <form
              className="max-w-xl mx-auto flex flex-col gap-3 text-xs"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim()) {
                  setUploadErr(isAr ? 'يرجى كتابة عنوان الفيديو.' : 'Please enter a video title.');
                  return;
                }
                setUploadErr('');
                const chosenDraft = exportedDrafts.find((d) => d.id === useCapCutId);
                onUploadVideo({
                  title: title.trim(),
                  description: desc.trim() || `${gameTitle}`,
                  category,
                  tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
                  thumbnailTheme: thumb,
                  gameTitle: chosenDraft ? chosenDraft.game : gameTitle,
                  durationMin: duration,
                  scheduleDay: scheduleEnabled ? save.day + 1 : undefined,
                  editedWithCapCut: Boolean(chosenDraft),
                  capCutEffect: chosenDraft?.effect,
                  capCutCaption: chosenDraft?.captionText,
                });
                setTitle(''); setDesc(''); setUseCapCutId(''); setTab('studio');
              }}
            >
              {uploadErr && <div className="text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">{uploadErr}</div>}
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isAr ? 'عنوان الفيديو...' : 'Video title...'} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white" />
              {(() => {
                const activeMult = getTrendingMultiplierForCategory(save.trendingTopics ?? [], category);
                return activeMult > 1 ? (
                  <div className="rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-emerald-200 font-semibold flex items-center justify-between">
                    <span>{isAr ? `🔥 فئة "${category}" رائجة اليوم!` : `🔥 "${category}" is trending today!`}</span>
                    <span className="font-mono-num font-bold">{activeMult.toFixed(2)}×</span>
                  </div>
                ) : null;
              })()}
              <div className="grid grid-cols-2 gap-2">
                <select value={category} onChange={(e) => setCategory(e.target.value as VideoCategory)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white">
                  {(['Gaming', 'Challenge', 'Tech', 'Tutorial', 'Vlog', 'Review'] as VideoCategory[]).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={gameTitle} onChange={(e) => setGameTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white">
                  {GAMES_LIST.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={isAr ? 'الوصف...' : 'Description...'} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white" />
                <input type="number" min={3} max={60} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="px-3 py-2 rounded-lg bg-[#1c1c1c] border border-white/10 text-white font-mono-num" />
              </div>
              <div className="flex gap-2">
                <select value={useCapCutId} onChange={(e) => setUseCapCutId(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-[#1c1c1c] border border-emerald-500/40 text-white">
                  <option value="">{isAr ? 'بدون مونتاج محرر الفيديو' : 'Raw unedited recording'}</option>
                  {exportedDrafts.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.effect})</option>)}
                </select>
                <button type="button" onClick={() => setTab('editor')} className="px-3 py-2 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-semibold cursor-pointer">
                  {isAr ? 'تحرير الآن' : 'Open Editor'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {THUMBNAIL_THEMES.map((th) => (
                  <button key={th.id} type="button" onClick={() => setThumb(th.id)} className={`h-11 rounded-lg p-1.5 text-[10px] font-semibold text-white border-2 cursor-pointer flex items-end ${thumb === th.id ? 'border-white' : 'border-transparent'}`} style={{ background: th.bg }}>
                    {th.name}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input type="checkbox" checked={scheduleEnabled} onChange={(e) => setScheduleEnabled(e.target.checked)} className="accent-red-500" />
                <CalendarClock className="w-3.5 h-3.5" />
                <span>{isAr ? `جدولة لليوم ${save.day + 1}` : `Schedule for Day ${save.day + 1}`}</span>
              </label>
              <button type="submit" className="py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold cursor-pointer">
                {scheduleEnabled ? (isAr ? 'جدولة' : 'Schedule') : (isAr ? 'نشر الآن' : 'Publish Now')}
              </button>
            </form>
          )}

          {tab === 'comments' && (
            <div className="flex flex-col gap-3">
              {save.channel.videos.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-8">{isAr ? 'ارفع فيديو أولاً لمشاهدة تعليقات المتابعين.' : 'Upload a video first to see dynamic viewer comments.'}</div>
              ) : (
                <>
                  <select value={activeVideo?.id ?? ''} onChange={(e) => setSelectedVideoId(e.target.value)} className="bg-[#1c1c1c] border border-white/10 rounded-lg px-3 py-2 text-xs text-white">
                    {save.channel.videos.map((v) => <option key={v.id} value={v.id}>{v.title} ({v.comments.length})</option>)}
                  </select>
                  {activeVideo && activeVideo.comments.slice().sort((a, b) => Number(b.pinned) - Number(a.pinned)).map((c) => (
                    <div key={c.id} className="rounded-xl bg-[#181818] border border-white/10 p-3 flex flex-col gap-2 text-xs">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shrink-0" style={{ backgroundColor: c.authorColor }}>{c.initials}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-white">{c.authorName}</span>
                            <span className="text-slate-400">{c.createdAtLabel}</span>
                            {c.pinned && <span className="text-sky-400 font-semibold">{isAr ? 'مثبت' : 'Pinned'}</span>}
                          </div>
                          <p className="text-slate-200 mt-1">{c.text}</p>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                            <button type="button" onClick={() => onToggleLikeComment(activeVideo.id, c.id)} className={`flex items-center gap-1 cursor-pointer ${c.likedByOwner ? 'text-sky-400 font-semibold' : ''}`}><ThumbsUp className="w-3 h-3" /> {c.likes}</button>
                            <button type="button" onClick={() => setReplyOpenId(replyOpenId === c.id ? null : c.id)} className="flex items-center gap-1 cursor-pointer"><Reply className="w-3 h-3" /> {isAr ? 'رد' : 'Reply'}</button>
                            <button type="button" onClick={() => onPinComment(activeVideo.id, c.id)} className="flex items-center gap-1 cursor-pointer"><Pin className="w-3 h-3" /> {isAr ? 'تثبيت' : 'Pin'}</button>
                            <button type="button" onClick={() => onReportComment(activeVideo.id, c.id)} className="flex items-center gap-1 cursor-pointer"><Flag className="w-3 h-3" /> {isAr ? 'إبلاغ' : 'Report'}</button>
                            <button type="button" onClick={() => onDeleteComment(activeVideo.id, c.id)} className="flex items-center gap-1 cursor-pointer"><Trash2 className="w-3 h-3" /> {isAr ? 'حذف' : 'Delete'}</button>
                          </div>
                        </div>
                      </div>
                      {c.replies.map((r) => (
                        <div key={r.id} className="pl-3 ml-8 border-l border-white/15 bg-black/40 rounded-lg px-2.5 py-1">
                          <span className={r.isOwner ? 'font-bold text-red-400' : 'font-semibold text-slate-300'}>{r.authorName}: </span>
                          <span className="text-slate-200">{r.text}</span>
                        </div>
                      ))}
                      {replyOpenId === c.id && (
                        <form className="pl-8 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!replyText.trim()) return; onReplyComment(activeVideo.id, c.id, replyText.trim()); setReplyText(''); setReplyOpenId(null); }}>
                          <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={isAr ? 'اكتب رداً...' : 'Write a reply...'} className="flex-1 px-2.5 py-1 rounded-lg bg-[#1c1c1c] border border-white/15 text-white" />
                          <button type="submit" className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer">{isAr ? 'إرسال' : 'Send'}</button>
                        </form>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {tab === 'analytics' && (
            <div className="flex flex-col gap-3 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 font-mono-num">
                <div className="rounded-xl bg-[#181818] border border-white/10 p-3"><div className="text-slate-400">{isAr ? 'المشتركون' : 'Subscribers'}</div><div className="text-lg font-bold">{formatCompact(save.channel.subscribers)}</div></div>
                <div className="rounded-xl bg-[#181818] border border-white/10 p-3"><div className="text-slate-400">{isAr ? 'المشاهدات' : 'Total Views'}</div><div className="text-lg font-bold">{formatCompact(save.channel.totalViews)}</div></div>
                <div className="rounded-xl bg-[#181818] border border-white/10 p-3"><div className="text-slate-400">{isAr ? 'الأرباح' : 'Ad Revenue'}</div><div className="text-lg font-bold text-emerald-400">${save.channel.totalRevenue.toFixed(2)}</div></div>
                <div className="rounded-xl bg-[#181818] border border-white/10 p-3"><div className="text-slate-400">{isAr ? 'السمعة' : 'Reputation'}</div><div className="text-lg font-bold text-sky-400">{save.channel.reputation}/100</div></div>
              </div>
              <div className="rounded-xl bg-[#181818] border border-white/10 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                  <div>
                    <div className="font-bold">{isAr ? 'تحقيق الدخل والإعلانات' : 'Monetization Program'}</div>
                    <div className="text-[11px] text-slate-400">
                      {save.channel.monetized
                        ? (isAr ? 'مفعل! أرباح الإعلانات مضافة تلقائياً.' : 'Enabled! Ad payouts active on all uploads.')
                        : (isAr ? 'متاح عند الوصول إلى 100 مشترك.' : 'Unlock at 100 subscribers for boosted payouts.')}
                    </div>
                  </div>
                </div>
                {!save.channel.monetized && (
                  <button
                    type="button"
                    disabled={save.channel.subscribers < 100}
                    onClick={onToggleMonetize}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
                  >
                    {isAr ? 'تفعيل' : 'Enable'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
