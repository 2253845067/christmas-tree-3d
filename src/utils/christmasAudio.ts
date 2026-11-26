// Gentle procedural Christmas Music Box / Celesta synthesizer (zero external MP3 dependencies)

interface NoteEvent {
  freq: number;
  beats: number;
}

// Peaceful music-box medley (Jingle Bells + Silent Night motif)
const MELODY: NoteEvent[] = [
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 2 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 2 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 783.99, beats: 1 }, // G5
  { freq: 523.25, beats: 1.5 }, // C5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 659.25, beats: 3 }, // E5
  { freq: 0, beats: 1 },

  { freq: 698.46, beats: 1 }, // F5
  { freq: 698.46, beats: 1 }, // F5
  { freq: 698.46, beats: 1.5 }, // F5
  { freq: 698.46, beats: 0.5 }, // F5
  { freq: 698.46, beats: 1 }, // F5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1.5 }, // E5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 587.33, beats: 1 }, // D5
  { freq: 587.33, beats: 1 }, // D5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 587.33, beats: 2 }, // D5
  { freq: 783.99, beats: 2 }, // G5
  { freq: 0, beats: 1 },

  // Gentle Silent Night bridge
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 440.0, beats: 0.5 }, // A4
  { freq: 392.0, beats: 1 }, // G4
  { freq: 329.63, beats: 3 }, // E4
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 440.0, beats: 0.5 }, // A4
  { freq: 392.0, beats: 1 }, // G4
  { freq: 329.63, beats: 3 }, // E4
  { freq: 587.33, beats: 2 }, // D5
  { freq: 587.33, beats: 1 }, // D5
  { freq: 493.88, beats: 3 }, // B4
  { freq: 523.25, beats: 2 }, // C5
  { freq: 523.25, beats: 1 }, // C5
  { freq: 392.0, beats: 3 }, // G4
  { freq: 0, beats: 2 },
];

class ChristmasMusicBox {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private noteIndex = 0;
  private isPlaying = false;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playChime(freq: number, durationSec: number) {
    if (!this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime;

    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.9);
    master.connect(this.ctx.destination);

    // Pure bell fundamental
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.connect(master);

    // Soft music-box harmonic overtone
    const osc2 = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    osc2.connect(overtoneGain);
    overtoneGain.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 1.0);
    osc2.stop(now + durationSec + 0.45);
  }

  private scheduleNext = () => {
    if (!this.isPlaying) return;
    const event = MELODY[this.noteIndex % MELODY.length];
    this.noteIndex += 1;

    const beatMs = 460;
    const durationSec = (event.beats * beatMs) / 1000;
    if (event.freq > 0) {
      this.playChime(event.freq, durationSec);
    }

    this.timer = window.setTimeout(this.scheduleNext, event.beats * beatMs);
  };

  start() {
    if (this.isPlaying) return;
    this.ensureContext();
    this.isPlaying = true;
    this.scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  playSparkleSfx() {
    try {
      this.ensureContext();
      if (!this.ctx) return;
      const notes = [880, 1174.66, 1318.51, 1760];
      notes.forEach((f, idx) => {
        window.setTimeout(() => this.playChime(f, 0.35), idx * 45);
      });
    } catch {
      // ignore autoplay block
    }
  }
}

export const musicBox = new ChristmasMusicBox();
