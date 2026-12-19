import { CharacterCustomization } from '../types/game';

export interface CharacterPreset {
  id: string;
  gender: 'male' | 'female';
  label: string;
  labelAr: string;
  portraitSrc: string;
  baseSkinColor: string;
  /** Y position (0..1) of upper lip / beard anchor within cropped square portrait */
  beardAnchorY?: number;
  /** Scale factor for facial hair width inside portrait */
  beardScale?: number;
  /** Character traits applied instantly on selection */
  defaults: Partial<CharacterCustomization>;
}

export const NATURAL_SKIN_TONES = [
  '#fce8dc', // Porcelain
  '#f6d5c1', // Fair Peach
  '#efd0b5', // Warm Ivory
  '#e6bc98', // Light Beige
  '#daa67c', // Golden Tan
  '#c68c60', // Warm Olive
  '#ab7148', // Caramel
  '#8c5733', // Bronze
  '#6a3f24', // Rich Brown
  '#472816', // Deep Ebony
];

export const NATURAL_HAIR_COLORS = [
  '#181412', // Jet Black
  '#2c1c14', // Dark Espresso
  '#4f2f1c', // Chestnut Brown
  '#754728', // Warm Brown
  '#a66a38', // Honey Auburn
  '#b4431e', // Ginger Red
  '#c9a26b', // Golden Blonde
  '#64748b', // Ash Silver
  '#0ea5e9', // Creator Blue
  '#db2777', // Studio Pink
];

export const EYE_COLORS_EXTENDED = [
  '#3b2314', // Dark Brown
  '#613a1c', // Warm Amber
  '#1e3a5f', // Ocean Blue
  '#2e6f95', // Sky Blue
  '#2d6a4f', // Emerald Green
  '#52796f', // Hazel Sage
  '#64748b', // Storm Gray
  '#111827', // Obsidian
];

export const CHARACTER_PRESETS: CharacterPreset[] = [
  // === 6 Male Characters (from attached male reference sheet) ===
  {
    id: 'm1',
    gender: 'male',
    label: 'Adam · Fluffy',
    labelAr: 'آدم · شعر مموج',
    portraitSrc: '/assets/characters/m1.png',
    baseSkinColor: '#efc5a8',
    beardAnchorY: 0.78,
    beardScale: 1.05,
    defaults: {
      gender: 'male',
      faceShape: 'heart',
      skinColor: '#efc5a8',
      hairStyle: 'fluffy_wavy',
      hairColor: '#4f2f1c',
      eyebrows: 'thick',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'wide',
      eyelashes: 'subtle',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#1e3a5f',
      beardStyle: 'none',
    },
  },
  {
    id: 'm2',
    gender: 'male',
    label: 'Tariq · Fierce',
    labelAr: 'طارق · جريء',
    portraitSrc: '/assets/characters/m2.png',
    baseSkinColor: '#eab897',
    beardAnchorY: 0.78,
    beardScale: 1.0,
    defaults: {
      gender: 'male',
      faceShape: 'square',
      skinColor: '#eab897',
      hairStyle: 'wavy',
      hairColor: '#181412',
      eyebrows: 'sharp',
      eyeShape: 'almond',
      eyeColor: '#3b2314',
      noseShape: 'sharp',
      mouthShape: 'neutral',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#111827',
      beardStyle: 'none',
    },
  },
  {
    id: 'm3',
    gender: 'male',
    label: 'Lukas · Wink',
    labelAr: 'لوكاس · غامز',
    portraitSrc: '/assets/characters/m3.png',
    baseSkinColor: '#f3c8ad',
    beardAnchorY: 0.78,
    beardScale: 1.02,
    defaults: {
      gender: 'male',
      faceShape: 'oval',
      skinColor: '#f3c8ad',
      hairStyle: 'curly',
      hairColor: '#7d4d2c',
      eyebrows: 'natural',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'wide',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#0f766e',
      beardStyle: 'none',
    },
  },
  {
    id: 'm4',
    gender: 'male',
    label: 'Youssef · Glasses',
    labelAr: 'يوسف · نظارات',
    portraitSrc: '/assets/characters/m4.png',
    baseSkinColor: '#f1c7ac',
    beardAnchorY: 0.78,
    beardScale: 1.02,
    defaults: {
      gender: 'male',
      faceShape: 'heart',
      skinColor: '#f1c7ac',
      hairStyle: 'fluffy_wavy',
      hairColor: '#3d2516',
      eyebrows: 'thick',
      eyeShape: 'wide',
      eyeColor: '#3b2314',
      noseShape: 'button',
      mouthShape: 'full',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'glasses',
      clothingColor: '#334155',
      beardStyle: 'none',
    },
  },
  {
    id: 'm5',
    gender: 'male',
    label: 'Malik · Curls',
    labelAr: 'مالك · كيرلي',
    portraitSrc: '/assets/characters/m5.png',
    baseSkinColor: '#b97b52',
    beardAnchorY: 0.77,
    beardScale: 1.06,
    defaults: {
      gender: 'male',
      faceShape: 'round',
      skinColor: '#b97b52',
      hairStyle: 'afro_curls',
      hairColor: '#241610',
      eyebrows: 'arched',
      eyeShape: 'round',
      eyeColor: '#3b2314',
      noseShape: 'wide',
      mouthShape: 'wide',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#d97706',
      beardStyle: 'none',
    },
  },
  {
    id: 'm6',
    gender: 'male',
    label: 'Zaid · Soft',
    labelAr: 'زيد · هادئ',
    portraitSrc: '/assets/characters/m6.png',
    baseSkinColor: '#efc4a7',
    beardAnchorY: 0.78,
    beardScale: 1.02,
    defaults: {
      gender: 'male',
      faceShape: 'oval',
      skinColor: '#efc4a7',
      hairStyle: 'fluffy_wavy',
      hairColor: '#4f2f1c',
      eyebrows: 'natural',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'straight',
      mouthShape: 'neutral',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#1e3a5f',
      beardStyle: 'none',
    },
  },

  // === 12 Female Characters (from attached female reference sheets 1 & 2) ===
  {
    id: 'f1',
    gender: 'female',
    label: 'Maya · Pink Bow',
    labelAr: 'مايا · فيونكة وردية',
    portraitSrc: '/assets/characters/f1.png',
    baseSkinColor: '#f3c6ae',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f3c6ae',
      hairStyle: 'wavy',
      hairColor: '#4f2f1c',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'smile',
      eyelashes: 'long',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#be185d',
    },
  },
  {
    id: 'f2',
    gender: 'female',
    label: 'Noor · Twin Buns',
    labelAr: 'نور · كعكتان',
    portraitSrc: '/assets/characters/f2.png',
    baseSkinColor: '#e8b698',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#e8b698',
      hairStyle: 'twin_buns',
      hairColor: '#261a14',
      eyebrows: 'sharp',
      eyeShape: 'almond',
      eyeColor: '#3b2314',
      noseShape: 'button',
      mouthShape: 'neutral',
      eyelashes: 'bold',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#dc2626',
    },
  },
  {
    id: 'f3',
    gender: 'female',
    label: 'Clara · Blonde',
    labelAr: 'كلارا · شقراء',
    portraitSrc: '/assets/characters/f3.png',
    baseSkinColor: '#f6d2be',
    defaults: {
      gender: 'female',
      faceShape: 'oval',
      skinColor: '#f6d2be',
      hairStyle: 'long',
      hairColor: '#b3824f',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#1e3a5f',
      noseShape: 'straight',
      mouthShape: 'smile',
      eyelashes: 'long',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#6d28d9',
    },
  },
  {
    id: 'f4',
    gender: 'female',
    label: 'Rana · Wink',
    labelAr: 'رنا · غامزة',
    portraitSrc: '/assets/characters/f4.png',
    baseSkinColor: '#efc0a3',
    defaults: {
      gender: 'female',
      faceShape: 'heart',
      skinColor: '#efc0a3',
      hairStyle: 'messy_bangs',
      hairColor: '#2c1c14',
      eyebrows: 'thick',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'smile',
      eyelashes: 'long',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#0f766e',
    },
  },
  {
    id: 'f5',
    gender: 'female',
    label: 'Ruby · Ginger',
    labelAr: 'روبي · شعر أحمر',
    portraitSrc: '/assets/characters/f5.png',
    baseSkinColor: '#f5cdba',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f5cdba',
      hairStyle: 'curly_bob',
      hairColor: '#a63e18',
      eyebrows: 'arched',
      eyeShape: 'wide',
      eyeColor: '#2d6a4f',
      noseShape: 'button',
      mouthShape: 'full',
      eyelashes: 'long',
      freckles: 'freckles',
      accessory: 'none',
      clothingColor: '#15803d',
    },
  },
  {
    id: 'f6',
    gender: 'female',
    label: 'Hana · Bob',
    labelAr: 'هنا · بوب ونظارات',
    portraitSrc: '/assets/characters/f6.png',
    baseSkinColor: '#f4cebc',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f4cebc',
      hairStyle: 'bob',
      hairColor: '#2a1d17',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#111827',
      noseShape: 'button',
      mouthShape: 'full',
      eyelashes: 'long',
      freckles: 'none',
      accessory: 'glasses',
      clothingColor: '#334155',
    },
  },
  {
    id: 'f7',
    gender: 'female',
    label: 'Lina · Top Bun',
    labelAr: 'لينا · كعكة وردية',
    portraitSrc: '/assets/characters/f7.png',
    baseSkinColor: '#f2c4ad',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f2c4ad',
      hairStyle: 'top_bun',
      hairColor: '#4a3124',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'smile',
      eyelashes: 'bold',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#db2777',
    },
  },
  {
    id: 'f8',
    gender: 'female',
    label: 'Dina · Headband',
    labelAr: 'دينا · طوق وردي',
    portraitSrc: '/assets/characters/f8.png',
    baseSkinColor: '#f1c2a9',
    defaults: {
      gender: 'female',
      faceShape: 'oval',
      skinColor: '#f1c2a9',
      hairStyle: 'bob',
      hairColor: '#322018',
      eyebrows: 'sharp',
      eyeShape: 'almond',
      eyeColor: '#3b2314',
      noseShape: 'button',
      mouthShape: 'neutral',
      eyelashes: 'long',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#be185d',
    },
  },
  {
    id: 'f9',
    gender: 'female',
    label: 'Sama · Pigtails',
    labelAr: 'سما · ضفائر',
    portraitSrc: '/assets/characters/f9.png',
    baseSkinColor: '#f5ccb8',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f5ccb8',
      hairStyle: 'pigtails',
      hairColor: '#6b4226',
      eyebrows: 'arched',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'wide',
      eyelashes: 'long',
      freckles: 'none',
      accessory: 'earrings',
      clothingColor: '#e11d48',
    },
  },
  {
    id: 'f10',
    gender: 'female',
    label: 'Zara · Heart Clip',
    labelAr: 'زارا · مشبك قلب',
    portraitSrc: '/assets/characters/f10.png',
    baseSkinColor: '#f5ceba',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f5ceba',
      hairStyle: 'wavy',
      hairColor: '#3b261d',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#3b2314',
      noseShape: 'button',
      mouthShape: 'full',
      eyelashes: 'bold',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#6366f1',
    },
  },
  {
    id: 'f11',
    gender: 'female',
    label: 'Mina · Specs',
    labelAr: 'مينا · نظارات دائرية',
    portraitSrc: '/assets/characters/f11.png',
    baseSkinColor: '#f2c7b1',
    defaults: {
      gender: 'female',
      faceShape: 'oval',
      skinColor: '#f2c7b1',
      hairStyle: 'top_bun',
      hairColor: '#523424',
      eyebrows: 'natural',
      eyeShape: 'wide',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'full',
      eyelashes: 'bold',
      freckles: 'none',
      accessory: 'glasses',
      clothingColor: '#0284c7',
    },
  },
  {
    id: 'f12',
    gender: 'female',
    label: 'Ella · Blonde Bow',
    labelAr: 'إيلا · شقراء بفيونكة',
    portraitSrc: '/assets/characters/f12.png',
    baseSkinColor: '#f6cfba',
    defaults: {
      gender: 'female',
      faceShape: 'round',
      skinColor: '#f6cfba',
      hairStyle: 'curly_bob',
      hairColor: '#c49b6c',
      eyebrows: 'sharp',
      eyeShape: 'round',
      eyeColor: '#4b2e19',
      noseShape: 'button',
      mouthShape: 'neutral',
      eyelashes: 'long',
      freckles: 'none',
      accessory: 'none',
      clothingColor: '#db2777',
    },
  },
  // === 2 Additional 3D Studio Creator Presets (total 20 presets) ===
  {
    id: 'm7',
    gender: 'male',
    label: 'Omar · Beard Pro',
    labelAr: 'عمر · لحية احترافية',
    portraitSrc: '/assets/characters/m2.png',
    baseSkinColor: '#c68c60',
    beardAnchorY: 0.78,
    beardScale: 1.04,
    defaults: {
      gender: 'male',
      faceShape: 'square',
      skinColor: '#c68c60',
      hairStyle: 'fade',
      hairColor: '#181412',
      eyebrows: 'thick',
      eyeShape: 'almond',
      eyeColor: '#3b2314',
      noseShape: 'straight',
      mouthShape: 'smile',
      eyelashes: 'subtle',
      freckles: 'none',
      accessory: 'headphones',
      clothingColor: '#0f766e',
      topStyle: 'jacket',
      bottomStyle: 'joggers',
      shoeStyle: 'high_tops',
      beardStyle: 'full_beard',
      beardColor: '#181412',
    },
  },
  {
    id: 'f13',
    gender: 'female',
    label: 'Leila · Studio',
    labelAr: 'ليلى · استوديو',
    portraitSrc: '/assets/characters/f3.png',
    baseSkinColor: '#ab7148',
    defaults: {
      gender: 'female',
      faceShape: 'heart',
      skinColor: '#ab7148',
      hairStyle: 'ponytail',
      hairColor: '#2c1c14',
      eyebrows: 'arched',
      eyeShape: 'almond',
      eyeColor: '#613a1c',
      noseShape: 'straight',
      mouthShape: 'smile',
      eyelashes: 'bold',
      freckles: 'none',
      accessory: 'headphones',
      clothingColor: '#7c3aed',
      topStyle: 'hoodie',
      bottomStyle: 'jeans',
      shoeStyle: 'sneakers',
    },
  },
];

export function getPresetById(id?: string): CharacterPreset | undefined {
  if (!id) return undefined;
  return CHARACTER_PRESETS.find((p) => p.id === id);
}

/** Computes subtle real-time CSS filter adjusting brightness/contrast/warmth for skin tone selection. */
export function computePortraitSkinFilter(targetHex: string, baseHex?: string): string {
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 180;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  };
  const bLum = Math.max(40, lum(baseHex || '#efc5a8'));
  const tLum = Math.max(32, lum(targetHex || '#efc5a8'));
  const ratio = Math.max(0.42, Math.min(1.18, tLum / bLum));
  const sat = ratio < 0.72 ? 1.18 : ratio > 1.06 ? 0.92 : 1.0;
  const contrast = ratio < 0.72 ? 1.08 : 1.0;
  const sepia = ratio < 0.62 ? 0.24 : ratio < 0.85 ? 0.1 : 0;
  return `brightness(${ratio.toFixed(3)}) contrast(${contrast.toFixed(2)}) saturate(${sat.toFixed(2)}) sepia(${sepia.toFixed(2)})`;
}

export function applyCharacterPreset(
  current: CharacterCustomization,
  preset: CharacterPreset,
): CharacterCustomization {
  return {
    ...current,
    ...preset.defaults,
    name: current.name,
    clothing: current.clothing,
    portraitId: preset.id,
    portraitSrc: preset.portraitSrc,
    beardStyle: preset.gender === 'male' ? (preset.defaults.beardStyle ?? current.beardStyle ?? 'none') : 'none',
    beardColor: current.beardColor ?? preset.defaults.hairColor ?? current.hairColor,
  };
}
