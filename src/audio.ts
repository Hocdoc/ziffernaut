import { state } from './store';

/** All sounds are synthesised, so there are no audio files and no licences to worry about. */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!state.sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface Note { f: number; to?: number; at?: number; len?: number; type?: OscillatorType; vol?: number }

function play(notes: Note[]): void {
  const ac = audio();
  if (!ac) return;
  for (const { f, to, at = 0, len = 0.12, type = 'triangle', vol = 0.16 } of notes) {
    const start = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + len);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + len);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + len + 0.02);
  }
}

function noise(len: number, from: number, to: number, vol: number, at = 0): void {
  const ac = audio();
  if (!ac) return;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  const start = ac.currentTime + at;
  src.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + len);
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(start);
}

export const sfx = {
  tap: () => play([{ f: 520, len: 0.05, vol: 0.07 }]),
  /** Pitch climbs with the combo, so a streak can be heard. */
  hit: (combo = 0) => {
    const step = 2 ** (Math.min(combo, 12) / 12);
    play([{ f: 900, to: 300, len: 0.14, type: 'square', vol: 0.05 },
      { f: 523 * step, at: 0.13, len: 0.1 }, { f: 784 * step, at: 0.21, len: 0.16 }]);
    noise(0.28, 2400, 200, 0.18, 0.12);
  },
  right: (combo = 0) => {
    const step = 2 ** (Math.min(combo, 12) / 12);
    play([{ f: 523 * step, len: 0.1 }, { f: 784 * step, at: 0.09, len: 0.18 }]);
  },
  wrong: () => play([{ f: 230, to: 170, len: 0.22, type: 'sine', vol: 0.2 }]),
  land: () => { noise(0.5, 700, 60, 0.4); play([{ f: 130, to: 50, len: 0.4, type: 'sine', vol: 0.3 }]); },
  flip: () => play([{ f: 380, to: 560, len: 0.07, vol: 0.08 }]),
  level: () => play([523, 659, 784, 1047].map((f, i) => ({ f, at: i * 0.08, len: 0.14 }))),
  buy: () => play([784, 988, 1175, 1568].map((f, i) => ({ f, at: i * 0.06, len: 0.16, vol: 0.12 }))),
  win: () => play([[523, 0], [523, 0.13], [523, 0.26], [698, 0.39], [880, 0.56], [784, 0.7], [1047, 0.86]]
    .map(([f, at], i) => ({ f: f as number, at: at as number, len: i === 6 ? 0.5 : 0.15 }))),
  end: () => play([{ f: 523, len: 0.16 }, { f: 440, at: 0.15, len: 0.16 }, { f: 523, at: 0.3, len: 0.3 }]),
};
