import type { KnifeDef } from "./knives";

/**
 * Tiny zero-asset sound engine. Every effect is synthesised in the browser
 * with the Web Audio API, so there are no audio files to download.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.62, now, 0.025);
    }
  }

  /** Must be called from a user gesture before sounds can play. */
  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
  }

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;

      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.62;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.18;

      this.master.connect(compressor);
      compressor.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 1);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noise = buffer;
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    return this.ensure();
  }

  private noiseSource(ctx: AudioContext) {
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    return source;
  }

  /** Crisp blade swish + juicy splat. */
  playSlice(knife: KnifeDef, options?: { pitch?: number; weight?: number }) {
    const ctx = this.ready();
    if (!ctx || !this.master) return;

    const t = ctx.currentTime;
    const s = knife.slash;
    const pitch = (options?.pitch ?? 1) * (0.94 + Math.random() * 0.12);
    const weight = options?.weight ?? 1;
    const out = this.master;

    // 1. Airy "shing" — band-passed noise sweeping down.
    const swish = this.noiseSource(ctx);
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = s.noiseQ;
    band.frequency.setValueAtTime(s.noiseFreq * pitch * 1.9, t);
    band.frequency.exponentialRampToValueAtTime(
      Math.max(180, s.noiseFreq * pitch * 0.55),
      t + s.duration,
    );
    const swishGain = ctx.createGain();
    swishGain.gain.setValueAtTime(0.0001, t);
    swishGain.gain.exponentialRampToValueAtTime(s.noiseLevel * 0.7, t + 0.012);
    swishGain.gain.exponentialRampToValueAtTime(0.0001, t + s.duration);
    swish.connect(band);
    band.connect(swishGain);
    swishGain.connect(out);
    swish.start(t, Math.random() * 0.5);
    swish.stop(t + s.duration + 0.03);

    // 2. Low body "thock".
    const body = ctx.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(s.bodyHz * pitch * 1.8, t);
    body.frequency.exponentialRampToValueAtTime(s.bodyHz * 0.55, t + 0.11);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.2, t + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(t);
    body.stop(t + 0.16);

    // 3. Metallic ring that gives each knife its own character.
    const ring = ctx.createOscillator();
    ring.type = "triangle";
    ring.frequency.setValueAtTime(s.ringHz * (0.92 + Math.random() * 0.16), t);
    ring.frequency.exponentialRampToValueAtTime(s.ringHz * 0.94, t + s.ringDecay * 3);
    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.0001, t);
    ringGain.gain.exponentialRampToValueAtTime(s.ringLevel, t + 0.012);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, t + s.ringDecay * 3.2);
    ring.connect(ringGain);
    ringGain.connect(out);
    ring.start(t);
    ring.stop(t + s.ringDecay * 3.4 + 0.02);

    // 4. Wet fruit pop + low splat.
    const pop = ctx.createOscillator();
    pop.type = "sine";
    const popStart = 220 * pitch * (0.8 + 0.4 * weight);
    pop.frequency.setValueAtTime(popStart, t + 0.008);
    pop.frequency.exponentialRampToValueAtTime(popStart * 0.38, t + 0.12);
    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.0001, t + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.16 * weight, t + 0.02);
    popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    pop.connect(popGain);
    popGain.connect(out);
    pop.start(t + 0.006);
    pop.stop(t + 0.16);

    const splat = this.noiseSource(ctx);
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(1100 * pitch, t);
    low.frequency.exponentialRampToValueAtTime(260, t + 0.16);
    const splatGain = ctx.createGain();
    splatGain.gain.setValueAtTime(0.0001, t);
    splatGain.gain.exponentialRampToValueAtTime(0.15 * weight, t + 0.018);
    splatGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    splat.connect(low);
    low.connect(splatGain);
    splatGain.connect(out);
    splat.start(t, Math.random() * 0.6);
    splat.stop(t + 0.2);
  }

  /** A short bright chime that climbs with the combo count. */
  playCombo(combo: number) {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semis = steps[Math.min(steps.length - 1, Math.max(0, combo - 2))];
    const freq = 523.25 * Math.pow(2, semis / 12);
    const t = ctx.currentTime + 0.02;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    const shimmer = ctx.createOscillator();
    shimmer.type = "triangle";
    shimmer.frequency.setValueAtTime(freq * 2, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.085, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, t);
    shimmerGain.gain.exponentialRampToValueAtTime(0.028, t + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.master);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.25);
    shimmer.start(t);
    shimmer.stop(t + 0.18);
  }

  /** Soft swish used when previewing a knife in the picker. */
  previewKnife(knife: KnifeDef) {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const s = knife.slash;

    const swish = this.noiseSource(ctx);
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = s.noiseQ;
    band.frequency.setValueAtTime(s.noiseFreq * 0.7, t);
    band.frequency.exponentialRampToValueAtTime(s.noiseFreq * 2.1, t + s.duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(s.noiseLevel * 0.38, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + s.duration + 0.05);
    swish.connect(band);
    band.connect(gain);
    gain.connect(this.master);
    swish.start(t, Math.random() * 0.4);
    swish.stop(t + s.duration + 0.08);

    const ring = ctx.createOscillator();
    ring.type = "triangle";
    ring.frequency.setValueAtTime(s.ringHz * 1.15, t);
    ring.frequency.exponentialRampToValueAtTime(s.ringHz, t + 0.2);
    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.0001, t);
    ringGain.gain.exponentialRampToValueAtTime(s.ringLevel * 0.7, t + 0.02);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    ring.connect(ringGain);
    ringGain.connect(this.master);
    ring.start(t);
    ring.stop(t + 0.3);
  }

  playStart() {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.tone(ctx, 392, t, 0.12, 0.09, "triangle", 784);
    this.tone(ctx, 587.33, t + 0.09, 0.2, 0.1, "triangle", 1174.66);
    this.tone(ctx, 880, t + 0.17, 0.26, 0.07, "sine", 1760);
  }

  playTick(urgent = false) {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.tone(ctx, urgent ? 880 : 660, t, 0.07, 0.065, "sine", 520);
  }

  playGameOver() {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.tone(ctx, 659.25, t, 0.22, 0.085, "sine", 659.25);
    this.tone(ctx, 523.25, t + 0.16, 0.24, 0.085, "sine", 523.25);
    this.tone(ctx, 392, t + 0.32, 0.5, 0.1, "sine", 392);
    this.tone(ctx, 261.63, t + 0.48, 0.65, 0.07, "triangle", 261.63);
  }

  playClick() {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    this.tone(ctx, 440, ctx.currentTime, 0.06, 0.045, "sine", 320);
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    peak: number,
    type: OscillatorType,
    endFreq: number,
  ) {
    if (!this.master) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }
}

export const sound = new SoundEngine();
