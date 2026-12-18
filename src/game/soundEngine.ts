const MUTE_STORAGE_KEY = 'synapse_rush_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private lastHoverAt = 0;
  private lastTickAt = 0;

  constructor() {
    this.muted = this.loadMuteState();
  }

  private loadMuteState(): boolean {
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private saveMuteState(muted: boolean): void {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;

    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.saveMuteState(muted);
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Crisp subtle pop on button hover, throttled to prevent rapid sweep clipping. */
  playHoverPop(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 40) return;
    this.lastHoverAt = nowMs;

    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.028);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  /** Rising harmonic chime on puzzle success; pitch climbs with streak. */
  playSuccessChime(streak: number): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const semitoneBoost = Math.min(12, Math.max(0, streak - 1));
    const baseFreq = 440 * Math.pow(2, semitoneBoost / 12);
    const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];

    notes.forEach((freq, idx) => {
      const start = t + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  /** Low sawtooth buzzer + sub-bass thud on failure or timeout. */
  playFailureBuzzer(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;

    // Buzzer layer
    const buzzOsc = ctx.createOscillator();
    const buzzGain = ctx.createGain();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.setValueAtTime(155, t);
    buzzOsc.frequency.exponentialRampToValueAtTime(88, t + 0.22);

    buzzGain.gain.setValueAtTime(0.0001, t);
    buzzGain.gain.linearRampToValueAtTime(0.09, t + 0.012);
    buzzGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);

    buzzOsc.connect(buzzGain);
    buzzGain.connect(ctx.destination);
    buzzOsc.start(t);
    buzzOsc.stop(t + 0.24);

    // Thud layer
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(115, t);
    thudOsc.frequency.exponentialRampToValueAtTime(40, t + 0.16);

    thudGain.gain.setValueAtTime(0.0001, t);
    thudGain.gain.linearRampToValueAtTime(0.18, t + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(t);
    thudOsc.stop(t + 0.19);
  }

  /** Ticking pulse when round timer drops below 25%, throttled to ~260ms intervals. */
  playTimerTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 260) return;
    this.lastTickAt = nowMs;

    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, t);
    osc.frequency.exponentialRampToValueAtTime(720, t + 0.025);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  /** Subtle muted blip when an AI opponent solves a problem in Ranked Bot Duel. */
  playBotSolvePing(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.04);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.03, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}

export const soundEngine = new SoundEngine();
