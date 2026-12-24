'use strict';
// Saca los dibujos del juego de arte/lamina-gemini.jpg (8 × 6 casillas sobre magenta), y los personajes y sombreros de lamina-gemini-personajes.jpg y lamina-gemini-sombreros.jpg (4 × 3). Quita el fondo, los amplía sin que queden borrosos y los pasa a tonos pastel.
// Desde la consola del juego, cargar este archivo y luego: await Recorta()
// Devuelve { nombre de archivo: Blob } para guardar en arte/, más arte-datos.js.
const lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; };
const suave = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// Amplía k veces y reafirma los bordes: enfoca y recorta al mínimo y máximo de alrededor, así no salen halos.
function nitido(o, w, h, pasadas = 3) {
  let g = lienzo(w, h); g.drawImage(o, 0, 0, w, h); const R = 2, n = w * h;
  for (let v = 0; v < pasadas; v++) {
    const b = lienzo(w, h); b.filter = `blur(${w / o.width * .8}px)`; b.drawImage(g.canvas, 0, 0); const D = g.getImageData(0, 0, w, h), a = D.data, B = b.getImageData(0, 0, w, h).data, F = [0, 1, 2, 3].map(() => new Float32Array(n)), G = new Float32Array(n);
    for (let i = 0; i < n; i++) { const q = a[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) F[c][i] = a[i * 4 + c] * q; F[3][i] = a[i * 4 + 3]; }
    const sal = F.map((f, c) => {
      const mn = new Float32Array(n), mx = new Float32Array(n), m2 = new Float32Array(n), x2 = new Float32Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let p = 1e9, q = -1; for (let d = Math.max(0, x - R); d <= Math.min(w - 1, x + R); d++) { const t = f[y * w + d]; if (t < p) p = t; if (t > q) q = t; } mn[y * w + x] = p; mx[y * w + x] = q; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let p = 1e9, q = -1; for (let d = Math.max(0, y - R); d <= Math.min(h - 1, y + R); d++) { const i = d * w + x; if (mn[i] < p) p = mn[i]; if (mx[i] > q) q = mx[i]; } m2[y * w + x] = p; x2[y * w + x] = q; }
      const s = new Float32Array(n); for (let i = 0; i < n; i++) { const bl = c < 3 ? B[i * 4 + c] * B[i * 4 + 3] / 255 : B[i * 4 + 3]; s[i] = Math.min(x2[i], Math.max(m2[i], f[i] + 1.6 * (f[i] - bl))); } return s;
    });
    for (let i = 0; i < n; i++) { const q = sal[3][i] / 255; for (let c = 0; c < 3; c++) a[i * 4 + c] = q ? sal[c][i] / q : 0; a[i * 4 + 3] = v < pasadas - 1 ? sal[3][i] : Math.min(255, Math.max(0, (sal[3][i] - 70) * 2.2)); }
    g.putImageData(D, 0, 0);
  }
  return g;
}
// Tonos de cartulina: mezcla con crema todo menos la tinta, que pasa a marrón
function pastel(g, f = .34, t0 = .24, t1 = .5) { // t0 y t1: hasta dónde se considera tinta
  const { width: w, height: h } = g.canvas, D = g.getImageData(0, 0, w, h), a = D.data;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const v = Math.max(a[i], a[i + 1], a[i + 2]) / 255, q = suave(t0, t1, v); [255, 247, 232].forEach((t, c) => { a[i + c] += (t - a[i + c]) * f * q; a[i + c] += ([61, 43, 31][c] - a[i + c]) * (1 - q) * .75; }); }
  g.putImageData(D, 0, 0); return g;
}
// Máscara: rojo = color del jugador; verde = piel. También devuelve el brillo medio de cada zona.
function mascara(g, torso = () => true) { // torso(x, y): dónde puede haber camiseta
  const { width: w, height: h } = g.canvas, a = g.getImageData(0, 0, w, h).data, m = lienzo(w, h), M = m.createImageData(w, h), l = [[], []];
  for (let i = 0; i < a.length; i += 4) {
    M.data[i + 3] = 255; if (a[i + 3] < 8) continue; const [r, v, b] = [a[i], a[i + 1], a[i + 2]], mx = Math.max(r, v, b), mn = Math.min(r, v, b), s = (mx - mn) / (mx || 1), t = (v - b) / (mx - mn || 1) * 60; if (r !== mx) continue;
    const col = (torso(i / 4 % w, i / 4 / w | 0) ? 1 : 0) * suave(.52, .62, s) * (1 - suave(14, 20, Math.abs(t))) * suave(70, 130, mx), piel = suave(.16, .26, s) * (1 - suave(.52, .62, s)) * suave(4, 10, t) * (1 - suave(34, 40, t)) * suave(140, 175, mx);
    M.data[i] = col * 255; M.data[i + 1] = piel * 255; if (col > .95) l[0].push(i); if (piel > .95) l[1].push(i);
  }
  m.putImageData(M, 0, 0); return { m, l };
}
// Quita el magenta de una lámina. Solo se toca lo que está a 4 px de magenta claro, para no comerse rosas ni morados. ranura: casilla [fila, columna] que se repasa entera.
async function limpia(archivo, ranura) {
  const img = new Image(); img.src = 'arte/' + archivo; await img.decode();
  const W = img.width, H = img.height, g = lienzo(W, H); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, W, H), p = D.data;
  const m = new Float32Array(W * H), cerca = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = (Math.min(p[i * 4], p[i * 4 + 2]) - p[i * 4 + 1]) / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x] > .6) for (let b = Math.max(0, y - 4); b <= Math.min(H - 1, y + 4); b++) for (let a = Math.max(0, x - 4); a <= Math.min(W - 1, x + 4); a++) cerca[b * W + a] = 1;
  if (ranura) { const L = W / 8, [f, c] = ranura; for (let y = f * L; y < (f + 1) * L; y++) for (let x = c * L; x < (c + 1) * L; x++) if (m[y * W + x] > .12) cerca[y * W + x] = 1; }
  for (let i = 0; i < m.length; i++) if (cerca[i]) {
    const a = Math.max(0, Math.min(1, (1 - m[i] - .1) / .84)), q = i * 4; p[q + 3] = a * 255; if (!a) continue;
    for (const k of [0, 1, 2]) p[q + k] = Math.max(0, Math.min(255, (p[q + k] - (k === 1 ? 0 : 255) * (1 - a)) / a)); const s = Math.min(p[q], p[q + 2]) - p[q + 1]; if (s > 0) { p[q] -= s; p[q + 2] -= s; }
  }
  g.putImageData(D, 0, 0); return { g, p, W, H };
}
async function Recorta() {
  const { g, p, W } = await limpia('lamina-gemini.jpg', [2, 2]), L = W / 8; // la ranura de la medalla es tan fina que no llega a magenta claro
  const caja = (f, c) => { let a = L, b = 0, d = L, e = 0; const x0 = c * L, y0 = f * L; for (let y = 2; y < L - 2; y++) for (let x = 2; x < L - 2; x++) if (p[((y0 + y) * W + x0 + x) * 4 + 3] > 90) { if (x < a) a = x; if (x > b) b = x; if (y < d) d = y; if (y > e) e = y; } return [x0 + a - 1, y0 + d - 1, b - a + 3, e - d + 3]; };
  const corta = ([x, y, w, h]) => { const k = lienzo(w, h); k.drawImage(g.canvas, x, y, w, h, 0, 0, w, h); return k.canvas; };
  const blob = (k, q = .88, t = 'image/webp') => new Promise(r => k.canvas.toBlob(r, t, q)), res = {}, datos = {};
  // Los que salen en botones y hojas, cada uno en su archivo y cuadrados
  const N = 640, sueltos = { caja: [2, 0], oro: [2, 1], medalla: [2, 2] }; ['piedra', 'papel', 'tijera'].forEach((t, f) => { for (let n = 0; n < 5; n++) sueltos[t + (n + 1)] = [3 + f, n]; });
  for (const [n, [f, c]] of Object.entries(sueltos)) { const q = caja(f, c), e = N / (Math.max(q[2], q[3]) + 4), w = Math.round(q[2] * e), h = Math.round(q[3] * e), k = lienzo(N, N); k.drawImage(nitido(corta(q), w, h).canvas, (N - w) / 2 | 0, (N - h) / 2 | 0); res[n + '.webp'] = await blob(pastel(k), .84); }
  // Los del mapa, juntos en una hoja: arriba los cuatro árboles, que se ven más grandes; debajo, el resto
  const mapa = [[0, 'arbol0 arbol1 arbol2 arbol3 hierba flor0 flor1 piedra'], [1, 'tienda fuego0 fuego1 caja oro - indica indicaOro'], [2, '- - - mata']], k = lienzo(6 * L, 432 + 2 * L); let i = 0, ar = 0;
  for (const [f, l] of mapa) l.split(' ').forEach((n, c) => {
    if (n === '-') return; const q = caja(f, c), grande = n.startsWith('arbol'), e = grande ? 424 / Math.max(q[2], q[3]) : 1, w = Math.round(q[2] * e), h = Math.round(q[3] * e), a = grande ? ar++ * 432 + 4 : i % 6 * L + 4, b = grande ? 4 : 432 + (i / 6 | 0) * L + 4; if (!grande) i++;
    k.drawImage(grande ? nitido(corta(q), w, h, 2).canvas : corta(q), a, b); datos[n] = [a, b, w, h];
  }); res['mapa.webp'] = await blob(pastel(k, .42, .17, .3));
  // Personajes (4 peinados × 3 posturas) y sombreros, de sus láminas de 4 × 3 casillas de 576. Las dos zonas encajan una sobre otra en el juego.
  const per = await limpia('lamina-gemini-personajes.jpg'), gor = await limpia('lamina-gemini-sombreros.jpg'), u = per.W / 2304, cue = lienzo(1320, 2480), som = lienzo(1760, 1080);
  for (let n = 0; n < 4; n++) for (let q = 0; q < 3; q++) cue.drawImage(per.g.canvas, (n * 576 + 70) * u, q * 576 * u, 440 * u, 562 * u, q * 440, n * 620 + 58, 440, 562);
  for (let i = 0; i < 12; i++) som.drawImage(gor.g.canvas, (i % 4 * 576 + 66) * u, ((i / 4 | 0) * 576 + 106) * u, 444 * u, 363 * u, i % 4 * 440, (i / 4 | 0) * 360, 440, 360);
  const brillo = (g, l) => { const a = g.getImageData(0, 0, g.canvas.width, g.canvas.height).data, v = l.map(i => Math.max(a[i], a[i + 1], a[i + 2])).sort((a, b) => a - b); return v.length ? v[v.length / 2 | 0] : 230; };
  // La camiseta va del cuello al cinturón: así no se confunden con ella el pelo pelirrojo ni las botas
  const torso = (x, y) => y % 620 > (x < 440 ? 333 : 315) && y % 620 < 500;
  { const { m, l } = mascara(cue, torso); pastel(cue); datos._explorador = [0, 1, 2, 3].map(n => l.map(z => brillo(cue, z.filter(i => (i / 4 / 1320 / 620 | 0) === n)))); res['explorador.webp'] = await blob(cue, .88); res['explorador-m.webp'] = await blob(m, .8); }
  { const { m, l } = mascara(som); pastel(som); datos._sombreros = [brillo(som, l[0])]; res['sombreros.webp'] = await blob(som, .9); res['sombreros-m.webp'] = await blob(m, .85); }
  res['arte-datos.js'] = new Blob([`// Generado por tools/arte/recorta.js: sitio de cada dibujo en arte/mapa.webp [x, y, ancho, alto], y brillo medio de camiseta y piel de cada peinado\nconst ARTE = ${JSON.stringify(datos)};\n`]);
  return res;
}
