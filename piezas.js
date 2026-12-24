'use strict';
// Piedra, papel o tijera. Una pieza se guarda como texto: tipo + nivel ("piedra2").
const NIVELES = 5, PROB = [50, 27, 14, 7, 2]; // % de cada nivel al abrir una caja
const PROB_ORO = [0, 0, 60, 30, 10];
const TIPOS = {
  piedra: { n: 'Piedra', gana: 'tijera', verbo: 'machaca a' },
  papel: { n: 'Papel', gana: 'piedra', verbo: 'envuelve a' },
  tijera: { n: 'Tijera', gana: 'papel', verbo: 'corta a' },
};
const tipoDe = p => p.slice(0, -1), nivelDe = p => +p.slice(-1);
const nombre = p => `${TIPOS[tipoDe(p)].n} nivel ${nivelDe(p)}`;
// 1 gana a, -1 gana b, 0 caen las dos
const duelo = (a, b) => tipoDe(a) === tipoDe(b) ? Math.sign(nivelDe(a) - nivelDe(b)) : TIPOS[tipoDe(a)].gana === tipoDe(b) ? 1 : -1;
function sorteo(prob) {
  let r = Math.random() * 100, nv = 1; for (const p of prob) { if (r < p) break; r -= p; nv++; }
  return Object.keys(TIPOS)[Math.random() * 3 | 0] + Math.min(nv, NIVELES);
}
const dibujo = p => Arte.img(p, nombre(p));
const ficha = (p, extra = '') => `<span class="pz">${dibujo(p)}<b class="nv n${nivelDe(p)}">${nivelDe(p)}</b>${extra}</span>`;
