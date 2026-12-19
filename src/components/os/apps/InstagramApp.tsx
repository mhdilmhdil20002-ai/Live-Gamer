import { useMemo, useState } from 'react';
import {
  Bookmark,
  Camera,
  CheckCircle2,
  Compass,
  Film,
  Heart,
  Home,
  MessageCircle,
  PlusSquare,
  Search,
  Send,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  GameSaveData,
  InstagramPost,
  InstagramProfile,
} from '../../../types/game';
import { formatCompact } from '../../../game/rules';

interface InstagramAppProps {
  save: GameSaveData;
  onLike: (postId: string) => void;
  onBookmark: (postId: string) => void;
  onComment: (postId: string, text: string) => void;
  onCreatePost: (
    caption: string,
    kind: 'post' | 'reel' | 'story',
    themeColor: string,
    accentColor: string,
  ) => void;
  onUpdateProfile: (profile: InstagramProfile) => void;
  onSendDM: (dmId: string, text: string) => void;
  onViewStory: (storyId: string) => void;
  onMarkNotifsRead: () => void;
}

const STUDIO_THEMES = [
  { id: 'cyber', labelEn: 'Cyber Purple', labelAr: 'أرجواني نيون', themeColor: '#1e1b4b', accentColor: '#c084fc' },
  { id: 'sunset', labelEn: 'Sunset Studio', labelAr: 'غروب الاستوديو', themeColor: '#431407', accentColor: '#fb923c' },
  { id: 'emerald', labelEn: 'Emerald Rig', labelAr: 'زمردي احترافي', themeColor: '#064e3b', accentColor: '#34d399' },
  { id: 'crimson', labelEn: 'Crimson Arena', labelAr: 'أحمر سينمائي', themeColor: '#450a0a', accentColor: '#fb7185' },
  { id: 'arctic', labelEn: 'Arctic Ice', labelAr: 'أزرق ثلجي', themeColor: '#0f172a', accentColor: '#38bdf8' },
];

export function InstagramApp({
  save,
  onLike,
  onBookmark,
  onComment,
  onCreatePost,
  onUpdateProfile,
  onSendDM,
  onViewStory,
  onMarkNotifsRead,
}: InstagramAppProps) {
  const isAr = save.settings.language === 'ar';
  const posts = save.instagramPosts ?? [];
  const stories = save.instagramStories ?? [];
  const followers = save.instagramFollowers ?? 145;
  const profile: InstagramProfile = save.instagramProfile ?? {
    displayName: save.character.name,
    handle: (save.character.name || 'lifegamer').toLowerCase().replace(/[^a-z0-9]/g, '') || 'lifegamer',
    bio: isAr ? 'صانع محتوى وستريمر' : 'Gamer • Streamer • Content Creator',
    avatarColor: '#ec4899',
    followingCount: 184,
  };
  const dms = save.instagramDMs ?? [];
  const notifs = save.instagramNotifications ?? [];

  const [tab, setTab] = useState<'feed' | 'search' | 'reels' | 'create' | 'dms' | 'alerts' | 'profile'>('feed');
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [sharedBanner, setSharedBanner] = useState<string | null>(null);

  // Create form state
  const [createKind, setCreateKind] = useState<'post' | 'reel' | 'story'>('post');
  const [createCaption, setCreateCaption] = useState('');
  const [createThemeIdx, setCreateThemeIdx] = useState(0);

  // DMs state
  const [activeDmId, setActiveDmId] = useState<string>(dms[0]?.id ?? '');
  const [dmInput, setDmInput] = useState('');

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileTab, setProfileTab] = useState<'posts' | 'reels' | 'saved'>('posts');
  const [editDisplayName, setEditDisplayName] = useState(profile.displayName);
  const [editHandle, setEditHandle] = useState(profile.handle);
  const [editBio, setEditBio] = useState(profile.bio);
  const [editWebsite, setEditWebsite] = useState(profile.website ?? '');

  const activeStory = stories.find((s) => s.id === activeStoryId) ?? null;
  const unreadAlerts = notifs.filter((n) => !n.read).length;
  const unreadDms = dms.reduce((acc, d) => acc + d.unread, 0);

  const filteredPosts = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q),
    );
  }, [posts, searchQ]);

  const reelPosts = useMemo(() => posts.filter((p) => p.kind === 'reel'), [posts]);
  const savedPosts = useMemo(() => posts.filter((p) => p.bookmarked), [posts]);
  const myPosts = useMemo(() => posts.filter((p) => p.isMine), [posts]);
  const activeDm = dms.find((d) => d.id === activeDmId) ?? dms[0];

  const handleSharePost = (post: InstagramPost) => {
    setSharedBanner(
      isAr
        ? `تم نسخ رابط منشور ${post.author} ومشاركته!`
        : `Copied link & shared ${post.author}'s ${post.kind}!`,
    );
    window.setTimeout(() => setSharedBanner(null), 2200);
  };

  return (
    <div className="h-full flex flex-col bg-[#07070c] text-slate-100 text-xs overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-white/10 bg-[#0d0d16] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold shadow"
            style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 55%, #8b5cf6 100%)' }}
          >
            <Camera className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white">Instagram</span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {([
            ['feed', Home, isAr ? 'الرئيسية' : 'Feed'],
            ['search', Search, isAr ? 'استكشاف' : 'Explore'],
            ['reels', Film, isAr ? 'ريلز' : 'Reels'],
            ['create', PlusSquare, isAr ? 'إنشاء' : 'Create'],
            ['dms', MessageCircle, isAr ? 'الرسائل' : 'DMs', unreadDms],
            ['alerts', Heart, isAr ? 'الإشعارات' : 'Activity', unreadAlerts],
            ['profile', User, isAr ? 'حسابي' : 'Profile'],
          ] as const).map(([id, Icon, label, badge]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                if (id === 'alerts') onMarkNotifsRead();
              }}
              className={`relative px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                tab === id
                  ? 'bg-gradient-to-r from-pink-500 to-amber-500 text-white'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
              {typeof badge === 'number' && badge > 0 && (
                <span className="px-1 rounded-full bg-rose-500 text-[9px] font-bold text-white leading-tight">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {sharedBanner && (
        <div className="px-4 py-1.5 bg-emerald-500/20 border-b border-emerald-400/30 text-emerald-200 text-[11px] font-semibold text-center shrink-0">
          {sharedBanner}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto os-scroll p-3">
        {tab === 'feed' && (
          <div className="max-w-xl mx-auto space-y-4">
            {/* Stories strip */}
            <div className="flex items-center gap-3 overflow-x-auto pb-2 border-b border-white/10">
              {stories.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setActiveStoryId(st.id);
                    onViewStory(st.id);
                  }}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <div
                    className="p-0.5 rounded-full"
                    style={{
                      background: st.viewed
                        ? '#334155'
                        : 'linear-gradient(135deg, #f59e0b 0%, #ec4899 55%, #8b5cf6 100%)',
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-full border-2 border-[#07070c] flex items-center justify-center font-bold text-sm text-white"
                      style={{ backgroundColor: st.avatarColor }}
                    >
                      {st.author.slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-300 max-w-[64px] truncate">{st.author}</span>
                </button>
              ))}
            </div>

            {/* Feed Cards */}
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAr={isAr}
                commentsOpen={openCommentsId === post.id}
                commentDraft={commentDraft}
                onCommentDraftChange={setCommentDraft}
                onToggleComments={() => setOpenCommentsId(openCommentsId === post.id ? null : post.id)}
                onLike={() => onLike(post.id)}
                onBookmark={() => onBookmark(post.id)}
                onShare={() => handleSharePost(post)}
                onSubmitComment={() => {
                  if (!commentDraft.trim()) return;
                  onComment(post.id, commentDraft.trim());
                  setCommentDraft('');
                }}
              />
            ))}
          </div>
        )}

        {tab === 'search' && (
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-white/15">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={isAr ? 'ابحث عن صناع المحتوى أو الوسوم...' : 'Search creators, captions, or #tags...'}
                className="flex-1 bg-transparent text-white outline-none"
              />
              {searchQ && (
                <button type="button" onClick={() => setSearchQ('')} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['#gaming', '#setup', '#lifegamer', '#streaming', '#reels'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSearchQ(tag)}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-pink-500/20 border border-white/10 text-pink-300 font-semibold cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredPosts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setOpenCommentsId(p.id);
                    setTab('feed');
                  }}
                  className="text-left rounded-xl overflow-hidden border border-white/10 bg-slate-900 hover:border-pink-400/50 cursor-pointer"
                >
                  <ProceduralArtCard post={p} compact />
                  <div className="p-2">
                    <div className="font-bold text-white truncate">{p.author}</div>
                    <div className="text-[10px] text-slate-400 truncate">{p.caption}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'reels' && (
          <div className="max-w-lg mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-1.5 text-white">
                <Film className="w-4 h-4 text-pink-400" /> {isAr ? 'مقاطع Reels الرائجة' : 'Creator Reels'}
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreateKind('reel');
                  setTab('create');
                }}
                className="px-3 py-1 rounded-lg bg-pink-600 text-white font-bold cursor-pointer"
              >
                {isAr ? '+ نشر Reel' : '+ New Reel'}
              </button>
            </div>
            {reelPosts.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                {isAr ? 'لا توجد مقاطع Reels بعد.' : 'No Reels yet — create your first one!'}
              </div>
            ) : (
              reelPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isAr={isAr}
                  commentsOpen={openCommentsId === post.id}
                  commentDraft={commentDraft}
                  onCommentDraftChange={setCommentDraft}
                  onToggleComments={() => setOpenCommentsId(openCommentsId === post.id ? null : post.id)}
                  onLike={() => onLike(post.id)}
                  onBookmark={() => onBookmark(post.id)}
                  onShare={() => handleSharePost(post)}
                  onSubmitComment={() => {
                    if (!commentDraft.trim()) return;
                    onComment(post.id, commentDraft.trim());
                    setCommentDraft('');
                  }}
                />
              ))
            )}
          </div>
        )}

        {tab === 'create' && (
          <div className="max-w-lg mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-400" />
                {isAr ? 'إنشاء منشور Instagram جديد' : 'Create New Instagram Content'}
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([
                ['post', isAr ? 'منشور صورة' : 'Photo Post'],
                ['reel', isAr ? 'مقطع Reel' : 'Reel Clip'],
                ['story', isAr ? 'قصة Story' : 'Story Highlight'],
              ] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCreateKind(k)}
                  className={`py-2 rounded-xl font-bold border cursor-pointer ${
                    createKind === k
                      ? 'bg-pink-600/25 border-pink-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Live Visual Card Preview */}
            <ProceduralArtCard
              post={{
                id: 'preview',
                author: profile.displayName,
                handle: profile.handle,
                avatarColor: profile.avatarColor,
                caption: createCaption || (isAr ? 'معاينة التصميم المباشر...' : 'Live Studio Card Preview...'),
                themeColor: STUDIO_THEMES[createThemeIdx].themeColor,
                accentColor: STUDIO_THEMES[createThemeIdx].accentColor,
                kind: createKind,
                likes: 0,
                liked: false,
                bookmarked: false,
                shares: 0,
                comments: [],
                createdAtLabel: isAr ? 'الآن' : 'Now',
              }}
            />

            <div className="flex flex-wrap gap-2">
              {STUDIO_THEMES.map((th, idx) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setCreateThemeIdx(idx)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer flex items-center gap-1.5 ${
                    createThemeIdx === idx ? 'border-white bg-white/15 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: th.accentColor }} />
                  {isAr ? th.labelAr : th.labelEn}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={createCaption}
              onChange={(e) => setCreateCaption(e.target.value)}
              placeholder={isAr ? 'اكتب تعليق المنشور وأضف الوسوم...' : 'Write a caption & hashtags for your followers...'}
              className="w-full p-3 rounded-xl bg-slate-900 border border-white/15 text-white outline-none focus:border-pink-400"
            />

            <button
              type="button"
              onClick={() => {
                if (!createCaption.trim()) return;
                const theme = STUDIO_THEMES[createThemeIdx];
                onCreatePost(createCaption.trim(), createKind, theme.themeColor, theme.accentColor);
                setCreateCaption('');
                setTab(createKind === 'reel' ? 'reels' : 'feed');
              }}
              className="w-full py-2.5 rounded-xl font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 55%, #8b5cf6 100%)' }}
            >
              {isAr ? 'نشر الآن (+متابعين وعوائد رعاية)' : 'Publish Now (+Followers & Brand Payout)'}
            </button>
          </div>
        )}

        {tab === 'dms' && (
          <div className="h-full min-h-[340px] grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3">
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2 space-y-1.5">
              {dms.map((dm) => (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => setActiveDmId(dm.id)}
                  className={`w-full p-2 rounded-lg flex items-center gap-2 text-left cursor-pointer ${
                    activeDm?.id === dm.id ? 'bg-pink-500/20 border border-pink-400/40' : 'hover:bg-white/5'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shrink-0" style={{ backgroundColor: dm.avatarColor }}>
                    {dm.senderName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white truncate">{dm.senderName}</div>
                    <div className="text-[10px] text-slate-400 truncate">{dm.messages[dm.messages.length - 1]?.text}</div>
                  </div>
                </button>
              ))}
            </div>

            {activeDm && (
              <div className="rounded-xl bg-slate-900/75 border border-white/10 flex flex-col overflow-hidden">
                <div className="px-3 py-2 border-b border-white/10 font-bold text-white flex items-center justify-between">
                  <span>{activeDm.senderName} (@{activeDm.handle})</span>
                  <span className="text-[10px] text-emerald-400">{isAr ? 'متصل الآن' : 'Active now'}</span>
                </div>
                <div className="flex-1 p-3 space-y-2 overflow-y-auto">
                  {activeDm.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[78%] px-3 py-2 rounded-xl ${
                        m.fromMe ? 'ml-auto bg-pink-600 text-white' : 'mr-auto bg-slate-800 text-slate-100'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="text-[9px] opacity-70 mt-0.5 text-right">{m.time}</div>
                    </div>
                  ))}
                </div>
                <form
                  className="p-2 border-t border-white/10 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!dmInput.trim()) return;
                    onSendDM(activeDm.id, dmInput.trim());
                    setDmInput('');
                  }}
                >
                  <input
                    value={dmInput}
                    onChange={(e) => setDmInput(e.target.value)}
                    placeholder={isAr ? 'اكتب رسالة...' : 'Message...'}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-white outline-none"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-pink-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {tab === 'alerts' && (
          <div className="max-w-lg mx-auto space-y-2">
            <div className="font-bold text-sm text-white mb-2">{isAr ? 'الإشعارات والنشاط' : 'Activity & Notifications'}</div>
            {notifs.length === 0 ? (
              <div className="text-center py-8 text-slate-400">{isAr ? 'لا توجد إشعارات جديدة.' : 'All caught up!'}</div>
            ) : (
              notifs.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-white">{n.author}</span>{' '}
                    <span className="text-slate-300">{n.text}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="max-w-xl mx-auto space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900/85 border border-white/10 flex flex-wrap items-center gap-4">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl text-white shrink-0 border-2 border-pink-400"
                style={{ backgroundColor: profile.avatarColor }}
              >
                {profile.displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-[180px]">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-white">{profile.displayName}</span>
                  {followers >= 1000 && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
                </div>
                <div className="text-slate-400">@{profile.handle}</div>
                <p className="text-slate-200 mt-1">{profile.bio}</p>
                {profile.website && <div className="text-sky-400 text-[11px] mt-0.5">{profile.website}</div>}
              </div>
              <div className="flex gap-4 text-center font-mono-num">
                <div><div className="font-bold text-sm text-white">{myPosts.length}</div><div className="text-[10px] text-slate-400">{isAr ? 'منشور' : 'Posts'}</div></div>
                <div><div className="font-bold text-sm text-white">{formatCompact(followers)}</div><div className="text-[10px] text-slate-400">{isAr ? 'متابع' : 'Followers'}</div></div>
                <div><div className="font-bold text-sm text-white">{profile.followingCount}</div><div className="text-[10px] text-slate-400">{isAr ? 'يتابع' : 'Following'}</div></div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {([
                  ['posts', isAr ? 'منشوراتي' : 'My Posts'],
                  ['reels', 'Reels'],
                  ['saved', isAr ? 'المحفوظة' : 'Saved'],
                ] as const).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProfileTab(id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      profileTab === id ? 'bg-white text-slate-950' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditDisplayName(profile.displayName);
                  setEditHandle(profile.handle);
                  setEditBio(profile.bio);
                  setEditWebsite(profile.website ?? '');
                  setEditingProfile((v) => !v);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
              >
                {editingProfile ? (isAr ? 'إلغاء' : 'Cancel') : (isAr ? 'تعديل الملف' : 'Edit Profile')}
              </button>
            </div>

            {editingProfile && (
              <div className="p-3 rounded-xl bg-slate-900 border border-white/15 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input value={editDisplayName} onChange={(e) => setEditDisplayName(e.target.value)} placeholder={isAr ? 'الاسم' : 'Display Name'} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-white" />
                  <input value={editHandle} onChange={(e) => setEditHandle(e.target.value)} placeholder={isAr ? 'المعرّف' : 'Handle'} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-white" />
                </div>
                <textarea rows={2} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Bio" className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-white" />
                <input value={editWebsite} onChange={(e) => setEditWebsite(e.target.value)} placeholder="Website" className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-white" />
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProfile({
                      ...profile,
                      displayName: editDisplayName.trim() || profile.displayName,
                      handle: editHandle.trim().replace(/^@/, '') || profile.handle,
                      bio: editBio.trim(),
                      website: editWebsite.trim(),
                    });
                    setEditingProfile(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-pink-600 text-white font-bold cursor-pointer"
                >
                  {isAr ? 'حفظ التغييرات' : 'Save Profile'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(profileTab === 'saved'
                ? savedPosts
                : profileTab === 'reels'
                  ? reelPosts
                  : myPosts.length > 0
                    ? myPosts
                    : posts
              ).map((p) => (
                <div key={p.id} className="rounded-xl overflow-hidden border border-white/10 bg-slate-900">
                  <ProceduralArtCard post={p} compact />
                  <div className="p-2 text-[11px] truncate text-slate-200">{p.caption}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Story Viewer Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setActiveStoryId(null)}>
          <div
            className="w-full max-w-xs rounded-2xl overflow-hidden border border-white/20 p-5 text-center space-y-4 text-white"
            style={{ background: `linear-gradient(160deg, ${activeStory.avatarColor}, #0f172a)` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">{activeStory.author} · {activeStory.timeAgo}</span>
              <button type="button" onClick={() => setActiveStoryId(null)} className="p-1 rounded-full bg-black/40 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="py-12 font-display text-lg font-bold">{activeStory.caption}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProceduralArtCard({ post, compact = false }: { post: InstagramPost; compact?: boolean }) {
  return (
    <div
      className={`relative w-full overflow-hidden flex flex-col justify-between p-3 text-white ${compact ? 'h-28' : 'h-56'}`}
      style={{
        background: `radial-gradient(circle at 22% 24%, ${post.accentColor}44 0%, transparent 55%), linear-gradient(135deg, ${post.themeColor} 0%, #09090f 100%)`,
      }}
    >
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" viewBox="0 0 320 180" preserveAspectRatio="none">
        <circle cx="265" cy="40" r="46" fill={post.accentColor} />
        <rect x="20" y="110" width="90" height="50" rx="10" stroke={post.accentColor} strokeWidth="2" fill="none" />
        <path d="M0 155 Q120 100 320 145" stroke={post.accentColor} strokeWidth="2" fill="none" />
      </svg>
      <div className="relative flex items-center justify-between text-[10px]">
        <span className="px-2 py-0.5 rounded bg-black/50 font-bold uppercase tracking-wider flex items-center gap-1">
          {post.kind === 'reel' ? <Film className="w-3 h-3 text-pink-300" /> : <Compass className="w-3 h-3 text-amber-300" />}
          {post.kind}
        </span>
        <span className="font-mono-num text-white/75">@{post.handle}</span>
      </div>
      <div className={`relative font-display font-bold drop-shadow ${compact ? 'text-xs line-clamp-2' : 'text-lg leading-snug'}`}>
        {post.caption}
      </div>
    </div>
  );
}

function PostCard({
  post,
  isAr,
  commentsOpen,
  commentDraft,
  onCommentDraftChange,
  onToggleComments,
  onLike,
  onBookmark,
  onShare,
  onSubmitComment,
}: {
  post: InstagramPost;
  isAr: boolean;
  commentsOpen: boolean;
  commentDraft: string;
  onCommentDraftChange: (v: string) => void;
  onToggleComments: () => void;
  onLike: () => void;
  onBookmark: () => void;
  onShare: () => void;
  onSubmitComment: () => void;
}) {
  return (
    <div className="rounded-2xl overflow-hidden bg-[#10101a] border border-white/10">
      <div className="px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white" style={{ backgroundColor: post.avatarColor }}>
            {post.author.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="font-bold text-white flex items-center gap-1">
              <span>{post.author}</span>
              {post.verified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />}
            </div>
            <div className="text-[10px] text-slate-400">@{post.handle} · {post.createdAtLabel}</div>
          </div>
        </div>
      </div>

      <ProceduralArtCard post={post} />

      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onLike} className={`flex items-center gap-1 font-semibold cursor-pointer ${post.liked ? 'text-rose-400' : 'text-slate-200 hover:text-white'}`}>
              <Heart className={`w-4 h-4 ${post.liked ? 'fill-rose-400' : ''}`} />
              <span>{formatCompact(post.likes)}</span>
            </button>
            <button type="button" onClick={onToggleComments} className="flex items-center gap-1 text-slate-200 hover:text-white font-semibold cursor-pointer">
              <MessageCircle className="w-4 h-4" />
              <span>{post.comments.length}</span>
            </button>
            <button type="button" onClick={onShare} className="flex items-center gap-1 text-slate-200 hover:text-white font-semibold cursor-pointer">
              <Share2 className="w-4 h-4" />
            </button>
          </div>
          <button type="button" aria-label="Save post" onClick={onBookmark} className={`cursor-pointer ${post.bookmarked ? 'text-amber-400' : 'text-slate-300 hover:text-white'}`}>
            <Bookmark className={`w-4 h-4 ${post.bookmarked ? 'fill-amber-400' : ''}`} />
          </button>
        </div>

        <p className="text-slate-200">
          <span className="font-bold text-white mr-1.5">@{post.handle}</span>
          {post.caption}
        </p>

        {commentsOpen && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            {post.comments.map((c) => (
              <div key={c.id} className="text-[11px] flex items-center justify-between gap-2">
                <span><b className="text-white">@{c.handle}</b> <span className="text-slate-300">{c.text}</span></span>
                <span className="text-[10px] text-slate-500">{c.time}</span>
              </div>
            ))}
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitComment();
              }}
            >
              <input
                value={commentDraft}
                onChange={(e) => onCommentDraftChange(e.target.value)}
                placeholder={isAr ? 'أضف تعليقاً...' : 'Add a comment...'}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-white outline-none"
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-pink-600 text-white font-bold cursor-pointer">
                {isAr ? 'نشر' : 'Post'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
