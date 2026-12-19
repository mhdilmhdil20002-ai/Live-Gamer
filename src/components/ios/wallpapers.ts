import { IOSWallpaper, IOSWallpaperPosition } from './types';

export const IOS_WALLPAPERS: IOSWallpaper[] = [
  {
    id: 'aurora_twilight',
    name: 'Aurora Twilight',
    nameAr: 'شفق المساء',
    category: 'Dynamic',
    background:
      'radial-gradient(circle at 20% 22%, #3b82f6 0%, transparent 50%), radial-gradient(circle at 82% 28%, #a855f7 0%, transparent 48%), radial-gradient(circle at 50% 85%, #0ea5e9 0%, transparent 52%), linear-gradient(160deg, #0b1026 0%, #17133a 48%, #070b1a 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0.34) 100%)',
    previewAccent: '#60a5fa',
  },
  {
    id: 'crimson_studio',
    name: 'Crimson Studio',
    nameAr: 'استوديو قرمزي',
    category: 'Studio',
    background:
      'radial-gradient(circle at 18% 20%, #dc2626 0%, transparent 48%), radial-gradient(circle at 85% 70%, #991b1b 0%, transparent 52%), radial-gradient(circle at 60% 35%, #f97316 0%, transparent 38%), linear-gradient(165deg, #0f070a 0%, #1c0b11 55%, #080507 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.26) 0%, rgba(0,0,0,0.12) 50%, rgba(0,0,0,0.42) 100%)',
    previewAccent: '#ef4444',
  },
  {
    id: 'solar_horizon',
    name: 'Solar Horizon',
    nameAr: 'أفق الشمس',
    category: 'Dynamic',
    background:
      'radial-gradient(circle at 50% 72%, #fb923c 0%, transparent 44%), radial-gradient(circle at 24% 32%, #f43f5e 0%, transparent 46%), radial-gradient(circle at 80% 18%, #6366f1 0%, transparent 50%), linear-gradient(180deg, #1e1b4b 0%, #4c1d95 36%, #9d174d 68%, #f59e0b 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.08) 55%, rgba(0,0,0,0.32) 100%)',
    previewAccent: '#fb923c',
  },
  {
    id: 'deep_ocean',
    name: 'Deep Ocean',
    nameAr: 'أعماق المحيط',
    category: 'Dynamic',
    background:
      'radial-gradient(circle at 30% 18%, #06b6d4 0%, transparent 45%), radial-gradient(circle at 75% 65%, #0284c7 0%, transparent 48%), linear-gradient(165deg, #042f2e 0%, #082f49 48%, #020617 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.35) 100%)',
    previewAccent: '#22d3ee',
  },
  {
    id: 'emerald_alpine',
    name: 'Emerald Alpine',
    nameAr: 'الزمرد الهادئ',
    category: 'Minimal',
    background:
      'radial-gradient(circle at 72% 24%, #10b981 0%, transparent 48%), radial-gradient(circle at 20% 78%, #047857 0%, transparent 50%), linear-gradient(155deg, #052e16 0%, #064e3b 42%, #091318 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.36) 100%)',
    previewAccent: '#34d399',
  },
  {
    id: 'midnight_titanium',
    name: 'Midnight Titanium',
    nameAr: 'تيتانيوم الليل',
    category: 'Minimal',
    background:
      'radial-gradient(circle at 50% 18%, #475569 0%, transparent 42%), radial-gradient(circle at 18% 82%, #1e293b 0%, transparent 55%), linear-gradient(170deg, #0f172a 0%, #090d16 55%, #020617 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.14) 55%, rgba(0,0,0,0.38) 100%)',
    previewAccent: '#94a3b8',
  },
  {
    id: 'daylight_porcelain',
    name: 'Daylight Porcelain',
    nameAr: 'ضوء النهار',
    category: 'Minimal',
    background:
      'radial-gradient(circle at 25% 22%, #bfdbfe 0%, transparent 48%), radial-gradient(circle at 78% 72%, #fbcfe8 0%, transparent 48%), linear-gradient(160deg, #f8fafc 0%, #e0f2fe 52%, #f1f5f9 100%)',
    overlayGradient: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 50%, rgba(15,23,42,0.16) 100%)',
    previewAccent: '#3b82f6',
    darkTextPreferred: true,
  },
];

export const WallpaperManager = {
  getAll(): IOSWallpaper[] {
    return IOS_WALLPAPERS;
  },

  getById(id: string | undefined): IOSWallpaper {
    return IOS_WALLPAPERS.find((w) => w.id === id) ?? IOS_WALLPAPERS[0];
  },

  buildStyle(
    wallpaperId: string,
    scalePercent: number,
    position: IOSWallpaperPosition,
  ): { backgroundImage: string; transform: string; transformOrigin: string } {
    const wp = WallpaperManager.getById(wallpaperId);
    const scale = Math.max(1, Math.min(1.4, scalePercent / 100));
    const origin =
      position === 'top' ? '50% 15%' : position === 'bottom' ? '50% 85%' : '50% 50%';
    return {
      backgroundImage: `${wp.overlayGradient}, ${wp.background}`,
      transform: `scale(${scale})`,
      transformOrigin: origin,
    };
  },
};
