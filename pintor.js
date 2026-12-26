'use strict';
// Dibuja el mapa por encima de la foto: la clasifica (árbol, prado, piedra, tejado, agua) y la repinta
// con contornos suaves. Se pinta por trozos, a la resolución de la pantalla, y la foto queda insinuada.
// Estilo común: tinta oscura, luz desde arriba a la izquierda, tres tonos por volumen y textura de pincel.
const TINTA = '#2b1b17', SOMBRA = '#2b1b1755';
const PALETA = {
  tierra: [214, 178, 122], piedra: '#cfc3ad', prado: '#9cbc62', monte: '#5f8443', agua: '#4f9fba', asfalto: '#b3a994', senda: '#e4c78e',
  copas: [[72, 126, 62], [98, 148, 62], [52, 108, 74], [178, 122, 52]], tejas: [[196, 134, 84], [176, 150, 120], [204, 162, 110]],
};
const Pintor = {
  C: 0.5, T: 20, // metros por celda del análisis y por trozo
  prepara(m, foto, res) {
    const r = m.r, N = Math.round(2 * r / this.C), n2 = N * N, S = { m, r, N, foto, res, trozos: new Map(), arboles: [], casas: [], campos: {} };
    // Máscara de lo que ya sabe OpenStreetMap: rojo = edificio, verde = vía, azul = agua.
    const k = document.createElement('canvas'); k.width = k.height = N;
    const g = k.getContext('2d', { willReadFrequently: true });
    g.setTransform(1 / this.C, 0, 0, 1 / this.C, N / 2, N / 2); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#00f'; for (const a of m.agua) { this.traza(g, a); g.fill('evenodd'); }
    for (const [a, l] of m.caminos) { this.traza(g, [l], false); g.strokeStyle = a < 0 ? '#00f' : '#0f0'; g.lineWidth = Math.abs(a); g.stroke(); }
    g.fillStyle = '#f00'; for (const e of m.edif) { this.traza(g, [e]); g.fill(); }
    const osm = g.getImageData(0, 0, N, N).data;
    const F = { prado: new Uint8Array(n2), piedra: new Uint8Array(n2), arbol: new Uint8Array(n2), tejado: new Uint8Array(n2), agua: new Uint8Array(n2) };
    S.mojado = new Uint8Array(n2); for (let i = 0; i < n2; i++) S.mojado[i] = osm[i * 4 + 2] > 200 ? 1 : 0;
    let px = null;
    const tierra = [0, 0, 0, 0];
    if (foto) {
      const f = document.createElement('canvas'); f.width = f.height = N;
      const h = f.getContext('2d', { willReadFrequently: true }); h.imageSmoothingQuality = 'high'; h.drawImage(foto, 0, 0, N, N);
      px = S.px = h.getImageData(0, 0, N, N).data;
      for (let i = 0; i < n2; i++) {
        const j = i * 4; if (osm[j] > 99 || osm[j + 2] > 99) continue;
        const R = px[j], G = px[j + 1], B = px[j + 2], l = (R + 2 * G + B) / 4, dif = Math.max(R, G, B) - Math.min(R, G, B);
        if (B > R + 28 && B > G - 12 && l > 85) F.agua[i] = 255;
        else if (l < 118 && G > R - 2 && G > B - 6) F.arbol[i] = 255;
        else if (R > G * 1.3 && R > B * 1.5 && l > 75) F.tejado[i] = 255;
        else if (G > R - 3 && G > B + 14) F.prado[i] = 255;
        else if (dif < 46 && l > 105) F.piedra[i] = 255;
        else if (l > 100) { tierra[0] += R; tierra[1] += G; tierra[2] += B; tierra[3]++; }
      }
    }
    for (const q in F) S.campos[q] = this.suaviza(this.suaviza(F[q], N), N);
    const t = tierra[3] ? tierra.slice(0, 3).map(v => v / tierra[3]) : [214, 184, 130];
    S.suelo = this.mezcla(PALETA.tierra, t, .3);
    if (px) this.planta(S, osm);
    for (const e of m.edif) { // color del tejado, según la foto
      let col = PALETA.tejas[0];
      if (px) { const q = this.color(S, this.centro(e)), d = Math.max(...q) - Math.min(...q); col = this.mezcla(PALETA.tejas[q[0] > q[1] * 1.2 ? 0 : d < 50 ? 1 : 2], q, .2); }
      S.casas.push([e, col]);
    }
    S.todo = document.createElement('canvas'); S.todo.width = S.todo.height = 1500;
    this.trozo(S, S.todo, -r, -r, 2 * r, 1500 / (2 * r));
    return S;
  },
  centro: e => e.reduce((s, p) => [s[0] + p[0] / e.length, s[1] + p[1] / e.length], [0, 0]),
  mezcla: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  rgb: (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, v * k)) | 0).join()})`,
  color(S, [x, y]) { const f = v => Math.max(0, Math.min(S.N - 1, (v + S.r) / this.C | 0)), i = (f(y) * S.N + f(x)) * 4; return [S.px[i], S.px[i + 1], S.px[i + 2]]; },
  azar: (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); },
  traza(g, anillos, cierra = true) { g.beginPath(); for (const l of anillos) { l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (cierra) g.closePath(); } },
  suaviza(a, N) {
    const b = new Uint8Array(a.length);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; b[i] = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - N] + a[i + N]) * 2 + a[i - N - 1] + a[i - N + 1] + a[i + N - 1] + a[i + N + 1]) / 16; }
    return b;
  },
  // Copas: de las manchas de árbol más anchas a las más finas, sin amontonarlas.
  planta(S, osm) {
    const { N } = S, a = S.campos.arbol, d = new Uint8Array(N * N), cubos = Array.from({ length: 12 }, () => []);
    const v = i => a[i] > 120 && osm[i * 4 + 1] < 99;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (v(i)) d[i] = Math.min(d[i - 1], d[i - N], 30) + 1; }
    for (let y = N - 2; y > 0; y--) for (let x = N - 2; x > 0; x--) { const i = y * N + x; if (d[i]) { d[i] = Math.min(d[i], d[i + 1] + 1, d[i + N] + 1); if (d[i] > 1) cubos[Math.min(11, d[i])].push(i); } }
    const tapado = new Uint8Array(N * N);
    for (let q = 11; q > 1; q--) for (let k = 0, l = cubos[q]; k < l.length; k++) {
      const i = l[(k * 7919) % l.length]; if (tapado[i]) continue;
      const cx = i % N, cy = i / N | 0, z = this.azar(cx, cy), R = Math.min(q * this.C * 1.15, 2.6 + z * 1.6), h = Math.ceil(R * 1.25 / this.C);
      for (let y = Math.max(0, cy - h); y <= Math.min(N - 1, cy + h); y++) for (let x = Math.max(0, cx - h); x <= Math.min(N - 1, cx + h); x++) if ((x - cx) ** 2 + (y - cy) ** 2 < h * h) tapado[y * N + x] = 1;
      const p = [cx * this.C - S.r, cy * this.C - S.r], f = this.color(S, p), seco = f[0] > f[1] * 1.02;
      S.arboles.push([p[0], p[1], R, this.mezcla(PALETA.copas[seco ? 3 : z * 3 | 0], f, .15), seco ? 3 : z * 3 | 0]);
    }
    S.arboles.sort((a, b) => a[1] - b[1]);
  },
  // Contornos de un campo en una ventana: marching squares, enlazado y curvas por los puntos medios.
  contorno(S, campo, x0, y0, lado, u = 110) {
    const { N } = S, C = this.C, a = S.campos[campo], i0 = Math.max(0, ((x0 + S.r) / C | 0) - 4), j0 = Math.max(0, ((y0 + S.r) / C | 0) - 4);
    const i1 = Math.min(N - 1, i0 + (lado / C | 0) + 9), j1 = Math.min(N - 1, j0 + (lado / C | 0) + 9), sig = new Map(), pt = new Map();
    const v = (i, j) => i <= i0 || j <= j0 || i >= i1 || j >= j1 ? 0 : a[j * N + i];
    const H = (i, j) => { const k = (j * N + i) * 2; if (!pt.has(k)) { const p = v(i, j), q = v(i + 1, j); pt.set(k, [(i + (u - p) / (q - p) + .5) * C - S.r, (j + .5) * C - S.r]); } return k; };
    const V = (i, j) => { const k = (j * N + i) * 2 + 1; if (!pt.has(k)) { const p = v(i, j), q = v(i, j + 1); pt.set(k, [(i + .5) * C - S.r, (j + (u - p) / (q - p) + .5) * C - S.r]); } return k; };
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const c = (v(i, j) > u ? 8 : 0) | (v(i + 1, j) > u ? 4 : 0) | (v(i + 1, j + 1) > u ? 2 : 0) | (v(i, j + 1) > u ? 1 : 0);
      if (!c || c === 15) continue;
      const t = () => H(i, j), b = () => H(i, j + 1), l = () => V(i, j), r = () => V(i + 1, j), s = (x, y) => sig.set(x, y);
      switch (c) { // el interior queda siempre a la izquierda
        case 8: s(l(), t()); break; case 4: s(t(), r()); break; case 2: s(r(), b()); break; case 1: s(b(), l()); break;
        case 12: s(l(), r()); break; case 6: s(t(), b()); break; case 3: s(r(), l()); break; case 9: s(b(), t()); break;
        case 14: s(l(), b()); break; case 13: s(b(), r()); break; case 11: s(r(), t()); break; case 7: s(t(), l()); break;
        case 10: s(l(), t()); s(r(), b()); break; case 5: s(t(), r()); s(b(), l()); break;
      }
    }
    const g = new Path2D(), m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    while (sig.size) {
      const l = []; let k = sig.keys().next().value;
      while (sig.has(k)) { l.push(pt.get(k)); const q = sig.get(k); sig.delete(k); k = q; }
      if (l.length < (campo === 'tejado' ? 40 : 9)) continue; // motas sueltas; en tejados, también coches
      g.moveTo(...m(l.at(-1), l[0]));
      l.forEach((p, i) => g.quadraticCurveTo(...p, ...m(p, l[(i + 1) % l.length]))); g.closePath();
    }
    return g;
  },
  /* ---------- Piezas ---------- */
  // Pinceladas en mosaico (la baldosa repite sin costuras).
  pincel() {
    if (this._p) return this._p;
    const n = 256, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d'); g.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = this.azar(i, 1) * n, y = this.azar(i, 2) * n, a = -.5 + this.azar(i, 3) * .7, l = 8 + this.azar(i, 4) * 26;
      g.strokeStyle = this.azar(i, 5) < .5 ? '#fff6dc' : '#3a2416'; g.globalAlpha = .05 + this.azar(i, 6) * .09; g.lineWidth = 1 + this.azar(i, 7) * 4;
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l / 2 + 2, y + dy + Math.sin(a) * l / 2 - 2, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }
    }
    return this._p = k;
  },
  textura(g, x, y, w, h, metros) { const p = g.createPattern(this.pincel(), 'repeat'); p.setTransform(new DOMMatrix().scale(metros / 256)); g.fillStyle = p; g.fillRect(x, y, w, h); },
  copa(g, x, y, R, f, n) { const q = (i, k) => [x + Math.cos(f + i / n * 6.2832) * R * k, y + Math.sin(f + i / n * 6.2832) * R * k]; g.beginPath(); g.moveTo(...q(0, .9)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...q(i + .5, 1.24), ...q(i + 1, .9)); g.closePath(); },
  arbol(g, x, y, R, col, lejos, i = Math.max(0, PALETA.copas.indexOf(col))) { // i: cuál de los cuatro dibujos
    const f = x + y, n = 7 + (R | 0);
    g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(x + R * .3, y + R * .42, R, R * .9, 0, 0, 7); g.fill();
    if (!lejos) { this.arbolCarton(g, x, y, R, col); return; }
    if (Arte.pinta(g, 'arbol' + i, x, y, R * 2.16, .5, .5)) return;
    if (lejos) { g.beginPath(); g.arc(x, y, R, 0, 7); } else this.copa(g, x, y, R, f, n);
    g.fillStyle = this.rgb(col, .72); g.fill(); g.strokeStyle = TINTA; g.lineWidth = lejos ? .22 : .13; g.stroke();
    if (lejos) { g.fillStyle = this.rgb(col); g.beginPath(); g.arc(x - R * .12, y - R * .14, R * .76, 0, 7); g.fill(); g.fillStyle = this.rgb(col, 1.25); g.beginPath(); g.arc(x - R * .28, y - R * .32, R * .4, 0, 7); g.fill(); return; }
    this.copa(g, x - R * .12, y - R * .14, R * .78, f + 1, n); g.fillStyle = this.rgb(col); g.fill();
    this.copa(g, x - R * .27, y - R * .31, R * .46, f + 2, Math.max(5, n - 3)); g.fillStyle = this.rgb(col, 1.24); g.fill();
    g.strokeStyle = this.rgb(col, .5); g.lineWidth = .09; g.beginPath(); // hojas
    for (let i = 0; i < 3 + R; i++) { const a = f * 3 + i * 2.4, d = R * (.25 + .5 * this.azar(i, f)), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; g.moveTo(u - .18, v); g.quadraticCurveTo(u, v + .2, u + .18, v); } g.stroke();
    g.fillStyle = '#fffbe08c'; g.beginPath(); g.ellipse(x - R * .42, y - R * .48, R * .11, R * .07, -.7, 0, 7); g.fill();
  },
  // Árbol de cartón: bloques en isométrico con tres caras (luz arriba a la izquierda) y canto de tinta.
  arbolCarton(g, x, y, R, col) {
    const a = R * .42, b = R * .24, H = R * .5, cub = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (!(k === 2 && (i || j)) && !(k === 1 && i && !j)) cub.push([i, j, k]);
    cub.sort((p, q) => (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2]));
    const poly = (pts, fill) => { g.beginPath(); pts.forEach(([u, v], n) => n ? g.lineTo(u, v) : g.moveTo(u, v)); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
    g.lineJoin = 'round'; g.strokeStyle = TINTA; g.lineWidth = R * .05;
    for (const [i, j, k] of cub) {
      const bx = x + (i - j) * a, by = y + (i + j - 1) * b - k * H, v = (this.azar(i + k * 3 + x, j + y) - .5) * .12, c = this.rgb(col, 1 + v);
      poly([[bx, by - H - b], [bx + a, by - H], [bx, by + b - H], [bx - a, by - H]], this.rgb(col, 1.22 + v));
      poly([[bx - a, by - H], [bx, by + b - H], [bx, by + b], [bx - a, by]], c);
      poly([[bx, by + b - H], [bx + a, by - H], [bx + a, by], [bx, by + b]], this.rgb(col, .72 + v));
    }
  },
  // Tejado a dos aguas: cumbrera por el centro, faldón claro hacia la luz y oscuro al otro lado.
  casa(g, e, col, lejos) {
    let L = 0, ang = 0; e.forEach((p, i) => { const q = e[(i + 1) % e.length], d = dist(p, q); if (d > L) { L = d; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    const o = this.centro(e), R = Math.max(...e.map(p => dist(p, o))) + 1; if (Math.sin(ang) * .6 - Math.cos(ang) * .8 > 0) ang += Math.PI; // el lado -y local mira a la luz
    this.traza(g, [e]); g.fillStyle = this.rgb(col, 1.08); g.fill();
    g.save(); g.clip(); g.translate(...o); g.rotate(ang); g.fillStyle = this.rgb(col, .8); g.fillRect(-R, 0, 2 * R, R);
    if (!lejos) {
      g.lineWidth = .1; g.strokeStyle = this.rgb(col, .66); g.beginPath(); for (let i = -R; i < R; i += .7) { g.moveTo(i, -R); g.lineTo(i, R); } g.stroke();
      g.setLineDash([.45, .95]); g.beginPath(); for (let j = -R, k = 0; j < R; j += .9, k++) { g.moveTo(-R + k % 3 * .5, j); g.lineTo(R, j); } g.stroke(); g.setLineDash([]);
      g.strokeStyle = TINTA; g.lineWidth = .42; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke(); g.strokeStyle = this.rgb(col, 1.3); g.lineWidth = .24; g.stroke();
    } else { g.strokeStyle = this.rgb(col, .6); g.lineWidth = .3; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke(); }
    if (!lejos) { g.fillStyle = 'rgba(255,207,110,.85)'; g.fillRect(-R * .45, -.22, R * .9, .44); }   // cinta de la tapa
    g.restore();
    this.traza(g, [e]); g.strokeStyle = TINTA; g.lineWidth = lejos ? .35 : .22; g.stroke();
  },
  sombraCasa(g, e) { g.save(); g.translate(.9, 1.2); this.traza(g, [e]); g.fillStyle = SOMBRA; g.fill(); g.restore(); },

  trozo(S, cv, x0, y0, lado, esc) {
    const g = cv.getContext('2d'), { m, r, foto } = S, P = PALETA, lejos = esc < 8;
    const ver = (l, e = 6) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of l) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return b > x0 - e && a < x0 + lado + e && d > y0 - e && c < y0 + lado + e; };
    const pon = o => { if (foto) { g.globalAlpha = o; g.drawImage(foto, -r, -r, 2 * r, 2 * r); g.globalAlpha = 1; } };
    // Mancha de terreno con un labio de sombra abajo a la derecha y luz arriba a la izquierda.
    const mancha = (campo, col, osc, luz, u) => {
      const p = this.contorno(S, campo, x0, y0, lado, u);
      if (!lejos) { g.save(); g.translate(.16, .22); g.fillStyle = osc; g.fill(p, 'evenodd'); g.restore(); }
      g.fillStyle = col; g.fill(p, 'evenodd');
      if (!lejos && luz) { g.save(); g.clip(p, 'evenodd'); g.translate(.12, .15); g.strokeStyle = luz; g.lineWidth = .2; g.stroke(p); g.restore(); }
      g.strokeStyle = osc; g.lineWidth = .1; g.stroke(p);
    };
    const orilla = (pinta, clip) => { // agua: tinta fuera, franja oscura y espuma dentro
      g.save(); clip(); g.strokeStyle = '#37889c'; g.lineWidth = 2.2; pinta(); g.strokeStyle = '#c9eef0'; g.lineWidth = .7; pinta(); g.restore(); g.strokeStyle = TINTA; g.lineWidth = .16; pinta();
    };
    g.setTransform(esc, 0, 0, esc, -x0 * esc, -y0 * esc); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    g.fillStyle = this.rgb(S.suelo); g.fillRect(x0, y0, lado, lado);
    if (foto) { mancha('piedra', P.piedra, '#a99a84', '#efe8da'); mancha('prado', P.prado, '#74903c', '#c3d97c'); }
    for (const k of [2, 1, 0]) for (const [a, l] of m.caminos) if (a > 0 && ver(l, 10)) {
      this.traza(g, [l], false); const w = a * .8, d = a > 3;
      g.strokeStyle = k === 2 ? (d ? '#7f766b' : '#a5824c') : k ? (d ? '#d3cbbf' : '#f8e6bd') : d ? P.asfalto : P.senda; g.lineWidth = k === 2 ? w + .5 : k ? w + .2 : w - .3; g.stroke();
    }
    pon(.1);
    this.textura(g, x0, y0, lado, lado, lejos ? 60 : 9);
    if (!lejos) for (let x = Math.floor(x0) - 1; x < x0 + lado + 1; x++) for (let y = Math.floor(y0) - 1; y < y0 + lado + 1; y++) { // detalles
      const z = this.azar(x, y); if (z > .22) continue;
      const i = Math.max(0, (y + r) / this.C | 0) * S.N + Math.max(0, (x + r) / this.C | 0), a = x + z * 4, b = y + this.azar(y, x);
      if (S.mojado[i]) continue;
      if (Arte.hojas.mapa) {
        if (S.campos.prado[i] > 130) { if (z < .02) Arte.pinta(g, z < .01 ? 'flor0' : 'flor1', a, b, .62); else if (z < .13) Arte.pinta(g, 'hierba', a, b, .75 + z * 3); }
        else if (z < .05) { const q = .4 + z * 9; g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(a + .05, b - q * .1, q * .55, q * .3, 0, 0, 7); g.fill(); Arte.pinta(g, 'piedra', a, b, q); }
        continue;
      }
      if (S.campos.prado[i] > 130) {
        g.strokeStyle = '#5f7f33'; g.lineWidth = .09; g.beginPath(); g.moveTo(a - .22, b - .3); g.lineTo(a, b); g.lineTo(a + .04, b - .42); g.moveTo(a, b); g.lineTo(a + .26, b - .28); g.stroke();
        if (z < .025) { g.fillStyle = z < .012 ? '#fff6dc' : '#f7c948'; g.strokeStyle = TINTA; g.lineWidth = .05; g.beginPath(); g.arc(a + .5, b - .2, .13, 0, 7); g.fill(); g.stroke(); }
      } else if (z < .07) {
        const q = .1 + z * 2; g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(a + .05, b + .06, q, q * .7, 0, 0, 7); g.fill(); g.fillStyle = '#cbbfae'; g.beginPath(); g.ellipse(a, b, q, q * .7, 0, 0, 7); g.fill(); g.strokeStyle = '#6d5c4c'; g.lineWidth = .05; g.stroke();
      }
    }
    if (foto) mancha('arbol', P.monte, '#3a5a2c', '#7ea055');
    if (foto && !lejos) { const p = this.contorno(S, 'prado', x0, y0, lado); g.save(); g.clip(p, 'evenodd'); g.strokeStyle = 'rgba(120,80,30,.14)'; g.lineWidth = .12; g.beginPath(); for (let u = x0 - lado; u < x0 + lado; u += .5) { g.moveTo(u, y0); g.lineTo(u + lado, y0 + lado); } g.stroke(); g.restore(); }   // ondulado de cartón en el prado
    for (const [a, l] of m.caminos) if (a < 0 && ver(l)) { this.traza(g, [l], false); for (const [col, w] of [[TINTA, 2.3], ['#c9eef0', 2], [P.agua, 1.5]]) { g.strokeStyle = col; g.lineWidth = w; g.stroke(); } }
    for (const a of m.agua) if (a.some(l => ver(l))) { this.traza(g, a); g.fillStyle = P.agua; g.fill('evenodd'); orilla(() => g.stroke(), () => g.clip('evenodd')); }
    if (foto) { const p = this.contorno(S, 'agua', x0, y0, lado); g.fillStyle = P.agua; g.fill(p, 'evenodd'); orilla(() => g.stroke(p), () => g.clip(p, 'evenodd')); if (!lejos) { g.save(); g.clip(p, 'evenodd'); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .1; g.beginPath(); for (let v = y0; v < y0 + lado; v += .6) { g.moveTo(x0, v); g.lineTo(x0 + lado, v); } g.stroke(); g.restore(); } }
    if (!lejos) { g.lineWidth = .12; g.strokeStyle = '#d8f4f4b0'; g.beginPath(); for (let x = Math.floor(x0 / 3) * 3 - 3; x < x0 + lado + 3; x += 3) for (let y = Math.floor(y0 / 3) * 3 - 3; y < y0 + lado + 3; y += 3) { // ondas
      const z = this.azar(x, y), i = Math.max(0, (y + r) / this.C | 0) * S.N + Math.max(0, (x + r) / this.C | 0); if (z > .5 || !S.mojado[i] || !S.mojado[i + 3]) continue;
      const a = x + z * 2, b = y + z * 3; g.moveTo(a - .6, b); g.quadraticCurveTo(a - .3, b - .25, a, b); g.quadraticCurveTo(a + .3, b + .25, a + .6, b); } g.stroke(); }
    if (foto) {
      const p = this.contorno(S, 'tejado', x0, y0, lado, 125), t = P.tejas[0];
      g.save(); g.translate(.7, .95); g.fillStyle = SOMBRA; g.fill(p, 'evenodd'); g.restore(); g.fillStyle = this.rgb(t); g.fill(p, 'evenodd');
      if (!lejos) { g.save(); g.clip(p, 'evenodd'); g.strokeStyle = this.rgb(t, .66); g.lineWidth = .1; g.beginPath(); for (let i = Math.floor(x0 / .7) * .7; i < x0 + lado; i += .7) { g.moveTo(i, y0); g.lineTo(i, y0 + lado); } g.stroke(); g.restore(); }
      g.strokeStyle = TINTA; g.lineWidth = lejos ? .3 : .2; g.stroke(p);
    }
    const casas = S.casas.filter(([e]) => ver(e));
    for (const [e] of casas) this.sombraCasa(g, e);
    for (const [e, col] of casas) this.casa(g, e, col, lejos);
    for (const [x, y, R, col, i] of S.arboles) if (x > x0 - 6 && x < x0 + lado + 6 && y > y0 - 6 && y < y0 + lado + 6) this.arbol(g, x, y, R, col, lejos, i);
    pon(.06);
  },
  // Fondo de los combates, con las mismas piezas del mapa.
  escena(cv, w, h, d) {
    cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'), u = w / 22, H = h / u, hz = H * .34; g.setTransform(d * u, 0, 0, d * u, 0, 0); g.lineJoin = g.lineCap = 'round';
    const cielo = g.createLinearGradient(0, 0, 0, hz); cielo.addColorStop(0, '#8fd0d8'); cielo.addColorStop(1, '#fbe6b4'); g.fillStyle = cielo; g.fillRect(0, 0, 22, H);
    for (const [k, col, a] of [[2.6, '#a9bf86', .7], [1.3, '#86a85a', 1.7]]) { g.beginPath(); g.moveTo(-1, H); for (let x = -1; x <= 23; x += .5) g.lineTo(x, hz - k + Math.sin(x * .45 + a * 3) * .7 + Math.sin(x * .21 + a) * .8); g.lineTo(23, H); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = TINTA; g.lineWidth = .1; g.stroke(); }
    g.fillStyle = PALETA.prado; g.fillRect(0, hz, 22, H); g.beginPath(); g.moveTo(0, hz); g.lineTo(22, hz); g.stroke();
    for (let i = 0; i < 15; i++) this.arbol(g, i * 1.6 - .3, hz - .3 + Math.random() * .5, 1 + Math.random() * .7, PALETA.copas[Math.random() * 3 | 0]);
    this.textura(g, 0, 0, 22, H, 9);
    for (const [x, y, R] of [[15.2, H * .5 + .1, 6], [6.6, H * .93, 6.8]]) {
      g.fillStyle = '#74903c'; g.beginPath(); g.ellipse(x + .2, y + .35, R, R * .27, 0, 0, 7); g.fill(); g.strokeStyle = TINTA; g.lineWidth = .12; g.stroke();
      g.fillStyle = '#c3d97c'; g.beginPath(); g.ellipse(x, y, R, R * .27, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(x + .5, y + .1, R * .55, R * .13, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 46; i++) { const y = hz + 2 + (H - hz) * i / 46, x = Math.random() * 22; if (Math.hypot(x - 15.2, (y - H * .5) * 3.5) > 6.6 && Math.hypot(x - 6.6, (y - H * .93) * 3.5) > 7.4) this.brizna(g, x, y, Math.random(), 0); }
  },
  // Caja de cartón, de algo más de un metro para que se vea de lejos.
  caja(g, x, y, k, t, oro) {
    const b = Math.abs(Math.sin(t / 420 + x)) * .12, q = (col, ...p) => { g.beginPath(); p.forEach(([a, c], i) => i ? g.lineTo(a, c) : g.moveTo(a, c)); g.closePath(); g.fillStyle = col; g.fill(); }, o = t / 1400 % 1;
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.strokeStyle = (oro ? '#ffd84a' : '#fff4dc'); g.lineWidth = .14; g.globalAlpha = 1 - o; g.beginPath(); g.ellipse(.15, 0, .9 + o * 1.3, .4 + o * .6, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(.25, .02, 1.05, .32, 0, 0, 7); g.fill(); g.translate(0, -b); g.strokeStyle = TINTA; g.lineWidth = .1;
    if (Arte.pinta(g, oro ? 'oro' : 'caja', .07, .06, 1.8)) return g.restore();
    q((oro ? '#ffc928' : '#d39a5b'), [-.75, -.95], [.4, -.95], [.4, 0], [-.75, 0]); g.stroke(); q((oro ? '#d18e12' : '#a8703a'), [.4, -.95], [.9, -1.28], [.9, -.35], [.4, 0]); g.stroke(); q((oro ? '#ffe58a' : '#e9bb80'), [-.75, -.95], [-.25, -1.28], [.9, -1.28], [.4, -.95]); g.stroke();
    q((oro ? '#e0533a' : '#f6e3b8'), [-.28, -.95], [.22, -1.28], [.44, -1.28], [-.06, -.95]); q((oro ? '#e0533a' : '#f6e3b8'), [-.28, -.95], [-.06, -.95], [-.06, -.6], [-.28, -.6]); g.strokeStyle = (oro ? '#9a6208' : '#8a5628'); g.beginPath(); g.moveTo(-.6, -.2); g.lineTo(-.3, -.2); g.stroke(); g.restore();
  },
  brizna(g, x, y, z, w) {
    if (Arte.pinta(g, 'mata', x, y, .9 + z * .5)) return;
    const h = .85 + z * .35;
    g.beginPath(); g.moveTo(x - .42, y); g.quadraticCurveTo(x - .32, y - .5, x - .5 + w, y - h); g.quadraticCurveTo(x - .12, y - .7, x - .1, y - .42); g.quadraticCurveTo(x - .06, y - .9, x + .04 + w, y - h - .35); g.quadraticCurveTo(x + .16, y - .8, x + .14, y - .42); g.quadraticCurveTo(x + .24, y - .7, x + .52 + w, y - h + .08); g.quadraticCurveTo(x + .34, y - .4, x + .42, y); g.closePath();
    g.fillStyle = z > .66 ? '#4d8a34' : z > .33 ? '#64a03a' : '#7fb846'; g.fill(); g.strokeStyle = '#27421f'; g.lineWidth = .06; g.stroke();
  },
  dibuja(c, S, cam, vx, vy) {
    const r = S.r, T = this.T;
    c.drawImage(S.todo, -r, -r, 2 * r, 2 * r);
    if (cam.z < 9) return;
    const n = Math.ceil(2 * r / T), f = v => Math.max(0, Math.min(n - 1, Math.floor((v + r) / T))), faltan = [];
    for (let j = f(cam.y - vy); j <= f(cam.y + vy); j++) for (let i = f(cam.x - vx); i <= f(cam.x + vx); i++) {
      const k = j * 100 + i, t = S.trozos.get(k), x = i * T - r, y = j * T - r;
      if (t) { S.trozos.delete(k); S.trozos.set(k, t); c.drawImage(t, x, y, T, T); } else faltan.push([Math.hypot(x + T / 2 - cam.x, y + T / 2 - cam.y), k, x, y]);
    }
    if (!faltan.length) return;
    const [, k, x, y] = faltan.sort((a, b) => a[0] - b[0])[0]; // uno por fotograma
    let cv;
    if (S.trozos.size > 27) { const v = S.trozos.keys().next().value; cv = S.trozos.get(v); S.trozos.delete(v); } // recicla el más antiguo
    else { cv = document.createElement('canvas'); cv.width = cv.height = Math.round(T * S.res); }
    this.trozo(S, cv, x, y, T, cv.width / T); S.trozos.set(k, cv);
  },
};
