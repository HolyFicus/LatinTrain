export type KeySoundKind =
  | 'letter'
  | 'accent'
  | 'backspace'
  | 'delete'
  | 'delete-word'
  | 'space'
  | 'enter';
export type ClickSoundKind = 'button' | 'surface';
export type FeedbackSoundKind = 'correct' | 'incorrect' | 'warning';
export type TypingIntensity = 'answer' | 'search';

export interface KeyEventModifiers {
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
}

export interface ClickTargetInfo {
  isDisabled?: boolean;
  isInteractive?: boolean;
  isToggleMute?: boolean;
}

// Warm D-major pentatonic frequencies (octave 5–6) for pleasant melodic typing
const PENTATONIC_FREQS = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
  1174.66, // D6
];

const MACRON_OR_SPECIAL_CHARS = new Set(['ā', 'ē', 'ī', 'ō', 'ū', 'Ā', 'Ē', 'Ī', 'Ō', 'Ū', '-']);

export function classifyKeyEvent(key: string, mod: KeyEventModifiers = {}): KeySoundKind | null {
  if (mod.isComposing) {
    return null;
  }
  if (key === 'Backspace' || key === 'Delete') {
    if (mod.ctrlKey || mod.metaKey || mod.altKey) return 'delete-word';
    return key === 'Delete' ? 'delete' : 'backspace';
  }
  if (mod.ctrlKey || mod.metaKey || mod.altKey) {
    return null;
  }
  if (key === 'Enter') return 'enter';
  if (key === ' ') return 'space';
  if (key.length === 1) {
    if (MACRON_OR_SPECIAL_CHARS.has(key)) return 'accent';
    return 'letter';
  }
  return null;
}

export function getTypingNoteFreq(char: string, lengthHint = 0): number {
  const code = char.toLowerCase().charCodeAt(0) || 0;
  const idx = Math.abs(code + lengthHint) % PENTATONIC_FREQS.length;
  return PENTATONIC_FREQS[idx];
}

export function classifyClickTarget(info: ClickTargetInfo): ClickSoundKind | null {
  if (info.isDisabled || info.isToggleMute) return null;
  return info.isInteractive ? 'button' : 'surface';
}

// --- Web Audio runtime synthesizer ---

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundEnabled = true;
let lastKeySoundAt = 0;
let lastClickSoundAt = 0;

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay resume errors
    });
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.035));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Quick exponentially decaying white noise for tactile mechanical click
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.24));
  }
  noiseBuffer = buffer;
  return buffer;
}

function playFilteredTick(
  ctx: AudioContext,
  now: number,
  freq: number,
  q: number,
  gainPeak: number,
  duration: number
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(q, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration);
}

export function playTypingSound(
  kind: KeySoundKind,
  char = '',
  lengthHint = 0,
  intensity: TypingIntensity = 'answer'
): void {
  if (!soundEnabled) return;
  const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (perfNow - lastKeySoundAt < 4) return;
  lastKeySoundAt = perfNow;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const scale = intensity === 'answer' ? 1 : 0.62;
  const jitter = 0.985 + Math.random() * 0.03;

  if (kind === 'letter' || kind === 'accent') {
    const baseFreq = getTypingNoteFreq(char, lengthHint) * (kind === 'accent' ? 1.189 : 1) * jitter;

    // 1. Tactile wooden-key / quill tick
    playFilteredTick(
      ctx,
      now,
      (kind === 'accent' ? 2800 : 2100) * jitter,
      1.6,
      0.08 * scale,
      0.022
    );

    // 2. Playful kalimba/marimba body tone
    const osc = ctx.createOscillator();
    osc.type = kind === 'accent' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.992, now + 0.09);

    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime((kind === 'accent' ? 0.09 : 0.075) * scale, now + 0.004);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'accent' ? 0.14 : 0.1));

    osc.connect(toneGain);
    toneGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // 3. Tiny bright overtone sparkle for macrons / hyphen
    if (kind === 'accent') {
      const over = ctx.createOscillator();
      over.type = 'sine';
      over.frequency.setValueAtTime(baseFreq * 2, now);
      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.linearRampToValueAtTime(0.028 * scale, now + 0.004);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      over.connect(overGain);
      overGain.connect(ctx.destination);
      over.start(now);
      over.stop(now + 0.095);
    }
    return;
  }

  if (kind === 'backspace' || kind === 'delete') {
    // Musical "un-pluck" in the same pentatonic kalimba family + soft downward parchment brush
    const scaleIdx = Math.max(0, lengthHint) % PENTATONIC_FREQS.length;
    const baseNote =
      PENTATONIC_FREQS[scaleIdx] * (kind === 'delete' ? 0.88 : 0.72) * jitter;
    const dropTarget = baseNote * (kind === 'delete' ? 0.78 : 0.82);

    // 1. Soft sweeping eraser/parchment tick
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime((kind === 'delete' ? 1650 : 1250) * jitter, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(
      (kind === 'delete' ? 920 : 680) * jitter,
      now + 0.032
    );
    sweepFilter.Q.setValueAtTime(1.4, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.062 * scale, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);
    noiseSrc.connect(sweepFilter);
    sweepFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.038);

    // 2. Warm descending kalimba/marimba pluck
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseNote, now);
    osc.frequency.exponentialRampToValueAtTime(dropTarget, now + 0.088);

    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(0.072 * scale, now + 0.004);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

    osc.connect(toneGain);
    toneGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.115);

    // 3. Subtle woody harmonic body (triangle overtone fading fast)
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(baseNote * 0.5, now);
    body.frequency.exponentialRampToValueAtTime(dropTarget * 0.5, now + 0.06);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.03 * scale, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.075);
    return;
  }

  if (kind === 'delete-word') {
    // Playful quick descending two-note kalimba cascade + soft paper brush
    playFilteredTick(ctx, now, 1180 * jitter, 1.2, 0.07 * scale, 0.042);
    const startIdx = (Math.max(0, lengthHint) + 2) % PENTATONIC_FREQS.length;
    const high = PENTATONIC_FREQS[Math.max(2, startIdx)] * 0.85 * jitter;
    const low = high * 0.667; // warm descending fifth

    [high, low].forEach((freq, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.085);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime((idx === 0 ? 0.065 : 0.055) * scale, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
    return;
  }

  if (kind === 'space') {
    // Warm hollow parchment spacebar tap
    playFilteredTick(ctx, now, 1100 * jitter, 1.1, 0.05 * scale, 0.026);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.055);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.048 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
    return;
  }

  if (kind === 'enter') {
    // Soft satisfying stamp/confirm click
    playFilteredTick(ctx, now, 1750, 1.4, 0.07 * scale, 0.024);
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.028;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.045 * scale, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }
}

export function playClickSound(kind: ClickSoundKind): void {
  if (!soundEnabled) return;
  const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (perfNow - lastClickSoundAt < 25) return;
  lastClickSoundAt = perfNow;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const jitter = 0.96 + Math.random() * 0.08;

  if (kind === 'button') {
    // Crisp, dignified ivory/stone tap
    playFilteredTick(ctx, now, 1900 * jitter, 2.0, 0.055, 0.018);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(590 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(255 * jitter, now + 0.042);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.068, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
    return;
  }

  // Soft muted parchment tap when clicking non-control surfaces
  playFilteredTick(ctx, now, 920 * jitter, 1.2, 0.022, 0.016);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(295 * jitter, now);
  osc.frequency.exponentialRampToValueAtTime(175 * jitter, now + 0.032);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.028, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.042);
}

export function playFeedbackSound(kind: FeedbackSoundKind): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (kind === 'correct') {
    // Soft uplifting D-major marimba/kalimba triad (D5 -> F#5 -> A5)
    playFilteredTick(ctx, now, 2200, 1.8, 0.045, 0.02);
    const notes = [587.33, 739.99, 880.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.052;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 2 ? 0.085 : 0.068, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);

      // Gentle woody harmonic sparkle
      if (idx === 2) {
        const over = ctx.createOscillator();
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 1.5, t);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.0001, t);
        og.gain.linearRampToValueAtTime(0.022, t + 0.008);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        over.connect(og);
        og.connect(ctx.destination);
        over.start(t);
        over.stop(t + 0.17);
      }
    });
    return;
  }

  if (kind === 'warning') {
    // Soft inquisitive amber nudge ("Внимательнее!"): gentle wood tick + G4 -> B4 warm shimmer
    playFilteredTick(ctx, now, 1550, 1.6, 0.048, 0.022);
    const notes = [392.0, 493.88];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.072;
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * (idx === 0 ? 1.015 : 1.0), t + 0.12);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.072, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
    });
    return;
  }

  // 'incorrect': soft muted descending wooden pluck (E4 -> C#4), never harsh
  playFilteredTick(ctx, now, 980, 1.3, 0.045, 0.024);
  const notes = [329.63, 277.18];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.075;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t + 0.15);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.068, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}

export function playUnmuteChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [587.33, 880.0].forEach((freq, i) => {
    const t = now + i * 0.055;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

function isEditableTextInput(target: EventTarget | null): HTMLInputElement | null {
  if (!(target instanceof HTMLInputElement)) return null;
  const type = target.type.toLowerCase();
  if (type === 'text' || type === 'search' || type === '') {
    return target;
  }
  return null;
}

export function attachGlobalSoundListeners(): () => void {
  if (typeof document === 'undefined') return () => {};

  const handlePointerDown = (event: PointerEvent) => {
    if (event.button > 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const toggleEl = target.closest('[data-sound-toggle="true"]');
    const interactiveEl = target.closest(
      'button, a, [role="button"], select, input, textarea, label'
    );
    const isDisabled =
      interactiveEl instanceof HTMLButtonElement ||
      interactiveEl instanceof HTMLInputElement ||
      interactiveEl instanceof HTMLSelectElement ||
      interactiveEl instanceof HTMLTextAreaElement
        ? interactiveEl.disabled
        : interactiveEl?.getAttribute('aria-disabled') === 'true';

    const kind = classifyClickTarget({
      isDisabled,
      isInteractive: Boolean(interactiveEl),
      isToggleMute: Boolean(toggleEl),
    });

    if (kind) {
      playClickSound(kind);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const input = isEditableTextInput(event.target);
    if (!input) return;
    if (event.repeat) return;

    const kind = classifyKeyEvent(event.key, {
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      isComposing: event.isComposing,
    });
    if (!kind) return;

    const intensity: TypingIntensity = input.type.toLowerCase() === 'search' ? 'search' : 'answer';
    playTypingSound(kind, event.key, input.value.length, intensity);
  };

  document.addEventListener('pointerdown', handlePointerDown, true);
  document.addEventListener('keydown', handleKeyDown, true);

  return () => {
    document.removeEventListener('pointerdown', handlePointerDown, true);
    document.removeEventListener('keydown', handleKeyDown, true);
  };
}
