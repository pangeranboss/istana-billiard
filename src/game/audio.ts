import type { SoundKind } from "./physics";

export class BilliardAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private lastCollision = 0;
  enabled = true;
  volume = 0.72;

  private ensure() {
    if (typeof window === "undefined") return null;
    if (!this.context) {
      const AudioContextClass = window.AudioContext;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
      const length = Math.floor(this.context.sampleRate * 0.15);
      this.noise = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }

  unlock() {
    this.ensure();
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) this.ensure();
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.02);
  }

  private tone(frequency: number, duration: number, gain: number, type: OscillatorType = "sine", slide = 1) {
    const context = this.ensure();
    if (!context || !this.master || !this.enabled) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, frequency * slide), context.currentTime + duration);
    envelope.gain.setValueAtTime(Math.max(0.0001, gain), context.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.01);
  }

  private burst(duration: number, gain: number, frequency: number) {
    const context = this.ensure();
    if (!context || !this.master || !this.noise || !this.enabled) return;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 1.5;
    envelope.gain.setValueAtTime(gain, context.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start();
    source.stop(context.currentTime + duration);
  }

  play(kind: SoundKind, intensity = 0.5) {
    if (!this.enabled) return;
    const now = performance.now();
    const strength = Math.max(0.08, Math.min(1, intensity));
    if (kind === "ball") {
      if (now - this.lastCollision < 24) return;
      this.lastCollision = now;
      this.tone(1450 + strength * 650, 0.035 + strength * 0.02, 0.055 * strength, "sine", 0.5);
      this.burst(0.025, 0.022 * strength, 2800);
    } else if (kind === "rail") {
      this.tone(240 + strength * 90, 0.055, 0.035 * strength, "triangle", 0.58);
      this.burst(0.035, 0.015 * strength, 600);
    } else if (kind === "pocket") {
      this.tone(155, 0.19, 0.09, "sine", 0.38);
      this.burst(0.09, 0.04, 330);
    } else {
      this.tone(620 + strength * 240, 0.045, 0.075 * strength, "triangle", 0.4);
      this.burst(0.026, 0.025 * strength, 1900);
    }
  }

  fanfare(won: boolean) {
    if (!this.enabled) return;
    const notes = won ? [392, 523.25, 659.25, 783.99] : [293.66, 261.63, 220];
    notes.forEach((note, index) => {
      window.setTimeout(() => this.tone(note, 0.28, 0.055, "sine", 1.01), index * 105);
    });
  }
}
