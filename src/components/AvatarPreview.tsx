import { useRef } from 'react';
import { BeardStyle, CharacterCustomization } from '../types/game';
import { computePortraitSkinFilter, getPresetById } from '../data/characterPresets';

interface Props {
  character: CharacterCustomization;
  size?: number;
  rotationDeg?: number;
  tiltDeg?: number;
  interactive?: boolean;
  onRotate?: (nextYaw: number, nextTilt?: number) => void;
}

function BeardSvgOverlay({
  style,
  color,
  y,
  scale = 1,
}: {
  style?: BeardStyle;
  color: string;
  y: number;
  scale?: number;
}) {
  if (!style || style === 'none') return null;
  const cx = 100;
  return (
    <g transform={`translate(${cx} ${y}) scale(${scale}) translate(${-cx} ${-y})`}>
      <defs>
        <filter id="beardSoft" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="1.15" />
        </filter>
        <linearGradient id="beardFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="40%" stopColor={color} stopOpacity="0.92" />
          <stop offset="100%" stopColor={color} stopOpacity="0.96" />
        </linearGradient>
      </defs>

      {style === 'stubble' && (
        <g filter="url(#beardSoft)" fill={color} opacity="0.28">
          <path d={`M61 ${y - 26} C60 ${y + 22}, 78 ${y + 39}, 100 ${y + 40} C122 ${y + 39}, 140 ${y + 22}, 139 ${y - 26} L134 ${y - 18} C133 ${y + 12}, 119 ${y + 24}, 100 ${y + 25} C81 ${y + 24}, 67 ${y + 12}, 66 ${y - 18} Z`} />
          <path d={`M81 ${y - 12} Q100 ${y - 18} 119 ${y - 12} Q100 ${y - 6} 81 ${y - 12} Z`} />
        </g>
      )}
      {(style === 'mustache' || style === 'beard_mustache' || style === 'goatee') && (
        <path
          filter="url(#beardSoft)"
          d={`M76 ${y - 10} Q88 ${y - 20} 100 ${y - 14} Q112 ${y - 20} 124 ${y - 10} Q114 ${y - 4} 100 ${y - 9} Q86 ${y - 4} 76 ${y - 10} Z`}
          fill={color}
          opacity="0.92"
        />
      )}
      {style === 'handlebar' && (
        <path
          filter="url(#beardSoft)"
          d={`M64 ${y - 14} Q72 ${y - 2} 86 ${y - 8} Q96 ${y - 16} 100 ${y - 12} Q104 ${y - 16} 114 ${y - 8} Q128 ${y - 2} 136 ${y - 14} Q132 ${y - 19} 126 ${y - 13} Q114 ${y - 10} 100 ${y - 16} Q86 ${y - 10} 74 ${y - 13} Q68 ${y - 19} 64 ${y - 14} Z`}
          fill={color}
          opacity="0.94"
        />
      )}
      {style === 'goatee' && (
        <path
          filter="url(#beardSoft)"
          d={`M85 ${y + 8} Q100 ${y + 39} 115 ${y + 8} Q100 ${y + 15} 85 ${y + 8} Z`}
          fill="url(#beardFade)"
          opacity="0.9"
        />
      )}
      {style === 'short_beard' && (
        <path
          filter="url(#beardSoft)"
          d={`M56 ${y - 28} C54 ${y + 20}, 74 ${y + 42}, 100 ${y + 43} C126 ${y + 42}, 146 ${y + 20}, 144 ${y - 28} L138 ${y - 22} C135 ${y + 16}, 121 ${y + 28}, 100 ${y + 29} C79 ${y + 28}, 65 ${y + 16}, 62 ${y - 22} Z`}
          fill="url(#beardFade)"
          opacity="0.88"
        />
      )}
      {(style === 'full_beard' || style === 'beard_mustache') && (
        <path
          filter="url(#beardSoft)"
          d={`M52 ${y - 32} C49 ${y + 24}, 72 ${y + 50}, 100 ${y + 52} C128 ${y + 50}, 151 ${y + 24}, 148 ${y - 32} L139 ${y - 24} C136 ${y + 14}, 122 ${y + 26}, 100 ${y + 27} C78 ${y + 26}, 64 ${y + 14}, 61 ${y - 24} Z`}
          fill="url(#beardFade)"
          opacity="0.94"
        />
      )}
    </g>
  );
}

export function AvatarPreview({
  character,
  size = 180,
  rotationDeg = 0,
  tiltDeg = 0,
  interactive = false,
  onRotate,
}: Props) {
  const dragRef = useRef<{ x: number; y: number; yaw: number; tilt: number } | null>(null);
  const {
    gender,
    faceShape,
    skinColor,
    hairStyle,
    hairColor,
    eyebrows,
    eyeShape,
    eyeColor,
    noseShape,
    mouthShape,
    eyelashes,
    freckles,
    clothing,
    clothingColor,
    accessory,
    portraitId,
    portraitSrc,
    beardStyle = 'none',
    beardColor,
    faceWidth = 1,
    jawHeight = 1,
    eyeSize = 1,
    noseSize = 1,
    lipSize = 1,
    browThickness = 1,
    blush = 0.2,
  } = character;

  const preset = getPresetById(portraitId);
  const activeBeardColor = beardColor || hairColor;
  const normYaw = ((rotationDeg + 180) % 360 + 360) % 360 - 180;
  const showingBack = Math.abs(normYaw) > 95;
  const sideShade = Math.min(0.45, Math.abs(Math.sin((normYaw * Math.PI) / 180)) * 0.42);
  const faceRx = (faceShape === 'round' ? 48 : faceShape === 'square' ? 46 : faceShape === 'diamond' ? 42 : 44) * faceWidth;
  const faceRy = (faceShape === 'round' ? 48 : faceShape === 'heart' ? 54 : 52) * jawHeight;
  const browStroke = (eyebrows === 'thick' ? 4.5 : eyebrows === 'sharp' ? 3 : 2.5) * browThickness;
  const eyeRy = (eyeShape === 'round' ? 6.5 : eyeShape === 'wide' ? 8 : eyeShape === 'hooded' ? 4.2 : 5.4) * eyeSize;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !onRotate) return;
    dragRef.current = { x: e.clientX, y: e.clientY, yaw: rotationDeg, tilt: tiltDeg };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !onRotate || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const nextYaw = Math.max(-180, Math.min(180, Math.round(dragRef.current.yaw + dx * 0.75)));
    const nextTilt = Math.max(-18, Math.min(18, Math.round(dragRef.current.tilt - dy * 0.25)));
    onRotate(nextYaw, nextTilt);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      style={{
        width: size,
        height: size,
        perspective: '780px',
      }}
      className={`relative shrink-0 select-none ${interactive ? 'cursor-grab active:cursor-grabbing touch-none' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label={`${character.name} live character preview`}
    >
      <div
        className="w-full h-full rounded-xl overflow-hidden border border-white/15 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 shadow-xl relative"
        style={{
          transform: `rotateY(${normYaw}deg) rotateX(${tiltDeg}deg)`,
          transformStyle: 'preserve-3d',
          transition: dragRef.current ? 'none' : 'transform 160ms ease-out',
        }}
      >
        {showingBack ? (
          /* Stylized rear silhouette so full 360° turntable rotation feels solid and natural */
          <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            className="w-full h-full block"
            style={{ transform: 'scaleX(-1)' }}
          >
            <rect width="200" height="200" fill="#0f172a" />
            <path d="M36 200 C40 156 68 144 100 144 C132 144 160 156 164 200 Z" fill={clothingColor} />
            <rect x="86" y="124" width="28" height="28" rx="10" fill={skinColor} />
            <ellipse cx="100" cy="92" rx={Math.max(42, faceRx)} ry={Math.max(46, faceRy)} fill={hairColor} />
            {(hairStyle === 'long' || hairStyle === 'wavy' || hairStyle === 'curly_bob' || hairStyle === 'messy_bangs') && (
              <path d="M52 80 Q46 135 58 168 L142 168 Q154 135 148 80 Z" fill={hairColor} />
            )}
            {hairStyle === 'twin_buns' && (
              <g fill={hairColor}>
                <circle cx="54" cy="54" r="22" />
                <circle cx="146" cy="54" r="22" />
              </g>
            )}
            {hairStyle === 'pigtails' && (
              <g fill={hairColor}>
                <ellipse cx="44" cy="108" rx="16" ry="38" transform="rotate(14 44 108)" />
                <ellipse cx="156" cy="108" rx="16" ry="38" transform="rotate(-14 156 108)" />
              </g>
            )}
            {hairStyle === 'top_bun' && <circle cx="100" cy="36" r="20" fill={hairColor} />}
            <text x="100" y="182" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="11" fontWeight="600">
              BACK VIEW
            </text>
          </svg>
        ) : portraitSrc ? (
          /* High-quality cropped reference portrait with real-time skin tone, proportions, beard/mustache & overlays */
          <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
            {/* Soft radial studio rim glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'radial-gradient(circle at 50% 38%, rgba(56,189,248,0.18), rgba(15,23,42,0) 68%)',
              }}
            />

            {/* Clothing shoulders beneath portrait neck */}
            <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full pointer-events-none">
              <path d="M24 202 C36 172 68 166 100 166 C132 166 164 172 176 202 Z" fill={clothingColor} />
              {clothing === 'hoodie' && (
                <path d="M72 170 L100 190 L128 170" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" />
              )}
              {clothing === 'jacket' && (
                <path d="M100 172 L100 202" stroke="rgba(15,23,42,0.55)" strokeWidth="4" />
              )}
              {clothing === 'jersey' && (
                <path d="M70 170 Q100 192 130 170" fill="none" stroke="#f8fafc" strokeWidth="4" />
              )}
            </svg>

            {/* Reference character image with live skin tone & face proportion transforms */}
            <div
              className="relative w-[92%] h-[92%] flex items-center justify-center -translate-y-1.5"
              style={{
                transform: `scaleX(${faceWidth.toFixed(3)}) scaleY(${jawHeight.toFixed(3)})`,
                transformOrigin: '50% 55%',
                transition: 'transform 120ms ease-out',
              }}
            >
              <img
                src={portraitSrc}
                alt={`${character.name} portrait`}
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
                style={{
                  filter: computePortraitSkinFilter(skinColor, preset?.baseSkinColor),
                }}
              />

              {/* Live SVG overlay for beard/mustache, blush, earrings & extra accessories */}
              <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full pointer-events-none">
                {blush > 0.05 && (
                  <g fill="#fb7185" opacity={Math.min(0.45, blush * 0.42)}>
                    <ellipse cx="66" cy="118" rx="14" ry="7" />
                    <ellipse cx="134" cy="118" rx="14" ry="7" />
                  </g>
                )}
                {freckles === 'beauty_mark' && <circle cx="122" cy="128" r="2.2" fill="#3b2113" />}
                {gender === 'male' && beardStyle !== 'none' && (
                  <BeardSvgOverlay
                    style={beardStyle}
                    color={activeBeardColor}
                    y={(preset?.beardAnchorY ?? 0.72) * 200}
                    scale={preset?.beardScale ?? 0.96}
                  />
                )}
                {accessory === 'glasses' && preset?.defaults.accessory !== 'glasses' && (
                  <g fill="rgba(186,230,253,0.14)" stroke="#0f172a" strokeWidth="3.2">
                    <circle cx="72" cy="108" r="21" />
                    <circle cx="128" cy="108" r="21" />
                    <line x1="93" y1="108" x2="107" y2="108" />
                  </g>
                )}
                {accessory === 'headphones' && (
                  <g>
                    <path d="M36 96 A64 62 0 0 1 164 96" fill="none" stroke="#1e293b" strokeWidth="7" />
                    <rect x="26" y="88" width="14" height="32" rx="6" fill="#0ea5e9" />
                    <rect x="160" y="88" width="14" height="32" rx="6" fill="#0ea5e9" />
                  </g>
                )}
                {accessory === 'earrings' && (
                  <g fill="#fbbf24">
                    <circle cx="38" cy="128" r="3.4" />
                    <circle cx="162" cy="128" r="3.4" />
                  </g>
                )}
                {accessory === 'cap' && (
                  <g>
                    <path d="M40 60 Q100 12 160 60 Z" fill="#1e293b" opacity="0.92" />
                    <rect x="34" y="55" width="132" height="10" rx="5" fill="#dc2626" />
                  </g>
                )}
              </svg>
            </div>
          </div>
        ) : (
          /* Classic procedural SVG mode (with all new hairstyles, beard/mustache & facial sliders) */
          <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            aria-label={`${character.name} profile portrait`}
            className="w-full h-full block"
          >
            <defs>
              <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#bgGrad)" />

            {(hairStyle === 'long' || hairStyle === 'wavy' || hairStyle === 'messy_bangs' || hairStyle === 'curly_bob') && (
              <path d="M52 78 Q44 135 58 166 L142 166 Q156 135 148 78 Z" fill={hairColor} />
            )}
            {hairStyle === 'ponytail' && (
              <ellipse cx="148" cy="112" rx="18" ry="34" transform="rotate(14 148 112)" fill={hairColor} />
            )}
            {hairStyle === 'pigtails' && (
              <g fill={hairColor}>
                <ellipse cx="44" cy="108" rx="16" ry="36" transform="rotate(14 44 108)" />
                <ellipse cx="156" cy="108" rx="16" ry="36" transform="rotate(-14 156 108)" />
                <circle cx="54" cy="76" r="6" fill="#f472b6" />
                <circle cx="146" cy="76" r="6" fill="#f472b6" />
              </g>
            )}
            {hairStyle === 'twin_buns' && (
              <g fill={hairColor}>
                <circle cx="54" cy="54" r="20" />
                <circle cx="146" cy="54" r="20" />
              </g>
            )}
            {hairStyle === 'top_bun' && <circle cx="100" cy="34" r="18" fill={hairColor} />}

            {/* Shoulders & Clothing */}
            <path d="M36 200 C40 156 68 144 100 144 C132 144 160 156 164 200 Z" fill={clothingColor} />
            {clothing === 'hoodie' && (
              <path d="M74 146 L100 166 L126 146" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" />
            )}
            {clothing === 'jacket' && (
              <path d="M100 152 L100 200" stroke="rgba(15,23,42,0.55)" strokeWidth="4" />
            )}
            {clothing === 'jersey' && (
              <path d="M72 148 Q100 172 128 148" fill="none" stroke="#f8fafc" strokeWidth="4" />
            )}

            {/* Neck & Ears */}
            <rect x="86" y="128" width="28" height="28" rx="10" fill={skinColor} />
            <ellipse cx={100 - faceRx + 2} cy="96" rx="8" ry="12" fill={skinColor} />
            <ellipse cx={100 + faceRx - 2} cy="96" rx="8" ry="12" fill={skinColor} />

            {/* Face */}
            {faceShape === 'square' ? (
              <rect x={100 - faceRx} y={96 - faceRy} width={faceRx * 2} height={faceRy * 2} rx="22" fill={skinColor} />
            ) : (
              <ellipse cx="100" cy="96" rx={faceRx} ry={faceRy} fill={skinColor} />
            )}

            {/* Cheek blush */}
            {blush > 0.05 && (
              <g fill="#fb7185" opacity={Math.min(0.42, blush * 0.4)}>
                <ellipse cx="76" cy="108" rx="10" ry="5" />
                <ellipse cx="124" cy="108" rx="10" ry="5" />
              </g>
            )}

            {/* Hair top */}
            {hairStyle === 'buzz' && (
              <path d="M56 76 Q100 32 144 76 Q128 52 100 52 Q72 52 56 76 Z" fill={hairColor} opacity="0.72" />
            )}
            {(hairStyle === 'short' || hairStyle === 'fade' || hairStyle === 'ponytail' || hairStyle === 'top_bun' || hairStyle === 'twin_buns' || hairStyle === 'pigtails') && (
              <path d="M54 84 Q56 36 100 36 Q144 36 146 84 Q128 60 100 58 Q72 60 54 84 Z" fill={hairColor} />
            )}
            {(hairStyle === 'curly' || hairStyle === 'afro_curls' || hairStyle === 'curly_bob') && (
              <g fill={hairColor}>
                <circle cx="72" cy="54" r="19" />
                <circle cx="100" cy="44" r="22" />
                <circle cx="128" cy="54" r="19" />
                <circle cx="58" cy="70" r="14" />
                <circle cx="142" cy="70" r="14" />
              </g>
            )}
            {(hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'wavy' || hairStyle === 'fluffy_wavy' || hairStyle === 'messy_bangs') && (
              <path d="M52 94 Q50 36 100 36 Q150 36 148 94 Q138 62 100 60 Q64 62 52 94 Z" fill={hairColor} />
            )}
            {hairStyle === 'bob' && (
              <>
                <rect x="48" y="76" width="14" height="58" rx="6" fill={hairColor} />
                <rect x="138" y="76" width="14" height="58" rx="6" fill={hairColor} />
              </>
            )}

            {accessory === 'cap' && (
              <g>
                <path d="M52 72 Q100 28 148 72 Z" fill="#1e293b" />
                <rect x="48" y="68" width="104" height="10" rx="5" fill="#dc2626" />
              </g>
            )}

            {/* Eyebrows */}
            <path
              d={eyebrows === 'arched' ? 'M70 82 Q81 74 91 81' : 'M70 81 Q81 78 91 81'}
              stroke={hairColor}
              strokeWidth={browStroke}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={eyebrows === 'arched' ? 'M109 81 Q119 74 130 82' : 'M109 81 Q119 78 130 81'}
              stroke={hairColor}
              strokeWidth={browStroke}
              fill="none"
              strokeLinecap="round"
            />

            {/* Eyes */}
            <ellipse cx="81" cy="94" rx={9 * eyeSize} ry={eyeRy} fill="#f8fafc" />
            <ellipse cx="119" cy="94" rx={9 * eyeSize} ry={eyeRy} fill="#f8fafc" />
            <circle cx="81" cy="94" r={4.2 * eyeSize} fill={eyeColor} />
            <circle cx="119" cy="94" r={4.2 * eyeSize} fill={eyeColor} />
            <circle cx="82.5" cy="92.5" r={1.4 * eyeSize} fill="#ffffff" />
            <circle cx="120.5" cy="92.5" r={1.4 * eyeSize} fill="#ffffff" />

            {(eyelashes === 'long' || eyelashes === 'bold') && (
              <g stroke="#0f172a" strokeWidth={eyelashes === 'bold' ? 2.4 : 1.5} strokeLinecap="round">
                <line x1="72" y1="90" x2="68" y2="86" />
                <line x1="128" y1="90" x2="132" y2="86" />
                <line x1="76" y1="88" x2="73" y2="84" />
                <line x1="124" y1="88" x2="127" y2="84" />
              </g>
            )}

            {/* Nose */}
            <g transform={`translate(100 106) scale(${noseSize}) translate(-100 -106)`}>
              <path
                d={
                  noseShape === 'wide'
                    ? 'M95 100 L93 114 Q100 118 107 114 L105 100'
                    : noseShape === 'button'
                      ? 'M98 104 Q100 115 104 112'
                      : 'M100 96 L97 112 L104 112'
                }
                stroke="rgba(60,30,15,0.45)"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Mouth */}
            <g transform={`translate(100 126) scale(${lipSize}) translate(-100 -126)`}>
              {mouthShape === 'smile' && (
                <path d="M88 124 Q100 135 112 124" stroke="#9f1239" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              )}
              {mouthShape === 'wide' && (
                <path d="M84 123 Q100 138 116 123" stroke="#9f1239" strokeWidth="3.4" fill="#fda4af" strokeLinecap="round" />
              )}
              {mouthShape === 'neutral' && (
                <line x1="89" y1="126" x2="111" y2="126" stroke="#9f1239" strokeWidth="3" strokeLinecap="round" />
              )}
              {mouthShape === 'full' && (
                <ellipse cx="100" cy="126" rx="11" ry="5.5" fill="#be123c" opacity="0.82" />
              )}
            </g>

            {/* Beard & Mustache for male characters */}
            {gender === 'male' && beardStyle !== 'none' && (
              <BeardSvgOverlay style={beardStyle} color={activeBeardColor} y={124} scale={faceWidth * 0.94} />
            )}

            {/* Freckles / Beauty Mark */}
            {freckles === 'freckles' && (
              <g fill="rgba(92,50,24,0.45)">
                <circle cx="72" cy="108" r="1.4" />
                <circle cx="78" cy="112" r="1.4" />
                <circle cx="84" cy="109" r="1.2" />
                <circle cx="116" cy="109" r="1.2" />
                <circle cx="122" cy="112" r="1.4" />
                <circle cx="128" cy="108" r="1.4" />
              </g>
            )}
            {freckles === 'beauty_mark' && <circle cx="116" cy="118" r="2.2" fill="#3b2113" />}

            {/* Accessories */}
            {accessory === 'glasses' && (
              <g fill="rgba(186,230,253,0.16)" stroke="#0f172a" strokeWidth="3">
                <rect x="66" y="84" width="28" height="19" rx="5" />
                <rect x="106" y="84" width="28" height="19" rx="5" />
                <line x1="94" y1="93" x2="106" y2="93" />
              </g>
            )}
            {accessory === 'headphones' && (
              <g>
                <path d="M52 94 A48 48 0 0 1 148 94" fill="none" stroke="#1e293b" strokeWidth="7" />
                <rect x="44" y="84" width="14" height="28" rx="6" fill="#0ea5e9" />
                <rect x="142" y="84" width="14" height="28" rx="6" fill="#0ea5e9" />
              </g>
            )}
            {accessory === 'earrings' && (
              <g fill="#fbbf24">
                <circle cx={100 - faceRx + 2} cy="109" r="3.4" />
                <circle cx={100 + faceRx - 2} cy="109" r="3.4" />
              </g>
            )}
          </svg>
        )}

        {/* Dynamic side directional shading during rotation */}
        {sideShade > 0.02 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                normYaw >= 0
                  ? `linear-gradient(90deg, rgba(0,0,0,${sideShade.toFixed(2)}), transparent 65%)`
                  : `linear-gradient(270deg, rgba(0,0,0,${sideShade.toFixed(2)}), transparent 65%)`,
            }}
          />
        )}
      </div>
    </div>
  );
}
