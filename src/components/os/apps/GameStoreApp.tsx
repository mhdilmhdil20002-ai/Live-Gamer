import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Flame,
  Gamepad2,
  Heart,
  Home,
  LayoutGrid,
  Library,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { GameSaveData, GameSettings, MahdiGame } from '../../../types/game';
import { CATALOG_ITEMS, MAHDI_GAMES } from '../../../data/catalog';
import { computePcTier } from '../../../game/rules';
import { getCachedHardwareCapabilities } from '../../../game/hardware';
import { MiniArcadeGames } from './MiniArcadeGames';

interface GameStoreAppProps {
  save: GameSaveData;
  onStartDownload: (game: MahdiGame) => void;
  onTogglePauseDownload: (gameId: string) => void;
  onCancelDownload: (gameId: string) => void;
  onUninstall: (gameId: string) => void;
  onToggleWishlist: (gameId: string) => void;
  onTransferCreatorPayout: (amount: number) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onLaunchGame?: (game: MahdiGame) => void;
}

type StoreNav = 'home' | 'games' | 'categories' | 'top_rated' | 'deals' | 'wishlist' | 'library' | 'settings';
type DetailTab = 'about' | 'screenshots' | 'requirements' | 'reviews';

export function GameStoreApp({
  save,
  onStartDownload,
  onTogglePauseDownload,
  onCancelDownload,
  onUninstall,
  onToggleWishlist,
  onTransferCreatorPayout,
  onUpdateSettings,
  onLaunchGame,
}: GameStoreAppProps) {
  const isAr = save.settings.language === 'ar';
  const caps = useMemo(() => getCachedHardwareCapabilities(), []);
  const pcItem = CATALOG_ITEMS.find((c) => c.id === save.equipped.pc);
  const pcTier = computePcTier(save.equipped);
  const pcPerfRating = pcItem?.pcSpecs?.perfRating ?? pcTier * 22;

  const [nav, setNav] = useState<StoreNav>('home');
  const [searchQ, setSearchQ] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [heroIdx, setHeroIdx] = useState(0);
  const [detailGameId, setDetailGameId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('about');
  const [libTab, setLibTab] = useState<'all' | 'installed' | 'downloading' | 'updates'>('all');
  const [modConfirm, setModConfirm] = useState<MahdiGame | null>(null);
  const [playingArcade, setPlayingArcade] = useState<MahdiGame | null>(null);

  const wishlist = save.wishlistGameIds ?? [];
  const downloads = save.activeDownloads ?? [];
  const installedIds = save.installedGameIds ?? [];

  const featuredGames = useMemo(
    () => MAHDI_GAMES.filter((g) => ['mg_fc_25', 'mg_gta_v', 'mg_bo6', 'mg_rdr2', 'mg_cyber'].includes(g.id)),
    [],
  );
  const currentHero = featuredGames[heroIdx % featuredGames.length] ?? MAHDI_GAMES[0];

  const categories = useMemo(
    () => ['All', 'Sports', 'Open-world', 'Shooting', 'Action', 'Racing', 'Horror', 'Adventure', 'Indie', 'Community Mods'],
    [],
  );

  const filteredGames = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return MAHDI_GAMES.filter((g) => {
      if (nav === 'top_rated' && g.rating < 4.8) return false;
      if (nav === 'deals' && g.price > 29) return false;
      if (nav === 'wishlist' && !wishlist.includes(g.id)) return false;
      if (selectedCategory === 'Community Mods') {
        if (!g.unofficial) return false;
      } else if (selectedCategory !== 'All') {
        if (g.category !== selectedCategory && !(selectedCategory === 'Sports' && g.category === 'Football') && !(selectedCategory === 'Open-world' && g.category === 'GTA-style')) {
          return false;
        }
      }
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.titleAr.includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [nav, selectedCategory, searchQ, wishlist]);

  const detailGame = MAHDI_GAMES.find((g) => g.id === detailGameId) ?? null;

  const triggerPlay = (game: MahdiGame) => {
    if (game.launchApp === 'arcade' && game.miniGameKind) {
      setPlayingArcade(game);
    } else if (onLaunchGame) {
      onLaunchGame(game);
    }
  };

  const handleInstallClick = (game: MahdiGame) => {
    if (game.unofficial) {
      setModConfirm(game);
      return;
    }
    onStartDownload(game);
  };

  if (playingArcade && playingArcade.miniGameKind) {
    return (
      <MiniArcadeGames
        lang={save.settings.language}
        title={isAr ? playingArcade.titleAr : playingArcade.title}
        kind={playingArcade.miniGameKind}
        onBack={() => setPlayingArcade(null)}
      />
    );
  }

  return (
    <div className="h-full flex bg-[#0b0d1e] text-slate-100 text-xs overflow-hidden">
      {/* Left Navigation Sidebar */}
      <div className="w-44 shrink-0 bg-[#080a17] border-r border-white/10 p-3 flex flex-col gap-2">
        <div className="flex items-center gap-2 px-1 pb-2 border-b border-white/10">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
            <Gamepad2 className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-sm text-white">Game Store</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {([
            ['home', Home, isAr ? 'الرئيسية' : 'Home'],
            ['games', LayoutGrid, isAr ? 'الألعاب' : 'Games'],
            ['categories', Tag, isAr ? 'التصنيفات' : 'Categories'],
            ['top_rated', Star, isAr ? 'الأعلى تقييماً' : 'Top Rated'],
            ['deals', Flame, isAr ? 'العروض والمجانية' : 'Deals'],
            ['wishlist', Bookmark, isAr ? 'المفضلة' : 'Wishlist', wishlist.length],
            ['library', Library, isAr ? 'المكتبة' : 'Library', installedIds.length + downloads.length],
            ['settings', Settings, isAr ? 'الإعدادات' : 'Settings'],
          ] as const).map(([id, Icon, label, count]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setNav(id);
                setDetailGameId(null);
              }}
              className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 font-semibold cursor-pointer transition ${
                nav === id && !detailGameId
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {typeof count === 'number' && count > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15 font-mono-num">{count}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Wallet Box */}
        <div className="rounded-xl bg-[#121633] border border-indigo-500/30 p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] text-indigo-300 font-semibold">
            <Wallet className="w-3.5 h-3.5" /> {isAr ? 'محفظتك' : 'Your Wallet'}
          </div>
          <div className="font-mono-num text-base font-bold text-white">${save.cash.toFixed(2)}</div>
          <button
            type="button"
            onClick={() => onTransferCreatorPayout(100)}
            className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer text-[11px]"
          >
            <Plus className="w-3 h-3" /> {isAr ? 'تحويل +$100' : 'Add Money +$100'}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Search Header */}
        <div className="px-4 py-2.5 border-b border-white/10 bg-[#0d1025] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-1 max-w-md bg-[#161a38] border border-white/10 rounded-xl px-3 py-1.5">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                if (nav === 'home' && e.target.value.trim()) setNav('games');
              }}
              placeholder={isAr ? 'ابحث عن لعبة أو نوع...' : 'Search for games, mods, genres...'}
              className="flex-1 bg-transparent text-white outline-none"
            />
          </div>
          <div className="flex items-center gap-2 font-semibold text-slate-200">
            {downloads.length > 0 && (
              <button
                type="button"
                onClick={() => { setDetailGameId(null); setNav('library'); setLibTab('downloading'); }}
                className="px-2.5 py-1 rounded-lg bg-indigo-600/25 border border-indigo-400/40 text-indigo-200 flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3 animate-bounce" />
                <span>{downloads.length}</span>
              </button>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-indigo-200">
              {save.character.name}
            </span>
          </div>
        </div>

        {/* Scroll Body */}
        <div className="flex-1 overflow-y-auto os-scroll p-4">
          {detailGame ? (
            /* GAME DETAILS PAGE */
            <div className="space-y-4 max-w-4xl mx-auto">
              <button
                type="button"
                onClick={() => setDetailGameId(null)}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {isAr ? 'العودة للمتجر' : 'Back to Store'}
              </button>

              <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4">
                <div className="space-y-2">
                  <GameArtCover game={detailGame} tall />
                  <div className="grid grid-cols-3 gap-2">
                    {(detailGame.screenshots ?? ['Gameplay', 'Arena', 'Ultra Settings']).slice(0, 3).map((shot) => (
                      <div
                        key={shot}
                        className="h-16 rounded-lg border border-white/10 p-2 flex items-end text-[10px] font-semibold text-white"
                        style={{ background: detailGame.color }}
                      >
                        {shot}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#121633] border border-white/10 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-white">
                        {isAr ? detailGame.titleAr : detailGame.title}
                      </h2>
                      <span className="text-amber-400 font-bold flex items-center gap-1 shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400" /> {detailGame.rating}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 font-semibold">{detailGame.category}</span>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 font-mono-num">{detailGame.sizeGb} GB</span>
                      {detailGame.unofficial && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          {isAr ? 'مود مجتمعي' : 'Community Mod'}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-300 leading-relaxed">{isAr ? detailGame.descriptionAr : detailGame.description}</p>
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 text-[11px] space-y-1">
                      <div className="text-slate-400 font-semibold">{isAr ? 'المتطلبات:' : 'System Requirements:'}</div>
                      <div className="text-slate-200">{detailGame.requirements}</div>
                      <div className="text-emerald-300 font-semibold">
                        {isAr
                          ? `جهازك الحالي: ${pcItem?.pcSpecs?.gpu ?? 'مدمج'} (تقييم ${pcPerfRating}/100)`
                          : `Your Studio PC: ${pcItem?.pcSpecs?.gpu ?? 'Starter GPU'} (Score ${pcPerfRating}/100)`}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold font-mono-num text-white">
                        {detailGame.price === 0 ? (isAr ? 'مجانية' : 'FREE') : `$${detailGame.price}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(detailGame.id)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                          wishlist.includes(detailGame.id)
                            ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                            : 'bg-white/5 border-white/15 text-slate-200'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${wishlist.includes(detailGame.id) ? 'fill-rose-400' : ''}`} />
                        {wishlist.includes(detailGame.id) ? (isAr ? 'في المفضلة' : 'Wishlisted') : (isAr ? 'المفضلة' : 'Wishlist')}
                      </button>
                    </div>

                    {installedIds.includes(detailGame.id) ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => triggerPlay(detailGame)}
                          className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" /> {isAr ? 'العب الآن' : 'Play Now'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUninstall(detailGame.id)}
                          className="px-3 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 font-bold cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : downloads.some((d) => d.gameId === detailGame.id) ? (
                      <button
                        type="button"
                        onClick={() => { setDetailGameId(null); setNav('library'); setLibTab('downloading'); }}
                        className="w-full py-2.5 rounded-xl bg-indigo-600/35 border border-indigo-400 text-indigo-100 font-bold cursor-pointer"
                      >
                        {isAr ? 'جاري التحميل... عرض في المكتبة' : 'Downloading... View in Library'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={save.cash < detailGame.price}
                        onClick={() => handleInstallClick(detailGame)}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        {detailGame.price === 0 ? (isAr ? 'تحميل وتثبيت' : 'Install Free') : (isAr ? `شراء وتحميل ($${detailGame.price})` : `Buy & Install ($${detailGame.price})`)}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Detail Sub-tabs */}
              <div className="rounded-2xl bg-[#121633] border border-white/10 p-4 space-y-3">
                <div className="flex gap-2 border-b border-white/10 pb-2">
                  {([
                    ['about', isAr ? 'نبذة' : 'About'],
                    ['screenshots', isAr ? 'لقطات' : 'Screenshots'],
                    ['requirements', isAr ? 'المتطلبات' : 'System Requirements'],
                    ['reviews', isAr ? 'التقييمات' : 'Reviews'],
                  ] as const).map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDetailTab(id)}
                      className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                        detailTab === id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {detailTab === 'about' && (
                  <p className="text-slate-300 leading-relaxed">
                    {isAr ? detailGame.descriptionAr : detailGame.description}
                  </p>
                )}
                {detailTab === 'screenshots' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(detailGame.screenshots ?? ['Studio Showcase', 'Multiplayer Action', 'High FPS']).map((s) => (
                      <div key={s} className="h-28 rounded-xl p-3 flex items-end font-bold text-white border border-white/10" style={{ background: detailGame.color }}>
                        {s}
                      </div>
                    ))}
                  </div>
                )}
                {detailTab === 'requirements' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-1">
                      <div className="font-bold text-indigo-300">{isAr ? 'الحد الموصى به' : 'Recommended Specs'}</div>
                      <div>{detailGame.requirements}</div>
                      <div>Storage: {detailGame.sizeGb} GB NVMe / SSD</div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-1">
                      <div className="font-bold text-emerald-300">{isAr ? 'مواصفات حاسوبك' : 'Your PC Hardware'}</div>
                      <div>CPU: {pcItem?.pcSpecs?.cpu ?? 'Intel Core i3'}</div>
                      <div>GPU: {pcItem?.pcSpecs?.gpu ?? 'Integrated'} · RAM: {pcItem?.pcSpecs?.ram ?? '8GB'}</div>
                    </div>
                  </div>
                )}
                {detailTab === 'reviews' && (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/10">
                      <div className="font-bold text-amber-300">★★★★★ 5.0 · TechGamerz</div>
                      <div className="text-slate-300 mt-0.5">
                        {isAr ? 'أداء ناعم وإطارات ثابتة أثناء البث المباشر!' : 'Runs locked 120 FPS even while streaming live to YouTube!'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/10">
                      <div className="font-bold text-amber-300">★★★★☆ 4.8 · AliPlays</div>
                      <div className="text-slate-300 mt-0.5">
                        {isAr ? 'ممتازة جداً لصناعة المقاطع القصيرة.' : 'Top pick for creator clips and challenge videos.'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : nav === 'home' ? (
            /* HOME VIEW */
            <div className="space-y-5">
              {/* Hero Showcase */}
              <div className="relative rounded-2xl overflow-hidden border border-indigo-400/30 p-5 min-h-[180px] flex flex-col justify-between" style={{ background: currentHero.color }}>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-black/45 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {isAr ? 'الأكثر طلباً' : 'Featured Release'} · ★ {currentHero.rating}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label="Previous featured" onClick={() => setHeroIdx((i) => (i - 1 + featuredGames.length) % featuredGames.length)} className="w-7 h-7 rounded-lg bg-black/45 hover:bg-black/70 flex items-center justify-center cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                    <button type="button" aria-label="Next featured" onClick={() => setHeroIdx((i) => (i + 1) % featuredGames.length)} className="w-7 h-7 rounded-lg bg-black/45 hover:bg-black/70 flex items-center justify-center cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="my-2">
                  <h2 className="font-display text-2xl font-extrabold text-white drop-shadow">
                    {isAr ? currentHero.titleAr : currentHero.title}
                  </h2>
                  <p className="text-white/85 max-w-lg mt-1">
                    {isAr ? currentHero.descriptionAr : currentHero.description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {installedIds.includes(currentHero.id) ? (
                    <button type="button" onClick={() => triggerPlay(currentHero)} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold cursor-pointer flex items-center gap-1.5">
                      <Play className="w-4 h-4 fill-current" /> {isAr ? 'العب الآن' : 'Play Now'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={save.cash < currentHero.price}
                      onClick={() => handleInstallClick(currentHero)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-bold cursor-pointer"
                    >
                      {currentHero.price === 0 ? (isAr ? 'تحميل مجاني' : 'Install Free') : (isAr ? `شراء $${currentHero.price}` : `Buy Now · $${currentHero.price}`)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailGameId(currentHero.id)}
                    className="px-4 py-2 rounded-xl bg-black/45 hover:bg-black/70 text-white font-semibold cursor-pointer"
                  >
                    {isAr ? 'التفاصيل' : 'Details'}
                  </button>
                </div>
              </div>

              {/* Popular Games Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" /> {isAr ? 'الألعاب الشائعة' : 'Popular Games'}
                  </div>
                  <button type="button" onClick={() => setNav('games')} className="text-indigo-300 hover:underline font-semibold cursor-pointer">
                    {isAr ? 'عرض الكل ←' : 'See All →'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {MAHDI_GAMES.slice(0, 6).map((g) => (
                    <GameCard
                      key={g.id}
                      game={g}
                      isAr={isAr}
                      installed={installedIds.includes(g.id)}
                      downloading={downloads.some((d) => d.gameId === g.id)}
                      wishlisted={wishlist.includes(g.id)}
                      canAfford={save.cash >= g.price}
                      onOpenDetails={() => setDetailGameId(g.id)}
                      onInstall={() => handleInstallClick(g)}
                      onPlay={() => triggerPlay(g)}
                      onToggleWishlist={() => onToggleWishlist(g.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : nav === 'library' ? (
            /* LIBRARY + DOWNLOAD MANAGER */
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_250px] gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-white">{isAr ? 'مكتبة الألعاب' : 'My Library'}</h2>
                  <div className="flex gap-1.5">
                    {([
                      ['all', isAr ? 'الكل' : 'All Games'],
                      ['installed', isAr ? 'مثبتة' : 'Installed'],
                      ['downloading', isAr ? 'قيد التحميل' : 'Downloading'],
                      ['updates', isAr ? 'التحديثات' : 'Updates'],
                    ] as const).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLibTab(id)}
                        className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                          libTab === id ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {downloads.length > 0 && (libTab === 'all' || libTab === 'downloading') && (
                  <div className="space-y-2">
                    {downloads.map((dl) => {
                      const g = MAHDI_GAMES.find((x) => x.id === dl.gameId);
                      if (!g) return null;
                      return (
                        <div key={dl.gameId} className="p-3 rounded-xl bg-[#121633] border border-indigo-500/35 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white">{isAr ? g.titleAr : g.title}</span>
                            <span className="font-mono-num text-indigo-300">{dl.progress}% · {dl.speedMbps} MB/s</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all" style={{ width: `${dl.progress}%` }} />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onTogglePauseDownload(dl.gameId)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              {dl.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                              {dl.paused ? (isAr ? 'استئناف' : 'Resume') : (isAr ? 'إيقاف مؤقت' : 'Pause')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onCancelDownload(dl.gameId)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-semibold cursor-pointer"
                            >
                              {isAr ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {libTab === 'updates' ? (
                  <div className="p-6 rounded-xl bg-[#121633] border border-white/10 text-center text-slate-300">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                    {isAr ? 'جميع ألعابك محدثة لأحدث إصدار!' : 'All installed games are up to date!'}
                  </div>
                ) : libTab !== 'downloading' ? (
                  <div className="space-y-2">
                    {installedIds.length === 0 && (
                      <div className="p-6 rounded-xl bg-[#121633] border border-white/10 text-center text-slate-400">
                        {isAr ? 'لم تثبت ألعاباً بعد.' : 'No installed games yet. Browse the store to download!'}
                      </div>
                    )}
                    {installedIds.map((gid) => {
                      const g = MAHDI_GAMES.find((x) => x.id === gid);
                      if (!g) return null;
                      return (
                        <div key={gid} className="p-3 rounded-xl bg-[#121633] border border-white/10 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-10 rounded-lg shrink-0" style={{ background: g.color }} />
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{isAr ? g.titleAr : g.title}</div>
                              <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> {isAr ? 'جاهزة للعب' : 'Ready to Play'} · {g.sizeGb} GB
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => triggerPlay(g)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" /> {isAr ? 'تشغيل' : 'Play'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Uninstall ${g.title}`}
                              onClick={() => onUninstall(g.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/25 text-slate-300 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : downloads.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#121633] border border-white/10 text-center text-slate-400">
                    {isAr ? 'لا توجد تنزيلات نشطة حالياً.' : 'No active downloads.'}
                  </div>
                ) : null}
              </div>

              {/* Right Download Details Panel */}
              <div className="rounded-2xl bg-[#121633] border border-white/10 p-3.5 space-y-3 h-fit">
                <div className="font-bold text-sm text-white">{isAr ? 'تفاصيل التحميل' : 'Download Details'}</div>
                {downloads[0] ? (
                  (() => {
                    const dl = downloads[0];
                    const g = MAHDI_GAMES.find((x) => x.id === dl.gameId);
                    return (
                      <div className="space-y-2.5">
                        {g && <GameArtCover game={g} />}
                        <div className="font-bold text-white">{g ? (isAr ? g.titleAr : g.title) : dl.gameId}</div>
                        <div className="text-emerald-400 font-bold font-mono-num">{dl.progress}% Complete</div>
                        <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${dl.progress}%` }} />
                        </div>
                        <div className="text-[11px] text-slate-300 font-mono-num">
                          {dl.paused ? 'Paused' : `${dl.speedMbps} MB/s`} · {g?.sizeGb ?? 20} GB
                        </div>
                        <button
                          type="button"
                          onClick={() => onTogglePauseDownload(dl.gameId)}
                          className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                        >
                          {dl.paused ? (isAr ? 'استئناف' : 'Resume') : (isAr ? 'إيقاف مؤقت' : 'Pause')}
                        </button>
                      </div>
                    );
                  })()
                ) : (
                  <div className="text-slate-400 text-[11px] space-y-1">
                    <div>{isAr ? 'القرص: D:\\Games\\LifeGamer' : 'Install Path: D:\\Games\\LifeGamer'}</div>
                    <div>{isAr ? `القطع المثبتة: ${installedIds.length}` : `Installed Titles: ${installedIds.length}`}</div>
                    <div>{isAr ? 'السرعة المقدرة: ~45 MB/s' : 'Network Peak: ~45 MB/s'}</div>
                  </div>
                )}
              </div>
            </div>
          ) : nav === 'settings' ? (
            /* STORE & GAME SETTINGS (HARDWARE-GATED) */
            <div className="max-w-xl mx-auto rounded-2xl bg-[#121633] border border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-white">{isAr ? 'إعدادات الأداء والرسوميات' : 'Graphics & Store Settings'}</h2>
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 text-[10px] font-bold">
                  {caps.tier.toUpperCase()} · Max {caps.maxFps} FPS
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'الدقة المدعومة' : 'Resolution'}</span>
                  <select
                    value={save.settings.preferredResolution ?? caps.maxResolution}
                    onChange={(e) => onUpdateSettings({ ...save.settings, preferredResolution: e.target.value as GameSettings['preferredResolution'] })}
                    className="px-3 py-2 rounded-lg bg-[#0b0d1e] border border-white/15 text-white"
                  >
                    {caps.supportedResolutions.map((res) => (
                      <option key={res} value={res}>{res}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'معدل الإطارات (FPS)' : 'Frame Rate Limit'}</span>
                  <select
                    value={save.settings.targetFps}
                    onChange={(e) => onUpdateSettings({ ...save.settings, targetFps: Number(e.target.value) as GameSettings['targetFps'] })}
                    className="px-3 py-2 rounded-lg bg-[#0b0d1e] border border-white/15 text-white"
                  >
                    {caps.supportedFps.map((fps) => (
                      <option key={fps} value={fps}>{fps} FPS</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'جودة الرسوم' : 'Graphics Quality'}</span>
                  <select
                    value={save.settings.graphics}
                    onChange={(e) => onUpdateSettings({ ...save.settings, graphics: e.target.value as GameSettings['graphics'] })}
                    className="px-3 py-2 rounded-lg bg-[#0b0d1e] border border-white/15 text-white capitalize"
                  >
                    {(['low', 'medium', 'high', 'ultra'] as const).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'الصوت الرئيسي' : 'Master Audio'}: {Math.round(save.settings.masterVolume * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.masterVolume}
                    onChange={(e) => onUpdateSettings({ ...save.settings, masterVolume: Number(e.target.value) })}
                    className="accent-indigo-500 mt-2"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={save.settings.vsync !== false} onChange={(e) => onUpdateSettings({ ...save.settings, vsync: e.target.checked })} className="accent-indigo-500" />
                  <span>VSync</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={Boolean(save.settings.motionBlur)} onChange={(e) => onUpdateSettings({ ...save.settings, motionBlur: e.target.checked })} className="accent-indigo-500" />
                  <span>Motion Blur</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={save.settings.antiAliasing !== false} onChange={(e) => onUpdateSettings({ ...save.settings, antiAliasing: e.target.checked })} className="accent-indigo-500" />
                  <span>Anti-Aliasing</span>
                </label>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-white/10">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                <span>{caps.gpuLabel} ({caps.cpuCores} cores · {caps.memoryGb}GB RAM)</span>
              </div>
            </div>
          ) : (
            /* GAMES / CATEGORIES / TOP RATED / DEALS / WISHLIST */
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat ? 'bg-indigo-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {filteredGames.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  {isAr ? 'لا توجد ألعاب مطابقة.' : 'No matching games found.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredGames.map((g) => (
                    <GameCard
                      key={g.id}
                      game={g}
                      isAr={isAr}
                      installed={installedIds.includes(g.id)}
                      downloading={downloads.some((d) => d.gameId === g.id)}
                      wishlisted={wishlist.includes(g.id)}
                      canAfford={save.cash >= g.price}
                      onOpenDetails={() => setDetailGameId(g.id)}
                      onInstall={() => handleInstallClick(g)}
                      onPlay={() => triggerPlay(g)}
                      onToggleWishlist={() => onToggleWishlist(g.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Community Mod Safety Scan Modal */}
      {modConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#121633] border border-amber-400/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                {modConfirm.hasMalwareRisk ? <AlertTriangle className="w-4 h-4 text-rose-400" /> : <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                {isAr ? 'فحص ملف التعديل' : 'Community Mod Safety Check'}
              </span>
              <button type="button" onClick={() => setModConfirm(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-slate-200 leading-relaxed">
              {modConfirm.hasMalwareRisk
                ? (isAr
                    ? `تحذير: ملف "${modConfirm.titleAr}" غير موثق المصدر. هل أنت متأكد من المتابعة؟`
                    : `Warning: "${modConfirm.title}" has an unverified signature. Install anyway?`)
                : (isAr
                    ? `تم فحص حزمة "${modConfirm.titleAr}" والتحقق من سلامتها. جاهزة للتنزيل.`
                    : `Hash verified for "${modConfirm.title}". Ready to queue download.`)}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModConfirm(null)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white cursor-pointer">
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = modConfirm;
                  setModConfirm(null);
                  onStartDownload(target);
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
              >
                {isAr ? 'تحميل وتثبيت' : 'Download & Install'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GameArtCover({ game, tall = false }: { game: MahdiGame; tall?: boolean }) {
  return (
    <div
      className={`relative rounded-xl overflow-hidden p-3 flex flex-col justify-between text-white ${tall ? 'h-48' : 'h-24'}`}
      style={{ background: game.color }}
    >
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" viewBox="0 0 240 120" preserveAspectRatio="none">
        <circle cx="205" cy="25" r="34" fill="#ffffff" />
        <polygon points="0,120 70,55 150,120" fill="#000000" />
        <polygon points="90,120 175,45 240,120" fill="#000000" />
      </svg>
      <div className="relative flex items-center justify-between text-[10px]">
        <span className="px-1.5 py-0.5 rounded bg-black/45 font-bold">{game.category}</span>
        <span className="px-1.5 py-0.5 rounded bg-black/45 font-bold flex items-center gap-0.5 text-amber-300">
          ★ {game.rating}
        </span>
      </div>
      <div className="relative font-display font-bold text-sm drop-shadow truncate">{game.title}</div>
    </div>
  );
}

function GameCard({
  game,
  isAr,
  installed,
  downloading,
  wishlisted,
  canAfford,
  onOpenDetails,
  onInstall,
  onPlay,
  onToggleWishlist,
}: {
  game: MahdiGame;
  isAr: boolean;
  installed: boolean;
  downloading: boolean;
  wishlisted: boolean;
  canAfford: boolean;
  onOpenDetails: () => void;
  onInstall: () => void;
  onPlay: () => void;
  onToggleWishlist: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#121633] border border-white/10 p-2.5 flex flex-col gap-2 hover:border-indigo-400/50 transition">
      <button type="button" onClick={onOpenDetails} className="text-left cursor-pointer">
        <GameArtCover game={game} />
      </button>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button type="button" onClick={onOpenDetails} className="font-bold text-white hover:text-indigo-300 truncate block max-w-full cursor-pointer">
            {isAr ? game.titleAr : game.title}
          </button>
          <div className="text-[10px] text-slate-400">{game.sizeGb} GB · ★ {game.rating}</div>
        </div>
        <span className="font-mono-num font-bold text-indigo-300 shrink-0">
          {game.price === 0 ? (isAr ? 'مجانية' : 'Free') : `$${game.price}`}
        </span>
      </div>
      <div className="mt-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleWishlist}
          aria-label={`Wishlist ${game.title}`}
          className={`p-1.5 rounded-lg border cursor-pointer ${wishlisted ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-white/5 border-white/10 text-slate-300'}`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-rose-400' : ''}`} />
        </button>
        <button
          type="button"
          onClick={onOpenDetails}
          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 font-semibold cursor-pointer"
        >
          {isAr ? 'التفاصيل' : 'Details'}
        </button>
        {installed ? (
          <button type="button" onClick={onPlay} className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer">
            {isAr ? 'العب' : 'Play'}
          </button>
        ) : downloading ? (
          <span className="flex-1 py-1.5 rounded-lg bg-indigo-500/25 text-indigo-200 text-center font-bold">
            {isAr ? 'تحميل...' : 'Queue...'}
          </span>
        ) : (
          <button
            type="button"
            disabled={!canAfford}
            onClick={onInstall}
            className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold cursor-pointer"
          >
            {game.price === 0 ? (isAr ? 'تثبيت' : 'Install') : (isAr ? 'شراء' : 'Buy')}
          </button>
        )}
      </div>
    </div>
  );
}
