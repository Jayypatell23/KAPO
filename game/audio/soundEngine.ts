"use client";

/**
 * Original procedural Web Audio API sound engine for KAPO!
 * Synthesizes wind ambience, string tension whirr, crisp cut snap, falling whistle,
 * festive victory fanfare, and UI feedback with zero external audio files.
 * Safe for iOS Safari / Android Chrome autoplay policies.
 */
class KapoSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private tensionOsc: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private initialized = false;
  private muted = false;
  private sfxVolume = 0.72;
  private musicVolume = 0.35;

  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {
        // Autoplay blocked until next gesture
      });
    }

    if (this.initialized || !this.ctx) return;
    this.initialized = true;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);

    // Filtered pink-ish noise buffer for realistic Ahmedabad rooftop wind ambience
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 0.85;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;

    noise.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();

    // Subtle hum for taut manjha string tension
    this.tensionOsc = this.ctx.createOscillator();
    this.tensionOsc.type = "triangle";
    this.tensionOsc.frequency.value = 180;
    this.tensionGain = this.ctx.createGain();
    this.tensionGain.gain.value = 0;
    this.tensionOsc.connect(this.tensionGain);
    this.tensionGain.connect(this.masterGain);
    this.tensionOsc.start();
  }

  configure(opts: { musicVolume: number; sfxVolume: number; muted: boolean }): void {
    this.musicVolume = opts.musicVolume;
    this.sfxVolume = opts.sfxVolume;
    this.muted = opts.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.08);
    }
  }

  updateAmbience(windSpeed: number, stringTension: number, isPulling: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.tensionGain || !this.tensionOsc) {
      return;
    }
    const now = this.ctx.currentTime;
    const windLevel = Math.min(0.24, 0.03 + (windSpeed / 22) * 0.14) * this.sfxVolume;
    this.windGain.gain.setTargetAtTime(windLevel, now, 0.15);
    this.windFilter.frequency.setTargetAtTime(240 + windSpeed * 32, now, 0.2);

    const tLevel = (isPulling ? stringTension * 0.055 : stringTension * 0.015) * this.sfxVolume;
    this.tensionGain.gain.setTargetAtTime(tLevel, now, 0.06);
    this.tensionOsc.frequency.setTargetAtTime(160 + stringTension * 290, now, 0.08);
  }

  startFestiveLoop(): void {
    if (this.musicTimer || typeof window === "undefined") return;
    // Gentle rhythmic Uttarayan rooftop pulse (dhol-inspired soft pattern)
    const pattern = [110, 0, 146.8, 0, 110, 164.8, 0, 130.8];
    let step = 0;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || this.musicVolume <= 0.02) return;
      if (this.ctx.state !== "running") return;
      const freq = pattern[step % pattern.length];
      step++;
      if (!freq) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055 * this.musicVolume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }, 340);
  }

  stopFestiveLoop(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playCutSnap(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp snap transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    gain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);

    // Bright celebratory chime for KAI PO CHE
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.065;
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = "triangle";
      chime.frequency.setValueAtTime(f, t);
      cGain.gain.setValueAtTime(0.001, t);
      cGain.gain.linearRampToValueAtTime(0.14 * this.sfxVolume, t + 0.02);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      chime.connect(cGain);
      cGain.connect(this.masterGain);
      chime.start(t);
      chime.stop(t + 0.45);
    });
  }

  playKiteFall(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.65);
    gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  playVictory(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16 * this.sfxVolume, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  playClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.055);
    gain.gain.setValueAtTime(0.09 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playCountdownTick(final = false): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(final ? 880 : 440, now);
    gain.gain.setValueAtTime(0.12 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (final ? 0.35 : 0.14));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (final ? 0.38 : 0.16));
  }
}

export const soundEngine = new KapoSoundEngine();
