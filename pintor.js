'use strict';
// Dibuja el mapa por encima de la foto: la clasifica (árbol, prado, piedra, tejado, agua) y la repinta
// con contornos suaves. Se pinta por trozos, a la resolución de la pantalla, y la foto queda insinuada.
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
    S.suelo = this.mezcla([222, 193, 140], t, .45);
    if (px) this.planta(S, osm);
    for (const e of m.edif) { // color del tejado, según la foto
      let col = [201, 112, 72];
      if (px) { const q = this.color(S, this.centro(e)), d = Math.max(...q) - Math.min(...q); col = this.mezcla(q[0] > q[1] * 1.2 ? [207, 108, 66] : d < 50 ? [176, 164, 152] : [196, 148, 104], q, .35); }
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
      S.arboles.push([p[0], p[1], R, this.mezcla(seco ? [168, 122, 58] : z < .5 ? [74, 124, 62] : [92, 140, 66], f, .3)]);
    }
    S.arboles.sort((a, b) => a[1] - b[1]);
  },
  // Contornos de un campo en una ventana: marching squares, enlazado y curvas por los puntos medios.
  contorno(g, S, campo, x0, y0, lado, u = 110) {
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
    g.beginPath();
    const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    while (sig.size) {
      const l = []; let k = sig.keys().next().value;
      while (sig.has(k)) { l.push(pt.get(k)); const q = sig.get(k); sig.delete(k); k = q; }
      if (l.length < (campo === 'tejado' ? 40 : 9)) continue; // motas sueltas; en tejados, también coches
      g.moveTo(...m(l.at(-1), l[0]));
      l.forEach((p, i) => g.quadraticCurveTo(...p, ...m(p, l[(i + 1) % l.length]))); g.closePath();
    }
  },
  trozo(S, cv, x0, y0, lado, esc) {
    const g = cv.getContext('2d'), { m, r, foto } = S, INK = '#35211a', lejos = esc < 8;
    const ver = (l, e = 6) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of l) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return b > x0 - e && a < x0 + lado + e && d > y0 - e && c < y0 + lado + e; };
    const pon = o => { if (foto) { g.globalAlpha = o; g.drawImage(foto, -r, -r, 2 * r, 2 * r); g.globalAlpha = 1; } };
    const mancha = (campo, col, linea, w, u) => { this.contorno(g, S, campo, x0, y0, lado, u); g.fillStyle = col; g.fill('evenodd'); g.strokeStyle = linea; g.lineWidth = w; g.stroke(); };
    g.setTransform(esc, 0, 0, esc, -x0 * esc, -y0 * esc); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    g.fillStyle = this.rgb(S.suelo); g.fillRect(x0, y0, lado, lado);
    if (foto) { mancha('piedra', '#d9d0c0', '#b8aa94', .16); mancha('prado', '#a3bd62', '#84a04a', .18); }
    for (const borde of [1, 0]) for (const [a, l] of m.caminos) if (a > 0 && ver(l, 10)) { this.traza(g, [l], false); g.strokeStyle = a > 3 ? (borde ? '#978c7e' : '#c4bbad') : borde ? '#b99561' : '#ecd5a4'; g.lineWidth = a * .8 + (borde ? .5 : 0); g.stroke(); }
    pon(.3);
    if (foto) {
      if (!lejos) for (let x = Math.floor(x0); x < x0 + lado; x++) for (let y = Math.floor(y0); y < y0 + lado; y++) { // briznas y piedrecitas
        const z = this.azar(x, y); if (z > .2) continue;
        const i = ((y + r) / this.C | 0) * S.N + ((x + r) / this.C | 0), a = x + z * 5, b = y + this.azar(y, x);
        if (S.campos.prado[i] > 130) { g.strokeStyle = '#6f8f3d'; g.lineWidth = .09; g.beginPath(); g.moveTo(a - .2, b - .3); g.lineTo(a, b); g.lineTo(a + .22, b - .35); g.stroke(); }
        else if (z < .08) { g.fillStyle = '#7d654733'; g.beginPath(); g.ellipse(a, b, .16, .1, 0, 0, 7); g.fill(); }
      }
      mancha('arbol', '#6b8c4a', '#4d6d38', .2);
    }
    for (const [a, l] of m.caminos) if (a < 0 && ver(l)) { this.traza(g, [l], false); g.strokeStyle = '#3d8794'; g.lineWidth = 2.2; g.stroke(); g.strokeStyle = '#6cc0cb'; g.lineWidth = 1.7; g.stroke(); }
    for (const a of m.agua) if (a.some(l => ver(l))) { this.traza(g, a); g.fillStyle = '#6cc0cb'; g.fill('evenodd'); g.strokeStyle = '#3d8794'; g.lineWidth = .35; g.stroke(); }
    if (foto) {
      mancha('agua', '#6cc0cb', '#3d8794', .25);
      g.save(); g.translate(.5, .7); this.contorno(g, S, 'tejado', x0 - 1, y0 - 1, lado + 2, 125); g.fillStyle = '#35211a4d'; g.fill('evenodd'); g.restore();
      mancha('tejado', '#cf7449', INK, .22, 125);
    }
    const casas = S.casas.filter(([e]) => ver(e));
    for (const [e] of casas) { g.save(); g.translate(.7, 1.1); this.traza(g, [e]); g.fillStyle = '#35211a55'; g.fill(); g.restore(); }
    for (const [e, col] of casas) {
      this.traza(g, [e]); g.fillStyle = this.rgb(col); g.fill();
      if (!lejos) { // hileras de tejas, paralelas a la fachada más larga
        let L = 0, ang = 0; e.forEach((p, i) => { const q = e[(i + 1) % e.length], d = dist(p, q); if (d > L) { L = d; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
        const o = this.centro(e), R = Math.max(...e.map(p => dist(p, o))) + 1;
        g.save(); g.clip(); g.translate(...o); g.rotate(ang); g.fillStyle = '#ffffff1f'; g.fillRect(-R, -R, 2 * R, R);
        g.strokeStyle = this.rgb(col, .82); g.lineWidth = .13; g.beginPath(); for (let i = -R; i < R; i += .75) { g.moveTo(i, -R); g.lineTo(i, R); } g.stroke(); g.restore();
      }
      this.traza(g, [e]); g.strokeStyle = INK; g.lineWidth = .28; g.stroke();
    }
    for (const [x, y, R, col] of S.arboles) if (x > x0 - 6 && x < x0 + lado + 6 && y > y0 - 6 && y < y0 + lado + 6) {
      g.fillStyle = '#26331d55'; g.beginPath(); g.ellipse(x + R * .2, y + R * .35, R, R * .9, 0, 0, 7); g.fill();
      g.beginPath();
      if (lejos) g.arc(x, y, R, 0, 7);
      else { // copa ondulada
        const n = 7 + (R | 0), f = x + y, q = (i, k) => [x + Math.cos(f + i / n * 6.2832) * R * k, y + Math.sin(f + i / n * 6.2832) * R * k];
        g.moveTo(...q(0, .9)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...q(i + .5, 1.22), ...q(i + 1, .9)); g.closePath();
      }
      g.fillStyle = this.rgb(col); g.fill(); g.strokeStyle = this.rgb(col, .5); g.lineWidth = .16; g.stroke();
      g.fillStyle = this.rgb(col, 1.2); g.beginPath(); g.ellipse(x - R * .25, y - R * .3, R * .5, R * .42, 0, 0, 7); g.fill();
    }
    pon(.1);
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
