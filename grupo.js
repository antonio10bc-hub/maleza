'use strict';
// Pantallas del juego en grupo: portada, sala, los demás en el mapa, retos y ranking. El final de partida va en final.js.
// El estado manda: llega de sala.js y aquí solo se pinta y se piden acciones con Sala.haz().
const S = Sala.S, MEDALLA = Arte.img('medalla');
let faseVista = null, cargado = 0, creando = false, oroVisto = 0, notiVista = 0, cajaVista = null, dv = null, noVisto = 0, retoVisto = 0, pulsado = false, htmlDe = '', salaRed = '', avisado = 0;
const vistos = new Map(); // dónde se está dibujando a cada uno
addEventListener('pointerdown', () => pulsado = true, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => pulsado = false, 60), true); addEventListener('click', () => pulsado = false, true); // al soltar ya se puede repintar: lo que haga el botón se ve al momento
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const enlace = () => `${location.origin}${location.pathname}#s=${S.clave}`;
const puesto = l => [...l].sort((a, b) => b.ch - a.ch || a.de - b.de || a.n.localeCompare(b.n));
// Puesto de cada uno: los empatados comparten número.
const lugar = (l, y) => 1 + l.filter(j => j.ch > y.ch || j.ch === y.ch && j.de < y.de).length;
// Color de la persona, con la letra que mejor se lea encima
const luz = h => { const [a, b, d] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a + .7152 * b + .0722 * d; };
const tinte = j => `--c:${COLORES[j.c]};--t:${luz(COLORES[j.c]) > .205 ? '#2b1b17' : '#fff'}`;
// Hoja viva: se repinta solo si cambia, y nunca con el dedo encima.
function hoja(n, html, ata) {
  if (hojaDe === n && htmlDe === html) return;
  const y = hojaDe === n ? $('hojaIn').querySelector('.rueda')?.scrollTop || 0 : 0;
  abre(html); $('hoja').className = n === 'vestibulo' ? 'lob' : ''; hojaDe = n; htmlDe = html; ata(); const q = $('hojaIn').querySelector('.rueda'); if (q) q.scrollTop = y;
}
const alTocar = (a, f) => $('hojaIn').querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => f(b.dataset[a], b));
const seguro = (id, f) => { const b = $(id); if (b) b.onclick = () => { if (b.dataset.si) return f(); b.dataset.si = 1; b.classList.add('peligro'); b.textContent = '¿Seguro? Toca otra vez'; }; };

// Un texto con la cabeza de cada persona delante de su nombre
function rico(t, l) {
  const q = [...l].sort((a, b) => b.n.length - a.n.length); if (!q.length) return esc(t);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${q.map(j => j.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  return t.split(re).map((x, i) => i % 2 ? `<span class="quien">${cab(q.find(j => j.n === x))}${esc(x)}</span>` : esc(x)).join('');
}

/* ---------- Entrar ---------- */
function portada() {
  abre(`<div class="arri"><button id="pInfo" class="ico" aria-label="Cómo se juega">${I_INFO}</button><button id="pAj" class="ico aj" aria-label="Ajustes">${$('bAjustes').innerHTML}</button></div><div class="marca"><h2 class="logo">Maleza</h2><p>Busca cajas andando y rétate con los demás.</p></div>
    <div class="papel"><form class="tarj" id="fCrea"><label>Escribe tu nombre${conLapiz(`<input id="uNom" maxlength="14" autocomplete="nickname" spellcheck="false" placeholder="Explorador" value="${esc(S.nombre)}">`)}</label><button class="ok">Crear sala</button></form>
    <form class="tarj" id="fUne"><label for="uEnl">¿Te han pasado un código?</label><div class="con"><input id="uEnl" class="codigo" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE"><button class="inv">Entrar</button></div></form>
    <p class="nota" id="uMal" role="alert"></p><button class="suelto" id="pSolo">Prefiero jugar solo</button></div>`); $('hoja').className = 'port'; recarga();
  const con = f => e => { e.preventDefault(); const n = $('uNom').value.trim(), mal = n ? f(n) : 'Escribe tu nombre.'; if (mal) { $('uMal').textContent = mal; $(n ? 'uEnl' : 'uNom').focus(); } };
  $('pAj').onclick = () => ajustes(portada); $('pInfo').onclick = ayuda; $('uEnl').oninput = e => { e.target.value = limpiaClave(e.target.value); };
  $('pSolo').onclick = () => { cierra(); if (!G.piezas) inicio(); else if (!G.mapas.length) listaMapas(); };
  $('fCrea').onsubmit = con(n => { Sala.crea(n); alEntrar(); const m = G.mapas.find(m => m.id === G.actual) || G.mapas[0]; if (m) Sala.ponMapa(m); });
  $('fUne').onsubmit = con(n => { const k = limpiaClave($('uEnl').value); if (!esClave(k)) return 'El código tiene 5 letras o números.'; Sala.entra(n, k); alEntrar(); });
}
function pideNombre(tit, extra, boton, f) {
  abre(`<h2>${tit}</h2><form id="fN">${extra}<label>Tu nombre${conLapiz(`<input id="uNom" maxlength="14" autocomplete="nickname" value="${esc(S.nombre)}">`)}</label><p class="nota" id="uMal" role="alert"></p><div class="pie"><button class="ok">${boton}</button><button type="button" id="uNo">Volver</button></div></form>`);
  $('uNo').onclick = () => { quitaHash(); portada(); };
  $('fN').onsubmit = e => { e.preventDefault(); const n = $('uNom').value.trim(), mal = n ? f(n) : 'Escribe tu nombre.'; if (mal) $('uMal').textContent = mal; };
}
const quitaHash = () => history.replaceState(null, '', location.pathname + location.search);
function alEntrar() {
  I = { piezas: null, seis: [], victorias: 0 }; history.replaceState(null, '', '#s=' + S.clave); faseVista = null; cajaVista = null; oro = null; cargado = 0; vistos.clear(); barra();
  if (!S.ok) { abre('<h2>Entrando en la sala…</h2><p id="eTxt" role="status">Buscando al anfitrión.</p><div class="pie"><button id="eNo">Cancelar</button></div>'); hojaDe = 'entrando'; $('eNo').onclick = salir; } else estado();
}
function salir() {
  Sala.sal(); Final.para(); I = G; dv = null; oro = null; creando = false; faseVista = null; quitaHash(); cierraModal(); marcaZonas = null; cuantos = 0; $('reto').hidden = $('combate').hidden = $('enfria').hidden = $('espera').hidden = true; $('titulo').textContent = 'Maleza'; ocupado = false;
  ponCasa(); usaMapa(G.actual); portada();
}
const fuera = t => { salir(); abre(`<h2>Fuera de la sala</h2><p>${esc(t)}</p><div class="pie"><button class="ok" id="fOk">Vale</button></div>`); $('fOk').onclick = portada; };

/* ---------- Mapa común ---------- */
async function carga(m) {
  await usaMapa(null, m); if (D !== m) return;
  if (marcaZonas?.id === m.id) { const p = marcaZonas.pega; marcaZonas = null; if (S.sala?.fase === 'sala') zonasSala(p); }
  cargado = m.id; Sala.haz({ k: 'listo', m: m.id });
}
const mundo = () => D === S.mapa && cargado === D?.id ? { camp: D.camp, pasa: (p, q) => dentro(q, limite) && (!D.edif.some(e => dentro(q, e)) || D.edif.some(e => dentro(p, e))), cuantas: Mapas.cuantas(D), sitios: (n, evita) => Mapas.sitios(D, foto, n, [D.camp, ...evita]) } : null;
function pideCaja(k) { const y = Sala.mio(); if (S.sala.fase !== 'juego' || Sala.ocupada() || k !== oro && y.enf > 0) return; Sala.haz({ k: 'coge', i: k.i }); }
function otros(t, dt, cosas) {
  if (S.sala?.fase !== 'juego' || cargado !== S.sala.mapa) return;
  for (const j of S.sala.jug) {
    const q = S.pos.get(j.id); if (j.id === S.id || !j.on || !q) { vistos.delete(j.id); continue; }
    let v = vistos.get(j.id); if (!v) vistos.set(j.id, v = { p: [...q], mira: 1 });
    const d = dist(v.p, q), f = d > 40 ? 1 : Math.min(1, dt * 2.5); if (Math.abs(q[0] - v.p[0]) > .15) v.mira = Math.sign(q[0] - v.p[0]);
    v.p[0] += (q[0] - v.p[0]) * f; v.p[1] += (q[1] - v.p[1]) * f;
    cosas.push([v.p[1], () => {
      if (entero) chincheta(v.p, j, .8); else { c.save(); c.translate(...v.p); c.scale(PERSONA, PERSONA); figura(t, d > .25, v.mira, j); c.restore(); }
      c.save(); c.translate(...v.p); c.scale(1 / cam.z, 1 / cam.z); c.translate(0, entero ? -36 : -2.75 * PERSONA * cam.z - 6); c.font = '800 13px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 4; c.strokeStyle = TINTA; c.fillStyle = '#fff'; c.strokeText(j.n, 0, 0); c.fillText(j.n, 0, 0); c.restore();
    }]);
  }
}

/* ---------- Llega estado ---------- */
function estado() {
  const r = S.sala, y = Sala.mio(); if (!S.ok || !r || !y) return;
  if (S.mapa && S.mapa.id === r.mapa && D !== S.mapa) carga(S.mapa); else if (cargado && cargado === r.mapa && y.l !== cargado && !Sala.ocupada() && !S.host) Sala.haz({ k: 'listo', m: cargado });
  if (!Sala.ocupada()) { I.piezas = { ...y.pz }; I.seis = [...y.seis]; }
  oro = r.oro;
  if (oro && oro.i !== oroVisto) { oroVisto = oro.i; avisa('¡Caja dorada para el primero que llegue!', 5000); navigator.vibrate?.([80, 60, 80, 60, 200]); suena('oro'); }
  if (r.noti && r.noti.n !== notiVista) { notiVista = r.noti.n; if (faseVista === 'juego' && !r.noti.id.includes(S.id)) avisa(r.noti.t, 4500, rico(r.noti.t, r.jug)); }
  if (r.fase !== faseVista) {
    const antes = faseVista; faseVista = r.fase; creando = false; cierraModal();
    if (r.fase === 'juego') { cierra(); entero = false; tregua = r.tregua > 0; pos = 0; cajaVista = y.ult?.n ?? 0; avisado = 0; r.mando ? ponCasa() : ponGPS(); if (antes === 'sala') { avisa(`¡A por las cajas! Se podrá retar en ${mmss(r.tregua)}.`, 5000); suena('empieza'); navigator.vibrate?.(200); } }
    if (r.fase === 'fin') { if (dv) { dv.gana = false; cierraDuelo(); } cierra(); Final.empieza(r); } else Final.para(); // corta lo que hubiera: el final es para todos a la vez
  }
  if (r.fase === 'juego' && y.ult && y.ult.n !== cajaVista) { cajaVista = y.ult.n; if ($('combate').hidden) abreCaja(y.ult); }
  perso?.pinta(); duelos(); if (!hojaDe || hojaDe === 'entrando') vivas_();
}
// Hojas que se refrescan solas
function vivas_() {
  const r = S.sala; if (!S.ok || !r || pulsado) return;
  if (r.fase === 'sala') { if (!creando) { vestibulo(); if (nuevaV) recarga(); } else if (hojaDe === 'invita') hojaInvita(); }
  else if (r.fase === 'fin') Final.pie();
  else if (hojaDe === 'ranking') ranking(); else if (hojaDe === 'retar') retar(); else if (hojaDe === 'sala') hojaSala();
}
function tic() {
  const r = S.sala, y = Sala.mio(); if (!S.ok || !r || !y) return;
  const juega = r.fase === 'juego';
  if (juega && cargado === r.mapa && !lejos && (modo === 'casa' || !primera)) Sala.aqui(...yo);
  const t = juega ? mmss(r.queda) : 'Maleza'; if ($('titulo').textContent !== t) $('titulo').textContent = t;
  for (const m of [300, 60]) if (juega && r.hecho > 5 && r.queda <= m && r.queda > m - 3 && avisado !== m) { avisado = m; avisa(m === 300 ? 'Quedan 5 minutos.' : '¡Último minuto!', 4000); suena('aviso'); }
  const k = juega && cargado === r.mapa && libre() && !lejos && I.piezas && (modo === 'casa' || !primera) && encima(yo), no = k && k !== oro && y.enf > 0;
  if (no && $('espera').hidden) { navigator.vibrate?.(40); suena('espera'); } $('espera').hidden = !no;
  if (no) { const n = Math.ceil(y.enf); $('espera').firstElementChild.textContent = n + ' s'; $('espera').querySelector('p').textContent = `No puedes coger otra caja en ${n} segundo${n === 1 ? '' : 's'}`; } else if (k) pideCaja(k); // ya se puede y sigues encima
  if (tregua && juega && !(r.tregua > 0)) { tregua = false; avisa('¡Ya se puede retar!', 5000); suena('empieza'); navigator.vibrate?.([80, 60, 200]); llama($('bCompite'), 5000); }
  botones(r, y, juega);
  const e = juega && !no && y.enf > 0 ? `Otra caja en ${Math.ceil(y.enf)} s` : ''; $('enfria').hidden = !e; if ($('enfria').textContent !== e) $('enfria').textContent = e;
  if (S.hay === false && salaRed !== 'mal') { salaRed = 'mal'; avisa('Sin conexión. Reconectando…', 0); } else if (S.hay && salaRed === 'mal') { salaRed = ''; avisa('Conectado otra vez.'); }
  duelos(); vivas_();
}

/* ---------- Botones de abajo y medalla ---------- */
let tregua = false, pos = 0, volando = false;
function botones(r, y, juega) {
  if (!juega) return;
  rotula($('bCompite'), r.tregua > 0 ? `<b>${mmss(r.tregua)}</b><small>Retar</small>` : 'Retar');
  if (dv || volando) return; // el puesto cambia a la vista, no detrás del combate
  const n = lugar(r.jug, y), b = $('bMapas'); if (!rotula(b, `<b>${n}.º</b><small>Ranking</small>`) || !pos || n === pos) { pos = n; return; }
  const sube = n < pos; pos = n; b.classList.remove('sube', 'baja'); void b.offsetWidth; b.classList.add(sube ? 'sube' : 'baja'); clearTimeout(b.tPos); b.tPos = setTimeout(() => b.classList.remove('sube', 'baja'), 5000);
  suena(sube ? 'sube' : 'baja');
}
// La chapa ganada sale en el centro y vuela al botón del ranking.
async function vuelaMedalla() {
  volando = true; const el = document.createElement('div'); el.id = 'vuelo'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = `<i></i>${MEDALLA}`; document.body.append(el);
  const fin = (a, ms) => Promise.race([a.finished.catch(() => {}), espera(ms + 300)]), svg = el.querySelector('img'), halo = el.querySelector('i');
  try {
    suena('medalla'); navigator.vibrate?.([50, 40, 120]);
    if (quieto) await espera(900);
    else {
      halo.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1) rotate(40deg)', offset: .4 }, { opacity: 0, transform: 'scale(1.3) rotate(110deg)' }], { duration: 1350, fill: 'both' });
      await fin(svg.animate([{ transform: 'scale(0) rotateY(0)' }, { transform: 'scale(1.3) rotateY(540deg)', offset: .55 }, { transform: 'scale(1) rotateY(720deg)', offset: .75 }, { transform: 'scale(1) rotateY(720deg)' }], { duration: 1200, easing: 'ease-out', fill: 'forwards' }), 1200);
      const b = $('bMapas').getBoundingClientRect(), x = b.left + b.width / 2 - innerWidth / 2, y = b.top + b.height / 2 - innerHeight / 2, lado = x > 0 ? -1 : 1, en = t => [2 * (1 - t) * t * lado * innerWidth * .42 + t * t * x, 2 * (1 - t) * t * -innerHeight * .22 + t * t * y];
      for (let i = 1; i < 9; i++) setTimeout(() => { const [px, py] = en((i / 9) ** 1.7), q = document.createElement('i'); q.className = 'estela'; q.style.cssText = `left:calc(50% + ${px}px);top:calc(50% + ${py}px)`; document.body.append(q); setTimeout(() => q.remove(), 600); }, i * 85);
      await fin(svg.animate(Array.from({ length: 19 }, (_, i) => { const t = i / 18, [px, py] = en(t); return { transform: `translate(${px}px,${py}px) scale(${1 - t * .74}) rotate(${t * 540 * -lado}deg)` }; }), { duration: 800, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }), 800);
    }
  } finally { el.remove(); volando = false; }
  const b = $('bMapas'); b.classList.remove('golpe'); void b.offsetWidth; b.classList.add('golpe'); setTimeout(() => b.classList.remove('golpe'), 700); suena('llega'); navigator.vibrate?.(90);
  if (S.ok && S.sala && Sala.mio()) botones(S.sala, Sala.mio(), S.sala.fase === 'juego');
}

/* ---------- Vestíbulo ---------- */
let qrDe = '', qrSvg = '';
function qr() {
  if (qrDe === S.clave) return qrSvg;
  if (typeof qrcode === 'undefined') { if (!qr.pide) { qr.pide = true; const s = document.createElement('script'); s.src = 'vendor/qrcode-2.0.4.js'; s.onerror = () => { qr.pide = false; s.remove(); }; document.head.append(s); } return ''; }
  const q = qrcode(0, 'M'); q.addData(enlace()); q.make(); qrDe = S.clave; return qrSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
}
const invita = () => `<div class="qr">${qr()}<small class="centro">Que lo escaneen con la cámara o escriban el código <b>${S.clave}</b>. Quien lo tenga entra y ve dónde estáis: pásalo solo a quien juegue.</small><button id="comparte" class="inv">Copiar enlace</button></div>`;
async function comparte() {
  try { await navigator.clipboard.writeText(enlace()); $('comparte').textContent = 'Enlace copiado'; suena('select'); } catch { $('comparte').textContent = 'No he podido copiarlo'; }
}
// Cada persona, su tarjeta entera de su color
const gente = (r, f) => `<div class="gente">${f.map(j => `<div class="${j.id === S.id ? 'yo' : ''} ${j.on ? '' : 'off'}" style="${tinte(j)}">${j.h || ''}</div>`).join('')}</div>`;
const conBoton = j => S.host && j.id !== S.id ? `<button data-echa="${j.id}" aria-label="Sacar a ${esc(j.n)}">Sacar</button>` : '';
// Sacar a alguien siempre pide confirmarlo en una ventana aparte, también si es un bot
const ataEcha = () => alTocar('echa', id => {
  const j = Reglas.jug(S.sala, id); if (!j) return;
  modal(`<div role="alertdialog" aria-labelledby="mTit"><div class="cuerpo"><h2 id="mTit">¿Sacar a ${cab(j)}${esc(j.n)}?</h2><p>${S.sala.fase === 'juego' ? 'Perderá sus piezas y sus chapas.' : j.bot ? 'Podrás añadir otro bot después.' : 'Tendrá que volver a entrar con el código.'}</p><div class="pie"><button class="ok" id="mNo">No, que se quede</button><button class="peligro" id="mSi">Sí, sacar</button></div></div></div>`);
  $('mNo').onclick = cierraModal; $('mSi').onclick = () => { cierraModal(); Sala.echa(id); };
});
const modal = h => { $('modal').innerHTML = h; $('modal').hidden = false; }, cierraModal = () => { $('modal').hidden = true; $('modal').innerHTML = ''; perso = null; };
$('modal').onclick = e => { if (e.target === $('modal')) perso ? perso.cierra() : cierraModal(); };

// Misma composición que la sala de Pique: arriba la marca; una tarjeta de jugadores que ocupa lo que sobra, con «Invitar» y «Añadir bot»;
// otra con las opciones, y el botón de jugar siempre a la vista. Solo se desplaza la lista.
const I_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v7"/><path d="M12 5.8v.1" stroke-width="3.8"/></svg>';
let yoVisto = false; try { yoVisto = !!localStorage.getItem('maleza.personaje'); } catch {} // hasta que abre su personaje, su fila le invita a tocarla
let perso = null, cuantos = 0, marcaZonas = null;
const vuelveSala = () => { creando = false; vestibulo(); };
function vestibulo() {
  const r = S.sala, h = S.host, an = Reglas.jug(r, S.hostId), op = (k, l) => `<div class="fichas">${l.map(([v, t]) => `<button data-${k}="${v}" class="${r[k] === v ? 'act' : ''}" ${h ? '' : 'disabled'}>${t}</button>`).join('')}</div>`;
  const falta = !r.mapa ? 'Elige un mapa' : cargado !== r.mapa ? 'Preparando el mapa…' : '', sin = r.jug.filter(j => !j.bot && j.on && j.l !== r.mapa).length, nz = S.mapa?.zonas?.length || 0, otro = ![15, 30].includes(r.dura); qr();
  const marca = j => j.id === S.hostId ? 'Anfitrión' : j.bot ? 'Bot' : !j.on ? 'Sin red' : r.mapa && j.l !== r.mapa ? 'Cargando' : '';
  const fila = j => `<li class="${j.id === S.id ? 'yo' : ''} ${j.on ? '' : 'off'} ${j.id === S.id && !yoVisto ? 'nuevo' : ''}" style="${tinte(j)}">${j.id === S.id ? `<button id="lNom" aria-label="Cambiar tu personaje, ${esc(j.n)}">${cab(j)}<span>${esc(j.n)}</span></button>${yoVisto ? '' : '<b class="pista" aria-hidden="true">¡Toca y cambia tu personaje!</b>'}` : `${cab(j)}<span>${esc(j.n)}</span>`}${marca(j) ? `<em>${marca(j)}</em>` : ''}${h && j.id !== S.id ? `<button class="quita" data-echa="${j.id}" aria-label="Sacar a ${esc(j.n)}">✕</button>` : ''}</li>`;
  hoja('vestibulo', `<div class="lobTop"><button id="lCod" aria-label="Código de la sala: toca para invitar"><small>Código</small><b>${S.clave}</b></button><h2>Maleza</h2><div class="arri"><button id="lInfo" class="ico" aria-label="Cómo se juega">${I_INFO}</button><button id="lAj" class="ico aj" aria-label="Ajustes">${$('bAjustes').innerHTML}</button></div></div>
    <div class="papel"><div class="tarj jugs"><div class="tit"><span>Jugadores</span><span>${r.jug.length} de ${MAX_JUG}</span></div><ul class="rueda">${r.jug.map(fila).join('')}</ul>
      <div class="acts"><button id="lInv" class="inv">Invitar</button>${h ? `<button id="lBot" ${r.jug.length >= MAX_JUG ? 'disabled' : ''}>Añadir bot</button>` : ''}</div></div>
    <div class="tarj opts"><div><span>Mapa</span><div class="fichas">${h ? `<button id="lMapa" class="${r.mapa ? 'act' : 'falta'}"><span>${r.mapa ? esc(S.mapa?.nombre) : 'Elegir mapa'}</span>${LAPIZ}</button>${r.mapa ? `<button id="lZon" ${cargado === r.mapa ? '' : 'disabled'}><span>${nz ? `${nz} zona${nz > 1 ? 's' : ''}` : 'Zonas'}</span>${LAPIZ}</button>` : ''}` : `<button disabled class="${r.mapa ? 'act' : ''}">${S.mapa ? esc(S.mapa.nombre) : 'Sin elegir'}</button>`}</div></div>
      <div><span>Tiempo</span><div class="fichas">${[15, 30].map(v => `<button data-dura="${v}" class="${r.dura === v ? 'act' : ''}" ${h ? '' : 'disabled'}>${v} min</button>`).join('')}<button id="lMin" class="${otro ? 'act' : ''}" ${h ? '' : 'disabled'} aria-label="Elegir los minutos"><span>${otro ? r.dura + ' min' : 'Otro'}</span>${h ? LAPIZ : ''}</button></div></div><div><span>Moverse</span>${op('mando', [[false, 'Andando (GPS)'], [true, 'Con mando']])}</div></div>
    <button class="jugar" id="vYa" ${!h || falta ? 'disabled' : ''}>${!h ? `Espera a ${esc(an?.n || 'el anfitrión')}` : falta || (sin ? `¡A jugar! (${sin} cargando)` : '¡A jugar!')}</button></div>`, () => {
    if (r.jug.length > cuantos) $('hojaIn').querySelector('.rueda').scrollTop = 1e4; cuantos = r.jug.length;
    const sub = f => () => { creando = true; f(); };
    $('lInv').onclick = $('lCod').onclick = sub(hojaInvita); $('lInfo').onclick = ayuda; $('lAj').onclick = sub(() => ajustes(vuelveSala)); $('lNom').closest('li').onclick = personaje; ataEcha(); if (!h) return;
    $('lBot').onclick = () => { suena('entra'); Sala.bot(); }; $('lMapa').onclick = sub(eligeMapa); if ($('lZon')) $('lZon').onclick = () => zonasSala();
    alTocar('dura', v => Sala.pone('dura', +v)); $('lMin').onclick = otroTiempo; alTocar('mando', v => Sala.pone('mando', v === 'true')); $('vYa').onclick = Sala.empieza;
  });
}
// Los minutos que se quieran, de 1 a 480
function otroTiempo() {
  modal(`<div role="dialog" aria-labelledby="mTit"><form class="cuerpo" id="fMin" novalidate><h2 id="mTit">¿Cuántos minutos?</h2><p>De 1 a 480 (8 horas).</p>${conLapiz(`<input id="nMin" type="number" inputmode="numeric" min="1" max="480" step="1" aria-label="Minutos de partida" value="${S.sala.dura}">`)}<p class="nota" id="minMal" role="alert"></p><div class="pie"><button class="ok">Listo</button><button type="button" id="mNo">Cancelar</button></div></form></div>`);
  $('nMin').focus(); $('nMin').select(); $('mNo').onclick = cierraModal;
  $('fMin').onsubmit = e => { e.preventDefault(); const v = +$('nMin').value; if (!Number.isInteger(v) || v < 1 || v > 480) { $('minMal').textContent = 'Escribe un número del 1 al 480.'; return $('nMin').focus(); } cierraModal(); Sala.pone('dura', v); };
}
// Tu personaje: se ve andando y cada cambio se aplica al momento. Los colores que ya lleva otro salen tachados.
function personaje() {
  const y = Sala.mio(), nom = y.n; let de = ''; yoVisto = true; try { localStorage.setItem('maleza.personaje', 1); } catch {}
  modal(`<div role="dialog" aria-label="Tu personaje"><div class="yoVe"><canvas width="440" height="620" aria-hidden="true"></canvas></div><div class="cuerpo">${conLapiz(`<input id="pNom" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Tu nombre" value="${esc(nom)}">`)}
    <h3>Camiseta</h3><div class="mues" id="pCam"></div><h3>Piel</h3><div class="mues p6" id="pPiel"></div><h3>Peinado</h3><div class="gorros" id="pPelo"></div><h3>Sombrero</h3><div class="gorros" id="pGor"></div></div><div class="pie fijo"><button class="ok" id="pYa">Listo</button></div></div>`);
  const cierraYo = () => { const v = $('pNom').value.trim(); cierraModal(); if (v && v !== nom) Sala.renombra(v); else if (S.sala?.fase === 'sala' && !creando) vestibulo(); }, cv = $('modal').querySelector('canvas');
  const elige = (caja, f) => $(caja).querySelectorAll('button').forEach((b, i) => b.onclick = () => { f(i); });
  const pinta = () => {
    const y = Sala.mio(); if (!y) return; const usados = S.sala.jug.filter(j => j !== y).map(j => j.c), id = [y.c, y.pi, y.pe, y.so, usados].join('|'); if (id === de) return; const color = de.split('|')[0] !== String(y.c) || de.split('|')[1] !== String(y.pi); de = id;
    cv.parentElement.style.setProperty('--c', COLORES[y.c] + '66');
    $('pCam').innerHTML = VIVOS.map((c, i) => `<button style="--m:${c}" class="${i === y.c ? 'act' : ''}" aria-pressed="${i === y.c}" aria-label="${NOM_COLOR[i]}${usados.includes(i) ? ', ya lo lleva otra persona' : ''}" ${usados.includes(i) ? 'disabled' : ''}></button>`).join('');
    $('pPiel').innerHTML = PIELES.map((c, i) => `<button style="--m:${c}" class="${i === y.pi ? 'act' : ''}" aria-pressed="${i === y.pi}" aria-label="Tono de piel ${i + 1}"></button>`).join('');
    if (color || !$('pGor').firstChild) { $('pGor').innerHTML = GORROS.map((n, i) => `<button aria-label="${n}">${i ? '' : n}</button>`).join(''); if (Arte.hojas.explorador) [...$('pGor').children].forEach((b, i) => i && b.append(Arte.gorro(i, y)));
      $('pPelo').innerHTML = PELOS.map(n => `<button aria-label="${n}"></button>`).join(''); [...$('pPelo').children].forEach((b, i) => b.append(Arte.hojas.explorador ? Arte.cara(i, y) : PELOS[i])); }
    [...$('pPelo').children].forEach((b, i) => { b.className = i === y.pe ? 'act' : ''; b.setAttribute('aria-pressed', i === y.pe); });
    [...$('pGor').children].forEach((b, i) => { b.className = i === y.so ? 'act' : ''; b.setAttribute('aria-pressed', i === y.so); });
    elige('pCam', c => Sala.viste({ c })); elige('pPiel', pi => Sala.viste({ pi })); elige('pPelo', pe => Sala.viste({ pe })); elige('pGor', so => Sala.viste({ so }));
  };
  const anda = t => { if (!cv.isConnected) return; const g = cv.getContext('2d'), y = Sala.mio(); if (y && Arte.hojas.explorador) { g.clearRect(0, 0, 440, 620); Arte.persona(g, y, quieto ? 0 : [1, 0, 2, 0][(t / 190 | 0) % 4], 220, 608, 440, true); } requestAnimationFrame(anda); };
  perso = { pinta, cierra: cierraYo }; pinta(); requestAnimationFrame(anda); $('pYa').onclick = cierraYo; $('pNom').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
}
function hojaInvita() { hoja('invita', `<h2>Invitar</h2>${invita()}<div class="pie"><button class="ok" id="iNo">Volver a la sala</button></div>`, () => { $('comparte').onclick = comparte; $('iNo').onclick = vuelveSala; }); }
function eligeMapa() {
  abre(`<h2>¿Dónde jugáis?</h2><p>Después podrás marcar las zonas donde salen cajas.</p><div class="pie">${G.mapas.map(m => `<button data-map="${m.id}" class="fila ${m.id === S.sala.mapa ? 'act' : ''}"><b>${esc(m.nombre)}</b><small>${m.r} m de radio${m.zonas?.length ? ` · ${m.zonas.length} zona${m.zonas.length > 1 ? 's' : ''}` : ''}</small></button>`).join('')}<button id="vCrea" class="ok">Crear mapa</button><button id="mNo">Volver a la sala</button></div>`);
  $('mNo').onclick = vuelveSala; alTocar('map', id => { if (+id !== S.sala.mapa) Sala.ponMapa(G.mapas.find(m => m.id === +id)); vuelveSala(); });
  $('vCrea').onclick = () => creaMapa((m, pega) => { if (m) { marcaZonas = { id: m.id, pega }; Sala.ponMapa(m); } vuelveSala(); });
}
// Zonas del mapa de la sala. Se guardan también en el mapa del anfitrión para la próxima vez.
function zonasSala(previo) {
  if (!S.host || D !== S.mapa) return; creando = true;
  zonas(() => { const m = G.mapas.find(m => m.id === D.id); if (m) { m.zonas = D.zonas; m.vz = D.vz; m.cajas = Mapas.sitios(m, foto, Mapas.cuantas(m), [m.camp]); guarda(); } Sala.ponZonas(D.zonas || [], D.vz); vuelveSala(); }, previo);
}

/* ---------- Hojas durante la partida ---------- */
const PIE = '<div class="pie fijo"><button class="ok" id="cerrar">Volver al mapa</button></div>';
const filaPuesto = (j, i, l) => ({ ...j, h: `<span class="pos">${lugar(l, j)}</span>${cab(j)}<span class="nom"><b>${esc(j.n)}${j.id === S.id ? ' (tú)' : ''}</b><small>${j.de} derrota${j.de === 1 ? '' : 's'}</small></span><span class="ch" aria-label="${j.ch} chapas">${j.ch}${MEDALLA}</span>` });
function ranking() {
  const r = S.sala; hoja('ranking', `<div class="rueda"><div class="bloque"><h2>Ranking</h2><p class="mini1">Una chapa por combate ganado.</p>${gente(r, puesto(r.jug).map(filaPuesto))}</div></div>${PIE}`, () => $('cerrar').onclick = cierra);
}
function retar() {
  const r = S.sala, y = Sala.mio(), l = r.jug.filter(j => j.id !== S.id).map(j => {
    const p = S.pos.get(j.id), no = !j.on ? 'Sin conexión' : r.tregua > 0 ? 'Aún no se puede' : Reglas.de(r, j.id) ? 'Combatiendo' : y.ban[j.id] > 0 ? `Revancha en ${Math.ceil(y.ban[j.id] / 60)} min` : '';
    return { ...j, h: `${cab(j)}<span class="nom"><b>${esc(j.n)}</b><small>${no || (p ? `A unos ${Math.max(5, Math.round(dist(p, yo) / 5) * 5)} m` : 'Buscando su posición')}</small></span><button data-reta="${j.id}" ${no ? 'disabled' : ''}>Retar</button>` };
  });
  hoja('retar', `<div class="rueda"><div class="bloque"><h2>¿A quién retas?</h2><p class="mini1">${r.tregua > 0 ? `Se podrá retar en ${mmss(r.tregua)}. Busca cajas mientras.` : I.seis.length ? `Vas con ${I.seis.length} pieza${I.seis.length > 1 ? 's' : ''} en el equipo.` : 'Tu equipo está vacío: mete piezas antes.'}</p>${l.length ? gente(r, l) : '<p>Aún no hay nadie más en la sala.</p>'}</div></div>${PIE}`, () => {
    $('cerrar').onclick = cierra; alTocar('reta', id => { if (!I.seis.length) return; cierra(); Sala.haz({ k: 'reto', a: id }); });
  });
}
function hojaSala() {
  const r = S.sala; hoja('sala', `<div class="rueda"><div class="bloque"><h2>Ajustes</h2>${mandosSonido()}</div><div class="bloque"><h2>Jugadores</h2>${gente(r, r.jug.map(j => ({ ...j, h: `${cab(j)}<span class="nom"><b>${esc(j.n)}</b><small>${j.id === S.hostId ? 'Anfitrión' : j.bot ? 'Bot' : j.on ? 'Jugando' : 'Sin conexión'}</small></span>${conBoton(j)}` })))}</div><div class="bloque"><h2>Invitar</h2>${invita()}</div><div class="bloque"><div class="pie">${S.host ? '<button id="sFin">Terminar la partida</button>' : ''}<button id="sSal">Salir de la sala</button></div></div></div>${PIE}`, () => {
    $('cerrar').onclick = cierra; ataSonido(); $('comparte').onclick = comparte; ataEcha(); seguro('sFin', Sala.acaba); seguro('sSal', salir);
  });
}

/* ---------- Retos y combates ---------- */
const POR_QUE = { rechaza: 'no quiere combatir ahora.', tiempo: 'no ha contestado.', ocupado: 'no puede combatir ahora.', sale: 'se ha ido.', cancela: 'ha retirado el reto.' };
function duelos() {
  const r = S.sala, mios = r.duelos.filter(d => d.a === S.id || d.b === S.id), riv = d => Reglas.jug(r, d.a === S.id ? d.b : d.a), otro = d => riv(d)?.n || 'Tu rival', con = d => riv(d) ? cab(riv(d)) + esc(otro(d)) : otro(d);
  for (const d of mios) if (d.fase === 'no' && d.i > noVisto) { noVisto = d.i; if (d.a === S.id ? d.m !== 'cancela' : d.m === 'cancela' || d.m === 'sale') avisa(`${otro(d)} ${POR_QUE[d.m] || ''}`, 4000); }
  const rt = r.fase === 'juego' && mios.find(d => d.fase === 'reto');
  if (!rt) { if (!$('reto').hidden) $('reto').hidden = true; retoVisto = 0; }
  else {
    if (retoVisto !== rt.i) {
      retoVisto = rt.i; const soy = rt.a === S.id; $('reto').hidden = false;
      $('reto').innerHTML = soy ? `<b>Has retado a ${con(rt)}</b><p>Esperando respuesta… <span id="rT"></span></p><button id="rNo" style="width:100%">Cancelar</button>` : `<b>¡${con(rt)} te reta!</b><p>${I.seis.length ? `Vas con ${I.seis.length} pieza${I.seis.length > 1 ? 's' : ''}.` : 'Tu equipo está vacío.'} <span id="rT"></span></p><div class="dos"><button id="rNo">Ahora no</button><button class="ok" id="rSi" ${I.seis.length ? '' : 'disabled'}>Aceptar</button></div>`;
      const di = si => () => { $('reto').querySelectorAll('button').forEach(b => b.disabled = true); Sala.haz({ k: 'resp', si }); }; $('rNo').onclick = di(false); if ($('rSi')) $('rSi').onclick = di(true);
      if (!soy) { suena('reta'); navigator.vibrate?.([200, 100, 200, 100, 400]); }
    }
    if ($('rT')) $('rT').textContent = Math.max(0, Math.ceil(rt.t)) + ' s';
  }
  const d = mios.find(d => ['juego', 'ver', 'fin'].includes(d.fase) && (dv ? d.i === dv.i : d.fase !== 'fin'));
  if (!d) { if (dv && !dv.anim && !dv.fin) cierraDuelo(); return; }
  const k = d.a === S.id ? 0 : 1, pone = l => l.map((x, i) => ({ p: x.p, fuera: !!x.f, i }));
  if (!dv) {
    dv = { i: d.i, vis: 0, turno: 0, frase: '', c: d.c?.map(q => q?.n) || [] }; cierra(); const nom = otro(d);
    B = { mio: pone(d.p[k]), riv: pone(d.p[1 - k]), nombre: nom, j: riv(d), cara: mandaCara, saca: x => { if (!ocupado && !x.fuera) { ocupado = true; Sala.haz({ k: 'saca', x: x.i }); duelos(); } }, deja: e => { const b = e.currentTarget; if (b.dataset.si) return Sala.haz({ k: 'rinde' }); b.dataset.si = 1; b.classList.add('peligro'); b.textContent = '¿Seguro? Perderás el combate'; } };
    campo();
  }
  d.c?.forEach((q, i) => { if (q && q.n !== dv.c[i]) { dv.c[i] = q.n; sacaCara(q.i, i === k); } });
  if (dv.anim || dv.fin) return;
  if (d.j && dv.vis < d.ronda && (d.fase === 'ver' || d.fase === 'fin' && !d.m)) {
    dv.vis = d.ronda; dv.anim = ocupado = true; $('cuenta').hidden = true; const este = dv;
    return void choca(B.mio[d.j[k]], B.riv[d.j[1 - k]]).then(t => { este.frase = t; este.anim = false; if (dv === este && S.sala) duelos(); });
  }
  if (d.fase === 'juego') {
    const ya = !!(d.ya || d.e.map(v => v != null))[k] || Sala.ocupada(), s = Math.max(0, Math.ceil(d.t));
    if (dv.turno !== d.ronda || dv.ya !== ya) {
      if (dv.turno !== d.ronda) { dv.turno = d.ronda; B.mio = pone(d.p[k]); B.riv = pone(d.p[1 - k]); if (!ya) suena('turno'); }
      dv.ya = ocupado = ya; $('texto').textContent = ya ? `Esperando a ${B.nombre}…` : d.des ? '¡Desempate! Quien gane esta se lleva la chapa.' : `${dv.frase} ¿Qué sacas?`.trim(); pintaEquipos();
    }
    $('cuenta').hidden = ya; $('cuenta').textContent = s; $('cuenta').classList.toggle('prisa', s <= 3);
  } else if (d.fase === 'fin') {
    dv.fin = true; $('cuenta').hidden = true; const g = dv.gana = d.g === S.id; if (g) { Sonido.duckMusic(1600, .3); suena('victoria'); navigator.vibrate?.([60, 40, 60, 40, 200]); } else suena('derrota');
    B.mio = pone(d.p[k]); B.riv = pone(d.p[1 - k]); ocupado = true; pintaEquipos();
    $('texto').textContent = g ? `${d.m === 'rinde' ? `${B.nombre} abandona. ` : d.m === 'sale' ? `${B.nombre} se ha ido. ` : ''}¡Has ganado una chapa!` : d.m === 'rinde' ? `Has abandonado. La chapa es para ${B.nombre}.` : `La chapa es para ${B.nombre}. Tus piezas siguen siendo tuyas.`;
    $('acciones').innerHTML = `<div class="ancho premioChapa">${g ? MEDALLA : ''}</div><button id="deja" class="ok ancho">Volver al mapa</button>`; $('deja').onclick = cierraDuelo;
  }
}
// Caritas para el rival, mientras se espera a que elija
let caraEn = -1e4;
function mandaCara(i) { if (performance.now() - caraEn < 1000 || Sala.ocupada()) return; caraEn = performance.now(); suena('select'); Sala.haz({ k: 'cara', i }); }
function sacaCara(i, mia) {
  const e = $('fondo').parentElement, d = document.createElement('div'), j = mia ? Sala.mio() : B?.j; e.querySelector(mia ? '.carita.mia' : '.carita:not(.mia)')?.remove();
  d.className = 'carita' + (mia ? ' mia' : ''); d.innerHTML = (j ? cab(j) : '') + Caras.cara(i); if (j) d.style.setProperty('--c', COLORES[j.c]); e.append(d); setTimeout(() => d.remove(), 2200); if (!mia) suena('select');
}
function cierraDuelo() { const gana = dv?.gana && S.sala?.fase === 'juego'; dv = null; ocupado = false; $('combate').hidden = true; if (gana) vuelaMedalla(); }

/* ---------- Arranque ---------- */
Sala.inicia({ clave: () => history.replaceState(null, '', '#s=' + S.clave), estado, tic, mundo, fuera, lenta: () => { if ($('eTxt')) $('eTxt').textContent = 'Nadie contesta todavía. Comprueba que el anfitrión tiene la sala abierta y que hay cobertura.'; }, vieja: () => miraVersion(true), relevo: () => avisa('Ahora llevas tú la sala.', 4000), red: () => {} });
usaMapa(G.actual); ponCasa();
{
  const k = location.hash.startsWith('#s=') ? limpiaClave(location.hash) : '';
  if (Sala.vuelve(esClave(k) ? k : '')) alEntrar(); else if (esClave(k)) pideNombre(`Te invitan a la sala ${k}`, '<p>Jugaréis en el mismo mapa y os veréis unos a otros mientras dure la partida.</p>', 'Entrar', n => { Sala.entra(n, k); alEntrar(); }); else portada();
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#s=') && limpiaClave(location.hash) !== S.clave) location.reload(); });
requestAnimationFrame(cuadro);
