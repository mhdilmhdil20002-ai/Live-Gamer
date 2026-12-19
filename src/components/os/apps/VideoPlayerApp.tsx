import React, { useEffect, useRef, useState } from 'react';
import {
  FileVideo,
  History,
  ListPlus,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Subtitles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExternalPlaylist, ExternalVideoEntry, Language } from '../../../types/game';
import { parseExternalMediaUrl } from '../../../game/rules';

interface VideoPlayerAppProps {
  lang: Language;
  initialUrl?: string;
  initialTitle?: string;
  resumeTimes: Record<string, number>;
  history: ExternalVideoEntry[];
  playlists: ExternalPlaylist[];
  onSaveResumeTime: (url: string, sec: number) => void;
  onAddHistory: (entry: ExternalVideoEntry) => void;
  onAddToPlaylist: (playlistId: string, item: { title: string; url: string; source: 'youtube' | 'direct' }) => void;
  onCreatePlaylist: (name: string) => void;
  onRemoveFromPlaylist: (playlistId: string, url: string) => void;
}

export const VideoPlayerApp: React.FC<VideoPlayerAppProps> = ({
  lang,
  initialUrl = '',
  initialTitle = '',
  resumeTimes,
  history,
  playlists,
  onSaveResumeTime,
  onAddHistory,
  onAddToPlaylist,
  onCreatePlaylist,
  onRemoveFromPlaylist,
}) => {
  const isAr = lang === 'ar';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [activeUrl, setActiveUrl] = useState(initialUrl);
  const [activeTitle, setActiveTitle] = useState(initialTitle || (isAr ? 'مشغل الوسائط' : 'Media Player'));
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [rate, setRate] = useState(1);
  const [qualityLabel, setQualityLabel] = useState('AUTO');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [subtitleUrl, setSubtitleUrl] = useState<string>('');
  const [sidebarTab, setSidebarTab] = useState<'history' | 'playlists'>('history');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (initialUrl) {
      setUrlInput(initialUrl);
      setActiveUrl(initialUrl);
      if (initialTitle) setActiveTitle(initialTitle);
    }
  }, [initialUrl, initialTitle]);

  const parsed = parseExternalMediaUrl(activeUrl);
  const isBlob = activeUrl.startsWith('blob:');
  const isDirectVideo = isBlob || parsed.kind === 'mp4' || parsed.kind === 'webm' || parsed.kind === 'hls';

  const loadUrl = (raw: string, titleOverride?: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const p = parseExternalMediaUrl(clean);
    if (!clean.startsWith('blob:') && p.kind === 'unknown' && !p.safeUrl) {
      setStatusMsg(isAr ? 'الرابط غير صالح. استخدم رابط YouTube أو MP4/WebM/HLS.' : 'Invalid URL. Paste a YouTube, MP4, WebM, or HLS link.');
      return;
    }
    setActiveUrl(clean);
    const title = titleOverride || (p.kind === 'youtube' ? `YouTube (${p.embedId})` : clean.split('/').pop() || 'Video');
    setActiveTitle(title);
    setStatusMsg('');
    if (p.kind === 'hls' && videoRef.current && !videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
      setStatusMsg(
        isAr
          ? 'هذا المتصفح لا يدعم تشغيل HLS بشكل أصلي. استخدم ملف MP4 أو WebM أو رابط YouTube.'
          : 'This browser lacks native HLS playback. Use an MP4, WebM, or official YouTube link.',
      );
    }
    onAddHistory({
      id: `ext_${Date.now()}`,
      title,
      url: clean,
      source: p.kind === 'youtube' ? 'youtube' : 'direct',
      watchedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    loadUrl(objectUrl, file.name);
  };

  const handleSubtitleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubtitleUrl(URL.createObjectURL(file));
    setStatusMsg(isAr ? `تم تحميل الترجمة: ${file.name}` : `Loaded subtitles: ${file.name}`);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      // Ignore if blocked
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!isDirectVideo) return;
      const v = videoRef.current;
      if (!v) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        v.currentTime = Math.max(0, v.currentTime - 5);
      } else if (e.code === 'KeyM') {
        setMuted((m) => !m);
      } else if (e.code === 'KeyF') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDirectVideo]);

  const fmt = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const savedResume = activeUrl ? Math.floor(resumeTimes[activeUrl] || 0) : 0;

  return (
    <div ref={containerRef} className="h-full flex flex-col bg-slate-950 text-slate-100 text-xs overflow-hidden">
      {/* URL Bar */}
      <div className="p-2.5 border-b border-white/10 bg-slate-900/90 flex flex-wrap items-center gap-2 shrink-0">
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={isAr ? 'الصق رابط YouTube / MP4 / WebM / HLS...' : 'Paste YouTube, MP4, WebM, or HLS (.m3u8) URL...'}
          className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-white outline-none"
        />
        <button
          type="button"
          onClick={() => loadUrl(urlInput)}
          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
        >
          {isAr ? 'تشغيل' : 'Play'}
        </button>
        <label className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer flex items-center gap-1">
          <FileVideo className="w-3.5 h-3.5 text-amber-300" />
          <span>{isAr ? 'ملف محلي' : 'Local'}</span>
          <input type="file" accept="video/mp4,video/webm,video/*" className="hidden" onChange={handleLocalFile} />
        </label>
        <label className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer flex items-center gap-1">
          <Subtitles className="w-3.5 h-3.5 text-emerald-300" />
          <span>VTT</span>
          <input type="file" accept=".vtt" className="hidden" onChange={handleSubtitleFile} />
        </label>
      </div>

      {statusMsg && (
        <div className="mx-3 mt-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px]">
          {statusMsg}
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_230px] overflow-hidden">
        {/* Main Player Stage */}
        <div className="flex flex-col bg-black overflow-hidden">
          <div className="flex-1 flex items-center justify-center relative overflow-hidden">
            {!activeUrl ? (
              <div className="text-center p-6 text-slate-400 space-y-2">
                <Play className="w-10 h-10 mx-auto text-sky-400/70" />
                <div className="font-bold text-sm text-white">
                  {isAr ? 'مشغل الفيديو المتكامل' : 'CreatorOS Video Player'}
                </div>
                <p className="max-w-sm">
                  {isAr
                    ? 'يدعم روابط YouTube الرسمية وملفات MP4 / WebM / HLS مع الترجمة والسرعة ووضع صورة داخل صورة وحفظ نقطة التوقف.'
                    : 'Supports official YouTube embeds, MP4, WebM, HLS, VTT subtitles, playback speed, Picture-in-Picture, keyboard shortcuts, and resume playback.'}
                </p>
              </div>
            ) : parsed.kind === 'youtube' && parsed.embedId ? (
              <iframe
                title={activeTitle}
                src={`https://www.youtube-nocookie.com/embed/${parsed.embedId}?start=${savedResume}`}
                className="w-full h-full border-0 bg-black"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : isDirectVideo ? (
              <video
                ref={videoRef}
                src={activeUrl}
                muted={muted}
                controls={false}
                className="w-full h-full object-contain bg-black"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setDuration(v.duration || 0);
                  v.playbackRate = rate;
                  v.volume = volume;
                  const resumeSec = resumeTimes[activeUrl];
                  if (resumeSec && resumeSec > 2 && resumeSec < (v.duration || Infinity) - 2) {
                    v.currentTime = resumeSec;
                  }
                }}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  setCurrentTime(t);
                  if (Math.floor(t) % 5 === 0) onSaveResumeTime(activeUrl, t);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => {
                  setPlaying(false);
                  if (videoRef.current) onSaveResumeTime(activeUrl, videoRef.current.currentTime);
                }}
              >
                {subtitleUrl && <track kind="subtitles" src={subtitleUrl} default label="Subtitles" />}
              </video>
            ) : (
              <div className="text-center p-6 text-amber-300 space-y-2">
                <p>{isAr ? 'هذا الرابط لا يشير مباشرة إلى ملف فيديو مدعوم.' : 'This URL is not a direct MP4/WebM/HLS stream or YouTube video.'}</p>
                <a href={parsed.safeUrl || activeUrl} target="_blank" rel="noreferrer" className="inline-block px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold">
                  {isAr ? 'فتح الرابط خارجياً' : 'Open External Link'}
                </a>
              </div>
            )}
          </div>

          {/* Control Bar */}
          <div className="px-3 py-2 bg-slate-900 border-t border-white/10 flex flex-col gap-1.5 shrink-0">
            {isDirectVideo && (
              <div className="flex items-center gap-2 font-mono-num text-[10px]">
                <span>{fmt(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    if (videoRef.current) videoRef.current.currentTime = sec;
                    setCurrentTime(sec);
                  }}
                  className="flex-1 accent-sky-500"
                />
                <span>{fmt(duration)}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isDirectVideo && (
                  <>
                    <button type="button" onClick={togglePlay} className="p-1.5 rounded-lg bg-sky-500 text-slate-950 cursor-pointer">
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button type="button" onClick={() => setMuted((m) => !m)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
                      {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        if (videoRef.current) videoRef.current.volume = val;
                      }}
                      className="w-16 accent-sky-500"
                    />
                  </>
                )}
                <span className="font-semibold truncate max-w-[190px]">{activeTitle}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {isDirectVideo && (
                  <select
                    value={rate}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      setRate(r);
                      if (videoRef.current) videoRef.current.playbackRate = r;
                    }}
                    className="px-1.5 py-1 rounded bg-slate-800 border border-white/10 text-[10px]"
                  >
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                      <option key={r} value={r}>{r}x</option>
                    ))}
                  </select>
                )}
                <select
                  value={qualityLabel}
                  onChange={(e) => setQualityLabel(e.target.value)}
                  className="px-1.5 py-1 rounded bg-slate-800 border border-white/10 text-[10px]"
                >
                  {['AUTO', '480p', '720p', '1080p', '1440p'].map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
                {activeUrl && playlists[0] && (
                  <button
                    type="button"
                    onClick={() => onAddToPlaylist(playlists[0].id, { title: activeTitle, url: activeUrl, source: parsed.kind === 'youtube' ? 'youtube' : 'direct' })}
                    className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                    title={isAr ? 'إضافة إلى قائمة التشغيل' : 'Add to Favorites'}
                  >
                    <ListPlus className="w-3.5 h-3.5 text-emerald-300" />
                  </button>
                )}
                {isDirectVideo && (
                  <button type="button" onClick={() => void togglePiP()} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer" title="Picture in Picture">
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button type="button" onClick={toggleFullscreen} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer" title="Fullscreen">
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* History & Playlists Sidebar */}
        <div className="border-l border-white/10 bg-slate-900/70 flex flex-col overflow-hidden">
          <div className="flex border-b border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarTab('history')}
              className={`flex-1 py-2 font-semibold flex items-center justify-center gap-1 cursor-pointer ${sidebarTab === 'history' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}
            >
              <History className="w-3.5 h-3.5" /> {isAr ? 'السجل' : 'History'}
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('playlists')}
              className={`flex-1 py-2 font-semibold flex items-center justify-center gap-1 cursor-pointer ${sidebarTab === 'playlists' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}
            >
              <ListPlus className="w-3.5 h-3.5" /> {isAr ? 'القوائم' : 'Playlists'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {sidebarTab === 'history' && (
              <>
                {history.length === 0 && (
                  <div className="text-slate-500 text-center py-8">{isAr ? 'لا يوجد سجل تشغيل بعد.' : 'No watch history yet.'}</div>
                )}
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => loadUrl(h.url, h.title)}
                    className="w-full text-left p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                  >
                    <div className="font-semibold truncate">{h.title}</div>
                    <div className="text-[10px] text-slate-400 flex justify-between">
                      <span>{h.source === 'youtube' ? 'YouTube' : 'Direct'}</span>
                      <span>{h.watchedAt}</span>
                    </div>
                  </button>
                ))}
              </>
            )}

            {sidebarTab === 'playlists' && (
              <>
                <form
                  className="flex gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newPlaylistName.trim()) return;
                    onCreatePlaylist(newPlaylistName.trim());
                    setNewPlaylistName('');
                  }}
                >
                  <input
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder={isAr ? 'قائمة جديدة...' : 'New playlist...'}
                    className="flex-1 px-2 py-1 rounded bg-slate-950 border border-white/15 text-white"
                  />
                  <button type="submit" className="p-1.5 rounded bg-sky-500 text-slate-950"><Plus className="w-3.5 h-3.5" /></button>
                </form>
                {playlists.map((pl) => (
                  <div key={pl.id} className="p-2 rounded-lg bg-white/5 border border-white/10 space-y-1">
                    <div className="font-bold text-sky-300 flex justify-between">
                      <span>{pl.name}</span>
                      <span className="text-[10px] text-slate-400">{pl.items.length}</span>
                    </div>
                    {pl.items.map((it) => (
                      <div key={it.url} className="flex items-center justify-between gap-1 text-[11px]">
                        <button type="button" onClick={() => loadUrl(it.url, it.title)} className="truncate text-left hover:text-sky-300 cursor-pointer">
                          {it.title}
                        </button>
                        <button type="button" onClick={() => onRemoveFromPlaylist(pl.id, it.url)} className="text-slate-500 hover:text-rose-400 cursor-pointer">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
