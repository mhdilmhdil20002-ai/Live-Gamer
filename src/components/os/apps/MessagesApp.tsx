import { useEffect, useState } from 'react';
import {
  Send,
  BellOff,
  Bell,
  Ban,
  Trash2,
  Image,
  Link2,
  Smile,
  Check,
  X,
  Users,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import { GameSaveData } from '../../../types/game';

interface MessagesAppProps {
  save: GameSaveData;
  onSendMessage: (threadId: string, text: string, type?: 'text' | 'image' | 'video_link', attachmentTitle?: string) => void;
  onToggleMuteThread: (threadId: string) => void;
  onBlockThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onRespondOffer: (threadId: string, messageId: string, accept: boolean) => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onAddFriend?: (friendId: string) => void;
  onStartFriendDm?: (friendId: string) => void;
  onCreateGroupChat?: (title: string, memberIds: string[]) => void;
}

const EMOJIS = ['🔥', '😂', '❤️', '🙌', '🎮', '👏'];

export function MessagesApp({
  save,
  onSendMessage,
  onToggleMuteThread,
  onBlockThread,
  onDeleteThread,
  onRespondOffer,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onAddFriend,
  onStartFriendDm,
  onCreateGroupChat,
}: MessagesAppProps) {
  const visibleThreads = save.threads.filter((th) => !th.blocked);
  const [selectedId, setSelectedId] = useState(visibleThreads[0]?.id ?? '');
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'friends' | 'requests' | 'group'>('chats');
  const [draft, setDraft] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyQuote, setReplyQuote] = useState<string | null>(null);
  const [aiOnline, setAiOnline] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const isAr = save.settings.language === 'ar';

  useEffect(() => {
    fetch('/api/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { geminiConfigured?: boolean; ollamaConfigured?: boolean; opensourceApiConfigured?: boolean } | null) => {
        if (d) setAiOnline(Boolean(d.ollamaConfigured || d.opensourceApiConfigured || d.geminiConfigured));
      })
      .catch(() => {});
  }, []);

  const friendsList = save.friendsList ?? [];
  const pendingRequests = (save.friendRequests ?? []).filter((r) => r.status === 'pending');
  const addedFriends = friendsList.filter((f) => f.isAdded);
  const discoverFriends = friendsList.filter((f) => !f.isAdded);
  const thread = visibleThreads.find((th) => th.id === selectedId) ?? visibleThreads[0];
  const latestVideo = save.channel.videos[0];

  return (
    <div className="h-full grid grid-cols-[245px_1fr] overflow-hidden bg-[#08080c] text-white">
      {/* Left Column: Unified Friends, Requests, Chats & Group Creator */}
      <div className="border-r border-white/10 flex flex-col bg-[#06060a] overflow-hidden">
        <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarTab('chats')}
            className={`py-1.5 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
              sidebarTab === 'chats' ? 'glass-accent text-white' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{isAr ? 'الدردشات' : 'Chats'}</span>
          </button>
          <button
            type="button"
            data-testid="messages-friends-tab"
            onClick={() => setSidebarTab('friends')}
            className={`py-1.5 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
              sidebarTab === 'friends' ? 'glass-accent text-white' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{isAr ? 'الأصدقاء' : 'Friends'}</span>
          </button>
          <button
            type="button"
            data-testid="messages-requests-tab"
            onClick={() => setSidebarTab('requests')}
            className={`relative py-1.5 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
              sidebarTab === 'requests' ? 'glass-accent text-white' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isAr ? 'الطلبات' : 'Requests'}</span>
            {pendingRequests.length > 0 && (
              <span className="absolute top-0.5 right-1.5 min-w-[14px] h-3.5 px-1 rounded-full bg-red-600 text-white text-[9px] flex items-center justify-center">
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button
            type="button"
            data-testid="messages-group-tab"
            onClick={() => setSidebarTab('group')}
            className={`py-1.5 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
              sidebarTab === 'group' ? 'glass-accent text-white' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{isAr ? '+ قروب' : '+ Group'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto os-scroll p-2 flex flex-col gap-1.5">
          {sidebarTab === 'chats' &&
            visibleThreads.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setSelectedId(th.id);
                  setReplyQuote(null);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 cursor-pointer transition-colors ${
                  thread?.id === th.id ? 'bg-red-600/25 border border-red-500/45 text-white' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ backgroundColor: th.avatarColor }}
                  >
                    {th.title.slice(0, 1)}
                  </div>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#06060a] ${
                      th.online ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{th.title}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {th.isGroup ? (isAr ? 'قروب' : 'Group') : th.online ? (isAr ? 'متصل' : 'Online') : th.lastSeenLabel}{' '}
                    {th.muted ? (isAr ? '· صامت' : '· Muted') : ''}
                  </div>
                </div>
              </button>
            ))}

          {sidebarTab === 'friends' && (
            <div className="space-y-2.5 text-xs">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-1">
                {isAr ? `أصدقاؤك (${addedFriends.length})` : `Your Friends (${addedFriends.length})`}
              </div>
              {addedFriends.map((fr) => (
                <div key={fr.id} className="p-2 rounded-xl bg-[#111117] border border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-white" style={{ backgroundColor: fr.avatarColor }}>
                        {(isAr ? fr.nameAr : fr.name).slice(0, 1)}
                      </div>
                      <span className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ${fr.online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold truncate">{isAr ? fr.nameAr : fr.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{isAr ? fr.roleAr : fr.role}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartFriendDm?.(fr.id);
                      const existing = visibleThreads.find((th) => !th.isGroup && th.participantIds.includes(fr.id));
                      if (existing) setSelectedId(existing.id);
                      setSidebarTab('chats');
                    }}
                    className="px-2 py-1 rounded-lg glass-accent text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    {isAr ? 'رسالة' : 'Message'}
                  </button>
                </div>
              ))}

              {discoverFriends.length > 0 && (
                <>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-1 pt-1">
                    {isAr ? 'صناع محتوى مقترحون' : 'Discover Creators'}
                  </div>
                  {discoverFriends.map((fr) => (
                    <div key={fr.id} className="p-2 rounded-xl bg-[#111117] border border-white/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold truncate">{isAr ? fr.nameAr : fr.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{fr.handle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddFriend?.(fr.id)}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-red-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        {isAr ? '+ إضافة' : '+ Add'}
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {sidebarTab === 'requests' && (
            <div className="space-y-2 text-xs">
              {pendingRequests.length === 0 ? (
                <div className="text-center text-slate-400 py-8">
                  {isAr ? 'لا توجد طلبات صداقة معلقة.' : 'No pending friend requests.'}
                </div>
              ) : (
                pendingRequests.map((req) => (
                  <div key={req.id} className="p-2.5 rounded-xl bg-[#111117] border border-red-500/30 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-white shrink-0" style={{ backgroundColor: req.avatarColor }}>
                        {(isAr ? req.nameAr : req.name).slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold truncate">{isAr ? req.nameAr : req.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{isAr ? req.roleAr : req.role}</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{isAr ? req.messageAr : req.message}</p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onAcceptFriendRequest?.(req.id);
                          setSidebarTab('chats');
                        }}
                        className="flex-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                      >
                        {isAr ? 'قبول' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineFriendRequest?.(req.id)}
                        className="flex-1 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 font-semibold text-[10px] cursor-pointer"
                      >
                        {isAr ? 'رفض' : 'Decline'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {sidebarTab === 'group' && (
            <form
              className="space-y-2.5 text-xs p-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (!groupTitle.trim() || groupMembers.length < 2) return;
                onCreateGroupChat?.(groupTitle.trim(), groupMembers);
                setGroupTitle('');
                setGroupMembers([]);
                setSidebarTab('chats');
              }}
            >
              <div className="font-bold text-white">{isAr ? 'إنشاء قروب جديد' : 'Create Group Chat'}</div>
              <input
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder={isAr ? 'اسم القروب...' : 'Group chat name...'}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#111117] border border-white/15 text-white"
              />
              <div className="space-y-1">
                <div className="text-[10px] text-slate-400">{isAr ? 'اختر صديقين على الأقل:' : 'Pick at least 2 friends:'}</div>
                {addedFriends.map((fr) => {
                  const checked = groupMembers.includes(fr.id);
                  return (
                    <label key={fr.id} className="flex items-center gap-2 p-1.5 rounded-lg bg-white/5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setGroupMembers((prev) => (checked ? prev.filter((id) => id !== fr.id) : [...prev, fr.id]))
                        }
                        className="accent-red-500"
                      />
                      <span className="truncate">{isAr ? fr.nameAr : fr.name}</span>
                    </label>
                  );
                })}
              </div>
              <button
                type="submit"
                disabled={!groupTitle.trim() || groupMembers.length < 2}
                className="w-full py-1.5 rounded-lg glass-accent disabled:opacity-45 text-white font-bold cursor-pointer"
              >
                {isAr ? 'إنشاء القروب' : 'Create Group'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Conversation view */}
      {thread ? (
        <div className="flex flex-col h-full overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between bg-[#0e0e14] shrink-0">
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <span>{thread.title}</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${aiOnline ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-white/10 border-white/15 text-slate-300'}`}>
                  {aiOnline ? (isAr ? 'رد ذكي' : 'Live AI') : (isAr ? 'سياقي' : 'Contextual')}
                </span>
              </div>
              <div className="text-[10px] text-slate-400">{thread.isGroup ? (isAr ? 'محادثة جماعية' : 'Group chat') : thread.online ? (isAr ? 'متصل الآن' : 'Online now') : thread.lastSeenLabel}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" title="Mute" onClick={() => onToggleMuteThread(thread.id)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
                {thread.muted ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
              </button>
              <button type="button" title="Block" onClick={() => onBlockThread(thread.id)} className="p-1.5 rounded-lg hover:bg-white/10 text-amber-300 cursor-pointer">
                <Ban className="w-3.5 h-3.5" />
              </button>
              <button type="button" title="Delete" onClick={() => onDeleteThread(thread.id)} className="p-1.5 rounded-lg hover:bg-white/10 text-rose-400 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto os-scroll p-3.5 flex flex-col gap-2">
            {thread.messages.map((m) => (
              <div
                key={m.id}
                onClick={() => m.senderId !== 'player' && setReplyQuote(m.text.slice(0, 48))}
                className={`max-w-[82%] rounded-xl px-3 py-2 text-xs flex flex-col gap-1 cursor-pointer ${
                  m.senderId === 'player'
                    ? 'self-end glass-accent text-white font-medium'
                    : 'self-start bg-[#14141c] text-slate-100 border border-white/10 hover:border-red-400/40'
                }`}
              >
                {m.senderId !== 'player' && <span className="text-[10px] text-red-300 font-semibold">{m.senderName}</span>}
                <span>{m.text}</span>
                {m.type === 'image' && (
                  <div className="mt-1 h-20 w-44 rounded-lg bg-gradient-to-br from-red-700 to-zinc-900 flex items-center justify-center text-white text-[11px] font-semibold">
                    {m.attachmentTitle || (isAr ? 'صورة الاستوديو' : 'Setup Snapshot')}
                  </div>
                )}
                {m.type === 'video_link' && (
                  <div className="mt-1 px-2 py-1.5 rounded bg-black/25 text-[11px] flex items-center gap-1.5">
                    <Link2 className="w-3 h-3" /> {m.attachmentTitle}
                  </div>
                )}
                {(m.type === 'collab_offer' || m.type === 'sponsor_offer') && !m.offerAccepted && !m.offerDeclined && (
                  <div className="flex gap-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onRespondOffer(thread.id, m.id, true); }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> {isAr ? `قبول (+$${m.offerReward})` : `Accept (+$${m.offerReward})`}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onRespondOffer(thread.id, m.id, false); }}
                      className="px-2.5 py-1 rounded-lg bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" /> {isAr ? 'رفض' : 'Decline'}
                    </button>
                  </div>
                )}
                {m.offerAccepted && <span className="text-[10px] text-emerald-400 font-semibold">{isAr ? 'تم قبول العرض!' : 'Offer accepted!'}</span>}
                {m.offerDeclined && <span className="text-[10px] text-slate-400">{isAr ? 'تم رفض العرض' : 'Offer declined'}</span>}
                <span className="text-[9px] opacity-60 self-end">{m.timestamp}</span>
              </div>
            ))}
          </div>

          {replyQuote && (
            <div className="px-3 py-1 bg-[#111117] border-t border-white/10 text-[10px] text-red-300 flex items-center justify-between">
              <span className="truncate">{isAr ? 'رد على:' : 'Replying to:'} "{replyQuote}..."</span>
              <button type="button" onClick={() => setReplyQuote(null)} className="text-slate-400 hover:text-white"><X className="w-3 h-3" /></button>
            </div>
          )}

          {showEmoji && (
            <div className="px-3 py-1.5 border-t border-white/10 flex gap-2 bg-[#111117]">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setDraft((d) => `${d}${em}`);
                    setShowEmoji(false);
                  }}
                  className="text-base hover:scale-125 transition-transform cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              const finalTxt = replyQuote ? `↩ "${replyQuote.slice(0, 24)}" — ${draft.trim()}` : draft.trim();
              onSendMessage(thread.id, finalTxt, 'text');
              setDraft('');
              setReplyQuote(null);
            }}
            className="p-2.5 border-t border-white/10 flex items-center gap-1.5 bg-[#0d0d13]"
          >
            <button type="button" title="Emoji" onClick={() => setShowEmoji((v) => !v)} className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
              <Smile className="w-4 h-4" />
            </button>
            <button
              type="button"
              title={isAr ? 'إرسال صورة' : 'Send Setup Image'}
              onClick={() => onSendMessage(thread.id, isAr ? 'شاهد تجهيزات غرفتي الجديدة!' : 'Check out my gaming room setup!', 'image', isAr ? 'صورة الاستوديو' : 'Studio Setup Photo')}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              <Image className="w-4 h-4" />
            </button>
            <button
              type="button"
              title={isAr ? 'مشاركة فيديو' : 'Share Latest Video'}
              onClick={() =>
                onSendMessage(
                  thread.id,
                  latestVideo ? (isAr ? 'نزلت فيديو جديد!' : 'Just dropped a new video!') : (isAr ? 'أعمل على الفيديو القادم الآن!' : 'Working on my next upload right now!'),
                  latestVideo ? 'video_link' : 'text',
                  latestVideo?.title,
                )
              }
              className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isAr ? 'اكتب رسالة...' : 'Write a message...'}
              className="flex-1 bg-[#14141c] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg glass-accent text-white font-bold text-xs flex items-center gap-1 cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex items-center justify-center text-sm text-slate-400">{isAr ? 'لا توجد محادثات نشطة.' : 'No active conversations.'}</div>
      )}
    </div>
  );
}
