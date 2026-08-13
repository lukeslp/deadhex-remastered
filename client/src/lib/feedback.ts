// FeedbackManager — browser-native sound and haptic cues shared by every game.
// Uses short synthesized tones so the portal has no audio asset downloads.

export type FeedbackCue =
  | "tap"
  | "assign"
  | "move"
  | "attack"
  | "loot"
  | "build"
  | "positive"
  | "danger"
  | "victory"
  | "defeat";

type ToneShape = OscillatorType;

const HAPTICS: Record<FeedbackCue, number | number[]> = {
  tap: 12,
  assign: 10,
  move: 8,
  attack: 18,
  loot: [10, 30, 18],
  build: [15, 40, 25],
  positive: [12, 40, 20],
  danger: [38, 32, 48],
  victory: [18, 45, 28, 45, 38],
  defeat: [70, 50, 85],
};

class FeedbackManager {
  private context: AudioContext | null = null;
  private soundEnabled = true;
  private hapticsEnabled = true;
  private initialized = false;

  private initialize() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    this.soundEnabled = window.localStorage.getItem("micro-games-sound") !== "off";
    this.hapticsEnabled = window.localStorage.getItem("micro-games-haptics") !== "off";
  }

  isSoundEnabled() {
    this.initialize();
    return this.soundEnabled;
  }

  isHapticsEnabled() {
    this.initialize();
    return this.hapticsEnabled;
  }

  setSoundEnabled(enabled: boolean) {
    this.initialize();
    this.soundEnabled = enabled;
    window.localStorage.setItem("micro-games-sound", enabled ? "on" : "off");
  }

  setHapticsEnabled(enabled: boolean) {
    this.initialize();
    this.hapticsEnabled = enabled;
    window.localStorage.setItem("micro-games-haptics", enabled ? "on" : "off");
  }

  trigger(cue: FeedbackCue) {
    this.initialize();
    this.playSound(cue);
    this.vibrate(cue);
  }

  private getContext() {
    if (typeof window === "undefined") return null;
    if (!this.context) {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      this.context = new AudioContextClass();
    }
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }

  private tone(frequency: number, duration: number, gain: number, shape: ToneShape, offset = 0, endFrequency?: number) {
    const context = this.getContext();
    if (!context) return;
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  private playSound(cue: FeedbackCue) {
    if (!this.soundEnabled) return;
    switch (cue) {
      case "tap": this.tone(660, 0.045, 0.035, "sine"); break;
      case "assign": this.tone(320, 0.065, 0.045, "triangle", 0, 400); break;
      case "move": this.tone(170, 0.04, 0.025, "sine", 0, 145); break;
      case "attack": this.tone(110, 0.09, 0.06, "square", 0, 70); break;
      case "loot":
        this.tone(520, 0.07, 0.045, "sine");
        this.tone(780, 0.09, 0.05, "sine", 0.07);
        break;
      case "build":
        this.tone(220, 0.08, 0.055, "triangle");
        this.tone(330, 0.1, 0.05, "triangle", 0.09);
        break;
      case "positive":
        this.tone(440, 0.07, 0.05, "sine");
        this.tone(660, 0.11, 0.05, "sine", 0.075);
        break;
      case "danger": this.tone(155, 0.17, 0.06, "sawtooth", 0, 105); break;
      case "victory":
        [440, 554, 659, 880].forEach((frequency, index) => this.tone(frequency, 0.16, 0.055, "triangle", index * 0.09));
        break;
      case "defeat":
        this.tone(230, 0.13, 0.065, "sine", 0, 145);
        this.tone(170, 0.25, 0.06, "sine", 0.12, 72);
        break;
    }
  }

  private vibrate(cue: FeedbackCue) {
    if (!this.hapticsEnabled || typeof navigator === "undefined" || !("vibrate" in navigator)) return;
    try {
      navigator.vibrate(HAPTICS[cue]);
    } catch {
      // Haptics are enhancement-only; unsupported devices should remain silent.
    }
  }
}

export const feedback = new FeedbackManager();
