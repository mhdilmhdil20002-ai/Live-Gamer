import { useMemo, useState } from 'react';
import { ShoppingBag, Check, Package, Clock, Truck, Box, Search, Tag, Move } from 'lucide-react';
import { CATALOG_ITEMS } from '../../../data/catalog';
import { CatalogItem, GameSaveData } from '../../../types/game';
import { getPriceTierLabel, getSellRefund } from '../../../game/rules';
import { ProductVisual } from './ProductVisual';
import { Product3DPreview } from './Product3DPreview';

interface AmazonAppProps {
  save: GameSaveData;
  onOrderItem: (item: CatalogItem) => void;
  onEquipOwned: (item: CatalogItem) => void;
  onSellItem?: (item: CatalogItem) => void;
  onPlaceItemInRoom?: (item: CatalogItem) => void;
}

type StoreFilter =
  | 'all'
  | 'pc'
  | 'keyboard'
  | 'mouse'
  | 'monitor'
  | 'desk'
  | 'mic'
  | 'headset'
  | 'controller'
  | 'green_screen'
  | 'furniture'
  | 'lighting'
  | 'storage'
  | 'window'
  | 'kitchen'
  | 'bathroom'
  | 'water_cooler'
  | 'decor';

export function AmazonApp({ save, onOrderItem, onEquipOwned, onSellItem, onPlaceItemInRoom }: AmazonAppProps) {
  const [filter, setFilter] = useState<StoreFilter>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'quality'>('featured');
  const [inspectItem, setInspectItem] = useState<CatalogItem | null>(null);
  const lang = save.settings.language;
  const isAr = lang === 'ar';

  const filterList: { id: StoreFilter; en: string; ar: string }[] = [
    { id: 'all', en: 'All', ar: 'الكل' },
    { id: 'pc', en: 'Gaming PCs', ar: 'حواسيب' },
    { id: 'keyboard', en: 'Keyboards', ar: 'كيبورد' },
    { id: 'mouse', en: 'Gaming Mice', ar: 'ماوس' },
    { id: 'monitor', en: 'Monitors', ar: 'شاشات' },
    { id: 'desk', en: 'Gaming Desks', ar: 'مكاتب' },
    { id: 'mic', en: 'Microphones', ar: 'مايكروفون' },
    { id: 'headset', en: 'Headphones', ar: 'سماعات' },
    { id: 'controller', en: 'Controllers', ar: 'يد تحكم' },
    { id: 'green_screen', en: 'Green Screen', ar: 'كروما خضراء' },
    { id: 'lighting', en: 'Lighting & LED', ar: 'الإضاءة والنيون' },
    { id: 'furniture', en: 'Furniture', ar: 'أثاث' },
    { id: 'storage', en: 'Storage & Wardrobes', ar: 'خزائن وتخزين' },
    { id: 'window', en: 'Windows', ar: 'نوافذ' },
    { id: 'kitchen', en: 'Kitchen Equipment', ar: 'مطبخ' },
    { id: 'bathroom', en: 'Bathroom Equipment', ar: 'حمام' },
    { id: 'water_cooler', en: 'Water Coolers', ar: 'براد ماء' },
    { id: 'decor', en: 'Decorations', ar: 'ديكور' },
  ];

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = CATALOG_ITEMS.filter((item) => {
      if (filter !== 'all') {
        if (filter === 'furniture') {
          if (item.category !== 'furniture' || item.slot === 'desk') return false;
        } else if (filter === 'lighting') {
          if (
            item.category !== 'lighting' &&
            item.slot !== 'lighting' &&
            item.slot !== 'ceiling_light' &&
            item.slot !== 'floor_lamp'
          ) {
            return false;
          }
        } else if (filter === 'storage') {
          if (item.slot !== 'wardrobe' && item.slot !== 'storage_unit' && item.slot !== 'cabinet') return false;
        } else if (filter === 'window') {
          if (item.slot !== 'window') return false;
        } else if (filter === 'kitchen') {
          if (
            item.category !== 'kitchen' &&
            item.slot !== 'kitchen' &&
            item.slot !== 'oven' &&
            item.slot !== 'sink'
          ) {
            return false;
          }
        } else if (filter === 'bathroom') {
          if (
            item.category !== 'bathroom' &&
            item.slot !== 'bathroom' &&
            item.slot !== 'bathtub' &&
            item.slot !== 'mirror'
          ) {
            return false;
          }
        } else if (filter === 'water_cooler') {
          if (item.slot !== 'water_cooler' && item.category !== 'water_cooler') return false;
        } else if (filter === 'decor') {
          if (item.category !== 'decor' && item.category !== 'apartment' && item.slot !== 'green_screen') return false;
        } else if (item.slot !== filter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.nameAr.includes(q) ||
        (item.specs || '').toLowerCase().includes(q) ||
        (item.pcSpecs?.cpu || '').toLowerCase().includes(q) ||
        (item.pcSpecs?.gpu || '').toLowerCase().includes(q) ||
        (item.priceTier || '').toLowerCase().includes(q)
      );
    });
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'quality') return [...list].sort((a, b) => b.qualityBonus - a.qualityBonus);
    return list;
  }, [filter, search, sortBy]);

  const tierBadgeClass = (tier?: CatalogItem['priceTier']) => {
    switch (tier) {
      case 'luxury': return 'bg-amber-500/25 text-amber-200 border border-amber-400/40';
      case 'pro': return 'bg-purple-500/25 text-purple-200 border border-purple-400/40';
      case 'premium': return 'bg-sky-500/25 text-sky-200 border border-sky-400/40';
      case 'highend': return 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40';
      case 'cheap': return 'bg-slate-600/35 text-slate-300';
      default: return 'bg-slate-700/60 text-slate-200';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header + Search + Sort */}
      <div className="px-4 py-2.5 border-b border-white/10 bg-slate-900/80 flex flex-col gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-amber-400 font-display font-bold text-sm mr-1">
            <ShoppingBag className="w-4 h-4" /> Amazon 3D
          </div>
          <div className="relative flex-1 min-w-[140px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث في المعدات...' : 'Search 100+ 3D items...'}
              className="w-full pl-8 pr-3 py-1 rounded-lg bg-slate-800 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/50"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2 py-1 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-200 focus:outline-none"
          >
            <option value="featured">{isAr ? 'الترتيب: مميز' : 'Sort: Featured'}</option>
            <option value="price_asc">{isAr ? 'السعر: الأرخص' : 'Price: Low → High'}</option>
            <option value="price_desc">{isAr ? 'السعر: الأغلى' : 'Price: High → Low'}</option>
            <option value="quality">{isAr ? 'الأعلى جودة' : 'Highest Quality'}</option>
          </select>
          <span className="text-[11px] text-slate-400">{items.length}</span>
          <div className="ml-auto font-mono-num text-xs font-bold text-emerald-400">
            ${Math.round(save.cash)}
          </div>
        </div>

        {/* Category ribbon */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 os-scroll">
          {filterList.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer whitespace-nowrap shrink-0 transition ${
                filter === f.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-white/10 bg-slate-800/40'
              }`}
            >
              {isAr ? f.ar : f.en}
            </button>
          ))}
        </div>
      </div>

      {/* Live 10-second Delivery Tracker */}
      {save.pendingDeliveries.length > 0 && (
        <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-400/25 flex flex-wrap items-center gap-2 text-xs shrink-0">
          <Truck className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="flex flex-wrap gap-2">
            {save.pendingDeliveries.map((d) => (
              <span
                key={d.id}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 ${
                  d.status === 'arrived'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'bg-slate-900/80 text-amber-200 border border-amber-400/30'
                }`}
              >
                {d.status === 'arrived' ? (
                  <>
                    <Package className="w-3.5 h-3.5" />
                    {isAr ? `وصل عند الباب: ${d.itemName}` : `At Front Door: ${d.itemName}`}
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    {d.itemName} · {Math.ceil(d.remainingSec)}s
                  </>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Items Grid */}
      <div className="flex-1 overflow-y-auto os-scroll p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
        {items.map((item) => {
          const owned = save.ownedItemIds.includes(item.id);
          const equipped = save.equipped[item.slot] === item.id;
          const pending = save.pendingDeliveries.find((d) => d.itemId === item.id);
          const canAfford = save.cash >= item.price;

          return (
            <div
              key={item.id}
              className="rounded-xl bg-slate-800/75 border border-white/10 p-2.5 flex flex-col gap-2 hover:border-amber-400/45 transition"
            >
              <div className="cursor-pointer relative group" onClick={() => setInspectItem(item)}>
                <ProductVisual slot={item.slot} itemId={item.id} item={item} className="w-full h-24" />
                <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-semibold ${tierBadgeClass(item.priceTier)}`}>
                  {getPriceTierLabel(item.priceTier, lang)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setInspectItem(item);
                  }}
                  className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 hover:bg-amber-500 hover:text-slate-950 text-[10px] text-white font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <Box className="w-3 h-3" /> 3D
                </button>
              </div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{isAr ? item.nameAr : item.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {item.specs || (isAr ? `+${item.qualityBonus} جودة` : `+${item.qualityBonus} quality`)}
                  </div>
                </div>
                <div className="font-mono-num text-xs font-bold text-amber-400 shrink-0">${item.price}</div>
              </div>
              {item.pcSpecs && (
                <div className="rounded-lg bg-slate-900/75 border border-white/10 px-2 py-1 text-[10px] text-sky-200/90 leading-snug">
                  <div className="truncate">{item.pcSpecs.cpu} · {item.pcSpecs.gpu}</div>
                  <div className="truncate text-slate-400">{item.pcSpecs.ram} · {item.pcSpecs.storage}</div>
                </div>
              )}
              <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">{isAr ? item.descriptionAr : item.description}</p>
              <div className="mt-auto pt-1 flex flex-wrap items-center gap-1.5 justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => setInspectItem(item)}
                  className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 font-medium cursor-pointer flex items-center gap-1"
                >
                  <Box className="w-3 h-3" /> {isAr ? 'معاينة' : 'Inspect'}
                </button>

                <div className="flex flex-wrap items-center gap-1">
                  {owned && onPlaceItemInRoom && (
                    <button
                      type="button"
                      onClick={() => onPlaceItemInRoom(item)}
                      title={isAr ? 'وضع أو تحريك في الغرفة (R)' : 'Place or move in room (R)'}
                      className="px-2 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/35 text-indigo-100 font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <Move className="w-3 h-3" /> {isAr ? 'تحريك (R)' : 'Place (R)'}
                    </button>
                  )}
                  {owned && !equipped && onSellItem && (
                    <button
                      type="button"
                      onClick={() => onSellItem(item)}
                      title={isAr ? `بيع مقابل $${getSellRefund(item)}` : `Sell for $${getSellRefund(item)}`}
                      className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <Tag className="w-3 h-3" /> +${getSellRefund(item)}
                    </button>
                  )}
                  {equipped ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-600/30 text-emerald-300 font-semibold flex items-center gap-1">
                      <Check className="w-3 h-3" /> {isAr ? 'مثبت' : 'Equipped'}
                    </span>
                  ) : pending ? (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/25 text-amber-200 font-semibold">
                      {pending.status === 'arrived'
                        ? (isAr ? 'عند الباب' : 'At Door')
                        : `${Math.ceil(pending.remainingSec)}s`}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOwned(item)}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                    >
                      {isAr ? 'تثبيت' : 'Equip'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onOrderItem(item)}
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        canAfford
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isAr ? 'اطلب' : 'Buy'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Interactive 3D Product Preview Modal */}
      {inspectItem && (
        <Product3DPreview
          item={inspectItem}
          isAr={isAr}
          onClose={() => setInspectItem(null)}
        />
      )}
    </div>
  );
}
