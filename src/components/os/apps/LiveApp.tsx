import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  Shield,
  VolumeX,
  Ban,
  Pin,
  Trash2,
  Trophy,
  Frown,
  Laugh,
  Cpu,
  MicOff,
  Square,
  Share2,
  Monitor,
  Mic,
  MessageSquare,
  Camera,
  Pause,
  Play,
  BarChart3,
  Compass,
  Home,
} from 'lucide-react';
import { GameSaveData, LiveStreamConfig, LiveStreamState } from '../../../types/game';
import { GAMES_LIST, THUMBNAIL_THEMES } from '../../../data/catalog';
import { clampFpsToHardware, clampResolutionToHardware, getCachedHardwareCapabilities } from '../../../game/hardware';
import { formatCompact } from '../../../game/rules';
import { FacecamCanvas } from '../FacecamCanvas';

const STREAM_CATEGORIES = ['Gaming', 'Just Chatting', 'Football', 'Open World', 'Music', 'Tech', 'Vlog'];

interface LiveAppProps {
  save: GameSaveData;
  live: LiveStreamState;
  onStartStream: (cfg: LiveStreamConfig) => void;
  onUpdateConfig: (patch: Partial<LiveStreamConfig>) => void;
  onEndStream: () => void;
  onStreamEvent: (ev: 'win' | 'lose' | 'funny' | 'gear' | 'afk' | 'milestone') => void;
  onToggleSlowMode: () => void;
  onToggleWordFilter: () => void;
  onPinChat: (lineId: string) => void;
  onDeleteChat: (lineId: string) => void;
  onToggleMod: (charId: string) => void;
  onMuteUser: (charId: string) => void;
  onBanUser: (charId: string) => void;
  onResetChatWindow?: () => void;
}

export function LiveApp({
  save,
  live,
  onStartStream,
  onUpdateConfig,
  onEndStream,
  onStreamEvent,
  onToggleSlowMode,
  onToggleWordFilter,
  onPinChat,
  onDeleteChat,
  onToggleMod,
  onMuteUser,
  onBanUser,
  onResetChatWindow,
}: LiveAppProps) {
  const isAr = save.settings.language === 'ar';
  const caps = useMemo(() => getCachedHardwareCapabilities(), []);
  const [nav, setNav] = useState<'golive' | 'browse' | 'studio'>('golive');
  const [speaking, setSpeaking] = useState(true);
  const [realCamActive, setRealCamActive] = useState(false);
  const [camError, setCamError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cfg, setCfg] = useState<LiveStreamConfig>(() => ({
    ...live.config,
    quality: clampResolutionToHardware(live.config.quality, caps),
    fps: clampFpsToHardware(live.config.fps, caps),
    micVolume: live.config.micVolume ?? 85,
    gameAudioVolume: live.config.gameAudioVolume ?? 65,
    camPosition: live.config.camPosition ?? 'br',
    camSize: live.config.camSize ?? 'md',
    captureMode: live.config.captureMode ?? 'game',
    streamCategory: live.config.streamCategory ?? 'Gaming',
    screenSharePaused: live.config.screenSharePaused ?? false,
  }));

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, []);

  const toggleRealWebcam = async () => {
    setCamError('');
    if (realCamActive) {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      setRealCamActive(false);
      onUpdateConfig({ useRealWebcam: false });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(isAr ? 'الكاميرا غير مدعومة في هذا المتصفح.' : 'Webcam API unavailable in this browser.');
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = s;
      setRealCamActive(true);
      onUpdateConfig({ useRealWebcam: true, camEnabled: true });
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCamError(isAr ? 'لم يتم منح إذن الكاميرا — تم الرجوع للكاميرا الافتراضية.' : 'Camera permission denied — using animated Facecam.');
      setRealCamActive(false);
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!live.active) {
    return (
      <div className="h-full flex flex-col bg-[#120826] text-slate-100 text-xs overflow-hidden">
        {/* Purple Header */}
        <div className="px-4 py-2.5 bg-[#1b0c38] border-b border-purple-500/25 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center text-white">
              <Radio className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-sm text-white">LIFE LIVE</span>
          </div>
          <div className="flex items-center gap-1">
            {([
              ['golive', Radio, isAr ? 'بدء البث' : 'Go Live'],
              ['browse', Compass, isAr ? 'استكشاف' : 'Explore'],
              ['studio', BarChart3, isAr ? 'الاستوديو' : 'Studio'],
            ] as const).map(([id, Icon, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setNav(id)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                  nav === id ? 'bg-purple-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto os-scroll p-4">
          {nav === 'golive' && (
            <div className="max-w-xl mx-auto flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2.5">
                <div>
                  <h2 className="font-display text-base font-bold text-white">{isAr ? 'إعداد البث المباشر' : 'Configure Livestream'}</h2>
                  <p className="text-[11px] text-purple-200/75">
                    {isAr
                      ? `مدعوم على جهازك: حتى ${caps.maxResolution} · ${caps.maxFps} FPS`
                      : `Hardware-ready up to ${caps.maxResolution} · ${caps.maxFps} FPS`}
                  </p>
                </div>
                <FacecamCanvas character={save.character} speaking={speaking} width={88} height={66} />
              </div>

              <input value={cfg.title} onChange={(e) => setCfg({ ...cfg, title: e.target.value })} placeholder={isAr ? 'عنوان البث' : 'Stream Title'} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white" />

              <div className="grid grid-cols-2 gap-2.5">
                <select value={cfg.game} onChange={(e) => setCfg({ ...cfg, game: e.target.value })} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white">
                  {GAMES_LIST.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <select value={cfg.captureMode} onChange={(e) => setCfg({ ...cfg, captureMode: e.target.value as 'game' | 'screen' })} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white">
                  <option value="game">{isAr ? 'التقاط اللعبة' : 'Game Capture'}</option>
                  <option value="screen">{isAr ? 'مشاركة الشاشة' : 'Screen Share'}</option>
                </select>
                <select value={cfg.quality} onChange={(e) => setCfg({ ...cfg, quality: e.target.value as LiveStreamConfig['quality'] })} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white">
                  {caps.supportedResolutions.map((res) => (
                    <option key={res} value={res}>{res}</option>
                  ))}
                </select>
                <select value={cfg.fps} onChange={(e) => setCfg({ ...cfg, fps: Number(e.target.value) as LiveStreamConfig['fps'] })} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white">
                  {caps.supportedFps.map((fps) => (
                    <option key={fps} value={fps}>{fps} FPS</option>
                  ))}
                </select>
                <select value={cfg.streamCategory ?? 'Gaming'} onChange={(e) => setCfg({ ...cfg, streamCategory: e.target.value })} className="px-3 py-2 rounded-lg bg-[#1d0f3a] border border-purple-400/25 text-white col-span-2">
                  {STREAM_CATEGORIES.map((cat) => <option key={cat} value={cat}>{isAr ? `الفئة: ${cat}` : `Category: ${cat}`}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#190d33] border border-purple-400/20">
                <label className="flex flex-col gap-1">
                  <span className="text-slate-300">{isAr ? `صوت المايك: ${cfg.micVolume}%` : `Mic Volume: ${cfg.micVolume}%`}</span>
                  <input type="range" min={0} max={100} value={cfg.micVolume} onChange={(e) => setCfg({ ...cfg, micVolume: Number(e.target.value) })} className="accent-purple-500" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-300">{isAr ? `صوت اللعبة: ${cfg.gameAudioVolume}%` : `Game Audio: ${cfg.gameAudioVolume}%`}</span>
                  <input type="range" min={0} max={100} value={cfg.gameAudioVolume} onChange={(e) => setCfg({ ...cfg, gameAudioVolume: Number(e.target.value) })} className="accent-purple-500" />
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={cfg.camEnabled} onChange={(e) => setCfg({ ...cfg, camEnabled: e.target.checked })} className="accent-purple-500" /> {isAr ? 'كاميرا الوجه' : 'In-Game Facecam'}
                </label>
                <select value={cfg.camPosition} onChange={(e) => setCfg({ ...cfg, camPosition: e.target.value as 'tl' | 'tr' | 'bl' | 'br' })} className="px-2 py-1 rounded bg-[#120826] border border-purple-400/25 text-white">
                  <option value="br">{isAr ? 'أسفل اليمين' : 'Cam: Bottom Right'}</option>
                  <option value="bl">{isAr ? 'أسفل اليسار' : 'Cam: Bottom Left'}</option>
                  <option value="tr">{isAr ? 'أعلى اليمين' : 'Cam: Top Right'}</option>
                  <option value="tl">{isAr ? 'أعلى اليسار' : 'Cam: Top Left'}</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => onStartStream(cfg)}
                className="mt-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-rose-600 hover:opacity-95 text-white text-sm font-bold cursor-pointer"
              >
                {isAr ? 'ابدأ البث المباشر الآن' : 'Go LIVE Now'}
              </button>
            </div>
          )}

          {nav === 'browse' && (
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="font-bold text-sm text-white flex items-center gap-1.5"><Home className="w-4 h-4 text-purple-400" /> {isAr ? 'بثوث نشطة الآن' : 'Live Channels Right Now'}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { host: 'AliPlays', title: 'Ranked Football Finals 1v1', game: 'EA SPORTS FC 25', viewers: '3.4K', bg: 'linear-gradient(135deg,#3b0764,#1d4ed8)' },
                  { host: 'SaraEdits', title: 'Late Night Setup Review', game: 'Just Chatting', viewers: '1.9K', bg: 'linear-gradient(135deg,#701a75,#db2777)' },
                  { host: 'TariqPro', title: 'Open City V Night Heists', game: 'GTA V', viewers: '5.1K', bg: 'linear-gradient(135deg,#1e1b4b,#ea580c)' },
                  { host: 'MustafaGK', title: 'Goalkeeper 100 Saves Challenge', game: 'Football 26', viewers: '2.2K', bg: 'linear-gradient(135deg,#064e3b,#7c3aed)' },
                ].map((ch) => (
                  <div key={ch.host} className="rounded-xl overflow-hidden bg-[#190d33] border border-purple-500/25">
                    <div className="h-24 p-3 flex items-end justify-between" style={{ background: ch.bg }}>
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold text-[10px]">LIVE · {ch.viewers}</span>
                      <span className="px-2 py-0.5 rounded bg-black/55 text-white text-[10px]">{ch.game}</span>
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-white">{ch.title}</div>
                        <div className="text-[11px] text-purple-200/75">{ch.host}</div>
                      </div>
                      <button type="button" onClick={() => setNav('golive')} className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold cursor-pointer">
                        {isAr ? 'ابث مثلهم' : 'Stream'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {nav === 'studio' && (
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="font-bold text-sm text-white">{isAr ? 'تحليلات الاستوديو المباشر' : 'Creator Live Studio Analytics'}</div>
              <div className="grid grid-cols-3 gap-3 font-mono-num">
                <div className="p-3 rounded-xl bg-[#190d33] border border-purple-500/25">
                  <div className="text-slate-400">{isAr ? 'البثوث المكتملة' : 'Streams Done'}</div>
                  <div className="text-lg font-bold text-white">{save.streamsCompleted}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#190d33] border border-purple-500/25">
                  <div className="text-slate-400">{isAr ? 'المشتركون' : 'Followers'}</div>
                  <div className="text-lg font-bold text-purple-300">{formatCompact(save.channel.subscribers)}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#190d33] border border-purple-500/25">
                  <div className="text-slate-400">{isAr ? 'الجودة المدعومة' : 'Max Stream Cap'}</div>
                  <div className="text-lg font-bold text-emerald-300">{caps.maxResolution}</div>
                </div>
              </div>
              <div className="rounded-xl bg-[#190d33] border border-purple-500/25 p-3">
                <div className="text-[11px] text-slate-300 mb-2">{isAr ? 'نمو التفاعل عبر الجلسات' : 'Audience Growth Curve'}</div>
                <svg className="w-full h-28" viewBox="0 0 320 90">
                  <polyline
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="3"
                    points="10,76 65,64 120,58 175,38 230,28 305,12"
                  />
                  {[10, 65, 120, 175, 230, 305].map((x, idx) => (
                    <circle key={x} cx={x} cy={[76, 64, 58, 38, 28, 12][idx]} r="4" fill="#ec4899" />
                  ))}
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const camPosClass =
    live.config.camPosition === 'tl' ? 'top-2 left-2'
      : live.config.camPosition === 'tr' ? 'top-2 right-2'
        : live.config.camPosition === 'bl' ? 'bottom-2 left-2'
          : 'bottom-2 right-2';

  const camDims = live.config.camSize === 'lg' ? { w: 132, h: 98 } : live.config.camSize === 'sm' ? { w: 80, h: 60 } : { w: 106, h: 80 };

  return (
    <div className="h-full grid grid-cols-1 md:grid-cols-[1fr_270px] overflow-hidden bg-[#120826] text-slate-100">
      <div className="p-3 flex flex-col gap-2.5 overflow-y-auto os-scroll">
        <div
          className="rounded-xl p-3 h-48 relative flex flex-col justify-between text-white overflow-hidden"
          style={{ background: THUMBNAIL_THEMES[live.config.thumbnailTheme % THUMBNAIL_THEMES.length].bg }}
        >
          <div className="flex items-center justify-between text-[11px] font-mono-num">
            <span className="bg-rose-600 px-2 py-0.5 rounded font-bold flex items-center gap-1">
              LIVE · {formatDuration(live.durationSec)}
            </span>
            <span className="bg-black/55 px-2 py-0.5 rounded">{formatCompact(live.viewers)} {isAr ? 'مشاهد' : 'watching'}</span>
          </div>
          {live.config.screenSharePaused ? (
            <div className="my-auto text-center">
              <div className="text-sm font-bold text-amber-300">{isAr ? 'مشاركة الشاشة متوقفة مؤقتاً — البث مستمر!' : 'Screen Share Paused — Stream Still LIVE'}</div>
              <div className="text-[11px] text-slate-300">{isAr ? 'اضغط استئناف لعرض شاشتك من جديد.' : 'Click Resume Screen to show your capture again.'}</div>
            </div>
          ) : null}
          {live.config.camEnabled && (
            <div className={`absolute ${camPosClass} z-10`}>
              {realCamActive ? (
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  width={camDims.w}
                  height={camDims.h}
                  className="rounded-lg border-2 border-emerald-400/70 object-cover bg-black"
                />
              ) : (
                <FacecamCanvas
                  character={save.character}
                  speaking={speaking && live.config.micEnabled}
                  mood={live.lastEventLabel.includes('Won') || live.lastEventLabel.includes('Milestone') ? 'excited' : 'happy'}
                  width={camDims.w}
                  height={camDims.h}
                />
              )}
            </div>
          )}
          <div>
            <div className="font-display text-base font-bold drop-shadow">{live.config.title}</div>
            <div className="text-[11px] opacity-90 flex items-center gap-2">
              <Monitor className="w-3 h-3" /> {live.config.captureMode === 'screen' ? (isAr ? 'مشاركة الشاشة' : 'Screen Share') : live.config.game} · {live.config.quality} @ {live.config.fps} FPS
            </div>
          </div>
        </div>
        {camError && <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/30 px-2.5 py-1 rounded-lg">{camError}</div>}

        <div className="grid grid-cols-4 gap-2 font-mono-num text-xs">
          <MiniStat label={isAr ? 'لايك' : 'Likes'} value={formatCompact(live.likes)} />
          <MiniStat label={isAr ? 'مشاركات' : 'Shares'} value={formatCompact(live.shares ?? 0)} accent="text-purple-300" />
          <MiniStat label={isAr ? 'هدايا' : 'Gifts'} value={String(live.giftsReceived)} accent="text-amber-400" />
          <MiniStat label={isAr ? 'أرباح' : 'Earnings'} value={`$${live.earnings.toFixed(2)}`} accent="text-emerald-400" />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
          <button type="button" onClick={() => onUpdateConfig({ camEnabled: !live.config.camEnabled })} className={`px-2 py-1 rounded-lg border cursor-pointer ${live.config.camEnabled ? 'bg-purple-500/25 border-purple-400/50 text-purple-200' : 'bg-white/5 border-white/10 text-slate-400'}`}>
            {isAr ? 'الكاميرا' : 'Facecam'}: {live.config.camEnabled ? 'ON' : 'OFF'}
          </button>
          <button type="button" onClick={() => setSpeaking((v) => !v)} className={`px-2 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${speaking ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' : 'bg-white/5 border-white/10 text-slate-400'}`}>
            <Mic className="w-3 h-3" /> {speaking ? (isAr ? 'تحدث' : 'Speaking') : (isAr ? 'صامت' : 'Muted')}
          </button>
          <select value={live.config.camSize ?? 'md'} onChange={(e) => onUpdateConfig({ camSize: e.target.value as 'sm' | 'md' | 'lg' })} className="px-2 py-1 rounded-lg bg-[#1d0f3a] border border-white/10 text-white">
            <option value="sm">{isAr ? 'صغير' : 'Cam SM'}</option>
            <option value="md">{isAr ? 'وسط' : 'Cam MD'}</option>
            <option value="lg">{isAr ? 'كبير' : 'Cam LG'}</option>
          </select>
          <button type="button" onClick={() => onUpdateConfig({ captureMode: live.config.captureMode === 'game' ? 'screen' : 'game' })} className="px-2 py-1 rounded-lg bg-white/10 text-slate-200 cursor-pointer">
            {live.config.captureMode === 'game' ? (isAr ? 'لعبة' : 'Game') : (isAr ? 'شاشة' : 'Screen')}
          </button>
          <button type="button" onClick={() => onUpdateConfig({ screenSharePaused: !live.config.screenSharePaused })} className={`px-2 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${live.config.screenSharePaused ? 'bg-amber-500/20 border-amber-400/50 text-amber-200' : 'bg-white/10 border-white/15 text-slate-200'}`}>
            {live.config.screenSharePaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            {live.config.screenSharePaused ? (isAr ? 'استئناف الشاشة' : 'Resume Screen') : (isAr ? 'إيقاف الشاشة' : 'Pause Screen')}
          </button>
          <button type="button" onClick={() => void toggleRealWebcam()} className={`px-2 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${realCamActive ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' : 'bg-white/10 border-white/15 text-slate-200'}`}>
            <Camera className="w-3 h-3" />
            {realCamActive ? (isAr ? 'كاميرا حقيقية' : 'Real Cam ON') : (isAr ? 'تشغيل كاميرتي' : 'Enable Webcam')}
          </button>
          {onResetChatWindow && (
            <button type="button" onClick={onResetChatWindow} className="px-2 py-1 rounded-lg bg-white/10 text-sky-200 flex items-center gap-1 cursor-pointer ml-auto">
              <MessageSquare className="w-3 h-3" /> {isAr ? 'إعادة الدردشة' : 'Reset Chat'}
            </button>
          )}
        </div>

        <div className="rounded-xl bg-[#190d33] border border-purple-500/20 p-2.5 flex flex-col gap-2 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_90px] gap-1.5">
            <input aria-label={isAr ? 'عنوان البث المباشر' : 'Live stream title'} value={live.config.title} onChange={(e) => onUpdateConfig({ title: e.target.value })} placeholder={isAr ? 'عنوان البث' : 'Stream title'} className="px-2.5 py-1.5 rounded-lg bg-[#120826] border border-white/10 text-white" />
            <select aria-label={isAr ? 'فئة البث' : 'Stream category'} value={live.config.streamCategory ?? 'Gaming'} onChange={(e) => onUpdateConfig({ streamCategory: e.target.value })} className="px-2 py-1.5 rounded-lg bg-[#120826] border border-white/10 text-white">
              {STREAM_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <select aria-label={isAr ? 'جودة البث' : 'Stream quality'} value={live.config.quality} onChange={(e) => onUpdateConfig({ quality: e.target.value as LiveStreamConfig['quality'] })} className="px-2 py-1.5 rounded-lg bg-[#120826] border border-white/10 text-white">
              {caps.supportedResolutions.map((res) => (
                <option key={res} value={res}>{res}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 text-[10.5px]">
            <label className="flex flex-col gap-0.5">
              <span className="text-slate-300">{isAr ? `المايك: ${live.config.micVolume ?? 85}%` : `Mic: ${live.config.micVolume ?? 85}%`}</span>
              <input type="range" min={0} max={100} value={live.config.micVolume ?? 85} onChange={(e) => onUpdateConfig({ micVolume: Number(e.target.value) })} className="accent-purple-500" />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-slate-300">{isAr ? `اللعبة: ${live.config.gameAudioVolume ?? 65}%` : `Game Audio: ${live.config.gameAudioVolume ?? 65}%`}</span>
              <input type="range" min={0} max={100} value={live.config.gameAudioVolume ?? 65} onChange={(e) => onUpdateConfig({ gameAudioVolume: Number(e.target.value) })} className="accent-purple-500" />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          <EvBtn icon={Trophy} label={isAr ? 'فوز' : 'Win Match'} onClick={() => onStreamEvent('win')} />
          <EvBtn icon={Frown} label={isAr ? 'خسارة' : 'Lose Match'} onClick={() => onStreamEvent('lose')} />
          <EvBtn icon={Laugh} label={isAr ? 'موقف مضحك' : 'Funny'} onClick={() => onStreamEvent('funny')} />
          <EvBtn icon={Cpu} label={isAr ? 'تجهيزات' : 'New Setup'} onClick={() => onStreamEvent('gear')} />
          <EvBtn icon={MicOff} label={isAr ? 'استراحة' : 'AFK'} onClick={() => onStreamEvent('afk')} />
          <EvBtn icon={Radio} label={isAr ? 'إنجاز' : 'Milestone'} onClick={() => onStreamEvent('milestone')} />
        </div>

        <div className="rounded-xl bg-[#190d33] border border-purple-500/20 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={live.config.slowMode} onChange={onToggleSlowMode} className="accent-purple-500" /> {isAr ? 'بطيء' : 'Slow'}</label>
            <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={live.config.wordFilter} onChange={onToggleWordFilter} className="accent-purple-500" /> {isAr ? 'فلتر' : 'Filter'}</label>
          </div>
          <span className="text-[10px] text-emerald-300/80 flex items-center gap-1">
            <Share2 className="w-3 h-3" /> {isAr ? 'يعمل بالخلفية' : 'BG Active'}
          </span>
          <button type="button" onClick={onEndStream} className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer">
            <Square className="w-3 h-3 fill-current" /> {isAr ? 'إنهاء البث' : 'END STREAM'}
          </button>
        </div>
      </div>

      {/* Live Chat */}
      <div className="border-l border-purple-500/20 flex flex-col h-full bg-[#0d061c] overflow-hidden">
        <div className="px-3 py-2 border-b border-purple-500/20 text-xs font-semibold flex justify-between">
          <span>{isAr ? 'دردشة البث' : 'Live Chat'}</span>
          <span className="font-mono-num text-purple-300">{live.chatLines.length}</span>
        </div>
        <div className="flex-1 overflow-y-auto os-scroll p-2 flex flex-col gap-1.5">
          {live.chatLines.filter((l) => !l.isDeleted).map((l) => (
            <div key={l.id} className={`rounded-lg px-2 py-1.5 text-[11px] group ${l.pinned ? 'bg-purple-500/25 border border-purple-400/40' : l.badge === 'gift' ? 'bg-amber-500/20 border border-amber-400/40' : 'bg-white/5'}`}>
              <div className="flex items-center gap-1.5">
                {l.badge === 'mod' && <span className="text-emerald-400 font-bold">[MOD]</span>}
                {l.badge === 'gift' && <span className="text-amber-300 font-bold">[${l.giftAmount}]</span>}
                <span className="font-semibold" style={{ color: l.authorColor }}>{l.authorName}</span>
              </div>
              <div className="text-slate-200 mt-0.5">{l.text}</div>
              <div className="hidden group-hover:flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                <button type="button" onClick={() => onPinChat(l.id)}><Pin className="w-3 h-3" /></button>
                <button type="button" onClick={() => onToggleMod(l.authorId)}><Shield className="w-3 h-3" /></button>
                <button type="button" onClick={() => onMuteUser(l.authorId)}><VolumeX className="w-3 h-3" /></button>
                <button type="button" onClick={() => onBanUser(l.authorId)}><Ban className="w-3 h-3" /></button>
                <button type="button" onClick={() => onDeleteChat(l.id)}><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, accent = 'text-white' }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg bg-[#190d33] border border-purple-500/25 p-2">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className={`text-xs font-bold ${accent}`}>{value}</div>
    </div>
  );
}

function EvBtn({ icon: Icon, label, onClick }: { icon: typeof Trophy; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="px-2.5 py-2 rounded-lg bg-[#1d0f3a] hover:bg-[#2a1752] border border-purple-400/20 text-[11px] text-white flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
    >
      <Icon className="w-3.5 h-3.5 text-purple-300 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
