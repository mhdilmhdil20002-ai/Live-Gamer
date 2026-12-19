import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Brain,
  Cpu,
  Hash,
  Heart,
  Home,
  Info,
  Lightbulb,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
} from 'lucide-react';
import {
  AiCompanionState,
  AiPreferences,
  AiProviderKind,
  CompanionEmotion,
  CompanionMessage,
  CompanionPersonality,
  GameSaveData,
} from '../../../types/game';
import {
  computeSetupQuality,
  DEFAULT_AI_PREFERENCES,
  formatTime,
  generateOfflineCompanionReply,
  generateSmartRafeekResponse,
} from '../../../game/rules';

interface CompanionAppProps {
  save: GameSaveData;
  companion: AiCompanionState;
  onUpdate: (next: AiCompanionState, speakingMs?: number) => void;
  onUpdateAiPreferences?: (prefs: AiPreferences) => void;
}

interface OpenModelOption {
  id: string;
  label?: string;
  family?: string;
  provider?: string;
}

interface AiStatusInfo {
  geminiConfigured?: boolean;
  ollamaConfigured?: boolean;
  ollamaModel?: string;
  opensourceApiConfigured?: boolean;
  opensourceModel?: string;
  availableOpenModels?: (string | OpenModelOption)[];
  hostingCostNote?: string;
}

type RafeekNav = 'home' | 'chat' | 'tools' | 'suggestions' | 'companion3d' | 'settings' | 'about';
type ToolId = 'script' | 'title' | 'pc' | 'decor' | 'study' | 'hashtags';

const HAIR_COLORS = ['#3b2314', '#18181b', '#a16207', '#be123c', '#7c3aed', '#f59e0b'];
const SKIN_COLORS = ['#f3cfb4', '#e0b08a', '#c9936d', '#a26a47', '#6f452d'];
const OUTFIT_COLORS = ['#dc2626', '#2563eb', '#059669', '#db2777', '#e11d48', '#334155'];

const DEFAULT_MODEL_OPTIONS = [
  'qwen2.5:7b',
  'llama3.2:3b',
  'gemma2:9b',
  'Qwen/Qwen2.5-7B-Instruct',
  'meta-llama/Llama-3.2-3B-Instruct',
  'google/gemma-2-9b-it',
];

export function CompanionApp({ save, companion, onUpdate, onUpdateAiPreferences }: CompanionAppProps) {
  const lang = save.settings.language;
  const isAr = lang === 'ar';
  const prefs: AiPreferences = {
    ...DEFAULT_AI_PREFERENCES,
    ...(save.aiPreferences ?? {}),
  };
  const setupQuality = computeSetupQuality(save.equipped);

  const [nav, setNav] = useState<RafeekNav>('home');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [statusInfo, setStatusInfo] = useState<AiStatusInfo>({});
  const [aiError, setAiError] = useState<{ message: string; prompt: string } | null>(null);

  // Interactive AI Tools state
  const [activeTool, setActiveTool] = useState<ToolId>('script');
  const [toolPrompt, setToolPrompt] = useState('');
  const [toolOutput, setToolOutput] = useState('');

  // Preferences form
  const [prefGenre, setPrefGenre] = useState(prefs.favoriteGenre);
  const [prefGoal, setPrefGoal] = useState<AiPreferences['setupGoal']>(prefs.setupGoal);
  const [prefStyle, setPrefStyle] = useState<AiPreferences['adviceStyle']>(prefs.adviceStyle);
  const [prefVoice, setPrefVoice] = useState(prefs.voiceEnabled);
  const [aiProvider, setAiProvider] = useState<AiProviderKind>(prefs.aiProvider ?? 'auto');
  const [aiModel, setAiModel] = useState(prefs.aiModel ?? 'qwen2.5:7b');
  const [saveMemory, setSaveMemory] = useState(prefs.saveMemory ?? true);

  const refreshStatus = async () => {
    try {
      const resp = await fetch('/api/status');
      if (resp.ok) {
        const json = (await resp.json()) as AiStatusInfo;
        setStatusInfo(json);
      }
    } catch {
      setStatusInfo({});
    }
  };

  useEffect(() => {
    void refreshStatus();
  }, []);

  const persistAiPrefs = (patch?: Partial<AiPreferences>) => {
    const next: AiPreferences = {
      favoriteGenre: prefGenre,
      setupGoal: prefGoal,
      adviceStyle: prefStyle,
      voiceEnabled: prefVoice,
      aiProvider,
      aiModel,
      saveMemory,
      ...patch,
    };
    onUpdateAiPreferences?.(next);
  };

  const hasAnyLiveProvider = Boolean(
    statusInfo.ollamaConfigured || statusInfo.opensourceApiConfigured || statusInfo.geminiConfigured,
  );

  const modelChoices = Array.from(
    [...(statusInfo.availableOpenModels ?? []), ...DEFAULT_MODEL_OPTIONS].reduce((acc, entry) => {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (!id) return acc;
      const label = typeof entry === 'string' ? entry : entry.label || id;
      if (!acc.has(id)) acc.set(id, { id, label });
      return acc;
    }, new Map<string, { id: string; label: string }>()).values(),
  );

  const speakIfEnabled = (text: string) => {
    if (!prefVoice || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.slice(0, 220));
      u.lang = isAr ? 'ar-IQ' : 'en-US';
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore speech synthesis errors in headless environments
    }
  };

  const runOfflineSimulatorReply = (text: string, baseState: AiCompanionState) => {
    let replyText = '';
    let nextEmotion: CompanionEmotion = 'happy';
    let memHint = '';
    if (text.toLowerCase().match(/gpu|pc|setup|script|title|decor|room|study|hashtag|حاسوب|كارت|سيناريو|غرفة|دراسة/)) {
      const detectedTool: ToolId | 'chat' =
        text.toLowerCase().includes('script') || text.includes('سيناريو')
          ? 'script'
          : text.toLowerCase().includes('title') || text.includes('عنوان')
            ? 'title'
            : text.toLowerCase().includes('room') || text.includes('غرفة')
              ? 'decor'
              : text.toLowerCase().includes('study') || text.includes('دراسة')
                ? 'study'
                : text.toLowerCase().includes('gpu') || text.toLowerCase().includes('pc') || text.includes('حاسوب')
                  ? 'pc'
                  : 'chat';
      replyText = generateSmartRafeekResponse({
        prompt: text,
        tool: detectedTool,
        lang,
        cash: save.cash,
        setupQuality,
        subscribers: save.channel.subscribers,
      });
      nextEmotion = 'excited';
    } else {
      const fb = generateOfflineCompanionReply(
        'Rafeek',
        companion.personality,
        text,
        lang,
        baseState.memories,
        baseState.messages.length,
        save.character.gender,
        save.character.name,
      );
      replyText = fb.reply;
      nextEmotion = fb.emotion;
      memHint = fb.memoryHint;
    }

    const compMsg: CompanionMessage = {
      id: `cmp_off_${Date.now()}`,
      sender: 'companion',
      text: replyText,
      timestamp: formatTime(save.minuteOfDay + 1),
      emotion: nextEmotion,
      source: 'offline',
      modelName: 'Offline Simulator',
    };
    const nextMemories =
      saveMemory && memHint && !baseState.memories.includes(memHint)
        ? [...baseState.memories.slice(-11), memHint]
        : baseState.memories;

    onUpdate(
      {
        ...baseState,
        emotion: nextEmotion,
        affection: Math.min(100, baseState.affection + 2),
        memories: nextMemories,
        messages: [...baseState.messages, compMsg],
      },
      2600,
    );
    speakIfEnabled(replyText);
    setAiError(null);
  };

  const sendPromptToRafeek = async (
    rawPrompt: string,
    opts?: { skipAppendPlayer?: boolean; forceOffline?: boolean },
  ) => {
    const text = rawPrompt.trim();
    if (!text || sending) return;
    setSending(true);
    setNav('chat');
    setAiError(null);

    const now = formatTime(save.minuteOfDay);
    let workingState = companion;
    if (!opts?.skipAppendPlayer) {
      const playerMsg: CompanionMessage = {
        id: `cmp_p_${Date.now()}`,
        sender: 'player',
        text,
        timestamp: now,
      };
      workingState = {
        ...companion,
        messages: [...companion.messages, playerMsg],
      };
      onUpdate(workingState);
    }

    if (opts?.forceOffline || aiProvider === 'offline') {
      runOfflineSimulatorReply(text, workingState);
      setSending(false);
      return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterName: 'Rafeek AI',
          personality: companion.personality,
          lang,
          message: text,
          memories: saveMemory ? workingState.memories : [],
          history: saveMemory ? workingState.messages.slice(-12) : [],
          provider: aiProvider,
          model: aiModel,
          role: 'Rafeek AI — intelligent PC hardware, gaming content, room design & creator advisor inside LIFE GAMER',
          playerContext: `PlayerName=${save.character.name}, Day=${save.day}, Cash=$${Math.round(save.cash)}, Subs=${save.channel.subscribers}, SetupQuality=${setupQuality}/100, Goal=${prefGoal}, Style=${prefStyle}`,
        }),
      }).finally(() => window.clearTimeout(timeoutId));

      const data = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        emotion?: CompanionEmotion;
        memoryHint?: string;
        source?: CompanionMessage['source'];
        modelName?: string;
        error?: string;
      };

      if (!resp.ok || !data.reply) {
        setAiError({
          message:
            data.error ||
            (isAr
              ? 'خادم الذكاء الاصطناعي الحر (Ollama / Open-Source / Gemini) غير متصل حالياً.'
              : 'Live AI backend (Ollama / Open-Source API / Gemini) is currently unavailable.'),
          prompt: text,
        });
        setSending(false);
        return;
      }

      const compMsg: CompanionMessage = {
        id: `cmp_a_${Date.now()}`,
        sender: 'companion',
        text: data.reply,
        timestamp: formatTime(save.minuteOfDay + 1),
        emotion: data.emotion || 'happy',
        source: data.source || 'ollama',
        modelName: data.modelName || aiModel,
      };

      const memHint = data.memoryHint || '';
      const nextMemories =
        saveMemory && memHint && !workingState.memories.includes(memHint)
          ? [...workingState.memories.slice(-11), memHint]
          : workingState.memories;

      onUpdate(
        {
          ...workingState,
          emotion: compMsg.emotion ?? 'happy',
          affection: Math.min(100, workingState.affection + 2),
          memories: nextMemories,
          messages: [...workingState.messages, compMsg],
        },
        3000,
      );
      speakIfEnabled(data.reply);
    } catch {
      setAiError({
        message: isAr
          ? 'تعذر الاتصال بخادم المحادثة. تحقق من اتصال Ollama أو اختر المحاكي المحلي أدناه.'
          : 'Network error reaching /api/ai/chat. Check Ollama/API config or run the local simulator explicitly.',
        prompt: text,
      });
    } finally {
      setSending(false);
    }
  };

  const quickHomeCards = [
    {
      title: isAr ? 'نصائح الحاسوب' : 'PC Advice',
      prompt: isAr ? 'ما هي أفضل ترقية للحاسوب بميزانيتي الحالية؟' : 'What is the best PC GPU & upgrade for my current budget?',
      color: 'from-red-700 to-rose-900',
    },
    {
      title: isAr ? 'أفكار إبداعية' : 'Video Ideas',
      prompt: isAr ? 'اقترح لي فكرة وسيناريو لفيديو ألعاب ينتشر بسرعة' : 'Give me a viral gaming video script idea',
      color: 'from-amber-600 to-orange-800',
    },
    {
      title: isAr ? 'تصميم الغرفة' : 'Room Design',
      prompt: isAr ? 'كيف أرتب غرفتي وأوزع الإضاءة والكروما؟' : 'Plan my studio room layout and RGB lighting',
      color: 'from-emerald-600 to-teal-800',
    },
    {
      title: isAr ? 'مساعدة دراسية' : 'Study Help',
      prompt: isAr ? 'ضع لي جدول دراسة وعمل لصناع المحتوى' : 'Build a focused daily schedule and study plan',
      color: 'from-zinc-700 to-neutral-900',
    },
  ];

  const aiTools: { id: ToolId; titleEn: string; titleAr: string; descEn: string; descAr: string }[] = [
    { id: 'script', titleEn: 'Script Writer', titleAr: 'كاتب السيناريو', descEn: 'Structured hook, climax & CTA scripts', descAr: 'مقدمة وجوهر وخاتمة احترافية' },
    { id: 'title', titleEn: 'Title Optimizer', titleAr: 'محسّن العناوين', descEn: 'High-CTR YouTube & TikTok headlines', descAr: 'عناوين جذابة ترفع النقرات' },
    { id: 'pc', titleEn: 'PC Recommender', titleAr: 'ترشيح قطع الحاسوب', descEn: 'Tailored to your live wallet balance', descAr: 'توصيات حسب ميزانيتك الحالية' },
    { id: 'decor', titleEn: 'Room Decor Planner', titleAr: 'مصمم الغرفة', descEn: 'Green screen, lamps & 3D layout tips', descAr: 'توزيع الإضاءة والأثاث 3D' },
    { id: 'study', titleEn: 'Study Helper', titleAr: 'مساعد الدراسة', descEn: '50/10 creator productivity blocks', descAr: 'تنظيم الوقت والتركيز اليومي' },
    { id: 'hashtags', titleEn: 'Hashtags', titleAr: 'مولد الهاشتاجات', descEn: 'Tags for TikTok & Instagram Reels', descAr: 'وسوم سريعة للتفاعل' },
  ];

  const suggestionCards = [
    { title: isAr ? 'أفكار محتوى يوتيوب مميزة' : 'High-Growth YouTube Ideas', prompt: isAr ? 'أعطني 3 أفكار يوتيوب قوية' : 'Give me 3 strong YouTube ideas', badge: 'YouTube' },
    { title: isAr ? 'نصائح لتحسين الأداء في الألعاب' : 'Boost Gaming FPS & Clarity', prompt: isAr ? 'كيف أرفع أداء الحاسوب والألعاب؟' : 'How do I optimize PC GPU & FPS settings?', badge: 'FPS' },
    { title: isAr ? 'أفضل إعدادات البث المباشر' : 'Best Stream Bitrate & Audio', prompt: isAr ? 'أفضل إعدادات للبث المباشر بدون تقطيع' : 'Best livestream bitrate, mic and facecam setup?', badge: 'LIVE' },
    { title: isAr ? 'نصائح لتزيين غرفتك بأسلوب مميز' : 'Aesthetic Gaming Room Tour', prompt: isAr ? 'اقترح ديكور وأثاث لغرفة الألعاب' : 'Design an aesthetic RGB studio room upgrade', badge: 'Room' },
    { title: isAr ? 'استراتيجية Reels و TikTok' : 'Viral Shorts Cross-Posting', prompt: isAr ? 'كيف أنمو بسرعة في تيك توك وانستغرام؟' : 'How to grow fast on TikTok and Instagram Reels?', badge: 'Social' },
    { title: isAr ? 'توازن الصحة والنوم والطاقة' : 'Creator Health & Pool Routine', prompt: isAr ? 'كيف أحافظ على الصحة والسعادة والطاقة؟' : 'Best daily routine for Health, Sleep, and Happiness?', badge: 'Needs' },
  ];

  return (
    <div className="h-full flex bg-[#08080c] text-white text-xs overflow-hidden">
      {/* Rafeek Obsidian & Crimson Sidebar */}
      <div className="w-44 shrink-0 bg-[#050508] border-r border-red-500/20 p-3 flex flex-col gap-2">
        <div className="flex items-center gap-2 px-1 pb-2 border-b border-white/10">
          <div className="w-8 h-8 rounded-xl glass-accent flex items-center justify-center text-white shadow-lg">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display font-bold text-sm text-white">Rafeek</div>
            <div className="text-[10px] text-red-400">Open AI Hub</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {([
            ['home', Home, isAr ? 'الرئيسية' : 'Home'],
            ['chat', MessageSquare, isAr ? 'المحادثة' : 'Chat'],
            ['tools', Wand2, isAr ? 'أدوات الذكاء' : 'AI Tools'],
            ['suggestions', Lightbulb, isAr ? 'اقتراحات' : 'Suggestions'],
            ['companion3d', UserCheck, isAr ? 'الرفيق 3D' : '3D Companion'],
            ['settings', Settings, isAr ? 'الإعدادات' : 'Settings'],
            ['about', Info, isAr ? 'حول التطبيق' : 'About'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setNav(id)}
              className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2 font-semibold cursor-pointer transition ${
                nav === id
                  ? 'glass-accent text-white shadow-md'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div className="px-2 py-1.5 rounded-lg bg-[#111117] border border-white/10 text-[10px] flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full shrink-0 ${hasAnyLiveProvider ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <span className="truncate text-slate-300">
            {statusInfo.ollamaConfigured
              ? `Ollama (${statusInfo.ollamaModel || 'local'})`
              : statusInfo.opensourceApiConfigured
                ? 'Open-Source LLM'
                : statusInfo.geminiConfigured
                  ? 'Gemini Live'
                  : (isAr ? 'محلي / أوفلاين' : 'Offline Ready')}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onUpdate({ ...companion, enabled: !companion.enabled })}
          className={`px-2.5 py-2 rounded-xl font-bold flex items-center justify-between cursor-pointer border ${
            companion.enabled
              ? 'bg-red-600/20 border-red-500/45 text-red-200'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}
        >
          <span>{isAr ? 'الرفيق 3D' : '3D Avatar'}</span>
          <span>{companion.enabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {nav === 'home' && (
          <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-4">
            <div className="rounded-2xl p-5 bg-gradient-to-br from-red-950/75 via-[#111117] to-[#08080c] border border-red-500/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2 max-w-md">
                <span className="px-2.5 py-0.5 rounded bg-red-600/25 text-red-200 text-[10px] font-bold">
                  LIFE GAMER · Open-Source AI Hub (Qwen / Llama / Gemma / Gemini)
                </span>
                <h2 className="font-display text-xl font-extrabold text-white">
                  {isAr ? 'مرحباً بك في رفيق AI' : 'Welcome to Rafeek AI'}
                </h2>
                <p className="text-slate-300">
                  {isAr
                    ? 'يدعم نماذج مفتوحة المصدر مجانية الرسوم عبر Ollama المحلي أو Open-Source API أو Gemini.'
                    : 'Supports zero-token-fee open-source models via self-hosted Ollama, Open-Source HF/OpenAI-compatible APIs, or Gemini.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setNav('chat')}
                    className="px-4 py-2 rounded-xl glass-accent text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" /> {isAr ? 'ابدأ المحادثة الآن' : 'Start Chat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNav('settings')}
                    className="px-3 py-2 rounded-xl glass-btn text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" /> {aiModel}
                  </button>
                </div>
              </div>
              <div className="w-20 h-20 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-300">
                <Bot className="w-10 h-10" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-sm text-white">{isAr ? 'اقتراحات سريعة' : 'Quick Suggestions'}</div>
              <div className="grid grid-cols-2 gap-3">
                {quickHomeCards.map((c) => (
                  <button
                    key={c.title}
                    type="button"
                    onClick={() => void sendPromptToRafeek(c.prompt)}
                    className={`p-4 rounded-2xl bg-gradient-to-br ${c.color} text-left text-white font-bold shadow-lg hover:opacity-95 cursor-pointer border border-white/10`}
                  >
                    <div className="text-sm">{c.title}</div>
                    <div className="text-[11px] opacity-85 font-normal mt-1 line-clamp-2">{c.prompt}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {nav === 'chat' && (
          <div className="flex-1 flex flex-col overflow-hidden" data-testid="rafeek-chat-panel">
            <div className="px-3.5 py-2 border-b border-white/10 bg-[#0d0d13] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 font-bold text-white">
                <Bot className="w-4 h-4 text-red-400" />
                <span>{isAr ? 'محادثة رفيق الذكية' : 'Rafeek AI Chat'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="AI Provider"
                  data-testid="ai-provider-select"
                  value={aiProvider}
                  onChange={(e) => {
                    const nextProv = e.target.value as AiProviderKind;
                    setAiProvider(nextProv);
                    persistAiPrefs({ aiProvider: nextProv });
                  }}
                  className="px-2 py-1 rounded-lg bg-[#16161d] border border-white/15 text-[11px] text-white"
                >
                  <option value="auto">{isAr ? 'تلقائي (Auto)' : 'Auto (Ollama→OS→Gemini)'}</option>
                  <option value="ollama">Ollama (Self-Hosted Free)</option>
                  <option value="opensource">Open-Source API</option>
                  <option value="gemini">Gemini</option>
                  <option value="offline">{isAr ? 'المحاكي المحلي' : 'Offline Simulator'}</option>
                </select>
                <select
                  aria-label="AI Model"
                  data-testid="ai-model-select"
                  value={aiModel}
                  onChange={(e) => {
                    setAiModel(e.target.value);
                    persistAiPrefs({ aiModel: e.target.value });
                  }}
                  className="px-2 py-1 rounded-lg bg-[#16161d] border border-white/15 text-[11px] text-white max-w-[140px]"
                >
                  {modelChoices.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const next = !prefVoice;
                    setPrefVoice(next);
                    persistAiPrefs({ voiceEnabled: next });
                  }}
                  className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  {prefVoice ? <Volume2 className="w-3.5 h-3.5 text-red-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAiError(null);
                    onUpdate({ ...companion, messages: [] });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-600/20 border border-red-500/40 text-red-200 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {isAr ? 'جديد' : 'New'}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-2.5">
              {companion.messages.length === 0 && (
                <div className="text-center text-slate-400 py-10 space-y-2">
                  <Sparkles className="w-7 h-7 text-red-400 mx-auto" />
                  <p>
                    {isAr
                      ? 'اسأل رفيق عن كروت الشاشة، أفكار الفيديوهات، تصميم الغرفة، أو نمو القناة!'
                      : 'Ask Rafeek about GPUs, video titles, room decor, or growing your channel!'}
                  </p>
                </div>
              )}
              {companion.messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line ${
                    m.sender === 'player'
                      ? 'ml-auto glass-accent text-white font-medium'
                      : 'mr-auto bg-[#14141c] border border-red-500/25 text-slate-100'
                  }`}
                >
                  <div>{m.text}</div>
                  <div className="text-[9px] opacity-70 mt-1 flex items-center justify-between gap-3 font-mono-num">
                    {m.sender === 'companion' && (
                      <span className={m.source === 'offline' ? 'text-amber-300' : 'text-emerald-300'}>
                        {m.source === 'offline'
                          ? (isAr ? 'المحاكي المحلي' : 'Offline Simulator')
                          : `${m.modelName || m.source || 'Live AI'}`}
                      </span>
                    )}
                    <span>{m.timestamp}</span>
                  </div>
                </div>
              ))}

              {sending && (
                <div
                  data-testid="rafeek-thinking-indicator"
                  className="mr-auto max-w-[75%] rounded-2xl px-3.5 py-2.5 bg-[#14141c] border border-red-500/35 text-red-200 flex items-center gap-2"
                >
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span>{isAr ? 'رفيق يفكر...' : 'Thinking...'}</span>
                </div>
              )}

              {aiError && (
                <div
                  data-testid="rafeek-ai-error-banner"
                  className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/45 text-amber-100 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold">{isAr ? 'تعذر الوصول للذكاء المباشر' : 'Live AI Provider Unavailable'}</div>
                      <div className="text-[11px] text-amber-200/90">{aiError.message}</div>
                      {statusInfo.hostingCostNote && (
                        <div className="text-[10px] text-amber-200/75">{statusInfo.hostingCostNote}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void sendPromptToRafeek(aiError.prompt, { skipAppendPlayer: true })}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> {isAr ? 'إعادة المحاولة' : 'Retry'}
                    </button>
                    <button
                      type="button"
                      data-testid="use-offline-simulator-btn"
                      onClick={() => runOfflineSimulatorReply(aiError.prompt, companion)}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
                    >
                      {isAr ? 'استخدام المحاكي المحلي' : 'Use Offline Simulator'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = draft;
                setDraft('');
                void sendPromptToRafeek(text);
              }}
              className="p-3 border-t border-white/10 bg-[#0d0d13] flex gap-2 shrink-0"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={isAr ? 'اكتب رسالتك إلى رفيق...' : 'Ask Rafeek anything...'}
                className="flex-1 px-3 py-2 rounded-xl bg-[#07070b] border border-white/15 text-white outline-none focus:border-red-500"
              />
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-2 rounded-xl glass-accent disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> {sending ? '...' : (isAr ? 'إرسال' : 'Send')}
              </button>
            </form>
          </div>
        )}

        {nav === 'tools' && (
          <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-4">
            <h2 className="font-display font-bold text-base text-white">{isAr ? 'أدوات الذكاء الاصطناعي' : 'Rafeek AI Tools'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {aiTools.map((tl) => (
                <button
                  key={tl.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tl.id);
                    const res = generateSmartRafeekResponse({
                      prompt: toolPrompt,
                      tool: tl.id,
                      lang,
                      cash: save.cash,
                      setupQuality,
                      subscribers: save.channel.subscribers,
                    });
                    setToolOutput(res);
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                    activeTool === tl.id
                      ? 'bg-red-600/20 border-red-500 text-white'
                      : 'bg-[#121218] border-white/10 text-slate-300 hover:border-red-500/40'
                  }`}
                >
                  <div className="font-bold text-white flex items-center gap-1.5">
                    {tl.id === 'pc' ? <Cpu className="w-3.5 h-3.5 text-red-400" /> : tl.id === 'hashtags' ? <Hash className="w-3.5 h-3.5 text-pink-400" /> : <Wand2 className="w-3.5 h-3.5 text-red-400" />}
                    <span>{isAr ? tl.titleAr : tl.titleEn}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">{isAr ? tl.descAr : tl.descEn}</div>
                </button>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-[#121218] border border-red-500/25 space-y-3">
              <div className="flex gap-2">
                <input
                  value={toolPrompt}
                  onChange={(e) => setToolPrompt(e.target.value)}
                  placeholder={isAr ? 'أدخل الموضوع أو اسم اللعبة...' : 'Enter video topic, game, or room goal...'}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#07070b] border border-white/15 text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setToolOutput(
                      generateSmartRafeekResponse({
                        prompt: toolPrompt,
                        tool: activeTool,
                        lang,
                        cash: save.cash,
                        setupQuality,
                        subscribers: save.channel.subscribers,
                      }),
                    )
                  }
                  className="px-4 py-2 rounded-xl glass-accent text-white font-bold cursor-pointer"
                >
                  {isAr ? 'توليد محلي' : 'Instant Local'}
                </button>
                <button
                  type="button"
                  onClick={() => void sendPromptToRafeek(`[${activeTool}] ${toolPrompt || 'Give me advice for my channel'}`)}
                  className="px-3 py-2 rounded-xl glass-btn text-white font-semibold cursor-pointer"
                >
                  {isAr ? 'اسأل المحادثة' : 'Ask Live AI'}
                </button>
              </div>
              {toolOutput && (
                <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-slate-100 whitespace-pre-line leading-relaxed">
                  {toolOutput}
                </div>
              )}
            </div>
          </div>
        )}

        {nav === 'suggestions' && (
          <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-3">
            <h2 className="font-display font-bold text-base text-white">{isAr ? 'اقتراحات مخصصة لك' : 'Personalized Creator Suggestions'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {suggestionCards.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => void sendPromptToRafeek(s.prompt)}
                  className="p-3.5 rounded-2xl bg-[#121218] hover:bg-[#191922] border border-white/10 hover:border-red-500/50 text-left space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{s.title}</span>
                    <span className="px-2 py-0.5 rounded bg-red-600/25 text-red-200 text-[10px] font-bold">{s.badge}</span>
                  </div>
                  <div className="text-slate-400 text-[11px]">{s.prompt}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {nav === 'companion3d' && (
          <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-4 max-w-2xl">
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-base text-white flex items-center gap-2">
                <Heart className="w-4 h-4 text-red-400" /> {isAr ? 'تخصيص الرفيق 3D والأصدقاء' : '3D Companion & AI Friends'}
              </div>
              <button
                type="button"
                onClick={() => onUpdate({ ...companion, enabled: !companion.enabled })}
                className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${companion.enabled ? 'glass-accent text-white' : 'bg-white/10 text-slate-300'}`}
              >
                {companion.enabled ? (isAr ? 'مفعل في الشقة' : 'Active in 3D World') : (isAr ? 'تفعيل في 3D' : 'Spawn in 3D')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'الاسم' : 'Name'}</span>
                <input value={companion.name} onChange={(e) => onUpdate({ ...companion, name: e.target.value.slice(0, 18) })} className="px-3 py-2 rounded-lg bg-[#121218] border border-white/10 text-white" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'الشخصية' : 'Personality'}</span>
                <select value={companion.personality} onChange={(e) => onUpdate({ ...companion, personality: e.target.value as CompanionPersonality })} className="px-3 py-2 rounded-lg bg-[#121218] border border-white/10 text-white capitalize">
                  {(['sweet', 'playful', 'gamer', 'supportive', 'witty'] as CompanionPersonality[]).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'الشعر' : 'Hair Style'}</span>
                <select value={companion.hairStyle} onChange={(e) => onUpdate({ ...companion, hairStyle: e.target.value as AiCompanionState['hairStyle'] })} className="px-3 py-2 rounded-lg bg-[#121218] border border-white/10 text-white capitalize">
                  {(['long', 'bob', 'ponytail', 'wavy'] as const).map((hs) => <option key={hs} value={hs}>{hs}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'الملابس' : 'Outfit'}</span>
                <select value={companion.outfit} onChange={(e) => onUpdate({ ...companion, outfit: e.target.value as AiCompanionState['outfit'] })} className="px-3 py-2 rounded-lg bg-[#121218] border border-white/10 text-white capitalize">
                  {(['hoodie', 'jacket', 'sweater', 'casual'] as const).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-slate-400">{isAr ? 'لون الشعر / البشرة / الملابس' : 'Hair · Skin · Outfit Colors'}</div>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((c) => <button key={c} type="button" onClick={() => onUpdate({ ...companion, hairColor: c })} className={`w-6 h-6 rounded-full border-2 cursor-pointer ${companion.hairColor === c ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />)}
                <span className="w-px bg-white/15 mx-1" />
                {SKIN_COLORS.map((c) => <button key={c} type="button" onClick={() => onUpdate({ ...companion, skinColor: c })} className={`w-6 h-6 rounded-full border-2 cursor-pointer ${companion.skinColor === c ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />)}
                <span className="w-px bg-white/15 mx-1" />
                {OUTFIT_COLORS.map((c) => <button key={c} type="button" onClick={() => onUpdate({ ...companion, outfitColor: c })} className={`w-6 h-6 rounded-full border-2 cursor-pointer ${companion.outfitColor === c ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />)}
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={companion.followPlayer} onChange={(e) => onUpdate({ ...companion, followPlayer: e.target.checked })} className="accent-red-500" />
              <span>{isAr ? 'مرافقة اللاعب في الشقة والمدينة' : 'Follow player around apartment & city'}</span>
            </label>

            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="font-bold text-red-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4" /> {isAr ? 'الأصدقاء والذكريات' : 'AI Friends & Memories'} ({companion.memories.length})
              </div>
              {(save.aiFriendsState ?? []).map((fr) => (
                <div key={fr.id} className="p-2.5 rounded-xl bg-[#121218] border border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white">{isAr ? fr.nameAr : fr.name}</div>
                    <div className="text-[10px] text-slate-400">{isAr ? fr.roleAr : fr.role} · {isAr ? fr.scheduleNoteAr : fr.scheduleNote}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {nav === 'settings' && (
          <div className="flex-1 overflow-y-auto os-scroll p-4 max-w-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-white">{isAr ? 'إعدادات محرك الذكاء الحر' : 'Open-Source AI Engine & Preferences'}</h2>
              <button
                type="button"
                onClick={() => void refreshStatus()}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <Wifi className="w-3.5 h-3.5 text-red-400" /> {isAr ? 'فحص الاتصال' : 'Check Status'}
              </button>
            </div>

            <div className="rounded-xl bg-[#121218] border border-white/10 p-3 grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-black/40 border border-white/5">
                <div className="text-slate-400">Ollama</div>
                <div className={statusInfo.ollamaConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300 font-semibold'}>
                  {statusInfo.ollamaConfigured ? 'Connected' : 'Not Configured'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-black/40 border border-white/5">
                <div className="text-slate-400">Open-Source API</div>
                <div className={statusInfo.opensourceApiConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300 font-semibold'}>
                  {statusInfo.opensourceApiConfigured ? 'Connected' : 'Not Configured'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-black/40 border border-white/5">
                <div className="text-slate-400">Gemini</div>
                <div className={statusInfo.geminiConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300 font-semibold'}>
                  {statusInfo.geminiConfigured ? 'Connected' : 'Not Configured'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/10 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'المزود (Provider)' : 'AI Provider'}</span>
                  <select value={aiProvider} onChange={(e) => setAiProvider(e.target.value as AiProviderKind)} className="px-3 py-2 rounded-lg bg-[#07070b] border border-white/15 text-white">
                    <option value="auto">Auto (Ollama → Open-Source → Gemini)</option>
                    <option value="ollama">Ollama (Self-Hosted Local)</option>
                    <option value="opensource">Open-Source Endpoint</option>
                    <option value="gemini">Gemini</option>
                    <option value="offline">Offline Simulator</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-400">{isAr ? 'النموذج (Model)' : 'Open-Source Model'}</span>
                  <select value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="px-3 py-2 rounded-lg bg-[#07070b] border border-white/15 text-white">
                    {modelChoices.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'هدف القناة الرئيسي' : 'Primary Creator Goal'}</span>
                <select value={prefGoal} onChange={(e) => setPrefGoal(e.target.value as AiPreferences['setupGoal'])} className="px-3 py-2 rounded-lg bg-[#07070b] border border-white/15 text-white">
                  <option value="streaming">{isAr ? 'البث المباشر' : 'Livestreaming'}</option>
                  <option value="esports">{isAr ? 'البطولات والألعاب التنافسية' : 'Competitive Esports'}</option>
                  <option value="editing">{isAr ? 'المونتاج والأفلام' : 'Pro Video Editing'}</option>
                  <option value="casual">{isAr ? 'حياة يومية وممتعة' : 'Casual Creator Life'}</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'أسلوب الإجابات' : 'Advice Style'}</span>
                <select value={prefStyle} onChange={(e) => setPrefStyle(e.target.value as AiPreferences['adviceStyle'])} className="px-3 py-2 rounded-lg bg-[#07070b] border border-white/15 text-white">
                  <option value="motivating">{isAr ? 'مشجع ومحفز' : 'Motivating'}</option>
                  <option value="concise">{isAr ? 'مختصر ومباشر' : 'Concise'}</option>
                  <option value="detailed">{isAr ? 'مفصل وتقني' : 'Detailed Technical'}</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-400">{isAr ? 'نوع الألعاب المفضل' : 'Favorite Game Genre'}</span>
                <input value={prefGenre} onChange={(e) => setPrefGenre(e.target.value)} className="px-3 py-2 rounded-lg bg-[#07070b] border border-white/15 text-white" />
              </label>
              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span>{isAr ? 'حفظ سياق المحادثة والذاكرة' : 'Save Conversation Memory & Context'}</span>
                <input type="checkbox" checked={saveMemory} onChange={(e) => setSaveMemory(e.target.checked)} className="accent-red-500" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'قراءة الردود بالصوت' : 'Voice Readout (TTS)'}</span>
                <input type="checkbox" checked={prefVoice} onChange={(e) => setPrefVoice(e.target.checked)} className="accent-red-500" />
              </label>
              <button
                type="button"
                onClick={() => persistAiPrefs()}
                className="w-full py-2.5 rounded-xl glass-accent text-white font-bold cursor-pointer"
              >
                {isAr ? 'حفظ الإعدادات' : 'Save Preferences'}
              </button>
            </div>
          </div>
        )}

        {nav === 'about' && (
          <div className="flex-1 overflow-y-auto os-scroll p-6 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-16 h-16 rounded-2xl glass-accent flex items-center justify-center text-white shadow-xl">
              <Bot className="w-8 h-8" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">Rafeek AI</h2>
            <div className="text-red-400 font-mono-num">Open-Source AI Integration v2.0</div>
            <p className="max-w-md text-slate-300 leading-relaxed">
              {isAr
                ? 'رفيق يدعم نماذج الذكاء الاصطناعي مفتوحة المصدر (Qwen 2.5, Llama 3.2, Gemma 2) عبر Ollama أو نقاط API متوافقة مع OpenAI. رسوم الرموز $0 عبر الاستضافة الذاتية (مع مراعاة تكلفة جهازك أو الخادم المستضاف).'
                : 'Rafeek supports open-source LLMs (Qwen 2.5, Llama 3.2, Gemma 2) via local/self-hosted Ollama or OpenAI-compatible open-source endpoints with $0 API token fees (hardware/VPS hosting costs apply when self-hosting).'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
