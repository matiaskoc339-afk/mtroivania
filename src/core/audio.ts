import { limboMusic, bossMusic } from '../data/score';
import { prefs } from './input';
type Cue =
  | 'step'
  | 'swing'
  | 'hit'
  | 'hurt'
  | 'jump'
  | 'dodge'
  | 'magic'
  | 'chain'
  | 'cry'
  | 'gain'
  | 'shrine'
  | 'interact'
  | 'ko'
  | 'death'
  | 'wings';
export class Soundscape {
  ctx?: AudioContext;
  buses: GainNode[] = [];
  master?: GainNode;
  region = 0;
  boss = 0;
  note = 0;
  clock = 0;
  amb?: AudioBufferSourceNode;
  filter?: BiquadFilterNode;
  paused = false;
  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      for (let i = 0; i < 3; i++) {
        const g = this.ctx.createGain();
        g.connect(this.master);
        this.buses.push(g);
      }
      const buffer = this.ctx.createBuffer(
        1,
        this.ctx.sampleRate * 3,
        this.ctx.sampleRate
      );
      const data = buffer.getChannelData(0);
      let v = 0;
      for (let i = 0; i < data.length; i++) {
        v = 0.97 * v + 0.03 * (Math.random() * 2 - 1);
        data[i] = v * 0.5;
      }
      this.amb = this.ctx.createBufferSource();
      this.amb.buffer = buffer;
      this.amb.loop = true;
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 590;
      this.amb.connect(this.filter).connect(this.buses[2]);
      this.amb.start();
      this.volume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
  }
  volume() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(
      prefs.mute ? 0 : prefs.volume[0],
      this.ctx.currentTime,
      0.04
    );
    this.buses.forEach((b, i) =>
      b.gain.setTargetAtTime(prefs.volume[i + 1], this.ctx!.currentTime, 0.04)
    );
  }
  tone(
    f: number,
    end: number,
    t: number,
    type: OscillatorType,
    g: number,
    bus: number,
    delay = 0
  ) {
    if (!this.ctx) return;
    const c = this.ctx,
      o = c.createOscillator(),
      a = c.createGain(),
      s = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(12, end), s + t);
    a.gain.setValueAtTime(0.0001, s);
    a.gain.exponentialRampToValueAtTime(g, s + Math.min(0.13, t * 0.2));
    a.gain.exponentialRampToValueAtTime(0.0001, s + t);
    o.connect(a).connect(this.buses[bus]);
    o.start(s);
    o.stop(s + t + 0.01);
    o.onended = () => {
      o.disconnect();
      a.disconnect();
    };
  }
  play(c: Cue) {
    const tones: Record<Cue, [number, number, number, OscillatorType, number]> =
      {
        step: [74, 35, 0.07, 'triangle', 0.1],
        swing: [250, 64, 0.12, 'triangle', 0.22],
        hit: [128, 31, 0.16, 'sawtooth', 0.12],
        hurt: [190, 66, 0.28, 'sawtooth', 0.09],
        jump: [190, 315, 0.13, 'sine', 0.13],
        dodge: [220, 44, 0.16, 'triangle', 0.14],
        magic: [368, 690, 0.5, 'sine', 0.22],
        chain: [1080, 207, 0.26, 'square', 0.035],
        cry: [240, 640, 0.45, 'sawtooth', 0.07],
        gain: [523, 697, 0.42, 'sine', 0.24],
        shrine: [330, 329, 1.3, 'sine', 0.25],
        interact: [342, 428, 0.16, 'sine', 0.15],
        ko: [121, 51, 0.32, 'triangle', 0.18],
        death: [96, 32, 1.2, 'sine', 0.25],
        wings: [440, 880, 0.7, 'triangle', 0.14],
      };
    this.tone(...tones[c], 1);
    if (['gain', 'shrine', 'magic', 'wings'].includes(c))
      this.tone(659, 661, 0.8, 'sine', 0.12, 1, 0.13);
  }
  update(dt: number, region: number, boss: number) {
    if (!this.ctx || this.paused) return;
    if (this.region !== region || this.boss !== boss) {
      this.note = 0;
      this.clock = 0.15;
    }
    this.region = region;
    this.boss = boss;
    this.clock -= dt;
    if (this.clock > 0) return;
    const score = boss ? bossMusic[boss - 19] : limboMusic[region];
    const beat = this.note++,
      root = score.tonic;
    const pitch = root * 2 ** (score.notes[beat % score.notes.length] / 12);
    const volume = region === 11 ? 0.032 : 0.082;
    const pulse = score.beat * score.rhythm[beat % score.rhythm.length];
    this.tone(pitch, pitch * 1.002, boss ? 1.05 : 2.6, score.voice, volume, 0);
    if (beat % 3 === 2)
      this.tone(pitch * 2, pitch * 1.998, 1, 'sine', volume * 0.21, 0, 0.22);
    if (beat % 4 === 0) {
      const bass =
        root *
        0.5 *
        2 ** (score.drone[Math.floor(beat / 4) % score.drone.length] / 12);
      this.tone(
        bass,
        bass,
        Math.min(5, pulse * 3.2),
        'triangle',
        volume * 0.78,
        0
      );
      if (region === 10 || boss === 21)
        this.tone(bass * 3, bass * 3.008, 2.8, 'sine', volume * 0.32, 0, 0.12);
    }
    if (boss)
      this.tone(
        boss === 21 ? 82 : 74,
        30,
        0.3,
        'triangle',
        beat % 4 === 0 ? 0.18 : 0.085,
        0
      );
    if (this.filter)
      this.filter.frequency.setTargetAtTime(
        350 + 90 * (region % 5),
        this.ctx.currentTime,
        0.8
      );
    if (region < 2 && this.note % 3 === 0)
      this.tone(180, 62, 0.8, 'sine', 0.022, 2);
    this.clock = pulse;
  }
}
