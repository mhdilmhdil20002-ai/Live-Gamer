import React from 'react';
import { CatalogItem, UpgradeSlot } from '../../../types/game';

interface ProductVisualProps {
  slot: UpgradeSlot;
  itemId: string;
  item?: CatalogItem;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({ slot, itemId, item, className = 'w-full h-24' }) => {
  const variant = item?.variant || itemId;
  const bodyHex = item?.colorHex || '#0f172a';
  const accent = item?.accentHex || (itemId.includes('gold') || itemId.includes('pro') || itemId.includes('luxury') ? '#f59e0b' : '#38bdf8');
  const isLight = bodyHex.toLowerCase() > '#bbbbbb' || itemId.includes('white');
  const uid = itemId.replace(/[^a-zA-Z0-9]/g, '');

  const renderShape = () => {
    switch (slot) {
      case 'pc': {
        const isMini = variant.includes('mini');
        const isWater = variant.includes('water');
        const isDual = variant.includes('dual_chamber') || variant.includes('panoramic');
        const cw = isDual ? 60 : isMini ? 38 : 48;
        const ch = isMini ? 44 : 62;
        const cx = 60 - cw / 2;
        const cy = 72 - ch;
        return (
          <g>
            {/* Chassis body */}
            <rect x={cx} y={cy} width={cw} height={ch} rx={variant.includes('future') ? 8 : 4} fill={bodyHex} stroke={accent} strokeWidth={isDual ? 2.2 : 1.6} />
            {/* Tempered glass chamber */}
            <rect x={cx + 5} y={cy + 6} width={cw - 16} height={ch - 14} rx="2" fill={isLight ? '#cbd5e1' : '#0b1120'} stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
            {/* Motherboard & GPU bar */}
            <rect x={cx + 9} y={cy + 12} width={cw - 26} height="10" rx="1" fill="#1e293b" />
            <rect x={cx + 9} y={cy + ch - 24} width={cw - 24} height="5" rx="1" fill={accent} />
            {/* Custom water loop tubes */}
            {isWater && (
              <path d={`M${cx + 18},${cy + 18} C${cx + 28},${cy + 12} ${cx + cw - 20},${cy + 26} ${cx + cw - 15},${cy + 40}`} fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            )}
            {/* Spinning RGB fans */}
            {[0, 1, 2].slice(0, isMini ? 2 : 3).map((i) => (
              <circle key={i} cx={cx + cw - 7} cy={cy + 14 + i * (isMini ? 15 : 17)} r={isMini ? 4.5 : 5.5} fill="none" stroke={accent} strokeWidth="2" />
            ))}
            {/* Power LED */}
            <circle cx={cx + cw - 6} cy={cy + 4} r="1.5" fill="#22c55e" />
          </g>
        );
      }
      case 'keyboard': {
        const isSplit = variant.includes('split');
        const is60 = variant.includes('60');
        const isTkl = variant.includes('tkl') || variant.includes('retro');
        const kw = is60 ? 74 : isTkl ? 88 : 100;
        const kx = 60 - kw / 2;
        const drawKeys = (x0: number, width: number, cols: number) => (
          <g>
            {[0, 1, 2, 3].map((r) =>
              Array.from({ length: cols }).map((_, c) => {
                const cellW = (width - 8) / cols;
                const isAcc = (r === 0 && c === 0) || (r === 2 && c === cols - 1) || (r === 3 && c === 1);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={x0 + 4 + c * cellW}
                    y={27 + r * 7}
                    width={Math.max(2, cellW - 1.5)}
                    height="5"
                    rx="1"
                    fill={isAcc ? accent : isLight ? '#475569' : '#64748b'}
                  />
                );
              }),
            )}
          </g>
        );
        return (
          <g>
            {isSplit ? (
              <>
                <rect x="14" y="23" width="40" height="34" rx="4" transform="rotate(-6 34 40)" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="66" y="23" width="40" height="34" rx="4" transform="rotate(6 86 40)" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                {drawKeys(16, 36, 5)}
                {drawKeys(68, 36, 5)}
              </>
            ) : (
              <>
                <rect x={kx} y="22" width={kw} height="36" rx="4" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                {drawKeys(kx, kw, is60 ? 10 : isTkl ? 12 : 14)}
                {variant.includes('knob') && <circle cx={kx + kw - 6} cy="27" r="3" fill={accent} />}
                {!variant.includes('wireless') && (
                  <path d={`M${kx + 14},22 C${kx + 14},12 52,12 58,12`} fill="none" stroke={accent} strokeWidth="1.8" />
                )}
              </>
            )}
          </g>
        );
      }
      case 'mouse': {
        const isVert = variant.includes('vertical');
        const isHoney = variant.includes('honey') || variant.includes('mag');
        const isMmo = variant.includes('mmo');
        return (
          <g transform={isVert ? 'rotate(-16 60 42)' : undefined}>
            <rect x="42" y="14" width="36" height="54" rx="18" fill={bodyHex} stroke={accent} strokeWidth="2" />
            <line x1="60" y1="14" x2="60" y2="33" stroke={isLight ? '#475569' : '#020617'} strokeWidth="2" />
            <rect x="57" y="20" width="6" height="10" rx="3" fill={accent} />
            {isHoney && [0, 1, 2].map((r) => [-7, 0, 7].map((dx) => (
              <circle key={`${r}-${dx}`} cx={60 + dx} cy={44 + r * 7} r="1.8" fill="#020617" />
            )))}
            {isMmo && [0, 1, 2, 3].map((i) => (
              <rect key={i} x="39" y={28 + i * 7} width="3" height="4.5" rx="1" fill={accent} />
            ))}
            {variant.includes('wired') && <path d="M60,14 Q60,4 78,6" fill="none" stroke={accent} strokeWidth="1.6" />}
          </g>
        );
      }
      case 'monitor': {
        const isTriple = variant.includes('triple');
        const isDual = variant.includes('dual');
        const isUltra = variant.includes('ultra');
        const isSuper = variant.includes('superwide');
        const isCurved = variant.includes('curved') || isSuper;
        return (
          <g>
            {isTriple ? (
              <>
                <rect x="8" y="20" width="30" height="34" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.4" />
                <rect x="40" y="16" width="40" height="38" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="82" y="20" width="30" height="34" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.4" />
                <rect x="43" y="19" width="34" height="32" fill={`url(#scr_${uid})`} />
              </>
            ) : isDual ? (
              <>
                <rect x="10" y="18" width="48" height="36" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="62" y="18" width="48" height="36" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="13" y="21" width="42" height="30" fill={`url(#scr_${uid})`} />
                <rect x="65" y="21" width="42" height="30" fill={`url(#scr_${uid})`} />
              </>
            ) : isUltra ? (
              <>
                <rect x="10" y="18" width="74" height="36" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="14" y="22" width="66" height="28" fill={`url(#scr_${uid})`} />
                <rect x="88" y="10" width="22" height="48" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
                <rect x="91" y="13" width="16" height="42" fill={`url(#scr_${uid})`} />
              </>
            ) : (
              <>
                <path
                  d={isCurved ? 'M10,18 Q60,10 110,18 L110,54 Q60,46 10,54 Z' : isSuper ? 'M6,22 H114 V48 H6 Z' : 'M18,14 H102 V54 H18 Z'}
                  fill={bodyHex}
                  stroke={accent}
                  strokeWidth="2"
                />
                <path
                  d={isCurved ? 'M14,22 Q60,15 106,22 L106,50 Q60,43 14,50 Z' : isSuper ? 'M10,25 H110 V45 H10 Z' : 'M22,18 H98 V50 H22 Z'}
                  fill={`url(#scr_${uid})`}
                />
              </>
            )}
            <rect x="55" y="54" width="10" height="12" fill="#475569" />
            <rect x="38" y="66" width="44" height="4" rx="2" fill="#64748b" />
          </g>
        );
      }
      case 'desk': {
        const isL = variant.includes('l_shape');
        const isTier = variant.includes('dual_tier');
        return (
          <g>
            {isTier && <rect x="24" y="18" width="72" height="6" rx="1" fill={bodyHex} stroke={accent} strokeWidth="1.2" />}
            <rect x="12" y="28" width="96" height="9" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.6" />
            {isL && <rect x="12" y="37" width="28" height="32" rx="2" fill={bodyHex} opacity="0.88" />}
            <rect x="20" y="37" width="8" height="34" fill="#1f2937" />
            <rect x="92" y="37" width="8" height="34" fill="#1f2937" />
            <line x1="12" y1="30" x2="108" y2="30" stroke={accent} strokeWidth="2" />
          </g>
        );
      }
      case 'mic': {
        const isBoom = variant.includes('boom') || variant.includes('xlr');
        return (
          <g>
            {isBoom && <path d="M16,66 L44,28 L60,34" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" />}
            <rect x="48" y="18" width="24" height="36" rx="12" fill={bodyHex} stroke={accent} strokeWidth="2" />
            <line x1="52" y1="27" x2="68" y2="27" stroke={accent} strokeWidth="1.5" />
            <line x1="52" y1="34" x2="68" y2="34" stroke={accent} strokeWidth="1.5" />
            <circle cx="60" cy="44" r="3" fill={accent} />
            {!isBoom && <rect x="38" y="64" width="44" height="6" rx="3" fill="#475569" />}
          </g>
        );
      }
      case 'headset':
        return (
          <g>
            <path d="M30 48 A30 30 0 0 1 90 48" fill="none" stroke={bodyHex} strokeWidth="7" strokeLinecap="round" />
            <rect x="20" y="36" width="18" height="28" rx="7" fill={bodyHex} stroke={accent} strokeWidth="2.2" />
            <rect x="82" y="36" width="18" height="28" rx="7" fill={bodyHex} stroke={accent} strokeWidth="2.2" />
            <path d="M29 62 Q42 73 56 68" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'controller': {
        if (variant.includes('arcade')) {
          return (
            <g>
              <rect x="14" y="26" width="92" height="32" rx="5" fill={bodyHex} stroke={accent} strokeWidth="2" />
              <line x1="34" y1="42" x2="34" y2="20" stroke="#cbd5e1" strokeWidth="4" />
              <circle cx="34" cy="18" r="7" fill="#dc2626" />
              {['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'].map((c, i) => (
                <circle key={c} cx={58 + i * 12} cy="38" r="4" fill={c} />
              ))}
              {['#f59e0b', '#22c55e', '#38bdf8', '#a855f7'].map((c, i) => (
                <circle key={c} cx={58 + i * 12} cy="48" r="4" fill={c} />
              ))}
            </g>
          );
        }
        if (variant.includes('racing')) {
          return (
            <g>
              <circle cx="60" cy="40" r="26" fill="none" stroke={bodyHex} strokeWidth="9" />
              <rect x="57" y="10" width="6" height="9" fill={accent} />
              <circle cx="60" cy="40" r="10" fill="#1e293b" stroke={accent} strokeWidth="2" />
            </g>
          );
        }
        return (
          <g>
            <path d="M28 28 H92 Q102 28 99 46 L94 61 Q89 67 79 58 L72 50 H48 L41 58 Q31 67 26 61 L21 46 Q18 28 28 28 Z" fill={bodyHex} stroke={accent} strokeWidth="2" />
            <circle cx="44" cy="41" r="5" fill="#1e293b" stroke={accent} strokeWidth="1.2" />
            <circle cx="72" cy="41" r="3" fill="#22c55e" />
            <circle cx="80" cy="36" r="3" fill="#ef4444" />
            <circle cx="64" cy="36" r="3" fill="#38bdf8" />
          </g>
        );
      }
      case 'kitchen':
        return (
          <g>
            <rect x="14" y="14" width="24" height="54" rx="2" fill="#cbd5e1" stroke={accent} strokeWidth="1.6" />
            <rect x="42" y="38" width="64" height="30" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.6" />
            <rect x="42" y="14" width="64" height="16" rx="2" fill={bodyHex} stroke={accent} strokeWidth="1.2" />
            <rect x="64" y="42" width="18" height="22" rx="1" fill="#1e293b" />
          </g>
        );
      case 'bathroom':
        return (
          <g>
            <rect x="16" y="14" width="38" height="54" rx="2" fill="rgba(125,211,252,0.22)" stroke={accent} strokeWidth="2" />
            <rect x="62" y="38" width="42" height="24" rx="8" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
            <rect x="70" y="16" width="26" height="16" rx="2" fill="#cbd5e1" stroke={accent} strokeWidth="1.5" />
          </g>
        );
      case 'water_cooler':
        return (
          <g>
            <rect x="44" y="34" width="32" height="40" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.6" />
            <rect x="48" y="8" width="24" height="26" rx="6" fill="rgba(56,189,248,0.55)" stroke="#38bdf8" strokeWidth="1.8" />
            <rect x="52" y="42" width="6" height="6" rx="1" fill="#ef4444" />
            <rect x="62" y="42" width="6" height="6" rx="1" fill="#0284c7" />
          </g>
        );
      case 'chair':
        return (
          <g>
            <path d="M42 12 H78 L74 48 H46 Z" fill={bodyHex} stroke={accent} strokeWidth="2" />
            <rect x="40" y="48" width="40" height="9" rx="3" fill="#0f172a" />
            <rect x="57" y="57" width="6" height="12" fill="#64748b" />
            <line x1="38" y1="69" x2="82" y2="69" stroke="#334155" strokeWidth="4" />
          </g>
        );
      case 'green_screen':
        return (
          <g>
            <rect x="26" y="10" width="68" height="50" rx="2" fill={bodyHex} stroke="#e2e8f0" strokeWidth="2" />
            <rect x="20" y="60" width="80" height="8" rx="2" fill="#1e293b" />
            <line x1="40" y1="68" x2="36" y2="75" stroke="#94a3b8" strokeWidth="3" />
            <line x1="80" y1="68" x2="84" y2="75" stroke="#94a3b8" strokeWidth="3" />
          </g>
        );
      case 'bathtub':
        return (
          <g>
            <path d="M22 34 H98 L92 60 Q90 66 60 66 Q30 66 28 60 Z" fill={bodyHex} stroke={accent} strokeWidth="2" />
            <rect x="26" y="38" width="68" height="6" rx="2" fill="#38bdf8" opacity="0.6" />
            <path d="M90 34 V20 Q90 15 84 15" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'oven':
        return (
          <g>
            <rect x="30" y="14" width="60" height="56" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
            <rect x="38" y="30" width="44" height="28" rx="2" fill="#0f172a" stroke="#fb923c" strokeWidth="1.5" />
            <line x1="40" y1="26" x2="80" y2="26" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <circle cx="42" cy="19" r="2.2" fill={accent} />
            <circle cx="52" cy="19" r="2.2" fill={accent} />
            <circle cx="68" cy="19" r="2.2" fill={accent} />
            <circle cx="78" cy="19" r="2.2" fill={accent} />
          </g>
        );
      case 'sink':
        return (
          <g>
            <rect x="26" y="34" width="68" height="36" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.6" />
            <rect x="22" y="29" width="76" height="6" rx="2" fill="#f1f5f9" />
            <path d="M60 29 V14 Q60 10 66 12" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <line x1="60" y1="35" x2="60" y2="70" stroke="#1e293b" strokeWidth="1.8" />
          </g>
        );
      case 'mirror':
        return (
          <g>
            <rect x="34" y="10" width="52" height="60" rx="6" fill="#0f172a" stroke={accent} strokeWidth="2.5" />
            <rect x="39" y="15" width="42" height="50" rx="4" fill="#cbd5e1" />
            <line x1="45" y1="24" x2="64" y2="18" stroke="#ffffff" strokeWidth="2.5" strokeOpacity="0.8" strokeLinecap="round" />
          </g>
        );
      case 'ceiling_light':
        return (
          <g>
            <line x1="60" y1="6" x2="60" y2="26" stroke="#94a3b8" strokeWidth="3" />
            <ellipse cx="60" cy="34" rx="28" ry="10" fill={accent} stroke="#ffffff" strokeWidth="1.5" />
            <path d="M36 44 L24 70 H96 L84 44 Z" fill={accent} fillOpacity="0.16" />
          </g>
        );
      case 'floor_lamp':
        return (
          <g>
            <line x1="60" y1="24" x2="60" y2="68" stroke="#cbd5e1" strokeWidth="3" />
            <rect x="44" y="68" width="32" height="4" rx="2" fill="#334155" />
            <path d="M46 12 H74 L78 28 H42 Z" fill={accent} stroke="#ffffff" strokeWidth="1.4" />
          </g>
        );
      case 'window':
        return (
          <g>
            <rect x="22" y="12" width="76" height="54" rx="2" fill="#1e293b" stroke={accent} strokeWidth="2" />
            <rect x="27" y="17" width="31" height="20" fill="#7dd3fc" fillOpacity="0.65" />
            <rect x="62" y="17" width="31" height="20" fill="#7dd3fc" fillOpacity="0.65" />
            <rect x="27" y="41" width="31" height="20" fill="#38bdf8" fillOpacity="0.55" />
            <rect x="62" y="41" width="31" height="20" fill="#38bdf8" fillOpacity="0.55" />
          </g>
        );
      case 'wardrobe':
        return (
          <g>
            <rect x="26" y="10" width="68" height="62" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
            <line x1="60" y1="10" x2="60" y2="72" stroke="#0f172a" strokeWidth="2" />
            <line x1="54" y1="34" x2="54" y2="48" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="66" y1="34" x2="66" y2="48" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'storage_unit':
        return (
          <g>
            <rect x="24" y="14" width="72" height="56" rx="3" fill={bodyHex} stroke={accent} strokeWidth="1.8" />
            <rect x="30" y="20" width="60" height="12" rx="1" fill="#1e293b" />
            <rect x="30" y="36" width="60" height="12" rx="1" fill="#1e293b" />
            <rect x="30" y="52" width="60" height="12" rx="1" fill="#1e293b" />
            <line x1="50" y1="26" x2="70" y2="26" stroke={accent} strokeWidth="2" />
            <line x1="50" y1="42" x2="70" y2="42" stroke={accent} strokeWidth="2" />
            <line x1="50" y1="58" x2="70" y2="58" stroke={accent} strokeWidth="2" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="20" y="16" width="80" height="48" rx="4" fill="#1e293b" stroke={accent} strokeWidth="1.8" />
            <rect x="28" y="24" width="64" height="32" rx="2" fill={bodyHex} />
            <line x1="28" y1="40" x2="92" y2="40" stroke={accent} strokeOpacity="0.5" strokeWidth="2" />
          </g>
        );
    }
  };

  return (
    <div className={`${className} rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border border-white/10 flex items-center justify-center overflow-hidden p-1 relative`}>
      <svg viewBox="0 0 120 80" className="w-full h-full">
        <defs>
          <linearGradient id={`scr_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor={accent} />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>
        {renderShape()}
      </svg>
    </div>
  );
};
