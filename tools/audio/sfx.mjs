// Efectos de Maleza: cartón, madera, marimba y campanitas. Los botones son los de Cubilete (ui-kit.mjs).
import { bass, block, bongo, clap, glock, kick, marimba, mix, modal, noiseHit, pizz, rnd, triangle, vibes } from './synth.mjs';
import { NOTES, UI, notes, paper, slide, whoosh } from './ui-kit.mjs';

const carton = (v = 1) => mix([modal(150, [[1, 1, 0.09], [1.7, 0.6, 0.06], [2.9, 0.3, 0.03]], 0.12, { glide: 0.3 }), 0.8 * v], [noiseHit(0.05, 0.035, [['bp', 1100, 0.6]]), 0.6 * v]);
const up = (n) => n.replace(/\d/, (d) => +d + 1);
const alegre = (l, gap, extra = []) => mix([notes(marimba, l, gap, 0.9), 0.75], [notes(glock, l.map(up), gap, 0.5), 0.35], ...extra);
const ESC = ['G4', 'B4', 'D5', 'G5', 'B5', 'D6'];
const premio = (n) => alegre(ESC.slice(0, n + 1), 0.075, n > 2 ? [[triangle(0.5), 0.5, n * 0.075], [clap(0.5), 0.3, n * 0.075]] : []);

export const SFX = {
  ...UI, ...NOTES,
  // Cajas
  caja: [() => mix([carton(), 1], [notes(marimba, ['D5', 'G5'], 0.09, 0.8), 0.6, 0.06]), -18],
  agita: [() => mix(...Array.from({ length: 8 }, (_, i) => [carton(0.5 + rnd() * 0.5), 0.8, i * 0.095 + rnd() * 0.02]), ...Array.from({ length: 6 }, (_, i) => [block(500 + rnd() * 500, 0.4), 0.35, i * 0.12 + 0.04])), -19],
  premio1: [() => premio(1), -18], premio2: [() => premio(2), -18], premio3: [() => premio(3), -17], premio4: [() => premio(4), -16], premio5: [() => mix([premio(5), 1], [notes(glock, ['G6', 'B6', 'D7', 'G7'], 0.07, 0.6), 0.45, 0.48], [kick(0.9), 0.6, 0.38]), -15],
  oro: [() => mix([notes(glock, ['B5', 'E6', 'G#6', 'B6', 'E7'], 0.08, 0.7), 0.8], [notes(vibes, ['E5', 'B5'], 0.16, 0.6), 0.5], [triangle(0.6), 0.6, 0.32]), -17],
  espera: [() => mix([block(300, 0.7), 0.7], [slide(360, 250, 0.09), 0.5, 0.03]), -22],
  fusion: [() => mix([slide(220, 1100, 1.2, { attack: 0.1, wob: 0.02, wobHz: 9, curve: 1.4 }), 0.25], [notes(pizz, ['G4', 'B4', 'D5', 'G4', 'B4', 'D5', 'G5', 'B5', 'D6', 'G6'], 0.115, 0.8), 0.8], [whoosh(1.2, 400, 3600, { peak: 0.85 }), 0.35]), -19],
  // Combates
  reta: [() => mix([kick(0.8), 0.5], [notes(marimba, ['E5', 'B5', 'E5', 'B5'], 0.13, 0.9), 0.8], [notes(glock, ['B6', 'E7'], 0.13, 0.5), 0.4, 0.39]), -17],
  combate: [() => mix([whoosh(0.3, 400, 3000), 0.6], [kick(1), 0.8, 0.24], ...['E4', 'B4', 'E5'].map((n) => [pizz(n, 0.2, 0.9), 0.6, 0.24]), [notes(marimba, ['E5', 'F#5', 'G5', 'B5'], 0.07, 0.9), 0.6, 0.3]), -16],
  turno: [() => notes(marimba, ['G4', 'D5'], 0.08, 0.75), -21],
  saca: [() => mix([whoosh(0.2, 600, 2600), 0.6], [slide(380, 760, 0.12), 0.35, 0.04], [bongo(210, 0.8), 0.6, 0.2]), -19],
  golpe: [() => mix([kick(1), 0.9], [carton(1), 0.7], [block(620, 0.9), 0.4], [noiseHit(0.07, 0.05, [['bp', 1800, 0.6]]), 0.5]), -16],
  punto: [() => notes(marimba, ['G5', 'D6'], 0.08, 0.9), -19], pierde: [() => mix([notes(marimba, ['E5', 'C5'], 0.1, 0.6), 0.8], [slide(420, 260, 0.14), 0.2]), -20], igual: [() => mix([block(440, 0.8), 0.7], [block(440, 0.7), 0.6, 0.11]), -20],
  victoria: [() => mix([kick(1), 0.6], [alegre(['G4', 'B4', 'D5', 'G5'], 0.1), 1], ...['G5', 'B5', 'D6'].map((n) => [marimba(n, 1, 0.9), 0.5, 0.48]), [bass('G2', 0.7, 0.8), 0.5, 0.48], [clap(0.6), 0.4, 0.48], [triangle(0.6), 0.5, 0.48]), -16],
  derrota: [() => mix([notes(marimba, ['D5', 'B4', 'G4', 'E4'], 0.15, 0.6), 0.8], [bass('E2', 0.5, 0.6), 0.4, 0.45]), -19],
  // Medalla y puesto
  medalla: [() => mix([whoosh(0.5, 500, 3800, { peak: 0.7 }), 0.35], [notes(glock, ['D6', 'G6', 'B6', 'D7'], 0.07, 0.65), 0.8, 0.3], [triangle(0.6), 0.6, 0.52]), -18],
  llega: [() => mix([block(880, 0.8), 0.6], [marimba('G5', 0.3, 0.9), 0.6], [glock('G6', 0.5, 0.7), 0.7, 0.04], [glock('D7', 0.5, 0.6), 0.5, 0.1]), -18],
  sube: [() => notes(marimba, ['D5', 'G5', 'B5'], 0.06, 0.8), -20], baja: [() => notes(marimba, ['B4', 'G4'], 0.09, 0.6), -22],
  // Partida
  empieza: [() => mix([kick(0.9), 0.6], [alegre(['D5', 'G5', 'B5', 'D6'], 0.09, [[clap(0.5), 0.35, 0.27]]), 1]), -17],
  aviso: [() => mix([notes(vibes, ['B5', 'B5'], 0.18, 0.6), 0.9]), -20],
  fin: [() => mix([alegre(['G4', 'B4', 'D5', 'G5', 'D5', 'G5', 'B5'], 0.1), 1], [kick(1), 0.6, 0.6], [triangle(0.6), 0.6, 0.6], [notes(glock, ['G6', 'B6', 'D7'], 0.08, 0.6), 0.5, 0.68]), -16],
  // Secuencia final
  cuenta: [() => mix(...Array.from({ length: 11 }, (_, i) => [block(700 + i * 45, 0.5), 0.4, (i / 11) ** 0.75 * 0.62]), [marimba('G5', 0.4, 0.9), 0.7, 0.68], [glock('D6', 0.4, 0.5), 0.35, 0.68]), -20],
  puesto: [() => mix([carton(0.7), 0.7], [notes(marimba, ['D5', 'G5'], 0.05, 0.85), 0.7, 0.02]), -20],
  redoble: [() => mix(...Array.from({ length: 38 }, (_, i) => [noiseHit(0.07, 0.05, [['bp', 1900, 0.6], ['hp', 500]]), 0.12 + 0.5 * (i / 38) ** 1.6 + (i % 2 ? 0 : 0.05), i * 0.045]), [slide(110, 210, 1.7, { attack: 0.4 }), 0.12]), -19],
  campeon: [() => mix([kick(1), 0.8], [clap(0.7), 0.45], ...['G4', 'D5', 'G5', 'B5'].map((n) => [marimba(n, 1, 0.95), 0.45]), [bass('G2', 0.5, 0.9), 0.5],
    [notes(marimba, ['G5', 'G5', 'G5', 'B5', 'A5', 'B5'], 0.13, 0.9), 0.7, 0.3], [notes(glock, ['G6', 'G6', 'G6', 'B6', 'A6', 'B6'], 0.13, 0.5), 0.35, 0.3], [bass('D2', 0.4, 0.8), 0.45, 0.69],
    ...['G4', 'B4', 'D5', 'G5', 'D6'].map((n) => [marimba(n, 1, 0.95), 0.45, 1.12]), ...['G5', 'B5', 'D6'].map((n) => [vibes(n, 1.2, 0.7), 0.35, 1.12]), [bass('G2', 1, 0.9), 0.55, 1.12], [kick(1), 0.8, 1.12], [triangle(0.7), 0.6, 1.12],
    ...[1.12, 1.3, 1.42, 1.54].map((t) => [clap(0.6), 0.4, t]), [notes(glock, ['D6', 'G6', 'B6', 'D7', 'G7'], 0.07, 0.6), 0.5, 1.2]), -15],
  dato: [() => mix([paper(0.14), 0.5], [marimba('G5', 0.4, 0.85), 0.7, 0.05], [glock('G6', 0.4, 0.4), 0.3, 0.05]), -20],
  entra: [() => mix([carton(0.5), 0.5], [notes(marimba, ['D5', 'G5', 'A5'], 0.06, 0.8), 0.8, 0.02]), -19],
  papel: [() => paper(0.17), -23],
};
