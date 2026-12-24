'use strict';
// Generador de mapas: foto aérea del IGN (PNOA) retocada + edificios, caminos y agua de OpenStreetMap.
// Todo en metros, norte arriba, (0,0) = origen [lat, lon] del mapa.
const M = 111320;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function dentro([x, y], pol) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [a, b] = pol[i], [c, e] = pol[j];
    if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) d = !d;
  }
  return d;
}
function cerca(p, l, cerrado) { // punto de la línea más próximo
  let m = l[0], md = 1e9;
  for (let i = 0; i < l.length - (cerrado ? 0 : 1); i++) {
    const a = l[i], b = l[(i + 1) % l.length], ux = b[0] - a[0], uy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
    const q = [a[0] + t * ux, a[1] + t * uy], d = dist(p, q);
    if (d < md) md = d, m = q;
  }
  return m;
}
const borde = (p, pol) => cerca(p, pol, true);
const area = l => Math.abs(l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const circulo = r => Array.from({ length: 64 }, (_, i) => [Math.cos(i / 32 * Math.PI) * r, Math.sin(i / 32 * Math.PI) * r]);
const enAgua = (p, agua) => agua.some(anillos => anillos.reduce((d, a) => d !== dentro(p, a), false));

const Mapas = {
  /* ---------- Foto ---------- */
  url([la, lo], r, px) {
    const d = r / M, e = d / Math.cos(la * Math.PI / 180);
    return `https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX=${la - d},${lo - e},${la + d},${lo + e}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
  },
  async baja(url, tipo, ms = 30000) {
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
        if (!r.ok) throw Error(r.status);
        return await r[tipo]();
      } catch (e) { if (i === 1) throw e; }
    }
  },
  // Filtro de Kuwahara: cada píxel toma el color del cuarto vecino más uniforme. Quita ruido y deja bordes, como un pincel.
  async pinta(img, avance) {
    const W = img.width, cv = document.createElement('canvas'); cv.width = cv.height = W;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const src = g.getImageData(0, 0, W, W).data, sal = g.createImageData(W, W), out = sal.data;
    let min = 255, max = 0;
    for (let i = 0; i < src.length; i += 404) { min = Math.min(min, src[i + 1]); max = Math.max(max, src[i + 1]); }
    if (max - min < 12) return null; // imagen lisa: sin cobertura
    const R = 2, B = 200, L = B + 2 * R + 1, S = [0, 1, 2, 3].map(() => new Float64Array(L * L)), n = (R + 1) ** 2;
    const lim = v => v < 0 ? 0 : v >= W ? W - 1 : v;
    for (let by = 0; by < W; by += B) {
      for (let bx = 0; bx < W; bx += B) {
        for (let y = 1; y < L; y++) { // sumas acumuladas del bloque
          let a = 0, b = 0, c = 0, d = 0;
          for (let x = 1; x < L; x++) {
            const i = (lim(by + y - 1 - R) * W + lim(bx + x - 1 - R)) * 4, r = src[i], v = src[i + 1], z = src[i + 2], l = (r + 2 * v + z) / 4, k = y * L + x;
            a += r; b += v; c += z; d += l * l;
            S[0][k] = S[0][k - L] + a; S[1][k] = S[1][k - L] + b; S[2][k] = S[2][k - L] + c; S[3][k] = S[3][k - L] + d;
          }
        }
        for (let y = 0; y < B && by + y < W; y++) for (let x = 0; x < B && bx + x < W; x++) {
          let mv = 1e12, r = 0, v = 0, z = 0;
          for (let q = 0; q < 4; q++) {
            const x0 = x + (q & 1 ? R : 0), y0 = y + (q & 2 ? R : 0), A = y0 * L + x0, D = A + R + 1, C = A + (R + 1) * L, E = C + R + 1;
            const s = t => (t[E] - t[D] - t[C] + t[A]) / n, a = s(S[0]), b = s(S[1]), c = s(S[2]), l = (a + 2 * b + c) / 4, w = s(S[3]) - l * l;
            if (w < mv) mv = w, r = a, v = b, z = c;
          }
          // Color de ilustración: más saturado, sombras cálidas, tonos ligeramente escalonados.
          const o = ((by + y) * W + bx + x) * 4; r += (src[o] - r) * .22; v += (src[o + 1] - v) * .22; z += (src[o + 2] - z) * .22; // algo de detalle original
          const l = (r + 2 * v + z) / 4, e = Math.round(l / 14) * 14, k = 1.4;
          const f = 26 + (l * .45 + e * .55) * .97;
          out[o] = f + (r - l) * k + 7; out[o + 1] = f + (v - l) * k + 3; out[o + 2] = f + (z - l) * k - 7; out[o + 3] = 255;
        }
      }
      avance?.(Math.min(1, (by + B) / W)); await new Promise(r => setTimeout(r));
    }
    g.putImageData(sal, 0, 0);
    // Suaviza al doble de tamaño, para que de cerca no se vean cuadrados.
    const s = Math.min(2, 2048 / W), f = document.createElement('canvas'); f.width = f.height = Math.round(W * s);
    const h = f.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(cv, 0, 0, f.width, f.width);
    h.globalAlpha = .25; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) h.drawImage(cv, x * s * .6, y * s * .6, f.width, f.width);
    return f;
  },

  /* ---------- OpenStreetMap (teselas vectoriales de OpenFreeMap) ---------- */
  lee(buf) { // lector mínimo de Mapbox Vector Tile
    const u = new Uint8Array(buf), txt = new TextDecoder();
    const vi = c => { let r = 0, m = 1, b; do { b = u[c.p++]; r += (b & 127) * m; m *= 128; } while (b > 127); return r; };
    const campos = (a, b, f) => { const c = { p: a }; while (c.p < b) { const k = vi(c), t = k & 7; if (t === 2) { const n = vi(c), i = c.p; c.p += n; f(k >> 3, i, i + n); } else if (t === 0) f(k >> 3, vi(c)); else { f(k >> 3, null, null, c.p); c.p += t === 1 ? 8 : 4; } } };
    const lista = (a, b) => { const c = { p: a }, l = []; while (c.p < b) l.push(vi(c)); return l; };
    const capas = {};
    campos(0, u.length, (k, a, b) => {
      if (k !== 3) return;
      const L = { keys: [], vals: [], f: [], ext: 4096 };
      campos(a, b, (k, a, b) => {
        if (k === 1) L.n = txt.decode(u.subarray(a, b));
        if (k === 3) L.keys.push(txt.decode(u.subarray(a, b)));
        if (k === 4) { let v = null; campos(a, b, (t, x, y) => v = t === 1 ? txt.decode(u.subarray(x, y)) : x); L.vals.push(v); }
        if (k === 5) L.ext = a;
        if (k === 2) L.f.push([a, b]);
      });
      if (!['building', 'transportation', 'water', 'waterway'].includes(L.n)) return;
      capas[L.n] = L.f.map(([a, b]) => {
        const o = { p: {}, t: 0, g: [] };
        campos(a, b, (k, a, b) => {
          if (k === 3) o.t = a;
          if (k === 2) { const l = lista(a, b); for (let i = 0; i < l.length; i += 2) o.p[L.keys[l[i]]] = L.vals[l[i + 1]]; }
          if (k === 4) {
            const l = lista(a, b); let x = 0, y = 0, i = 0; const z = n => (n >>> 1) ^ -(n & 1);
            while (i < l.length) { const c = l[i] & 7, n = l[i++] >> 3; if (c === 7) continue; for (let j = 0; j < n; j++) { x += z(l[i++]); y += z(l[i++]); if (c === 1) o.g.push([]); o.g.at(-1).push([x / L.ext, y / L.ext]); } }
          }
        });
        return o;
      });
    });
    return capas;
  },
  async vectores([la, lo], r) {
    const url = (await this.baja('https://tiles.openfreemap.org/planet', 'json')).tiles[0], N = 2 ** 14, cos = Math.cos(la * Math.PI / 180);
    const X = l => (l + 180) / 360 * N, Y = l => (1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * N;
    const d = r / M, tes = [];
    for (let x = Math.floor(X(lo - d / cos)); x <= Math.floor(X(lo + d / cos)); x++) for (let y = Math.floor(Y(la + d)); y <= Math.floor(Y(la - d)); y++) tes.push([x, y]);
    const v = { edif: [], caminos: [], agua: [] };
    await Promise.all(tes.map(async ([x, y]) => {
      const c = this.lee(await this.baja(url.replace('{z}', 14).replace('{x}', x).replace('{y}', y), 'arrayBuffer'));
      const m = ([a, b]) => [+(((x + a) / N * 360 - 180 - lo) * M * cos).toFixed(2), +(-(Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + b) / N))) * 180 / Math.PI - la) * M).toFixed(2)];
      const toca = l => { const xs = l.map(p => p[0]), ys = l.map(p => p[1]); return Math.min(...xs) < r && Math.max(...xs) > -r && Math.min(...ys) < r && Math.max(...ys) > -r; };
      const signo = l => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
      for (const f of c.building || []) for (const g of f.g) if (g.length > 2 && signo(g) > 0) { const l = g.map(m); if (toca(l) && area(l) > 6) v.edif.push(l); }
      for (const f of c.water || []) { const l = f.g.map(g => g.map(m)); if (l.some(toca)) v.agua.push(l); }
      const ancho = k => ({ motorway: 14, trunk: 11, primary: 9, secondary: 8, tertiary: 7, minor: 6, service: 4, track: 3, path: 2 })[k] || 0;
      for (const f of c.transportation || []) if (f.t === 2 && ancho(f.p.class) && f.p.brunnel !== 'tunnel') for (const g of f.g) { const l = g.map(m); if (toca(l)) v.caminos.push([ancho(f.p.class), l]); }
      for (const f of c.waterway || []) if (f.t === 2 && f.p.brunnel !== 'tunnel') for (const g of f.g) { const l = g.map(m); if (toca(l)) v.caminos.push([-3, l]); }
    }));
    return v;
  },

  /* ---------- Cajas ---------- */
  // Con zonas dibujadas (m.zonas), las cajas solo salen dentro de ellas.
  util: m => m.zonas?.length ? m.zonas.reduce((s, z) => s + area(z), 0) : area(m.lim || circulo(m.r * .96)),
  cuantas(m) { return Math.max(4, Math.min(24, Math.round(this.util(m) / (m.zonas?.length ? 900 : 2500)))); },
  // Reparte n cajas lejos entre sí y de «evita», fuera de edificios, vías, agua, tejados y sombras.
  sitios(m, foto, n, evita = []) {
    const lim = m.lim || circulo(m.r * .96), zonas = m.zonas?.length ? m.zonas : null, sep = Math.min(28, Math.sqrt(this.util(m) / this.cuantas(m)) * .55);
    const cajon = l => { const xs = l.map(p => p[0]), ys = l.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
    const donde = (zonas || [lim]).map(l => ({ l, c: cajon(l), a: area(l) })), total = donde.reduce((s, z) => s + z.a, 0), sortea = () => { let r = Math.random() * total; return donde.find(z => (r -= z.a) <= 0) || donde[0]; };
    const az = (a, b) => a + Math.random() * (b - a);
    let px = null; if (foto) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(foto, 0, 0, 512, 512); px = g.getImageData(0, 0, 512, 512).data; }
    const bueno = ([x, y]) => { if (!px) return true; const f = v => Math.max(0, Math.min(511, (v / m.r + 1) * 256 | 0)), i = (f(y) * 512 + f(x)) * 4, [r, g, b] = [px[i], px[i + 1], px[i + 2]]; return Math.max(r, g, b) > 62 && r < g * 1.3 && b < r + 28; };
    const puestas = [...evita], sal = [];
    for (let i = 0; i < n; i++) {
      let mejor = null, mp = -1;
      for (let k = 0; k < 900; k++) {
        if (k === 600 && mejor) break; // si no hay buen sitio, se relaja
        const { l: z, c: b } = sortea(), p = [az(b[0], b[1]), az(b[2], b[3])], facil = k >= 600;
        if (zonas && (!dentro(p, z) || dist(p, borde(p, z)) < .5)) continue;
        if (!dentro(p, lim) || dist(p, borde(p, lim)) < 1.5 || enAgua(p, m.agua)) continue;
        const d = Math.min(...puestas.map(q => dist(p, q)), 70); if (d < sep * (facil ? .4 : 1)) continue;
        if (m.edif.some(e => dentro(p, e) || dist(p, borde(p, e)) < 1.5) || m.caminos.some(([a, l]) => !(zonas && a > 0 && a < 5) && dist(p, cerca(p, l)) < Math.abs(a) / 2 + 1)) continue;
        if (!facil && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => bueno([p[0] + a, p[1] + b]))) continue;
        const pt = d / 70 + Math.random() * .4; if (pt > mp) mp = pt, mejor = p;
      }
      if (!mejor) break;
      puestas.push(mejor); sal.push({ x: +mejor[0].toFixed(2), y: +mejor[1].toFixed(2), t: 0 });
    }
    return sal;
  },
  // Sitio libre más cercano al centro, para el campamento.
  hueco(m, c = [0, 0]) {
    const lim = m.lim || circulo(m.r);
    for (let d = 0; d < m.r; d += 1) for (let a = 0; a < 12; a++) { const p = [c[0] + Math.cos(a * .5236) * d, c[1] + Math.sin(a * .5236) * d]; if (dentro(p, lim) && !m.edif.some(e => dentro(p, e) || dist(p, borde(p, e)) < 1.5) && !enAgua(p, m.agua)) return p; }
    return c;
  },
  // Foto de un mapa que nos ha pasado otro: cada móvil se la baja y la guarda.
  async bajaFoto(m, avisa) {
    const cv = await this.pinta(await createImageBitmap(await this.baja(this.url(m.origen, m.r, Math.min(1600, Math.round(2 * m.r / .16))), 'blob', 45000)), avisa);
    await this.fotos('put', m.id, await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .88))).catch(() => {});
    return cv;
  },
  async crea(nombre, origen, r, avisa) {
    avisa('Descargando la zona…');
    const px = Math.min(1600, Math.round(2 * r / .16));
    const [foto, vec] = await Promise.allSettled([this.baja(this.url(origen, r, px), 'blob', 45000).then(b => createImageBitmap(b)), this.vectores(origen, r)]);
    if (foto.status === 'rejected' && vec.status === 'rejected') throw Error('sin red');
    const m = { id: Date.now(), nombre, origen, r, ...(vec.value || { edif: [], caminos: [], agua: [] }) };
    const cv = foto.value ? await this.pinta(foto.value, f => avisa(`Pintando el terreno… ${Math.round(f * 100)} %`)) : null;
    m.foto = !!cv; m.sinVec = !vec.value; m.sinRed = foto.status === 'rejected';
    m.camp = this.hueco(m); m.cajas = this.sitios(m, cv, this.cuantas(m), [m.camp]); m.ritmo = 2;
    if (cv) await this.fotos('put', m.id, await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .88)));
    return m;
  },

  /* ---------- Fotos guardadas en el móvil ---------- */
  fotos(op, id, blob) {
    return new Promise((ok, mal) => {
      const a = indexedDB.open('maleza', 1); a.onupgradeneeded = () => a.result.createObjectStore('fotos'); a.onerror = () => mal(a.error);
      a.onsuccess = () => {
        const t = a.result.transaction('fotos', op === 'get' ? 'readonly' : 'readwrite'), s = t.objectStore('fotos'), q = op === 'put' ? s.put(blob, id) : s[op](id);
        t.oncomplete = () => { a.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { a.result.close(); mal(t.error); };
      };
    });
  },
};
