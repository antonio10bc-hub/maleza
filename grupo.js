'use strict';
// Pantallas del juego en grupo: portada, sala, los demás en el mapa, retos, ranking y podio.
// El estado manda: llega de sala.js y aquí solo se pinta y se piden acciones con Sala.haz().
const S = Sala.S, MEDALLA = '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="#2b1b17" stroke-width="1.8" stroke-linejoin="round"><path d="M7 2h10l-3 8h-4z" fill="#d9482b"/><circle cx="12" cy="15" r="7" fill="#ffd84a"/><path d="M12 11.5l1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z" fill="#fff4dc" stroke-width="1"/></svg>';
let faseVista = null, cargado = 0, creando = false, oroVisto = 0, notiVista = 0, cajaVista = null, dv = null, noVisto = 0, retoVisto = 0, pulsado = false, htmlDe = '', salaRed = '', avisado = 0;
const vistos = new Map(); // dónde se está dibujando a cada uno
addEventListener('pointerdown', () => pulsado = true, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => pulsado = false, 60), true);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const enlace = () => `${location.origin}${location.pathname}#s=${S.clave}`;
const puesto = l => [...l].sort((a, b) => b.ch - a.ch || a.de - b.de || a.n.localeCompare(b.n));
const pin = j => `<i class="pin" style="background:${COLORES[j.c]}"></i>`;
// Hoja viva: se repinta solo si cambia, y nunca con el dedo encima.
function hoja(n, html, ata) {
  if (hojaDe === n && htmlDe === html) return;
  const y = hojaDe === n ? $('hojaIn').querySelector('.rueda')?.scrollTop || 0 : 0;
  abre(html); hojaDe = n; htmlDe = html; ata(); const q = $('hojaIn').querySelector('.rueda'); if (q) q.scrollTop = y;
}
const alTocar = (a, f) => $('hojaIn').querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => f(b.dataset[a], b));
const seguro = (id, f) => { const b = $(id); if (b) b.onclick = () => { if (b.dataset.si) return f(); b.dataset.si = 1; b.textContent = '¿Seguro? Toca otra vez'; }; };

/* ---------- Entrar ---------- */
function portada() {
  abre(`<h2 class="logo">Maleza</h2><p class="centro">Busca cajas andando, junta piedras, papeles y tijeras, y rétate con los demás.</p><div class="pie"><button class="ok" id="pCrea">Crear sala</button><button id="pUne">Unirse a una sala</button><button id="pSolo">Jugar solo</button></div>`);
  $('pSolo').onclick = () => { cierra(); if (!G.piezas) inicio(); else if (!G.mapas.length) listaMapas(); };
  $('pCrea').onclick = () => pideNombre('Crear sala', '', 'Crear', n => { Sala.crea(n); alEntrar(); const m = G.mapas.find(m => m.id === G.actual) || G.mapas[0]; if (m) Sala.ponMapa(m); });
  $('pUne').onclick = () => pideNombre('Unirse a una sala', '<p>Escanea con la cámara el código del anfitrión, o pega aquí el enlace que te ha pasado.</p><label>Enlace<input id="uEnl" autocomplete="off" inputmode="url"></label>', 'Entrar', n => {
    const k = $('uEnl').value.trim().split('#s=').pop(); if (!esClave(k)) return 'Ese enlace no es de una sala.'; Sala.entra(n, k); alEntrar();
  });
}
function pideNombre(tit, extra, boton, f) {
  abre(`<h2>${tit}</h2><form id="fN">${extra}<label>Tu nombre<input id="uNom" maxlength="14" autocomplete="nickname" value="${esc(S.nombre)}"></label><p class="nota" id="uMal" role="alert"></p><div class="pie"><button class="ok">${boton}</button><button type="button" id="uNo">Volver</button></div></form>`);
  $('uNo').onclick = () => { quitaHash(); portada(); };
  $('fN').onsubmit = e => { e.preventDefault(); const n = $('uNom').value.trim(), mal = n ? f(n) : 'Escribe tu nombre.'; if (mal) $('uMal').textContent = mal; };
}
const quitaHash = () => history.replaceState(null, '', location.pathname + location.search);
function alEntrar() {
  I = { piezas: null, seis: [], victorias: 0 }; history.replaceState(null, '', '#s=' + S.clave); faseVista = null; cajaVista = null; oro = null; cargado = 0; vistos.clear(); barra();
  if (!S.ok) { abre('<h2>Entrando en la sala…</h2><p id="eTxt" role="status">Buscando al anfitrión.</p><div class="pie"><button id="eNo">Cancelar</button></div>'); hojaDe = 'entrando'; $('eNo').onclick = salir; } else estado();
}
function salir() {
  Sala.sal(); I = G; dv = null; oro = null; creando = false; faseVista = null; quitaHash(); $('reto').hidden = $('combate').hidden = $('enfria').hidden = true; $('titulo').textContent = 'Maleza'; ocupado = false;
  ponCasa(); usaMapa(G.actual); portada();
}
const fuera = t => { salir(); abre(`<h2>Fuera de la sala</h2><p>${esc(t)}</p><div class="pie"><button class="ok" id="fOk">Vale</button></div>`); $('fOk').onclick = portada; };

/* ---------- Mapa común ---------- */
async function carga(m) {
  await usaMapa(null, m); if (D !== m) return;
  cargado = m.id; Sala.haz({ k: 'listo', m: m.id });
}
const mundo = () => D === S.mapa && cargado === D?.id ? { cuantas: Mapas.cuantas(D), sitios: (n, evita) => Mapas.sitios(D, foto, n, [D.camp, ...evita]) } : null;
function pideCaja(k) { const y = Sala.mio(); if (S.sala.fase !== 'juego' || Sala.ocupada() || k !== oro && y.enf > 0) return; Sala.haz({ k: 'coge', i: k.i }); }
function otros(t, dt, cosas) {
  if (S.sala?.fase !== 'juego' || cargado !== S.sala.mapa) return;
  for (const j of S.sala.jug) {
    const q = S.pos.get(j.id); if (j.id === S.id || !j.on || !q) { vistos.delete(j.id); continue; }
    let v = vistos.get(j.id); if (!v) vistos.set(j.id, v = { p: [...q], mira: 1 });
    const d = dist(v.p, q), f = d > 40 ? 1 : Math.min(1, dt * 2.5); if (Math.abs(q[0] - v.p[0]) > .15) v.mira = Math.sign(q[0] - v.p[0]);
    v.p[0] += (q[0] - v.p[0]) * f; v.p[1] += (q[1] - v.p[1]) * f;
    cosas.push([v.p[1], () => {
      if (entero) chincheta(v.p, COLORES[j.c], .8); else { c.save(); c.translate(...v.p); c.scale(PERSONA, PERSONA); figura(t, d > .25, v.mira, COLORES[j.c]); c.restore(); }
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
  if (oro && oro.i !== oroVisto) { oroVisto = oro.i; avisa('¡Caja dorada para el primero que llegue!', 5000); navigator.vibrate?.([80, 60, 80, 60, 200]); pip(659, 784, 988, 1319); }
  if (r.noti && r.noti.n !== notiVista) { notiVista = r.noti.n; if (faseVista === 'juego' && !r.noti.id.includes(S.id)) avisa(r.noti.t, 4500); }
  if (r.fase !== faseVista) {
    const antes = faseVista; faseVista = r.fase; creando = false;
    if (r.fase === 'juego') { cierra(); entero = false; cajaVista = y.ult?.n ?? 0; avisado = 0; r.mando ? ponCasa() : ponGPS(); if (antes === 'sala') { avisa('¡A por las cajas!', 4000); pip(523, 659, 784); navigator.vibrate?.(200); } }
    if (r.fase === 'fin') { pip(784, 988, 1175, 1568); navigator.vibrate?.([200, 100, 200]); }
  }
  if (r.fase === 'juego' && y.ult && y.ult.n !== cajaVista) { cajaVista = y.ult.n; if ($('combate').hidden) abreCaja(y.ult); }
  duelos(); if (!hojaDe || hojaDe === 'entrando') vivas_();
}
// Hojas que se refrescan solas
function vivas_() {
  const r = S.sala; if (!S.ok || !r || pulsado) return;
  if (r.fase === 'sala') { if (!creando) vestibulo(); }
  else if (r.fase === 'fin') { if (!dv) podio(); }
  else if (hojaDe === 'ranking') ranking(); else if (hojaDe === 'retar') retar(); else if (hojaDe === 'sala') hojaSala();
}
function tic() {
  const r = S.sala, y = Sala.mio(); if (!S.ok || !r || !y) return;
  const juega = r.fase === 'juego';
  if (juega && cargado === r.mapa && !lejos && (modo === 'casa' || !primera)) Sala.aqui(...yo);
  const t = juega ? mmss(r.queda) : 'Maleza'; if ($('titulo').textContent !== t) $('titulo').textContent = t;
  for (const m of [300, 60]) if (juega && r.queda <= m && r.queda > m - 3 && avisado !== m) { avisado = m; avisa(m === 300 ? 'Quedan 5 minutos.' : '¡Último minuto!', 4000); pip(440, 440); }
  const e = juega && y.enf > 0 ? `Otra caja en ${Math.ceil(y.enf)} s` : ''; $('enfria').hidden = !e; if ($('enfria').textContent !== e) $('enfria').textContent = e;
  if (S.hay === false && salaRed !== 'mal') { salaRed = 'mal'; avisa('Sin conexión. Reconectando…', 0); } else if (S.hay && salaRed === 'mal') { salaRed = ''; avisa('Conectado otra vez.'); }
  duelos(); vivas_();
}

/* ---------- Vestíbulo ---------- */
let qrDe = '', qrSvg = '';
function qr() {
  if (qrDe === S.clave) return qrSvg;
  if (typeof qrcode === 'undefined') { if (!qr.pide) { qr.pide = true; const s = document.createElement('script'); s.src = 'vendor/qrcode-2.0.4.js'; s.onerror = () => { qr.pide = false; s.remove(); }; document.head.append(s); } return ''; }
  const q = qrcode(0, 'M'); q.addData(enlace()); q.make(); qrDe = S.clave; return qrSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
}
const invita = () => `<div class="qr">${qr()}<small class="centro">Que lo escaneen con la cámara. Quien tenga el enlace entra y ve dónde estáis: pásalo solo a quien juegue.</small><button id="comparte">Compartir enlace</button></div>`;
async function comparte() {
  try { if (navigator.share) return await navigator.share({ title: 'Maleza', text: 'Únete a mi partida de Maleza', url: enlace() }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(enlace()); $('comparte').textContent = 'Enlace copiado'; } catch { $('comparte').textContent = 'No he podido copiarlo'; }
}
const gente = (r, f) => `<div class="gente">${f.map(j => `<div class="${j.id === S.id ? 'yo' : ''} ${j.on ? '' : 'off'}">${j.h || ''}</div>`).join('')}</div>`;
const conBoton = j => S.host && j.id !== S.id ? `<button data-echa="${j.id}" aria-label="Sacar a ${esc(j.n)}">Sacar</button>` : '';
const ataEcha = () => alTocar('echa', (id, b) => { if (b.dataset.si) return Sala.echa(id); b.dataset.si = 1; b.textContent = '¿Seguro?'; });
function vestibulo() {
  const r = S.sala, h = S.host, an = Reglas.jug(r, S.hostId), op = (k, l) => `<div class="op">${l.map(([v, t]) => `<button data-${k}="${v}" class="${r[k] === v ? 'act' : ''}" ${h ? '' : 'disabled'}>${t}</button>`).join('')}</div>`;
  const falta = !r.mapa ? 'Elige un mapa para empezar.' : cargado !== r.mapa ? 'Preparando el mapa…' : '', sin = r.jug.filter(j => j.on && j.l !== r.mapa).length;
  hoja('vestibulo', `<div class="rueda"><div class="bloque"><h2>Sala de ${esc(an?.n || '…')}</h2>${invita()}</div>
    <div class="bloque"><h2>Jugadores <span class="cta">${r.jug.length} de ${MAX_JUG}</span></h2>${gente(r, r.jug.map(j => ({ ...j, h: `${pin(j)}<span class="nom"><b>${esc(j.n)}</b><small>${j.id === S.hostId ? 'Anfitrión · ' : ''}${!j.on ? 'Sin conexión' : !r.mapa ? 'Dentro' : j.l === r.mapa ? 'Listo' : 'Cargando el mapa…'}</small></span>${conBoton(j)}` })))}</div>
    <div class="bloque"><h2>Partida</h2><h3>Mapa</h3>${h ? `<div class="pie">${G.mapas.map(m => `<button data-map="${m.id}" class="fila ${m.id === r.mapa ? 'act' : ''}"><b>${esc(m.nombre)}</b><small>${m.r} m de radio</small></button>`).join('')}<button id="vCrea" class="${G.mapas.length ? '' : 'ok'}">Crear mapa</button></div>` : `<p>${S.mapa ? esc(S.mapa.nombre) + ` · ${+S.mapa.r} m de radio` : 'El anfitrión aún no lo ha elegido.'}</p>`}
    <h3>Duración</h3>${op('dura', [[15, '15 min'], [30, '30 min'], [60, '1 hora']])}<h3>Cómo os movéis</h3>${op('mando', [[false, 'Andando (GPS)'], [true, 'Con mando']])}</div></div>
    <div class="pie fijo">${h ? `<button class="ok" id="vYa" ${falta ? 'disabled' : ''}>${falta || (sin ? `Empezar (${sin} aún cargando)` : 'Empezar')}</button>` : `<p class="centro">Esperando a que ${esc(an?.n || 'el anfitrión')} empiece…</p>`}<button id="vSal">Salir de la sala</button></div>`, () => {
    $('comparte').onclick = comparte; seguro('vSal', salir); ataEcha(); if (!h) return;
    alTocar('map', id => Sala.ponMapa(G.mapas.find(m => m.id === +id))); alTocar('dura', v => Sala.pone('dura', +v)); alTocar('mando', v => Sala.pone('mando', v === 'true'));
    $('vCrea').onclick = () => { creando = true; creaMapa(m => { creando = false; if (m) Sala.ponMapa(m); else vestibulo(); }); }; $('vYa').onclick = Sala.empieza;
  });
}

/* ---------- Hojas durante la partida ---------- */
const PIE = '<div class="pie fijo"><button class="ok" id="cerrar">Volver al mapa</button></div>';
const filaPuesto = (j, i) => ({ ...j, h: `<span class="pos">${i + 1}</span>${pin(j)}<span class="nom"><b>${esc(j.n)}${j.id === S.id ? ' (tú)' : ''}</b><small>${j.de} derrota${j.de === 1 ? '' : 's'}</small></span><span class="ch" aria-label="${j.ch} chapas">${j.ch}${MEDALLA}</span>` });
function ranking() {
  const r = S.sala; hoja('ranking', `<div class="rueda"><div class="bloque"><h2>Ranking</h2><p class="mini1">Una chapa por combate ganado.</p>${gente(r, puesto(r.jug).map(filaPuesto))}</div></div>${PIE}`, () => $('cerrar').onclick = cierra);
}
function retar() {
  const r = S.sala, y = Sala.mio(), l = r.jug.filter(j => j.id !== S.id).map(j => {
    const p = S.pos.get(j.id), no = !j.on ? 'Sin conexión' : Reglas.de(r, j.id) ? 'Combatiendo' : y.ban[j.id] > 0 ? `Revancha en ${Math.ceil(y.ban[j.id] / 60)} min` : '';
    return { ...j, h: `${pin(j)}<span class="nom"><b>${esc(j.n)}</b><small>${no || (p ? `A unos ${Math.max(5, Math.round(dist(p, yo) / 5) * 5)} m` : 'Buscando su posición')}</small></span><button data-reta="${j.id}" ${no ? 'disabled' : ''}>Retar</button>` };
  });
  hoja('retar', `<div class="rueda"><div class="bloque"><h2>¿A quién retas?</h2><p class="mini1">${I.seis.length ? `Vas con ${I.seis.length} pieza${I.seis.length > 1 ? 's' : ''} en el equipo.` : 'Tu equipo está vacío: mete piezas antes.'}</p>${l.length ? gente(r, l) : '<p>Aún no hay nadie más en la sala.</p>'}</div></div>${PIE}`, () => {
    $('cerrar').onclick = cierra; alTocar('reta', id => { if (!I.seis.length) return; cierra(); Sala.haz({ k: 'reto', a: id }); });
  });
}
function hojaSala() {
  const r = S.sala; hoja('sala', `<div class="rueda"><div class="bloque"><h2>Sala</h2>${gente(r, r.jug.map(j => ({ ...j, h: `${pin(j)}<span class="nom"><b>${esc(j.n)}</b><small>${j.id === S.hostId ? 'Anfitrión' : j.on ? 'Jugando' : 'Sin conexión'}</small></span>${conBoton(j)}` })))}</div><div class="bloque"><h2>Invitar</h2>${invita()}</div><div class="bloque"><div class="pie">${S.host ? '<button id="sFin">Terminar la partida</button>' : ''}<button id="sSal">Salir de la sala</button></div></div></div>${PIE}`, () => {
    $('cerrar').onclick = cierra; $('comparte').onclick = comparte; ataEcha(); seguro('sFin', Sala.acaba); seguro('sSal', salir);
  });
}
function podio() {
  const r = S.sala, l = puesto(r.jug), g = l.filter(j => j.ch && j.ch === l[0].ch && j.de === l[0].de);
  hoja('podio', `<div class="rueda"><div class="bloque"><h2>${!g.length ? 'Nadie ha ganado chapas' : g.length > 1 ? `Empate: ${g.map(j => esc(j.n)).join(' y ')}` : g[0].id === S.id ? '¡Has ganado!' : `¡Gana ${esc(g[0].n)}!`}</h2><p class="mini1">${(n => `${n} combate${n === 1 ? '' : 's'} en ${r.dura} minutos.`)(r.jug.reduce((a, j) => a + j.ch, 0))}</p>${gente(r, l.map(filaPuesto))}</div></div>
    <div class="pie fijo">${S.host ? '<button class="ok" id="oOtra">Otra partida</button>' : '<p class="centro">El anfitrión puede empezar otra.</p>'}<button id="oSal">Salir de la sala</button></div>`, () => { if ($('oOtra')) $('oOtra').onclick = Sala.otra; seguro('oSal', salir); });
}

/* ---------- Retos y combates ---------- */
const POR_QUE = { rechaza: 'no quiere combatir ahora.', tiempo: 'no ha contestado.', ocupado: 'no puede combatir ahora.', sale: 'se ha ido.', cancela: 'ha retirado el reto.' };
function duelos() {
  const r = S.sala, mios = r.duelos.filter(d => d.a === S.id || d.b === S.id), otro = d => Reglas.jug(r, d.a === S.id ? d.b : d.a)?.n || 'Tu rival';
  for (const d of mios) if (d.fase === 'no' && d.i > noVisto) { noVisto = d.i; if (d.a === S.id ? d.m !== 'cancela' : d.m === 'cancela' || d.m === 'sale') avisa(`${otro(d)} ${POR_QUE[d.m] || ''}`, 4000); }
  const rt = r.fase === 'juego' && mios.find(d => d.fase === 'reto');
  if (!rt) { if (!$('reto').hidden) $('reto').hidden = true; retoVisto = 0; }
  else {
    if (retoVisto !== rt.i) {
      retoVisto = rt.i; const soy = rt.a === S.id; $('reto').hidden = false;
      $('reto').innerHTML = soy ? `<b>Has retado a ${esc(otro(rt))}</b><p>Esperando respuesta… <span id="rT"></span></p><button id="rNo" style="width:100%">Cancelar</button>` : `<b>¡${esc(otro(rt))} te reta!</b><p>${I.seis.length ? `Vas con ${I.seis.length} pieza${I.seis.length > 1 ? 's' : ''}.` : 'Tu equipo está vacío.'} <span id="rT"></span></p><div class="dos"><button id="rNo">Ahora no</button><button class="ok" id="rSi" ${I.seis.length ? '' : 'disabled'}>Aceptar</button></div>`;
      const di = si => () => { $('reto').querySelectorAll('button').forEach(b => b.disabled = true); Sala.haz({ k: 'resp', si }); }; $('rNo').onclick = di(false); if ($('rSi')) $('rSi').onclick = di(true);
      if (!soy) { pip(440, 587, 440, 587, 784); navigator.vibrate?.([200, 100, 200, 100, 400]); }
    }
    if ($('rT')) $('rT').textContent = Math.max(0, Math.ceil(rt.t)) + ' s';
  }
  const d = mios.find(d => ['juego', 'ver', 'fin'].includes(d.fase) && (dv ? d.i === dv.i : d.fase !== 'fin'));
  if (!d) { if (dv && !dv.anim && !dv.fin) cierraDuelo(); return; }
  const k = d.a === S.id ? 0 : 1, pone = l => l.map((x, i) => ({ p: x.p, fuera: !!x.f, i }));
  if (!dv) {
    dv = { i: d.i, vis: 0, turno: 0, frase: '' }; cierra(); const nom = otro(d);
    B = { mio: pone(d.p[k]), riv: pone(d.p[1 - k]), nombre: nom, saca: x => { if (!ocupado && !x.fuera) { ocupado = true; Sala.haz({ k: 'saca', x: x.i }); duelos(); } }, deja: e => { const b = e.currentTarget; if (b.dataset.si) return Sala.haz({ k: 'rinde' }); b.dataset.si = 1; b.textContent = '¿Seguro? Perderás el combate'; } };
    campo();
  }
  if (dv.anim || dv.fin) return;
  if (d.j && dv.vis < d.ronda && (d.fase === 'ver' || d.fase === 'fin' && !d.m)) {
    dv.vis = d.ronda; dv.anim = ocupado = true; $('cuenta').hidden = true; const este = dv;
    return void choca(B.mio[d.j[k]], B.riv[d.j[1 - k]]).then(t => { este.frase = t; este.anim = false; if (dv === este && S.sala) duelos(); });
  }
  if (d.fase === 'juego') {
    const ya = !!(d.ya || d.e.map(v => v != null))[k] || Sala.ocupada(), s = Math.max(0, Math.ceil(d.t));
    if (dv.turno !== d.ronda || dv.ya !== ya) {
      if (dv.turno !== d.ronda) { dv.turno = d.ronda; B.mio = pone(d.p[k]); B.riv = pone(d.p[1 - k]); if (!ya) pip(392, 523); }
      dv.ya = ocupado = ya; $('texto').textContent = ya ? `Esperando a ${B.nombre}…` : d.des ? '¡Desempate! Quien gane esta se lleva la chapa.' : `${dv.frase} ¿Qué sacas?`.trim(); pintaEquipos();
    }
    $('cuenta').hidden = ya; $('cuenta').textContent = s; $('cuenta').classList.toggle('prisa', s <= 3);
  } else if (d.fase === 'fin') {
    dv.fin = true; $('cuenta').hidden = true; const g = d.g === S.id; if (g) { pip(523, 659, 784, 1047); navigator.vibrate?.([60, 40, 60, 40, 200]); } else pip(330, 262);
    B.mio = pone(d.p[k]); B.riv = pone(d.p[1 - k]); ocupado = true; pintaEquipos();
    $('texto').textContent = g ? `${d.m === 'rinde' ? `${B.nombre} abandona. ` : d.m === 'sale' ? `${B.nombre} se ha ido. ` : ''}¡Has ganado una chapa!` : d.m === 'rinde' ? `Has abandonado. La chapa es para ${B.nombre}.` : `La chapa es para ${B.nombre}. Tus piezas siguen siendo tuyas.`;
    $('acciones').innerHTML = `<div class="ancho premioChapa">${g ? MEDALLA : ''}</div><button id="deja" class="ok ancho">Volver al mapa</button>`; $('deja').onclick = cierraDuelo;
  }
}
function cierraDuelo() { dv = null; ocupado = false; $('combate').hidden = true; }

/* ---------- Arranque ---------- */
Sala.inicia({ estado, tic, mundo, fuera, lenta: () => { if ($('eTxt')) $('eTxt').textContent = 'Nadie contesta todavía. Comprueba que el anfitrión tiene la sala abierta y que hay cobertura.'; }, vieja: () => avisa('Hay una versión nueva del juego. Recarga la página.', 0), relevo: () => avisa('Ahora llevas tú la sala.', 4000), red: () => {} });
usaMapa(G.actual); ponCasa();
{
  const k = location.hash.startsWith('#s=') ? location.hash.slice(3) : '';
  if (Sala.vuelve(esClave(k) ? k : '')) alEntrar(); else if (esClave(k)) pideNombre('Te han invitado a una sala', '<p>Jugaréis en el mismo mapa y os veréis unos a otros mientras dure la partida.</p>', 'Entrar', n => { Sala.entra(n, k); alEntrar(); }); else portada();
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#s=') && location.hash.slice(3) !== S.clave) location.reload(); });
requestAnimationFrame(cuadro);
