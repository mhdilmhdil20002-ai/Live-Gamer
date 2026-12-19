import { GameSettings, GraphicsPreset, HardwareCapabilities, LiveStreamConfig } from '../types/game';

export type SupportedFps = 30 | 60 | 120 | 144;
export type SupportedResolution = '720p' | '1080p' | '1440p' | '4K';

export interface HardwareProbeInput {
  cpuCores?: number;
  memoryGb?: number;
  screenWidth?: number;
  screenHeight?: number;
  devicePixelRatio?: number;
  estimatedHz?: number;
  gpuRenderer?: string;
  isSoftwareRenderer?: boolean;
}

/**
 * Pure device capability detection with optional override probe for deterministic tests.
 * Dynamically gates FPS tiers (30 / 60 / 120 / 144) and resolutions (720p - 4K) so
 * weaker hardware never exposes unsupported 120/144 FPS or 4K Ultra options.
 */
export function detectHardwareCapabilities(probe?: HardwareProbeInput): HardwareCapabilities {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const win = typeof window !== 'undefined' ? window : undefined;

  const cpuCores = Math.max(1, probe?.cpuCores ?? nav?.hardwareConcurrency ?? 4);
  const memoryGb = Math.max(2, probe?.memoryGb ?? nav?.deviceMemory ?? 4);
  const dpr = Math.max(1, probe?.devicePixelRatio ?? win?.devicePixelRatio ?? 1);
  const screenWidth = Math.max(640, probe?.screenWidth ?? (win?.screen?.width ?? 1280) * dpr);
  const screenHeight = Math.max(480, probe?.screenHeight ?? (win?.screen?.height ?? 720) * dpr);
  const gpuLabel = probe?.gpuRenderer || 'Standard WebGL GPU';
  const isSoftware =
    probe?.isSoftwareRenderer ??
    /swiftshader|llvmpipe|softpipe|software/i.test(gpuLabel);

  // Estimate refresh ceiling conservatively unless probed explicitly
  let estimatedHz = probe?.estimatedHz ?? 60;
  if (!probe?.estimatedHz) {
    if (isSoftware) {
      estimatedHz = 60;
    } else if (cpuCores >= 12 && memoryGb >= 16 && screenWidth >= 2560) {
      estimatedHz = 144;
    } else if (cpuCores >= 8 && memoryGb >= 8 && screenWidth >= 1920) {
      estimatedHz = 120;
    } else {
      estimatedHz = 60;
    }
  }

  let tier: HardwareCapabilities['tier'] = 'mid';
  if (isSoftware || cpuCores <= 2 || memoryGb <= 3) {
    tier = 'low';
  } else if (cpuCores >= 12 && memoryGb >= 16) {
    tier = 'ultra';
  } else if (cpuCores >= 6 && memoryGb >= 8) {
    tier = 'high';
  }

  // Gate supported FPS strictly by hardware tier & refresh ceiling
  const supportedFps: SupportedFps[] = [30];
  if (tier !== 'low' || !isSoftware) {
    supportedFps.push(60);
  }
  if (!isSoftware && (tier === 'high' || tier === 'ultra') && estimatedHz >= 115) {
    supportedFps.push(120);
  }
  if (!isSoftware && tier === 'ultra' && estimatedHz >= 138) {
    supportedFps.push(144);
  }

  // Gate supported resolutions strictly by GPU / display / memory tier
  const supportedResolutions: SupportedResolution[] = ['720p'];
  if (!isSoftware || screenWidth >= 1280) {
    supportedResolutions.push('1080p');
  }
  if (!isSoftware && (tier === 'high' || tier === 'ultra') && (screenWidth >= 2200 || memoryGb >= 8)) {
    supportedResolutions.push('1440p');
  }
  if (!isSoftware && tier === 'ultra' && (screenWidth >= 3200 || memoryGb >= 16)) {
    supportedResolutions.push('4K');
  }

  const maxFps = supportedFps[supportedFps.length - 1];
  const maxResolution = supportedResolutions[supportedResolutions.length - 1];
  const recommendedPreset: GraphicsPreset =
    tier === 'low' ? 'low' : tier === 'mid' ? 'medium' : tier === 'high' ? 'high' : 'ultra';

  return {
    tier,
    cpuCores,
    memoryGb,
    estimatedHz,
    maxFps,
    maxResolution,
    supportedFps,
    supportedResolutions,
    gpuLabel,
    isSoftware,
    recommendedPreset,
  };
}

export function clampFpsToHardware(
  desired: number,
  caps: HardwareCapabilities,
): SupportedFps {
  const allowed = caps.supportedFps;
  let best: SupportedFps = allowed[0];
  for (const fps of allowed) {
    if (fps <= desired) best = fps;
  }
  return best;
}

export function clampResolutionToHardware(
  desired: LiveStreamConfig['quality'],
  caps: HardwareCapabilities,
): SupportedResolution {
  if (caps.supportedResolutions.includes(desired)) return desired;
  return caps.maxResolution;
}

export function clampSettingsToHardware(
  settings: GameSettings,
  caps: HardwareCapabilities,
): GameSettings {
  const clampedFps = clampFpsToHardware(settings.targetFps, caps);
  return {
    ...settings,
    targetFps: clampedFps,
    lowMemoryMode: settings.lowMemoryMode ?? caps.tier === 'low',
    shadowQuality:
      caps.tier === 'low' && settings.shadowQuality === 'high'
        ? 'low'
        : settings.shadowQuality,
  };
}

let cachedCaps: HardwareCapabilities | null = null;

export function getCachedHardwareCapabilities(): HardwareCapabilities {
  if (cachedCaps) return cachedCaps;
  let gpuLabel = 'Standard WebGL GPU';
  let isSoftwareRenderer = false;
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const r = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          if (r) {
            gpuLabel = r;
            isSoftwareRenderer = /swiftshader|llvmpipe|softpipe|software/i.test(r);
          }
        }
      }
    } catch {
      // Ignore probe error in restricted environments
    }
  }
  cachedCaps = detectHardwareCapabilities({ gpuRenderer: gpuLabel, isSoftwareRenderer });
  return cachedCaps;
}
