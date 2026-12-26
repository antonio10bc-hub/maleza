// MODELOS de Maleza en vóxeles. x a la derecha, y arriba, z hacia quien mira.
// Todo va con la misma regla que los exploradores: pocas cajas grandes y lisas, las justas para reconocer la silueta.
import taller, { claro } from './voxel.js';
const OJO = 0x2b1b17, KRAFT = 0xdba566;
export default function modelos(THREE) {
  const { Modelo, foto } = taller(THREE), fina = () => { const M = new Modelo(); M.fino = true; return M; }, S = {};
  const bloque = (M, w, y0, y1, h, c, x = 0, z = 0) => M.caja(x - w, y0, z - h, x + w - 1, y1, z + h - 1, c); // caja centrada en (x, z), de medio ancho w y medio fondo h
  const plancha = (M, x, y, giro, f) => { const L = fina(); f(L); (M.partes ||= []).push({ M: L, x, y, giro, z: 1 }); return M; }; // pieza girada en el plano del dibujo, alrededor de (x, y)

  /* ---------- Mapa ---------- */
  const A = { w: 424, h: 424, px: 11.5, baja: .5, gira: .5, cy: 210 }, tronco = () => bloque(fina(), 3, -17, -9, 3, 0x8a5a36);
  const arbol = (a, b, c) => bloque(bloque(bloque(tronco(), 12, -9, 2, 12, a), 9, 3, 9, 9, b), 5, 10, 14, 5, c); // tronco y tres copas
  S.arbol0 = [arbol(0x4fae52, 0x63c15f, 0x86d873), A];
  S.arbol1 = [bloque(bloque(tronco(), 12, -9, 7, 11, 0x8fcb4a), 7, 8, 13, 7, 0xa8dc5e, -2, -1).caja(6, -6, 6, 12, 1, 13, 0xa8dc5e), A];
  S.arbol2 = [bloque(bloque(bloque(tronco(), 12, -11, -4, 12, 0x2f8f78), 8, -3, 5, 8, 0x3da488), 4, 6, 15, 4, 0x55ba9b), A];
  S.arbol3 = [arbol(0xe58a35, 0xf0a045, 0xf9bd62), A];
  const V = [0x5fae45, 0x7cc452, 0x98d866];
  S.hierba = [bloque(bloque(bloque(fina(), 2, 0, 9, 2, V[1]), 2, 0, 5, 2, V[0], -5, 1), 2, 0, 6, 2, V[2], 5, 1), { w: 260, h: 260, px: 11, baja: .5, gira: .4 }];
  S.mata = [bloque(bloque(bloque(bloque(fina(), 3, 0, 17, 3, V[1]), 3, 0, 11, 3, V[0], -7, 1), 3, 0, 13, 3, V[2], 7, 0), 3, 0, 6, 2, V[2], 1, 6), { w: 400, h: 400, px: 13, baja: .35, gira: .4, cy: 300 }];
  const flor = (p, c) => bloque(bloque(bloque(bloque(fina(), 1, 0, 9, 1, V[0]), 2, 2, 3, 1, V[1], 3), 5, 10, 17, 2, p), 2, 12, 15, 1, c, 0, 3);
  S.flor0 = [flor(0xfff6e2, 0xf5b83c), { w: 260, h: 320, px: 12, baja: .4, gira: .4, cy: 260 }]; S.flor1 = [flor(0xffcf4a, 0xe08434), S.flor0[1]];
  S.piedra = [bloque(bloque(fina(), 9, 0, 6, 7, 0xd0c6ba), 5, 7, 10, 4, 0xded5ca, -2, -1).caja(9, 0, 0, 13, 3, 6, 0xc2b7aa), { w: 340, h: 260, px: 11, baja: .6, gira: .45, cy: 160 }];
  { const M = fina(), R = 0xf0604a, H = 21, g = .66, L = 25; // tienda: dos planchas apoyadas, oscura por dentro
    for (let y = 0; y < H - 2; y++) bloque(M, Math.max(1, Math.round((H - y) * Math.tan(g)) - 2), y, y, 1, 0x5a2b25, 0, 4);
    for (const s of [-1, 1]) plancha(M, 0, H, s * g, T => T.caja(-1, H - L, -13, 0, H, 12, s < 0 ? R : claro(R, 1.08)).caja(-1, H - L, -13, 0, H - L + 3, 12, 0xfff3d6).caja(s < 0 ? 1 : -2, H - L + 1, -12, s < 0 ? 1 : -2, H - 2, 11, 0x5a2b25));
    bloque(M, 13, 1, 1, 12, 0x5a2b25); bloque(M, 2, H - 1, H + 1, 14, 0xfff3d6); S.tienda = [M, { w: 560, h: 480, px: 11, baja: .5, gira: .5, cy: 330 }]; }
  for (const f of [0, 1]) { const M = fina(); for (const [x, z] of [[-10, 0], [-5, 9], [5, 9], [10, 0], [5, -9], [-5, -9]]) bloque(M, 3, 0, 3, 3, 0xc8beb3, x, z); bloque(bloque(M, 8, 0, 3, 2, 0x8a5a36), 2, 1, 4, 7, 0x9d6a42); // seis piedras, dos leños y tres llamas
    bloque(bloque(bloque(M, 5, 5, f ? 13 : 11, 5, 0xff8a3c), 3, f ? 14 : 12, f ? 18 : 19, 3, 0xffb23e, f ? 1 : -1), 3, 5, 9, 1, 0xffe48a, 0, 6); bloque(M, 1, f ? 21 : 22, f ? 22 : 23, 1, 0xffcf6e, f ? -3 : 3); S['fuego' + f] = [M, { w: 420, h: 480, px: 12, baja: .5, gira: .4, cy: 330 }]; }
  const caja = (c, cinta) => bloque(fina(), 11, 0, 14, 8, c).caja(-3, 15, -8, 2, 15, 8, cinta).caja(-3, 10, 8, 2, 14, 8, cinta).caja(-3, 10, -9, 2, 15, -9, cinta); // caja lisa con su cinta
  const CK = caja(KRAFT, 0xfff0cc), CO = caja(0xffcb3d, 0xf0604a); S.caja = [CK, { w: 420, h: 380, px: 12, baja: .5, gira: .5, cy: 270 }]; S.oro = [CO, S.caja[1]];

  /* ---------- Fichas ---------- */
  const F = {}, TONO = [0xc4bab0, 0x4f9fe8, 0xb78af0, 0xffcf4e, 0xff6b57], O = { w: 640, h: 640, baja: .28, gira: -.36 };
  const cara = (M, y, z) => { for (const x of [-6, 3]) M.caja(x, y, z, x + 2, y + 4, z, OJO).pon(x + 2, y + 4, z, 0xffffff); return M.caja(-2, y - 4, z, 1, y - 4, z, 0xa8452f); }; // la misma de los exploradores
  TONO.forEach((c, i) => { const k = i + 1;
    F['piedra' + k] = [cara(bloque(bloque(bloque(fina(), 13, -9, 8, 7, c), 9, -13, 12, 6, claro(c, .94)), 10, -7, 6, 9, claro(c, 1.12)), -1, 9), { ...O, px: 17 }];
    F['papel' + k] = [cara(fina().caja(-10, -14, -2, 9, 7, 1, claro(c, 1.42)).caja(-10, 8, -2, 3, 14, 1, claro(c, 1.42)).caja(4, 8, -1, 9, 13, 0, c).caja(-7, -11, 2, 1, -10, 2, c).caja(-7, 9, 2, 0, 10, 2, c), -1, 2), { ...O, px: 17 }];
    { const M = fina(), T = claro(c, .9); for (const s of [-1, 1]) plancha(M, 0, 0, s * .42, L => { const z = s < 0 ? -2 : 1; L.caja(-3, 3, z, 2, 25, z + 1, s < 0 ? 0xf4f6f8 : 0xdfe5ea); for (const [a, b, d, e] of [[-6, -9, 5, -6], [-6, -20, 5, -17], [-6, -16, -4, -10], [3, -16, 5, -10]]) L.caja(a, b, -2, d, e, 1, T); }); // dos hojas cruzadas con sus aros
      F['tijera' + k] = [cara(bloque(M, 9, -7, 7, 4, c), 0, 4), { ...O, px: 13.5, cy: 345 }]; } });
  F.caja = [CK, { w: 640, h: 640, px: 19, baja: .5, gira: .5, cy: 430 }]; F.oro = [CO, F.caja[1]];
  { const M = fina(); for (const s of [-1, 1]) plancha(M, 0, 4, s * -.42, L => L.caja(-4, 4, s < 0 ? -3 : -2, 3, 24, s < 0 ? -3 : -2, s < 0 ? 0x4f9fe8 : 0xff6b57)); // cinta de dos colores, disco de tres cajas y estrella en cruz
    bloque(bloque(bloque(M, 11, -7, 6, 2, 0xf2ae34), 7, -11, 10, 2, 0xf2ae34), 8, -8, 7, 3, 0xffd04a).caja(-6, -2, 3, 5, 1, 3, 0xfff3c0).caja(-2, -6, 3, 1, 5, 3, 0xfff3c0); F.medalla = [M, { w: 640, h: 640, px: 16, baja: .28, gira: -.36, cy: 400 }]; }

  /* ---------- Exploradores: muñecos de pocas cajas grandes, como los de Sports Roulette. La cabeza (16 × 15 × 15, el 40 % de la altura) tiene el origen en la barbilla y el eje en x = -.5 ---------- */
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
