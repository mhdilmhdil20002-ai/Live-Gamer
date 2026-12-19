import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { GameSaveData } from '../../../types/game';
import { formatCompact } from '../../../game/rules';
import { IOSSystemState } from '../types';
import { ThemeManager } from '../managers';

interface SocialProps {
  save: GameSaveData;
  state: IOSSystemState;
  onBack: () => void;
  onSendMessage: (threadId: string, text: string) => void;
  onLikeTikTok: (postId: string) => void;
  onViewSnap: (snapId: string) => void;
  onOpenPcApp: (app: 'messages' | 'tiktok' | 'snapchat' | 'spotify') => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onStartFriendDm?: (friendId: string) => void;
  onOpenMessages?: () => void;
}

function Header({
  title,
  onBack,
  right,
  theme,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
  theme: 'dark' | 'light';
}) {
  const t = ThemeManager.getTokens(theme);
  return (
    <div className={`flex items-center justify-between px-3 py-2.5 border-b ${t.hairline} shrink-0`}>
      <button type="button" onClick={onBack} className="flex items-center gap-0.5 text-xs font-semibold text-sky-500 cursor-pointer">
        <ChevronLeft className="w-4 h-4" />
        <span>Home</span>
      </button>
      <span className="text-xs font-bold">{title}</span>
      <div className="min-w-[44px] flex justify-end">{right}</div>
    </div>
  );
}

export function IOSMessagesApp({ save, state, onBack, onSendMessage, onOpenPcApp }: SocialProps) {
  const [activeThreadId, setActiveThreadId] = useState(save.threads[0]?.id ?? '');
  const [draft, setDraft] = useState('');
  const t = ThemeManager.getTokens(state.settings.theme);
  const activeThread = save.threads.find((th) => th.id === activeThreadId) ?? save.threads[0];

  return (
    <div data-testid="ios-messages-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <Header
        title="Messages"
        onBack={onBack}
        theme={state.settings.theme}
        right={
          <button type="button" onClick={() => onOpenPcApp('messages')} className="text-[10px] text-sky-500 font-semibold cursor-pointer">
            Hub
          </button>
        }
      />
      {activeThread && (
        <div className="flex-1 flex flex-col p-3 gap-2 overflow-hidden">
          <select
            value={activeThread.id}
            onChange={(e) => setActiveThreadId(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs ${t.surface}`}
          >
            {save.threads.filter((th) => !th.blocked).map((th) => (
              <option key={th.id} value={th.id}>{th.title}</option>
            ))}
          </select>

          <div className="flex-1 overflow-y-auto os-scroll flex flex-col gap-1.5">
            {activeThread.messages.map((m) => (
              <div
                key={m.id}
                className={`px-3 py-1.5 rounded-2xl text-[11px] max-w-[85%] ${
                  m.senderId === 'player'
                    ? 'self-end bg-emerald-500 text-white font-medium'
                    : `self-start ${t.subtleSurface}`
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              onSendMessage(activeThread.id, draft.trim());
              setDraft('');
            }}
            className="flex gap-1.5"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message..."
              className={`flex-1 rounded-full border px-3 py-1.5 text-xs ${t.surface}`}
            />
            <button type="submit" className="px-3 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-bold cursor-pointer">
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function IOSFriendsApp({
  save,
  state,
  onBack,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onStartFriendDm,
  onOpenMessages,
}: SocialProps) {
  const t = ThemeManager.getTokens(state.settings.theme);
  const pending = (save.friendRequests ?? []).filter((r) => r.status === 'pending');
  const added = (save.friendsList ?? []).filter((f) => f.isAdded);

  return (
    <div data-testid="ios-friends-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <Header title="Friends" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2.5 text-xs">
        {pending.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase text-rose-500">Requests ({pending.length})</div>
            {pending.map((req) => (
              <div key={req.id} className={`rounded-2xl border p-2.5 space-y-1.5 ${t.surface}`}>
                <div className="font-bold">{state.settings.language === 'ar' ? req.nameAr : req.name}</div>
                <div className={`text-[10px] ${t.mutedText}`}>
                  {state.settings.language === 'ar' ? req.messageAr : req.message}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAcceptFriendRequest?.(req.id)}
                    className="flex-1 py-1 rounded-lg bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineFriendRequest?.(req.id)}
                    className={`flex-1 py-1 rounded-lg text-[10px] cursor-pointer ${t.subtleSurface}`}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className={`text-[10px] font-bold uppercase ${t.mutedText}`}>Friends ({added.length})</div>
        {added.map((fr) => (
          <div key={fr.id} className={`rounded-2xl border p-2.5 flex items-center justify-between ${t.surface}`}>
            <div className="min-w-0">
              <div className="font-bold truncate flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${fr.online ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                <span>{state.settings.language === 'ar' ? fr.nameAr : fr.name}</span>
              </div>
              <div className={`text-[10px] truncate ${t.mutedText}`}>
                {state.settings.language === 'ar' ? fr.roleAr : fr.role}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onStartFriendDm?.(fr.id);
                onOpenMessages?.();
              }}
              className="px-2.5 py-1 rounded-full bg-sky-500 text-white text-[10px] font-bold cursor-pointer"
            >
              DM
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IOSTikTokApp({ save, state, onBack, onLikeTikTok }: SocialProps) {
  return (
    <div data-testid="ios-tiktok-app" className="flex-1 flex flex-col overflow-hidden bg-black text-white">
      <Header
        title="TikTok"
        onBack={onBack}
        theme="dark"
        right={<span className="text-[10px] font-mono-num text-slate-400">{save.tiktokFollowers}</span>}
      />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2.5">
        {save.tiktokPosts.map((p) => (
          <div key={p.id} className="rounded-2xl p-3 text-white flex flex-col gap-2" style={{ background: p.color }}>
            <div className="text-xs font-bold">
              {p.author} <span className="opacity-75 font-normal">{p.handle}</span>
            </div>
            <p className="text-xs leading-snug">{p.caption}</p>
            <div className="flex justify-between items-center text-[11px]">
              <span className="font-mono-num">{formatCompact(p.views)} views</span>
              <button
                type="button"
                onClick={() => onLikeTikTok(p.id)}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  p.liked ? 'bg-white text-rose-600 font-bold' : 'bg-black/35 text-white'
                }`}
              >
                ♥ {formatCompact(p.likes)}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IOSSnapApp({ save, state, onBack, onViewSnap }: SocialProps) {
  const t = ThemeManager.getTokens(state.settings.theme);
  return (
    <div data-testid="ios-snap-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      <Header title="Snapchat" onBack={onBack} theme={state.settings.theme} />
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2">
        {save.snapStories.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => onViewSnap(st.id)}
            className={`w-full p-2.5 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer ${t.surface}`}
          >
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 border-2 ${
                st.viewed ? 'border-slate-500' : 'border-amber-400'
              }`}
              style={{ backgroundColor: st.color }}
            >
              {st.initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {st.author} · {st.timeAgo}
              </div>
              <div className={`text-[11px] truncate ${t.mutedText}`}>{st.caption}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
