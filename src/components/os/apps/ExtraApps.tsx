import { useState } from 'react';
import {
  Play,
  Pause,
  Search,
  Heart,
  Plus,
  CheckCircle2,
  Camera,
  Save,
} from 'lucide-react';
import { CloseBehavior, GameSaveData, GameSettings, OSAppId, ThemePresetId, UiThemeConfig } from '../../../types/game';
import { CATALOG_ITEMS, MUSIC_TRACKS, OS_WALLPAPERS } from '../../../data/catalog';
import { soundEngine } from '../../../game/audio';
import { t } from '../../../data/i18n';
import {
  DEFAULT_UI_THEME,
  deleteSaveSlot,
  formatCompact,
  listSaveSlots,
  UI_THEME_PRESETS,
} from '../../../game/rules';
import { clampFpsToHardware, getCachedHardwareCapabilities } from '../../../game/hardware';

export function SpotifyApp() {
  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playlist, setPlaylist] = useState<string[]>(['t1', 't2']);

  const filtered = MUSIC_TRACKS.filter(
    (m) =>
      m.title.toLowerCase().includes(query.toLowerCase()) ||
      m.artist.toLowerCase().includes(query.toLowerCase()) ||
      m.mood.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="p-4 flex flex-col gap-3 h-full overflow-y-auto os-scroll">
      <div className="flex items-center gap-2 bg-slate-800 border border-white/10 rounded-lg px-3 py-2">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tracks, moods, artists..."
          className="bg-transparent text-xs text-white flex-1 focus:outline-none"
        />
      </div>
      <div className="flex flex-col gap-2">
        {filtered.map((tr, idx) => {
          const isPlaying = playingId === tr.id;
          const saved = playlist.includes(tr.id);
          return (
            <div key={tr.id} className="rounded-xl bg-slate-800/75 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{tr.title}</div>
                <div className="text-[11px] text-slate-400">{tr.artist} · {tr.mood} · {tr.duration}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setPlaylist((prev) => (prev.includes(tr.id) ? prev.filter((x) => x !== tr.id) : [...prev, tr.id]))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] cursor-pointer ${saved ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/10 text-slate-300'}`}
                >
                  {saved ? 'In Playlist' : '+ Playlist'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      soundEngine.stopMusic();
                      setPlayingId(null);
                    } else {
                      soundEngine.startMusic(idx);
                      setPlayingId(tr.id);
                    }
                  }}
                  className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-[11px] text-slate-400">Saved Playlist: {playlist.length} tracks</div>
    </div>
  );
}

export function TikTokApp({
  save,
  onLikePost,
  onUploadShort,
}: {
  save: GameSaveData;
  onLikePost: (id: string) => void;
  onUploadShort: (caption: string) => void;
}) {
  const [caption, setCaption] = useState('');

  return (
    <div className="p-4 flex flex-col gap-3 h-full overflow-y-auto os-scroll">
      <div className="flex items-center justify-between text-xs">
        <span className="font-display font-bold text-white text-sm">TikTok Feed</span>
        <span className="font-mono-num text-rose-400 font-semibold">{formatCompact(save.tiktokFollowers)} Followers</span>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!caption.trim()) return;
          onUploadShort(caption.trim());
          setCaption('');
        }}
      >
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Upload a short clip caption..."
          className="flex-1 bg-slate-800 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
        />
        <button type="submit" className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Post
        </button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {save.tiktokPosts.map((p) => (
          <div key={p.id} className="rounded-xl p-3.5 text-white flex flex-col gap-2" style={{ background: p.color }}>
            <div className="text-xs font-bold">{p.author} <span className="opacity-75 font-normal">{p.handle}</span></div>
            <p className="text-sm leading-snug">{p.caption}</p>
            <div className="flex items-center justify-between text-xs mt-1">
              <span className="font-mono-num">{formatCompact(p.views)} views</span>
              <button
                type="button"
                onClick={() => onLikePost(p.id)}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                  p.liked ? 'bg-white text-rose-600 font-bold' : 'bg-black/35 text-white'
                }`}
              >
                <Heart className="w-3.5 h-3.5" /> {formatCompact(p.likes)}
              </button>
            </div>
            <div className="text-[11px] opacity-85 border-t border-white/20 pt-1.5">
              {p.comments.slice(0, 2).join(' · ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SnapchatApp({
  save,
  onViewStory,
}: {
  save: GameSaveData;
  onViewStory: (id: string) => void;
}) {
  const isAr = save.settings.language === 'ar';
  const [active, setActive] = useState(save.snapStories[0]?.id ?? '');
  const [caption, setCaption] = useState('');
  const [sharedNote, setSharedNote] = useState('');
  const cur = save.snapStories.find((s) => s.id === active);

  return (
    <div className="p-4 flex flex-col gap-3 h-full overflow-y-auto os-scroll text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display font-bold text-amber-300 text-sm">
          <Camera className="w-4 h-4" /> {isAr ? 'سناب شات' : 'Snapchat Stories'}
        </div>
        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
          {isAr ? 'محاكاة + مشاركة' : 'SIMULATED + SHARE'}
        </span>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {save.snapStories.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => {
              setActive(st.id);
              onViewStory(st.id);
            }}
            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white border-2 ${
                st.viewed ? 'border-slate-600' : 'border-amber-400'
              }`}
              style={{ backgroundColor: st.color }}
            >
              {st.initials}
            </div>
            <span className="text-[10px] text-slate-300">{st.author}</span>
          </button>
        ))}
      </div>
      {cur && (
        <div className="rounded-xl p-5 text-white text-center flex flex-col gap-2" style={{ backgroundColor: cur.color }}>
          <div className="text-xs opacity-80">{cur.author} · {cur.timeAgo}</div>
          <div className="font-display text-lg font-bold">{cur.caption}</div>
        </div>
      )}
      <div className="rounded-xl bg-slate-800/75 border border-white/10 p-3 space-y-2">
        <div className="font-bold text-amber-200">{isAr ? 'مشاركة لقطة جديدة' : 'Snap Share & Preview'}</div>
        <div className="flex gap-2">
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={isAr ? 'اكتب رسالة اللقطة...' : 'Write a snap caption...'}
            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!caption.trim()) return;
              setSharedNote(caption.trim());
              setCaption('');
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold cursor-pointer"
          >
            {isAr ? 'معاينة' : 'Preview'}
          </button>
        </div>
        {sharedNote && (
          <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-100">
            {isAr ? 'تم تجهيز المعاينة:' : 'Ready to share:'} &ldquo;{sharedNote}&rdquo;
          </div>
        )}
        <div className="text-[10px] text-slate-400">
          {isAr
            ? 'ملاحظة: لا يتصل هذا التطبيق بحسابات سناب شات الخاصة حفاظاً على الأمان.'
            : 'Note: Official private Snapchat accounts are not scraped; use Preview & Share locally.'}
        </div>
      </div>
    </div>
  );
}

interface WebSearchItem {
  id: string;
  title: string;
  snippet: string;
  url: string;
  thumbnail: string | null;
  domain: string;
}

interface BrowserTab {
  id: string;
  title: string;
  query: string;
  url: string;
  mode: 'web' | 'images';
  history: string[];
  historyIndex: number;
  results: WebSearchItem[];
  sourceBadge: 'local' | 'live_web' | 'fallback';
}

const BROWSER_BOOKMARKS: { id: string; label: string; labelAr: string; href: string; app?: OSAppId }[] = [
  { id: 'google', label: 'Google', labelAr: 'جوجل', href: 'https://www.google.com' },
  { id: 'youtube', label: 'YouTube', labelAr: 'يوتيوب', href: 'https://www.youtube.com', app: 'youtube' },
  { id: 'wiki', label: 'Wikipedia', labelAr: 'ويكيبيديا', href: 'https://en.wikipedia.org' },
  { id: 'itch', label: 'Free Games (itch.io)', labelAr: 'ألعاب مجانية', href: 'https://itch.io/games/free/html5' },
  { id: 'insta', label: 'Creator Instagram', labelAr: 'إنستغرام المطور', href: 'https://www.instagram.com/l7l7ms?evlk=MTN6NTA4cnVmYm1raw==' },
  { id: 'mahdi', label: 'MAHDI TV Store', labelAr: 'متجر الألعاب', href: '#mahdi', app: 'browser' },
  { id: 'amazon', label: 'Amazon 3D Gear', labelAr: 'أمازون 3D', href: '#amazon', app: 'amazon' },
];

export function GoogleMahdiApp({
  onOpenApp,
  lang = 'en',
}: {
  onOpenApp: (app: OSAppId) => void;
  lang?: 'en' | 'ar';
}) {
  const isAr = lang === 'ar';
  const makeTab = (id: string, title?: string): BrowserTab => ({
    id,
    title: title ?? (isAr ? 'تبويب جديد' : 'New Tab'),
    query: '',
    url: 'browser://home',
    mode: 'web',
    history: [''],
    historyIndex: 0,
    results: [],
    sourceBadge: 'local',
  });

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [makeTab('tab_1', isAr ? 'بحث مهدي' : 'New Tab')]);
  const [activeTabId, setActiveTabId] = useState('tab_1');
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<{ query: string; time: string }[]>([]);

  const activeTab = tabs.find((tb) => tb.id === activeTabId) ?? tabs[0];

  const updateTab = (id: string, patch: Partial<BrowserTab>) => {
    setTabs((prev) => prev.map((tb) => (tb.id === id ? { ...tb, ...patch } : tb)));
  };

  const entries: { title: string; snippet: string; app: OSAppId; keywords: string }[] = [
    { title: isAr ? 'MAHDI TV — متجر الألعاب والمودات' : 'MAHDI TV — PC Games Store & Mod Lab', snippet: isAr ? 'حمل الألعاب المجانية والمدفوعة والعب 5 ألعاب كاسيت + عالم مفتوح + كرة قدم.' : 'Download free/paid games, play 5 canvas arcade games + Open City V + Football 26.', app: 'browser', keywords: 'mahdi tv games download mod store browser' },
    { title: isAr ? 'أفضل المايكروفونات للمبتدئين' : 'Best Budget Microphones for Beginners', snippet: isAr ? 'ترقية المايك على أمازون تحسّن جودة الصوت وتزيد المشاهدات.' : 'Upgrade to a Condenser USB Mic on Amazon to stop viewer complaints about audio.', app: 'amazon', keywords: 'mic audio hardware amazon' },
    { title: isAr ? 'كيف يرفع مونتاج CapCut المشاهدات' : 'How CapCut Editing Boosts Retention', snippet: isAr ? 'إضافة الترجمات والتأثيرات يرفع المشاهدات بنسبة +38%.' : 'Adding captions, cuts, and visual effects increases YouTube views by +38%.', app: 'capcut', keywords: 'edit capcut views retention' },
    { title: isAr ? 'النمو السريع عبر البث المباشر' : 'Growing Fast with Livestreams', snippet: isAr ? 'فعل كاميرا الوجه واستخدم الدردشة العائمة أثناء البث.' : 'Enable Facecam and use the floating live chat window while streaming.', app: 'live', keywords: 'live stream chat subs' },
    { title: isAr ? 'مواصفات الجهاز والأداء 3D' : 'Device & Hardware Performance Panel', snippet: isAr ? 'تحقق من الذاكرة والإطارات ودوّر قطع المكتب ثلاثية الأبعاد.' : 'Inspect FPS, RAM target, culling stats, and rotate 3D desk gear.', app: 'pcspecs', keywords: 'specs ram gpu cpu fps hardware' },
    ...CATALOG_ITEMS.slice(0, 6).map((c) => ({
      title: `${isAr ? c.nameAr : c.name} ($${c.price})`,
      snippet: isAr ? c.descriptionAr : c.description,
      app: 'amazon' as OSAppId,
      keywords: `${c.name} ${c.nameAr} ${c.category} buy pc`,
    })),
  ];

  const q = activeTab.query;
  const localResults = entries.filter(
    (e) =>
      !q.trim() ||
      e.title.toLowerCase().includes(q.toLowerCase()) ||
      e.keywords.toLowerCase().includes(q.toLowerCase()) ||
      e.snippet.toLowerCase().includes(q.toLowerCase()),
  );

  const runLiveSearch = async (rawInput: string, targetMode: 'web' | 'images' = activeTab.mode, pushHistory = true) => {
    const trimmed = rawInput.trim();
    const tabId = activeTab.id;
    if (!trimmed) {
      updateTab(tabId, { query: '', url: 'browser://home', title: isAr ? 'تبويب جديد' : 'New Tab', results: [], sourceBadge: 'local' });
      return;
    }

    const nextHist = pushHistory ? [...activeTab.history.slice(0, activeTab.historyIndex + 1), trimmed] : activeTab.history;
    const nextIdx = pushHistory ? nextHist.length - 1 : activeTab.historyIndex;

    if (pushHistory) {
      setSessionHistory((prev) => [
        { query: trimmed, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
        ...prev.filter((h) => h.query !== trimmed).slice(0, 19),
      ]);
    }

    setLoading(true);
    updateTab(tabId, {
      query: trimmed,
      mode: targetMode,
      title: trimmed.slice(0, 22),
      url: `search://${targetMode}?q=${encodeURIComponent(trimmed)}`,
      history: nextHist,
      historyIndex: nextIdx,
    });

    try {
      const resp = await fetch(`/api/web/search?q=${encodeURIComponent(trimmed)}&lang=${lang}&type=${targetMode}`);
      if (resp.ok) {
        const data = (await resp.json()) as { source?: string; results?: WebSearchItem[] };
        if (data.source === 'live_web' && Array.isArray(data.results) && data.results.length > 0) {
          updateTab(tabId, { results: data.results, sourceBadge: 'live_web' });
          setLoading(false);
          return;
        }
      }
      updateTab(tabId, { results: [], sourceBadge: 'fallback' });
    } catch {
      updateTab(tabId, { results: [], sourceBadge: 'fallback' });
    } finally {
      setLoading(false);
    }
  };

  const addTab = () => {
    const id = `tab_${Date.now()}`;
    setTabs((prev) => [...prev, makeTab(id)]);
    setActiveTabId(id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) {
      updateTab(id, makeTab(id));
      return;
    }
    const idx = tabs.findIndex((tb) => tb.id === id);
    const next = tabs.filter((tb) => tb.id !== id);
    setTabs(next);
    if (activeTabId === id) setActiveTabId(next[Math.max(0, idx - 1)].id);
  };

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    updateTab(activeTab.id, { historyIndex: nextIdx });
    void runLiveSearch(activeTab.history[nextIdx], activeTab.mode, false);
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    updateTab(activeTab.id, { historyIndex: nextIdx });
    void runLiveSearch(activeTab.history[nextIdx], activeTab.mode, false);
  };

  const externalGoogleUrl = q.trim()
    ? `https://www.google.com/search?q=${encodeURIComponent(q.trim())}`
    : 'https://www.google.com';

  return (
    <div className="flex flex-col h-full bg-slate-950 text-xs overflow-hidden">
      <div className="flex items-center gap-1 px-2 pt-2 bg-slate-900 border-b border-white/10 overflow-x-auto shrink-0">
        {tabs.map((tb) => (
          <div
            key={tb.id}
            onClick={() => setActiveTabId(tb.id)}
            className={`group flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-[11px] font-medium cursor-pointer max-w-[170px] shrink-0 border-t border-x ${
              tb.id === activeTab.id ? 'bg-slate-950 text-white border-white/15' : 'bg-slate-800/60 text-slate-400 border-transparent hover:bg-slate-800'
            }`}
          >
            <span className="truncate">{tb.title}</span>
            <button type="button" aria-label="Close tab" onClick={(e) => { e.stopPropagation(); closeTab(tb.id); }} className="text-slate-500 hover:text-white cursor-pointer">×</button>
          </div>
        ))}
        <button type="button" onClick={addTab} className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-bold cursor-pointer shrink-0">+</button>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-slate-900/90 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-1">
          <button type="button" disabled={activeTab.historyIndex <= 0} onClick={goBack} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-35 text-slate-200 cursor-pointer font-bold">←</button>
          <button type="button" disabled={activeTab.historyIndex >= activeTab.history.length - 1} onClick={goForward} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-35 text-slate-200 cursor-pointer font-bold">→</button>
          <button type="button" onClick={() => void runLiveSearch(activeTab.query, activeTab.mode, false)} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer font-bold">↻</button>
        </div>

        <form className="flex-1 min-w-[180px] flex items-center gap-2 bg-slate-800 border border-white/15 rounded-full px-3 py-1" onSubmit={(e) => { e.preventDefault(); void runLiveSearch(activeTab.query, activeTab.mode, true); }}>
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input value={activeTab.query} onChange={(e) => updateTab(activeTab.id, { query: e.target.value })} placeholder={isAr ? 'ابحث في الويب أو الصور أو متجر اللعبة...' : 'Search web, images, Wikipedia, or PC gear...'} className="bg-transparent text-xs text-white flex-1 focus:outline-none" />
          <button type="submit" disabled={loading} className="px-3 py-0.5 rounded-full bg-sky-500 text-slate-950 font-bold cursor-pointer">{loading ? '...' : (isAr ? 'بحث' : 'Go')}</button>
        </form>

        <button type="button" onClick={() => setShowHistory((v) => !v)} className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${showHistory ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-200'}`}>
          {isAr ? 'السجل' : 'History'} ({sessionHistory.length})
        </button>

        <a href={externalGoogleUrl} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold whitespace-nowrap">
          {isAr ? 'فتح في المتصفح الحقيقي ↗' : 'Open in Chrome ↗'}
        </a>
      </div>

      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 border-b border-white/10 overflow-x-auto shrink-0">
        {BROWSER_BOOKMARKS.map((bm) =>
          bm.href.startsWith('#') && bm.app ? (
            <button key={bm.id} type="button" onClick={() => onOpenApp(bm.app!)} className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-slate-200 whitespace-nowrap cursor-pointer text-[11px]">{isAr ? bm.labelAr : bm.label}</button>
          ) : (
            <a key={bm.id} href={bm.href} target="_blank" rel="noopener noreferrer" className="px-2 py-0.5 rounded bg-white/5 hover:bg-sky-500/20 text-sky-300 whitespace-nowrap text-[11px]">{isAr ? bm.labelAr : bm.label} ↗</a>
          ),
        )}
      </div>

      <div className="flex-1 overflow-y-auto os-scroll p-4 flex flex-col gap-3">
        <div className="rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <span>
            {isAr
              ? 'ملاحظة: لأسباب أمنية تمنع المتصفحات عرض المواقع الخارجية أو Google Chrome داخل إطار اللعبة. يدعم هذا المتصفح البحث المباشر عبر ويكيبيديا/الويب مع أزرار فتح خارجي حقيقية.'
              : 'Note: Browser security (X-Frame-Options) prevents embedding native Chrome or Google inside the game window. Live web search runs through our server proxy with direct external links.'}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${activeTab.sourceBadge === 'live_web' ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-sky-500/15 border-sky-400/35 text-sky-200'}`}>
            {activeTab.sourceBadge === 'live_web' ? (isAr ? 'بحث ويب مباشر' : 'LIVE WEB') : activeTab.sourceBadge === 'fallback' ? (isAr ? 'نتائج محلية بديلة' : 'LOCAL FALLBACK') : (isAr ? 'فهرس محلي' : 'LOCAL INDEX')}
          </span>
        </div>

        {showHistory && (
          <div className="rounded-xl bg-slate-900 border border-sky-400/30 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-bold text-white">
              <span>{isAr ? 'سجل التصفح' : 'Browsing History'}</span>
              {sessionHistory.length > 0 && <button type="button" onClick={() => setSessionHistory([])} className="text-[11px] text-rose-300 cursor-pointer">{isAr ? 'مسح' : 'Clear'}</button>}
            </div>
            {sessionHistory.length === 0 ? (
              <div className="text-slate-400 text-[11px]">{isAr ? 'لا يوجد سجل بعد.' : 'No searches yet.'}</div>
            ) : (
              sessionHistory.map((h, i) => (
                <button key={`${h.query}_${i}`} type="button" onClick={() => { setShowHistory(false); void runLiveSearch(h.query, activeTab.mode, true); }} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-left cursor-pointer">
                  <span className="text-sky-300 truncate">{h.query}</span>
                  <span className="text-[10px] text-slate-400 font-mono-num shrink-0">{h.time}</span>
                </button>
              ))
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-display text-lg font-bold text-white">
            <span className="text-sky-400">G</span><span className="text-rose-400">o</span><span className="text-amber-400">o</span><span className="text-sky-400">g</span><span className="text-emerald-400">l</span><span className="text-rose-400">e</span>{' '}<span className="text-slate-200">{isAr ? 'مهدي' : 'Mahdi'}</span>
          </div>
          <div className="flex gap-1.5">
            {(['web', 'images'] as const).map((m) => (
              <button key={m} type="button" onClick={() => { updateTab(activeTab.id, { mode: m }); if (activeTab.query.trim()) void runLiveSearch(activeTab.query, m, false); }} className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${activeTab.mode === m ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}>
                {m === 'web' ? (isAr ? 'الويب' : 'Web') : (isAr ? 'الصور' : 'Images')}
              </button>
            ))}
          </div>
        </div>

        {activeTab.sourceBadge === 'live_web' && activeTab.results.length > 0 && activeTab.mode === 'images' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {activeTab.results.map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="rounded-xl overflow-hidden bg-slate-800/80 border border-white/10 hover:border-sky-400/50 flex flex-col">
                {r.thumbnail && <img src={r.thumbnail} alt={r.title} className="w-full h-28 object-cover" />}
                <div className="p-2 text-[11px] font-semibold text-white truncate">{r.title}</div>
              </a>
            ))}
          </div>
        ) : activeTab.sourceBadge === 'live_web' && activeTab.results.length > 0 ? (
          <div className="flex flex-col gap-2">
            {activeTab.results.map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-slate-800/75 hover:bg-slate-800 border border-white/10 p-3 flex gap-3">
                {r.thumbnail && <img src={r.thumbnail} alt={r.title} className="w-16 h-16 rounded-lg object-cover shrink-0" />}
                <div className="min-w-0">
                  <div className="text-[10px] text-emerald-300">{r.domain}</div>
                  <div className="text-sm font-semibold text-sky-400">{r.title}</div>
                  <div className="text-xs text-slate-300 mt-0.5 line-clamp-2">{r.snippet}</div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {localResults.map((r, i) => (
              <button key={i} type="button" onClick={() => onOpenApp(r.app)} className="text-left rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-white/10 p-3 cursor-pointer">
                <div className="text-sm font-semibold text-sky-400">{r.title}</div>
                <div className="text-xs text-slate-300 mt-0.5">{r.snippet}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function OsSettingsApp({
  save,
  onUpdateSettings,
  onClaimMission,
  onSaveNow,
  onSaveToSlot,
  onLoadFromSlot,
  onImportSaveJson,
}: {
  save: GameSaveData;
  onUpdateSettings: (next: GameSettings) => void;
  onClaimMission: (missionId: string) => void;
  onSaveNow: () => void;
  onSaveToSlot?: (slotId: string) => void;
  onLoadFromSlot?: (slotId: string) => void;
  onImportSaveJson?: (json: string) => boolean;
}) {
  const s = save.settings;
  const isAr = s.language === 'ar';
  const [tab, setTab] = useState<'graphics' | 'audio' | 'theme' | 'system' | 'missions'>('graphics');
  const [slotTick, setSlotTick] = useState(0);
  const [slotMsg, setSlotMsg] = useState('');
  const caps = getCachedHardwareCapabilities();
  const closeBehavior: CloseBehavior = s.closeBehavior ?? 'minimize_to_tray';
  const slots = tab === 'system' ? listSaveSlots() : [];
  void slotTick;

  const applyPreset = (preset: GameSettings['graphics']) => {
    const map = {
      low: { resolutionScale: 0.65, textureQuality: 'low' as const, shadowQuality: 'off' as const, lightingQuality: 'low' as const, viewDistance: 65, antiAliasing: false, ambientOcclusion: false, lowMemoryMode: true, targetFps: clampFpsToHardware(30, caps) },
      medium: { resolutionScale: 0.85, textureQuality: 'medium' as const, shadowQuality: 'low' as const, lightingQuality: 'medium' as const, viewDistance: 115, antiAliasing: true, ambientOcclusion: false, lowMemoryMode: false, targetFps: clampFpsToHardware(60, caps) },
      high: { resolutionScale: 1, textureQuality: 'high' as const, shadowQuality: 'high' as const, lightingQuality: 'high' as const, viewDistance: 155, antiAliasing: true, ambientOcclusion: true, lowMemoryMode: false, targetFps: clampFpsToHardware(60, caps) },
      ultra: { resolutionScale: 1, textureQuality: 'high' as const, shadowQuality: 'high' as const, lightingQuality: 'high' as const, viewDistance: 180, antiAliasing: true, ambientOcclusion: true, lowMemoryMode: false, targetFps: clampFpsToHardware(caps.maxFps, caps) },
      custom: {},
    };
    onUpdateSettings({ ...s, graphics: preset, ...map[preset] });
  };

  return (
    <div className="p-4 flex flex-col gap-3 h-full overflow-y-auto os-scroll text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-white text-sm">
          {isAr ? 'إعدادات CreatorOS المتقدمة' : 'CreatorOS Advanced Settings'}
        </h3>
        <button
          type="button"
          onClick={onSaveNow}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" /> {isAr ? 'حفظ يدوي' : 'Manual Save'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          ['graphics', isAr ? 'الرسوم والأداء' : 'Graphics & Perf'],
          ['audio', isAr ? 'الصوت واللغة' : 'Audio & Lang'],
          ['theme', isAr ? 'المظهر' : 'Theme'],
          ['system', isAr ? 'التطبيق وشريط النظام' : 'App & Tray'],
          ['missions', isAr ? 'المهام' : 'Missions'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              tab === id ? 'glass-accent' : 'glass-btn'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'graphics' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-2">
            <div className="text-slate-300 font-semibold">{isAr ? 'جودة الرسومات' : 'Graphics Preset'}</div>
            <div className="flex flex-wrap gap-1.5">
              {(['low', 'medium', 'high', 'ultra', 'custom'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${
                    s.graphics === p ? 'glass-accent font-bold' : 'glass-btn'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-800/75 border border-white/10 p-3">
            <label className="flex flex-col gap-1">
              <span className="text-slate-300">{isAr ? 'دقة التصيير' : 'Resolution Scale'}: {Math.round((s.resolutionScale ?? 1) * 100)}%</span>
              <input type="range" min={0.5} max={1} step={0.05} value={s.resolutionScale ?? 1} onChange={(e) => onUpdateSettings({ ...s, graphics: 'custom', resolutionScale: Number(e.target.value) })} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-300">{isAr ? 'مدى الرؤية' : 'View Distance'}: {s.viewDistance ?? 140}m</span>
              <input type="range" min={45} max={180} step={5} value={s.viewDistance ?? 140} onChange={(e) => onUpdateSettings({ ...s, graphics: 'custom', viewDistance: Number(e.target.value) })} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'جودة الخامات' : 'Texture Quality'}</span>
              <select value={s.textureQuality ?? 'medium'} onChange={(e) => onUpdateSettings({ ...s, graphics: 'custom', textureQuality: e.target.value as 'low' | 'medium' | 'high' })} className="px-2 py-1.5 rounded bg-slate-900 border border-white/10 text-white">
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'جودة الظلال' : 'Shadow Quality'}</span>
              <select value={s.shadowQuality ?? 'low'} onChange={(e) => onUpdateSettings({ ...s, graphics: 'custom', shadowQuality: e.target.value as 'off' | 'low' | 'high' })} className="px-2 py-1.5 rounded bg-slate-900 border border-white/10 text-white">
                <option value="off">Off</option><option value="low">Low</option><option value="high">High</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'الإضاءة' : 'Lighting Quality'}</span>
              <select value={s.lightingQuality ?? 'medium'} onChange={(e) => onUpdateSettings({ ...s, graphics: 'custom', lightingQuality: e.target.value as 'low' | 'medium' | 'high' })} className="px-2 py-1.5 rounded bg-slate-900 border border-white/10 text-white">
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'الحد الأقصى للإطارات' : 'Target FPS'}</span>
              <select
                value={clampFpsToHardware(s.targetFps, caps)}
                onChange={(e) => onUpdateSettings({ ...s, targetFps: Number(e.target.value) as GameSettings['targetFps'] })}
                className="px-2 py-1.5 rounded bg-slate-900 border border-white/10 text-white"
              >
                {caps.supportedFps.map((fpsOpt) => (
                  <option key={fpsOpt} value={fpsOpt}>{fpsOpt} FPS</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-400">{isAr ? 'دقة العرض المدعومة' : 'Display Resolution'}</span>
              <select
                value={s.preferredResolution ?? caps.maxResolution}
                onChange={(e) => onUpdateSettings({ ...s, preferredResolution: e.target.value as GameSettings['preferredResolution'] })}
                className="px-2 py-1.5 rounded bg-slate-900 border border-white/10 text-white"
              >
                {caps.supportedResolutions.map((resOpt) => (
                  <option key={resOpt} value={resOpt}>{resOpt}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl bg-slate-800/75 border border-white/10 p-3">
            <ToggleRow label={isAr ? 'وضع 3GB للذاكرة' : '3GB Low-RAM Mode'} checked={Boolean(s.lowMemoryMode)} onChange={(v) => onUpdateSettings({ ...s, lowMemoryMode: v })} />
            <ToggleRow label={isAr ? 'Frustum Culling' : 'Frustum Culling'} checked={s.frustumCulling !== false} onChange={(v) => onUpdateSettings({ ...s, frustumCulling: v })} />
            <ToggleRow label={isAr ? 'Occlusion Culling' : 'Occlusion Culling'} checked={s.occlusionCulling !== false} onChange={(v) => onUpdateSettings({ ...s, occlusionCulling: v })} />
            <ToggleRow label={isAr ? 'تفعيل LOD' : 'LOD Optimization'} checked={s.lodEnabled !== false} onChange={(v) => onUpdateSettings({ ...s, lodEnabled: v })} />
            <ToggleRow label="Anti-Aliasing" checked={s.antiAliasing !== false} onChange={(v) => onUpdateSettings({ ...s, antiAliasing: v })} />
            <ToggleRow label="VSync" checked={s.vsync !== false} onChange={(v) => onUpdateSettings({ ...s, vsync: v })} />
            <ToggleRow label="Motion Blur" checked={Boolean(s.motionBlur)} onChange={(v) => onUpdateSettings({ ...s, motionBlur: v })} />
            <ToggleRow label="Ambient Occlusion" checked={s.ambientOcclusion !== false} onChange={(v) => onUpdateSettings({ ...s, ambientOcclusion: v })} />
          </div>
        </div>
      )}

      {tab === 'audio' && (
        <div className="space-y-3 rounded-xl bg-slate-800/75 border border-white/10 p-3">
          <SliderRow label={isAr ? 'الصوت الرئيسي' : 'Master Volume'} value={s.masterVolume} onChange={(v) => onUpdateSettings({ ...s, masterVolume: v })} />
          <SliderRow label={isAr ? 'الموسيقى' : 'Music Volume'} value={s.musicVolume} onChange={(v) => onUpdateSettings({ ...s, musicVolume: v })} />
          <SliderRow label={isAr ? 'المؤثرات' : 'SFX Volume'} value={s.sfxVolume} onChange={(v) => onUpdateSettings({ ...s, sfxVolume: v })} />
          <SliderRow label={isAr ? 'أصوات الشخصيات' : 'Voice Volume'} value={s.voiceVolume ?? 0.85} onChange={(v) => onUpdateSettings({ ...s, voiceVolume: v })} />
          <SliderRow label={isAr ? 'الإشعارات' : 'Notification Volume'} value={s.notifVolume ?? 0.75} onChange={(v) => onUpdateSettings({ ...s, notifVolume: v })} />
          <SliderRow label={isAr ? 'صوت المحيط' : 'Ambient Volume'} value={s.ambientVolume ?? 0.55} onChange={(v) => onUpdateSettings({ ...s, ambientVolume: v })} />
          <SliderRow label={isAr ? 'صوت مروحة الكمبيوتر' : 'PC Fan Sound'} value={s.pcFanVolume ?? 0.25} onChange={(v) => onUpdateSettings({ ...s, pcFanVolume: v })} />

          <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-200">{isAr ? 'اللغة' : 'Language'}</span>
            <div className="flex items-center gap-2">
              {(['en', 'ar'] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => onUpdateSettings({ ...s, language: lng, autoLanguage: false })}
                  className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                    s.language === lng && !s.autoLanguage ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {lng === 'en' ? 'English' : 'العربية'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const detected = typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
                  onUpdateSettings({ ...s, language: detected, autoLanguage: true });
                }}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  s.autoLanguage ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-200'
                }`}
              >
                {isAr ? 'تلقائي' : 'Auto'}
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 pt-3 flex flex-col gap-2" data-testid="os-close-behavior-setting">
            <span className="font-bold text-white">{t(s.language, 'closeAppLabel')}</span>
            <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 cursor-pointer">
              <input
                type="radio"
                name="os-audio-close-behavior"
                checked={closeBehavior === 'minimize_to_tray'}
                onChange={() => onUpdateSettings({ ...s, closeBehavior: 'minimize_to_tray' })}
                style={{ accentColor: 'var(--lg-accent)' }}
              />
              <span className="text-[11px] text-slate-100">{t(s.language, 'closeOptTray')}</span>
            </label>
            <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 cursor-pointer">
              <input
                type="radio"
                name="os-audio-close-behavior"
                checked={closeBehavior === 'exit_app'}
                onChange={() => onUpdateSettings({ ...s, closeBehavior: 'exit_app' })}
                style={{ accentColor: 'var(--lg-accent)' }}
              />
              <span className="text-[11px] text-slate-100">{t(s.language, 'closeOptExit')}</span>
            </label>
          </div>
        </div>
      )}

      {tab === 'system' && (
        <div className="space-y-3">
          <div className="space-y-3 rounded-xl bg-slate-800/75 border border-white/10 p-3" data-testid="os-system-close-behavior">
            <div className="font-bold text-white">{t(s.language, 'closeAppLabel')}</div>
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 cursor-pointer">
              <input
                type="radio"
                name="os-sys-close-behavior"
                checked={closeBehavior === 'minimize_to_tray'}
                onChange={() => onUpdateSettings({ ...s, closeBehavior: 'minimize_to_tray' })}
                style={{ accentColor: 'var(--lg-accent)' }}
              />
              <span className="text-[11px] text-slate-100">{t(s.language, 'closeOptTray')}</span>
            </label>
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 cursor-pointer">
              <input
                type="radio"
                name="os-sys-close-behavior"
                checked={closeBehavior === 'exit_app'}
                onChange={() => onUpdateSettings({ ...s, closeBehavior: 'exit_app' })}
                style={{ accentColor: 'var(--lg-accent)' }}
              />
              <span className="text-[11px] text-slate-100">{t(s.language, 'closeOptExit')}</span>
            </label>
            <p className="text-[11px] text-slate-400">
              {isAr
                ? 'الإعداد محفوظ تلقائياً ويُطبق عند إغلاق التطبيق أو نافذة يوتيوب.'
                : 'Saved automatically. Controls whether closing minimizes to System Tray with background audio or exits completely.'}
            </p>
          </div>

          <div className="space-y-2.5 rounded-xl bg-slate-800/75 border border-white/10 p-3" data-testid="os-save-slots-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-white">
                {isAr ? 'خانات الحفظ اليدوية والنسخ الاحتياطي' : 'Manual Save Slots & JSON Backup'}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `life-gamer-day-${save.day}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    setSlotMsg(isAr ? 'تم تصدير النسخة الاحتياطية.' : 'Exported JSON backup.');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-sky-600/25 border border-sky-500/40 text-sky-200 font-semibold cursor-pointer"
                >
                  {isAr ? 'تصدير JSON' : 'Export JSON'}
                </button>
                <label className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold cursor-pointer">
                  {isAr ? 'استيراد JSON' : 'Import JSON'}
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const ok = onImportSaveJson?.(String(reader.result ?? '')) ?? false;
                        setSlotMsg(
                          ok
                            ? (isAr ? 'تم استيراد الحفظ بنجاح.' : 'Backup restored successfully.')
                            : (isAr ? 'ملف غير صالح.' : 'Invalid save file.'),
                        );
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {slotMsg && (
              <div className="px-2.5 py-1.5 rounded-lg bg-emerald-600/15 border border-emerald-500/30 text-emerald-200 text-[11px]">
                {slotMsg}
              </div>
            )}

            <div className="space-y-2">
              {slots.map((meta, idx) => {
                const slotId = `slot_${idx + 1}`;
                const isEmpty = !meta;
                return (
                <div
                  key={slotId}
                  className="rounded-xl bg-slate-900/80 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-white">
                      {isAr ? `الخانة ${idx + 1}` : `Slot ${idx + 1}`}{' '}
                      {isEmpty ? (
                        <span className="text-[10px] text-slate-500 font-normal">({isAr ? 'فارغة' : 'Empty'})</span>
                      ) : (
                        <span className="text-[10px] text-emerald-300 font-mono-num">
                          · {meta.playerName} · Day {meta.day} · ${Math.round(meta.cash)} · {formatCompact(meta.subscribers)} subs
                        </span>
                      )}
                    </div>
                    {!isEmpty && meta.savedAt && (
                      <div className="text-[10px] text-slate-400">
                        {new Date(meta.savedAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveToSlot?.(slotId);
                        setSlotTick((n) => n + 1);
                        setSlotMsg(isAr ? `تم الحفظ في الخانة ${idx + 1}.` : `Saved to Slot ${idx + 1}.`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      {isAr ? 'حفظ' : 'Save'}
                    </button>
                    <button
                      type="button"
                      disabled={isEmpty}
                      onClick={() => {
                        onLoadFromSlot?.(slotId);
                        setSlotMsg(isAr ? `تم تحميل الخانة ${idx + 1}.` : `Loaded Slot ${idx + 1}.`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                    >
                      {isAr ? 'تحميل' : 'Load'}
                    </button>
                    <button
                      type="button"
                      disabled={isEmpty}
                      onClick={() => {
                        deleteSaveSlot(slotId);
                        setSlotTick((n) => n + 1);
                        setSlotMsg(isAr ? `تم مسح الخانة ${idx + 1}.` : `Cleared Slot ${idx + 1}.`);
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 disabled:opacity-35 text-rose-200 font-semibold cursor-pointer"
                    >
                      {isAr ? 'حذف' : 'Clear'}
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'theme' && (() => {
        const uiTheme: UiThemeConfig = { ...DEFAULT_UI_THEME, ...(s.uiTheme ?? {}) };
        const updateUiTheme = (patch: Partial<UiThemeConfig>, presetId: ThemePresetId = 'custom') => {
          onUpdateSettings({
            ...s,
            uiTheme: { ...uiTheme, ...patch, presetId },
          });
        };
        const presets: { id: Exclude<ThemePresetId, 'custom'>; en: string; ar: string }[] = [
          { id: 'obsidian_crimson', en: 'Obsidian & Crimson (Default)', ar: 'الأسود والأحمر القرمزي' },
          { id: 'midnight_cyan', en: 'Midnight & Cyan', ar: 'الأزرق الليلي والسماوي' },
          { id: 'royal_violet', en: 'Royal & Violet', ar: 'الأسود والبنفسجي الملكي' },
          { id: 'emerald_carbon', en: 'Carbon & Emerald', ar: 'الكربون والزمردي' },
        ];
        return (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-black/50 border border-white/10 p-3">
                <div className="text-slate-400 mb-2">{isAr ? 'سمة النظام' : 'OS Theme'}</div>
                <div className="flex gap-2">
                  {(['dark', 'light'] as const).map((th) => (
                    <button
                      key={th}
                      type="button"
                      onClick={() => onUpdateSettings({ ...s, osTheme: th })}
                      className={`px-3 py-1.5 rounded-lg capitalize cursor-pointer ${
                        s.osTheme === th ? 'glass-accent font-semibold' : 'glass-btn'
                      }`}
                    >
                      {th}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-black/50 border border-white/10 p-3">
                <div className="text-slate-400 mb-2">{isAr ? 'الخلفية' : 'Wallpaper'}</div>
                <div className="flex gap-1.5 flex-wrap">
                  {OS_WALLPAPERS.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      aria-label={wp.name}
                      onClick={() => onUpdateSettings({ ...s, osWallpaper: wp.id })}
                      className={`w-7 h-7 rounded-lg border-2 cursor-pointer ${
                        s.osWallpaper === wp.id ? 'border-white' : 'border-transparent'
                      }`}
                      style={{ background: wp.css }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-3" data-testid="os-theme-customizer">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{isAr ? 'تخصيص ألوان الزجاج والقوائم' : 'Glassmorphism UI Theme & Colors'}</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...s, uiTheme: { ...DEFAULT_UI_THEME } })}
                  className="glass-btn px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer"
                >
                  {isAr ? 'افتراضي' : 'Reset Default'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {presets.map((p) => {
                  const cfg = UI_THEME_PRESETS[p.id];
                  const active = uiTheme.presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...s, uiTheme: { ...cfg } })}
                      className={`px-2.5 py-2 rounded-xl font-bold flex items-center justify-between gap-2 cursor-pointer ${active ? 'glass-accent' : 'glass-btn'}`}
                    >
                      <span className="truncate">{isAr ? p.ar : p.en}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: cfg.boxColor }} />
                        <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: cfg.accentColor }} />
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([
                  ['boxColor', isAr ? 'لون الصناديق' : 'Box Color'],
                  ['buttonColor', isAr ? 'لون الأزرار' : 'Button Color'],
                  ['accentColor', isAr ? 'لون التمييز' : 'Accent Color'],
                  ['highlightColor', isAr ? 'لون الإبراز' : 'Highlight'],
                  ['textColor', isAr ? 'لون النص' : 'Text Color'],
                ] as const).map(([field, lbl]) => (
                  <label key={field} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-white/10 cursor-pointer">
                    <span className="text-[11px] text-slate-200 truncate">{lbl}</span>
                    <input
                      type="color"
                      value={uiTheme[field]}
                      onChange={(e) => updateUiTheme({ [field]: e.target.value })}
                      className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                ))}
              </div>
              <label className="flex items-center justify-between gap-3">
                <span className="text-slate-300">{isAr ? 'شفافية الزجاج' : 'Glass Opacity'}</span>
                <input
                  type="range"
                  min={0.65}
                  max={0.96}
                  step={0.02}
                  value={uiTheme.glassOpacity}
                  onChange={(e) => updateUiTheme({ glassOpacity: Number(e.target.value) })}
                  className="flex-1"
                  style={{ accentColor: 'var(--lg-accent)' }}
                />
                <span className="font-mono-num w-10 text-right" style={{ color: 'var(--lg-highlight)' }}>
                  {Math.round(uiTheme.glassOpacity * 100)}%
                </span>
              </label>
            </div>
          </div>
        );
      })()}

      {tab === 'missions' && (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-slate-300">{isAr ? 'المهام اليومية والأسبوعية' : 'Daily & Weekly Missions'}</div>
          {save.missions.map((m) => {
            const done = m.progress >= m.target;
            return (
              <div key={m.id} className="rounded-xl bg-slate-800/70 border border-white/10 p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-white">
                    {isAr ? m.titleAr : m.title}{' '}
                    <span className="text-slate-400 font-normal">({m.period})</span>
                  </div>
                  <div className="text-slate-400 mt-0.5 font-mono-num">
                    {m.progress}/{m.target} · ${m.rewardCash}
                  </div>
                </div>
                {m.claimed ? (
                  <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> {isAr ? 'تم' : 'Claimed'}</span>
                ) : done ? (
                  <button
                    type="button"
                    onClick={() => onClaimMission(m.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                  >
                    {isAr ? 'استلام' : 'Claim'}
                  </button>
                ) : (
                  <span className="text-slate-500">{isAr ? 'جاري' : 'In progress'}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-200">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function SliderRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-slate-300 w-36">{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} className="flex-1" />
      <span className="font-mono-num text-sky-300 w-10 text-right">{Math.round(value * 100)}%</span>
    </label>
  );
}

