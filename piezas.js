'use strict';
// Piedra, papel o tijera. Una pieza se guarda como texto: tipo + nivel ("piedra2").
const NIVELES = 5, PROB = [50, 27, 14, 7, 2]; // % de cada nivel al abrir una caja
const PROB_ORO = [0, 0, 60, 30, 10];
const TIPOS = {
  piedra: { n: 'Piedra', gana: 'tijera', verbo: 'machaca a' },
  papel: { n: 'Papel', gana: 'piedra', verbo: 'envuelve a' },
  tijera: { n: 'Tijera', gana: 'papel', verbo: 'corta a' },
};
// Un material por nivel: [base, luz, sombra]
const TONOS = [['#b3a89c', '#d9d1c6', '#82766b'], ['#4a9fd0', '#9adcf2', '#2f6f96'], ['#9a70d6', '#cfb2f5', '#67459f'], ['#f5bf2c', '#ffe68c', '#bd8415'], ['#e0452f', '#ff9a80', '#9c2517']]; // gris, azul, morado, amarillo, rojo
const tipoDe = p => p.slice(0, -1), nivelDe = p => +p.slice(-1);
const nombre = p => `${TIPOS[tipoDe(p)].n} nivel ${nivelDe(p)}`;
// 1 gana a, -1 gana b, 0 caen las dos
const duelo = (a, b) => tipoDe(a) === tipoDe(b) ? Math.sign(nivelDe(a) - nivelDe(b)) : TIPOS[tipoDe(a)].gana === tipoDe(b) ? 1 : -1;
function sorteo(prob) {
  let r = Math.random() * 100, nv = 1; for (const p of prob) { if (r < p) break; r -= p; nv++; }
  return Object.keys(TIPOS)[Math.random() * 3 | 0] + Math.min(nv, NIVELES);
}
function dibujo(p) {
  const [b, l, s] = TONOS[nivelDe(p) - 1], cara = (x, y) => `<g stroke="none" fill="#2b1b17"><ellipse cx="${x - 9}" cy="${y}" rx="3.6" ry="5"/><ellipse cx="${x + 9}" cy="${y}" rx="3.6" ry="5"/><g fill="#fff"><circle cx="${x - 10}" cy="${y - 2}" r="1.4"/><circle cx="${x + 8}" cy="${y - 2}" r="1.4"/></g></g><path d="M${x - 5} ${y + 9}q5 5 10 0" stroke-width="3"/>`;
  const f = {
    piedra: `<path d="M14 80L24 46 52 20 86 28 108 62 98 94 42 104z" fill="${b}"/><g stroke="none"><path d="M16 79L25 47 52 22 60 44 40 62z" fill="${l}"/><path d="M106 63L97 93 43 102 62 88 88 82z" fill="${s}"/><path d="M34 46l12-13 5 7-10 10z" fill="#fff" opacity=".6"/></g><path d="M52 21l8 23-20 18M60 44l27-15M88 82l19-19" stroke-width="2.5" opacity=".55"/><path d="M14 80L24 46 52 20 86 28 108 62 98 94 42 104z"/>${cara(66, 62)}`,
    papel: `<path d="M26 16l52-4 20 20 2 72-70 4z" fill="${b}"/><path d="M29 19l48-4 1 20 19-1 1 34-66 34z" fill="${l}" stroke="none"/><path d="M78 12l20 20-19 2z" fill="${s}"/><path d="M38 34l28-2M38 46l48-3M40 92l48-3" stroke="${s}" stroke-width="3.5"/><path d="M26 16l52-4 20 20 2 72-70 4z"/>${cara(64, 64)}`,
    tijera: `<path d="M54 68L78 10q10 8 4 24L64 74z" fill="#cfd6da"/><path d="M66 68L42 10q-10 8-4 24l18 40z" fill="#f2f5f5"/><path d="M44 18l14 40" stroke="#fff" stroke-width="3"/><g fill="${b}"><path fill-rule="evenodd" d="M56 66q-34-2-38 24 2 22 24 18 18-6 20-34zM46 80q-2 18-12 18-8-2-6-10 4-10 18-8z"/><path fill-rule="evenodd" d="M64 66q34-2 38 24-2 22-24 18-18-6-20-34zM74 80q2 18 12 18 8-2 6-10-4-10-18-8z"/></g><path d="M24 84q5-12 20-13M78 71q9 1 14 6" stroke="${l}" stroke-width="4"/><ellipse cx="60" cy="64" rx="21" ry="16" fill="${b}"/><path d="M45 59q5-9 17-8" stroke="${l}" stroke-width="4"/>${cara(60, 62)}`,
  }[tipoDe(p)];
  return `<svg viewBox="0 0 120 120" fill="none" stroke="#2b1b17" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${nombre(p)}">${f}</svg>`;
}
const ficha = (p, extra = '') => `<span class="pz">${dibujo(p)}<b class="nv n${nivelDe(p)}">${nivelDe(p)}</b>${extra}</span>`;
const CAJA_SVG = `<svg viewBox="0 0 160 150" fill="none" stroke="#2b1b17" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Caja de cartón"><ellipse cx="86" cy="134" rx="68" ry="11" fill="#2b1b17" opacity=".25" stroke="none"/><path d="M22 58h84v74H22z" fill="#d39a5b"/><path d="M106 58l32-20v72l-32 22z" fill="#a8703a"/><g class="tapa"><path d="M22 58l32-20h84l-32 20z" fill="#e9bb80"/><path d="M57 58l32-20h15L72 58z" fill="#f6e3b8"/></g><path d="M57 58h15v24l-4-4-4 5-3-5-4 4z" fill="#f6e3b8"/><path d="M28 66v58" stroke="#f0c993" stroke-width="4"/><path d="M34 112h20M34 120h13" stroke="#8a5628" stroke-width="3.5"/><path d="M86 118v-18m-6 6l6-7 6 7" stroke="#8a5628" stroke-width="3.5"/></svg>`;
const CAJA_ORO = [['#d39a5b', '#ffc928'], ['#a8703a', '#d18e12'], ['#e9bb80', '#ffe58a'], ['#f6e3b8', '#e0533a'], ['#f0c993', '#fff0b0'], ['#8a5628', '#9a6208'], ['Caja de cartón', 'Caja dorada']].reduce((s, [a, b]) => s.replaceAll(a, b), CAJA_SVG);
