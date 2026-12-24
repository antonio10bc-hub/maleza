'use strict';
// DIBUJOS. Los del mapa van en dos hojas (arte/mapa.webp y arte/exploradores.webp) y los de botones y tarjetas, sueltos.
// Salen de arte/lamina-gemini.jpg con tools/arte/recorta.js. Si una hoja no carga, el mapa se pinta con las formas de pintor.js y juego.js.
const Arte = {
  hojas: {}, // nombre: [tamaño completo, mitad, cuarto], para que se vean nítidos de lejos
  sueltas: [], // se guardan para que el navegador no las suelte
  async trae(n) {
    const i = new Image(); i.src = `arte/${n}.webp`; await i.decode(); const l = [i]; let w = i.width, h = i.height;
    for (let k = 0; k < 2; k++) { const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = w >>= 1; q.height = h >>= 1; g.imageSmoothingQuality = 'high'; g.drawImage(l[k], 0, 0, w, h); l.push(q); }
    this.hojas[n] = l;
  },
  // Un trozo de una hoja con ancho w (en unidades de g); (x, y) es el punto (ax, ay) del dibujo, de 0 a 1
  trozo(g, hoja, [a, b, sw, sh], x, y, w, ax, ay) {
    const l = this.hojas[hoja]; if (!l) return false; const m = g.getTransform(), r = Math.hypot(m.a, m.b) * w / sw, k = r > .5 ? 0 : r > .25 ? 1 : 2, e = 1 / (1 << k), h = w * sh / sw;
    g.imageSmoothingQuality = 'high'; g.drawImage(l[k], a * e, b * e, sw * e, sh * e, x - w * ax, y - h * ay, w, h); return true;
  },
  pinta(g, n, x, y, w, ax = .5, ay = 1) { return this.trozo(g, 'mapa', ARTE[n], x, y, w, ax, ay); },
  // fila: 0 quieto, 1 y 2 pasos, 3 chincheta. Casillas de 120 × 160 con los pies a 4 px del borde
  persona(g, fila, col, x, y, w) { const i = COLORES.indexOf(col); return i >= 0 && this.trozo(g, 'exploradores', [i * 120, fila * 160, 120, 160], x, y, w, .5, 156 / 160); },
  img: (n, alt = '') => `<img src="arte/${n}.webp" alt="${alt}" width="240" height="240" draggable="false">`,
};
Arte.listo = Promise.all([Arte.trae('mapa'), Arte.trae('exploradores')]).catch(e => console.warn('Sin dibujos:', e)); // el mapa espera a esto para pintarse
addEventListener('load', () => { for (const n of ['caja', 'oro', 'medalla', ...['piedra', 'papel', 'tijera'].flatMap(t => [1, 2, 3, 4, 5].map(k => t + k))]) { const i = new Image(); i.src = `arte/${n}.webp`; i.decode().catch(() => {}); Arte.sueltas.push(i); } }); // que no parpadeen la primera vez
