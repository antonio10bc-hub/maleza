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

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function dentro([x, y], pol) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [a, b] = pol[i], [c, e] = pol[j];
    if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) d = !d;
  }
  return d;
}
function borde(p, pol) { // punto del contorno más cercano
  let m = pol[0], md = 1e9;
  pol.forEach((a, i) => {
    const b = pol[(i + 1) % pol.length], ux = b[0] - a[0], uy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
    const q = [a[0] + t * ux, a[1] + t * uy], d = dist(p, q);
    if (d < md) md = d, m = q;
  });
  return m;
}

/* ---------- Partida (solo en este móvil) ---------- */
const CLAVE = 'maleza1';
let G = { equipo: [], activo: 0, vistos: {}, zonas: null, origen: null };
try { G = { ...G, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch {}
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch {} };
G.equipo.forEach(b => b.e = ANTES[b.e] || b.e);
for (const k in ANTES) if (G.vistos[k]) { G.vistos[ANTES[k]] = Math.max(G.vistos[ANTES[k]] || 0, G.vistos[k]); delete G.vistos[k]; }
const zonas = () => G.zonas || HIERBA;
const vidaMax = b => 20 + b.nv * 5 + ESPECIES[b.e].vida * 2;
const nuevo = (e, nv) => { const b = { e, nv, xp: 0 }; b.v = vidaMax(b); return b; };
const mio = () => G.equipo[G.activo];

/* ---------- Estado del mapa ---------- */
let modo = 'casa', vista = 'mapa'; // vista: mapa | editar | calibrar
let yo = P([[715, 425]])[0], pinta = [...yo], ancla = [...yo], pasos = 0, meta = az(5, 9);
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
  if (dist(p, borde(p, CASA)) < 2 && G.equipo.some(b => b.v < vidaMax(b))) {
    G.equipo.forEach(b => b.v = vidaMax(b)); guarda(); avisa('Descanso junto a la casa: todos curados.');
  }
  if (!zonas().some(z => dentro(p, z))) return;
  pasos += Math.min(d, 6);
  if (pasos >= meta) { pasos = 0; meta = az(5, 9); encuentro(); }
}

/* ---------- GPS ---------- */
const M = 111320, cosO = () => Math.cos(G.origen[0] * Math.PI / 180);
function lectura(pos) {
  const { latitude: la, longitude: lo, accuracy: ac } = pos.coords;
  ultima = [la, lo, ac]; prec = ac;
  $('senal').textContent = `GPS ±${Math.round(ac)} m`;
  if (!G.origen || vista === 'calibrar') return;
  if (ac > 30) return avisa('Señal floja. Sal a cielo abierto y espera un momento.');
  let p = [(lo - G.origen[1]) * M * cosO(), -(la - G.origen[0]) * M];
  // Sabemos que juegas dentro de la parcela: un error pequeño se devuelve a su borde.
  if (!dentro(p, PARCELA)) {
    const q = borde(p, PARCELA), d = dist(p, q);
    lejos = d > Math.max(12, ac * 1.5);
    if (lejos) avisa(`Estás a ${Math.round(d)} m del terreno. Acércate o vuelve a calibrar.`); else p = q;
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
  if (!G.origen) calibra();
}
function ponCasa() {
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  vigia = null; modo = 'casa'; lejos = false; cerrojo?.release?.(); cerrojo = null; ultima = null;
  if (!dentro(yo, PARCELA)) yo = borde(yo, PARCELA);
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
  G.origen = [la + puntoCal[1] / M, lo - puntoCal[0] / (M * Math.cos(la * Math.PI / 180))];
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
      const q = [x + rnd() * .5, y + rnd() * .5]; if (dentro(q, z) && !EDIFICIOS.some(e => dentro(q, e))) briznas.push([...q, rnd()]);
    }
  }
  briznas.sort((a, b) => a[1] - b[1]);
}
siembra();
const camino = (pts, cierra = true) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (cierra) c.closePath(); };
const bola = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); };
function casa(p, techo, sombra) {
  c.save(); c.translate(.5, .8); camino(p); c.fillStyle = '#35211a55'; c.fill(); c.restore();
  camino(p); c.fillStyle = techo; c.fill(); c.save(); c.clip(); c.strokeStyle = sombra; c.lineWidth = .18;
  for (let i = -40; i < 60; i += .9) { c.beginPath(); c.moveTo(p[0][0] + i, p[0][1] - 20); c.lineTo(p[0][0] + i - 12, p[0][1] + 30); c.stroke(); }
  c.restore(); camino(p); c.strokeStyle = '#35211a'; c.lineWidth = .28; c.stroke();
}
function mata([x, y, r], t) {
  const w = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : Math.sin(t / 500 + x) * .15;
  c.beginPath(); c.moveTo(x - .42, y); c.quadraticCurveTo(x - .3, y - .5, x - .45 + w, y - .9 - r * .3); c.lineTo(x - .1, y - .4); c.lineTo(x + w, y - 1.2 - r * .3); c.lineTo(x + .14, y - .4); c.lineTo(x + .5 + w, y - .85); c.quadraticCurveTo(x + .3, y - .4, x + .42, y); c.closePath();
  c.fillStyle = r > .5 ? '#4f8a35' : '#66a13e'; c.fill();
}
let antes = 0;
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (t - antes) / 1000); antes = t;
  if (!$('combate').hidden) return;
  if (modo === 'casa' && libre()) {
    const [jx, jy] = mando();
    if (jx || jy) { const p = [yo[0] + jx * 3.2 * dt, yo[1] + jy * 3.2 * dt]; if (dentro(p, PARCELA) && !dentro(p, CASA)) mueve(p, .3); }
  }
  const f = Math.min(1, dt * (modo === 'gps' ? 4 : 20)); pinta[0] += (yo[0] - pinta[0]) * f; pinta[1] += (yo[1] - pinta[1]) * f;
  const todo = vista !== 'mapa', z = todo ? Math.min(W / 32, (H - 240) / 42) : Math.max(15, Math.min(W, H) / 23);
  const cx = todo ? 0 : pinta[0], cy = todo ? 0 : pinta[1], g = Math.min(1, dt * 7);
  cam.x += (cx - cam.x) * g; cam.y += (cy - cam.y) * g; cam.z += (z - cam.z) * g;
  c.fillStyle = '#c69a68'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); c.lineJoin = c.lineCap = 'round';
  for (const [x, y, r] of matas) bola(x, y, r, '#a98a4c');
  for (const l of CAMINOS) { camino(l, false); c.strokeStyle = '#e6c899'; c.lineWidth = 4; c.stroke(); }
  camino(PARCELA); c.fillStyle = '#dcb67e'; c.fill(); c.strokeStyle = '#35211a'; c.lineWidth = .55; c.stroke(); c.strokeStyle = '#fff4dc'; c.lineWidth = .25; c.stroke();
  for (const p of zonas()) { camino(p); c.fillStyle = '#86b84d'; c.fill(); c.strokeStyle = '#4f8a35'; c.lineWidth = .15; c.stroke(); }
  casa(EDIFICIOS[0], '#b9805a', '#9b6644'); casa(EDIFICIOS[1], '#a99c92', '#8f857d'); casa(EDIFICIOS[2], '#b9805a', '#9b6644'); casa(CASA, '#d0693f', '#b4522d');
  let yoPintado = todo && !(modo === 'gps' && G.origen);
  for (const b of briznas) { if (!yoPintado && b[1] > pinta[1]) { jugador(t); yoPintado = true; } mata(b, t); }
  if (!yoPintado) jugador(t);
  for (const [x, y, r] of ARBOLES) { bola(x + r * .15, y + r * .25, r, '#35211a44'); bola(x, y, r, '#3d6b35'); bola(x - r * .2, y - r * .25, r * .62, '#558744'); }
  if (trazo?.length > 1) { camino(trazo, false); c.strokeStyle = '#d9482b'; c.lineWidth = .35; c.stroke(); }
  if (puntoCal && vista === 'calibrar') { bola(...puntoCal, 1.1, '#fff'); bola(...puntoCal, .75, '#d9482b'); }
  c.restore();
}
function jugador(t) {
  const [x, y] = pinta, s = dist(yo, pinta) > .05 ? Math.abs(Math.sin(t / 110)) * .18 : 0;
  if (modo === 'gps') { c.beginPath(); c.arc(x, y, Math.min(prec, 12), 0, 7); c.fillStyle = '#ffffff33'; c.fill(); }
  c.beginPath(); c.ellipse(x, y, .65, .28, 0, 0, 7); c.fillStyle = '#35211a66'; c.fill();
  c.lineWidth = .14; c.strokeStyle = '#35211a';
  c.beginPath(); c.roundRect(x - .5, y - 1.35 - s, 1, 1.2, .35); c.fillStyle = '#d9482b'; c.fill(); c.stroke();
  bola(x, y - 1.7 - s, .55, '#f0c39a'); c.stroke();
  c.beginPath(); c.ellipse(x, y - 1.95 - s, .95, .26, 0, 0, 7); c.fillStyle = '#f5d98b'; c.fill(); c.stroke();
  c.beginPath(); c.arc(x, y - 2 - s, .5, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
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
  if (vista === 'calibrar' && !calibrando) { puntoCal = dentro(p, PARCELA) ? p : borde(p, PARCELA); $('cSi').disabled = false; avisa('Si estás justo ahí, pulsa «Estoy aquí».', 0); }
  if (vista === 'editar') { trazo = [p]; cv.setPointerCapture(e.pointerId); }
};
cv.onpointermove = e => { if (trazo) { const p = aMapa(e); if (dist(p, trazo.at(-1)) > .4) trazo.push(p); } };
cv.onpointercancel = () => trazo = null;
cv.onpointerup = () => {
  if (!trazo) return;
  const l = trazo; trazo = null;
  const area = Math.abs(l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  if (l.length < 5) { const q = zonas().filter(z => !dentro(l[0], z)); if (q.length < zonas().length) { G.zonas = q; avisa('Zona borrada.'); } }
  else if (area < 12) return avisa('Demasiado pequeña para el GPS. Hazla más grande.');
  else { G.zonas = [...zonas(), l]; avisa('Hierba plantada.'); }
  guarda(); siembra();
};
$('bZonas').onclick = () => { verVista('editar'); avisa('Rodea una zona con el dedo para plantar. Toca una para borrarla.', 0); };
$('eBorrar').onclick = () => { G.zonas = []; guarda(); siembra(); };
$('eReset').onclick = () => { G.zonas = null; guarda(); siembra(); };
$('eListo').onclick = () => verVista('mapa');
$('bModo').onclick = () => modo === 'gps' ? ponCasa() : ponGPS();
$('cNo').onclick = () => G.origen ? verVista('mapa') : ponCasa();
$('cSi').onclick = fijaCal;

/* ---------- Hojas ---------- */
function abre(h) { $('hojaIn').innerHTML = h; $('hoja').hidden = false; $('hoja').scrollTop = 0; }
const cierra = () => $('hoja').hidden = true;
const tipo = e => `<span class="tipo ${ESPECIES[e].t}">${ESPECIES[e].t}</span>`;
function inicio() {
  abre(`<h2>Algo se mueve en la maleza</h2><p>Camina por la hierba alta de tu terreno, encuentra criaturas y gánate su confianza. ¿Quién te acompaña?</p><div class="lista">${['ascuruga', 'lotocroa', 'nutrial'].map(e => `<button data-e="${e}">${ESPECIES[e].s}${ESPECIES[e].n}<br>${tipo(e)}</button>`).join('')}</div><p>Brasa vence a Tierra, Tierra a Marea y Marea a Brasa. Hay dos tipos más ahí fuera.</p>`);
  $('hojaIn').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { G.equipo = [nuevo(b.dataset.e, 3)]; G.activo = 0; G.vistos[b.dataset.e] = 2; guarda(); cierra(); avisa('Prueba con el mando, o pulsa «Usar GPS» y sal al terreno.', 6000); });
}
function cuaderno() {
  const n = Object.values(G.vistos).filter(v => v === 2).length;
  abre(`<h2>Cuaderno</h2><p>${n} de ${Object.keys(ESPECIES).length} especies amigas. Toca a quien quieras llevar delante.</p><div class="lista">${G.equipo.map((b, i) => `<button data-i="${i}" class="${i === G.activo ? 'act' : ''}">${ESPECIES[b.e].s}${ESPECIES[b.e].n} nv. ${b.nv}<br>${tipo(b.e)} ${b.v}/${vidaMax(b)}</button>`).join('')}</div><p>Para curar a todos, pasa junto a la casa.</p><h2>Especies</h2><div class="lista">${Object.entries(ESPECIES).map(([k, e]) => `<button data-k="${k}" class="${G.vistos[k] ? '' : 'no'}">${e.s}${G.vistos[k] ? e.n : '¿?'}</button>`).join('')}</div><p id="dato"></p><div class="pie">${modo === 'gps' ? '<button id="reCal">Volver a calibrar el GPS</button>' : ''}<button class="ok" id="cerrar">Volver al mapa</button></div>`);
  $('hojaIn').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { G.activo = +b.dataset.i; guarda(); const y = $('hoja').scrollTop; cuaderno(); $('hoja').scrollTop = y; });
  $('hojaIn').querySelectorAll('[data-k]').forEach(b => b.onclick = () => $('dato').textContent = G.vistos[b.dataset.k] ? `${ESPECIES[b.dataset.k].d} ${ESPECIES[b.dataset.k].t}: fuerte contra ${VENCE[ESPECIES[b.dataset.k].t].join(' y ')}.` : 'Aún no la has visto.');
  $('cerrar').onclick = cierra; if ($('reCal')) $('reCal').onclick = () => { cierra(); calibra(); };
}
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
  if (mio().v <= 0) { const i = G.equipo.findIndex(b => b.v > 0); if (i < 0) return avisa('Tu equipo está agotado. Descansa junto a la casa.'); G.activo = i; }
  R = nuevo(e, Math.max(2, mio().nv + elige([-1, -1, 0, 0, 1]) + (raro ? 1 : 0)));
  G.vistos[e] ||= 1; guarda(); palo = [0, 0]; bolita.style.transform = '';
  $('bRival').className = 'bicho b1'; $('bMio').className = 'bicho b2'; $('bRival').innerHTML = ESPECIES[e].s; $('bMio').innerHTML = ESPECIES[mio().e].s;
  $('combate').hidden = false; ocupado = false; fichas(); navigator.vibrate?.([80, 60, 160]); pip(330, 440, 330, 550);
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
    if (i < 0) { await di('Volvéis a casa. Descansa junto a ella para curar al equipo.', 2000); return sale(); }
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

ponCasa(); if (!G.equipo.length) inicio();
requestAnimationFrame(cuadro);
}
