'use strict';
// Dibuja el mapa en bloques de cartulina: clasifica la foto (árbol, prado, piedra, tejado, agua), la junta con OpenStreetMap
// y levanta una maqueta por casillas de 1 m. Cada escalón enseña su costado de cartón ondulado y el canto claro del papel.
// Se pinta por trozos, a la resolución de la pantalla. La luz viene siempre de arriba a la izquierda.
const TINTA = '#2b1b17', SOMBRA = '#3a22183d';
const PALETA = {
  // cartulinas de cada terreno: tres tonos que se reparten a parches
  agua: [[74, 176, 226], [88, 187, 234], [64, 166, 218]], tierra: [[230, 184, 118], [222, 174, 106], [238, 197, 136]], senda: [[247, 224, 170], [241, 212, 150], [251, 233, 190]],
  asfalto: [[196, 190, 194], [187, 181, 187], [205, 199, 202]], piedra: [[222, 213, 198], [213, 203, 187], [230, 222, 208]], prado: [[142, 205, 76], [131, 196, 67], [154, 214, 88]], monte: [[84, 164, 72], [75, 153, 66], [94, 174, 80]],
  copas: [[72, 150, 66], [130, 186, 66], [51, 140, 116], [226, 146, 56]], tejas: [[238, 106, 78], [222, 164, 104], [246, 190, 78]], papel: '#fff3d6', pared: '#fbe9c6',
};
// terrenos por número, con la altura de cada uno en escalones
const SUELOS = ['agua', 'tierra', 'senda', 'asfalto', 'piedra', 'prado', 'monte'], ALTO = [0, 1, 1, 1, 2, 2, 3], ESCALON = .42, MURO = 1.5;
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
      }
    }
    for (const q in F) S.campos[q] = this.suaviza(this.suaviza(F[q], N), N);
    if (px) this.planta(S, osm);
    for (const e of m.edif) { // color del tejado, según la foto
      let col = PALETA.tejas[0];
      if (px) { const q = this.color(S, this.centro(e)), d = Math.max(...q) - Math.min(...q); col = PALETA.tejas[q[0] > q[1] * 1.2 ? 0 : d < 50 ? 1 : 2]; }
      S.casas.push([e, col]);
    }
    this.casillas(S, osm); this.tejados(S);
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
      S.arboles.push([p[0], p[1], R, PALETA.copas[seco ? 3 : z * 3 | 0], seco ? 3 : z * 3 | 0]);
    }
    S.arboles.sort((a, b) => a[1] - b[1]);
  },
  // Terreno por casillas de 1 m: gana el tipo que más ocupa, y se quitan las casillas sueltas.
  casillas(S, osm) {
    const { N, m, r } = S, M = S.M = N >> 1, k = document.createElement('canvas'); k.width = k.height = M; const g = k.getContext('2d', { willReadFrequently: true }), F = S.campos;
    g.setTransform(1, 0, 0, 1, M / 2, M / 2); g.lineCap = g.lineJoin = 'round'; for (const grande of [0, 1]) for (const [a, l] of m.caminos) if (a > 0 && +(a > 3) === grande) { this.traza(g, [l], false); g.strokeStyle = grande ? '#0f0' : '#f00'; g.lineWidth = Math.max(1.5, a * .8); g.stroke(); }
    const via = g.getImageData(0, 0, M, M).data; let T = new Uint8Array(M * M); g.clearRect(-M, -M, 2 * M, 2 * M); if (m.verde) { g.fillStyle = '#f00'; this.traza(g, m.verde); g.fill(); } const verde = g.getImageData(0, 0, M, M).data;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const q = j * M + i, p = j * 2 * N + i * 2, suma = f => f[p] + f[p + 1] + f[p + N] + f[p + N + 1], agua = osm[p * 4 + 2] + osm[(p + 1) * 4 + 2] + osm[(p + N) * 4 + 2] + osm[(p + N + 1) * 4 + 2];
      T[q] = agua > 440 || suma(F.agua) > 460 ? 0 : via[q * 4 + 3] > 110 ? via[q * 4 + 1] > via[q * 4] ? 3 : 2 : suma(F.arbol) > 470 ? 6 : suma(F.prado) > 440 || verde[q * 4 + 3] > 127 ? 5 : suma(F.piedra) > 470 ? 4 : !S.foto && !m.verde && this.ruido(i, j) > .42 ? 5 : 1;
    }
    for (let v = 0; v < 2; v++) { const b = T.slice(); for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const q = j * M + i, t = T[q], n = [T[q - 1], T[q + 1], T[q - M], T[q + M]]; if (t === 2 || t === 3) continue; if (n.filter(x => x === t).length < 2) { const o = n.find((x, a) => n.indexOf(x) !== a); if (o !== undefined && (o !== 2 && o !== 3)) b[q] = o; } } T = b; }
    S.tipo = T; S.luz = new Float32Array(M * M).fill(1); // la foto solo aclara u oscurece un poco cada casilla
    if (S.px) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const p = (j * 2 * N + i * 2) * 4; S.luz[j * M + i] = .95 + Math.min(1, (S.px[p] + 2 * S.px[p + 1] + S.px[p + 2]) / 800) * .1; }
  },
  ruido(i, j) { const f = (a, b) => this.azar(a, b), s = 9, x = i / s, y = j / s, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (f(a, b) * (1 - u) + f(a + 1, b) * u) * (1 - v) + (f(a, b + 1) * (1 - u) + f(a + 1, b + 1) * u) * v; },
  // Tejados por casillas de medio metro. S.piso: 0 fuera; si no, cuánto se mete cada casilla en el tejado (los pisos suben hacia el centro).
  tejados(S) {
    const { N, r } = S, C = this.C, D = S.piso = new Uint8Array(N * N), Q = S.quien = new Uint16Array(N * N);
    S.casas.forEach(([e], k) => { const x = e.map(p => p[0]), y = e.map(p => p[1]), f = v => Math.max(1, Math.min(N - 2, Math.floor((v + r) / C))); for (let j = f(Math.min(...y)); j <= f(Math.max(...y)); j++) for (let i = f(Math.min(...x)); i <= f(Math.max(...x)); i++) if (dentro([(i + .5) * C - r, (j + .5) * C - r], e)) { D[j * N + i] = 99; Q[j * N + i] = k + 1; } });
    const v = new Uint8Array(N * N); // los que solo salen en la foto: manchas de más de 20 m², que si no son coches
    for (let q = 0; q < N * N; q++) { if (v[q] || D[q] || S.campos.tejado[q] < 125) continue; const l = [q]; v[q] = 1; for (let k = 0; k < l.length; k++) for (const d of [1, -1, N, -N]) { const o = l[k] + d; if (o > 0 && o < N * N && !v[o] && !D[o] && S.campos.tejado[o] >= 125) { v[o] = 1; l.push(o); } } if (l.length > 80) for (const o of l) D[o] = 99; }
    for (let q = N + 1; q < N * N; q++) if (D[q]) D[q] = Math.min(D[q], D[q - 1] + 1, D[q - N] + 1, D[q - N - 1] + 1);
    for (let q = N * N - N - 2; q >= 0; q--) if (D[q]) D[q] = Math.min(D[q], D[q + 1] + 1, D[q + N] + 1, D[q + N + 1] + 1);
  },
  /* ---------- Piezas ---------- */
  // Fibra del papel en mosaico (la baldosa repite sin costuras).
  pincel() {
    if (this._p) return this._p;
    const n = 256, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d'); g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const x = this.azar(i, 1) * n, y = this.azar(i, 2) * n, a = this.azar(i, 3) * 6.28, l = this.azar(i, 4) ** 3 * 9;
      g.strokeStyle = this.azar(i, 5) < .55 ? '#fffaf0' : '#8a5a36'; g.globalAlpha = .04 + this.azar(i, 6) * .12; g.lineWidth = .8 + this.azar(i, 7);
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx < -9 || x + dx > n + 9 || y + dy < -9 || y + dy > n + 9) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l + .1); g.stroke(); }
    }
    return this._p = k;
  },
  // Costado de cartón ondulado: dos tapas claras y la onda en medio. Una baldosa por color de cartón.
  onda(g, alto, x, y) {
    if (!this._o) { const k = this._o = document.createElement('canvas'), q = k.getContext('2d'); k.width = 96; k.height = 64; q.fillStyle = '#9a6236'; q.fillRect(0, 0, 96, 64); q.lineJoin = 'round'; const z = d => { q.beginPath(); for (let i = -1; i < 4; i++) { q.lineTo(i * 48 - 24 + 24, 52 + d); q.lineTo(i * 48 + 24, 14 + d); } q.stroke(); };
      q.strokeStyle = '#6f4322'; q.lineWidth = 9; z(4); q.strokeStyle = '#f0c892'; q.lineWidth = 7; z(0); q.fillStyle = '#e2b27a'; q.fillRect(0, 0, 96, 7); q.fillRect(0, 56, 96, 8); }
    const p = g.createPattern(this._o, 'repeat'); p.setTransform(new DOMMatrix().translate(x, y).scale(alto / 64)); return p;
  },
  textura(g, x, y, w, h, metros) { const p = g.createPattern(this.pincel(), 'repeat'); p.setTransform(new DOMMatrix().scale(metros / 256)); g.fillStyle = p; g.fillRect(x, y, w, h); },
  arbol(g, x, y, R, col, lejos, i = Math.max(0, PALETA.copas.indexOf(col))) { // i: cuál de los cuatro dibujos
    g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(x + R * .34, y + R * .5, R * .98, R * .8, 0, 0, 7); g.fill();
    if (Arte.pinta(g, 'arbol' + i, x, y, R * 2.3, .5, .5)) return;
    for (const [k, l] of [[1, .8], [.72, 1], [.42, 1.2]]) { const a = R * k * .9, o = R * (1 - k) * .5; g.fillStyle = PALETA.papel; g.fillRect(x - a, y - a - o, 2 * a, 2 * a); g.fillStyle = this.rgb(col, l); g.fillRect(x - a + .06, y - a - o + .06, 2 * a - .12, 2 * a - .12); }
  },
  // Tejados y paredes de la ventana, por casillas: cada piso del tejado es una plancha de cartulina con su canto.
  casas(g, S, x0, y0, lado, lejos) {
    const { N, r, piso: D, quien: Q } = S, C = this.C, f = v => Math.max(1, Math.min(N - 2, Math.floor((v + r) / C))), i0 = f(x0 - 3), i1 = f(x0 + lado + 1), j0 = f(y0 - 4), j1 = f(y0 + lado + 1), nivel = q => D[q] ? 1 + Math.min(3, (D[q] - 1) / 2 | 0) : 0, e = .02;
    const sombra = new Path2D(); let hay = false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (D[j * N + i]) { hay = true; sombra.rect(i * C - r + .9, j * C - r + MURO + .5, C + e, C + e); sombra.rect(i * C - r + .9, j * C - r + .8, C + e, C + e); } if (!hay) return;
    g.fillStyle = SOMBRA; g.fill(sombra);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // paredes: cuelgan hacia el sur
      const q = j * N + i; if (!D[q] || D[q + N]) continue; const x = i * C - r, y = (j + 1) * C - r; g.fillStyle = PALETA.pared; g.fillRect(x, y, C + e, MURO); if (lejos) continue;
      if ((i & 3) === 1 || (i & 3) === 2) { const a = (i & 3) === 1; g.fillStyle = '#8a5a34'; g.fillRect(x + (a ? .06 : 0), y + .3, C - .06 + e, .74); g.fillStyle = '#5fb4dc'; g.fillRect(x + (a ? .15 : 0), y + .39, C - .15 + e, .56); g.fillStyle = '#bfe6f4'; if (a) g.fillRect(x + .15, y + .39, .16, .3); }
      g.fillStyle = this.onda(g, .3, 0, y + MURO - .3); g.fillRect(x, y + MURO - .3, C + e, .3); g.fillStyle = '#5a2f1a38'; g.fillRect(x, y, C + e, .2);
      g.fillStyle = '#fffaf0'; if (!D[q - 1]) g.fillRect(x, y, .07, MURO); if (!D[q + 1]) g.fillRect(x + C - .07, y, .07, MURO);
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * N + i; if (!D[q]) continue; const n = nivel(q), x = i * C - r, y = j * C - r, col = Q[q] ? S.casas[Q[q] - 1][1] : PALETA.tejas[0], no = nivel(q - N), so = nivel(q + N), oe = nivel(q - 1), es = nivel(q + 1);
      g.fillStyle = this.rgb(col, .87 + n * .07 + (this.azar(i >> 1, j) - .5) * .06); g.fillRect(x, y, C + e, C + e); if (lejos) continue;
      if (no > n) { g.fillStyle = this.onda(g, .24, 0, y); g.fillRect(x, y, C + e, .24); g.fillStyle = '#5a2f1a30'; g.fillRect(x, y + .24, C + e, .12); } if (oe > n) { g.fillStyle = '#5a2f1a30'; g.fillRect(x, y, .16, C); }
      g.fillStyle = PALETA.papel; if (so < n) g.fillRect(x, y + C - .07, C + e, .07); if (no < n) g.fillRect(x, y, C + e, .05); if (oe < n) g.fillRect(x, y, .06, C + e); if (es < n) g.fillRect(x + C - .06, y, .06, C + e);
    }
  },
  trozo(S, cv, x0, y0, lado, esc) {
    const g = cv.getContext('2d'), { r, M, tipo: T, luz } = S, lejos = esc < 8, e = 1.2 / esc, f = v => Math.max(0, Math.min(M - 1, Math.floor(v + r))), i0 = f(x0 - 1), i1 = f(x0 + lado + 1), j0 = f(y0 - 1), j1 = f(y0 + lado + 1), t = (i, j) => T[Math.max(0, Math.min(M - 1, j)) * M + Math.max(0, Math.min(M - 1, i))];
    g.setTransform(esc, 0, 0, esc, -x0 * esc, -y0 * esc); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high'; g.fillStyle = this.rgb(PALETA.tierra[0]); g.fillRect(x0, y0, lado, lado);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // cartulinas
      const q = T[j * M + i], a = this.azar((i + (j >> 1) % 2) >> 1, (j >> 1) + q * 7); g.fillStyle = this.rgb(PALETA[SUELOS[q]][a < .5 ? 0 : a < .76 ? 1 : 2], luz[j * M + i] * (.985 + this.azar(i, j) * .03)); g.fillRect(i - r, j - r, 1 + e, 1 + e);
    }
    if (!lejos) { g.fillStyle = '#5a34180f'; for (let i = i0; i <= i1; i++) g.fillRect(i - r, y0, .035, lado); for (let j = j0; j <= j1; j++) g.fillRect(x0, j - r, lado, .035); }
    const S1 = new Path2D(), S2 = new Path2D(), W = lejos ? .16 : .085; // sombras del escalón: pegada y suave
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const h = ALTO[t(i, j)], n = ALTO[t(i, j - 1)] - h, o = ALTO[t(i - 1, j)] - h, no = ALTO[t(i - 1, j - 1)] - h, x = i - r, y = j - r, b = Math.max(0, n) * ESCALON;
      if (n > 0) { S1.rect(x, y + b, 1, .1); S2.rect(x, y + b, 1, .3); } if (o > 0) { S1.rect(x, y + b, .1, 1 - b); S2.rect(x, y + b, .16 + .14 * o, 1 - b); } else if (no > 0 && n <= 0) S2.rect(x, y, .28, no * ESCALON + .2);
    }
    g.fillStyle = '#4a26142b'; g.fill(S1); g.fill(S2);
    if (!lejos) this.detalles(g, S, x0, y0, lado);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // costados y cantos de papel
      const q = t(i, j), h = ALTO[q], N = t(i, j - 1), u = ALTO[N] - h, x = i - r, y = j - r;
      if (u > 0) { for (let k = 0; k < u; k++) { g.fillStyle = lejos ? '#b98250' : this.onda(g, ESCALON, 0, y + k * ESCALON); g.fillRect(x, y + k * ESCALON, 1 + e, ESCALON); } }
      const v = q === 2 || q === 3, b = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, c]) => { const w = t(i + a, j + c); return ALTO[w] < h || v && w !== q && ALTO[w] === h; }), l = v ? W * 2.2 : W; g.fillStyle = PALETA.papel;
      if (b[0]) g.fillRect(x, y, 1 + e, l); if (b[1]) g.fillRect(x, y + 1 - l, 1 + e, l); if (b[2]) g.fillRect(x, y, l, 1 + e); if (b[3]) g.fillRect(x + 1 - l, y, l, 1 + e);
    }
    this.textura(g, x0, y0, lado, lado, lejos ? 60 : 6);
    this.casas(g, S, x0, y0, lado, lejos);
    for (const [x, y, R, col, i] of S.arboles) if (x > x0 - 7 && x < x0 + lado + 7 && y > y0 - 7 && y < y0 + lado + 7) this.arbol(g, x, y, R, col, lejos, i);
  },
  // Lo pequeño: hierba y flores en el prado, piedras en la tierra y rizos de papel en el agua.
  detalles(g, S, x0, y0, lado) {
    const { M, r, tipo: T } = S, f = v => Math.max(1, Math.min(M - 2, Math.floor(v + r)));
    for (let j = f(y0 - 1); j <= f(y0 + lado + 1); j++) for (let i = f(x0 - 1); i <= f(x0 + lado + 1); i++) {
      const z = this.azar(i, j), q = j * M + i, t = T[q]; if (z > .16 || T[q - M] !== t || T[q - 1] !== t || T[q + 1] !== t) continue; const x = i - r + .5, y = j - r + .85;
      if (t === 5) { if (z < .022) Arte.pinta(g, z < .011 ? 'flor0' : 'flor1', x, y, .55); else if (z < .11) Arte.pinta(g, 'hierba', x, y, .7 + z * 2.5); }
      else if ((t === 1 || t === 4) && z < .035) { g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(x + .1, y - .06, .42, .2, 0, 0, 7); g.fill(); Arte.pinta(g, 'piedra', x, y, .6 + z * 9); }
      else if (t === 0) { g.fillStyle = '#d6f1fb'; const a = x - .5, b = y - .5; g.fillRect(a, b, .55, .11); g.fillRect(a + .45, b - .11, .4, .11); g.fillRect(a + .8, b, .3, .11); }
    }
  },
  // Fondo de los combates, con las mismas piezas del mapa.
  escena(cv, w, h, d) {
    cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'), u = w / 22, H = h / u, hz = Math.round(H * .34); g.setTransform(d * u, 0, 0, d * u, 0, 0); g.lineJoin = g.lineCap = 'round'; const e = .03, P = PALETA, tono = (l, i, j, k = 1) => { const a = this.azar(i + 3, j + 5); return this.rgb(l[a < .5 ? 0 : a < .76 ? 1 : 2], k); };
    g.fillStyle = '#7cc6ea'; g.fillRect(0, 0, 22, H);
    for (const [x, y, k] of [[3.6, hz - 4.6, 1], [17.5, hz - 6.4, 1.25], [11, hz - 8.6, .7]]) for (const [o, col] of [[.16, '#3a6a8a30'], [0, '#fff6e4']]) { g.fillStyle = col; for (const [a, b, l, m] of [[-2.6, 0, 5.2, 1], [-1.8, -.8, 3.4, 1], [-.8, -1.5, 1.7, 1]]) g.fillRect(x + a * k + o, y + b * k + o * 1.5, l * k, m * k); } // nubes recortadas
    for (const [alto, l, a] of [[3.4, [[150, 206, 160], [150, 206, 160], [150, 206, 160]], .7], [1.8, P.monte, 1.7]]) for (let x = 0; x < 22; x++) { const y = hz - Math.round((alto + Math.sin(x * .45 + a * 3) * 1 + Math.sin(x * .21 + a) * .9) * 2) / 2; g.fillStyle = tono(l, x, 1); g.fillRect(x, y, 1 + e, H); g.fillStyle = P.papel; g.fillRect(x, y, 1 + e, .09); } // montes a escalones
    for (let i = 0; i < 12; i++) this.arbol(g, i * 2 + this.azar(i, 2) * .8 - .4, hz - .9, 1.1 + this.azar(i, 4) * .7, P.copas[this.azar(i, 7) * 3.4 | 0]);
    for (let y = hz; y < H; y++) for (let x = 0; x < 22; x++) { g.fillStyle = tono(P.prado, x >> 1, y >> 1); g.fillRect(x, y, 1 + e, 1 + e); }
    g.fillStyle = P.papel; g.fillRect(0, hz, 22, .1); g.fillStyle = '#5a34180f'; for (let x = 0; x < 22; x++) g.fillRect(x, hz, .04, H); for (let y = hz; y < H; y++) g.fillRect(0, y, 22, .04);
    for (let i = 0; i < 9; i++) { const x = Math.floor(this.azar(i, 21) * 21), y = hz + 1 + Math.floor(this.azar(i, 22) * (H - hz - 2)); g.fillStyle = SOMBRA; g.fillRect(x + .2, y + .3, 2, 1.4); g.fillStyle = this.onda(g, .5, 0, y + .9); g.fillRect(x, y + .9, 2, .5); g.fillStyle = tono(P.prado, i, 3, 1.05); g.fillRect(x, y, 2, .9); g.strokeStyle = P.papel; g.lineWidth = .08; g.strokeRect(x + .04, y + .04, 1.92, .86); } // bloques sueltos
    this.textura(g, 0, 0, 22, H, 7);
    for (const [x, y, R] of [[15.2, H * .5 + .1, 6], [6.6, H * .93, 6.8]]) { // peanas: dos planchas redondas a escalones
      const plancha = (R, y, alto, col) => { const A = .5, n = Math.ceil(R / A), k = i => Math.round(Math.sqrt(Math.max(0, 1 - ((i + .5) * A / R) ** 2)) * R * .27 / .25) * .25, sitio = v => { for (let i = -n; i < n; i++) if (k(i) > 0) v(x + i * A, k(i), k(i - 1), k(i + 1), i); };
        g.fillStyle = SOMBRA; sitio((a, b) => g.fillRect(a + .5, y - b + alto + .3, A, 2 * b)); sitio((a, b) => { g.fillStyle = this.onda(g, alto, 0, y + b); g.fillRect(a, y + b, A + e, alto); });
        sitio((a, b, c, f, i) => { g.fillStyle = tono(col, i >> 1, 9); g.fillRect(a, y - b, A + e, 2 * b); }); g.fillStyle = P.papel; sitio((a, b, c, f) => { g.fillRect(a, y - b, A + e, .08); g.fillRect(a, y + b - .1, A + e, .1); if (c < b) for (const v of [-b, c]) g.fillRect(a, y + v, .08, b - c); if (f < b) for (const v of [-b, f]) g.fillRect(a + A - .08, y + v, .08, b - f); }); };
      plancha(R, y + .5, .55, P.senda); plancha(R * .84, y, .5, P.prado); g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(x + .4, y + .1, R * .5, R * .12, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 26; i++) { const y = hz + 1.6 + (H - hz) * i / 26, x = this.azar(i, 31) * 22; if (Math.hypot(x - 15.2, (y - H * .5) * 3.2) > 7.4 && Math.hypot(x - 6.6, (y - H * .93) * 3.2) > 8.2) i % 5 ? this.brizna(g, x, y, this.azar(i, 32), 0) : Arte.pinta(g, 'flor' + i % 2, x, y, .7); }
  },
  // Caja de cartón, de algo más de un metro para que se vea de lejos.
  caja(g, x, y, k, t, oro) {
    const b = Math.abs(Math.sin(t / 420 + x)) * .12, q = (col, ...p) => { g.beginPath(); p.forEach(([a, c], i) => i ? g.lineTo(a, c) : g.moveTo(a, c)); g.closePath(); g.fillStyle = col; g.fill(); }, o = t / 1400 % 1;
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.strokeStyle = (oro ? '#ffd84a' : '#fff4dc'); g.lineWidth = .14; g.globalAlpha = 1 - o; g.beginPath(); g.ellipse(.15, 0, .9 + o * 1.3, .4 + o * .6, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = SOMBRA; g.beginPath(); g.ellipse(.25, .02, 1.05, .32, 0, 0, 7); g.fill(); g.translate(0, -b); g.strokeStyle = '#8a5a34'; g.lineWidth = .1;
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
