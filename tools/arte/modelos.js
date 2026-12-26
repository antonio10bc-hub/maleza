// MODELOS de Maleza en vóxeles. x a la derecha, y arriba, z hacia quien mira.
import taller, { claro } from './voxel.js';
const OJO = 0x2b1b17, KRAFT = 0xd39a5b;
export default function modelos(THREE) {
  const { Modelo, foto, azar } = taller(THREE), nuevo = () => new Modelo(), vario = (c, k = .12) => (x, y, z) => claro(c, 1 + (azar(x, y, z) - .6) * k), S = {};

  /* ---------- Mapa ---------- */
  const copa = (cols, R, alto, sem) => { const M = nuevo().forma(R + 1, (x, y, z) => { // bola achatada con bultos por pisos
    const n = azar(x >> 1, (y >> 1) + sem, z >> 1) * .16; return (x * x + z * z) / (R * R) + (y > 0 ? y * y / (alto * alto) : y * y / 9) + n > 1.02 ? null : cols[Math.min(cols.length - 1, Math.floor(azar(x + sem, y, z) * 1.5 + (y / alto) * 1.6))] ?? cols[0]; }); return M.caja(-1, -8, 0, 1, -3, 2, 0x8a5a34); };
  const abeto = (cols, R) => { const M = nuevo().caja(-1, -7, -1, 1, -3, 1, 0x8a5a34); [[R, -2], [R - 1, -1], [R - 2, 1], [R - 3, 3], [R - 4, 5], [R - 6, 7]].forEach(([r, y], i) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) for (let q = 0; q < 2; q++) if (Math.abs(x) + Math.abs(z) < r * 1.72) M.pon(x, y + q, z, cols[(i + (azar(x, y, z) > .8 ? 1 : 0)) % cols.length]); }); return M; };
  const A = { w: 424, h: 424, baja: .92, cy: 212 };
  S.arbol0 = [copa([0x3d8a42, 0x4c9c48, 0x5bad50, 0x6cbb58], 7, 7, 3), { ...A, px: 27 }];
  S.arbol1 = [copa([0x6fa838, 0x80ba42, 0x93c84c, 0xa6d45c], 7, 6, 11), { ...A, px: 27 }];
  S.arbol2 = [abeto([0x2a7a68, 0x338c74, 0x3f9d80], 8), { ...A, px: 24 }];
  S.arbol3 = [copa([0xcf7a2c, 0xe08e35, 0xeea343, 0xf5b956], 7, 7, 23), { ...A, px: 27 }];
  const hebras = (n, R, alto, cols, sem) => { const M = nuevo(); for (let i = 0; i < n; i++) { const x = Math.round((azar(i, sem) - .5) * 2 * R), z = Math.round((azar(i, sem + 1) - .5) * R), h = Math.round(alto * (.45 + azar(i, sem + 2) * .55) * (1 - Math.abs(x) / (R * 2.2))), d = Math.sign(x) * (Math.abs(x) > R * .4); for (let y = 0; y < h; y++) M.pon(x + (y > h * .6 ? d : 0), y, z, cols[y > h * .66 ? 2 : y > h * .3 ? 1 : 0]); } return M; };
  const V = [0x4f8a33, 0x68a53c, 0x8cc64f];
  S.hierba = [hebras(13, 4, 6, V, 5), { w: 260, h: 260, px: 18, baja: .55, gira: .3 }];
  S.mata = [hebras(34, 6, 11, [0x3f7d34, 0x5b9c3a, 0x86c04a], 9), { w: 400, h: 400, px: 19, baja: .35, gira: .3, cy: 300 }];
  const flor = (p, c) => nuevo().caja(0, 0, 0, 0, 5, 0, 0x5b9c3a).caja(1, 2, 0, 2, 2, 0, 0x7cb946).caja(-2, 1, 0, -1, 1, 0, 0x7cb946).caja(-1, 6, 0, 1, 10, 0, p).caja(-2, 7, 0, 2, 9, 0, p).quita(-1, 10, 0).quita(1, 10, 0).quita(-1, 6, 0).quita(1, 6, 0).pon(0, 6, 0, p).pon(0, 10, 0, p).caja(0, 8, 1, 0, 8, 1, c).pon(1, 8, 0, c).pon(-1, 8, 0, c).pon(0, 7, 0, c).pon(0, 9, 0, c);
  S.flor0 = [flor(0xfff6e2, 0xf5b83c), { w: 260, h: 320, px: 20, baja: .4, gira: .35, cy: 260 }]; S.flor1 = [flor(0xf9c83a, 0xd9742c), { w: 260, h: 320, px: 20, baja: .4, gira: .35, cy: 260 }];
  const roca = (a, b, c, col, sem) => nuevo().forma(9, (x, y, z) => y < 0 ? null : (x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2 + azar(x >> 1, y + sem, z >> 1) * .22 > 1.05 ? null : claro(col, 1 + (azar(x, y, z) - .6) * .14));
  S.piedra = [roca(5, 4, 4, 0xb9aea2, 2), { w: 300, h: 260, px: 20, baja: .7, gira: .4, cy: 160 }];
  { const M = nuevo(), R = 0xe0533f, O = 0xb93c30; // tienda: dos aguas por escalones, con la puerta abierta
    for (let y = 0; y < 10; y++) { const r = 9 - y; for (let z = -6; z <= 6; z++) for (const s of [-1, 1]) { M.pon(s * r, y, z, s < 0 ? claro(R, 1 + (z + 6 & 3 ? 0 : .1)) : claro(R, z + 6 & 3 ? .97 : 1.07)); if (r) M.pon(s * (r - 1), y, z, O); } }
    for (let y = 0; y < 9; y++) for (let x = -(8 - y); x <= 8 - y; x++) { M.pon(x, y, 5, Math.abs(x) <= 3 - y * .42 ? 0x4a231f : 0xf07a5c); M.pon(x, y, -6, O); } for (let y = 0; y < 8; y++) if (3 - y * .42 >= 0) M.pon(Math.round(3 - y * .42) + 1, y, 6, 0xffd9b0).pon(-Math.round(3 - y * .42) - 1, y, 6, 0xffd9b0);
    M.caja(0, 10, -7, 0, 10, 7, 0xf6d9a4).caja(-11, 0, 6, -10, 0, 6, 0x9a6638).caja(10, 0, 6, 11, 0, 6, 0x9a6638); S.tienda = [M, { w: 560, h: 480, px: 20, baja: .5, gira: .42, cy: 330 }]; }
  for (const f of [0, 1]) { const M = nuevo(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, x = Math.round(Math.cos(a) * 6), z = Math.round(Math.sin(a) * 6); M.caja(x - 1, 0, z - 1, x, 1, z, claro(0xa9a097, 1 + (azar(i) - .5) * .25)); }
    M.caja(-4, 0, -1, 4, 1, 0, 0x7d4d2b).caja(-1, 1, -4, 0, 2, 4, 0x94602f); const L = f ? [[3, 3, 0], [3, 3, 0], [3, 3, 0], [3, 2, 0], [2, 2, 0], [2, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]] : [[3, 3, 0], [3, 3, 0], [3, 2, 0], [3, 2, -1], [2, 2, -1], [2, 1, -1], [1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 0, 1]];
    L.forEach(([a, b, d], y) => { for (let x = -a; x <= a; x++) for (let z = -b; z <= b; z++) if (Math.abs(x) + Math.abs(z) <= a + 1) M.pon(x + d, y + 2, z, y > 6 ? 0xf0652b : Math.abs(x) >= a && a > 1 ? 0xef6a2a : y < 4 && z >= b - 0 && Math.abs(x) < a - 1 ? 0xfff0a8 : 0xffb52e); }); M.pon(f ? -3 : 4, f ? 8 : 9, 0, 0xf7922c); S['fuego' + f] = [M, { w: 420, h: 480, px: 21, baja: .5, gira: .3, cy: 330, brillo: 1 }]; }
  const caja = (c, cinta, onda) => { const M = nuevo().caja(-6, 0, -4, 6, 8, 4, (x, y, z) => y === 8 ? claro(c, 1.12) : c); for (const v of M.v.values()) if (v[1] === 0 || v[1] === 8) v[4] = 3; // paredes a rayas, como el cartón ondulado
    M.caja(-1, 8, -4, 1, 8, 4, cinta).caja(-1, 6, 4, 1, 7, 4, cinta).caja(-1, 6, -4, 1, 7, -4, cinta).caja(-5, 1, 4, -3, 1, 4, claro(c, .62)).caja(3, 2, 4, 3, 4, 4, claro(c, .7)).caja(5, 2, 4, 5, 4, 4, claro(c, .7)); return M; };
  const CK = caja(KRAFT, 0xf7e6bf, .93), CO = caja(0xfcc52c, 0xe0533a, .94); S.caja = [CK, { w: 420, h: 380, px: 20, baja: .52, gira: .5, cy: 270 }]; S.oro = [CO, S.caja[1]];

  /* ---------- Fichas ---------- */
  const F = {}, TONO = [0xb0a79f, 0x4aa3e2, 0xa573dc, 0xfac338, 0xec5a48], O = { w: 640, h: 640, baja: .3, gira: -.32 };
  const cara = (M, y, z, s = 3) => M.caja(-s, y, z, -s, y + 1, z, OJO).caja(s, y, z, s, y + 1, z, OJO).caja(-1, y - 2, z, 1, y - 2, z, OJO).pon(-2, y - 1, z, OJO).pon(2, y - 1, z, OJO);
  TONO.forEach((c, i) => { const k = i + 1;
    { const P = [[4, 7], [5, 6], [6, 4], [7, 2], [7, 0], [7, -2], [6, -4], [5, -5], [4, -6]], M = nuevo(); // gema: ocho lados, más gorda en el centro
      for (let z = -4; z <= 4; z++) for (let y = -7; y <= 7; y++) { const e = Math.max(0, Math.abs(z) - 1), a = y > 4 ? 8 - (y - 4) : y < -3 ? 8 + (y + 3) * 1 : 8, r = Math.round(a - e); for (let x = -r; x <= r; x++) if (Math.abs(y) + e < 9) { const l = z > 1 ? (y - x) / 15 : 0; M.pon(x, y, z, claro(c, l > .5 ? 1.42 : l > .12 ? 1.18 : l < -.45 ? .74 : l < -.15 ? .88 : 1)); } }
      const top = (x, y) => { for (let z = 5; z > -5; z--) if (M.hay(x, y, z)) return z; return 1; }; for (const [x, y] of [[-3, 1], [-3, 0], [3, 1], [3, 0], [-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1]]) M.pon(x, y, top(x, y), OJO); F['piedra' + k] = [M, { ...O, px: 33 }]; }
    { const M = nuevo().caja(-6, -8, -1, 6, 8, 0, claro(c, 1.38), 4); for (let q = 0; q < 4; q++) for (let r = 0; r < 4 - q; r++) M.quita(6 - r, 8 - q, 0).quita(6 - r, 8 - q, -1); // esquina doblada
      for (let q = 0; q < 4; q++) for (let r = 0; r <= q; r++) M.pon(3 + r, 8 - q, 1, claro(c, .86)); for (const [y, a, b] of [[6, -4, 0], [4, -4, 1], [-5, -4, 4], [-7, -4, 1]]) M.caja(a, y, 0, b, y, 0, claro(c, .84)); cara(M, 0, 0); F['papel' + k] = [M, { ...O, px: 33 }]; }
    { const M = nuevo().filas(['g...........g', 'gg.........gg', 'gg.........gg', 'ggg.......ggg', '.gg.......gg.', '.ggg.....ggg.', '..gg.....gg..', '..ggg...ggg..', '...ggg.ggg...', '....ggggg....', '.....ggg.....'].map(l => l), { g: 0xdfe3e6 }, -1, 0); // hojas
      const N = nuevo(); for (const [x, y, z, q] of M.v.values()) N.pon(x, y + 1, z, x < 0 ? q : claro(q, .86)); N.forma(5, (x, y, z) => (x * x + y * y) / 19 + z * z / 7 > 1 ? null : claro(c, y - x > 3 ? 1.25 : 1)); for (const s of [-1, 1]) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d < 4.4 && d > 2.1) N.caja(s * 5 + x, y - 6, -1, s * 5 + x, y - 6, 1, claro(c, y - x * s > 3 ? 1.2 : y < -2 ? .84 : 1)); }
      const top = (x, y) => { for (let z = 5; z > -5; z--) if (N.hay(x, y, z)) return z; return 2; }; for (const [x, y] of [[-2, 1], [-2, 0], [2, 1], [2, 0], [-1, -2], [0, -2], [1, -2]]) N.pon(x, y, top(x, y), OJO); F['tijera' + k] = [N, { ...O, px: 26, cy: 350 }]; } });
  F.caja = [CK, { w: 640, h: 640, px: 31, baja: .5, gira: .5, cy: 430 }]; F.oro = [CO, F.caja[1]];
  { const M = nuevo(); for (let y = 3; y < 13; y++) for (const s of [-1, 1]) M.caja(s * (y >> 1) + (s < 0 ? -2 : 0), y, s < 0 ? -1 : 0, s * (y >> 1) + (s < 0 ? 0 : 2), y, s < 0 ? -1 : 0, s < 0 ? 0x4a8fdc : 0xe0533f); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d < 6.5) M.caja(x, y, -1, x, y, d > 4.9 ? 2 : 1, d > 4.9 ? 0xf0a92a : 0xffd04a, d > 4.9 ? 3 : 0); } M.filas(['..#..', '..#..', '#####', '.###.', '.#.#.'], { '#': 0xfff3c0 }, 2, 2); const N = nuevo(); for (const [x, y, z, c] of M.v.values()) N.pon(x, y, z, c, z < 1 && y < 3 ? 3 : 0); F.medalla = [N, { w: 640, h: 640, px: 29, baja: .3, gira: -.3, cy: 400 }]; }

  /* ---------- Exploradores: muñecos de pocas cajas grandes, como los de Sports Roulette. La cabeza (16 × 15 × 15, el 40 % de la altura) tiene el origen en la barbilla y el eje en x = -.5 ---------- */
  const fina = () => { const M = nuevo(); M.fino = true; return M; };
  const PIEL = 0xfbc89a, ROJA = 0xe04f3e, PELO = [0x7a4526, 0xa5622f, 0x3a2418, 0xec7c2e], BLANCO = 0xfff6e6, ORO = 0xf7c23c;
  const lados = f => { for (const s of [-1, 1]) f((M, a, y0, z0, b, y1, z1, c, m) => s < 0 ? M.caja(a, y0, z0, b, y1, z1, c, m) : M.caja(-1 - b, y0, z0, -1 - a, y1, z1, c, m), s); }; // lo mismo a izquierda y derecha
  const cabeza = M => { M.caja(-8, 0, -7, 7, 14, 7, PIEL, 2); for (const x of [-5, 2]) M.caja(x, 5, 8, x + 2, 8, 8, OJO).pon(x + 2, 8, 8, 0xffffff); return M.caja(-2, 2, 8, 1, 2, 8, 0xa8452f); }; // dos ojos con brillo y la boca
  const peinado = (M, i) => { const c = PELO[i]; M.caja(-9, 13, -8, 8, 17, 8, c).caja(-9, 5, -9, 8, 17, -6, c);
    if (i === 1) lados(k => k(M, -10, -3, -8, -7, 13, 0, c)); // melena
    if (i === 2) { M.caja(-10, 11, -9, 9, 19, 5, c).caja(-7, 20, -7, 6, 21, 4, c).caja(-10, 5, -10, 9, 12, -5, c); } // rizado: más bulto
    if (i === 3) lados(k => { k(M, -14, 4, -4, -10, 11, 2, c); k(M, -10, 9, -3, -9, 12, 1, ROJA, 1); }); }; // coletas
  const miembro = (M, y0, giro, f) => { const L = fina(); f(L); (M.partes ||= []).push({ M: L, y: y0, giro }); }; // brazo o pierna: pieza entera que gira por arriba
  const persona = (i, paso) => { const M = cabeza(fina()), d = [0, .6, -.6][paso], OSC = claro(ROJA, .74); peinado(M, i);
    M.caja(-8, -11, -4, 7, -1, 4, ROJA, 1).caja(-8, -9, -5, 7, -8, 5, BLANCO).caja(-8, -15, -5, 7, -12, 5, OSC, 1); // camiseta, franja y pantalón
    lados((k, s) => { miembro(M, -3, d * s, L => { k(L, -12, -5, -2, -9, -1, 2, ROJA, 1); k(L, -12, -12, -2, -9, -6, 2, PIEL, 2); }); // brazos
      miembro(M, -16, -d * s, L => { k(L, -7, -20, -3, -2, -16, 2, PIEL, 2); k(L, -7, -23, -3, -2, -21, 5, 0xffffff); k(L, -7, -24, -3, -2, -24, 5, OSC, 1); }); }); // piernas y zapatillas
    return M; };
  const PERS = { w: 440, h: 620, px: 11.2, baja: .24, gira: .5, cx: 221 }, CY = 312;
  // Gorros: de dos a seis cajas cada uno. t(M, ancho, y0, y1, fondo, ...) es una caja centrada en la cabeza
  const t = (M, w, y0, y1, h, c, m) => M.caja(-w, y0, -h, w - 1, y1, h - 1, c, m), PAJA = 0xf6d482, CUERO = 0xb9784a, g = [
    M => t(t(t(M, 14, 13, 14, 13, PAJA), 11, 15, 17, 10, ROJA, 1), 10, 18, 21, 9, PAJA), // paja
    M => t(t(M, 10, 13, 20, 10, ROJA, 1).caja(-8, 13, 10, 7, 14, 16, claro(ROJA, .8), 1), 2, 21, 21, 2, BLANCO).caja(-3, 15, 10, 2, 18, 10, BLANCO), // gorra
    M => { t(t(t(M, 11, 13, 14, 13, CUERO), 11, 15, 17, 10, ROJA, 1), 10, 18, 22, 8, CUERO); lados(k => k(M, -16, 14, -10, -12, 16, 9, claro(CUERO, 1.1))); return M.caja(-2, 15, 10, 1, 18, 10, ORO); }, // vaquero
    M => t(t(t(M, 11, 11, 15, 11, BLANCO), 10, 16, 21, 10, ROJA, 1), 3, 22, 25, 3, BLANCO), // lana
    M => t(M, 10, 13, 14, 10, claro(ROJA, .8), 1).caja(-15, 15, -11, 9, 18, 11, ROJA, 1).caja(-4, 19, -1, -3, 20, 0, claro(ROJA, .8), 1), // boina
    M => t(t(t(t(M, 14, 13, 14, 13, 0xeedcae), 11, 15, 16, 10, ROJA, 1), 10, 17, 20, 9, 0xf6e7c2), 6, 21, 22, 6, 0xf6e7c2).caja(-2, 14, 10, 1, 18, 10, ORO), // salacot
    M => t(t(t(M, 14, 11, 12, 13, claro(ROJA, .84), 1), 11, 13, 15, 10, BLANCO), 10, 16, 20, 9, ROJA, 1), // pescador
    M => { t(M, 10, 14, 15, 10, 0x5fa83f); const C = [0xffffff, 0xf08a3a, ORO, 0xf0789a, 0x9a7ae0]; [[-8, 9], [-1, 10], [6, 9], [9, 2], [9, -6], [-10, 2], [-10, -6], [-4, -10], [4, -10]].forEach(([x, z], i) => { M.caja(x - 2, 13, z - 1, x + 1, 16, z + 1, C[i % 5]); if (z > 5) M.caja(x - 1, 14, z + 2, x, 15, z + 2, i === 2 ? 0xd9742c : ORO); else if (x > 8) M.caja(x + 2, 14, z, x + 2, 15, z, ORO); }); return M; }, // corona de flores
    M => { t(t(M, 10, 12, 18, 10, ROJA, 1), 8, 19, 19, 8, ROJA, 1); for (const [x, y] of [[-8, 16], [-3, 13], [1, 17], [5, 14]]) M.caja(x, y, 10, x + 1, y + 1, 10, BLANCO); for (const [y, z] of [[16, -6], [13, -1], [16, 4]]) M.caja(10, y, z, 10, y + 1, z + 1, BLANCO); return M.caja(-13, 7, -8, -10, 13, -4, claro(ROJA, .84), 1); }, // pañuelo de lunares
    M => { t(t(t(M, 11, 12, 13, 11, 0x43363a), 11, 14, 19, 11, ROJA, 1), 8, 20, 21, 9, ROJA, 1); return M.caja(-2, 14, 11, 1, 19, 11, BLANCO).caja(-2, 20, -9, 1, 22, 9, BLANCO); }, // casco de bici
    M => t(t(t(t(t(M, 14, 13, 14, 13, 0x7450cc), 10, 15, 16, 9, ORO), 9, 17, 19, 8, 0x8460de), 6, 20, 22, 5, 0x8460de), 3, 23, 25, 2, 0x8460de).caja(-2, 14, 9, 1, 17, 9, BLANCO), // mago
    M => { t(M, 11, 12, 20, 10, CUERO); lados(k => { k(M, -12, 19, -2, -7, 24, 1, CUERO); k(M, -11, 20, 2, -8, 22, 2, 0xf6c79c); k(M, -8, 16, 10, -6, 18, 10, OJO); k(M, -13, 2, -2, -11, 13, 1, ROJA, 1); }); return M.caja(-4, 13, 10, 3, 16, 11, 0xf6c79c).caja(-2, 15, 12, 1, 16, 12, OJO); }]; // oso
  const gorro = i => g[i](fina()), tapaCabeza = () => cabeza(fina());
  return { S, F, foto, persona, gorro, tapaCabeza, PERS, CY };
}
