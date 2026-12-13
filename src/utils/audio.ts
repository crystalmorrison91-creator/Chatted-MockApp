// Web Audio API sound synthesizer for authentic chat feedback (no external sound files required)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export const playSentSound = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Ignore audio errors gracefully
  }
};

export const playReceiveSound = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
    osc1.frequency.setValueAtTime(783.99, ctx.currentTime + 0.08); // G5

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1318.5, ctx.currentTime + 0.08); // E6

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start(ctx.currentTime + 0.08);
    osc1.stop(ctx.currentTime + 0.3);
    osc2.stop(ctx.currentTime + 0.3);
  } catch {
    // Ignore
  }
};

export const playPopSound = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // Ignore
  }
};

export class RingtonePlayer {
  private intervalId: number | null = null;
  private isPlaying = false;

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;

    const playChime = () => {
      try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(480, now + 0.2);

        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 1.2);
      } catch {
        // Ignore
      }
    };

    playChime();
    this.intervalId = window.setInterval(playChime, 2400);
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export type VoicePlaybackRate = 1 | 1.5 | 2;

export interface VoiceNotePlaybackState {
  playingId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  progress: number; // 0..1
  rate: VoicePlaybackRate;
  hasPlayedIds: Record<string, boolean>;
}

const voiceState: VoiceNotePlaybackState = {
  playingId: null,
  isPlaying: false,
  isPaused: false,
  progress: 0,
  rate: 1,
  hasPlayedIds: {}
};

type VoiceListener = (state: VoiceNotePlaybackState) => void;
const voiceListeners = new Set<VoiceListener>();
let tickTimerId: number | null = null;
let audioBeatTimerId: number | null = null;
let activeSpokenText = '';
let activeDurationSec = 6;
let activeOnFinished: (() => void) | undefined;
let lastTickAt = 0;

function emitVoiceState() {
  const snapshot: VoiceNotePlaybackState = {
    playingId: voiceState.playingId,
    isPlaying: voiceState.isPlaying,
    isPaused: voiceState.isPaused,
    progress: voiceState.progress,
    rate: voiceState.rate,
    hasPlayedIds: { ...voiceState.hasPlayedIds }
  };
  voiceListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {}
  });
}

export function getVoiceNoteState(): VoiceNotePlaybackState {
  return {
    playingId: voiceState.playingId,
    isPlaying: voiceState.isPlaying,
    isPaused: voiceState.isPaused,
    progress: voiceState.progress,
    rate: voiceState.rate,
    hasPlayedIds: { ...voiceState.hasPlayedIds }
  };
}

export function subscribeVoiceNote(listener: VoiceListener): () => void {
  voiceListeners.add(listener);
  listener(getVoiceNoteState());
  return () => {
    voiceListeners.delete(listener);
  };
}

function clearPlaybackTimers() {
  if (tickTimerId !== null) {
    window.clearInterval(tickTimerId);
    tickTimerId = null;
  }
  if (audioBeatTimerId !== null) {
    window.clearInterval(audioBeatTimerId);
    audioBeatTimerId = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function parseVoiceDurationSeconds(durationStr?: string, fallback = 6): number {
  if (!durationStr) return fallback;
  const parts = String(durationStr).trim().split(':').map((n) => Number(n));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(2, parts[0] * 60 + parts[1]);
  }
  const single = Number(durationStr);
  return Number.isFinite(single) && single > 0 ? Math.max(2, single) : fallback;
}

function playSynthBeat(stepIndex: number) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210 + ((stepIndex * 53) % 150), ctx.currentTime);
    gain.gain.setValueAtTime(0.055, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {}
}

function startActiveEngine(startFraction: number) {
  clearPlaybackTimers();
  lastTickAt = performance.now();

  const cleanText = (activeSpokenText || '')
    .replace(/^🎤\s*\[?Voice(?:\s*Note|\s*Message)?\]?:?\s*/i, '')
    .trim();

  let usingSpeech = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && cleanText) {
    try {
      const sliceIdx =
        startFraction > 0.05 && startFraction < 0.95
          ? Math.floor(cleanText.length * startFraction)
          : 0;
      const chunk = cleanText.slice(sliceIdx).trim() || cleanText;
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.rate = voiceState.rate;
      utterance.pitch = 1.02;
      utterance.onend = () => {
        if (voiceState.isPlaying) {
          finishActivePlayback();
        }
      };
      utterance.onerror = () => {
        // Let timer fallback keep driving cleanly
      };
      window.speechSynthesis.speak(utterance);
      usingSpeech = true;
    } catch {
      usingSpeech = false;
    }
  }

  let beatStep = 0;
  if (!usingSpeech) {
    playSynthBeat(beatStep++);
    audioBeatTimerId = window.setInterval(() => {
      if (voiceState.isPlaying && !voiceState.isPaused) {
        playSynthBeat(beatStep++);
      }
    }, Math.max(160, Math.round(320 / voiceState.rate)));
  }

  tickTimerId = window.setInterval(() => {
    if (!voiceState.isPlaying || voiceState.isPaused) {
      lastTickAt = performance.now();
      return;
    }
    const now = performance.now();
    const dtSec = Math.max(0, (now - lastTickAt) / 1000);
    lastTickAt = now;
    const nextProgress = Math.min(
      1,
      voiceState.progress + (dtSec * voiceState.rate) / Math.max(2, activeDurationSec)
    );
    voiceState.progress = nextProgress;
    emitVoiceState();
    if (nextProgress >= 1) {
      finishActivePlayback();
    }
  }, 60);
}

function finishActivePlayback() {
  clearPlaybackTimers();
  const cb = activeOnFinished;
  voiceState.playingId = null;
  voiceState.isPlaying = false;
  voiceState.isPaused = false;
  voiceState.progress = 0;
  activeOnFinished = undefined;
  emitVoiceState();
  cb?.();
}

export const stopVoiceNoteAudio = () => {
  clearPlaybackTimers();
  voiceState.playingId = null;
  voiceState.isPlaying = false;
  voiceState.isPaused = false;
  voiceState.progress = 0;
  activeOnFinished = undefined;
  emitVoiceState();
};

export function toggleVoiceNote(
  id: string,
  spokenText?: string,
  durationSeconds = 6,
  onFinished?: () => void
) {
  if (voiceState.playingId === id) {
    if (voiceState.isPlaying && !voiceState.isPaused) {
      // Pause currently playing voice note (keeps bubble in paused state with blue scrubber dot & external badge!)
      clearPlaybackTimers();
      voiceState.isPlaying = false;
      voiceState.isPaused = true;
      emitVoiceState();
      return;
    }
    if (voiceState.isPaused) {
      // Resume from paused progress
      voiceState.isPlaying = true;
      voiceState.isPaused = false;
      emitVoiceState();
      startActiveEngine(voiceState.progress);
      return;
    }
  }

  // Start fresh note
  clearPlaybackTimers();
  activeSpokenText = spokenText || '';
  activeDurationSec = Math.max(2, durationSeconds);
  activeOnFinished = onFinished;
  voiceState.playingId = id;
  voiceState.isPlaying = true;
  voiceState.isPaused = false;
  voiceState.progress = 0;
  voiceState.hasPlayedIds[id] = true;
  emitVoiceState();
  startActiveEngine(0);
}

export function seekVoiceNote(
  id: string,
  fraction: number,
  spokenText?: string,
  durationSeconds = 6
) {
  const clamped = Math.max(0, Math.min(0.99, fraction));
  if (voiceState.playingId !== id) {
    clearPlaybackTimers();
    activeSpokenText = spokenText || '';
    activeDurationSec = Math.max(2, durationSeconds);
    voiceState.playingId = id;
    voiceState.isPlaying = false;
    voiceState.isPaused = true;
    voiceState.hasPlayedIds[id] = true;
  }
  voiceState.progress = clamped;
  emitVoiceState();
  if (voiceState.isPlaying && !voiceState.isPaused) {
    startActiveEngine(clamped);
  }
}

export function cycleVoiceNoteRate() {
  const next: VoicePlaybackRate =
    voiceState.rate === 1 ? 1.5 : voiceState.rate === 1.5 ? 2 : 1;
  voiceState.rate = next;
  emitVoiceState();
  if (voiceState.playingId && voiceState.isPlaying && !voiceState.isPaused) {
    startActiveEngine(voiceState.progress);
  }
}

export const playVoiceNoteAudio = (
  spokenText?: string,
  durationSeconds = 4,
  onFinished?: () => void
) => {
  const id = `legacy-${Date.now()}`;
  toggleVoiceNote(id, spokenText, durationSeconds, onFinished);
};
