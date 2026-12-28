'use strict';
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


/* ---------- Partida (solo en este móvil) ---------- */
const CLAVE = 'maleza1';
let G = { piezas: null, seis: [], victorias: 0, cajas: null, origen: null, mapas: [], actual: 0 };
const DEMO = /[?&]yo=demo/.test(location.search); // los móviles de demo.html no leen ni tocan la partida guardada
if (!DEMO) try { G = { ...G, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch {}
const guarda = () => { if (!DEMO) try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch {} };
// Mapa activo. El primero, dibujado a mano, es el 0; los demás salen de «Crear mapa».
let D; // el propio G hace de mapa 0
let I = G; // piezas y equipo en uso: los de la partida en solitario o los de la sala (grupo.js)
const enSala = () => !!Sala.S.clave;
let limite, foto = null, cuadroP = null;
const cajas = () => enSala() ? Sala.S.sala?.cajas || [] : (D.cajas || []).filter(k => k.t < Date.now()); // las recogidas vuelven al rato, en otro sitio
const generado = () => D !== G;
const edificios = () => generado() ? D.edif : [CASA, ...EDIFICIOS];
// El mapa 0 no tiene los mismos datos que los generados: aquí se le da la misma forma.
const terreno = () => generado() ? D : { r: 25, lim: PARCELA, edif: [CASA, EDIFICIOS[0]], caminos: [], agua: [], zonas: D.zonas };
const reparte = () => { D.cajas = Mapas.sitios(terreno(), foto, Mapas.cuantas(terreno()), [yo, ...(generado() ? [D.camp] : [])]); guarda(); };
const VUELVE = [30, 60]; // segundos que tarda en salir otra caja

/* ---------- Estado del mapa ---------- */
let modo = 'casa', vista = 'mapa'; // vista: mapa | editar | zonas | calibrar
let yo = [0, 0], pinta = [0, 0], entero = false;
// Caja dorada: sale de vez en cuando y se va. Su reloj solo corre con el mapa delante.
const ORO_CADA = [150, 270];
let oro = null, oroEn = az(90, 150);
function relojOro(s) {
  if (enSala()) return pintaOro();
  if (!libre() || lejos || !G.piezas || !D.cajas) return;
  if (oro) { oro.queda -= s; if (oro.queda <= 0) { oro = null; oroEn = az(...ORO_CADA); avisa('La caja dorada se ha esfumado. Ya saldrá otra.'); } }
  else if ((oroEn -= s) <= 0) {
    const p = Mapas.sitios(terreno(), foto, 1, [yo, ...D.cajas.map(k => [k.x, k.y])])[0]; if (!p) { oroEn = 30; return; }
    oro = { ...p, queda: Math.round(Math.max(90, dist([p.x, p.y], yo) + 60)) }; // tiempo de sobra para llegar andando
    avisa('¡Caja dorada! Corre, que se va.', 5000); navigator.vibrate?.([80, 60, 80, 60, 200]); suena('oro');
  }
  pintaOro();
}
function pintaOro() {
  const t = oro && Math.max(0, Math.ceil(oro.queda)), txt = oro ? `Caja dorada a ${Math.round(dist([oro.x, oro.y], yo))} m · ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}` : '';
  $('oro').hidden = !oro; if ($('oro').textContent !== txt) $('oro').textContent = txt;
}
let lejos = false, puntoCal = null, trazo = null, vigia = null, ultima = null, primera = true, prec = 0, calibrando = false;
const libre = () => vista === 'mapa' && $('combate').hidden && $('hoja').hidden;
let tAviso;
function avisa(t, ms = 3500, html) { html ? $('aviso').innerHTML = html : $('aviso').textContent = t; clearTimeout(tAviso); if (ms) tAviso = setTimeout(() => $('aviso').textContent = '', ms); }

const encima = p => { const alcance = modo === 'gps' ? Math.max(4, Math.min(7, prec * .8)) : 1.8; return [...(oro ? [oro] : []), ...cajas()].find(k => dist([k.x, k.y], p) < alcance); };
function mueve(p) {
  yo = p;
  if (!libre() || lejos || !I.piezas) return;
  const k = encima(p);
  if (k) enSala() ? pideCaja(k) : recoge(k);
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
  primera = false;
  mueve([yo[0] + (p[0] - yo[0]) * k, yo[1] + (p[1] - yo[1]) * k]);
}
function falloGPS(e) {
  if (e.code === 1) { if (!enSala()) ponCasa(); avisa('Sin permiso de ubicación. Actívalo en los ajustes del navegador.', 7000); }
  else avisa('Buscando satélites…');
}
let cerrojo = null;
async function despierta() { if (cerrojo && !cerrojo.released) return; try { cerrojo = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && (modo === 'gps' || enSala())) despierta(); }); // andando o en una sala, la pantalla no se apaga
const rotula = (el, h) => { if (el.dataset.h === h) return false; el.dataset.h = h; el.innerHTML = h; return true; };
function barra() { const s = enSala(); rotula($('bCompite'), s ? 'Retar' : 'Competir'); rotula($('bMapas'), s ? 'Ranking' : 'Mapas'); $('bModo').hidden = s; $('bModo').textContent = modo === 'gps' ? 'Jugar en casa' : 'Usar GPS'; }
function ponGPS() {
  if (!navigator.geolocation) return avisa('Este navegador no tiene GPS.');
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  if (vista === 'zonas') verVista('mapa');
  modo = 'gps'; primera = true; $('joy').hidden = true; barra(); $('senal').textContent = 'Buscando GPS…';
  vigia = navigator.geolocation.watchPosition(lectura, falloGPS, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  despierta();
  if (!D.origen) calibra();
}
function ponCasa() {
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  vigia = null; modo = 'casa'; lejos = false; ultima = null;
  if (enSala()) despierta(); else { cerrojo?.release?.(); cerrojo = null; }
  if (!dentro(yo, limite)) yo = borde(yo, limite);
  $('joy').hidden = false; barra(); $('senal').textContent = enSala() ? 'Con mando' : 'Modo casa'; verVista('mapa');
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
  guarda(); primera = true; yo = [...puntoCal]; verVista('mapa');
  avisa('¡Listo! Ve a por las cajas. Mira por dónde pisas.', 6000);
}
function verVista(v) {
  vista = v; trazo = null;
  $('barra').hidden = v !== 'mapa'; $('barraEdit').hidden = v !== 'editar'; $('barraZona').hidden = v !== 'zonas'; $('barraCal').hidden = v !== 'calibrar';
  $('joy').hidden = v !== 'mapa' || modo !== 'casa';
  if (v === 'mapa') avisa('', 0);
}

/* ---------- Dibujo ---------- */
const cv = $('mapa'); let c = cv.getContext('2d'); // final.js lo cambia un momento para dibujar a quien gana
let W, H, cam = { x: 0, y: 0, z: 14 };
// Nitidez: en móviles que no llegan a unos 38 fotogramas por segundo baja sola (2, 1,5 y 1) y se recuerda una semana. ?lite=1 la deja al mínimo.
let tope = 2; try { const [v, t] = JSON.parse(localStorage.getItem('maleza.res') || '[]'); if ([1, 1.5].includes(v) && Date.now() - t < 6048e5) tope = v; } catch {} if (/[?&]lite=1/.test(location.search)) tope = 1;
const nitidez = () => Math.min(devicePixelRatio || 1, tope);
let ritmo = [0, 0];
function vigilaRitmo(ms) {
  if (ms > 250 || nitidez() <= 1) return void (ritmo = [0, 0]); // venía de una pausa, o ya no se puede bajar más
  ritmo[0] += ms; if (++ritmo[1] < 100) return; const media = ritmo[0] / 100; ritmo = [0, 0]; if (media < 26) return;
  tope = nitidez() > 1.5 ? 1.5 : 1; mide(); if (!DEMO) try { localStorage.setItem('maleza.res', JSON.stringify([tope, Date.now()])); } catch {}
}
function mide() { const d = nitidez(); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', mide); mide();
const camino = (pts, cierra = true) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (cierra) c.closePath(); };
const bola = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); };
const DIBUJADO = { r: 80, edif: [CASA, ...EDIFICIOS], caminos: CAMINOS.map(l => [4.5, l, 1]), agua: [], verde: [PARCELA] }; // el mapa hecho a mano, con la misma maqueta que los de verdad
const COPAS = ARBOLES.map(([x, y]) => PALETA.copas[Pintor.azar(x, y) * 3 | 0]);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let antes = 0;
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const quieta = !$('hoja').hidden; if (quieta && t - antes < 60) return; // con una hoja encima basta con unas 15 veces por segundo
  const dt = Math.min(quieta ? .1 : .05, (t - antes) / 1000); if (libre() && !document.hidden) vigilaRitmo(t - antes); else ritmo = [0, 0]; relojOro(Math.min(1, (t - antes) / 1000)); antes = t;
  if (!$('combate').hidden || !$('final').hidden) return;
  if (modo === 'casa' && libre()) {
    const [jx, jy] = mando(), vel = generado() ? 5 : 3.2;
    if (jx || jy) { if ((andado += vel * dt) > 4) mano.hecho('palo'); const p = [yo[0] + jx * vel * dt, yo[1] + jy * vel * dt]; if (dentro(p, limite) && (!edificios().some(e => dentro(p, e)) || edificios().some(e => dentro(yo, e)))) mueve(p); }
  }
  const f = Math.min(1, dt * (modo === 'gps' ? 4 : 20)); pinta[0] += (yo[0] - pinta[0]) * f; pinta[1] += (yo[1] - pinta[1]) * f;
  const todo = vista !== 'mapa' || entero, [mx, my, mw, mh] = marco, z = todo ? Math.min(W / (mw + 6), (H - 240) / (mh + 6)) : zJuego();
  const cx = todo ? mx : pinta[0], cy = todo ? my : pinta[1], g = Math.min(1, dt * 7);
  cam.x += (cx - cam.x) * g; cam.y += (cy - cam.y) * g; cam.z += (z - cam.z) * g;
  const tapa = !!cuadroP && Pintor.cubre(cuadroP, cam, W / 2 / cam.z, H / 2 / cam.z); if (!tapa) { c.fillStyle = '#c69a68'; c.fillRect(0, 0, W, H); }
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); c.lineJoin = c.lineCap = 'round';
  suelo(tapa); if (generado()) campamento(t);
  const kc = todo ? Math.max(1.1, 17 / cam.z) : 1.1; // en la vista completa, tamaño de icono
  if (vista === 'zonas') pintaZonas(); // en partida no las ve nadie, tampoco el anfitrión
  const cosas = [...(vista === 'zonas' ? [] : cajas()), ...(oro ? [oro] : [])].map(k => [k.y, () => Pintor.caja(c, k.x, k.y, k === oro ? kc * 1.35 : kc, quieto ? 0 : t, k === oro)]);
  if (enSala()) otros(t, dt, cosas);
  if (vista === 'mapa' || modo === 'gps' && D.origen) cosas.push([pinta[1], () => jugador(t)]);
  cosas.sort((a, b) => a[0] - b[0]).forEach(k => k[1]()); // de atrás adelante
  if (!generado()) ARBOLES.forEach(([x, y, r], i) => r && Pintor.arbol(c, x, y, r, COPAS[i]));
  if (trazo?.length > 1) { const z = vista === 'zonas'; camino(trazo, z); if (z) { c.fillStyle = '#ffd84a55'; c.fill(); } c.strokeStyle = z ? '#fff' : '#d9482b'; c.lineWidth = z ? 4 / cam.z : .35; c.stroke(); }
  if (puntoCal && vista === 'calibrar') { bola(...puntoCal, 1.1, '#fff'); bola(...puntoCal, .75, '#d9482b'); }
  c.restore();
  if (vista === 'mapa' && !entero) brujula();
}
const zJuego = () => Math.max(16, Math.min(W, H) / 23);
let marco = [0, 0, 26, 36];
function encuadra() { const x = limite.map(p => p[0]), y = limite.map(p => p[1]), a = Math.min(...x), b = Math.max(...x), d = Math.min(...y), e = Math.max(...y); marco = [(a + b) / 2, (d + e) / 2, b - a, e - d]; }
function suelo(tapa) {
  const r = cuadroP?.r || D.r || 70;
  if (!tapa) { c.fillStyle = '#5c8a48'; c.fillRect(-r * 4, -r * 4, r * 8, r * 8); }
  if (cuadroP) Pintor.dibuja(c, cuadroP, cam, W / 2 / cam.z, H / 2 / cam.z, tapa);
  c.beginPath(); c.rect(-r * 4, -r * 4, r * 8, r * 8); limite.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = '#1f3a2c96'; c.fill('evenodd');
  camino(limite); for (const [q, w] of [['#8a5a34', .9], ['#fff3d6', .62], ['#ee6a4e', .26]]) { c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
}
function campamento(t) {
  if (Arte.hojas.mapa) {
    const [x, y] = D.camp; c.fillStyle = SOMBRA; for (const [a, b, l, h] of [[.3, .35, 2.7, .75], [3.3, .85, 1.35, .42]]) { c.beginPath(); c.ellipse(x + a, y + b, l, h, 0, 0, 7); c.fill(); }
    Arte.pinta(c, 'tienda', x - .2, y + .6, 5); Arte.pinta(c, 'fuego' + (quieto ? 0 : (t / 190 | 0) % 2), x + 3.2, y + 1.15, 2.3); return;
  }
  const [x, y] = D.camp, f = quieto ? 0 : Math.sin(t / 130) * .15, tri = (col, ...p) => { camino(p.map(([a, b]) => [x + a, y + b])); c.fillStyle = col; c.fill(); };
  c.fillStyle = SOMBRA; c.beginPath(); c.ellipse(x + .5, y + .5, 2.9, .9, 0, 0, 7); c.fill(); c.lineWidth = .13; c.strokeStyle = TINTA;
  tri('#e0563a', [-2.2, .4], [-.7, -2.6], [.6, .4]); c.stroke(); tri('#a8351f', [.6, .4], [-.7, -2.6], [1.5, -.1]); c.stroke();
  tri('#f58a5c', [-2, .3], [-.8, -2.2], [-1.35, .3]); tri('#3a1c16', [-1, .4], [-.7, -1.5], [.05, .4]); c.stroke();
  for (const a of [1.7, 2.1, 2.5, 2.9]) { c.beginPath(); c.ellipse(x + a, y + .75, .24, .17, 0, 0, 7); c.fillStyle = '#b5a897'; c.fill(); c.stroke(); }
  const ll = (k, q) => { const a = x + 2.3, b = y + .7; c.beginPath(); c.moveTo(a - .55 * k, b); c.quadraticCurveTo(a - .6 * k, b - .8 * k, a + f, b - 1.7 * k - f); c.quadraticCurveTo(a + .65 * k, b - .8 * k, a + .55 * k, b); c.closePath(); c.fillStyle = q; c.fill(); };
  ll(1, '#f07a2a'); c.stroke(); ll(.6, '#ffd95a');
}
// Flecha hacia la caja más cercana cuando no se ve en pantalla.
function brujula() {
  let q = null, d = 1e9; for (const k of oro ? [oro] : cajas()) { // la dorada manda
    const e = dist([k.x, k.y], pinta); if (e < d) d = e, q = [k.x, k.y]; }
  if (!q) return;
  const px = (q[0] - cam.x) * cam.z, py = (q[1] - cam.y) * cam.z; if (Math.abs(px) < W / 2 - 30 && Math.abs(py) < H / 2 - 150) return;
  const a = Math.atan2(py, px), k = Math.min((W / 2 - 42) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - (modo === 'casa' && a > 0 ? 305 : 185)) / Math.abs(Math.sin(a) || 1e-6)), x = W / 2 + Math.cos(a) * k, y = H / 2 + Math.sin(a) * k;
  c.save(); c.translate(x, y); c.fillStyle = oro ? '#ffe89a' : '#fff4dc'; c.strokeStyle = TINTA; c.lineWidth = 3;
  c.save(); c.rotate(a); const s = ARTE.indica, bien = Arte.pinta(c, oro ? 'indicaOro' : 'indica', 0, 0, 52 * s[2] / s[3], s[3] / 2 / s[2], .5); c.restore(); // el centro del círculo es el del dibujo
  if (!bien) { c.beginPath(); c.arc(0, 0, 25, 0, 7); c.fill(); c.stroke(); }
  if (!bien) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(37, 0); c.lineTo(24, -9); c.lineTo(24, 9); c.closePath(); c.fillStyle = oro ? '#ffc928' : '#d39a5b'; c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = TINTA; c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.round(d) + ' m', 0, 1); c.restore();
}
function jugador(t) {
  if (Math.abs(yo[0] - pinta[0]) > .04) mira = Math.sign(yo[0] - pinta[0]);
  const col = enSala() && Sala.mio() || Sala.S.av;
  if (vista !== 'mapa' || entero) return chincheta(pinta, col);
  c.save(); c.translate(...pinta); c.scale(PERSONA, PERSONA);
  if (modo === 'gps') { c.beginPath(); c.arc(0, 0, Math.min(prec, 12) / PERSONA, 0, 7); c.fillStyle = '#ffffff2b'; c.fill(); }
  figura(t, dist(yo, pinta) > .05, mira, col); c.restore();
}
const PERSONA = 1.1; // algo más grandes que de verdad, para que se vean las caras
function chincheta(p, y, k = 1) {
  const col = VIVOS[y.c]; c.save(); c.translate(...p); c.scale(k, k); c.scale(1 / cam.z, 1 / cam.z); c.lineWidth = 2.5; c.strokeStyle = TINTA;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-4, -9, -12, -13, -12, -22); c.arc(0, -22, 12, Math.PI, 0); c.bezierCurveTo(12, -13, 4, -9, 0, 0); c.closePath(); c.fillStyle = col; c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -22, 4.5, 0, 7); c.fillStyle = '#fff4dc'; c.fill(); c.lineWidth = 2; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#ffffff99'; c.beginPath(); c.arc(0, -22, 8.6, 3.5, 4.6); c.stroke(); c.restore();
}
let mira = 1;
const tono = (hex, k) => '#' + [1, 3, 5].map(i => Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k + (k > 1 ? 14 : 0) | 0).toString(16).padStart(2, '0')).join('');
function figura(t, anda, mira, y) { // y: jugador o aspecto { c: camiseta, pi: piel, pe: peinado, so: sombrero }
  const paso = anda && !quieto ? [1, 0, 2, 0][(t / 130 | 0) % 4] : 0, col = VIVOS[y.c];
  if (Arte.hojas.explorador) { c.fillStyle = SOMBRA; c.beginPath(); c.ellipse(.1, .02, .75, .25, 0, 0, 7); c.fill(); c.save(); c.scale(mira, 1); Arte.persona(c, y, paso, 0, .06, 2.32); c.restore(); return; }
  const p = anda && !quieto ? Math.sin(t / 95) : 0, s = Math.abs(p) * .12;
  const caja = (x, y, w, h, q, r = .14) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = q; c.fill(); c.stroke(); };
  c.fillStyle = SOMBRA; c.beginPath(); c.ellipse(.15, .06, .75, .28, 0, 0, 7); c.fill();
  c.save(); c.scale(mira, 1); c.lineWidth = .11; c.strokeStyle = TINTA;
  caja(-.38, -.5 - Math.max(0, p) * .16, .33, .52, '#5b4030'); caja(.05, -.5 - Math.max(0, -p) * .16, .33, .52, '#5b4030');
  c.translate(0, -s);
  caja(-.72, -1.25, .42, .72, '#6f8f3d', .18); // mochila
  caja(-.45, -1.35, .9, .95, col, .28); c.fillStyle = tono(col, .75); c.beginPath(); c.roundRect(mira > 0 ? .12 : -.4, -1.28, .28, .82, .14); c.fill();
  caja(.02 + p * .12, -1.2, .27, .62, tono(col, 1.12), .13); caja(-.36, -1.45, .74, .24, '#f7c948', .1);
  c.beginPath(); c.arc(.04, -1.78, .47, 0, 7); c.fillStyle = '#f0c39a'; c.fill(); c.stroke();
  c.fillStyle = TINTA; for (const a of [.08, .33]) { c.beginPath(); c.ellipse(a, -1.7, .055, .085, 0, 0, 7); c.fill(); }
  c.fillStyle = '#e58a6c88'; c.beginPath(); c.arc(.36, -1.55, .08, 0, 7); c.fill();
  c.beginPath(); c.ellipse(.02, -2, .92, .25, 0, 0, 7); c.fillStyle = '#d9b35e'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-.46, -2.02); c.quadraticCurveTo(-.42, -2.6, .02, -2.58); c.quadraticCurveTo(.48, -2.6, .5, -2.02); c.quadraticCurveTo(.02, -1.9, -.46, -2.02); c.closePath(); c.fillStyle = '#f5d98b'; c.fill(); c.stroke();
  c.strokeStyle = tono(col, .75); c.lineWidth = .13; c.beginPath(); c.moveTo(-.4, -2.12); c.quadraticCurveTo(.02, -2, .44, -2.12); c.stroke();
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
  if (vista === 'editar' || vista === 'zonas') { trazo = [p]; zCentro = p; cv.setPointerCapture(e.pointerId); }
};
cv.onpointermove = e => { if (trazo) { const p = aMapa(e); if (vista === 'zonas' && redondo) { const r = dist(p, zCentro); trazo = r * cam.z < 12 ? [zCentro] : circulo(r).filter((_, i) => i % 2 === 0).map(q => [q[0] + zCentro[0], q[1] + zCentro[1]]); return; } if (dist(p, trazo.at(-1)) > 5 / cam.z) trazo.push(p); } };
cv.onpointercancel = () => trazo = null;
cv.onpointerup = () => {
  if (!trazo) return;
  const l = trazo; trazo = null;
  if (vista === 'zonas') return ponZona(l);
  if (marcando) return ponLimite(l, area(l));
  if (l.length > 4) return avisa('Toca un punto para poner una caja, o una caja para quitarla.');
  const p = l[0], q = D.cajas.filter(k => k.t < Date.now()).find(k => dist([k.x, k.y - .5], p) < 20 / cam.z);
  if (q) { D.cajas = D.cajas.filter(k => k !== q); avisa('Caja quitada.'); }
  else if (!dentro(p, limite)) return avisa('Ahí no: queda fuera del terreno.');
  else { D.cajas.push({ x: +p[0].toFixed(2), y: +p[1].toFixed(2), t: 0 }); avisa('Caja puesta.'); }
  guarda();
};
let marcando = false;
const pistaEdit = () => avisa('Toca un punto para poner una caja, o una caja para quitarla.', 0);
const replanta = reparte;
function ponLimite(l, sup) {
  marcando = false; $('eLim').classList.remove('ok');
  if (l.length < 5) { delete D.lim; avisa('Límites quitados: vale todo el círculo.'); }
  else if (sup < 80) return avisa('Demasiado pequeño para el GPS. Márcalo más grande.');
  else { D.lim = l.map(p => dist(p, [0, 0]) > D.r ? borde(p, circulo(D.r)) : p.map(v => +v.toFixed(2))); avisa('Límites marcados. Las cajas salen solo dentro.'); }
  limite = D.lim || circulo(D.r);
  D.camp = Mapas.hueco(D, dentro(D.camp, limite) ? D.camp : limite.reduce((s, p) => [s[0] + p[0] / limite.length, s[1] + p[1] / limite.length], [0, 0]));
  if (modo === 'casa' && !dentro(yo, limite)) { yo = [...D.camp]; }
  encuadra(); replanta();
  if (!D.cajas.length) avisa('No he encontrado sitio libre para las cajas. Ponlas tú con el dedo.', 6000);
}
/* ---------- Zonas: dónde pueden salir las cajas ---------- */
let zCentro = null, redondo = false, zFin = null;
const pistaZonas = () => { const n = D.zonas?.length || 0; avisa(n ? `${n} zona${n > 1 ? 's' : ''}: las cajas solo saldrán dentro. Dibuja más, o toca una para quitarla.` : redondo ? 'Pon el dedo en el centro y arrastra para hacer el círculo.' : 'Rodea con el dedo los sitios donde pueden salir cajas. Si no marcas nada, valdrá todo el mapa.', 0); };
function pintaZonas() {
  for (const z of D.zonas || []) { camino(z); c.fillStyle = '#ffd84a4d'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 6 / cam.z; c.stroke(); c.strokeStyle = '#ffd84a'; c.lineWidth = 3 / cam.z; c.stroke(); }
}
function ponZona(l) {
  if (l.length < 5) { // un toque: quita la zona que haya debajo
    const i = (D.zonas || []).findLastIndex(z => dentro(l[0], z)); if (i >= 0) { D.zonas = D.zonas.filter((_, k) => k !== i); suena('off'); } return pistaZonas();
  }
  const cada = Math.max(1, Math.ceil(l.length / 60)), z = l.filter((_, i) => i % cada === 0).map(p => (dentro(p, limite) ? p : borde(p, limite)).map(v => +v.toFixed(1)));
  if (area(z) < 60) return avisa('Demasiado pequeña: con el GPS no se acertaría. Hazla más grande.', 0);
  if ((D.zonas?.length || 0) >= 12) return avisa('Ya hay 12 zonas, el máximo. Toca una para quitarla.', 0);
  D.zonas = [...(D.zonas || []), z]; suena('drop'); navigator.vibrate?.(30); pistaZonas();
}
const herramienta = r => { redondo = r; $('zMano').classList.toggle('act', !r); $('zCirc').classList.toggle('act', r); pistaZonas(); };
function zonas(fin, previo) { // fin: qué hacer al acabar; previo: aviso que se lee antes que la ayuda
  zFin = fin; cierra(); verVista('zonas'); herramienta(false);
  if (previo) { avisa(previo, 0); setTimeout(() => vista === 'zonas' && $('aviso').textContent === previo && pistaZonas(), 5000); }
}
$('zMano').onclick = () => herramienta(false); $('zCirc').onclick = () => herramienta(true);
$('zBorra').onclick = () => { D.zonas = []; pistaZonas(); };
$('zListo').onclick = () => { D.vz = Date.now(); verVista('mapa'); const f = zFin; zFin = null; f?.(); };
const zonasSolo = previo => zonas(() => { reparte(); entero = true; const n = cajas().length; avisa(n ? 'Listo. Toca el mapa para acercarte.' : 'No cabe ninguna caja en esas zonas. Hazlas más grandes.', 5000); }, previo);
const editar = () => { marcando = false; $('eLim').classList.remove('ok'); $('eLim').hidden = !generado(); verVista('editar'); pistaEdit(); };
$('eBorrar').onclick = () => { D.cajas = []; guarda(); };
$('eReset').onclick = replanta;
$('eLim').onclick = () => { marcando = !marcando; $('eLim').classList.toggle('ok', marcando); if (marcando) avisa('Rodea tu terreno con el dedo. Toca sin arrastrar para quitar los límites.', 0); else pistaEdit(); };
$('eListo').onclick = () => verVista('mapa');
$('bAjustes').onclick = () => enSala() ? hojaSala() : ajustes(cierra);
function ajustes(volver) { // en la sala lleva también su código y la salida, como en Pique
  abre(`<h2>Ajustes</h2><div class="sonido aju">${enSala() ? `<p class="cod">Sala <b>${Sala.S.clave}</b></p>` : ''}${MANDOS()}${enSala() ? '<button id="ajSal">Salir de la sala</button>' : ''}<a id="ajSobre" href="https://sobremesa10bc.vercel.app/"><span>Volver a Sobremesa</span><img src="img/sobremesa.png" alt="" width="34" height="34"></a></div><div class="pie"><button id="ajNo">Cerrar</button></div>`);
  ataSonido(); $('ajNo').onclick = volver; seguro('ajSal', salir);
  const l = $('ajSobre'); l.onclick = e => { if (l.dataset.si) return; e.preventDefault(); l.dataset.si = 1; l.firstElementChild.textContent = '¿Salir? Toca otra vez'; setTimeout(() => { delete l.dataset.si; l.firstElementChild.textContent = 'Volver a Sobremesa'; }, 3500); };
}
$('bModo').onclick = () => modo === 'gps' ? ponCasa() : ponGPS();
$('cNo').onclick = () => D.origen ? verVista('mapa') : ponCasa();
$('cSi').onclick = fijaCal;

/* ---------- Hojas ---------- */
let hojaDe = ''; // qué hoja de la sala está abierta, para refrescarla
function abre(h) { hojaDe = ''; $('hoja').className = ''; $('hojaIn').innerHTML = h; $('hoja').hidden = false; $('hoja').scrollTop = 0; }
const cierra = () => { hojaDe = ''; $('hoja').hidden = true; };
function inicio() {
  abre(`<h2>Piedra, papel o caja</h2><p>Hay cajas de cartón repartidas por el mapa. Ve andando hasta ellas, ábrelas y a ver qué te sale.</p><div class="lista tres">${Object.keys(TIPOS).map(t => `<div>${ficha(t + 1)}${TIPOS[t].n}</div>`).join('')}</div><p>Para empezar te llevas una de cada. Con ellas haces un equipo de hasta seis y compites.</p><div class="pie"><button class="ok" id="empieza">Empezar</button></div>`);
  $('empieza').onclick = () => { G.piezas = { piedra1: 1, papel1: 1, tijera1: 1 }; G.seis = ['piedra1', 'papel1', 'tijera1']; guarda(); listaMapas(); };
}
const orden = (a, b) => nivelDe(b) - nivelDe(a) || a.localeCompare(b);
const apunta = o => enSala() ? Sala.haz(o) : guarda();
// Cada pieza sale en un solo sitio: o en el equipo o en la reserva.
function equipo(cambio) { // cambio: pieza de la reserva que espera hueco con el equipo lleno
  const libres = p => I.piezas[p] - I.seis.filter(q => q === p).length, res = Object.keys(I.piezas).filter(p => libres(p) > 0).sort(orden), n = I.seis.length, total = res.reduce((a, p) => a + libres(p), 0);
  abre(`<div class="rueda"><div class="bloque"><h2>Tu equipo <span class="cta">${n} de 6</span></h2><p class="mini1">${cambio ? `<b>¿Cuál cambias por ${nombre(cambio)}?</b>` : n ? 'Compites con estas. Toca para quitar.' : 'Vacío. Mete piezas de la reserva.'}</p>
    <div class="seis ${cambio ? 'elige' : ''}">${Array.from({ length: 6 }, (_, i) => I.seis[i] ? `<button data-q="${i}">${ficha(I.seis[i])}</button>` : '<span class="hueco"></span>').join('')}</div>
    </div><div class="bloque"><h2>En la reserva <span class="cta">${total}</span></h2><p class="mini1">${!total ? 'Todas tus piezas están en el equipo.' : n < 6 ? 'Sin usar. Toca para meter en el equipo.' : 'Sin usar. Toca para cambiar por otra.'}</p>
    <div class="lista piezas">${res.map(p => `<div><button data-p="${p}" class="${p === cambio ? 'act' : ''}">${ficha(p, libres(p) > 1 ? `<i class="por">×${libres(p)}</i>` : '')}</button>${libres(p) >= 3 && nivelDe(p) < NIVELES ? `<button class="fus" data-f="${p}" aria-label="Fusionar tres: ${nombre(p)}">Fusionar</button>` : ''}</div>`).join('')}</div></div>
    ${modo === 'gps' ? '<div class="bloque"><button id="reCal">Volver a calibrar el GPS</button></div>' : ''}
    <details class="bloque aparte" id="prob" ${G.sinProb ? '' : 'open'}><summary><h2>Qué sale en las cajas</h2></summary><p>Piedra, papel y tijera, por igual. El nivel depende de la caja:</p>
    <table class="prob"><thead><tr><th>Nivel</th>${PROB.map((_, i) => `<th><b class="nv n${i + 1}">${i + 1}</b></th>`).join('')}</tr></thead><tbody>${[['Normal', PROB], ['Dorada', PROB_ORO]].map(([t, l]) => `<tr class="${l === PROB_ORO ? 'dor' : ''}"><th>${t}</th>${l.map(x => `<td>${x ? x + ' %' : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></details></div>
    <div class="pie fijo"><button class="ok" id="cerrar">Volver al mapa</button></div>`);
  const rueda = () => $('hojaIn').querySelector('.rueda'), otra = c => { if (!c) apunta({ k: 'seis', seis: [...I.seis] }); const y = rueda().scrollTop; equipo(c); rueda().scrollTop = c ? 0 : y; };
  $('hojaIn').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { cambio ? I.seis.splice(+b.dataset.q, 1, cambio) : I.seis.splice(+b.dataset.q, 1); otra(); });
  $('hojaIn').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p; if (I.seis.length < 6) { I.seis.push(p); otra(); } else otra(p === cambio ? undefined : p); });
  $('hojaIn').querySelectorAll('[data-f]').forEach(b => b.onclick = () => fusiona(b.dataset.f));
  $('prob').ontoggle = () => { G.sinProb = !$('prob').open; guarda(); };
  $('cerrar').onclick = cierra; if ($('reCal')) $('reCal').onclick = () => { cierra(); calibra(); };
}
// Tres iguales de la reserva hacen una del nivel siguiente. Se guarda antes de la animación.
async function fusiona(p) {
  const q = tipoDe(p) + (nivelDe(p) + 1), y = $('hojaIn').querySelector('.rueda').scrollTop;
  if (nivelDe(p) >= NIVELES || I.piezas[p] - I.seis.filter(x => x === p).length < 3) return;
  I.piezas[p] -= 3; if (!I.piezas[p]) delete I.piezas[p]; I.piezas[q] = (I.piezas[q] || 0) + 1; apunta({ k: 'fus', p });
  abre(`<div class="abrir premio fusion"><h2>Fusionando…</h2><div class="horno">${[0, 1, 2].map(i => `<div class="t${i}">${ficha(p)}</div>`).join('')}</div><p>Tres de nivel ${nivelDe(p)}</p></div>`);
  suena('fusion'); navigator.vibrate?.([30, 120, 40, 90, 50, 60, 60, 40, 70]); await espera(quieto ? 200 : 1250);
  suena('premio' + Math.max(3, nivelDe(q))); navigator.vibrate?.(200);
  abre(`<div class="abrir premio n${nivelDe(q)}"><h2>¡${nombre(q)}!</h2><div class="sale nace">${ficha(q)}${Array.from({ length: 10 }, (_, i) => `<i class="chispa" style="--a:${i * 36}deg"></i>`).join('')}</div><p>Va a la reserva.</p><div class="pie"><button class="ok" id="sigue">Volver al equipo</button></div></div>`);
  $('sigue').onclick = () => { equipo(); $('hojaIn').querySelector('.rueda').scrollTop = y; };
}
$('bEquipo').onclick = () => equipo();

/* ---------- Abrir una caja ---------- */
function recoge(k) {
  // Se guarda antes de la animación: si cierras a medias, la pieza ya es tuya.
  const dor = k === oro, p = sorteo(dor ? PROB_ORO : PROB), nueva = !G.piezas[p], entra = G.seis.length < 6;
  G.piezas[p] = (G.piezas[p] || 0) + 1; if (entra) G.seis.push(p);
  if (dor) { oro = null; oroEn = az(...ORO_CADA); $('oro').hidden = true; }
  else {
    const otra = Mapas.sitios(terreno(), foto, 1, [yo, ...D.cajas.filter(q => q !== k).map(q => [q.x, q.y])])[0] || { x: k.x, y: k.y };
    D.cajas = D.cajas.filter(q => q !== k); D.cajas.push({ ...otra, t: Date.now() + az(...VUELVE) * 1000 });
  }
  guarda(); abreCaja({ p, dor, nueva, entra });
}
function abreCaja({ p, dor, nueva, entra }) {
  palo = [0, 0]; bolita.style.transform = ''; navigator.vibrate?.([60, 40, 60]); suena('caja');
  abre(`<div class="abrir"><h2>${dor ? '¡La caja dorada!' : '¡Una caja!'}</h2><button id="cajon" aria-label="Abrir la caja">${Arte.img(dor ? 'oro' : 'caja')}</button><p>Tócala para abrirla</p></div>`);
  $('cajon').onclick = async () => {
    mano.hecho('cajon'); $('cajon').onclick = null; $('cajon').classList.add('tiembla'); suena('agita'); navigator.vibrate?.([30, 50, 30, 50, 30]); await espera(quieto ? 100 : 800);
    const nv = nivelDe(p); suena('premio' + nv); navigator.vibrate?.(60 * nv);
    abre(`<div class="abrir premio n${nv}"><h2>${nombre(p)}</h2><div class="sale">${ficha(p)}</div><p>${nueva ? '¡Nueva! ' : `Ya tienes ${I.piezas[p]}. `}${entra ? 'Se une a tu equipo.' : 'Va a la reserva.'}</p><div class="pie"><button class="ok" id="sigue">Seguir</button></div></div>`);
    $('sigue').onclick = () => { cierra(); if (enSala()) return; const n = cajas().length; avisa(n ? `Queda${n > 1 ? 'n' : ''} ${n} caja${n > 1 ? 's' : ''} en el mapa.` : 'No quedan cajas. En menos de un minuto saldrán más.'); };
  };
}

/* ---------- Mapas ---------- */
const esc = t => String(t).replace(/[&<>"']/g, x => `&#${x.charCodeAt()};`);
async function usaMapa(id, suyo) { // suyo: el mapa de una sala, que no es de este móvil
  D = suyo || G.mapas.find(m => m.id === id) || G; if (!suyo) { G.actual = generado() ? D.id : 0; guarda(); }
  foto = cuadroP = null; limite = generado() ? D.lim || circulo(D.r) : PARCELA; encuadra();
  yo = generado() ? Mapas.hueco(D, [D.camp[0] + 1, D.camp[1] + 3]) : P([[715, 425]])[0]; pinta = [...yo]; cam.x = yo[0]; cam.y = yo[1]; entero = false; primera = true; lejos = false; oro = null; oroEn = az(90, 150); $('oro').hidden = true;
  $('credito').hidden = !generado();
  if (generado() && D.foto) { const m = D; try { const b = await Mapas.fotos('get', m.id), i = b && await createImageBitmap(b); if (D === m) foto = i || null; } catch {} if (D !== m) return;
    if (!foto && suyo) { try { const f = await Mapas.bajaFoto(m, x => D === m && avisa(`Pintando el terreno… ${Math.round(x * 100)} %`, 0)); if (D === m) foto = f; } catch {} if (D !== m) return; avisa('', 0); }
    if (!foto) avisa(suyo ? 'La foto aérea no ha llegado: verás el mapa sencillo.' : 'No encuentro la foto de este mapa. Créalo otra vez para recuperarla.', 6000); }
  if (generado()) { const m = D, t = $('aviso').textContent; if (!t) avisa('Dibujando el mapa…', 0); await espera(50); if (D !== m) return; if (!t) avisa('', 0); }
  const suyoD = D; await Arte.listo; if (D !== suyoD) return;
  cuadroP = Pintor.prepara(generado() ? D : DIBUJADO, foto, Math.min(40, zJuego() * nitidez()));
  if (enSala()) return;
  if (!D.cajas || D.ritmo !== 2) { D.ritmo = 2; reparte(); } // los mapas de antes tenían menos cajas y más lentas
  if (modo === 'gps' && !D.origen && !(D === G && G.oculto)) calibra();
}
const LAPIZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/></svg>', CUBO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
const conLapiz = campo => `<span class="conLapiz">${campo}${LAPIZ}</span>`; // lo que se puede cambiar lleva siempre el lápiz
function listaMapas(que, cual) { // que: «nombre» o «borrar» sobre el mapa «cual»
  const todos = [...G.mapas.map(m => [m.id, m.nombre, `${m.r} m de radio`]), ...(G.oculto ? [] : [[0, G.nombre || 'Mi parcela', 'Dibujado a mano']])], hay = todos.some(([id]) => id === G.actual);
  const fila = ([id, n, d]) => id !== cual ? `<div class="mapa"><button data-m="${id}" class="fila ${id === G.actual ? 'act' : ''}"><b>${esc(n)}</b><small>${d}${id === G.actual ? ' · en uso' : ''}</small></button><button data-n="${id}" aria-label="Cambiar el nombre de ${esc(n)}">${LAPIZ}</button><button data-b="${id}" aria-label="Borrar ${esc(n)}">${CUBO}</button></div>`
    : que === 'nombre' ? `<form class="mapa" id="fNom">${conLapiz(`<input id="nNom" maxlength="30" autocomplete="off" aria-label="Nombre del mapa" value="${esc(n)}">`)}<button class="ok">Guardar</button></form>`
    : `<div class="mapa borra"><b>¿Borrar «${esc(n)}»?</b><button id="siB">Borrar</button><button id="noB">No</button></div>`;
  abre(`<h2>¿Dónde jugamos?</h2><p>Crea un mapa del sitio en el que estás, pintado sobre su foto aérea y con cajas repartidas.</p><div class="pie"><button class="ok" id="crear">Crear mapa</button>${todos.map(fila).join('')}${hay ? '<button id="zEdita">Zonas donde salen cajas</button><button id="edita">Editar las cajas una a una</button><button id="vuelve">Volver al mapa</button>' : ''}<button id="aInicio">Ir al inicio</button></div>`);
  const cada = (a, f) => $('hojaIn').querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => f(+b.dataset[a]));
  $('crear').onclick = () => creaMapa(); $('aInicio').onclick = portada; if (hay) { $('zEdita').onclick = () => zonasSolo(); $('edita').onclick = () => { cierra(); editar(); }; $('vuelve').onclick = cierra; }
  cada('m', id => { cierra(); if (id !== G.actual) usaMapa(id); }); cada('n', id => listaMapas('nombre', id)); cada('b', id => listaMapas('borrar', id));
  if ($('fNom')) { $('nNom').focus(); $('nNom').select(); $('fNom').onsubmit = e => { e.preventDefault(); const n = $('nNom').value.trim(), m = G.mapas.find(m => m.id === cual) || G; if (n) m.nombre = n; guarda(); listaMapas(); }; }
  if ($('siB')) { $('noB').onclick = () => listaMapas(); $('siB').onclick = () => {
    if (cual) { Mapas.fotos('delete', cual).catch(() => {}); G.mapas = G.mapas.filter(m => m.id !== cual); } else G.oculto = true;
    guarda(); if (cual === G.actual) usaMapa(G.mapas[0]?.id || 0); listaMapas();
  }; }
}
function creaMapa(fin) { // fin: a dónde volver si se crea para una sala
  let centro = null, r = 100, ver = 0;
  const VISTA = 300; // metros del centro al borde de la vista previa
  abre(`<h2>Crear mapa</h2><p id="cmTxt" role="status">Usa tu ubicación o pega unas coordenadas de Google Maps.</p><div id="cmBusca" aria-hidden="true" hidden><i></i><i></i><i></i><svg viewBox="0 0 46 60"><path d="M23 57C21 44 4 38 4 22a19 19 0 0 1 38 0c0 16-17 22-19 35Z" fill="#d9482b" stroke="#2b1b17" stroke-width="4" stroke-linejoin="round"/><circle cx="23" cy="22" r="7" fill="#fff4dc" stroke="#2b1b17" stroke-width="3.5"/></svg></div>
    <div class="pie"><button class="ok" id="cmGps">Usar mi ubicación</button><label>Coordenadas<input id="cmCoord" inputmode="text" autocomplete="off" placeholder="40.4170, -3.6830"></label></div>
    <div id="cmPrev" hidden><div id="cmFoto"><img alt="Foto aérea de la zona"><i></i></div><small>Toca la foto para mover el centro.</small>
    <label>Radio: <span id="cmR">100 m</span><input id="cmRadio" type="range" min="30" max="250" step="10" value="100"></label>
    <label>Nombre${conLapiz(`<input id="cmNombre" maxlength="30" autocomplete="off" value="Mapa ${G.mapas.length + 1}">`)}</label><button class="ok" id="cmSi">Crear</button></div>
    <p class="nota">La zona se pide al IGN y a OpenFreeMap, que verán qué área consultas. El mapa se guarda solo en este móvil.</p><div class="pie"><button id="cmNo">Volver</button></div>`);
  const di = t => { if ($('cmTxt')) $('cmTxt').textContent = t; };
  const aro = () => { const i = $('cmFoto').querySelector('i'); i.style.width = i.style.height = r / VISTA * 100 + '%'; $('cmR').textContent = r + ' m'; };
  function situa(p) {
    centro = p; const n = ++ver, img = $('cmFoto').querySelector('img'); $('cmPrev').hidden = false; aro(); di('Ajusta el radio y pulsa «Crear». Luego marcas las zonas de las cajas.');
    const lista = () => { if (n !== ver) return false; img.classList.remove('carga'); img.parentElement.classList.remove('carga'); return true; };
    img.onload = lista; img.onerror = () => lista() && di('Aquí no hay vista previa, pero puedes crear el mapa igualmente.');
    img.classList.add('carga'); img.parentElement.classList.add('carga'); img.src = Mapas.url(p, VISTA, 600);
  }
  $('cmGps').onclick = () => {
    if (!navigator.geolocation) return di('Este navegador no tiene GPS. Pega unas coordenadas.');
    let mejor = null, w, fin = false; const t0 = Date.now(), b = $('cmGps');
    const busca = si => { b.disabled = si; b.innerHTML = si ? '<span class="girito"></span>Buscando…' : 'Usar mi ubicación'; $('cmBusca').hidden = !si; }, cuenta = () => { if (!b.isConnected) return clearInterval(reloj); const s = (Date.now() - t0) / 1000 | 0; di(mejor ? `Afinando tu posición: margen de unos ${Math.max(1, Math.round(mejor.accuracy))} m…` : `Buscando tu posición…${s ? ` ${s} s` : ''}`); }, reloj = setInterval(cuenta, 1000);
    $('cmPrev').hidden = true; busca(true); cuenta();
    const acaba = t => { if (fin) return; fin = true; navigator.geolocation.clearWatch(w); clearInterval(reloj); if (!b.isConnected) return; busca(false); if (mejor) situa([mejor.latitude, mejor.longitude]); else di(t || 'No llega la señal. Sal a cielo abierto o pega unas coordenadas.'); };
    w = navigator.geolocation.watchPosition(p => { if (!mejor || p.coords.accuracy < mejor.accuracy) mejor = p.coords; if (mejor.accuracy <= 6) acaba(); }, e => { if (e.code === 1) acaba('Sin permiso de ubicación. Actívalo en el navegador o pega unas coordenadas.'); }, { enableHighAccuracy: true, maximumAge: 0 });
    setTimeout(() => mejor ? acaba() : setTimeout(acaba, 12000), 6000);
  };
  $('cmCoord').oninput = e => { const m = e.target.value.match(/^\s*\(?(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\)?\s*$/); if (m && Math.abs(m[1]) < 85 && Math.abs(m[2]) <= 180) { clearTimeout(e.target.t); e.target.t = setTimeout(() => $('cmFoto') && situa([+m[1], +m[2]]), 600); } };
  $('cmFoto').onclick = e => { const b = $('cmFoto').getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * 2 - 1) * VISTA, y = ((e.clientY - b.top) / b.height * 2 - 1) * VISTA; situa([centro[0] - y / M, centro[1] + x / (M * Math.cos(centro[0] * Math.PI / 180))]); };
  $('cmRadio').oninput = e => { r = +e.target.value; aro(); };
  $('cmNo').onclick = () => fin ? fin() : listaMapas();
  $('cmSi').onclick = async () => {
    const nombre = $('cmNombre').value.trim() || 'Mapa', p = centro; abre('<h2>Creando tu mapa</h2><p id="cmTxt" role="status"></p><div class="vida"><i id="cmBar" style="width:8%"></i></div>');
    try {
      const m = await Mapas.crea(nombre, p, r, t => { di(t); const n = t.match(/\d+/); if (n) $('cmBar').style.width = 8 + n[0] * .92 + '%'; });
      G.mapas.push(m); guarda(); const pega = m.sinRed ? 'La foto aérea no ha llegado: mapa sencillo. Prueba a crearlo otra vez.' : !m.foto ? 'Aquí no hay foto aérea del IGN: mapa ilustrado.' : m.sinVec ? 'No han llegado los edificios y caminos: marca zonas para que las cajas no caigan mal.' : '';
      if (fin) return fin(m, pega); cierra(); await usaMapa(m.id); zonasSolo(pega);
    } catch { abre('<h2>No ha podido ser</h2><p>No he podido descargar la zona. Comprueba la conexión y prueba otra vez.</p><div class="pie"><button class="ok" id="cmOtra">Reintentar</button></div>'); $('cmOtra').onclick = () => creaMapa(fin); }
  };
}
$('bMapas').onclick = () => enSala() ? ranking() : listaMapas();
/* ---------- Combate ---------- */
// Cada turno, una pieza por bando. La que pierde queda fuera; gana quien conserve alguna.
let B = null, ocupado = false;
const vivas = l => l.filter(x => !x.fuera);
function rival() { // tantas piezas como tú y niveles parecidos
  return G.seis.map(p => ({ p: elige(Object.keys(TIPOS)) + Math.max(1, Math.min(NIVELES, nivelDe(p) + elige([-1, 0, 0, 0, 1]))), fuera: false }));
}
// La máquina elige antes que tú, mirando solo lo que está a la vista: qué os queda a cada uno.
function piensa() {
  const m = vivas(B.mio), l = vivas(B.riv); if (Math.random() < .35) return elige(l);
  return l.map(x => [m.reduce((s, y) => s + duelo(x.p, y.p), 0) / m.length + Math.random() * .7, x]).sort((a, b) => b[0] - a[0])[0][1];
}
function campo() {
  $('combate').hidden = false; $('cuenta').hidden = true; palo = [0, 0]; bolita.style.transform = ''; const e = $('fondo').parentElement; Pintor.escena($('fondo'), e.clientWidth, e.clientHeight, nitidez());
  $('bRival').innerHTML = $('bMio').innerHTML = ''; suena('combate');
}
function compite() {
  if (!G.seis.length) { avisa('Tu equipo está vacío. Mete alguna pieza en «Equipo».'); return; }
  B = { mio: [...G.seis].sort(orden).map(p => ({ p, fuera: false })), riv: rival().sort((a, b) => orden(a.p, b.p)), nombre: elige(['Don Cartón', 'La Tijeras', 'Pedrusca', 'Papelón', 'Tía Grapa', 'El Cantos']) };
  campo(); turno(`${B.nombre} quiere jugar. ¿Qué sacas?`);
}
function pintaEquipos() {
  $('fRival').innerHTML = `<span class="quien">${B.j ? cab(B.j) : ''}${esc(B.nombre)}</span><div class="mini">${B.riv.map(x => `<span class="${x.fuera ? 'cae' : ''}">${ficha(x.p)}</span>`).join('')}</div>`;
  $('acciones').innerHTML = `<div class="seis">${B.mio.map((x, i) => `<button data-i="${i}" ${x.fuera || ocupado ? 'disabled' : ''} class="${x.fuera ? 'cae' : ''}">${ficha(x.p)}</button>`).join('')}</div>${B.cara && ocupado ? `<div class="caras">${Caras.DICE.map((t, i) => `<button data-cara="${i}" aria-label="Mandar carita: ${t}">${Caras.cara(i)}</button>`).join('')}</div>` : `<button id="deja" ${ocupado ? 'disabled' : ''}>Abandonar</button>`}`;
  $('acciones').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { mano.hecho('pieza'); (B.saca || juega)(B.mio[+b.dataset.i]); }); if ($('deja')) $('deja').onclick = B.deja || sale;
  $('acciones').querySelectorAll('[data-cara]').forEach(b => b.onclick = () => B.cara(+b.dataset.cara));
}
const sale = () => { B = null; ocupado = false; $('combate').hidden = true; };
function turno(t) { ocupado = false; B.el = piensa(); $('texto').textContent = t; pintaEquipos(); }
// Un choque de piezas, con su animación. Devuelve la frase del resultado.
async function choca(x, y) {
  const [a, b] = [$('bMio'), $('bRival')]; pintaEquipos();
  a.className = 'bicho b2 entra'; b.className = 'bicho b1 entra'; a.innerHTML = ficha(x.p); b.innerHTML = ficha(y.p);
  $('texto').textContent = `${nombre(x.p)} contra ${nombre(y.p)}…`; suena('saca'); await espera(1100);
  a.style.setProperty('--d', '45px'); b.style.setProperty('--d', '-45px'); a.classList.replace('entra', 'pega'); b.classList.replace('entra', 'pega'); navigator.vibrate?.(60); await espera(320);
  const r = duelo(x.p, y.p), igual = tipoDe(x.p) === tipoDe(y.p), [g, p] = r > 0 ? [x.p, y.p] : [y.p, x.p];
  if (r <= 0) { x.fuera = true; a.classList.add('fuera'); } if (r >= 0) { y.fuera = true; b.classList.add('fuera'); }
  suena('golpe'); suena(r > 0 ? 'punto' : r < 0 ? 'pierde' : 'igual', { at: .16 });
  const t = !r ? 'Iguales: caen las dos.' : igual ? `Gana el nivel ${nivelDe(g)}. ${r > 0 ? '¡Punto para ti!' : `Punto para ${B.nombre}.`}` : `${TIPOS[tipoDe(g)].n} ${TIPOS[tipoDe(g)].verbo} ${TIPOS[tipoDe(p)].n.toLowerCase()}. ${r > 0 ? '¡Punto para ti!' : `Punto para ${B.nombre}.`}`;
  $('texto').textContent = t; pintaEquipos(); await espera(1300);
  a.classList.add('fuera'); b.classList.add('fuera'); await espera(400); a.innerHTML = b.innerHTML = ''; // el ganador también se retira: cada turno empieza de cero
  return t;
}
async function juega(x) {
  if (ocupado || x.fuera) return; ocupado = true;
  const t = await choca(x, B.el);
  const m = vivas(B.mio).length, n = vivas(B.riv).length; if (m && n) return turno(`${t} ¿Qué sacas ahora?`);
  if (m) { G.victorias++; guarda(); Sonido.duckMusic(1600, .3); suena('victoria'); navigator.vibrate?.([60, 40, 60, 40, 200]); } else suena('derrota');
  $('texto').textContent = m ? `¡Has ganado a ${B.nombre}!` : n ? `Gana ${B.nombre}. Tus piezas siguen siendo tuyas.` : 'Empate: no queda nadie en pie.';
  $('acciones').innerHTML = '<button id="deja">Volver al mapa</button><button class="ok" id="otra">Otro combate</button>'; $('deja').onclick = sale; $('otra').onclick = () => { ocupado = false; compite(); };
}
$('bCompite').onclick = () => enSala() ? retar() : compite();

/* ---------- La mano (mano.js): la primera vez enseña a andar, a abrir una caja y a sacar una pieza ---------- */
const BOT = /[?&]yo=demo[1-9]/.test(location.search); // los móviles de los bots de la demo ni la enseñan ni aprenden
const mano = creaMano({ clave: BOT ? 'maleza.gestosBot' : 'maleza.gestos', espera: { palo: 0, cajon: 0, pieza: 0 } }); document.body.append(mano.e);
let andado = 0, guiando = false, guiaEn = 0;
function gesto() {
  if (BOT || !$('modal').hidden || !$('final').hidden || !$('reto').hidden) return null;
  const en = (id, el) => { const r = el?.getBoundingClientRect(); return r?.width ? { k: 'toca', id, x: r.left + r.width / 2, y: r.top + r.height * .55, fijo: true } : null; };
  if (!$('combate').hidden) return ocupado ? null : en('pieza', $('acciones').querySelector('[data-i]:not([disabled])'));
  if (!$('hoja').hidden) return $('cajon')?.onclick ? en('cajon', $('cajon')) : null;
  if (!libre() || modo !== 'casa' || entero || !I.piezas || enSala() && Sala.S.sala?.fase !== 'juego') return null;
  const k = [...(oro ? [oro] : []), ...cajas()].sort((a, b) => dist([a.x, a.y], yo) - dist([b.x, b.y], yo))[0], r = joy.getBoundingClientRect(), a = k ? Math.atan2(k.y - yo[1], k.x - yo[0]) : -.6;
  return { k: 'desliza', id: 'palo', x: r.left + r.width / 2, y: r.top + r.height / 2, dx: Math.cos(a) * 46, dy: Math.sin(a) * 46, fijo: true }; // hacia la caja más cercana
}
function guia() { if (!guiando) { guiando = true; guiaEn = performance.now(); requestAnimationFrame(guiaPaso); } } // solo gasta fotogramas mientras hay algo que enseñar
function guiaPaso(t) { const si = mano.frame(gesto(), Math.max(0, Math.min(.05, (t - guiaEn) / 1000))); guiaEn = t; if (si || mano.visible) requestAnimationFrame(guiaPaso); else guiando = false; }
addEventListener('pointerdown', () => mano.toca(true), true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => mano.toca(false), true);

/* ---------- Llamadas: si te quedas parado, el juego te enseña qué toca ---------- */
let tocado = 0, turnoEn = 0, retoEn = 0, avisoTurno = 0, quietoEn = 0, quietoAqui = [0, 0], llamada = 0, cual = 0;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => tocado = performance.now(), true);
const llama = (el, ms = 2600) => { el.classList.add('llama'); clearTimeout(el.tLlama); el.tLlama = setTimeout(() => el.classList.remove('llama'), ms); };
function llamadas() {
  const t = performance.now(), sin = t - tocado; guia();
  // Tu turno en un combate: las piezas se mueven hasta que toques una
  const listo = !$('combate').hidden && !ocupado && $('acciones').querySelector('[data-i]:not([disabled])'); turnoEn = listo ? turnoEn || t : 0;
  const prisa = !!listo && t - Math.max(turnoEn, tocado) > 2200; $('acciones').parentElement.classList.toggle('prisa', prisa);
  if (prisa && avisoTurno !== turnoEn) { avisoTurno = turnoEn; suena('turno'); }
  // Te han retado y no contestas
  const si = !$('reto').hidden && $('rSi'); retoEn = si ? retoEn || t : 0;
  if (si) { const v = t - retoEn > 2000; if (v && !si.classList.contains('llama')) suena('turno'); si.classList.toggle('llama', v && !si.disabled); }
  // Una caja o un premio sin tocar
  const s = !$('hoja').hidden && ($('sigue') || $('cajon')); if (s) s.classList.toggle('llama', sin > 4000);
  // Parado en el mapa
  if (!libre() || lejos || !I.piezas || entero || dist(yo, quietoAqui) > 2) { quietoAqui = [...yo]; quietoEn = t; return; }
  if (t - Math.max(quietoEn, tocado, llamada) < (modo === 'gps' ? 40000 : 12000)) return;
  llamada = t; const y = enSala() && Sala.mio(), r = enSala() && Sala.S.sala, l = [];
  const k = [...(oro ? [oro] : []), ...cajas()].sort((a, b) => (b === oro) - (a === oro) || dist([a.x, a.y], yo) - dist([b.x, b.y], yo))[0];
  if (k) l.push([modo === 'casa' ? joy : null, `Tienes una caja a ${Math.max(1, Math.round(dist([k.x, k.y], yo)))} m. ¡Ve a por ella!`]);
  if (Object.keys(I.piezas).some(p => nivelDe(p) < NIVELES && I.piezas[p] - I.seis.filter(q => q === p).length >= 3)) l.push([$('bEquipo'), 'Tienes tres piezas iguales: fusiónalas en «Equipo».']);
  if (y && I.seis.length && !(r.tregua > 0) && r.jug.some(j => j !== y && j.on && !(y.ban[j.id] > 0) && !Reglas.de(r, j.id))) l.push([$('bCompite'), '¿Te atreves? Reta a alguien.']);
  if (!l.length) return; const [el, txt] = l[cual++ % l.length]; avisa(txt, 4500); if (el) llama(el);
}
setInterval(llamadas, 400);

/* ---------- Versión: si hay otra publicada, se recarga sola en la portada o en la sala, nunca en plena partida ---------- */
let nuevaV = '', mirandoV = false, miradaV = -1e5;
async function miraVersion(rara) { // rara: alguien de la sala habla otro formato
  if (nuevaV || mirandoV || performance.now() - miradaV < 8000) return; mirandoV = true; miradaV = performance.now();
  try {
    const n = /'(\w+)'/.exec(await (await fetch('version.js', { cache: 'no-store' })).text())?.[1];
    if (n && n !== VERSION && sessionStorage.getItem('maleza.version') !== n) { nuevaV = n; recarga(); } else if (rara) avisa('La sala usa otra versión del juego: que recarguen la página.', 0);
  } catch {}
  mirandoV = false;
}
function recarga() {
  const h = $('hoja'); if (!nuevaV || DEMO || h.hidden || !$('modal').hidden || document.activeElement?.matches('input') || !(h.classList.contains('port') || h.classList.contains('lob') || hojaDe === 'entrando')) return;
  sessionStorage.setItem('maleza.version', nuevaV); nuevaV = ''; location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) miraVersion(); });
// Qué música toca: la de paseo, o la de combate mientras dure. Con una hoja encima suena como detrás de una puerta.
setInterval(() => { Sonido.setMusicTrack($('combate').hidden ? 'mapa' : 'combate'); Sonido.setMusicMuffled($('combate').hidden && !$('hoja').hidden && !$('hoja').classList.contains('lob')); }, 250);
