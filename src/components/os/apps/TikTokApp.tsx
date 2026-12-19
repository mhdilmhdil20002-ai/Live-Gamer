import React, { useMemo, useState } from 'react';
import {
  Bell,
  Camera,
  Compass,
  Heart,
  Home,
  MessageCircle,
  Music,
  PlusSquare,
  Radio,
  Search,
  Settings,
  Share2,
  User,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatCompact } from '../../../game/rules';
import { Language, TikTokPost, TikTokProfile } from '../../../types/game';

interface TikTokAppProps {
  lang: Language;
  posts: TikTokPost[];
  followers: number;
  profile: TikTokProfile;
  onLike: (postId: string) => void;
  onFollow: (postId: string) => void;
  onShare: (postId: string) => void;
  onComment: (postId: string, text: string) => void;
  onReply: (postId: string, commentId: string, text: string) => void;
  onUpload: (caption: string) => void;
  onUpdateProfile: (next: TikTokProfile) => void;
}

export const TikTokApp: React.FC<TikTokAppProps> = ({
  lang,
  posts,
  followers,
  profile,
  onLike,
  onFollow,
  onShare,
  onComment,
  onReply,
  onUpload,
  onUpdateProfile,
}) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<
    'foryou' | 'following' | 'explore' | 'search' | 'live' | 'upload' | 'inbox' | 'profile' | 'settings' | 'real_tt'
  >('foryou');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Search tab state
  const [searchQ, setSearchQ] = useState('');
  const [searchKind, setSearchKind] = useState<'top' | 'users' | 'videos' | 'sounds' | 'live'>('top');

  // Upload tab state
  const [uploadCaption, setUploadCaption] = useState('');
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(true);
  const [allowStitch, setAllowStitch] = useState(true);
  const [savedDrafts, setSavedDrafts] = useState<string[]>([]);

  // Live viewer state
  const [liveSound, setLiveSound] = useState(true);
  const [liveCamPreview, setLiveCamPreview] = useState(true);
  const [liveChatMsg, setLiveChatMsg] = useState('');
  const [liveFeedLines, setLiveFeedLines] = useState<string[]>(() =>
    isAr
      ? ['Ahmed123: بث أسطوري 🔥', 'GamerGirl: كفو عليك!', 'RamiGamer: كم الفريمات؟']
      : ['Ahmed123: Clean setup! 🔥', 'GamerGirl: Clutch play!', 'RamiGamer: What FPS is this?'],
  );

  // Inbox filter
  const [inboxFilter, setInboxFilter] = useState<'all' | 'likes' | 'comments' | 'mentions' | 'followers'>('all');

  // Profile state
  const [profileSub, setProfileSub] = useState<'grid' | 'private' | 'liked'>('grid');
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState(profile.displayName);
  const [editBio, setEditBio] = useState(profile.bio);
  const [shareNote, setShareNote] = useState('');

  // Settings toggles
  const [dataSaver, setDataSaver] = useState(false);
  const [privateAcc, setPrivateAcc] = useState(false);
  const [pushNotifs, setPushNotifs] = useState(true);

  // Real TikTok oEmbed
  const [ttUrl, setTtUrl] = useState('https://www.tiktok.com/@scout2015/video/6718335390845095173');
  const [ttLoading, setTtLoading] = useState(false);
  const [ttError, setTtError] = useState('');
  const [ttMeta, setTtMeta] = useState<{ title?: string; author_name?: string; author_url?: string; thumbnail_url?: string } | null>(null);

  const loadRealTikTok = async () => {
    setTtError('');
    setTtLoading(true);
    setTtMeta(null);
    try {
      const resp = await fetch(`/api/web/oembed?platform=tiktok&url=${encodeURIComponent(ttUrl.trim())}`);
      if (!resp.ok) throw new Error('failed');
      const json = (await resp.json()) as { data?: { title?: string; author_name?: string; author_url?: string; thumbnail_url?: string } };
      setTtMeta(json.data || null);
    } catch {
      setTtError(isAr ? 'تعذر جلب المعاينة العامة. تأكد من رابط TikTok الرسمي.' : 'Could not fetch public oEmbed preview. Check the official TikTok URL.');
    } finally {
      setTtLoading(false);
    }
  };

  const visiblePosts = tab === 'following' ? posts.filter((p) => p.following) : posts;
  const activePost = posts.find((p) => p.id === selectedPostId) ?? null;

  const searchMatches = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return posts.filter((p) => {
      if (searchKind === 'users') return !q || p.author.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q);
      if (!q) return true;
      return p.caption.toLowerCase().includes(q) || p.author.toLowerCase().includes(q);
    });
  }, [posts, searchQ, searchKind]);

  return (
    <div className="h-full flex flex-col bg-[#000000] text-slate-100 text-xs">
      {/* Top Bar */}
      <div className="px-3 py-2 bg-[#0a0a0f] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="font-bold text-base tracking-tight bg-gradient-to-r from-[#25f4ee] via-white to-[#fe2c55] bg-clip-text text-transparent">
            TikTok
          </div>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {([
            ['foryou', Home, isAr ? 'لك' : 'For You'],
            ['following', Users, isAr ? 'أتابعهم' : 'Following'],
            ['explore', Compass, isAr ? 'استكشاف' : 'Explore'],
            ['search', Search, isAr ? 'بحث' : 'Search'],
            ['live', Radio, 'LIVE'],
            ['upload', PlusSquare, isAr ? 'رفع' : 'Upload'],
            ['inbox', Bell, isAr ? 'الوارد' : 'Inbox'],
            ['profile', User, isAr ? 'حسابي' : 'Profile'],
            ['settings', Settings, isAr ? 'الإعدادات' : 'Settings'],
            ['real_tt', Compass, isAr ? 'رابط حقيقي' : 'Real Link'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => { setTab(id); setSelectedPostId(null); }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition ${
                tab === id ? 'bg-[#fe2c55] text-white' : 'bg-white/5 hover:bg-white/15 text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {(tab === 'foryou' || tab === 'following') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visiblePosts.length === 0 && (
              <div className="col-span-full py-10 text-center text-slate-400">
                {isAr ? 'لا تتابع أي حسابات بعد.' : 'You are not following anyone yet.'}
              </div>
            )}
            {visiblePosts.map((post) => (
              <div key={post.id} className="rounded-2xl overflow-hidden border border-white/10 flex flex-col bg-[#0c0c12]">
                <div className="h-40 p-3 flex flex-col justify-between relative" style={{ background: post.color }}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">{post.author}</div>
                      <div className="text-[11px] text-white/75">{post.handle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onFollow(post.id)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        post.following ? 'bg-white/20 text-white' : 'bg-[#fe2c55] text-white'
                      }`}
                    >
                      {post.following ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                      {post.following ? (isAr ? 'متابع' : 'Following') : (isAr ? 'متابعة' : 'Follow')}
                    </button>
                  </div>
                  <p className="text-sm font-medium text-white drop-shadow">{post.caption}</p>
                </div>
                <div className="p-2.5 flex items-center justify-between gap-2 bg-[#12121a]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLike(post.id)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                        post.liked ? 'bg-[#fe2c55]/20 text-[#fe2c55]' : 'bg-white/5 hover:bg-white/15'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-[#fe2c55]' : ''}`} />
                      {formatCompact(post.likes)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 font-semibold cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {(post.richComments?.length ?? post.comments.length)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onShare(post.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 font-semibold cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      {formatCompact(post.shares ?? 0)}
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">{formatCompact(post.views)} {isAr ? 'مشاهدة' : 'views'}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'search' && (
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="flex items-center gap-2 bg-[#14141d] border border-white/15 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-[#25f4ee]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={isAr ? 'ابحث عن فيديوهات، مستخدمين، أصوات...' : 'Search Gaming, Setup, Users, Sounds...'}
                className="flex-1 bg-transparent text-white outline-none"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto">
              {([
                ['top', isAr ? 'الأهم' : 'Top'],
                ['users', isAr ? 'المستخدمون' : 'Users'],
                ['videos', isAr ? 'فيديوهات' : 'Videos'],
                ['sounds', isAr ? 'أصوات' : 'Sounds'],
                ['live', 'LIVE'],
              ] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSearchKind(k)}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    searchKind === k ? 'bg-[#fe2c55] text-white' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {searchKind === 'sounds' ? (
                ['Original Sound - GamingGirl', 'Neon Beat Drop 2026', 'Clutch Montage Loop'].map((snd, idx) => (
                  <div key={snd} className="p-3 rounded-xl bg-[#12121a] border border-white/10 flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold text-white"><Music className="w-4 h-4 text-[#25f4ee]" /> {snd}</span>
                    <button type="button" onClick={() => { setUploadCaption(`#${snd.replace(/\s+/g, '')} `); setTab('upload'); }} className="px-2.5 py-1 rounded bg-[#fe2c55] text-white font-bold cursor-pointer">
                      {isAr ? `استخدام (${idx + 1})` : 'Use Sound'}
                    </button>
                  </div>
                ))
              ) : (
                searchMatches.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-[#12121a] border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-12 rounded-lg shrink-0" style={{ background: p.color }} />
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{p.caption}</div>
                        <div className="text-[11px] text-slate-400">{p.author} ({p.handle}) · {formatCompact(p.views)} {isAr ? 'مشاهدة' : 'views'}</div>
                      </div>
                    </div>
                    <button type="button" onClick={() => { setSelectedPostId(p.id); setTab('foryou'); }} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer shrink-0">
                      {isAr ? 'عرض' : 'Open'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'live' && (
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="rounded-2xl overflow-hidden border border-[#fe2c55]/40 bg-gradient-to-br from-[#1b0b1d] via-[#10101c] to-[#082f49] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded bg-[#fe2c55] text-white font-bold flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" /> LIVE · 12.4K
                </span>
                <span className="text-[11px] text-[#25f4ee] font-mono-num">1080p · 60 FPS</span>
              </div>
              <div className="h-32 rounded-xl bg-black/45 border border-white/10 flex flex-col items-center justify-center text-center p-3">
                <div className="font-display text-base font-bold text-white">
                  {liveCamPreview ? (isAr ? 'بث ألعاب مباشر — تحدي الفوز المتتالي' : 'Gaming Arena Live — Ranked Streak') : (isAr ? 'الكاميرا مخفية' : 'Camera Hidden')}
                </div>
                <div className="text-[11px] text-slate-300 mt-1">@TechGamerz · {liveSound ? 'Audio ON' : 'Audio Muted'}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setLiveSound((v) => !v)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white font-semibold flex items-center gap-1 cursor-pointer">
                  {liveSound ? <Volume2 className="w-3.5 h-3.5 text-[#25f4ee]" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
                  {isAr ? 'الصوت' : 'Audio'}
                </button>
                <button type="button" onClick={() => setLiveCamPreview((v) => !v)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white font-semibold flex items-center gap-1 cursor-pointer">
                  <Camera className="w-3.5 h-3.5 text-[#fe2c55]" />
                  {isAr ? 'الكاميرا' : 'Camera'}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#12121a] border border-white/10 p-3 space-y-2">
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {liveFeedLines.map((line, i) => (
                  <div key={i} className="text-slate-200">{line}</div>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!liveChatMsg.trim()) return;
                  setLiveFeedLines((prev) => [...prev.slice(-12), `${profile.displayName}: ${liveChatMsg.trim()}`]);
                  setLiveChatMsg('');
                }}
              >
                <input value={liveChatMsg} onChange={(e) => setLiveChatMsg(e.target.value)} placeholder={isAr ? 'أضف تعليقاً للبث...' : 'Add live comment...'} className="flex-1 px-3 py-1.5 rounded-lg bg-black border border-white/15 text-white outline-none" />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#fe2c55] text-white font-bold cursor-pointer">{isAr ? 'إرسال' : 'Send'}</button>
              </form>
            </div>
          </div>
        )}

        {tab === 'explore' && (
          <div className="space-y-3">
            <div className="font-bold text-sm">{isAr ? 'الوسوم الشائعة اليوم' : 'Trending Topics Today'}</div>
            <div className="grid grid-cols-2 gap-2">
              {(isAr
                ? ['#لقطات_أسطورية', '#تطوير_الاستوديو', '#مونتاج_سريع', '#بث_مباشر']
                : ['#ClutchMoments', '#StudioUpgrade', '#LifeGamer', '#LiveGaming']
              ).map((tag, i) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => { setSearchQ(tag.replace('#', '')); setTab('search'); }}
                  className="text-left p-3 rounded-xl bg-gradient-to-br from-[#14141f] to-[#1e1b2e] border border-white/10 hover:border-[#25f4ee]/50 cursor-pointer"
                >
                  <div className="font-bold text-[#25f4ee]">{tag}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{(i + 2) * 142}K {isAr ? 'مشاهدة' : 'views'}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'real_tt' && (
          <div className="space-y-3 max-w-lg mx-auto">
            <div className="font-bold text-sm">{isAr ? 'معاينة رابط TikTok عام (oEmbed الرسمي)' : 'Official Public TikTok Preview'}</div>
            <div className="flex gap-2">
              <input
                value={ttUrl}
                onChange={(e) => setTtUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@user/video/..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#12121a] border border-white/15 text-white"
              />
              <button
                type="button"
                disabled={ttLoading}
                onClick={() => void loadRealTikTok()}
                className="px-4 py-2 rounded-lg bg-[#fe2c55] text-white font-bold cursor-pointer"
              >
                {ttLoading ? '...' : (isAr ? 'معاينة' : 'Preview')}
              </button>
            </div>
            {ttError && <div className="text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg p-2">{ttError}</div>}
            {ttMeta && (
              <div className="rounded-xl bg-[#12121a] border border-white/15 p-3 flex gap-3 items-center">
                {ttMeta.thumbnail_url && <img src={ttMeta.thumbnail_url} alt={ttMeta.title || 'TikTok'} className="w-20 h-28 rounded-lg object-cover" />}
                <div className="space-y-1">
                  <div className="font-bold text-white">{ttMeta.title || 'TikTok Clip'}</div>
                  <div className="text-[#25f4ee]">{ttMeta.author_name}</div>
                  {ttMeta.author_url && (
                    <a href={ttUrl} target="_blank" rel="noreferrer" className="text-sky-400 underline text-[11px]">
                      {isAr ? 'فتح على TikTok' : 'Open on TikTok'}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'upload' && (
          <div className="max-w-md mx-auto space-y-3 py-2">
            <div className="font-bold text-sm">{isAr ? 'نشر مقطع قصير جديد' : 'Upload Short Video'}</div>
            <textarea
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              rows={3}
              placeholder={isAr ? 'أضف وصف المقطع...' : 'Add description...'}
              className="w-full p-3 rounded-xl bg-[#12121a] border border-white/15 focus:border-[#25f4ee] outline-none resize-none"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setUploadCaption((c) => `${c} #Gaming #LifeGamer`.trim())} className="px-3 py-1 rounded-lg bg-white/10 text-[#25f4ee] font-semibold cursor-pointer">
                # Hashtags
              </button>
              <button type="button" onClick={() => setUploadCaption((c) => `${c} @AliPlays`.trim())} className="px-3 py-1 rounded-lg bg-white/10 text-[#fe2c55] font-semibold cursor-pointer">
                @ Friends
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[#12121a] border border-white/10 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'السماح بالتعليقات' : 'Allow comments'}</span>
                <input type="checkbox" checked={allowComments} onChange={(e) => setAllowComments(e.target.checked)} className="accent-[#25f4ee]" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'السماح بـ Duet' : 'Allow Duet'}</span>
                <input type="checkbox" checked={allowDuet} onChange={(e) => setAllowDuet(e.target.checked)} className="accent-[#25f4ee]" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'السماح بـ Stitch' : 'Allow Stitch'}</span>
                <input type="checkbox" checked={allowStitch} onChange={(e) => setAllowStitch(e.target.checked)} className="accent-[#25f4ee]" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!uploadCaption.trim()) return;
                  setSavedDrafts((d) => [uploadCaption.trim(), ...d]);
                  setUploadCaption('');
                }}
                className="py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
              >
                {isAr ? `المسودات (${savedDrafts.length})` : `Save Draft (${savedDrafts.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!uploadCaption.trim()) return;
                  onUpload(uploadCaption.trim());
                  setUploadCaption('');
                  setTab('foryou');
                }}
                className="py-2.5 rounded-xl bg-[#fe2c55] hover:bg-[#e11d48] font-bold text-white cursor-pointer"
              >
                {isAr ? 'نشر الآن' : 'Post'}
              </button>
            </div>
            {savedDrafts.length > 0 && (
              <div className="space-y-1">
                {savedDrafts.map((d, i) => (
                  <button key={i} type="button" onClick={() => setUploadCaption(d)} className="w-full text-left p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 truncate cursor-pointer">
                    Draft: {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'inbox' && (
          <div className="max-w-lg mx-auto space-y-3">
            <div className="flex gap-1.5 overflow-x-auto">
              {([
                ['all', isAr ? 'الكل' : 'All'],
                ['likes', isAr ? 'إعجابات' : 'Likes'],
                ['comments', isAr ? 'تعليقات' : 'Comments'],
                ['mentions', isAr ? 'إشارات' : 'Mentions'],
                ['followers', isAr ? 'متابعين' : 'Followers'],
              ] as const).map(([f, lbl]) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setInboxFilter(f)}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    inboxFilter === f ? 'bg-[#fe2c55] text-white' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {posts.slice(0, 5).map((p, idx) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#12121a] border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white">{p.author}</span>{' '}
                    <span className="text-slate-300">
                      {idx % 2 === 0
                        ? (isAr ? `أعجب وتفاعل مع "${p.caption.slice(0, 22)}..."` : `liked "${p.caption.slice(0, 22)}..."`)
                        : (isAr ? `علّق على "${p.caption.slice(0, 22)}..."` : `commented on "${p.caption.slice(0, 22)}..."`)}
                    </span>
                  </div>
                  <span className="text-[#fe2c55] font-semibold">+{p.richComments?.length ?? 1}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="max-w-lg mx-auto space-y-3 py-2">
            <div className="flex flex-col items-center text-center gap-2 p-4 rounded-2xl bg-[#12121a] border border-white/10">
              <div className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-2xl text-white border-2 border-[#25f4ee]" style={{ background: profile.avatarColor || '#fe2c55' }}>
                {profile.displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="font-bold text-base text-white">{profile.displayName}</div>
              <div className="text-slate-400">{profile.handle}</div>
              <div className="flex gap-6 font-mono-num pt-1">
                <div><div className="font-bold text-white">{profile.followingCount ?? 124}</div><div className="text-[10px] text-slate-400">{isAr ? 'يتابع' : 'Following'}</div></div>
                <div><div className="font-bold text-white">{formatCompact(followers)}</div><div className="text-[10px] text-slate-400">{isAr ? 'متابع' : 'Followers'}</div></div>
                <div><div className="font-bold text-white">{formatCompact(posts.reduce((a, b) => a + b.likes, 0))}</div><div className="text-[10px] text-slate-400">{isAr ? 'إعجابات' : 'Likes'}</div></div>
              </div>
              <p className="text-slate-300">{profile.bio}</p>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setEditMode((v) => !v)} className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer">
                  {isAr ? 'تعديل الملف' : 'Edit profile'}
                </button>
                <button type="button" onClick={() => setShareNote(isAr ? 'تم نسخ رابط الملف الشخصي!' : 'Profile link copied!')} className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer">
                  {isAr ? 'مشاركة الملف' : 'Share profile'}
                </button>
              </div>
              {shareNote && <div className="text-emerald-400 text-[11px]">{shareNote}</div>}
            </div>

            {editMode && (
              <div className="p-3 rounded-xl bg-[#12121a] border border-white/10 space-y-2">
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full p-2.5 rounded-xl bg-black border border-white/15 outline-none" placeholder={isAr ? 'الاسم المعروض' : 'Display name'} />
                <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={2} className="w-full p-2.5 rounded-xl bg-black border border-white/15 outline-none resize-none" placeholder={isAr ? 'النبذة التعريفية' : 'Bio'} />
                <button type="button" onClick={() => { onUpdateProfile({ ...profile, displayName: editName.trim() || profile.displayName, bio: editBio }); setEditMode(false); }} className="w-full py-2 rounded-xl bg-[#25f4ee] text-slate-950 font-bold cursor-pointer">
                  {isAr ? 'حفظ التغييرات' : 'Save Profile'}
                </button>
              </div>
            )}

            <div className="flex justify-center gap-2 border-b border-white/10 pb-2">
              {([
                ['grid', isAr ? 'منشوراتي' : 'Videos'],
                ['private', isAr ? 'مسودات' : 'Private'],
                ['liked', isAr ? 'أعجبتني' : 'Liked'],
              ] as const).map(([id, lbl]) => (
                <button key={id} type="button" onClick={() => setProfileSub(id)} className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${profileSub === id ? 'bg-white text-black' : 'text-slate-400'}`}>
                  {lbl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(profileSub === 'liked' ? posts.filter((p) => p.liked) : profileSub === 'private' ? posts.filter((p) => p.isMine) : posts).map((p) => (
                <div key={p.id} className="h-24 rounded-xl p-2 flex items-end text-[10px] font-bold text-white" style={{ background: p.color }}>
                  <span className="truncate">▶ {formatCompact(p.views)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="max-w-md mx-auto rounded-2xl bg-[#12121a] border border-white/10 p-4 space-y-3">
            <div className="font-bold text-sm text-white">{isAr ? 'إعدادات TikTok' : 'TikTok Settings'}</div>
            <label className="flex items-center justify-between cursor-pointer py-1.5 border-b border-white/10">
              <span>{isAr ? 'حساب خاص' : 'Private Account'}</span>
              <input type="checkbox" checked={privateAcc} onChange={(e) => setPrivateAcc(e.target.checked)} className="accent-[#fe2c55]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer py-1.5 border-b border-white/10">
              <span>{isAr ? 'إشعارات التفاعل' : 'Push Notifications'}</span>
              <input type="checkbox" checked={pushNotifs} onChange={(e) => setPushNotifs(e.target.checked)} className="accent-[#fe2c55]" />
            </label>
            <label className="flex items-center justify-between cursor-pointer py-1.5">
              <span>{isAr ? 'توفير البيانات' : 'Data Saver'}</span>
              <input type="checkbox" checked={dataSaver} onChange={(e) => setDataSaver(e.target.checked)} className="accent-[#25f4ee]" />
            </label>
          </div>
        )}
      </div>

      {/* Comments Drawer */}
      {activePost && (
        <div className="border-t border-white/15 bg-[#12121a] p-3 max-h-56 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-bold">{isAr ? 'التعليقات' : 'Comments'} ({activePost.richComments?.length ?? 0})</span>
            <button type="button" onClick={() => setSelectedPostId(null)} className="text-slate-400 hover:text-white cursor-pointer">{isAr ? 'إغلاق' : 'Close'}</button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {(activePost.richComments ?? []).map((c) => (
              <div key={c.id} className="p-2 rounded-lg bg-black/60 border border-white/5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#25f4ee]">{c.author}</span>
                  <span className="text-[10px] text-slate-500">{c.time}</span>
                </div>
                <div className="mt-0.5 text-slate-200">{c.text}</div>
                {c.replies.map((r) => (
                  <div key={r.id} className="mt-1.5 ml-3 pl-2 border-l border-[#25f4ee]/40 text-[11px] text-slate-300">
                    <span className="font-bold text-[#fe2c55]">{r.author}: </span>{r.text}
                  </div>
                ))}
                <button type="button" onClick={() => setReplyTo(c.id)} className="mt-1 text-[10px] text-sky-400 hover:underline cursor-pointer">
                  {isAr ? 'رد' : 'Reply'}
                </button>
                {replyTo === c.id && (
                  <div className="mt-1.5 flex gap-1.5">
                    <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={isAr ? 'اكتب رداً...' : 'Write a reply...'} className="flex-1 px-2 py-1 rounded bg-slate-900 border border-white/10 outline-none" />
                    <button
                      type="button"
                      onClick={() => {
                        if (!replyText.trim()) return;
                        onReply(activePost.id, c.id, replyText.trim());
                        setReplyText('');
                        setReplyTo(null);
                      }}
                      className="px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-bold cursor-pointer"
                    >
                      {isAr ? 'إرسال' : 'Send'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={isAr ? 'أضف تعليقاً...' : 'Add a comment...'} className="flex-1 px-2.5 py-1.5 rounded-lg bg-black border border-white/15 outline-none" />
            <button
              type="button"
              onClick={() => {
                if (!commentText.trim()) return;
                onComment(activePost.id, commentText.trim());
                setCommentText('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#fe2c55] text-white font-bold cursor-pointer"
            >
              {isAr ? 'نشر' : 'Post'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
