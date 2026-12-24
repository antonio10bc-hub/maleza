'use strict';
{
const $ = id => document.getElementById(id);
const az = (a, b) => a + Math.random() * (b - a);
const elige = a => a[Math.random() * a.length | 0];
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Terreno: metros, norte arriba, (0,0) = centro de la parcela ---------- */
const ESCALA = 0.07; // metros por píxel de la foto (estimado: un coche mide ~60 px)
const P = pts => pts.map(([x, y]) => [(x - 745) * ESCALA, (y - 515) * ESCALA]);
const PARCELA = P([[728,235],[760,254],[805,257],[905,273],[948,305],[915,480],[890,550],[850,640],[792,794],[715,780],[543,733],[600,600],[628,520],[640,480],[690,365]]);
const CASA = P([[652,568],[832,632],[778,790],[735,770],[720,735],[602,690]]);
const EDIFICIOS = [P([[760,280],[845,325],[825,362],[738,322]]), P([[950,660],[1110,715],[1075,960],[945,890]]), P([[540,0],[700,0],[670,100],[530,60]])];
const CAMINOS = [P([[790,-60],[765,0],[700,220],[640,300],[670,390]]), P([[-100,880],[0,810],[250,600],[520,410],[610,420],[560,600],[480,780],[400,1000],[380,1200]]), P([[1020,1200],[1160,900],[1210,710]])];
const ARBOLES = [[410,130,55],[540,250,70],[610,140,55],[285,395,42],[190,720,60],[820,900,95],[1155,120,42],[1040,420,70],[960,480,45],[870,165,55],[770,200,38],[890,690,42],[1290,880,60],[590,810,48],[430,680,48],[900,320,22],[850,440,26],[770,495,24],[610,20,0]].map(([x, y, r]) => [...P([[x, y]])[0], r * ESCALA]);
const HIERBA = [P([[712,335],[735,300],[830,365],[935,325],[912,425],[685,415]]), P([[668,440],[765,440],[755,558],[632,552]]), P([[795,440],[910,440],[882,555],[785,558]])];

/* ---------- Partida (solo en este móvil) ---------- */
const CLAVE = 'maleza1';
let G = { equipo: [], activo: 0, vistos: {}, zonas: null, origen: null, mapas: [], actual: 0 };
try { G = { ...G, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch {}
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch {} };
G.equipo.forEach(b => b.e = ANTES[b.e] || b.e);
for (const k in ANTES) if (G.vistos[k]) { G.vistos[ANTES[k]] = Math.max(G.vistos[ANTES[k]] || 0, G.vistos[k]); delete G.vistos[k]; }
// Mapa activo. El primero, dibujado a mano, es el 0; los demás salen de «Crear mapa».
let D; // el propio G hace de mapa 0
let limite, foto = null, cuadroP = null;
const zonas = () => D.zonas || HIERBA;
const generado = () => D !== G;
const edificios = () => generado() ? D.edif : [CASA, ...EDIFICIOS];
const refugio = p => generado() ? dist(p, D.camp) < 3.5 : dist(p, borde(p, CASA)) < 2;
const nomRefugio = () => generado() ? 'junto al campamento' : 'junto a la casa';
const vidaMax = b => 20 + b.nv * 5 + ESPECIES[b.e].vida * 2;
const nuevo = (e, nv) => { const b = { e, nv, xp: 0 }; b.v = vidaMax(b); return b; };
const mio = () => G.equipo[G.activo];

/* ---------- Estado del mapa ---------- */
let modo = 'casa', vista = 'mapa'; // vista: mapa | editar | calibrar
let yo = [0, 0], pinta = [0, 0], ancla = [0, 0], entero = false, pasos = 0, meta = az(5, 9);
let lejos = false, puntoCal = null, trazo = null, vigia = null, ultima = null, primera = true, prec = 0, calibrando = false;
const libre = () => vista === 'mapa' && $('combate').hidden && $('hoja').hidden;
let tAviso;
function avisa(t, ms = 3500) { $('aviso').textContent = t; clearTimeout(tAviso); if (ms) tAviso = setTimeout(() => $('aviso').textContent = '', ms); }

function mueve(p, umbral) {
  yo = p;
  const d = dist(p, ancla);
  if (d < umbral) return; // el baileo del GPS no cuenta como andar
  ancla = [...p];
  if (!libre() || lejos || !mio()) return;
  if (refugio(p) && G.equipo.some(b => b.v < vidaMax(b))) {
    G.equipo.forEach(b => b.v = vidaMax(b)); guarda(); avisa(`Descanso ${nomRefugio()}: todos curados.`);
  }
  if (!zonas().some(z => dentro(p, z))) return;
  pasos += Math.min(d, 6);
  if (pasos >= meta) { pasos = 0; meta = az(5, 9); encuentro(); }
}

/* ---------- GPS ---------- */
const cosO = () => Math.cos(D.origen[0] * Math.PI / 180);
function lectura(pos) {
  const { latitude: la, longitude: lo, accuracy: ac } = pos.coords;
  ultima = [la, lo, ac]; prec = ac;
  $('senal').textContent = `GPS ±${Math.round(ac)} m`;
  if (!D.origen || vista === 'calibrar') return;
  if (ac > 30) return avisa('Señal floja. Sal a cielo abierto y espera un momento.');
  let p = [(lo - D.origen[1]) * M * cosO(), -(la - D.origen[0]) * M];
  // Sabemos que juegas dentro de la parcela: un error pequeño se devuelve a su borde.
  if (!dentro(p, limite)) {
    const q = borde(p, limite), d = dist(p, q);
    lejos = d > Math.max(12, ac * 1.5);
    if (lejos) avisa(`Estás a ${Math.round(d)} m del terreno. Acércate, o elige otro mapa.`); else p = q;
  } else lejos = false;
  const k = primera ? 1 : Math.max(.25, Math.min(.75, 1 - ac / 25));
  if (primera) ancla = [...p];
  primera = false;
  mueve([yo[0] + (p[0] - yo[0]) * k, yo[1] + (p[1] - yo[1]) * k], Math.max(1.5, Math.min(3.5, ac * .3)));
}
function falloGPS(e) {
  if (e.code === 1) { ponCasa(); avisa('Sin permiso de ubicación. Actívalo en los ajustes del navegador.', 7000); }
  else avisa('Buscando satélites…');
}
let cerrojo = null;
async function despierta() { try { cerrojo = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && modo === 'gps') despierta(); });
function ponGPS() {
  if (!navigator.geolocation) return avisa('Este navegador no tiene GPS.');
  modo = 'gps'; primera = true; $('joy').hidden = true; $('bModo').textContent = 'Jugar en casa'; $('senal').textContent = 'Buscando GPS…';
  vigia = navigator.geolocation.watchPosition(lectura, falloGPS, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  despierta();
  if (!D.origen) calibra();
}
function ponCasa() {
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  vigia = null; modo = 'casa'; lejos = false; cerrojo?.release?.(); cerrojo = null; ultima = null;
  if (!dentro(yo, limite)) yo = borde(yo, limite);
  $('joy').hidden = false; $('bModo').textContent = 'Usar GPS'; $('senal').textContent = 'Modo casa'; verVista('mapa');
}
function calibra() { puntoCal = null; $('cSi').disabled = true; verVista('calibrar'); avisa('Ponte en un punto que reconozcas, por ejemplo una esquina, y tócalo en el mapa.', 0); }
async function fijaCal() {
  if (calibrando) return;
  calibrando = true; $('cSi').disabled = true;
  const l = [];
  for (let i = 0; i < 6; i++) { avisa(`Quieto un momento… ${6 - i}`, 0); await espera(1000); if (ultima) l.push(ultima); }
  calibrando = false;
  if (vista !== 'calibrar') return;
  $('cSi').disabled = false;
  if (!l.length) return avisa('Todavía no hay señal. Prueba otra vez a cielo abierto.', 0);
  let s = 0, la = 0, lo = 0;
  for (const [a, b, c] of l) { const w = 1 / Math.max(c, 1) ** 2; s += w; la += a * w; lo += b * w; }
  la /= s; lo /= s;
  D.origen = [la + puntoCal[1] / M, lo - puntoCal[0] / (M * Math.cos(la * Math.PI / 180))];
  guarda(); primera = true; yo = [...puntoCal]; ancla = [...yo]; verVista('mapa');
  avisa('¡Listo! Camina por la hierba alta. Mira por dónde pisas.', 6000);
}
function verVista(v) {
  vista = v; trazo = null;
  $('barra').hidden = v !== 'mapa'; $('barraEdit').hidden = v !== 'editar'; $('barraCal').hidden = v !== 'calibrar';
  $('joy').hidden = v !== 'mapa' || modo !== 'casa';
  if (v === 'mapa') avisa('', 0);
}

/* ---------- Dibujo ---------- */
const cv = $('mapa'), c = cv.getContext('2d');
let W, H, cam = { x: 0, y: 0, z: 14 };
function mide() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', mide); mide();
let semilla = 7; const rnd = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
const matas = Array.from({ length: 260 }, () => [rnd() * 130 - 65, rnd() * 100 - 50, .3 + rnd() * .7]).filter(m => !dentro(m, PARCELA));
let briznas = [];
function siembra() {
  semilla = 99; briznas = [];
  for (const z of zonas()) {
    const xs = z.map(p => p[0]), ys = z.map(p => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y += .75) for (let x = Math.min(...xs); x < Math.max(...xs); x += .75) {
      const q = [x + rnd() * .5, y + rnd() * .5]; if (dentro(q, z) && !edificios().some(e => dentro(q, e))) briznas.push([...q, rnd()]);
    }
  }
  briznas.sort((a, b) => a[1] - b[1]);
}
const camino = (pts, cierra = true) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (cierra) c.closePath(); };
const bola = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); };
const mata = ([x, y, z], t) => Pintor.brizna(c, x, y, z, quieto ? 0 : Math.sin(t / 500 + x) * .15);
const TEJAS = PALETA.tejas, COPAS = ARBOLES.map(([x, y]) => PALETA.copas[Pintor.azar(x, y) * 3 | 0]);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let antes = 0;
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!$('combate').hidden) return;
  if (modo === 'casa' && libre()) {
    const [jx, jy] = mando(), vel = generado() ? 5 : 3.2;
    if (jx || jy) { const p = [yo[0] + jx * vel * dt, yo[1] + jy * vel * dt]; if (dentro(p, limite) && (!edificios().some(e => dentro(p, e)) || edificios().some(e => dentro(yo, e)))) mueve(p, .3); }
  }
  const f = Math.min(1, dt * (modo === 'gps' ? 4 : 20)); pinta[0] += (yo[0] - pinta[0]) * f; pinta[1] += (yo[1] - pinta[1]) * f;
  const todo = vista !== 'mapa' || entero, [mx, my, mw, mh] = marco, z = todo ? Math.min(W / (mw + 6), (H - 240) / (mh + 6)) : zJuego();
  const cx = todo ? mx : pinta[0], cy = todo ? my : pinta[1], g = Math.min(1, dt * 7);
  cam.x += (cx - cam.x) * g; cam.y += (cy - cam.y) * g; cam.z += (z - cam.z) * g;
  c.fillStyle = '#c69a68'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); c.lineJoin = c.lineCap = 'round';
  if (generado()) suelo(); else {
  for (const [x, y, r] of matas) bola(x, y, r, '#a98a4c');
  for (const l of CAMINOS) { camino(l, false); for (const [q, w] of [['#a5824c', 4.4], ['#f8e6bd', 4.1], [PALETA.senda, 3.6]]) { c.strokeStyle = q; c.lineWidth = w; c.stroke(); } }
  camino(PARCELA); c.fillStyle = '#e6c78e'; c.fill(); Pintor.textura(c, -90, -70, 180, 140, 9); camino(PARCELA); c.strokeStyle = TINTA; c.lineWidth = .55; c.stroke(); c.strokeStyle = '#fff4dc'; c.lineWidth = .25; c.stroke();
  }
  for (const p of zonas()) { c.save(); c.translate(.2, .3); camino(p); c.fillStyle = SOMBRA; c.fill(); c.restore(); camino(p); c.fillStyle = '#5a8f36'; c.fill(); c.strokeStyle = '#27421f'; c.lineWidth = .16; c.stroke(); }
  if (generado()) campamento(t); else { for (const e of [...EDIFICIOS, CASA]) Pintor.sombraCasa(c, e); EDIFICIOS.forEach((e, i) => Pintor.casa(c, e, TEJAS[[2, 1, 2][i]])); Pintor.casa(c, CASA, TEJAS[0]); }
  let yoPintado = vista !== 'mapa' && !(modo === 'gps' && D.origen);
  const vx = W / 2 / cam.z + 1.5, vy = H / 2 / cam.z + 1.5;
  for (const b of briznas) { if (!yoPintado && b[1] > pinta[1]) { jugador(t); yoPintado = true; } if (Math.abs(b[0] - cam.x) < vx && Math.abs(b[1] - cam.y) < vy) mata(b, t); }
  if (!yoPintado) jugador(t);
  if (!generado()) ARBOLES.forEach(([x, y, r], i) => r && Pintor.arbol(c, x, y, r, COPAS[i]));
  if (trazo?.length > 1) { camino(trazo, false); c.strokeStyle = '#d9482b'; c.lineWidth = .35; c.stroke(); }
  if (puntoCal && vista === 'calibrar') { bola(...puntoCal, 1.1, '#fff'); bola(...puntoCal, .75, '#d9482b'); }
  c.restore();
  if (vista === 'mapa' && !entero && generado()) brujula();
}
const zJuego = () => Math.max(16, Math.min(W, H) / 23);
let marco = [0, 0, 26, 36];
function encuadra() { const x = limite.map(p => p[0]), y = limite.map(p => p[1]), a = Math.min(...x), b = Math.max(...x), d = Math.min(...y), e = Math.max(...y); marco = [(a + b) / 2, (d + e) / 2, b - a, e - d]; }
function suelo() {
  const r = D.r;
  c.fillStyle = '#4a5a35'; c.fillRect(-r * 4, -r * 4, r * 8, r * 8);
  if (cuadroP) Pintor.dibuja(c, cuadroP, cam, W / 2 / cam.z, H / 2 / cam.z);
  c.beginPath(); c.rect(-r * 4, -r * 4, r * 8, r * 8); limite.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = '#26331dA8'; c.fill('evenodd');
  camino(limite); c.strokeStyle = TINTA; c.lineWidth = .9; c.stroke(); c.strokeStyle = '#fff4dc'; c.lineWidth = .4; c.stroke();
}
function campamento(t) {
  const [x, y] = D.camp, f = quieto ? 0 : Math.sin(t / 130) * .15, tri = (col, ...p) => { camino(p.map(([a, b]) => [x + a, y + b])); c.fillStyle = col; c.fill(); };
  c.fillStyle = SOMBRA; c.beginPath(); c.ellipse(x + .5, y + .5, 2.9, .9, 0, 0, 7); c.fill(); c.lineWidth = .13; c.strokeStyle = TINTA;
  tri('#e0563a', [-2.2, .4], [-.7, -2.6], [.6, .4]); c.stroke(); tri('#a8351f', [.6, .4], [-.7, -2.6], [1.5, -.1]); c.stroke();
  tri('#f58a5c', [-2, .3], [-.8, -2.2], [-1.35, .3]); tri('#3a1c16', [-1, .4], [-.7, -1.5], [.05, .4]); c.stroke();
  for (const a of [1.7, 2.1, 2.5, 2.9]) { c.beginPath(); c.ellipse(x + a, y + .75, .24, .17, 0, 0, 7); c.fillStyle = '#b5a897'; c.fill(); c.stroke(); }
  const ll = (k, q) => { const a = x + 2.3, b = y + .7; c.beginPath(); c.moveTo(a - .55 * k, b); c.quadraticCurveTo(a - .6 * k, b - .8 * k, a + f, b - 1.7 * k - f); c.quadraticCurveTo(a + .65 * k, b - .8 * k, a + .55 * k, b); c.closePath(); c.fillStyle = q; c.fill(); };
  ll(1, '#f07a2a'); c.stroke(); ll(.6, '#ffd95a');
}
// Flecha hacia la hierba más cercana cuando no se ve en pantalla.
function brujula() {
  if (zonas().some(z => dentro(pinta, z))) return;
  let q = null, d = 1e9; for (const z of zonas()) { const p = borde(pinta, z), e = dist(p, pinta); if (e < d) d = e, q = p; }
  if (!q) return;
  const px = (q[0] - cam.x) * cam.z, py = (q[1] - cam.y) * cam.z; if (Math.abs(px) < W / 2 - 30 && Math.abs(py) < H / 2 - 150) return;
  const a = Math.atan2(py, px), k = Math.min((W / 2 - 42) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 160) / Math.abs(Math.sin(a) || 1e-6)), x = W / 2 + Math.cos(a) * k, y = H / 2 + Math.sin(a) * k;
  c.save(); c.translate(x, y); c.fillStyle = '#fff4dc'; c.strokeStyle = TINTA; c.lineWidth = 3;
  c.beginPath(); c.arc(0, 0, 25, 0, 7); c.fill(); c.stroke();
  c.save(); c.rotate(a); c.beginPath(); c.moveTo(37, 0); c.lineTo(24, -9); c.lineTo(24, 9); c.closePath(); c.fillStyle = '#66a13e'; c.fill(); c.stroke(); c.restore();
  c.fillStyle = TINTA; c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.round(d) + ' m', 0, 1); c.restore();
}
function jugador(t) {
  if (vista !== 'mapa' || entero) return chincheta();
  c.save(); c.translate(...pinta); c.scale(PERSONA, PERSONA); figura(t, PERSONA); c.restore();
}
const PERSONA = .85; // unos 2 m con sombrero, sea cual sea el tamaño del mapa
function chincheta() {
  c.save(); c.translate(...pinta); c.scale(1 / cam.z, 1 / cam.z); c.lineWidth = 2.5; c.strokeStyle = TINTA;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-4, -9, -12, -13, -12, -22); c.arc(0, -22, 12, Math.PI, 0); c.bezierCurveTo(12, -13, 4, -9, 0, 0); c.closePath(); c.fillStyle = '#d9482b'; c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -22, 4.5, 0, 7); c.fillStyle = '#fff4dc'; c.fill(); c.restore();
}
let mira = 1;
function figura(t, e) {
  const anda = dist(yo, pinta) > .05, p = anda && !quieto ? Math.sin(t / 95) : 0, s = Math.abs(p) * .12; if (Math.abs(yo[0] - pinta[0]) > .04) mira = Math.sign(yo[0] - pinta[0]);
  if (modo === 'gps') { c.beginPath(); c.arc(0, 0, Math.min(prec, 12) / e, 0, 7); c.fillStyle = '#ffffff2b'; c.fill(); }
  const caja = (x, y, w, h, q, r = .14) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = q; c.fill(); c.stroke(); };
  c.fillStyle = SOMBRA; c.beginPath(); c.ellipse(.15, .06, .75, .28, 0, 0, 7); c.fill();
  c.save(); c.scale(mira, 1); c.lineWidth = .11; c.strokeStyle = TINTA;
  caja(-.38, -.5 - Math.max(0, p) * .16, .33, .52, '#5b4030'); caja(.05, -.5 - Math.max(0, -p) * .16, .33, .52, '#5b4030');
  c.translate(0, -s);
  caja(-.72, -1.25, .42, .72, '#6f8f3d', .18); // mochila
  caja(-.45, -1.35, .9, .95, '#d9482b', .28); c.fillStyle = '#a8351f'; c.beginPath(); c.roundRect(mira > 0 ? .12 : -.4, -1.28, .28, .82, .14); c.fill();
  caja(.02 + p * .12, -1.2, .27, .62, '#e8674a', .13); caja(-.36, -1.45, .74, .24, '#f7c948', .1);
  c.beginPath(); c.arc(.04, -1.78, .47, 0, 7); c.fillStyle = '#f0c39a'; c.fill(); c.stroke();
  c.fillStyle = TINTA; for (const a of [.08, .33]) { c.beginPath(); c.ellipse(a, -1.7, .055, .085, 0, 0, 7); c.fill(); }
  c.fillStyle = '#e58a6c88'; c.beginPath(); c.arc(.36, -1.55, .08, 0, 7); c.fill();
  c.beginPath(); c.ellipse(.02, -2, .92, .25, 0, 0, 7); c.fillStyle = '#d9b35e'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-.46, -2.02); c.quadraticCurveTo(-.42, -2.6, .02, -2.58); c.quadraticCurveTo(.48, -2.6, .5, -2.02); c.quadraticCurveTo(.02, -1.9, -.46, -2.02); c.closePath(); c.fillStyle = '#f5d98b'; c.fill(); c.stroke();
  c.strokeStyle = '#a8351f'; c.lineWidth = .13; c.beginPath(); c.moveTo(-.4, -2.12); c.quadraticCurveTo(.02, -2, .44, -2.12); c.stroke();
  c.restore();
}

/* ---------- Controles ---------- */
const teclas = {}; let palo = [0, 0];
addEventListener('keydown', e => teclas[e.key] = 1); addEventListener('keyup', e => delete teclas[e.key]); addEventListener('blur', () => { for (const k in teclas) delete teclas[k]; palo = [0, 0]; });
const mando = () => { const x = (teclas.ArrowRight || 0) - (teclas.ArrowLeft || 0), y = (teclas.ArrowDown || 0) - (teclas.ArrowUp || 0), h = Math.hypot(x, y); return h ? [x / h, y / h] : palo; };
const joy = $('joy'), bolita = joy.firstElementChild;
const jm = e => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 45, y = (e.clientY - r.top - 60) / 45; const h = Math.max(1, Math.hypot(x, y)); palo = [x / h, y / h]; bolita.style.transform = `translate(${palo[0] * 36}px,${palo[1] * 36}px)`; };
joy.onpointerdown = e => { joy.setPointerCapture(e.pointerId); jm(e); };
joy.onpointermove = e => { if (joy.hasPointerCapture(e.pointerId)) jm(e); };
joy.onpointerup = joy.onpointercancel = () => { palo = [0, 0]; bolita.style.transform = ''; };
const aMapa = e => [(e.clientX - W / 2) / cam.z + cam.x, (e.clientY - H / 2) / cam.z + cam.y];
cv.onpointerdown = e => {
  const p = aMapa(e);
  if (vista === 'calibrar' && !calibrando) { puntoCal = dentro(p, limite) ? p : borde(p, limite); $('cSi').disabled = false; avisa('Si estás justo ahí, pulsa «Estoy aquí».', 0); }
  if (vista === 'mapa' && libre()) entero = !entero;
  if (vista === 'editar') { trazo = [p]; cv.setPointerCapture(e.pointerId); }
};
cv.onpointermove = e => { if (trazo) { const p = aMapa(e); if (dist(p, trazo.at(-1)) > 5 / cam.z) trazo.push(p); } };
cv.onpointercancel = () => trazo = null;
cv.onpointerup = () => {
  if (!trazo) return;
  const l = trazo; trazo = null;
  const sup = area(l);
  if (marcando) return ponLimite(l, sup);
  if (l.length < 5) { const q = zonas().filter(z => !dentro(l[0], z)); if (q.length < zonas().length) { D.zonas = q; avisa('Zona borrada.'); } }
  else if (sup < 12) return avisa('Demasiado pequeña para el GPS. Hazla más grande.');
  else { D.zonas = [...zonas(), l]; avisa('Hierba plantada.'); }
  guarda(); siembra();
};
let marcando = false;
const pistaEdit = () => avisa('Rodea una zona con el dedo para plantar. Toca una para borrarla.', 0);
const replanta = () => { D.zonas = generado() ? Mapas.siembra(D, foto) : null; guarda(); siembra(); };
function ponLimite(l, sup) {
  marcando = false; $('eLim').classList.remove('ok');
  if (l.length < 5) { delete D.lim; avisa('Límites quitados: vale todo el círculo.'); }
  else if (sup < 80) return avisa('Demasiado pequeño para el GPS. Márcalo más grande.');
  else { D.lim = l.map(p => dist(p, [0, 0]) > D.r ? borde(p, circulo(D.r)) : p.map(v => +v.toFixed(2))); avisa('Límites marcados. La hierba sale solo dentro.'); }
  limite = D.lim || circulo(D.r);
  D.camp = Mapas.hueco(D, dentro(D.camp, limite) ? D.camp : limite.reduce((s, p) => [s[0] + p[0] / limite.length, s[1] + p[1] / limite.length], [0, 0]));
  if (modo === 'casa' && !dentro(yo, limite)) { yo = [...D.camp]; ancla = [...yo]; }
  encuadra(); replanta();
  if (!D.zonas.length) avisa('No he encontrado sitio libre para la hierba. Plántala tú con el dedo.', 6000);
}
$('bZonas').onclick = () => { marcando = false; $('eLim').classList.remove('ok'); $('eLim').hidden = !generado(); verVista('editar'); pistaEdit(); };
$('eBorrar').onclick = () => { D.zonas = []; guarda(); siembra(); };
$('eReset').onclick = replanta;
$('eLim').onclick = () => { marcando = !marcando; $('eLim').classList.toggle('ok', marcando); if (marcando) avisa('Rodea tu terreno con el dedo. Toca sin arrastrar para quitar los límites.', 0); else pistaEdit(); };
$('eListo').onclick = () => verVista('mapa');
$('bModo').onclick = () => modo === 'gps' ? ponCasa() : ponGPS();
$('cNo').onclick = () => D.origen ? verVista('mapa') : ponCasa();
$('cSi').onclick = fijaCal;

/* ---------- Hojas ---------- */
function abre(h) { $('hojaIn').innerHTML = h; $('hoja').hidden = false; $('hoja').scrollTop = 0; }
const cierra = () => $('hoja').hidden = true;
const tipo = e => `<span class="tipo ${ESPECIES[e].t}">${ESPECIES[e].t}</span>`;
function inicio() {
  abre(`<h2>Algo se mueve en la maleza</h2><p>Camina por la hierba alta de tu terreno, encuentra criaturas y gánate su confianza. ¿Quién te acompaña?</p><div class="lista">${['ascuruga', 'lotocroa', 'nutrial'].map(e => `<button data-e="${e}">${ESPECIES[e].s}${ESPECIES[e].n}<br>${tipo(e)}</button>`).join('')}</div><p>Brasa vence a Tierra, Tierra a Marea y Marea a Brasa. Hay dos tipos más ahí fuera.</p>`);
  $('hojaIn').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { G.equipo = [nuevo(b.dataset.e, 3)]; G.activo = 0; G.vistos[b.dataset.e] = 2; guarda(); listaMapas(); });
}
function cuaderno() {
  const n = Object.values(G.vistos).filter(v => v === 2).length;
  abre(`<h2>Cuaderno</h2><p>${n} de ${Object.keys(ESPECIES).length} especies amigas. Toca a quien quieras llevar delante.</p><div class="lista">${G.equipo.map((b, i) => `<button data-i="${i}" class="${i === G.activo ? 'act' : ''}">${ESPECIES[b.e].s}${ESPECIES[b.e].n} nv. ${b.nv}<br>${tipo(b.e)} ${b.v}/${vidaMax(b)}</button>`).join('')}</div><p>Para curar a todos, descansa ${nomRefugio()}.</p><h2>Especies</h2><div class="lista">${Object.entries(ESPECIES).map(([k, e]) => `<button data-k="${k}" class="${G.vistos[k] ? '' : 'no'}">${e.s}${G.vistos[k] ? e.n : '¿?'}</button>`).join('')}</div><p id="dato"></p><div class="pie">${modo === 'gps' ? '<button id="reCal">Volver a calibrar el GPS</button>' : ''}<button class="ok" id="cerrar">Volver al mapa</button></div>`);
  $('hojaIn').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { G.activo = +b.dataset.i; guarda(); const y = $('hoja').scrollTop; cuaderno(); $('hoja').scrollTop = y; });
  $('hojaIn').querySelectorAll('[data-k]').forEach(b => b.onclick = () => $('dato').textContent = G.vistos[b.dataset.k] ? `${ESPECIES[b.dataset.k].d} ${ESPECIES[b.dataset.k].t}: fuerte contra ${VENCE[ESPECIES[b.dataset.k].t].join(' y ')}.` : 'Aún no la has visto.');
  $('cerrar').onclick = cierra; if ($('reCal')) $('reCal').onclick = () => { cierra(); calibra(); };
}

/* ---------- Mapas ---------- */
const esc = t => String(t).replace(/[&<>"']/g, x => `&#${x.charCodeAt()};`);
async function usaMapa(id) {
  D = G.mapas.find(m => m.id === id) || G; G.actual = generado() ? D.id : 0; guarda();
  foto = cuadroP = null; limite = generado() ? D.lim || circulo(D.r) : PARCELA; encuadra();
  yo = generado() ? Mapas.hueco(D, [D.camp[0] + 1, D.camp[1] + 3]) : P([[715, 425]])[0]; pinta = [...yo]; ancla = [...yo]; cam.x = yo[0]; cam.y = yo[1]; entero = false; primera = true; lejos = false; pasos = 0;
  $('eReset').textContent = generado() ? 'Repartir otra vez' : 'Las de fábrica'; $('credito').hidden = !generado(); siembra();
  if (generado() && D.foto) { const m = D; try { const b = await Mapas.fotos('get', m.id), i = b && await createImageBitmap(b); if (D === m) foto = i || null; } catch {} if (D !== m) return; if (!foto) avisa('No encuentro la foto de este mapa. Créalo otra vez para recuperarla.', 6000); }
  if (generado()) { const m = D, t = $('aviso').textContent; if (!t) avisa('Dibujando el mapa…', 0); await espera(50); if (D !== m) return; if (!t) avisa('', 0); }
  if (generado()) cuadroP = Pintor.prepara(D, foto, Math.min(40, zJuego() * Math.min(devicePixelRatio || 1, 2)));
  if (modo === 'gps' && !D.origen) calibra();
}
function listaMapas() {
  const fila = (id, n, d) => `<button data-m="${id}" class="fila ${id === G.actual ? 'act' : ''}"><b>${n}</b><small>${d}</small></button>`;
  abre(`<h2>¿Dónde jugamos?</h2><p>Crea un mapa del sitio en el que estás, con su foto aérea y hierba alta repartida.</p><div class="pie"><button class="ok" id="crear">Crear mapa</button>${G.mapas.map(m => fila(m.id, esc(m.nombre), `${m.r} m de radio`)).join('')}${fila(0, 'Mi parcela', 'El primer mapa, dibujado a mano')}${generado() ? '<button id="borraMapa">Borrar el mapa actual</button>' : ''}</div>`);
  $('crear').onclick = creaMapa;
  $('hojaIn').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { cierra(); usaMapa(+b.dataset.m); });
  if ($('borraMapa')) $('borraMapa').onclick = e => {
    if (!e.target.dataset.seguro) { e.target.dataset.seguro = 1; e.target.textContent = `¿Seguro? Toca otra vez para borrar «${D.nombre}»`; return; }
    Mapas.fotos('delete', D.id).catch(() => {}); G.mapas = G.mapas.filter(m => m !== D); usaMapa(0); listaMapas();
  };
}
function creaMapa() {
  let centro = null, r = 100, ver = 0;
  const VISTA = 300; // metros del centro al borde de la vista previa
  abre(`<h2>Crear mapa</h2><p id="cmTxt" role="status">Usa tu ubicación o pega unas coordenadas de Google Maps.</p>
    <div class="pie"><button class="ok" id="cmGps">Usar mi ubicación</button><label>Coordenadas<input id="cmCoord" inputmode="text" autocomplete="off" placeholder="40.4170, -3.6830"></label></div>
    <div id="cmPrev" hidden><div id="cmFoto"><img alt="Foto aérea de la zona"><i></i></div><small>Toca la foto para mover el centro.</small>
    <label>Radio: <span id="cmR">100 m</span><input id="cmRadio" type="range" min="30" max="250" step="10" value="100"></label>
    <label>Nombre<input id="cmNombre" maxlength="30" autocomplete="off" value="Mapa ${G.mapas.length + 1}"></label><button class="ok" id="cmSi">Crear</button></div>
    <p class="nota">La zona se pide al IGN y a OpenFreeMap, que verán qué área consultas. El mapa se guarda solo en este móvil.</p><div class="pie"><button id="cmNo">Volver</button></div>`);
  const di = t => { if ($('cmTxt')) $('cmTxt').textContent = t; };
  const aro = () => { const i = $('cmFoto').querySelector('i'); i.style.width = i.style.height = r / VISTA * 100 + '%'; $('cmR').textContent = r + ' m'; };
  function situa(p) {
    centro = p; const n = ++ver, img = $('cmFoto').querySelector('img'); $('cmPrev').hidden = false; aro(); di('Ajusta el radio y pulsa «Crear».');
    img.onload = () => n === ver && img.classList.remove('carga'); img.onerror = () => n === ver && di('Aquí no hay vista previa, pero puedes crear el mapa igualmente.');
    img.classList.add('carga'); img.src = Mapas.url(p, VISTA, 600);
  }
  $('cmGps').onclick = () => {
    if (!navigator.geolocation) return di('Este navegador no tiene GPS. Pega unas coordenadas.');
    di('Buscando tu posición…'); $('cmGps').disabled = true; let mejor = null, w, fin = false;
    const acaba = t => { if (fin) return; fin = true; navigator.geolocation.clearWatch(w); if (!$('cmGps')) return; $('cmGps').disabled = false; if (mejor) situa([mejor.latitude, mejor.longitude]); else di(t || 'No llega la señal. Sal a cielo abierto o pega unas coordenadas.'); };
    w = navigator.geolocation.watchPosition(p => { if (!mejor || p.coords.accuracy < mejor.accuracy) mejor = p.coords; if (mejor.accuracy <= 6) acaba(); }, e => { if (e.code === 1) acaba('Sin permiso de ubicación. Actívalo en el navegador o pega unas coordenadas.'); }, { enableHighAccuracy: true, maximumAge: 0 });
    setTimeout(() => mejor ? acaba() : setTimeout(acaba, 12000), 6000);
  };
  $('cmCoord').oninput = e => { const m = e.target.value.match(/^\s*\(?(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\)?\s*$/); if (m && Math.abs(m[1]) < 85 && Math.abs(m[2]) <= 180) { clearTimeout(e.target.t); e.target.t = setTimeout(() => $('cmFoto') && situa([+m[1], +m[2]]), 600); } };
  $('cmFoto').onclick = e => { const b = $('cmFoto').getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * 2 - 1) * VISTA, y = ((e.clientY - b.top) / b.height * 2 - 1) * VISTA; situa([centro[0] - y / M, centro[1] + x / (M * Math.cos(centro[0] * Math.PI / 180))]); };
  $('cmRadio').oninput = e => { r = +e.target.value; aro(); };
  $('cmNo').onclick = listaMapas;
  $('cmSi').onclick = async () => {
    const nombre = $('cmNombre').value.trim() || 'Mapa', p = centro; abre('<h2>Creando tu mapa</h2><p id="cmTxt" role="status"></p><div class="vida"><i id="cmBar" style="width:8%"></i></div>');
    try {
      const m = await Mapas.crea(nombre, p, r, t => { di(t); const n = t.match(/\d+/); if (n) $('cmBar').style.width = 8 + n[0] * .92 + '%'; });
      G.mapas.push(m); cierra(); await usaMapa(m.id); entero = true;
      avisa(m.sinRed ? 'La foto aérea no ha llegado: mapa sencillo. Prueba a crearlo otra vez.' : !m.foto ? 'Aquí no hay foto aérea del IGN: mapa ilustrado.' : m.sinVec ? 'No han llegado los edificios y caminos. Revisa dónde cae la hierba.' : 'Toca el mapa para acercarte o verlo entero.', 7000);
    } catch { abre('<h2>No ha podido ser</h2><p>No he podido descargar la zona. Comprueba la conexión y prueba otra vez.</p><div class="pie"><button class="ok" id="cmOtra">Reintentar</button></div>'); $('cmOtra').onclick = () => { creaMapa(); }; }
  };
}
$('bMapas').onclick = listaMapas;
$('bCuaderno').onclick = cuaderno;

/* ---------- Combate ---------- */
let R, ocupado = false, audio;
addEventListener('pointerdown', () => { try { audio ||= new AudioContext(); audio.resume(); } catch {} });
function pip(...fs) { if (!audio) return; fs.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .17); }); }
const di = async (t, ms = 1000) => { $('texto').textContent = t; await espera(ms); };
function fichas() {
  for (const [id, b] of [['fRival', R], ['fMio', mio()]]) {
    const m = vidaMax(b), q = Math.max(0, b.v) / m * 100;
    if ($(id).dataset.k !== b.e + b.nv) { $(id).dataset.k = b.e + b.nv; $(id).innerHTML = `${ESPECIES[b.e].n} nv. ${b.nv} ${tipo(b.e)}<div class="vida"><i></i></div>`; }
    const i = $(id).querySelector('i'); i.style.width = q + '%'; i.className = q < 30 ? 'mal' : '';
  }
}
function encuentro() {
  const raro = Math.random() < .1, e = elige(Object.keys(ESPECIES).filter(k => !!ESPECIES[k].raro === raro));
  if (mio().v <= 0) { const i = G.equipo.findIndex(b => b.v > 0); if (i < 0) return avisa('Tu equipo está agotado. Descansa ' + nomRefugio() + '.'); G.activo = i; }
  R = nuevo(e, Math.max(2, mio().nv + elige([-1, -1, 0, 0, 1]) + (raro ? 1 : 0)));
  G.vistos[e] ||= 1; guarda(); palo = [0, 0]; bolita.style.transform = '';
  $('bRival').className = 'bicho b1'; $('bMio').className = 'bicho b2'; $('bRival').innerHTML = ESPECIES[e].s; $('bMio').innerHTML = ESPECIES[mio().e].s;
  $('combate').hidden = false; ocupado = false; fichas(); { const b = $('fondo').parentElement; Pintor.escena($('fondo'), b.clientWidth, b.clientHeight, Math.min(devicePixelRatio || 1, 2)); } navigator.vibrate?.([80, 60, 160]); pip(330, 440, 330, 550);
  menu(`¡${ESPECIES[e].n} sale de la hierba!`);
}
function menu(t) {
  $('texto').textContent = t;
  $('acciones').innerHTML = `<button data-a="golpe">Empujón<small>Seguro</small></button><button data-a="esp">${ESPECIES[mio().e].esp}<small>Fuerte, puede fallar</small></button><button data-a="cen" class="ok">Tocar cencerro<small>Hacer amistad</small></button><button data-a="huir">Marcharse</button>`;
  $('acciones').querySelectorAll('button').forEach(b => b.onclick = () => turno(b.dataset.a));
}
async function ataca(a, b, esp, aId, bId) {
  const ea = ESPECIES[a.e], eb = ESPECIES[b.e];
  await di(`${ea.n} usa ${esp ? ea.esp : 'Empujón'}.`, 650);
  $(aId).style.setProperty('--d', aId === 'bMio' ? '40px' : '-40px'); $(aId).classList.add('pega'); await espera(300); $(aId).classList.remove('pega');
  if (esp && Math.random() > .78) return di('¡Ha fallado!', 800);
  const m = !esp ? 1 : VENCE[ea.t].includes(eb.t) ? 1.5 : VENCE[eb.t].includes(ea.t) ? .7 : 1;
  b.v = Math.max(0, b.v - Math.round((4 + a.nv * 1.1 + ea.atq) * (esp ? 1.5 : 1) * m * az(.85, 1.15)));
  pip(m > 1 ? 220 : 160); navigator.vibrate?.(40); $(bId).classList.add('dano'); fichas(); await espera(400); $(bId).classList.remove('dano');
  if (m !== 1) await di(m > 1 ? '¡Le ha dolido mucho!' : 'Apenas lo nota.', 800);
}
const sale = () => { guarda(); $('combate').hidden = true; ancla = [...yo]; ocupado = false; };
async function turno(a) {
  if (ocupado) return; ocupado = true;
  $('acciones').innerHTML = '';
  const yoB = mio();
  if (a === 'huir') { await di('Te alejas sin hacer ruido.', 700); return sale(); }
  if (a === 'cen') { if (await cencerro()) return amistad(); await di('Se asusta con el ruido.', 800); }
  else {
    await ataca(yoB, R, a === 'esp', 'bMio', 'bRival');
    if (R.v <= 0) {
      $('bRival').classList.add('fuera'); pip(440, 550, 660); await di(`${ESPECIES[R.e].n} vuelve a la maleza.`);
      await experiencia(10 + R.nv * 4); return sale();
    }
  }
  await ataca(R, yoB, Math.random() < .4, 'bRival', 'bMio');
  if (yoB.v <= 0) {
    $('bMio').classList.add('fuera'); await di(`${ESPECIES[yoB.e].n} está agotado.`);
    const i = G.equipo.findIndex(b => b.v > 0);
    if (i < 0) { await di(`Toca descansar ${nomRefugio()} para curar al equipo.`, 2000); return sale(); }
    G.activo = i; $('bMio').innerHTML = ESPECIES[mio().e].s; $('bMio').className = 'bicho b2'; fichas(); await di(`¡Sale ${ESPECIES[mio().e].n}!`, 800);
  }
  guarda(); ocupado = false; menu('¿Qué haces?');
}
async function experiencia(n) {
  const b = mio(); b.xp += n; await di(`${ESPECIES[b.e].n} gana ${n} de experiencia.`);
  while (b.xp >= b.nv * 12) { b.xp -= b.nv * 12; b.nv++; b.v = Math.min(vidaMax(b), b.v + 5); fichas(); pip(523, 659, 784); await di(`¡Sube al nivel ${b.nv}!`); }
}
// Cuanto más cansada está la criatura, más ancha es la franja verde.
function cencerro() {
  return new Promise(ok => {
    $('texto').textContent = 'Toca el cencerro cuando la marca pase por la franja verde.';
    const an = (12 + 40 * (1 - R.v / vidaMax(R))) * (ESPECIES[R.e].raro ? .65 : 1), ini = az(5, 95 - an);
    $('acciones').innerHTML = `<div class="ritmo"><b style="left:${ini}%;width:${an}%"></b><i></i></div><button class="ok ancho" id="tolon">¡Tolón!</button>`;
    const i = $('acciones').querySelector('i'), t0 = performance.now(); let x = 0, vivo = true;
    (function f(t) { if (!vivo) return; const q = Math.max(0, t - t0) / 1000 % 2; x = (q < 1 ? q : 2 - q) * 100; i.style.left = x + '%'; requestAnimationFrame(f); })(t0);
    $('tolon').onclick = async () => { if (!vivo) return; vivo = false; pip(700, 520); await espera(500); $('acciones').innerHTML = ''; ok(x >= ini - 1 && x <= ini + an + 1); };
  });
}
async function amistad() {
  $('bRival').classList.add('amigo'); pip(523, 659, 784, 1047); navigator.vibrate?.([60, 40, 60, 40, 200]);
  const nueva = G.vistos[R.e] !== 2; G.vistos[R.e] = 2; G.equipo.push(R); guarda();
  await di(`¡${ESPECIES[R.e].n} se une a ti!${nueva ? ' Especie nueva en el cuaderno.' : ''}`, 1700); await experiencia(6 + R.nv * 2); sale();
}

usaMapa(G.actual); ponCasa(); if (!G.equipo.length) inicio(); else if (!G.mapas.length) listaMapas();
requestAnimationFrame(cuadro);
}
