import React, { useState } from 'react';
import {
  FileVideo,
  Folder,
  Gamepad2,
  Globe,
  HardDrive,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Language, MahdiGame, OSAppId, RecycleItem, VideoRecord } from '../../../types/game';

export const FileExplorerApp: React.FC<{
  lang: Language;
  videos: VideoRecord[];
  installedGameIds: string[];
  onDeleteToRecycle: (item: RecycleItem) => void;
}> = ({ lang, videos, installedGameIds, onDeleteToRecycle }) => {
  const isAr = lang === 'ar';
  const [folder, setFolder] = useState<'videos' | 'games' | 'docs'>('videos');
  return (
    <div className="h-full flex bg-slate-950/95 text-slate-100 text-xs">
      <div className="w-36 border-r border-white/10 p-2 space-y-1 bg-slate-900/60">
        <button onClick={() => setFolder('videos')} className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg ${folder === 'videos' ? 'bg-sky-500/20 text-sky-300' : 'hover:bg-white/5'}`}>
          <FileVideo className="w-4 h-4" /> {isAr ? 'الفيديوهات' : 'Videos'}
        </button>
        <button onClick={() => setFolder('games')} className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg ${folder === 'games' ? 'bg-sky-500/20 text-sky-300' : 'hover:bg-white/5'}`}>
          <HardDrive className="w-4 h-4" /> {isAr ? 'الألعاب' : 'Games'}
        </button>
        <button onClick={() => setFolder('docs')} className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg ${folder === 'docs' ? 'bg-sky-500/20 text-sky-300' : 'hover:bg-white/5'}`}>
          <Folder className="w-4 h-4" /> {isAr ? 'المستندات' : 'Documents'}
        </button>
      </div>
      <div className="flex-1 p-3 overflow-y-auto">
        <div className="text-slate-400 mb-2 font-mono text-[11px]">C:\CreatorOS\{folder === 'videos' ? 'Videos' : folder === 'games' ? 'Games' : 'Documents'}</div>
        {folder === 'videos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {videos.length === 0 && <div className="text-slate-500">{isAr ? 'المجلد فارغ.' : 'Folder is empty.'}</div>}
            {videos.map((v) => (
              <div key={v.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div className="truncate">
                  <div className="font-semibold truncate">{v.title}.mp4</div>
                  <div className="text-[10px] text-slate-400">{Math.max(45, v.quality * 4)} MB</div>
                </div>
                <button
                  onClick={() => onDeleteToRecycle({ id: `rec_${Date.now()}`, name: `${v.title}.mp4`, type: 'video', sizeLabel: `${Math.max(45, v.quality * 4)} MB`, deletedAt: isAr ? 'الآن' : 'Now' })}
                  className="p-1.5 rounded bg-white/5 hover:bg-rose-500/30 text-slate-400 hover:text-rose-200"
                  title={isAr ? 'نقل إلى سلة المحذوفات' : 'Move to Recycle Bin'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {folder === 'games' && (
          <div className="space-y-2">
            {installedGameIds.length === 0 && <div className="text-slate-500">{isAr ? 'لا توجد ألعاب مثبتة بعد. زر MAHDI TV.' : 'No installed games yet. Visit MAHDI TV in Browser.'}</div>}
            {installedGameIds.map((gid) => (
              <div key={gid} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span>{gid}</span>
              </div>
            ))}
          </div>
        )}
        {folder === 'docs' && (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">{isAr ? 'خطة_القناة_2026.txt — 12 KB' : 'Channel_Plan_2026.txt — 12 KB'}</div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">{isAr ? 'كلمات_المرور_الآمنة.txt — 4 KB' : 'Stream_Checklist.txt — 4 KB'}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export const BrowserApp: React.FC<{
  lang: Language;
  cash: number;
  installedGameIds: string[];
  onBuyAndInstall: (game: MahdiGame) => void;
  onUninstall: (gameId: string) => void;
  onOpenApp: (id: OSAppId) => void;
  onLaunchGame?: (game: MahdiGame) => void;
}> = ({ lang, installedGameIds, onOpenApp }) => {
  const isAr = lang === 'ar';
  const [url, setUrl] = useState<'gamestore' | 'bookmarks'>('gamestore');
  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100">
      <div className="px-2 py-1.5 bg-slate-900 border-b border-white/10 flex items-center gap-2 text-xs">
        <button type="button" onClick={() => setUrl('gamestore')} className="p-1 rounded hover:bg-white/10 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
        <div className="flex-1 px-3 py-1 rounded-full bg-slate-950 border border-white/15 flex items-center gap-2 text-[11px] font-mono text-sky-300">
          <Globe className="w-3.5 h-3.5" />
          <span>{url === 'gamestore' ? 'https://gamestore.lifegamer' : 'https://bookmarks.creatoros'}</span>
        </div>
        <button type="button" onClick={() => setUrl('gamestore')} className={`px-2 py-1 rounded-lg cursor-pointer ${url === 'gamestore' ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/10'}`}>Game Store</button>
        <button type="button" onClick={() => setUrl('bookmarks')} className={`px-2 py-1 rounded-lg cursor-pointer ${url === 'bookmarks' ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/10'}`}>{isAr ? 'مفضلة' : 'Sites'}</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {url === 'gamestore' ? (
          <div className="rounded-2xl bg-indigo-950/50 border border-indigo-400/30 p-6 flex flex-col items-start gap-3">
            <div className="flex items-center gap-2 text-indigo-300 font-bold text-base">
              <Gamepad2 className="w-5 h-5" /> {isAr ? 'متجر الألعاب الرسمي (Game Store)' : 'Official LIFE GAMER Game Store'}
            </div>
            <p className="text-xs text-slate-300">
              {isAr
                ? `لديك ${installedGameIds.length} ألعاب مثبتة حالياً. افتح تطبيق Game Store لتصفح العروض والتعديلات والمكتبة.`
                : `You currently have ${installedGameIds.length} installed games. Open Game Store for downloads, deals, mods, and system checks.`}
            </p>
            <button
              type="button"
              onClick={() => onOpenApp('gamestore')}
              className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer"
            >
              {isAr ? 'فتح Game Store' : 'Launch Game Store'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { name: 'Game Store', desc: isAr ? 'متجر الألعاب والتعديلات' : 'Games Store & Mods', action: () => onOpenApp('gamestore') },
              { name: 'YouTube Studio', desc: isAr ? 'إدارة قناتك والمونتاج' : 'Manage Channel & Video Editor', action: () => onOpenApp('youtube') },
              { name: 'Amazon 3D', desc: isAr ? 'تسوّق معداتك' : 'Order 3D Gear & Furniture', action: () => onOpenApp('amazon') },
              { name: 'TikTok', desc: isAr ? 'مقاطع قصيرة وبث' : 'For You, Live & Creator Tools', action: () => onOpenApp('tiktok') },
            ].map((s) => (
              <button key={s.name} type="button" onClick={s.action} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left cursor-pointer">
                <div className="font-bold text-sm">{s.name}</div>
                <div className="text-slate-400 mt-0.5">{s.desc}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const AppStoreApp: React.FC<{
  lang: Language;
  onOpenApp: (id: OSAppId) => void;
}> = ({ lang, onOpenApp }) => {
  const isAr = lang === 'ar';
  const apps: { id: OSAppId; name: string; desc: string }[] = [
    { id: 'youtube', name: 'YouTube Studio & Editor', desc: isAr ? 'التسجيل، المونتاج، النشر والتحليلات' : 'Upload, Video Editor, Shorts & Analytics' },
    { id: 'live', name: 'Creator LIVE', desc: isAr ? 'بث مباشر في الخلفية' : 'Live Stream Studio & Moderation' },
    { id: 'tiktok', name: 'TikTok', desc: isAr ? 'مقاطع قصيرة وتفاعل' : 'For You, Live, Upload & Profile' },
    { id: 'instagram', name: 'Instagram', desc: isAr ? 'القصص والريلز والرسائل' : 'Feed, Reels, Stories & Direct Messages' },
    { id: 'gamestore', name: 'Game Store', desc: isAr ? 'متجر الألعاب والتحميلات' : 'Games Store, Library & Safe Mods' },
    { id: 'companion', name: 'Rafeek AI', desc: isAr ? 'المساعد الذكي والشخصية ثلاثية الأبعاد' : 'Smart Creator Assistant & 3D Friend' },
    { id: 'amazon', name: 'Amazon 3D', desc: isAr ? 'توصيل خلال 10 ثوانٍ' : '10-Second Doorstep 3D Delivery' },
  ];
  return (
    <div className="h-full p-3 bg-slate-950 text-slate-100 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      {apps.map((a) => (
        <div key={a.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-bold text-sm">
              <ShoppingBag className="w-4 h-4 text-sky-400" /> {a.name}
            </div>
            <div className="text-slate-400 mt-1">{a.desc}</div>
          </div>
          <button type="button" onClick={() => onOpenApp(a.id)} className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer">
            {isAr ? 'فتح التطبيق' : 'Open App'}
          </button>
        </div>
      ))}
    </div>
  );
};

export const RecycleBinApp: React.FC<{
  lang: Language;
  items: RecycleItem[];
  onRestore: (id: string) => void;
  onEmpty: () => void;
}> = ({ lang, items, onRestore, onEmpty }) => {
  const isAr = lang === 'ar';
  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 text-xs">
      <div className="p-2.5 border-b border-white/10 flex items-center justify-between bg-slate-900/70">
        <span className="font-bold">{isAr ? 'سلة المحذوفات' : 'Recycle Bin'} ({items.length})</span>
        <button onClick={onEmpty} disabled={items.length === 0} className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 disabled:opacity-40 font-semibold">
          {isAr ? 'إفراغ السلة' : 'Empty Bin'}
        </button>
      </div>
      <div className="flex-1 p-3 overflow-y-auto space-y-2">
        {items.length === 0 && <div className="text-center py-10 text-slate-500">{isAr ? 'السلة فارغة.' : 'Recycle Bin is empty.'}</div>}
        {items.map((it) => (
          <div key={it.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold">{it.name}</div>
              <div className="text-[10px] text-slate-400">{it.sizeLabel} · {it.deletedAt}</div>
            </div>
            <button onClick={() => onRestore(it.id)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold">
              <RotateCcw className="w-3 h-3" /> {isAr ? 'استعادة' : 'Restore'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
