"use client";

class MarioAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined" || this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "square",
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public jump(big = false) {
    this.playTone(big ? 280 : 380, 0.14, "square", 0.07, 0, big ? 580 : 760);
  }

  public coin() {
    this.playTone(987.77, 0.07, "square", 0.08, 0);
    this.playTone(1318.51, 0.22, "square", 0.08, 0.07);
  }

  public bump() {
    this.playTone(140, 0.09, "triangle", 0.1, 0, 80);
  }

  public breakBrick() {
    this.playTone(220, 0.06, "sawtooth", 0.09, 0, 90);
    this.playTone(160, 0.07, "square", 0.07, 0.03, 60);
  }

  public stomp() {
    this.playTone(480, 0.09, "square", 0.08, 0, 140);
  }

  public kick() {
    this.playTone(320, 0.08, "triangle", 0.09, 0, 620);
  }

  public fireball() {
    this.playTone(720, 0.08, "square", 0.06, 0, 240);
  }

  public powerup() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.08, "square", 0.07, i * 0.055);
    });
  }

  public powerdown() {
    const notes = [659.25, 523.25, 440, 349.23, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, 0.07, "sawtooth", 0.07, i * 0.05);
    });
  }

  public oneUp() {
    const notes = [329.63, 392, 659.25, 523.25, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.playTone(n, 0.09, "square", 0.07, i * 0.065);
    });
  }

  public flagpole() {
    const notes = [392, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, i === notes.length - 1 ? 0.35 : 0.11, "square", 0.08, i * 0.1);
    });
  }

  public die() {
    const notes = [493.88, 523.25, 493.88, 440, 392, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, 0.11, "square", 0.08, i * 0.09);
    });
  }

  public startBgm(worldIndex = 0) {
    if (this.muted || this.bgmPlaying) return;
    this.ensureContext();
    this.bgmPlaying = true;
    this.bgmStep = 0;

    // Classic-inspired upbeat NES chiptune patterns (original safe melodies)
    const overworldNotes = [
      659, 659, 0, 659, 0, 523, 659, 0,
      784, 0, 0, 0, 392, 0, 0, 0,
      523, 0, 0, 392, 0, 0, 330, 0,
      0, 440, 0, 494, 0, 466, 440, 0,
      392, 659, 784, 880, 0, 698, 784, 0,
      659, 0, 523, 587, 494, 0, 0, 0,
    ];
    const undergroundNotes = [
      262, 523, 220, 440, 233, 466, 0, 0,
      262, 523, 220, 440, 233, 466, 0, 0,
      175, 349, 147, 294, 156, 311, 0, 0,
      175, 349, 147, 294, 156, 311, 0, 0,
    ];
    const castleNotes = [
      330, 392, 494, 392, 330, 392, 523, 392,
      330, 392, 587, 523, 494, 440, 392, 330,
      294, 349, 440, 349, 294, 349, 494, 349,
      294, 349, 523, 494, 440, 392, 349, 294,
    ];

    const patterns = [overworldNotes, undergroundNotes, castleNotes];
    const melody = patterns[worldIndex % patterns.length];
    const tempoMs = worldIndex === 2 ? 135 : 150;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmPlaying) return;
      const freq = melody[this.bgmStep % melody.length];
      if (freq > 0) {
        this.playTone(freq, 0.11, worldIndex === 1 ? "triangle" : "square", 0.028);
      }
      // Subtle bass pulse every 4 steps
      if (this.bgmStep % 4 === 0 && freq > 0) {
        this.playTone(freq / 2, 0.12, "triangle", 0.03);
      }
      this.bgmStep++;
    }, tempoMs);
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const marioAudio = new MarioAudioEngine();
