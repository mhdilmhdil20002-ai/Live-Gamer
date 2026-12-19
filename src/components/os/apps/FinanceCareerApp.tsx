import { useState } from 'react';
import {
  Landmark,
  Receipt,
  ScrollText,
  Handshake,
  TrendingUp,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Trophy,
  Flame,
  DollarSign,
  Tag,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../../../data/catalog';
import { CatalogItem, GameSaveData, SponsorContract } from '../../../types/game';
import {
  createInitialBankState,
  formatCompact,
  getChannelRank,
  getSellRefund,
  isSponsorReadyToClaim,
} from '../../../game/rules';

type FinanceTab = 'bank' | 'bills' | 'ledger' | 'sponsors' | 'trends' | 'inventory';

interface FinanceCareerAppProps {
  save: GameSaveData;
  onTransfer: (direction: 'deposit' | 'withdraw', amount: number) => void;
  onPayBill: (billId: string, source: 'cash' | 'bank') => void;
  onAcceptSponsor: (sponsorId: string) => void;
  onClaimSponsor: (sponsorId: string) => void;
  onEquipItem: (item: CatalogItem) => void;
  onSellItem: (item: CatalogItem) => void;
}

export function FinanceCareerApp({
  save,
  onTransfer,
  onPayBill,
  onAcceptSponsor,
  onClaimSponsor,
  onEquipItem,
  onSellItem,
}: FinanceCareerAppProps) {
  const isAr = save.settings.language === 'ar';
  const [tab, setTab] = useState<FinanceTab>('bank');
  const [customAmt, setCustomAmt] = useState('100');

  const bank = save.bank ?? createInitialBankState();
  const bills = save.utilityBills ?? [];
  const unpaidBills = bills.filter((b) => !b.paid);
  const topics = save.trendingTopics ?? [];
  const competitors = save.competitors ?? [];
  const sponsors = save.sponsorContracts ?? [];
  const rank = getChannelRank(save.channel.subscribers, competitors);
  const totalCreators = competitors.length + 1;
  const dailyInterestPreview = bank.balance >= 50 ? Math.min(250, Math.round(bank.balance * bank.savingsApr * 100) / 100) : 0;
  const publishedCount = save.channel.videos.filter((v) => v.status === 'published').length;

  const parsedAmt = Math.max(1, Math.floor(Number(customAmt) || 0));

  const ownedItems = save.ownedItemIds
    .map((id) => CATALOG_ITEMS.find((c) => c.id === id))
    .filter((x): x is CatalogItem => Boolean(x));

  const tabs: { id: FinanceTab; label: string; labelAr: string; icon: typeof Landmark; badge?: number }[] = [
    { id: 'bank', label: 'Bank', labelAr: 'البنك', icon: Landmark },
    { id: 'bills', label: 'Bills', labelAr: 'الفواتير', icon: Receipt, badge: unpaidBills.length || undefined },
    { id: 'ledger', label: 'Ledger', labelAr: 'السجل', icon: ScrollText },
    {
      id: 'sponsors',
      label: 'Sponsors',
      labelAr: 'الرعايات',
      icon: Handshake,
      badge: sponsors.filter((s) => isSponsorReadyToClaim(s, publishedCount, save.streamsCompleted)).length || undefined,
    },
    { id: 'trends', label: 'Trends & Rivals', labelAr: 'الترند والمنافسون', icon: TrendingUp },
    { id: 'inventory', label: 'Inventory', labelAr: 'المخزون', icon: Package },
  ];

  return (
    <div className="h-full flex flex-col bg-[#0d0f16] text-slate-100 text-xs overflow-hidden">
      {/* Header summary strip */}
      <div className="px-4 py-3 border-b border-white/10 bg-[#121521] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-400" />
            {isAr ? 'البنك والمسيرة المهنية' : 'Creator Bank & Career'}
          </h3>
          <p className="text-[11px] text-slate-400">
            {isAr
              ? `اليوم ${save.day} · الترتيب #${rank} من ${totalCreators}`
              : `Day ${save.day} · Channel Rank #${rank} of ${totalCreators}`}
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono-num">
          <div className="px-3 py-1.5 rounded-lg bg-[#0a0c12] border border-emerald-500/30">
            <span className="text-[10px] text-slate-400 block">{isAr ? 'نقداً' : 'Cash'}</span>
            <span className="font-bold text-emerald-400">${Math.round(save.cash)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#0a0c12] border border-sky-500/30">
            <span className="text-[10px] text-slate-400 block">{isAr ? 'الحساب البنكي' : 'Bank'}</span>
            <span className="font-bold text-sky-300">${Math.round(bank.balance)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#0a0c12] border border-white/10 hidden sm:block">
            <span className="text-[10px] text-slate-400 block">{isAr ? 'التقييم الائتماني' : 'Credit'}</span>
            <span className="font-bold text-amber-300">{bank.creditScore}</span>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#10131e] flex flex-wrap gap-1.5 shrink-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isAr ? t.labelAr : t.label}</span>
              {t.badge ? (
                <span className="ml-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-[10px] font-bold text-white leading-none">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-3">
        {tab === 'bank' && (
          <div className="space-y-3 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#141826] border border-white/10 p-3">
                <div className="text-[10px] text-slate-400">{isAr ? 'إجمالي الثروة' : 'Net Worth'}</div>
                <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                  ${Math.round(save.cash + bank.balance)}
                </div>
              </div>
              <div className="rounded-xl bg-[#141826] border border-white/10 p-3">
                <div className="text-[10px] text-slate-400">{isAr ? 'العائد اليومي' : 'Daily Savings Yield'}</div>
                <div className="font-mono-num text-lg font-bold text-emerald-400 mt-0.5">
                  +${dailyInterestPreview.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  {(bank.savingsApr * 100).toFixed(1)}% / {isAr ? 'يوم (أقل رصيد $50)' : 'day (min $50)'}
                </div>
              </div>
              <div className="rounded-xl bg-[#141826] border border-white/10 p-3">
                <div className="text-[10px] text-slate-400">{isAr ? 'فواتير غير مدفوعة' : 'Unpaid Bills'}</div>
                <div className={`font-mono-num text-lg font-bold mt-0.5 ${unpaidBills.length > 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {unpaidBills.length} (${unpaidBills.reduce((a, b) => a + b.amount, 0)})
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#141826] border border-white/10 p-4 space-y-3">
              <div className="font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                {isAr ? 'إيداع وسحب فوري' : 'Instant Deposit & Withdrawal'}
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="number"
                  min={1}
                  value={customAmt}
                  onChange={(e) => setCustomAmt(e.target.value)}
                  className="w-32 px-3 py-2 rounded-lg bg-[#0b0e17] border border-white/15 text-white font-mono-num"
                />
                {[50, 100, 250, 500].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCustomAmt(String(v))}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 font-mono-num cursor-pointer"
                  >
                    ${v}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={save.cash < 1}
                  onClick={() => onTransfer('deposit', Math.min(Math.floor(save.cash), parsedAmt))}
                  className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  {isAr ? `إيداع $${Math.min(Math.floor(save.cash), parsedAmt)}` : `Deposit $${Math.min(Math.floor(save.cash), parsedAmt)}`}
                </button>
                <button
                  type="button"
                  disabled={bank.balance < 1}
                  onClick={() => onTransfer('withdraw', Math.min(Math.floor(bank.balance), parsedAmt))}
                  className="py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  {isAr ? `سحب $${Math.min(Math.floor(bank.balance), parsedAmt)}` : `Withdraw $${Math.min(Math.floor(bank.balance), parsedAmt)}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'bills' && (
          <div className="space-y-2.5 max-w-2xl">
            {bills.length === 0 ? (
              <div className="rounded-xl bg-[#141826] border border-white/10 p-6 text-center text-slate-400">
                {isAr ? 'لا توجد فواتير حالياً.' : 'No utility bills issued yet.'}
              </div>
            ) : (
              bills.map((bill) => {
                const overdue = !bill.paid && save.day > bill.dueDay;
                return (
                  <div
                    key={bill.id}
                    className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                      bill.paid
                        ? 'bg-[#121622] border-emerald-500/20 opacity-75'
                        : overdue
                          ? 'bg-rose-950/35 border-rose-500/50'
                          : 'bg-[#141826] border-white/10'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>{isAr ? bill.titleAr : bill.title}</span>
                        {bill.paid ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600/25 text-emerald-300 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> {isAr ? 'مدفوعة' : 'Paid'}
                          </span>
                        ) : overdue ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white font-bold">
                            {isAr ? 'متأخرة' : 'OVERDUE'}
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                            {isAr ? `تستحق يوم ${bill.dueDay}` : `Due Day ${bill.dueDay}`}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 font-mono-num">
                        ${bill.amount} · {bill.kind.toUpperCase()}
                      </div>
                    </div>
                    {!bill.paid && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={save.cash < bill.amount}
                          onClick={() => onPayBill(bill.id, 'cash')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                        >
                          {isAr ? 'دفع نقداً' : 'Pay Cash'}
                        </button>
                        <button
                          type="button"
                          disabled={bank.balance < bill.amount}
                          onClick={() => onPayBill(bill.id, 'bank')}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                        >
                          {isAr ? 'دفع بنكي' : 'Pay Bank'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'ledger' && (
          <div className="space-y-1.5 max-w-2xl">
            {bank.ledger.length === 0 ? (
              <div className="rounded-xl bg-[#141826] border border-white/10 p-6 text-center text-slate-400">
                {isAr ? 'لا توجد معاملات بعد.' : 'No transactions recorded yet.'}
              </div>
            ) : (
              bank.ledger.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-lg bg-[#141826] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{isAr ? tx.labelAr : tx.label}</div>
                    <div className="text-[10px] text-slate-400">
                      {isAr ? `يوم ${tx.day}` : `Day ${tx.day}`} · {tx.time} · {tx.category}
                    </div>
                  </div>
                  <div
                    className={`font-mono-num font-bold shrink-0 ${
                      tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {tx.amount >= 0 ? `+$${Math.round(tx.amount)}` : `-$${Math.round(Math.abs(tx.amount))}`}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'sponsors' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-3xl">
            {sponsors.map((sp: SponsorContract) => {
              const ready = isSponsorReadyToClaim(sp, publishedCount, save.streamsCompleted);
              const doneVids = Math.max(0, publishedCount - sp.startVideos);
              const doneStreams = Math.max(0, save.streamsCompleted - sp.startStreams);
              const canAccept = save.channel.subscribers >= sp.requiredSubs;
              const subPct = Math.min(100, Math.round((save.channel.subscribers / Math.max(1, sp.requiredSubs)) * 100));
              const vidPct = sp.requiredVideos > 0
                ? Math.min(100, Math.round(((sp.status === 'available' ? publishedCount : doneVids) / sp.requiredVideos) * 100))
                : 100;
              const strPct = sp.requiredStreams > 0
                ? Math.min(100, Math.round(((sp.status === 'available' ? save.streamsCompleted : doneStreams) / sp.requiredStreams) * 100))
                : 100;

              return (
                <div
                  key={sp.id}
                  className="rounded-xl bg-[#141826] border border-white/10 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-white text-sm">{isAr ? sp.brandAr : sp.brand}</div>
                        <div className="text-[10px] text-slate-400">{isAr ? sp.titleAr : sp.title}</div>
                      </div>
                      <span className="font-mono-num text-emerald-400 font-bold shrink-0">+${sp.rewardCash}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 space-y-1 font-mono-num">
                      <div className="flex justify-between">
                        <span>{isAr ? 'المشتركون' : 'Min Subscribers'}</span>
                        <span>{formatCompact(save.channel.subscribers)} / {formatCompact(sp.requiredSubs)} ({subPct}%)</span>
                      </div>
                      {sp.requiredVideos > 0 && (
                        <div className="flex justify-between">
                          <span>{isAr ? 'فيديوهات مطلوبة' : 'Videos Goal'}</span>
                          <span>{sp.status === 'available' ? sp.requiredVideos : `${Math.min(doneVids, sp.requiredVideos)} / ${sp.requiredVideos}`}</span>
                        </div>
                      )}
                      {sp.requiredStreams > 0 && (
                        <div className="flex justify-between">
                          <span>{isAr ? 'بثوث مطلوبة' : 'Streams Goal'}</span>
                          <span>{sp.status === 'available' ? sp.requiredStreams : `${Math.min(doneStreams, sp.requiredStreams)} / ${sp.requiredStreams}`}</span>
                        </div>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.round((subPct + vidPct + strPct) / 3)}%` }}
                      />
                    </div>
                  </div>
                  {sp.status === 'completed' ? (
                    <div className="py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 text-center font-bold flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {isAr ? 'تم الاستلام' : 'Completed'}
                    </div>
                  ) : sp.status === 'available' ? (
                    <button
                      type="button"
                      disabled={!canAccept}
                      onClick={() => onAcceptSponsor(sp.id)}
                      className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                    >
                      {canAccept
                        ? (isAr ? 'قبول العقد' : 'Accept Contract')
                        : (isAr ? `يحتاج ${sp.requiredSubs} مشترك` : `Needs ${sp.requiredSubs} subs`)}
                    </button>
                  ) : ready ? (
                    <button
                      type="button"
                      onClick={() => onClaimSponsor(sp.id)}
                      className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                    >
                      {isAr ? `استلام $${sp.rewardCash}` : `Claim $${sp.rewardCash} Reward`}
                    </button>
                  ) : (
                    <div className="py-1.5 rounded-lg bg-amber-500/15 text-amber-200 text-center font-semibold">
                      {isAr ? 'عقد نشط — أكمل المتطلبات' : 'Active — Complete goals'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'trends' && (
          <div className="space-y-4 max-w-3xl">
            <div className="space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-400" />
                {isAr ? `ترندات اليوم ${save.day}` : `Today's Trending Topics (Day ${save.day})`}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {topics.map((tp) => (
                  <div
                    key={tp.id}
                    className="rounded-xl bg-[#141826] border border-rose-500/30 p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-white">{isAr ? tp.titleAr : tp.title}</div>
                      <div className="text-[11px] text-slate-400">{tp.category} · {tp.tag}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-600/25 border border-rose-500/40 font-mono-num font-bold text-rose-300">
                      {tp.multiplier.toFixed(2)}×
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                {isAr ? 'ترتيب القنوات المنافسة' : 'Creator Leaderboard'}
              </div>
              <div className="space-y-1.5">
                {[
                  ...competitors.map((c) => ({
                    id: c.id,
                    name: c.name,
                    handle: c.handle,
                    subs: c.subscribers,
                    color: c.avatarColor,
                    isPlayer: false,
                    specialty: c.specialty,
                  })),
                  {
                    id: 'player',
                    name: `${save.channel.name} (${isAr ? 'أنت' : 'You'})`,
                    handle: save.channel.handle,
                    subs: save.channel.subscribers,
                    color: '#dc2626',
                    isPlayer: true,
                    specialty: 'Gaming',
                  },
                ]
                  .sort((a, b) => b.subs - a.subs)
                  .map((row, idx) => (
                    <div
                      key={row.id}
                      className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                        row.isPlayer
                          ? 'bg-red-950/35 border-red-500/50'
                          : 'bg-[#141826] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-num font-bold text-amber-300 w-6">#{idx + 1}</span>
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                          style={{ backgroundColor: row.color }}
                        >
                          {row.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{row.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {row.handle} · {row.specialty}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                        {formatCompact(row.subs)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'inventory' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-4xl">
            {ownedItems.length === 0 ? (
              <div className="col-span-full rounded-xl bg-[#141826] border border-white/10 p-6 text-center text-slate-400">
                {isAr ? 'لا تملك أي معدات بعد.' : 'No owned hardware yet.'}
              </div>
            ) : (
              ownedItems.map((item) => {
                const isEquipped = save.equipped[item.slot] === item.id;
                const refund = getSellRefund(item);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                      isEquipped ? 'bg-emerald-950/25 border-emerald-500/40' : 'bg-[#141826] border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-white">{isAr ? item.nameAr : item.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 font-mono-num text-amber-300 shrink-0">
                          T{item.tier}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <Tag className="w-3 h-3" /> {item.slot} · +{item.qualityBonus} Q
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {isEquipped ? (
                        <span className="flex-1 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 font-bold text-center">
                          {isAr ? 'مُركّب' : 'Equipped'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEquipItem(item)}
                          className="flex-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                        >
                          {isAr ? 'تركيب' : 'Equip'}
                        </button>
                      )}
                      {refund > 0 && !isEquipped && (
                        <button
                          type="button"
                          onClick={() => onSellItem(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/35 text-rose-200 font-semibold cursor-pointer font-mono-num"
                        >
                          ${refund}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
