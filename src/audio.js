// Web Audio helper: chimes, short sound effects, and a soft ambient "nasheed" pad.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.nasheedTimer = null;
    this.nasheedOn = false;
    this.enabled = true;
    this.volume = 0.25;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
    this.master.connect(this.ctx.destination);
  }

  setEnabled(on) {
    this.enabled = on;
    this.init();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.05);
    }
    if (on && this.nasheedOn && !this.nasheedTimer) this.startNasheed();
  }

  tone(freq, duration = 0.3, type = 'sine', delay = 0, gain = 0.16) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type === 'sine-bell' ? 'sine' : type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {
      /* Audio is optional; ignore browser restrictions. */
    }
  }

  pop() {
    this.tone(440, 0.1, 'triangle');
    this.tone(660, 0.09, 'sine', 0.045);
  }

  tick() {
    this.tone(1000, 0.03, 'triangle', 0, 0.08);
  }

  success() {
    [293.66, 329.63, 392, 440, 587.33].forEach((f, i) => this.tone(f, 0.7, 'sine-bell', i * 0.1));
  }

  failure() {
    this.tone(196, 0.35, 'triangle');
    this.tone(174.61, 0.5, 'triangle', 0.15);
  }

  sparkle() {
    [880, 1046.5, 1318.5, 1568].forEach((f, i) => this.tone(f, 0.28, 'sine', i * 0.06, 0.1));
  }

  water() {
    [900, 700, 500, 380, 300].forEach((f, i) => this.tone(f, 0.18, 'sine', i * 0.06, 0.08));
  }

  startNasheed() {
    this.init();
    if (!this.ctx || this.nasheedOn) return;
    this.nasheedOn = true;
    const chords = [
      [196, 293.66, 392, 493.88],
      [261.63, 329.63, 392, 587.33],
      [164.81, 293.66, 392, 493.88],
      [220, 293.66, 349.23, 587.33],
    ];
    let step = 0;
    const playChord = () => {
      if (!this.nasheedOn || !this.ctx || !this.master || !this.enabled) return;
      const t = this.ctx.currentTime;
      chords[step].forEach((f, i) => {
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.045 - i * 0.005, t + 1.3);
          g.gain.setValueAtTime(0.045 - i * 0.005, t + 2.4);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 4.8);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t);
          osc.stop(t + 4.9);
        } catch {
          /* ignore */
        }
      });
      step = (step + 1) % chords.length;
    };
    playChord();
    this.nasheedTimer = setInterval(playChord, 4800);
  }

  stopNasheed() {
    this.nasheedOn = false;
    if (this.nasheedTimer) {
      clearInterval(this.nasheedTimer);
      this.nasheedTimer = null;
    }
  }

  toggleBackground() {
    if (this.nasheedOn) this.stopNasheed();
    else this.startNasheed();
    return this.nasheedOn;
  }
}

export const audio = new AudioEngine();

export function speak(text, lang = 'id-ID') {
  if (!('speechSynthesis' in window) || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    u.pitch = 1;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}
