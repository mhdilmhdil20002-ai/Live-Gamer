import { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  Settings,
  Volume2,
  Monitor,
  Globe,
  LogOut,
  Gamepad2,
  LayoutGrid,
  User,
  Info,
  Heart,
  Maximize2,
  Minimize2,
  ExternalLink,
  Sliders,
  Sparkles,
  Keyboard,
  Cpu,
  Palette,
  Power,
  X,
} from 'lucide-react';
import {
  CloseBehavior,
  GameSaveData,
  GameSettings,
  GraphicsPreset,
  KeyBindings,
  Language,
  OSAppId,
  ThemePresetId,
  UiThemeConfig,
} from '../types/game';
import { isRtl, t } from '../data/i18n';
import { soundEngine } from '../game/audio';
import { clampFpsToHardware, getCachedHardwareCapabilities } from '../game/hardware';
import { computeSetupQuality, DEFAULT_KEY_BINDINGS, DEFAULT_UI_THEME, formatCompact, UI_THEME_PRESETS } from '../game/rules';

interface MainMenuProps {
  hasSave: boolean;
  saveSummary?: string;
  save?: GameSaveData;
  settings: GameSettings;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onCloseWindow?: () => void;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenApp?: (app: OSAppId) => void;
  onEditCharacter?: () => void;
  onResetSettings?: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onExit: () => void;
}

type Section = 'start' | 'follow' | 'apps' | 'games' | 'settings' | 'profile' | 'about';
type SettingsTab = 'graphics' | 'theme' | 'audio' | 'language' | 'controls' | 'system';

const CREATOR_INSTAGRAM = 'https://www.instagram.com/l7l7ms?evlk=MTN6NTA4cnVmYm1raw==';

const QUICK_APPS: { id: OSAppId; label: string; labelAr: string; desc: string; descAr: string; accent: string }[] = [
  { id: 'youtube', label: 'YouTube Studio', labelAr: 'يوتيوب ستوديو', desc: 'Upload, editor & live embeds', descAr: 'رفع ومونتاج وبث مباشر', accent: 'bg-red-500/20 text-red-300 border-red-400/30' },
  { id: 'tiktok', label: 'TikTok Feed', labelAr: 'تيك توك', desc: 'For You clips & LIVE', descAr: 'مقاطع قصيرة وبث مباشر', accent: 'bg-rose-500/20 text-rose-300 border-rose-400/30' },
  { id: 'instagram', label: 'Instagram Creator', labelAr: 'إنستغرام', desc: 'Stories, Reels & DMs', descAr: 'قصص وريلز ورسائل', accent: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30' },
  { id: 'gamestore', label: 'Game Store', labelAr: 'متجر الألعاب', desc: 'Download & launch games', descAr: 'تحميل وتشغيل الألعاب', accent: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30' },
  { id: 'companion', label: 'Rafeek AI', labelAr: 'رفيق AI', desc: 'Smart chat & 6 creator tools', descAr: 'محادثة ذكية و6 أدوات', accent: 'bg-violet-500/20 text-violet-300 border-violet-400/30' },
  { id: 'live', label: 'LIVE Studio', labelAr: 'بث مباشر', desc: 'Stream up to 144 FPS & cam', descAr: 'بث مباشر حتى 144 فريم', accent: 'bg-purple-500/20 text-purple-300 border-purple-400/30' },
  { id: 'amazon', label: 'Amazon 3D Gear', labelAr: 'أمازون 3D', desc: '100+ 3D gear & room decor', descAr: 'أكثر من 100 قطعة للغرفة', accent: 'bg-amber-500/20 text-amber-300 border-amber-400/30' },
  { id: 'pcspecs', label: 'PC Specs 3D', labelAr: 'مواصفات الجهاز', desc: 'Live FPS & gear rotation', descAr: 'الأداء وتدوير المكتب', accent: 'bg-slate-500/20 text-slate-200 border-white/15' },
];

const PLAYABLE_GAMES = [
  { id: 'openworld', title: 'Baghdad Open City V', titleAr: 'مدينة العالم المفتوح V', genre: '3D Open-World', genreAr: 'عالم مفتوح 3D' },
  { id: 'football', title: 'EA SPORTS FC 25 / Football 26', titleAr: 'كرة القدم 26', genre: '3D Sports', genreAr: 'رياضة 3D' },
  { id: 'racing', title: 'Turbo Highway Drift', titleAr: 'سباق الطريق السريع', genre: 'Arcade Racing', genreAr: 'سباقات' },
  { id: 'shooter', title: 'Call of Duty / Cyber Range', titleAr: 'ميدان التصويب', genre: 'FPS Shooter', genreAr: 'تصويب' },
  { id: 'horror', title: 'Midnight Corridor', titleAr: 'ممر منتصف الليل', genre: 'Stealth Survival', genreAr: 'رعب وتسلل' },
  { id: 'rpg', title: 'Relic Dungeon', titleAr: 'سرداب الآثار', genreAr: 'آر بي جي', genre: 'Action RPG' },
  { id: 'indie', title: 'Minecraft / Neon Breaker', titleAr: 'أركيد وبناء', genre: 'Arcade Sandbox', genreAr: 'أركيد' },
];

const KEY_LABELS: { field: keyof KeyBindings; en: string; ar: string }[] = [
  { field: 'forward', en: 'Move Forward', ar: 'تحرك للأمام' },
  { field: 'backward', en: 'Move Backward', ar: 'تحرك للخلف' },
  { field: 'left', en: 'Move Left', ar: 'تحرك لليسار' },
  { field: 'right', en: 'Move Right', ar: 'تحرك لليمين' },
  { field: 'sprint', en: 'Sprint', ar: 'الركض' },
  { field: 'jump', en: 'Jump', ar: 'القفز' },
  { field: 'interact', en: 'Interact / Pick Up', ar: 'تفاعل / التقاط' },
  { field: 'furnitureMode', en: 'Furniture Mode', ar: 'وضع الأثاث' },
  { field: 'cameraToggle', en: 'Switch Camera', ar: 'تبديل الكاميرا' },
  { field: 'phone', en: 'Phone Overlay', ar: 'الهاتف' },
  { field: 'pause', en: 'Pause Menu', ar: 'إيقاف مؤقت' },
];

function formatKeyCode(code: string): string {
  return code
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace('ShiftLeft', 'L-Shift')
    .replace('ShiftRight', 'R-Shift');
}

export function MainMenu({
  hasSave,
  saveSummary,
  save,
  settings,
  isFullscreen = false,
  onToggleFullscreen,
  onCloseWindow,
  onNewGame,
  onContinue,
  onOpenApp,
  onEditCharacter,
  onResetSettings,
  onUpdateSettings,
  onExit,
}: MainMenuProps) {
  const [section, setSection] = useState<Section>('start');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('graphics');
  const [rebindingKey, setRebindingKey] = useState<keyof KeyBindings | null>(null);
  const hwCaps = getCachedHardwareCapabilities();

  const lang = settings.language;
  const isAr = lang === 'ar';
  const rtl = isRtl(lang);

  const click = (fn: () => void) => {
    soundEngine.playClick();
    fn();
  };

  useEffect(() => {
    if (!rebindingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const nextBindings: KeyBindings = {
        ...DEFAULT_KEY_BINDINGS,
        ...(settings.keyBindings ?? {}),
        [rebindingKey]: e.code,
      };
      onUpdateSettings({ ...settings, keyBindings: nextBindings });
      setRebindingKey(null);
      soundEngine.playClick();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rebindingKey, settings, onUpdateSettings]);

  const applyPreset = (preset: GraphicsPreset) => {
    const map = {
      low: { resolutionScale: 0.65, textureQuality: 'low' as const, shadowQuality: 'off' as const, lightingQuality: 'low' as const, viewDistance: 65, antiAliasing: false, ambientOcclusion: false, lowMemoryMode: true, targetFps: clampFpsToHardware(30, hwCaps) },
      medium: { resolutionScale: 0.85, textureQuality: 'medium' as const, shadowQuality: 'low' as const, lightingQuality: 'medium' as const, viewDistance: 115, antiAliasing: true, ambientOcclusion: false, lowMemoryMode: false, targetFps: clampFpsToHardware(60, hwCaps) },
      high: { resolutionScale: 1, textureQuality: 'high' as const, shadowQuality: 'high' as const, lightingQuality: 'high' as const, viewDistance: 155, antiAliasing: true, ambientOcclusion: true, lowMemoryMode: false, targetFps: clampFpsToHardware(120, hwCaps) },
      ultra: { resolutionScale: 1, textureQuality: 'high' as const, shadowQuality: 'high' as const, lightingQuality: 'high' as const, viewDistance: 180, antiAliasing: true, ambientOcclusion: true, lowMemoryMode: false, targetFps: clampFpsToHardware(144, hwCaps) },
      custom: {},
    };
    onUpdateSettings({ ...settings, graphics: preset, ...map[preset] });
  };

  const navItems: { id: Section; label: string; labelAr: string; icon: typeof Play }[] = [
    { id: 'follow', label: 'FOLLOW', labelAr: 'تابعنا', icon: Heart },
    { id: 'apps', label: 'APPLICATIONS', labelAr: 'التطبيقات', icon: LayoutGrid },
    { id: 'games', label: 'GAMES', labelAr: 'الألعاب', icon: Gamepad2 },
    { id: 'settings', label: 'SETTINGS', labelAr: 'الإعدادات', icon: Settings },
    { id: 'profile', label: 'PROFILE', labelAr: 'الملف الشخصي', icon: User },
    { id: 'about', label: 'ABOUT', labelAr: 'حول اللعبة', icon: Info },
  ];

  const setupScore = save ? computeSetupQuality(save.equipped) : 0;
  const currentBindings = { ...DEFAULT_KEY_BINDINGS, ...(settings.keyBindings ?? {}) };

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none">
      <div className="flex items-start justify-between gap-4 pointer-events-auto">
        <div className="max-w-lg glass-panel rounded-2xl px-4 py-2.5">
          <div
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.22em] uppercase"
            style={{ color: 'var(--lg-highlight)' }}
          >
            <Sparkles className="w-3 h-3" />
            <span>{isAr ? 'الجيل الجديد · ثلاثي الأبعاد' : 'OFFICIAL 3D LIFE & STREAMER SIMULATOR'}</span>
          </div>
          <h1 data-testid="game-brand-title" className="font-display text-3xl md:text-5xl font-extrabold tracking-tight text-white">
            {t(lang, 'title')}
          </h1>
          <p className="mt-1 text-xs md:text-sm text-slate-200/95">
            {isAr ? 'عِش حياة اللاعب وصانع المحتوى والستريمر ثلاثية الأبعاد بواقعية كاملة' : 'Live the complete 3D daily life of a gamer, content creator, and livestreamer'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={() => click(onToggleFullscreen)}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="glass-btn px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" style={{ color: 'var(--lg-highlight)' }} /> : <Maximize2 className="w-4 h-4" style={{ color: 'var(--lg-highlight)' }} />}
              <span className="hidden sm:inline">{isFullscreen ? (isAr ? 'خروج من ملء الشاشة' : 'Exit Fullscreen') : (isAr ? 'ملء الشاشة' : 'Fullscreen')}</span>
            </button>
          )}
          {onCloseWindow && (
            <button
              type="button"
              data-testid="app-close-button"
              aria-label={t(lang, 'closeWindow')}
              onClick={() => click(onCloseWindow)}
              className="glass-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer shadow-lg hover:bg-rose-600/80"
              title={t(lang, 'closeWindow')}
            >
              <X className="w-4 h-4 text-rose-200" />
            </button>
          )}
        </div>
      </div>

      <div className="my-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pointer-events-none max-h-[74vh]">
        <nav aria-label="Main Menu" className="glass-panel pointer-events-auto w-full sm:w-56 rounded-2xl p-3.5 flex flex-col gap-1.5 shrink-0">
          <button type="button" data-start="true" onClick={() => click(onNewGame)} className="glass-accent w-full min-h-[44px] px-3.5 rounded-xl font-bold text-sm flex items-center justify-between cursor-pointer">
            <span>{t(lang, 'newGame')}</span>
            <Play className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            disabled={!hasSave}
            onClick={() => click(onContinue)}
            className={`glass-btn w-full min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center justify-between ${hasSave ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}`}
          >
            <span>{t(lang, 'continueGame')}</span>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {hasSave && saveSummary && (
            <div className="px-2 py-1 rounded-lg bg-black/55 border border-white/10 text-[10px] text-emerald-300 font-mono-num">{saveSummary}</div>
          )}

          <div className="my-1 border-t border-white/10" />

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => click(() => setSection(active ? 'start' : item.id))}
                className={`w-full min-h-[36px] px-3 rounded-xl text-xs font-bold tracking-wide flex items-center justify-between transition-colors cursor-pointer ${
                  active ? 'glass-accent' : 'text-slate-200 hover:bg-white/10 border border-transparent'
                }`}
              >
                <span>{isAr ? item.labelAr : item.label}</span>
                <Icon className="w-4 h-4" style={active ? undefined : { color: 'var(--lg-highlight)' }} />
              </button>
            );
          })}
          <div className="my-1 border-t border-white/10" />
          <button type="button" onClick={() => click(onExit)} className="w-full min-h-[34px] px-3 rounded-xl text-rose-300 hover:bg-rose-500/15 text-xs font-semibold flex items-center justify-between cursor-pointer">
            <span>{t(lang, 'exitGame')}</span>
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </nav>

        {section !== 'start' && (
          <div className="glass-panel pointer-events-auto w-full sm:max-w-md rounded-2xl p-5 flex flex-col gap-3 overflow-y-auto max-h-[68vh]">
            {section === 'follow' && (
              <>
                <div className="font-display text-lg font-bold text-white">{isAr ? 'تابع المطور والمجتمع' : 'Follow the Creator'}</div>
                <p className="text-xs text-slate-300">{isAr ? 'شاهد التحديثات الجديدة وشارك تصميم غرفتك وقناتك معنا.' : 'Get upcoming updates, behind-the-scenes clips, and share your 3D studio setups.'}</p>
                <a href={CREATOR_INSTAGRAM} target="_blank" rel="noopener noreferrer" className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:opacity-95 text-white font-bold text-xs flex items-center justify-between">
                  <span>Instagram · @l7l7ms</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer" className="glass-btn w-full min-h-[40px] px-4 rounded-xl text-xs font-semibold text-white flex items-center justify-between">
                  <span>YouTube Official</span>
                  <ExternalLink className="w-3.5 h-3.5 text-red-400" />
                </a>
                <a href="https://www.tiktok.com" target="_blank" rel="noopener noreferrer" className="glass-btn w-full min-h-[40px] px-4 rounded-xl text-xs font-semibold text-white flex items-center justify-between">
                  <span>TikTok Official</span>
                  <ExternalLink className="w-3.5 h-3.5 text-sky-300" />
                </a>
              </>
            )}

            {section === 'apps' && (
              <>
                <div className="font-display text-lg font-bold text-white">{isAr ? 'التطبيقات المدمجة' : 'Windows 11 Applications'}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {QUICK_APPS.map((app) => (
                    <button key={app.id} type="button" onClick={() => click(() => (onOpenApp ? onOpenApp(app.id) : hasSave ? onContinue() : onNewGame()))} className={`text-start p-2.5 rounded-xl border transition hover:brightness-110 cursor-pointer ${app.accent}`}>
                      <div className="text-xs font-bold">{isAr ? app.labelAr : app.label}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">{isAr ? app.descAr : app.desc}</div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {section === 'games' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-lg font-bold text-white">{isAr ? 'مكتبة الألعاب' : 'Game Store Library'}</div>
                  <button type="button" onClick={() => click(() => (onOpenApp ? onOpenApp('gamestore') : hasSave ? onContinue() : onNewGame()))} className="px-2.5 py-1 rounded-lg bg-indigo-500 text-white font-bold text-[11px] cursor-pointer">{isAr ? 'فتح المتجر' : 'Open Store'}</button>
                </div>
                <div className="flex flex-col gap-1.5">
                  {PLAYABLE_GAMES.map((g) => {
                    const targetApp: OSAppId = g.id === 'openworld' ? 'openworld' : g.id === 'football' ? 'football' : 'gamestore';
                    return (
                      <button key={g.id} type="button" onClick={() => click(() => (onOpenApp ? onOpenApp(targetApp) : hasSave ? onContinue() : onNewGame()))} className="glass-btn px-3 py-2 rounded-xl flex items-center justify-between text-xs cursor-pointer">
                        <div className="text-start">
                          <div className="font-bold text-white">{isAr ? g.titleAr : g.title}</div>
                          <div className="text-[10px] text-slate-400">{isAr ? g.genreAr : g.genre}</div>
                        </div>
                        <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {section === 'settings' && (
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex flex-wrap gap-1">
                  {([
                    ['graphics', isAr ? 'الرسوم' : 'Graphics', Monitor],
                    ['theme', isAr ? 'المظهر' : 'Theme', Palette],
                    ['audio', isAr ? 'الصوت' : 'Audio', Volume2],
                    ['language', isAr ? 'اللغة' : 'Language', Globe],
                    ['controls', isAr ? 'التحكم' : 'Controls', Sliders],
                    ['system', isAr ? 'التطبيق' : 'App & Tray', Power],
                  ] as const).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      data-testid={`menu-settings-tab-${id}`}
                      onClick={() => click(() => setSettingsTab(id))}
                      className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${settingsTab === id ? 'glass-accent' : 'glass-btn'}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {settingsTab === 'theme' && (() => {
                  const theme: UiThemeConfig = { ...DEFAULT_UI_THEME, ...(settings.uiTheme ?? {}) };
                  const updateTheme = (patch: Partial<UiThemeConfig>, presetId: ThemePresetId = 'custom') => {
                    onUpdateSettings({
                      ...settings,
                      uiTheme: { ...theme, ...patch, presetId },
                    });
                  };
                  const presets: { id: Exclude<ThemePresetId, 'custom'>; en: string; ar: string }[] = [
                    { id: 'obsidian_crimson', en: 'Obsidian & Crimson (Default)', ar: 'الأسود والأحمر القرمزي (الافتراضي)' },
                    { id: 'midnight_cyan', en: 'Midnight & Cyan', ar: 'الأزرق الليلي والسماوي' },
                    { id: 'royal_violet', en: 'Royal & Violet', ar: 'الأسود والبنفسجي الملكي' },
                    { id: 'emerald_carbon', en: 'Carbon & Emerald', ar: 'الكربون والزمردي' },
                  ];
                  return (
                    <div className="flex flex-col gap-3" data-testid="menu-theme-customizer">
                      <div>
                        <div className="text-slate-300 mb-1.5 font-semibold">{t(lang, 'themeSettings')}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {presets.map((p) => {
                            const pCfg = UI_THEME_PRESETS[p.id];
                            const active = theme.presetId === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => click(() => onUpdateSettings({ ...settings, uiTheme: { ...pCfg } }))}
                                className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer ${
                                  active ? 'glass-accent' : 'glass-btn'
                                }`}
                              >
                                <span className="truncate text-start">{isAr ? p.ar : p.en}</span>
                                <span className="flex items-center gap-1 shrink-0">
                                  <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: pCfg.boxColor }} />
                                  <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: pCfg.accentColor }} />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {([
                          ['boxColor', isAr ? 'لون الصناديق' : 'Boxes Color'],
                          ['buttonColor', isAr ? 'لون الأزرار' : 'Buttons Color'],
                          ['accentColor', isAr ? 'لون التمييز' : 'Accent Color'],
                          ['highlightColor', isAr ? 'لون الإبراز' : 'Highlight Color'],
                          ['textColor', isAr ? 'لون النص' : 'Text Color'],
                        ] as const).map(([field, lbl]) => (
                          <label key={field} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 cursor-pointer">
                            <span className="text-[11px] text-slate-200 truncate">{lbl}</span>
                            <input
                              type="color"
                              value={theme[field]}
                              onChange={(e) => updateTheme({ [field]: e.target.value })}
                              className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                            />
                          </label>
                        ))}
                      </div>

                      <RangeRow
                        label={isAr ? 'شفافية الزجاج' : 'Glass Opacity'}
                        value={theme.glassOpacity}
                        min={0.65}
                        max={0.96}
                        step={0.02}
                        display={`${Math.round(theme.glassOpacity * 100)}%`}
                        onChange={(v) => updateTheme({ glassOpacity: v })}
                      />

                      <button
                        type="button"
                        onClick={() => click(() => onUpdateSettings({ ...settings, uiTheme: { ...DEFAULT_UI_THEME } }))}
                        className="glass-btn py-2 rounded-xl text-[11px] font-semibold cursor-pointer"
                      >
                        {isAr ? 'استعادة الأسود والأحمر الافتراضي' : 'Reset to Obsidian & Crimson'}
                      </button>
                    </div>
                  );
                })()}

                {settingsTab === 'graphics' && (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-xl bg-black/55 border border-white/10 p-2.5 flex items-center justify-between gap-2 text-[10.5px]">
                      <div className="flex items-center gap-1.5 font-semibold min-w-0" style={{ color: 'var(--lg-highlight)' }}>
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{hwCaps.tier.toUpperCase()} · {hwCaps.cpuCores}C · {hwCaps.memoryGb}GB</span>
                      </div>
                      <span className="font-mono-num text-emerald-300 shrink-0">Max {hwCaps.maxFps} FPS · {hwCaps.maxResolution}</span>
                    </div>

                    <div>
                      <div className="text-slate-300 mb-1.5">{t(lang, 'graphicsPreset')}</div>
                      <div className="grid grid-cols-5 gap-1">
                        {(['low', 'medium', 'high', 'ultra', 'custom'] as GraphicsPreset[]).map((g) => (
                          <button key={g} type="button" onClick={() => click(() => applyPreset(g))} className={`py-1.5 rounded-lg text-[10px] font-bold capitalize cursor-pointer ${settings.graphics === g ? 'glass-accent' : 'glass-btn'}`}>{g}</button>
                        ))}
                      </div>
                    </div>

                    <RangeRow label={isAr ? 'دقة التصيير' : 'Resolution Scale'} value={settings.resolutionScale ?? 1} min={0.5} max={1} step={0.05} display={`${Math.round((settings.resolutionScale ?? 1) * 100)}%`} onChange={(v) => onUpdateSettings({ ...settings, graphics: 'custom', resolutionScale: v })} />
                    <RangeRow label={isAr ? 'مدى الرؤية' : 'View Distance'} value={settings.viewDistance ?? 140} min={45} max={180} step={5} display={`${settings.viewDistance ?? 140}m`} onChange={(v) => onUpdateSettings({ ...settings, graphics: 'custom', viewDistance: v })} />

                    <div>
                      <div className="text-[10.5px] text-slate-300 mb-1">{t(lang, 'fpsLimit')}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {([30, 60, 120, 144] as const).map((fps) => {
                          const supported = hwCaps.supportedFps.includes(fps);
                          return (
                            <button
                              key={fps}
                              type="button"
                              disabled={!supported}
                              onClick={() => click(() => onUpdateSettings({ ...settings, targetFps: fps }))}
                              className={`py-1.5 rounded-lg text-[11px] font-mono-num font-bold ${
                                !supported
                                  ? 'opacity-35 bg-black/40 border border-white/5 text-slate-500 cursor-not-allowed'
                                  : settings.targetFps === fps
                                    ? 'glass-accent cursor-pointer'
                                    : 'glass-btn cursor-pointer'
                              }`}
                            >
                              {fps} FPS
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10.5px] text-slate-300 mb-1">{t(lang, 'resolutionLabel')}</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['720p', '1080p', '1440p', '4K'] as const).map((res) => {
                          const supported = hwCaps.supportedResolutions.includes(res);
                          return (
                            <button
                              key={res}
                              type="button"
                              disabled={!supported}
                              onClick={() => click(() => onUpdateSettings({ ...settings, preferredResolution: res }))}
                              className={`py-1.5 rounded-lg text-[11px] font-mono-num font-bold ${
                                !supported
                                  ? 'opacity-35 bg-black/40 border border-white/5 text-slate-500 cursor-not-allowed'
                                  : (settings.preferredResolution ?? '1080p') === res
                                    ? 'glass-accent cursor-pointer'
                                    : 'glass-btn cursor-pointer'
                              }`}
                            >
                              {res}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <ToggleCheck label="Anti-Aliasing" checked={settings.antiAliasing !== false} onChange={(v) => onUpdateSettings({ ...settings, graphics: 'custom', antiAliasing: v })} />
                      <ToggleCheck label="VSync" checked={settings.vsync !== false} onChange={(v) => onUpdateSettings({ ...settings, vsync: v })} />
                      <ToggleCheck label="Ambient Occlusion" checked={settings.ambientOcclusion !== false} onChange={(v) => onUpdateSettings({ ...settings, graphics: 'custom', ambientOcclusion: v })} />
                      <ToggleCheck label={isAr ? 'وضع الذاكرة المنخفضة' : 'Low-RAM Mode'} checked={Boolean(settings.lowMemoryMode)} onChange={(v) => onUpdateSettings({ ...settings, lowMemoryMode: v })} />
                    </div>
                  </div>
                )}

                {settingsTab === 'audio' && (
                  <div className="flex flex-col gap-2.5">
                    <ToggleCheck label={t(lang, 'muted')} checked={settings.muted} onChange={(v) => onUpdateSettings({ ...settings, muted: v })} />
                    {([
                      ['masterVolume', t(lang, 'masterVolume')],
                      ['musicVolume', t(lang, 'musicVolume')],
                      ['sfxVolume', t(lang, 'sfxVolume')],
                      ['voiceVolume', isAr ? 'أصوات الشخصيات' : 'Voice'],
                      ['ambientVolume', isAr ? 'المحيط والطقس' : 'Ambient / Weather'],
                      ['pcFanVolume', isAr ? 'مروحة الحاسوب' : 'PC Fan'],
                    ] as const).map(([key, label]) => (
                      <RangeRow key={key} label={label} value={settings[key] ?? 0.7} min={0} max={1} step={0.05} display={`${Math.round((settings[key] ?? 0.7) * 100)}%`} onChange={(v) => onUpdateSettings({ ...settings, [key]: v })} />
                    ))}
                    <CloseBehaviorSelector
                      lang={lang}
                      value={settings.closeBehavior ?? 'minimize_to_tray'}
                      onChange={(nextBehavior) => onUpdateSettings({ ...settings, closeBehavior: nextBehavior })}
                    />
                  </div>
                )}

                {settingsTab === 'system' && (
                  <div className="flex flex-col gap-3">
                    <CloseBehaviorSelector
                      lang={lang}
                      value={settings.closeBehavior ?? 'minimize_to_tray'}
                      onChange={(nextBehavior) => onUpdateSettings({ ...settings, closeBehavior: nextBehavior })}
                    />
                    <p className="text-[11px] text-slate-400">
                      {isAr
                        ? 'عند تفعيل خيار شريط النظام (الافتراضي)، سيستمر صوت يوتيوب بالعمل عند تصغير أو إغلاق النافذة ويمكنك التحكم من قائمة شريط النظام.'
                        : 'When Minimize to System Tray (Default) is selected, YouTube playback keeps running in the background and can be controlled from the System Tray menu.'}
                    </p>
                  </div>
                )}

                {settingsTab === 'language' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      {([['en', 'English (LTR)'], ['ar', 'العربية (RTL)']] as [Language, string][]).map(([code, label]) => (
                        <button key={code} type="button" onClick={() => click(() => onUpdateSettings({ ...settings, language: code, autoLanguage: false }))} className={`min-h-[46px] rounded-xl text-xs font-bold cursor-pointer ${settings.language === code ? 'glass-accent' : 'glass-btn'}`}>{label}</button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400">{isAr ? 'يتغير اتجاه الواجهة والنصوص والتعليقات والمحادثات بالكامل حسب اللغة المختارة.' : 'Interfaces, comments, messages, and notifications follow the selected language automatically.'}</p>
                  </div>
                )}

                {settingsTab === 'controls' && (
                  <div className="flex flex-col gap-3">
                    <RangeRow label={t(lang, 'sensitivity')} value={settings.sensitivity} min={0.4} max={2.2} step={0.1} display={`${settings.sensitivity.toFixed(1)}×`} onChange={(v) => onUpdateSettings({ ...settings, sensitivity: v })} />
                    <RangeRow label={t(lang, 'fov')} value={settings.fov} min={60} max={92} step={2} display={`${settings.fov}°`} onChange={(v) => onUpdateSettings({ ...settings, fov: v })} />
                    <div className="pt-1 border-t border-white/10">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                          <Keyboard className="w-3.5 h-3.5" style={{ color: 'var(--lg-highlight)' }} />
                          {isAr ? 'تخصيص أزرار التحكم' : 'Custom Keybindings'}
                        </span>
                        <button
                          type="button"
                          onClick={() => click(() => onUpdateSettings({ ...settings, keyBindings: { ...DEFAULT_KEY_BINDINGS } }))}
                          className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                        >
                          {isAr ? 'الافتراضي' : 'Reset Keys'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1 max-h-40 overflow-y-auto pr-1">
                        {KEY_LABELS.map((item) => {
                          const listening = rebindingKey === item.field;
                          return (
                            <div key={item.field} className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-black/50 border border-white/10">
                              <span className="text-[11px] text-slate-200">{isAr ? item.ar : item.en}</span>
                              <button
                                type="button"
                                onClick={() => setRebindingKey(listening ? null : item.field)}
                                className={`px-2 py-0.5 rounded font-mono-num text-[10px] font-bold cursor-pointer ${
                                  listening ? 'bg-amber-400 text-slate-950 animate-pulse' : 'glass-btn'
                                }`}
                              >
                                {listening ? (isAr ? 'اضغط أي زر...' : 'Press Key...') : formatKeyCode(currentBindings[item.field])}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {onResetSettings && (
                      <button type="button" onClick={() => click(onResetSettings)} className="glass-btn py-2 rounded-xl text-xs font-semibold text-amber-300 cursor-pointer">{isAr ? 'استعادة الإعدادات الافتراضية' : 'Restore Default Settings'}</button>
                    )}
                  </div>
                )}
              </div>
            )}

            {section === 'profile' && (
              <div className="flex flex-col gap-3 text-xs">
                <div className="font-display text-lg font-bold text-white">{save ? save.character.name : (isAr ? 'ملف صانع المحتوى' : 'Creator Profile')}</div>
                {save ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <StatBox label={isAr ? 'اليوم' : 'Day'} value={`${save.day}`} />
                      <StatBox label={isAr ? 'الرصيد' : 'Cash'} value={`$${Math.round(save.cash)}`} accent="text-emerald-300" />
                      <StatBox label={isAr ? 'المشتركون' : 'Subscribers'} value={formatCompact(save.channel.subscribers)} accent="text-sky-300" />
                      <StatBox label={isAr ? 'الفيديوهات' : 'Videos'} value={`${save.channel.videos.length}`} />
                      <StatBox label={isAr ? 'الألعاب المثبتة' : 'Games'} value={`${save.installedGameIds.length}`} />
                      <StatBox label={isAr ? 'جودة الاستوديو' : 'Studio Score'} value={`${setupScore}/100`} accent="text-amber-300" />
                    </div>
                    {onEditCharacter && (
                      <button type="button" onClick={() => click(onEditCharacter)} className="glass-btn py-2 rounded-xl font-semibold text-white cursor-pointer">{isAr ? 'تخصيص الشخصية ثلاثية الأبعاد' : 'Customize 3D Character'}</button>
                    )}
                  </>
                ) : (
                  <div className="text-slate-400">{isAr ? 'ابدأ لعبة جديدة لإنشاء ملفك الشخصي.' : 'Start a new game to create your creator profile.'}</div>
                )}
              </div>
            )}

            {section === 'about' && (
              <div className="flex flex-col gap-3 text-xs text-slate-300">
                <div className="font-display text-lg font-bold text-white">{t(lang, 'title')}</div>
                <p className="leading-relaxed">{isAr ? 'لعبة LIFE GAMER (لايف جيمر): محاكي حياة اللاعب والستريمر ثلاثي الأبعاد مع شقة قابلة للتخصيص، نظام حمل وترتيب الأثاث بفيزياء واقعية، مدينة حية ومسبح، ونظام Windows 11 متكامل.' : 'LIFE GAMER: a realistic 3D gamer, streamer & creator life simulator featuring physical furniture placement, detailed apartment & living city with swimming pool, Windows 11 desktop OS, Game Store, YouTube, TikTok, Instagram, and Rafeek AI.'}</p>
                <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex flex-col gap-2">
                  <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">{isAr ? 'تواصل مع المطور' : 'Creator Social'}</div>
                  <a href={CREATOR_INSTAGRAM} target="_blank" rel="noopener noreferrer" data-testid="about-instagram-link" className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600/80 to-amber-500/80 hover:opacity-95 text-white font-bold">
                    <span>Instagram: @l7l7ms</span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                  <span className="text-[10px] text-slate-400 break-all font-mono-num">{CREATOR_INSTAGRAM}</span>
                </div>
                <div className="text-[10px] text-slate-400">{isAr ? 'ملاحظة شفافية: البحث عن فيديوهات يوتيوب الحقيقية يتطلب YOUTUBE_API_KEY على الخادم، أما تشغيل روابط يوتيوب والـ oEmbed فتعمل مباشرة.' : 'Transparency note: Live YouTube API search requires YOUTUBE_API_KEY on the server; official YouTube embeds and oEmbed metadata work directly.'}</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="text-xs text-slate-300/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">{t(lang, 'controlHint')}</div>
    </div>
  );
}

function RangeRow({ label, value, min, max, step, display, onChange }: { label: string; value: number; min: number; max: number; step: number; display: string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono-num" style={{ color: 'var(--lg-highlight)' }}>{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ accentColor: 'var(--lg-accent)' }} />
    </label>
  );
}

function ToggleCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white/5 cursor-pointer text-slate-200">
      <span className="truncate">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ accentColor: 'var(--lg-accent)' }} />
    </label>
  );
}

function StatBox({ label, value, accent = 'text-white' }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl bg-slate-950/60 border border-white/10 p-2.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className={`font-mono-num text-sm font-bold mt-0.5 ${accent}`}>{value}</div>
    </div>
  );
}

function CloseBehaviorSelector({
  lang,
  value,
  onChange,
}: {
  lang: Language;
  value: CloseBehavior;
  onChange: (next: CloseBehavior) => void;
}) {
  return (
    <div
      data-testid="close-behavior-setting"
      className="mt-1 pt-2.5 border-t border-white/10 flex flex-col gap-2"
    >
      <div className="text-xs font-bold text-white">{t(lang, 'closeAppLabel')}</div>
      <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/50 border border-white/10 cursor-pointer hover:border-white/25">
        <input
          type="radio"
          name="menu-close-behavior"
          data-testid="close-opt-tray"
          checked={value === 'minimize_to_tray'}
          onChange={() => {
            soundEngine.playClick();
            onChange('minimize_to_tray');
          }}
          style={{ accentColor: 'var(--lg-accent)' }}
        />
        <span className="text-[11px] text-slate-100">{t(lang, 'closeOptTray')}</span>
      </label>
      <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/50 border border-white/10 cursor-pointer hover:border-white/25">
        <input
          type="radio"
          name="menu-close-behavior"
          data-testid="close-opt-exit"
          checked={value === 'exit_app'}
          onChange={() => {
            soundEngine.playClick();
            onChange('exit_app');
          }}
          style={{ accentColor: 'var(--lg-accent)' }}
        />
        <span className="text-[11px] text-slate-100">{t(lang, 'closeOptExit')}</span>
      </label>
    </div>
  );
}

