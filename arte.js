'use strict';
// DIBUJOS. Los del mapa van en dos hojas (arte/mapa.webp) y en capas (explorador, sombreros y sus máscaras «-m»); los de botones y tarjetas van sueltos.
// Salen de las láminas arte/lamina-gemini*.jpg con tools/arte/recorta.js. Si una hoja no carga, el mapa se pinta con las formas de pintor.js y juego.js.
const Arte = {
  hojas: {}, // nombre: [tamaño completo, mitad, cuarto], para que se vean nítidos de lejos
  sueltas: [], // se guardan para que el navegador no las suelte
  async trae(n) {
    const i = new Image(); i.src = `arte/${n}.webp`; await i.decode(); const l = [i]; if (n !== 'mapa') { this.hojas[n] = l; return; } // las capas se montan siempre desde el tamaño completo
     let w = i.width, h = i.height;
    for (let k = 0; k < 2; k++) { const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = w >>= 1; q.height = h >>= 1; g.imageSmoothingQuality = 'high'; g.drawImage(l[k], 0, 0, w, h); l.push(q); }
    this.hojas[n] = l;
  },
  // Un trozo de una hoja con ancho w (en unidades de g); (x, y) es el punto (ax, ay) del dibujo, de 0 a 1
  trozo(g, hoja, [a, b, sw, sh], x, y, w, ax, ay) {
    const l = this.hojas[hoja]; if (!l) return false; const m = g.getTransform(), r = Math.hypot(m.a, m.b) * w / sw, k = r > .5 ? 0 : r > .25 ? 1 : 2, e = 1 / (1 << k), h = w * sh / sw;
    g.imageSmoothingQuality = 'high'; g.drawImage(l[k], a * e, b * e, sw * e, sh * e, x - w * ax, y - h * ay, w, h); return true;
  },
  pinta(g, n, x, y, w, ax = .5, ay = 1) { return this.trozo(g, 'mapa', ARTE[n], x, y, w, ax, ay); },
  // Personaje: cuerpo + sombrero, con la camiseta y la piel recoloreadas según las máscaras. Se monta una vez por aspecto.
  montados: new Map(),
  tinta(hoja, sx, sy, sw, sh, w, h, y) {
    const lee = n => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(this.hojas[n][0], sx, sy, sw, sh, 0, 0, w, h); return [k, g, g.getImageData(0, 0, w, h)]; };
    const [k, g, D] = lee(hoja), M = lee(hoja + '-m')[2].data, a = D.data, cuerpo = hoja === 'explorador', ref = cuerpo ? ARTE._explorador[y.pe] : ARTE._sombreros, rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), cs = [rgb(COLORES[y.c]), rgb(PIELES[y.pi])], zonas = cuerpo ? [0, 1] : [0]; // el sombrero no tiene piel
    for (let i = 0; i < a.length; i += 4) for (const z of zonas) {
      const p = M[i + z] / 255; if (p < .06 || !a[i + 3]) continue; const l = Math.max(a[i], a[i + 1], a[i + 2]) / ref[z];
      for (let n = 0; n < 3; n++) { const t = cs[z][n], v = l > 1 ? t + (255 - t) * Math.min(1, (l - 1) * 2.2) : t * l; a[i + n] += (v - a[i + n]) * p; }
    }
    g.putImageData(D, 0, 0); return k;
  },
  // Esconde el pelo que asomaría por encima del sombrero y repasa el corte con tinta
  mete(g, s, x0, dy, e, orejas, cae) { // cae: cuánto se inclina el corte por los lados; orejas: también el que se vería entre ellas y el gorro
    const w = s.width, h = s.height, S = s.getContext('2d').getImageData(0, 0, w, h).data, D = g.getImageData(x0, 0, w, h), a = D.data, lee = (x, y) => S[(y * w + x) * 4 + 3] > 128;
    const alto = Array.from({ length: w }, (_, x) => { for (let y = 0; y < h; y++) if (lee(x, y)) return y; return -1; }), bajo = x => { for (let y = h - 1; y >= 0; y--) if (lee(x, y)) return y; return 0; };
    const i0 = alto.findIndex(v => v >= 0), i1 = alto.findLastIndex(v => v >= 0), m = Math.round(6 * e), izq = bajo(i0 + m) - 2 * m, der = bajo(i1 - m) - 2 * m;
    for (let x = 0; x < w; x++) { const fuera = x < i0 || x > i1, l = Math.round((x < i0 ? izq + (i0 - x) * cae : x > i1 ? der + (x - i1) * cae : orejas && Math.min(x - i0, i1 - x) < 5 * m ? bajo(x) - m / 2 : alto[x] + m / 2) + dy); for (let y = 0; y < Math.min(h, l + (fuera ? m + 2 : 0)); y++) { const i = (y * w + x) * 4; if (y < l) a[i + 3] = 0; else if (a[i + 3]) { a[i] = 61; a[i + 1] = 43; a[i + 2] = 31; } } }
    g.putImageData(D, x0, 0);
  },
  viste(y, grande) { // tres posturas seguidas; en el mapa basta con la mitad de tamaño
    const id = [y.c, y.pi, y.pe, y.so, +!!grande].join(); let k = this.montados.get(id); if (k) return k;
    const e = grande ? 1 : .5, [w, h] = [440 * e, 620 * e]; k = this.tinta('explorador', 0, y.pe * 620, 1320, 620, w * 3, h, y); const g = k.getContext('2d');
    if (y.so) { const s = this.tinta('sombreros', (y.so - 1) % 4 * 440, ((y.so - 1) / 4 | 0) * 360, 440, 360, w, 360 * e, y), sube = [0, -18, -18]; if (y.so !== 8) sube.forEach((d, i) => this.mete(g, s, i * w, d * e, e, y.so === 12, y.pe === 2 ? 1.6 : 0)); sube.forEach((d, i) => g.drawImage(s, i * w, d * e)); } // la corona de flores (8) va sobre el pelo
    if (this.montados.size > 40 || grande) for (const q of this.montados.keys()) if (!grande || q.endsWith('1')) this.montados.delete(q); // en grande solo se guarda el último
    this.montados.set(id, k); return k;
  },
  // paso: 0 quieto, 1 y 2 andando. (x, y) son los pies y w el ancho de la casilla
  persona(g, q, paso, x, y, w, grande) { const k = this.viste(q, grande), a = k.width / 3, h = w * 620 / 440; g.imageSmoothingQuality = 'high'; g.drawImage(k, paso * a, 0, a, k.height, x - w / 2, y - h * .98, w, h); },
  gorro(i, y) { return this.tinta('sombreros', (i - 1) % 4 * 440, ((i - 1) / 4 | 0) * 360, 440, 300, 220, 150, y); },
  cara(pe, y) { return this.tinta('explorador', 50, pe * 620 + 70, 350, 280, 225, 180, { ...y, pe }); },
  img: (n, alt = '') => `<img src="arte/${n}.webp" alt="${alt}" width="240" height="240" draggable="false">`,
};
Arte.listo = Promise.all(['mapa', 'sombreros-m', 'sombreros', 'explorador-m'].map(n => Arte.trae(n))).then(() => Arte.trae('explorador')).catch(e => console.warn('Sin dibujos:', e)); // el mapa espera a esto para pintarse
addEventListener('load', () => { for (const n of ['caja', 'oro', 'medalla', ...['piedra', 'papel', 'tijera'].flatMap(t => [1, 2, 3, 4, 5].map(k => t + k))]) { const i = new Image(); i.src = `arte/${n}.webp`; i.decode().catch(() => {}); Arte.sueltas.push(i); } }); // que no parpadeen la primera vez
