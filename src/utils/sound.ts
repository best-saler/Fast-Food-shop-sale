const SOUND_STORAGE_KEY = 'flavorist_click_sound';

let audioCtx: AudioContext | null = null;
let cachedEnabled: boolean | null = null;

function readInitialPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === 'off') return false;
    return true;
  } catch {
    return true;
  }
}

export function isSoundEnabled(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readInitialPreference();
  }
  return cachedEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage errors (private mode, restricted contexts)
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;

  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextCtor) return null;
  try {
    audioCtx = new AudioContextCtor();
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a gentle, low-volume tactile click sound via Web Audio API.
 * Fails silently when muted, unavailable, or blocked by browser autoplay policy.
 */
export function playSoftClick(variant: 'default' | 'primary' = 'default'): void {
  if (!isSoundEnabled()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = 'triangle';
    const startFreq = variant === 'primary' ? 420 : 340;
    const endFreq = variant === 'primary' ? 190 : 155;

    oscillator.frequency.setValueAtTime(startFreq, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFreq, now + 0.048);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);

    const peakGain = variant === 'primary' ? 0.05 : 0.038;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.006);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.06);
  } catch {
    // Gracefully skip audio on restricted devices
  }
}
