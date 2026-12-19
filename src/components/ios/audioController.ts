import { soundEngine } from '../../game/audio';
import { GameSettings } from '../../types/game';

/**
 * Thin audio wrapper connecting the iOS-inspired phone OS to the game's
 * existing Web Audio soundEngine without modifying existing audio plumbing.
 */
export const IOSAudioController = {
  playClick(hapticsOrSoundEnabled: boolean) {
    if (!hapticsOrSoundEnabled) return;
    soundEngine.playClick();
  },

  playNotification(enabled: boolean) {
    if (!enabled) return;
    soundEngine.playNotification();
  },

  playTrack(trackIndex: number) {
    soundEngine.startMusic(trackIndex);
  },

  stopTrack() {
    soundEngine.stopMusic();
  },

  applyVolume(gameSettings: GameSettings, volumePercent: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(volumePercent)));
    soundEngine.applySettings({
      ...gameSettings,
      masterVolume: clamped / 100,
      muted: clamped <= 0 ? true : gameSettings.muted && clamped <= 0 ? true : false,
    });
  },
};
