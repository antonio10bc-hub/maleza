'use strict';
// FINAL DE PARTIDA. Una secuencia igual para todos: aviso, recuento, clasificación del último al primero, campeón, datos curiosos y botones.
// Va con el reloj de la sala (r.tras: segundos desde que acabó), así que todos ven lo mismo a la vez y quien recarga entra por donde va.
const Final = (() => {
  let v = null;
  const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`, suma = (l, f) => l.reduce((a, j) => a + f(j), 0);
  const niveles = j => Object.entries(j.pz).reduce((a, [p, n]) => a + nivelDe(p) * n, 0);
  // Datos curiosos: [título, valor de cada uno, mínimo para contarlo, cómo se escribe]
  const DATOS = [
    ['Quien más cajas ha abierto', j => j.st.caj, 1, n => cuantos(n, 'caja', 'cajas')],
    ['Quien más niveles ha reunido', niveles, 4, n => cuantos(n, 'nivel', 'niveles')],
    ['Quien más combates ha perdido', j => j.de, 1, n => cuantos(n, 'derrota', 'derrotas')],
    ['La mejor racha', j => j.st.top, 2, n => `${n} seguidas`],
    ['Quien más piezas ha fusionado', j => j.st.fus, 1, n => cuantos(n, 'fusión', 'fusiones')],
    ['Quien más cajas doradas ha pillado', j => j.st.oro, 1, n => cuantos(n, 'dorada', 'doradas')],
    ['Quien más ha retado', j => j.st.ret, 2, n => cuantos(n, 'reto', 'retos')],
    ['Quien más ha andado', j => Math.round(j.st.m), 100, n => n < 1000 ? `${n} m` : `${(n / 1000).toFixed(1).replace('.', ',')} km`],
  ];
  // Solo cuentan los que destacan: con más de dos empatados no hay dato.
  function curiosos(l) {
    const res = [];
    for (const [t, f, min, di] of DATOS) { const m = Math.max(...l.map(f)), q = l.filter(j => f(j) === m); if (m >= min && q.length <= 2 && q.length < l.length) res.push({ t, n: q.map(j => j.n).join(' y '), d: di(m) }); }
    return res.slice(0, 5);
  }

  function guion(l, g, datos, cuentas) {
    const q = [], F = $('final'), $$ = s => [...F.querySelectorAll(s)]; let t = 0;
    const en = (dt, f) => { t += dt; q.push([t, f]); }, ve = (id, si) => $(id).hidden = !si, rueda = (top, ya) => $('fRueda').scrollTo({ top, behavior: ya || quieto ? 'auto' : 'smooth' });
    // Mueve solo la lista, lo justo para que se vea (arriba = la pone la primera)
    const baja = (el, arriba, ya) => { const R = $('fRueda'), a = R.getBoundingClientRect(), b = el.getBoundingClientRect(); if (arriba || b.top < a.top + 14) rueda(R.scrollTop + b.top - a.top - (arriba ? 0 : 14), ya); else if (b.bottom > a.bottom - 24) rueda(R.scrollTop + b.bottom - a.bottom + 24, ya); };
    en(0, vivo => { if (vivo) { Sonido.duckMusic(total * 1000, .22); suena('fin'); navigator.vibrate?.([200, 100, 200]); } });
    // Recuento
    en(2.7, () => { ve('fFin', false); ve('fCta', true); });
    $$('.fNum').forEach((el, i) => en(i ? .55 : .35, vivo => { el.classList.add('ya'); if (vivo) { suena('cuenta', { rate: 1 + i * .09 }); sube(el.querySelector('b'), cuentas[i][0]); } }));
    // Clasificación, del último al primero: el pelotón va rápido y los tres primeros, despacio
    en(2.3, () => { ve('fCta', false); ve('fClas', true); baja($$('.sitio').at(-1), false, true); });
    const pel = Math.max(0, l.length - (g.length ? 3 : 0)), paso = pel ? Math.max(.24, Math.min(.5, 2.4 / pel)) : 0; let hechos = 0;
    for (let i = l.length - 1; i >= g.length; i--) {
      const lento = g.length && i < 3, k = hechos++;
      en(k ? lento ? 1.15 : paso : .8, vivo => { const s = $$('.sitio')[i]; s.classList.add('ya', lento ? 'top' : k % 2 ? 'izq' : 'der'); baja(s); if (vivo) { suena('puesto', { rate: 2 ** (Math.min(k, 9) / 12) }); if (lento) navigator.vibrate?.(40); } });
    }
    if (g.length) {
      en(1.1, vivo => { $$('.sitio').slice(0, g.length).forEach(s => s.classList.add('duda')); rueda(0); $('fTit').textContent = g.length > 1 ? 'Y en lo más alto…' : 'Y gana…'; if (vivo) suena('redoble'); });
      en(1.75, vivo => {
        $$('.sitio').slice(0, g.length).forEach(s => { s.classList.remove('duda'); s.classList.add('ya', 'campeon'); }); $('fTit').textContent = titulo(g); $('fTit').classList.add('gana'); F.classList.add('fiesta');
        if (vivo) { suena('campeon'); navigator.vibrate?.(g.some(j => j.id === S.id) ? [80, 50, 80, 50, 80, 50, 400] : 200); confeti(g); }
      });
      en(3.8, () => {});
    } else { en(.9, vivo => { $('fTit').textContent = 'Nadie ha ganado chapas'; if (vivo) suena('igual'); }); en(1.6, () => {}); }
    // Datos curiosos
    if (datos.length) {
      en(0, () => { ve('fExtra', true); baja($('fExtra'), true); });
      $$('.dato').forEach((el, i) => en(i ? 1.05 : .55, vivo => { el.classList.add('ya'); baja(el); if (vivo) suena('dato', { rate: 2 ** ([0, 2, 4, 7, 9][i] / 12) }); }));
    }
    en(datos.length ? 1.9 : 0, vivo => { v.pie = true; pie(); rueda(0); if (vivo) suena('open'); });
    const total = t; return q;
  }
  const titulo = g => g.length > 1 ? `Empate: ${g.map(j => j.n).join(' y ')}` : g[0].id === S.id ? '¡Has ganado!' : `¡Gana ${g[0].n}!`;
  function sube(el, n) { if (quieto || !n) return; const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 700); el.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(); }
  function confeti(g) {
    if (quieto) return; const d = document.createElement('div'), col = [...g.map(j => VIVOS[j.c]), '#ffd84a', '#fff4dc', '#8fc951']; d.className = 'confeti'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${az(-2, 100)}%;background:${col[i % col.length]};--x:${az(-70, 70)}px;--g:${az(360, 1100)}deg;animation-delay:${i < 45 ? az(0, .5) : az(.8, 2.2)}s;animation-duration:${az(1.9, 3.2)}s"></i>`).join('');
    $('final').append(d); setTimeout(() => d.remove(), 5600);
  }
  // El monigote de quien gana, dando saltos en su tarjeta
  function baila() {
    if (!v) return; const t = performance.now(), mapa = c;
    if (!$('fClas').hidden) document.querySelectorAll('#final .campeon canvas').forEach(q => { const x = q.getContext('2d'), s = quieto ? 0 : Math.abs(Math.sin(t / 210)), j = S.sala && Reglas.jug(S.sala, q.dataset.j); if (!j) return; x.clearRect(0, 0, 280, 300); x.save(); x.translate(140, 288 - s * 24); x.scale(86, 86); x.lineJoin = 'round'; c = x; try { figura(t, true, Math.sin(t / 660) > 0 ? 1 : -1, j); } finally { c = mapa; x.restore(); } });
    requestAnimationFrame(baila);
  }
  function pie() {
    if (!v?.pie) return; const h = `${S.host ? '<button class="ok" id="oOtra">Otra partida</button>' : '<p class="centro">El anfitrión puede empezar otra.</p>'}<div class="dos"><button class="inv" id="oCom">Compartir</button><button id="oSal">Salir de la sala</button></div>`; $('fPie').hidden = false;
    if (v.h === h) return; v.h = h; $('fPie').innerHTML = h; if ($('oOtra')) $('oOtra').onclick = Sala.otra; const y = v; y.postal ||= Postal.pinta(y.datosPostal).catch(() => null); $('oCom').onclick = async () => { const b = await y.postal; if (!b) return void ($('oCom').textContent = 'No se ha podido'); if (await Postal.manda(b) === 'guardada' && $('oCom')) $('oCom').textContent = 'Imagen guardada'; }; seguro('oSal', salir);
  }
  function empieza(r) {
    para(); const l = puesto(r.jug), g = l[0].ch ? l.filter(j => j.ch === l[0].ch && j.de === l[0].de) : [], datos = curiosos(l), min = Math.max(1, Math.round(r.hecho / 60));
    const cuentas = [[r.cmb, 'combate', 'combates'], [suma(l, j => j.st.caj), 'caja abierta', 'cajas abiertas'], [suma(l, j => j.st.fus), 'fusión', 'fusiones'], [min, 'minuto de partida', 'minutos de partida']];
    const F = $('final'); F.className = l.length > 6 ? 'muchos' : ''; F.hidden = false;
    F.innerHTML = `<div class="fEsc" id="fFin"><b>¡Partida acabada!</b></div>
      <div class="fEsc" id="fCta" hidden><h2>Así ha ido</h2><div class="fNums">${cuentas.map(([n, a, b]) => `<div class="fNum"><b>${n}</b><span>${n === 1 ? a : b}</span></div>`).join('')}</div></div>
      <div id="fClas" hidden><div id="fRueda"><h2 id="fTit" aria-live="polite">Clasificación</h2>${l.map((j, i) => { const f = filaPuesto(j, i, l); if (g.includes(j)) f.h = `<canvas width="280" height="300" data-j="${j.id}" aria-hidden="true"></canvas>` + f.h.replace(' (tú)</b>', '</b>').replace(/<cara-yo.*?<\/cara-yo>/, ''); return `<div class="sitio" data-n="${lugar(l, j)}">${gente(r, [{ ...f, on: true }])}</div>`; }).join('')}
      ${datos.length ? `<div id="fExtra" hidden><h2>Lo más destacado</h2>${datos.map(d => `<div class="dato"><span><small>${d.t}</small><b>${rico(d.n, l)}</b></span><em>${d.d}</em></div>`).join('')}</div>` : ''}</div><div class="pie" id="fPie" hidden></div></div>`;
    v = { t0: performance.now() - r.tras * 1000, i: 0, pie: false, h: '', datosPostal: structuredClone({ l, g, datos }) }; v.q = guion(l, g, datos, cuentas); v.reloj = setInterval(paso, 50); paso(); baila();
  }
  function paso() {
    const t = (performance.now() - v.t0) / 1000;
    while (v && v.i < v.q.length && v.q[v.i][0] <= t) { const [cuando, f] = v.q[v.i++], vivo = t - cuando < .8; f(vivo); if (!vivo) document.querySelectorAll('#final .ya, #final .ya .gente, #fTit').forEach(e => e.classList.add('tarde')); } // quien llega tarde lo ve ya puesto
    if (v && v.i >= v.q.length) clearInterval(v.reloj);
  }
  function para() { if (v) clearInterval(v.reloj); v = null; $('final').hidden = true; $('final').innerHTML = ''; }
  return { empieza, para, pie, curiosos };
})();
