// Música de Maleza, original: aire de aventura de consola portátil, pero suave.
// mapa: paseo por el campo. combate: más rápida y en menor. Cada pista se repite sin costura.
import { track } from './arranger.mjs';
import { biquad, hz, SR } from './synth.mjs';

const EIGHTHS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
// Onda de pulso de consola, limada para que no pinche
const chip = (duty, cut) => (n, d, v = 0.6) => {
  const f = hz(n), x = new Float32Array(Math.ceil((d + 0.06) * SR)), top = Math.min(14, Math.floor(9000 / f));
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, ph = 2 * Math.PI * (f * t + 0.004 * Math.min(1, t / 0.3) * Math.sin(2 * Math.PI * 5.5 * t));
    let s = 0; for (let h = 1; h <= top; h++) s += Math.sin(Math.PI * h * duty) / h * Math.cos(h * ph);
    x[i] = s * v * 0.36 * Math.min(1, t / 0.006) * (0.55 + 0.45 * Math.exp(-t * 5)) * (t > d ? Math.exp(-(t - d) / 0.016) : 1);
  }
  return biquad(x, 'lp', cut, 0.6);
};
const lead = chip(0.25, 3200), soft = chip(0.5, 1700);

const PASEO = ['D5 .5 G5 .5 B5 1 A5 .5 G5 .5 D5 1', 'E5 .5 G5 .5 B5 1.5 A5 .5 G5 1', 'E5 .5 G5 .5 C6 1 B5 .5 A5 .5 G5 1', 'A5 1.5 F#5 .5 D5 1 r 1', 'D5 .5 G5 .5 B5 1 D6 .5 B5 .5 A5 1', 'G5 .5 A5 .5 B5 1.5 G5 .5 E5 1', 'C6 .5 B5 .5 A5 1 F#5 .5 A5 .5 D5 1', 'G5 2 r 2'];
const DUELO = ['E5 .5 r .5 E5 .5 G5 .5 B5 1 A5 .5 G5 .5', 'F#5 .5 G5 .5 E5 1 r 1 B4 1', 'C5 .5 E5 .5 G5 1 C6 1 B5 1', 'A5 1 F#5 .5 A5 .5 D5 1 r 1', 'E5 .5 r .5 E5 .5 G5 .5 B5 1 D6 .5 B5 .5', 'A5 .5 B5 .5 G5 1 E5 1 r 1', 'C6 1 B5 .5 A5 .5 E5 1 A5 1', 'B5 1.5 A5 .5 F#5 1 D#5 1'];
const A = ['G6', 'Em7', 'Cmaj7', 'D7', 'G6', 'Em7', 'Am7 D7', 'G6'], A2 = ['G6', 'Em7', 'Cmaj7', 'D7', 'Bm7', 'Em7', 'Am7 D7', 'G6'];
const E = ['Em7', 'Em7', 'Cmaj7', 'D7', 'Em7', 'Em7', 'Am7', 'B7'];
const run = (l) => [...l, ...l].map((n) => `${n} .5`).join(' ');

export const TRACKS = {
  mapa: () => track({ bpm: 112, swing: 0.55, seed: 21, lufs: -20, chords: [...A, ...A2, 'Cmaj7', 'D7', 'Bm7', 'Em7', 'Cmaj7', 'Cm6', 'G6', 'D7sus4 D7', ...A] }, (a) => {
    const { S } = a;
    a.bassline([[0, 'r', 1.3], [1.5, '5', 0.4], [2, '8', 0.9], [3, '5', 0.8]], { gain: 0.62, v: 0.7 });
    a.comp(S.uke, [0.5, 1.5, 2.5, 3.5], { center: 64, len: 0.25, v: 0.45, gain: 0.32, pan: -0.35, roll: 0.012 });
    a.comp(soft, [0], { center: 60, len: 3.6, v: 0.3, gain: 0.16, pan: 0.2, send: 0.3, from: 16, to: 24 });
    a.melody(S.whistle, 0, PASEO, { v: 0.6, gain: 0.5 });
    a.melody(S.marimba, 8, ['B5 1 D6 .5 B5 .5 G5 1 A5 1', 'B5 1.5 A5 .5 G5 1 E5 1', 'C6 1 E6 .5 C6 .5 A5 1 G5 1', 'F#5 .5 G5 .5 A5 2 r 1', 'B5 1 D6 .5 B5 .5 F#5 1 A5 1', 'G5 1.5 F#5 .5 E5 1 G5 1', 'A5 .5 B5 .5 C6 1 A5 .5 F#5 .5 E5 1', 'G5 3 r 1'], { v: 0.75, gain: 0.5, pan: 0.12 });
    a.melody(S.whistle, 16, ['E5 2 G5 1 B5 1', 'A5 3 F#5 1', 'D5 1 F#5 1 A5 1.5 F#5 .5', 'G5 3 r 1', 'E5 1 G5 1 C6 1.5 B5 .5', 'A5 1 G5 1 Eb5 2', 'D5 1.5 G5 .5 B5 2', 'A5 2 C6 1 A5 1'], { v: 0.55, gain: 0.5 });
    a.melody(lead, 24, PASEO, { v: 0.45, gain: 0.34 }); a.melody(S.glock, 24, PASEO, { v: 0.4, gain: 0.2, pan: 0.3 });
    a.groove(S.shaker, EIGHTHS.map((b, i) => [b, i % 2 ? 0.5 : 0.28]), { gain: 0.45, pan: 0.3 });
    a.groove(S.kick, [[0, 0.5], [2, 0.42]], { gain: 0.4 }); a.groove(() => S.block(720, 0.4), [1.5, 3], { gain: 0.24, pan: -0.25, every: 2, on: 1 });
    a.groove(S.brush, [1, 3], { gain: 0.28, from: 8 });
  }),
  combate: () => track({ bpm: 146, seed: 33, lufs: -20, chords: [...E, ...E, 'Am7', 'D7', 'G6', 'Cmaj7', 'Am7', 'B7', 'Em7', 'B7', 'Em7', 'D7', 'Cmaj7', 'B7', 'Em7', 'D7', 'Cmaj7 D7', 'B7'] }, (a) => {
    const { S } = a;
    a.bassline(EIGHTHS.map((b, i) => [b, i % 4 === 3 ? '8' : i === 6 ? '5' : 'r', 0.4]), { gain: 0.56, v: 0.7 });
    a.comp(S.pizz, [0, 1.5, 2.5], { center: 62, len: 0.2, v: 0.55, gain: 0.36, pan: -0.3, roll: 0.004 });
    a.melody(lead, 0, DUELO, { v: 0.5, gain: 0.36 });
    a.melody(S.marimba, 8, DUELO, { v: 0.75, gain: 0.46 }); a.melody(soft, 8, DUELO, { v: 0.4, gain: 0.2, up: -12, pan: 0.2 });
    a.melody(S.whistle, 16, ['C6 1.5 B5 .5 A5 1 E5 1', 'D6 1.5 C6 .5 A5 1 F#5 1', 'B5 2 G5 1 D5 1', 'E5 1 G5 1 B5 2', 'C6 1.5 B5 .5 A5 1 C6 1', 'B5 1 A5 1 F#5 1 D#5 1', 'E5 3 r 1', 'r 1 B4 1 D#5 1 F#5 1'], { v: 0.55, gain: 0.46 });
    a.melody(S.marimba, 24, [['E5', 'B5', 'G5', 'B5'], ['D5', 'A5', 'F#5', 'A5'], ['C5', 'G5', 'E5', 'G5'], ['B4', 'F#5', 'D#5', 'F#5'], ['E5', 'B5', 'G5', 'B5'], ['D5', 'A5', 'F#5', 'A5'], ['C5', 'G5', 'E5', 'G5'], ['B4', 'D#5', 'F#5', 'A5']].map(run), { v: 0.7, gain: 0.4 });
    a.melody(lead, 24, ['r 2 E5 1 F#5 1', 'A5 2 F#5 2', 'G5 2 E5 1 G5 1', 'F#5 3 r 1', 'B5 2 G5 1 B5 1', 'A5 2 F#5 2', 'G5 1 E5 1 A5 1 F#5 1', 'B5 2 A5 1 F#5 1'], { v: 0.4, gain: 0.26, pan: 0.25 });
    a.groove(S.kick, [[0, 0.7], [1.5, 0.45], [2, 0.6]], { gain: 0.45 }); a.groove(S.brush, [1, 3], { gain: 0.42 });
    a.groove(S.hat, EIGHTHS.map((b, i) => [b, i % 2 ? 0.5 : 0.3]), { gain: 0.36, pan: 0.3 });
    a.groove(() => S.bongo(260, 0.6), [2.5, 3.5], { gain: 0.26, pan: -0.35 });
  }),
};
