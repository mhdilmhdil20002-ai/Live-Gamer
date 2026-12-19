import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || '').trim().replace(/\/+$/, '');
const OLLAMA_DEFAULT_MODEL = (process.env.OLLAMA_MODEL || 'qwen2.5:7b').trim();
const OPENAI_COMPAT_BASE_URL = (process.env.OPENAI_COMPAT_BASE_URL || '').trim().replace(/\/+$/, '');
const OPENAI_COMPAT_API_KEY = (process.env.OPENAI_COMPAT_API_KEY || '').trim();
const OPENAI_COMPAT_DEFAULT_MODEL = (process.env.OPENAI_COMPAT_MODEL || 'Qwen/Qwen2.5-7B-Instruct').trim();

const aiClient = GEMINI_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const RAW_YOUTUBE_WHITELIST = [
  { videoId: 'e5Sm9i4VnT0', shareUrl: 'https://youtu.be/e5Sm9i4VnT0', fallbackTitle: 'YouTube Video #1 (e5Sm9i4VnT0)', collection: 'user_10' as const },
  { videoId: 'd-RtBbS3MQ0', shareUrl: 'https://youtu.be/d-RtBbS3MQ0', fallbackTitle: 'YouTube Video #2 (d-RtBbS3MQ0)', collection: 'user_10' as const },
  { videoId: 'BOvF9w5W47U', shareUrl: 'https://youtu.be/BOvF9w5W47U', fallbackTitle: 'YouTube Video #3 (BOvF9w5W47U)', collection: 'user_10' as const },
  { videoId: 'WEAbp4m7Q3o', shareUrl: 'https://youtu.be/WEAbp4m7Q3o', fallbackTitle: 'YouTube Video #4 (WEAbp4m7Q3o)', collection: 'user_10' as const },
  { videoId: 'OncrTaLfqpg', shareUrl: 'https://youtu.be/OncrTaLfqpg', fallbackTitle: 'YouTube Video #5 (OncrTaLfqpg)', collection: 'user_10' as const },
  { videoId: 'ub6jcubUJYE', shareUrl: 'https://youtu.be/ub6jcubUJYE', fallbackTitle: 'YouTube Video #6 (ub6jcubUJYE)', collection: 'user_10' as const },
  { videoId: '0uAa1zGJ7T4', shareUrl: 'https://youtu.be/0uAa1zGJ7T4', fallbackTitle: 'YouTube Video #7 (0uAa1zGJ7T4)', collection: 'user_10' as const },
  { videoId: 'ojF_0_exBAI', shareUrl: 'https://youtu.be/ojF_0_exBAI', fallbackTitle: 'YouTube Video #8 (ojF_0_exBAI)', collection: 'user_10' as const },
  { videoId: 'ltnBAwefvXI', shareUrl: 'https://youtu.be/ltnBAwefvXI', fallbackTitle: 'YouTube Video #9 (ltnBAwefvXI)', collection: 'user_10' as const },
  { videoId: 'oePg-W2XILg', shareUrl: 'https://youtu.be/oePg-W2XILg', fallbackTitle: 'YouTube Video #10 (oePg-W2XILg)', collection: 'user_10' as const },
  { videoId: '5K7MA_VSqa0', shareUrl: 'https://youtu.be/5K7MA_VSqa0?si=WfFtJB5-19gwSsqJ', fallbackTitle: 'Featured Creator Stream #1', collection: 'curated_4' as const },
  { videoId: 'du35irXFKFo', shareUrl: 'https://youtu.be/du35irXFKFo?si=pyFJ2QfeUZK7OfZP', fallbackTitle: 'Featured Creator Stream #2', collection: 'curated_4' as const },
  { videoId: 'SzvZgcTqGq8', shareUrl: 'https://youtu.be/SzvZgcTqGq8?si=enUbMXLWImjA7u7Y', fallbackTitle: 'Featured Creator Stream #3', collection: 'curated_4' as const },
  { videoId: 'CM-Gx4VRALU', shareUrl: 'https://youtu.be/CM-Gx4VRALU?si=SDff7RLMYiHuEevd', fallbackTitle: 'Featured Creator Stream #4', collection: 'curated_4' as const },
];

const seenYtIds = new Set<string>();
const APPROVED_YOUTUBE_WHITELIST = RAW_YOUTUBE_WHITELIST.filter((item) => {
  if (seenYtIds.has(item.videoId)) return false;
  seenYtIds.add(item.videoId);
  return true;
});

function formatDurationLabel(totalSeconds?: number): string | undefined {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds <= 0) return undefined;
  const sec = Math.floor(totalSeconds);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

function parseIsoDurationSec(iso: string): number | undefined {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return undefined;
  const total = (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
  return total > 0 ? total : undefined;
}

type CachedYtCatalog = {
  expiresAt: number;
  videos: {
    videoId: string;
    shareUrl: string;
    embedUrl: string;
    watchUrl: string;
    title: string;
    authorName: string;
    thumbnail: string;
    durationSec?: number;
    durationLabel?: string;
    collection: 'user_10' | 'curated_4';
    isApprovedOfficial: true;
  }[];
};

let ytCatalogCache: CachedYtCatalog | null = null;

const ALLOWED_OEMBED_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'm.youtube.com',
  'www.tiktok.com',
  'tiktok.com',
  'vm.tiktok.com',
]);

function isSafeHttpBaseUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseJsonObjectFromText(raw: string): { reply?: string; emotion?: string; memory?: string } | null {
  const clean = raw.trim();
  if (!clean) return null;
  try {
    return JSON.parse(clean) as { reply?: string; emotion?: string; memory?: string };
  } catch {
    const start = clean.indexOf('{');
    const end = clean.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(clean.slice(start, end + 1)) as { reply?: string; emotion?: string; memory?: string };
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callOllamaChat(params: {
  model: string;
  systemInstruction: string;
  history: { sender?: string; text?: string }[];
  message: string;
  characterName: string;
}): Promise<{ reply: string; emotion: string; memoryHint: string; modelName: string }> {
  if (!isSafeHttpBaseUrl(OLLAMA_BASE_URL)) {
    throw new Error('OLLAMA_BASE_URL is not configured');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const msgs = [
      { role: 'system', content: params.systemInstruction },
      ...params.history.slice(-10).map((h) => ({
        role: h.sender === 'player' ? 'user' : 'assistant',
        content: String(h.text || '').slice(0, 260),
      })),
      { role: 'user', content: params.message },
    ];
    const resp = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.model || OLLAMA_DEFAULT_MODEL,
        messages: msgs,
        stream: false,
        format: 'json',
        options: { temperature: 0.72, num_predict: 260 },
      }),
    });
    if (!resp.ok) throw new Error(`Ollama HTTP ${resp.status}`);
    const data = (await resp.json()) as { message?: { content?: string }; model?: string };
    const raw = (data.message?.content || '').trim();
    const parsed = parseJsonObjectFromText(raw);
    return {
      reply: (parsed?.reply || raw || '').trim(),
      emotion: parsed?.emotion || 'happy',
      memoryHint: parsed?.memory ? String(parsed.memory).slice(0, 120) : '',
      modelName: data.model || params.model || OLLAMA_DEFAULT_MODEL,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiCompatChat(params: {
  model: string;
  systemInstruction: string;
  history: { sender?: string; text?: string }[];
  message: string;
}): Promise<{ reply: string; emotion: string; memoryHint: string; modelName: string }> {
  if (!isSafeHttpBaseUrl(OPENAI_COMPAT_BASE_URL) || !OPENAI_COMPAT_API_KEY) {
    throw new Error('OPENAI_COMPAT_BASE_URL or OPENAI_COMPAT_API_KEY is not configured');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const msgs = [
      { role: 'system', content: params.systemInstruction },
      ...params.history.slice(-10).map((h) => ({
        role: h.sender === 'player' ? 'user' : 'assistant',
        content: String(h.text || '').slice(0, 260),
      })),
      { role: 'user', content: params.message },
    ];
    const resp = await fetch(`${OPENAI_COMPAT_BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_COMPAT_API_KEY}`,
      },
      body: JSON.stringify({
        model: params.model || OPENAI_COMPAT_DEFAULT_MODEL,
        messages: msgs,
        temperature: 0.72,
        max_tokens: 260,
      }),
    });
    if (!resp.ok) throw new Error(`Open-Source API HTTP ${resp.status}`);
    const data = (await resp.json()) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
    };
    const raw = (data.choices?.[0]?.message?.content || '').trim();
    const parsed = parseJsonObjectFromText(raw);
    return {
      reply: (parsed?.reply || raw || '').trim(),
      emotion: parsed?.emotion || 'happy',
      memoryHint: parsed?.memory ? String(parsed.memory).slice(0, 120) : '',
      modelName: data.model || params.model || OPENAI_COMPAT_DEFAULT_MODEL,
    };
  } finally {
    clearTimeout(timer);
  }
}

function mapOpenSourceModelName(requestedModel: string, target: 'ollama' | 'opensource'): string {
  const clean = requestedModel.trim();
  if (target === 'ollama') {
    if (/qwen/i.test(clean)) return 'qwen2.5:7b';
    if (/llama/i.test(clean)) return 'llama3.2:3b';
    if (/gemma/i.test(clean)) return 'gemma2:9b';
    return OLLAMA_DEFAULT_MODEL;
  }
  if (/qwen/i.test(clean)) return 'Qwen/Qwen2.5-7B-Instruct';
  if (/llama/i.test(clean)) return 'meta-llama/Llama-3.2-3B-Instruct';
  if (/gemma/i.test(clean)) return 'google/gemma-2-9b-it';
  return OPENAI_COMPAT_DEFAULT_MODEL;
}

app.get('/api/status', (_req, res) => {
  const ollamaConfigured = isSafeHttpBaseUrl(OLLAMA_BASE_URL);
  const opensourceApiConfigured = isSafeHttpBaseUrl(OPENAI_COMPAT_BASE_URL) && Boolean(OPENAI_COMPAT_API_KEY);
  res.json({
    geminiConfigured: Boolean(aiClient),
    ollamaConfigured,
    ollamaModel: OLLAMA_DEFAULT_MODEL,
    opensourceApiConfigured,
    opensourceModel: OPENAI_COMPAT_DEFAULT_MODEL,
    availableOpenModels: [
      { id: 'qwen2.5:7b', label: 'Qwen 2.5 (7B)', family: 'Qwen2.5', provider: 'ollama' },
      { id: 'llama3.2:3b', label: 'Llama 3.2 (3B)', family: 'Llama3', provider: 'ollama' },
      { id: 'gemma2:9b', label: 'Gemma 2 (9B)', family: 'Gemma', provider: 'ollama' },
      { id: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen 2.5 Instruct (API)', family: 'Qwen2.5', provider: 'opensource' },
      { id: 'meta-llama/Llama-3.2-3B-Instruct', label: 'Llama 3.2 Instruct (API)', family: 'Llama3', provider: 'opensource' },
      { id: 'google/gemma-2-9b-it', label: 'Gemma 2 IT (API)', family: 'Gemma', provider: 'opensource' },
    ],
    hostingCostNote:
      'Self-hosted open models (Ollama) have $0 token/API fees on your own GPU/CPU hardware; cloud/VPS hosting or third-party endpoints may carry hardware or electricity costs.',
    liveWebEnabled: true,
    youtubeOEmbed: true,
    approvedYouTubeCount: APPROVED_YOUTUBE_WHITELIST.length,
    tiktokOEmbed: true,
    snapchatMode: 'share_and_preview',
  });
});

// Multi-provider AI proxy: supports Ollama (Qwen2.5/Llama3.2/Gemma2), OpenAI-compatible open-source endpoints, and Gemini.
// Never fabricates a cloud/LLM reply when no backend provider responds.
app.post('/api/ai/chat', async (req, res) => {
  const {
    characterName = 'Rafeek',
    personality = 'supportive',
    lang = 'en',
    message = '',
    memories = [],
    history = [],
    role = 'friend',
    playerContext = '',
    provider = 'auto',
    model = '',
  } = req.body ?? {};

  const trimmed = String(message || '').trim().slice(0, 800);
  if (!trimmed) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const isAr = lang === 'ar';
  const safeMemories = Array.isArray(memories) ? memories.slice(-8).map((m) => String(m).slice(0, 140)) : [];
  const safeHistoryArray = Array.isArray(history) ? history.slice(-10) : [];
  const safeHistoryText = safeHistoryArray
    .map((h: { sender?: string; text?: string }) => `${h.sender === 'player' ? 'Player' : characterName}: ${String(h.text || '').slice(0, 220)}`)
    .join('\n');

  const systemInstruction = isAr
    ? `أنت شخصية مساعدة وصديق ذكي داخل لعبة محاكاة يوتيوبر LIFE GAMER اسمك "${characterName}". الدور: ${role}. الشخصية: ${personality}.
أجب باللغة العربية فقط بشكل طبيعي وإنساني ومفيد (1-4 جمل)، وتذكر السياق وتجنب الردود المكررة.
سياق اللاعب الحالي: ${String(playerContext || '').slice(0, 260)}.
الذكريات: ${safeMemories.join(' | ') || 'لا توجد بعد'}.
أعد النتيجة كـ JSON بالصيغة: {"reply":"...","emotion":"happy|excited|shy|supportive|funny|curious|calm","memory":"ذكرى قصيرة اختيارية أو نص فارغ"}`
    : `You are an expressive AI character inside the 3D YouTuber Life Simulator LIFE GAMER named "${characterName}". Role: ${role}. Personality: ${personality}.
Reply strictly in natural English (1-4 concise sentences), reacting uniquely to the player's latest message, tone, and history without repetition.
Current player context: ${String(playerContext || '').slice(0, 260)}.
Memories: ${safeMemories.join(' | ') || 'none yet'}.
Return valid JSON matching: {"reply":"...","emotion":"happy|excited|shy|supportive|funny|curious|calm","memory":"optional short memory or empty string"}`;

  const reqProvider = String(provider || 'auto');
  const reqModel = String(model || '');
  const order: ('ollama' | 'opensource' | 'gemini')[] =
    reqProvider === 'ollama'
      ? ['ollama']
      : reqProvider === 'opensource'
        ? ['opensource']
        : reqProvider === 'gemini'
          ? ['gemini']
          : ['ollama', 'opensource', 'gemini'];

  let lastError = 'No AI backend provider is currently configured or reachable.';

  for (const candidate of order) {
    if (candidate === 'ollama' && isSafeHttpBaseUrl(OLLAMA_BASE_URL)) {
      try {
        const result = await callOllamaChat({
          model: mapOpenSourceModelName(reqModel, 'ollama'),
          systemInstruction,
          history: safeHistoryArray,
          message: trimmed,
          characterName: String(characterName),
        });
        if (result.reply) {
          res.json({ ...result, source: 'ollama' });
          return;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Ollama error';
      }
    }

    if (candidate === 'opensource' && isSafeHttpBaseUrl(OPENAI_COMPAT_BASE_URL) && OPENAI_COMPAT_API_KEY) {
      try {
        const result = await callOpenAiCompatChat({
          model: mapOpenSourceModelName(reqModel, 'opensource'),
          systemInstruction,
          history: safeHistoryArray,
          message: trimmed,
        });
        if (result.reply) {
          res.json({ ...result, source: 'opensource_api' });
          return;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Open-source API error';
      }
    }

    if (candidate === 'gemini' && aiClient) {
      try {
        const inputText = safeHistoryText
          ? `Recent conversation:\n${safeHistoryText}\nPlayer just said: ${trimmed}`
          : `Player says: ${trimmed}`;
        const interaction = await withTimeout(
          aiClient.interactions.create({
            model: 'gemini-4-hydrogen',
            input: inputText,
            system_instruction: systemInstruction,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  reply: { type: 'string' },
                  emotion: { type: 'string' },
                  memory: { type: 'string' },
                },
                required: ['reply', 'emotion'],
              },
            },
            generation_config: { thinking_level: 'low' },
          }),
          9000,
          'Gemini chat',
        );
        const raw = (interaction.output_text || '').trim();
        const parsed = parseJsonObjectFromText(raw) ?? {};
        res.json({
          reply: parsed.reply || raw || (isAr ? 'أهلاً! كيف أقدر أساعدك الآن؟' : 'Hey! How can I help with your studio today?'),
          emotion: parsed.emotion || 'happy',
          memoryHint: parsed.memory ? String(parsed.memory).slice(0, 120) : '',
          source: 'gemini',
          modelName: 'gemini-4-hydrogen',
        });
        return;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Gemini error';
      }
    }
  }

  res.status(503).json({
    error: isAr
      ? `خدمة الذكاء الاصطناعي المتصلة غير متوفرة حالياً (${lastError}).`
      : `Connected AI engine is currently unavailable (${lastError}).`,
    source: 'unavailable',
    fallbackAllowed: true,
    hostingCostNote: 'Configure OLLAMA_BASE_URL (self-hosted open models), OPENAI_COMPAT_* or GEMINI_API_KEY in server env.',
  });
});

// Context-aware reply endpoint for Friends DMs, Group Chats, Instagram DMs, and TikTok comments
app.post('/api/ai/social-reply', async (req, res) => {
  const {
    senderName = 'AliPlays',
    platform = 'friends',
    lang = 'en',
    message = '',
    history = [],
    playerName = 'Creator',
    subscribers = 12,
  } = req.body ?? {};

  const trimmed = String(message || '').trim().slice(0, 600);
  if (!trimmed) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const isAr = lang === 'ar';
  const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
  const sys = isAr
    ? `أنت "${senderName}" على منصة ${platform} داخل لعبة LIFE GAMER. رد باللغة العربية بلهجة شبابية محترمة (جملة إلى جملتين) على رسالة "${playerName}" (${subscribers} مشترك) مع مراعاة سياق الرسالة المحددة بدون تكرار. أعد JSON {"reply":"..."}`
    : `You are "${senderName}" on ${platform} inside LIFE GAMER. Reply naturally in English (1-2 concise sentences) directly addressing "${playerName}" (${subscribers} subs) and the exact message sent. Return JSON {"reply":"..."}`;

  if (isSafeHttpBaseUrl(OLLAMA_BASE_URL)) {
    try {
      const r = await callOllamaChat({
        model: OLLAMA_DEFAULT_MODEL,
        systemInstruction: sys,
        history: safeHistory,
        message: trimmed,
        characterName: String(senderName),
      });
      if (r.reply) {
        res.json({ reply: r.reply, source: 'ollama', modelName: r.modelName });
        return;
      }
    } catch {
      // try next configured provider
    }
  }

  if (isSafeHttpBaseUrl(OPENAI_COMPAT_BASE_URL) && OPENAI_COMPAT_API_KEY) {
    try {
      const r = await callOpenAiCompatChat({
        model: OPENAI_COMPAT_DEFAULT_MODEL,
        systemInstruction: sys,
        history: safeHistory,
        message: trimmed,
      });
      if (r.reply) {
        res.json({ reply: r.reply, source: 'opensource_api', modelName: r.modelName });
        return;
      }
    } catch {
      // try next configured provider
    }
  }

  if (aiClient) {
    try {
      const interaction = await withTimeout(
        aiClient.interactions.create({
          model: 'gemini-4-hydrogen',
          input: `Message from ${playerName}: ${trimmed}`,
          system_instruction: sys,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: { type: 'object', properties: { reply: { type: 'string' } }, required: ['reply'] },
          },
          generation_config: { thinking_level: 'low' },
        }),
        4000,
        'Gemini social reply',
      );
      const parsed = parseJsonObjectFromText(interaction.output_text || '');
      if (parsed?.reply) {
        res.json({ reply: parsed.reply, source: 'gemini', modelName: 'gemini-4-hydrogen' });
        return;
      }
    } catch {
      // fall through to 503
    }
  }

  res.status(503).json({
    error: 'No live AI provider reachable for social reply.',
    source: 'unavailable',
    fallbackAllowed: true,
  });
});

// Approved YouTube catalog proxy using official YouTube oEmbed metadata + duration parsing
app.get('/api/youtube/approved', async (_req, res) => {
  if (ytCatalogCache && ytCatalogCache.expiresAt > Date.now()) {
    res.json({ source: 'approved_whitelist_cached', videos: ytCatalogCache.videos });
    return;
  }

  const videos = await Promise.all(
    APPROVED_YOUTUBE_WHITELIST.map(async (item) => {
      const watchUrl = `https://www.youtube.com/watch?v=${item.videoId}`;
      const embedUrl = `https://www.youtube.com/embed/${item.videoId}?autoplay=1&rel=0&enablejsapi=1`;
      const thumbnail = `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`;
      let title: string = item.fallbackTitle;
      let authorName = 'YouTube';
      let resolvedThumb = thumbnail;
      let durationSec: number | undefined;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const resp = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
          { signal: controller.signal },
        );
        clearTimeout(timer);
        if (resp.ok) {
          const meta = (await resp.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
          if (meta.title) title = meta.title;
          if (meta.author_name) authorName = meta.author_name;
          if (meta.thumbnail_url) resolvedThumb = meta.thumbnail_url;
        }
      } catch {
        // Keep static fallback metadata if offline
      }

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2800);
        const watchResp = await fetch(watchUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LifeGamerBot/1.0)' },
        });
        clearTimeout(timer);
        if (watchResp.ok) {
          const html = await watchResp.text();
          const lenMatch = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
          if (lenMatch) {
            durationSec = Number(lenMatch[1]);
          } else {
            const isoMatch = html.match(/itemprop="duration"\s+content="(PT[^"]+)"/i);
            if (isoMatch) durationSec = parseIsoDurationSec(isoMatch[1]);
          }
          if (title === item.fallbackTitle) {
            const ogTitle = html.match(/<meta property="og:title" content="([^"]+)"/i);
            if (ogTitle?.[1]) title = ogTitle[1];
          }
        }
      } catch {
        // Duration stays optional when network/page scrape is blocked
      }

      return {
        videoId: item.videoId,
        shareUrl: item.shareUrl,
        embedUrl,
        watchUrl,
        title,
        authorName,
        thumbnail: resolvedThumb,
        durationSec,
        durationLabel: formatDurationLabel(durationSec),
        collection: item.collection,
        isApprovedOfficial: true as const,
      };
    }),
  );

  ytCatalogCache = {
    expiresAt: Date.now() + 15 * 60 * 1000,
    videos,
  };
  res.json({ source: 'approved_whitelist', videos });
});

// Live Google-style web & image search backed by public Wikipedia API (no API key needed)
app.get('/api/web/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const lang = req.query.lang === 'ar' ? 'ar' : 'en';
  const type = req.query.type === 'images' ? 'images' : 'web';
  if (!q) {
    res.json({ query: '', source: 'live_web', results: [] });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const host = lang === 'ar' ? 'ar.wikipedia.org' : 'en.wikipedia.org';
    const url =
      `https://${host}/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}` +
      `&gsrlimit=8&prop=extracts|pageimages|info&inprop=url&exintro=1&explaintext=1&exchars=220&piprop=thumbnail&pithumbsize=320&format=json&origin=*`;

    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'YouTuberSimulator3D/1.0' },
    });
    clearTimeout(timer);

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title: string;
            extract?: string;
            fullurl?: string;
            thumbnail?: { source: string };
            index?: number;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages || {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    const results = pages
      .filter((p) => (type === 'images' ? Boolean(p.thumbnail?.source) : true))
      .map((p) => ({
        id: String(p.pageid),
        title: p.title,
        snippet: p.extract || (lang === 'ar' ? 'مقال معلوماتي مباشر من الويب.' : 'Live web article result.'),
        url: p.fullurl || `https://${host}/?curid=${p.pageid}`,
        thumbnail: p.thumbnail?.source || null,
        domain: host,
      }));

    res.json({ query: q, source: 'live_web', results });
  } catch (err) {
    console.warn('[api/web/search] fallback triggered:', err instanceof Error ? err.message : err);
    res.status(502).json({ query: q, source: 'unavailable', results: [], fallbackAllowed: true });
  }
});

// Official public oEmbed proxy for YouTube & TikTok (no credentials, strict host allowlist)
app.get('/api/web/oembed', async (req, res) => {
  const platform = req.query.platform === 'tiktok' ? 'tiktok' : 'youtube';
  const target = String(req.query.url || '').trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(target);
  } catch {
    res.status(400).json({ error: 'Invalid URL' });
    return;
  }

  if (parsedUrl.protocol !== 'https:' || !ALLOWED_OEMBED_HOSTS.has(parsedUrl.hostname.toLowerCase())) {
    res.status(400).json({ error: 'Only official YouTube or TikTok HTTPS URLs are supported.' });
    return;
  }

  const endpoint =
    platform === 'tiktok'
      ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(parsedUrl.toString())}`
      : `https://www.youtube.com/oembed?url=${encodeURIComponent(parsedUrl.toString())}&format=json`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) {
      res.status(resp.status).json({ error: `oEmbed returned ${resp.status}` });
      return;
    }
    const data = await resp.json();
    res.json({ platform, source: 'official_oembed', data });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to fetch oEmbed metadata' });
  }
});

// Real YouTube search endpoint using official YouTube Data API v3 when YOUTUBE_API_KEY is configured.
// Never fabricates fake video IDs when no API key is configured.
app.get('/api/youtube/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const lang = req.query.lang === 'ar' ? 'ar' : 'en';
  const region = String(req.query.region || 'IQ').toUpperCase().slice(0, 2);
  const apiKey = process.env.YOUTUBE_API_KEY || '';

  if (!q) {
    res.json({ query: '', configured: Boolean(apiKey), source: apiKey ? 'youtube_api' : 'link_only', results: [], officialSearchUrl: 'https://www.youtube.com' });
    return;
  }

  const officialSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

  if (!apiKey) {
    res.json({
      query: q,
      configured: false,
      source: 'link_only',
      region,
      officialSearchUrl,
      results: [],
      message:
        lang === 'ar'
          ? 'مفتاح YouTube Data API غير مضبوط على الخادم. يمكنك لصق أي رابط فيديو YouTube رسمي أو فتح البحث المباشر.'
          : 'YOUTUBE_API_KEY is not configured on the server. Paste any official YouTube video URL to play via oEmbed or open official YouTube Search.',
    });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const endpoint =
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10` +
      `&regionCode=${encodeURIComponent(region)}&relevanceLanguage=${lang}` +
      `&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`YouTube API HTTP ${resp.status}`);
    const data = (await resp.json()) as {
      items?: {
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          description?: string;
          channelTitle?: string;
          publishedAt?: string;
          thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
        };
      }[];
    };
    const results = (data.items || [])
      .filter((it) => it.id?.videoId)
      .map((it) => ({
        videoId: it.id!.videoId!,
        title: it.snippet?.title || '',
        description: it.snippet?.description || '',
        channelTitle: it.snippet?.channelTitle || '',
        publishedAt: it.snippet?.publishedAt || '',
        thumbnail: it.snippet?.thumbnails?.medium?.url || it.snippet?.thumbnails?.default?.url || '',
        url: `https://www.youtube.com/watch?v=${it.id!.videoId!}`,
      }));
    res.json({ query: q, configured: true, source: 'youtube_api', region, officialSearchUrl, results });
  } catch (err) {
    console.warn('[api/youtube/search] failed:', err instanceof Error ? err.message : err);
    res.status(502).json({
      query: q,
      configured: true,
      source: 'error',
      region,
      officialSearchUrl,
      results: [],
      message: lang === 'ar' ? 'تعذر الاتصال بخدمة YouTube حالياً.' : 'YouTube search service is temporarily unavailable.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YouTuber Simulator 3D server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
