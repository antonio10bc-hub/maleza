'use strict';
// Saca los dibujos del juego de arte/lamina-gemini.jpg (8 × 6 casillas sobre magenta) y quita el fondo.
// Se usa desde la consola del juego: const s = document.createElement('script'); s.src = 'tools/arte/recorta.js'; document.head.append(s); y luego await Recorta()
// Devuelve { nombre de archivo: Blob } para guardar en arte/, más arte-datos.js.
async function Recorta() {
  const img = new Image(); img.src = 'arte/lamina-gemini.jpg'; await img.decode();
  const L = img.width / 8, W = img.width, H = img.height, lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; };
  const g = lienzo(W, H); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, W, H), p = D.data;
  // Fondo: cuánto magenta lleva cada píxel. Solo se toca lo que está a 4 px de magenta claro, para no comerse rosas ni morados.
  const m = new Float32Array(W * H), cerca = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = (Math.min(p[i * 4], p[i * 4 + 2]) - p[i * 4 + 1]) / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x] > .6) for (let b = Math.max(0, y - 4); b <= Math.min(H - 1, y + 4); b++) for (let a = Math.max(0, x - 4); a <= Math.min(W - 1, x + 4); a++) cerca[b * W + a] = 1;
  for (let y = 2 * L; y < 3 * L; y++) for (let x = 2 * L; x < 3 * L; x++) if (m[y * W + x] > .12) cerca[y * W + x] = 1; // la ranura de la medalla es tan fina que no llega a magenta claro
  for (let i = 0; i < m.length; i++) if (cerca[i]) {
    const a = Math.max(0, Math.min(1, (1 - m[i] - .1) / .84)), q = i * 4; p[q + 3] = a * 255; if (!a) continue;
    for (const k of [0, 1, 2]) p[q + k] = Math.max(0, Math.min(255, (p[q + k] - (k === 1 ? 0 : 255) * (1 - a)) / a)); const s = Math.min(p[q], p[q + 2]) - p[q + 1]; if (s > 0) { p[q] -= s; p[q + 2] -= s; }
  }
  g.putImageData(D, 0, 0);
  const caja = (f, c) => { let a = L, b = 0, d = L, e = 0; const x0 = c * L, y0 = f * L; for (let y = 2; y < L - 2; y++) for (let x = 2; x < L - 2; x++) if (p[((y0 + y) * W + x0 + x) * 4 + 3] > 90) { if (x < a) a = x; if (x > b) b = x; if (y < d) d = y; if (y > e) e = y; } return [x0 + a - 1, y0 + d - 1, b - a + 3, e - d + 3]; };
  const blob = k => new Promise(r => k.canvas.toBlob(r, 'image/webp', .9)), res = {}, datos = {};
  // Los que salen en botones y hojas, cada uno en su archivo y cuadrados
  const sueltos = { caja: [2, 0], oro: [2, 1], medalla: [2, 2], ajustes: [2, 4] }; ['piedra', 'papel', 'tijera'].forEach((t, f) => { for (let n = 0; n < 5; n++) sueltos[t + (n + 1)] = [3 + f, n]; });
  for (const [n, [f, c]] of Object.entries(sueltos)) { const [x, y, w, h] = caja(f, c), q = Math.max(w, h) + 4, k = lienzo(240, 240), e = 240 / q; k.drawImage(g.canvas, x, y, w, h, (240 - w * e) / 2, (240 - h * e) / 2, w * e, h * e); res[n + '.webp'] = await blob(k); }
  // Los del mapa, juntos en una hoja
  const mapa = ['arbol0 arbol1 arbol2 arbol3 hierba flor0 flor1 piedra'.split(' '), 'tienda fuego0 fuego1 caja oro - indica indicaOro'.split(' '), ['-', '-', '-', 'mata']], k = lienzo(6 * L, 3 * L); let i = 0;
  mapa.forEach((l, f) => l.forEach((n, c) => { if (n === '-') return; const [x, y, w, h] = caja(f, c), a = i % 6 * L + 4, b = (i++ / 6 | 0) * L + 4; k.drawImage(g.canvas, x, y, w, h, a, b, w, h); datos[n] = [a, b, w, h]; })); res['mapa.webp'] = await blob(k);
  // Explorador (quieto y dos pasos) y chincheta en los 10 colores: salen todos del rojo, cambiando solo lo rojo
  const A = 120, B = 160, ex = lienzo(A * 10, B * 4), alto = caja(2, 5)[3], e = 150 / alto;
  [[2, 5], [2, 6], [2, 7], [1, 5]].forEach(([f, c], fila) => { const [x, y, w, h] = caja(f, c), z = fila === 3 ? 150 / h : e; for (let q = 0; q < 10; q++) ex.drawImage(g.canvas, x, y, w, h, q * A + (A - w * z) / 2, fila * B + B - 4 - h * z, w * z, h * z); });
  const E = ex.getImageData(0, 0, A * 10, B * 4), o = E.data;
  for (let y = 0; y < B * 4; y++) for (let x = A; x < A * 10; x++) {
    const j = (y * A * 10 + x) * 4, [r, v, b] = [o[j], o[j + 1], o[j + 2]], mx = Math.max(r, v, b), mn = Math.min(r, v, b), s = mx ? (mx - mn) / mx : 0, pin = y >= B * 3, yy = y % B; if (r !== mx || !pin && (yy > B * .8 || yy < B * .1)) continue;
    const tono = (v - b) / (mx - mn || 1) * 60, peso = Math.min(1, Math.max(0, (s - (pin ? .22 : .5)) / .14)) * Math.min(1, Math.max(0, ((pin ? 30 : 17) - Math.abs(tono)) / 5)) * Math.min(1, Math.max(0, (mx - 70) / 50)); if (!peso) continue;
    const col = [1, 3, 5].map(n => parseInt(COLORES[x / A | 0].slice(n, n + 2), 16)), luz = mx / 214, blanco = pin ? Math.max(0, 1 - s / .68) : Math.max(0, luz - 1) * 1.6; col.forEach((t, n) => { const nuevo = Math.min(255, (t + (255 - t) * blanco) * Math.min(1, luz)); o[j + n] += (nuevo - o[j + n]) * peso; });
  }
  ex.putImageData(E, 0, 0); res['exploradores.webp'] = await blob(ex);
  res['arte-datos.js'] = new Blob([`// Generado por tools/arte/recorta.js: sitio de cada dibujo en arte/mapa.webp [x, y, ancho, alto]\nconst ARTE = ${JSON.stringify(datos)};\n`]);
  return res;
}
