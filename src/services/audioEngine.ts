import type { GameSettings } from '../types/railway';

class RailwayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientRunning = false;
  private trackInterval: number | null = null;
  private humOsc: OscillatorNode | null = null;
  private currentSpeedKmph = 0;
  private settings: GameSettings = {
    id: 'user_settings',
    masterVolume: 0.75,
    ambientVolume: 0.6,
    sfxVolume: 0.85,
    announcementsEnabled: true,
    graphicsQuality: 'FHD_HIGH',
    controlScheme: 'AUTO',
    showCoachLabels: true,
    timeScale: 1,
  };

  public applySettings(next: GameSettings) {
    this.settings = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next.masterVolume, this.ctx.currentTime, 0.05);
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(next.ambientVolume * 0.35, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(next.sfxVolume * 0.6, this.ctx.currentTime, 0.05);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.masterVolume;
      this.ambientGain.gain.value = this.settings.ambientVolume * 0.35;
      this.sfxGain.gain.value = this.settings.sfxVolume * 0.6;
      this.ambientGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startAmbience(isACCoach: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || this.ambientRunning) return;
    this.ambientRunning = true;

    // Gentle low frequency coach hum (AC blower / bogie rumble)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = isACCoach ? 96 : 68;
    gain.gain.value = isACCoach ? 0.12 : 0.06;
    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start();
    this.humOsc = osc;

    // Rhythmic track clack scheduler
    let beat = 0;
    this.trackInterval = window.setInterval(() => {
      if (!this.ambientRunning || this.currentSpeedKmph < 8) return;
      beat = (beat + 1) % 4;
      const delayFactor = Math.max(0.2, 110 / Math.max(20, this.currentSpeedKmph));
      if (beat === 0 || beat === 1) {
        this.playTrackJointClack(beat === 0 ? 1.0 : 0.75);
      }
      void delayFactor;
    }, 340);
  }

  public setTrainSpeed(kmph: number) {
    this.currentSpeedKmph = kmph;
    if (this.humOsc && this.ctx) {
      const targetFreq = kmph > 5 ? 64 + Math.min(70, kmph * 0.5) : 55;
      this.humOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.2);
    }
  }

  public stopAmbience() {
    this.ambientRunning = false;
    if (this.trackInterval !== null) {
      clearInterval(this.trackInterval);
      this.trackInterval = null;
    }
    if (this.humOsc) {
      try {
        this.humOsc.stop();
        this.humOsc.disconnect();
      } catch {
        // ignore
      }
      this.humOsc = null;
    }
  }

  private playTrackJointClack(intensity: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
    gain.gain.setValueAtTime(0.18 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playTrainHorn() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Authentic dual-tone Indian Railways locomotive horn (F#4 + A#4 chord)
    [369.99, 466.16].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      gain.gain.setValueAtTime(0.18, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playHhtBeep(success = true) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(success ? 880 : 320, now);
    if (success) {
      osc.frequency.setValueAtTime(1180, now + 0.07);
    }
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playDoorLatch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playRadioSquelch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.setValueAtTime(980, now + 0.05);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playStationAnnouncement(text: string) {
    if (!this.settings.announcementsEnabled) return;
    const ctx = this.ensureContext();
    if (ctx && this.sfxGain) {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 659.25];
      notes.forEach((n, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = n;
        const t = now + idx * 0.16;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.96;
        utter.pitch = 1.0;
        utter.volume = Math.min(1, this.settings.masterVolume * this.settings.sfxVolume);
        window.setTimeout(() => {
          window.speechSynthesis.speak(utter);
        }, 700);
      } catch {
        // Speech synthesis optional
      }
    }
  }
}

export const audioEngine = new RailwayAudioEngine();
