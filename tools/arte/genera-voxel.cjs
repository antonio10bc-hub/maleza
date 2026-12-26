// Genera arte/*.webp y arte-datos.js con los modelos de modelos.js. Uso, desde la carpeta del juego:
//   node tools/arte/genera-voxel.cjs ../pique/vendor/three.module.min.js
// Hace falta playwright (Chromium). Los iconos de la app no se tocan.
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright'), RAIZ = path.resolve(__dirname, '../..'), TRES = path.resolve(process.argv[2]), SALE = path.resolve(process.argv[3] || RAIZ);
(async () => {
  const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/three.js' ? TRES : u === '/' ? null : path.join(__dirname, path.basename(u)); r.setHeader('content-type', f ? 'text/javascript' : 'text/html'); r.end(f ? fs.existsSync(f) ? fs.readFileSync(f) : '' : '<canvas>'); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 900)));
  await p.goto(`http://localhost:${s.address().port}/`);
  const { res, datos } = await p.evaluate(async () => {
    const { S, F, foto, persona, gorro, tapaCabeza, PERS, CY } = (await import('/modelos.js')).default(await import('/three.js')), res = {}, datos = {};
    const lz = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k.getContext('2d', { willReadFrequently: true }); }, sale = (k, q = .86) => k.toDataURL('image/webp', q).split(',')[1];
    const marco = (k, n) => { const { width: w, height: h } = k, a = k.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (!x0 || !y0 || x1 === w - 1 || y1 === h - 1) console.error('se sale del lienzo: ' + n + [x0, y0, x1, y1]); return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
    // hoja del mapa: cada dibujo recortado y en filas, en múltiplos de 4 para que valgan la mitad y el cuarto
    const piezas = Object.entries(S).map(([n, [M, o]]) => { const k = foto(M, o); const q = marco(k, n); return [n, k, n.startsWith('arbol') ? [0, 0, 424, 424] : q]; });
    for (const [n, a, c] of [['indica', '#fff4dc', '#d39a5b'], ['indicaOro', '#ffd554', '#c9821a']]) { const g = lz(232, 188), f = (r, q, d) => { g.beginPath(); g.arc(94, 94, r, 0, 7); g.fillStyle = q; g.fill(); g.beginPath(); g.moveTo(228 - d * 1.9, 94); g.lineTo(168, 62 + d); g.lineTo(168, 126 - d); g.closePath(); g.fill(); }; g.lineJoin = 'round'; f(92, '#8a5a34', 0); f(86, c, 6); f(78, a, 15); piezas.push([n, g.canvas, [2, 2, 226, 184]]); }
    let x = 4, y = 4, alto = 0; const W = 1728, sitio = []; for (const [n, k, q] of piezas) { if (x + q[2] + 8 > W) { x = 4; y += alto; alto = 0; } sitio.push([k, q, x, y]); datos[n] = [x, y, q[2], q[3]]; x = Math.ceil((x + q[2] + 8) / 4) * 4; alto = Math.max(alto, Math.ceil((q[3] + 8) / 4) * 4); }
    const m = lz(W, y + alto); for (const [k, q, a, c] of sitio) m.drawImage(k, q[0], q[1], q[2], q[3], a, c, q[2], q[3]); res.mapa = sale(m.canvas);
    for (const [n, [M, o]] of Object.entries(F)) { const k = foto(M, o), q = marco(k, n), g = lz(640, 640), e = Math.min(620 / q[2], 620 / q[3]); g.imageSmoothingQuality = 'high'; g.drawImage(k, q[0], q[1], q[2], q[3], 320 - q[2] * e / 2, 320 - q[3] * e / 2, q[2] * e, q[3] * e); res[n] = sale(g.canvas); }
    // personajes y máscaras; brillo: el del canal más alto en la parte clara de cada zona (percentil 80), para teñir sin que se queme
    const brillo = (k, z) => { const a = k.getContext('2d').getImageData(0, 0, k.width, k.height).data, b = z.getContext('2d').getImageData(0, 0, k.width, k.height).data; return [0, 1].map(c => { const l = []; for (let i = 0; i < a.length; i += 4) if (b[i + c] > 240) l.push(Math.max(a[i], a[i + 1], a[i + 2])); l.sort((x, y) => x - y); return l[l.length * .8 | 0] || 0; }); };
    const E = lz(1320, 2480), Em = lz(1320, 2480), H = lz(1760, 1080), Hm = lz(1760, 1080); for (const g of [Em, Hm]) { g.fillStyle = '#000'; g.fillRect(0, 0, 1760, 2480); } datos._explorador = [];
    for (let i = 0; i < 4; i++) { for (let q = 0; q < 3; q++) { const o = { ...PERS, cy: CY - (q ? 18 : 0) }, M = persona(i, q), k = foto(M, o), z = foto(M, { ...o, zonas: 1 }); marco(k, 'persona' + i + q); E.drawImage(k, q * 440, i * 620); Em.drawImage(z, q * 440, i * 620); if (!q) datos._explorador.push(brillo(k, z)); } }
    let s = 0; for (let i = 0; i < 12; i++) { const o = { ...PERS, h: 360, cy: CY, oculta: tapaCabeza() }, M = gorro(i), k = foto(M, o), z = foto(M, { ...o, zonas: 1 }); marco(k, 'gorro' + i); H.drawImage(k, i % 4 * 440, (i >> 2) * 360); Hm.drawImage(z, i % 4 * 440, (i >> 2) * 360); if (!i || i === 1) s = brillo(k, z)[0]; } datos._sombreros = [s];
    res.explorador = sale(E.canvas); res['explorador-m'] = sale(Em.canvas, .92); res.sombreros = sale(H.canvas); res['sombreros-m'] = sale(Hm.canvas, .92); return { res, datos };
  });
  for (const [n, d] of Object.entries(res)) fs.writeFileSync(path.join(SALE, 'arte', n + '.webp'), Buffer.from(d, 'base64'));
  fs.writeFileSync(path.join(SALE, 'arte-datos.js'), '// Generado por tools/arte/genera-voxel.cjs: sitio de cada dibujo en arte/mapa.webp [x, y, ancho, alto], y brillo de camiseta y piel de cada peinado\nconst ARTE = ' + JSON.stringify(datos) + ';\n');
  console.log(Object.entries(res).map(([n, d]) => n + ' ' + (d.length * .75 / 1024 | 0) + 'K').join(' · ')); console.log(JSON.stringify(datos)); await b.close(); s.close();
})();
