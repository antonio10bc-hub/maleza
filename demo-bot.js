'use strict';
// Jugador automático de demo.html. Se carga dentro de cada móvil y usa los mismos botones que una persona.
const Bot = (() => {
  let vivo = false, meta = null, atasco = 0, ultimo = [0, 0], desvio = 0, dir = 0, sigue = 0, retara = 0;
  const ya = () => performance.now(), hay = q => { const b = document.querySelector(q); return b && !b.disabled && b.getClientRects().length ? b : null; };
  const toca = (q, a, b) => { const x = hay(q); if (!x || ya() < sigue) return !!x; if (x.dataset.visto) x.click(); else x.dataset.visto = 1; sigue = ya() + az(a, b); return true; };
  // El primer paso solo «ve» el botón; pulsa en el siguiente, tras una pausa humana.
  const plantilla = () => { const l = []; for (const [p, n] of Object.entries(I.piezas)) for (let i = 0; i < n; i++) l.push(p); return l.sort((a, b) => nivelDe(b) - nivelDe(a)).slice(0, 6); };
  function anda() {
    const l = cajas(), y = Sala.mio(), k = oro || (l.includes(meta) || l.find(c => c.i === meta?.i) || l.length && [...l].sort((a, b) => dist([a.x, a.y], yo) - dist([b.x, b.y], yo))[Math.random() * Math.min(3, l.length) | 0]);
    meta = k === true ? meta : k; if (!meta || y.enf > 4 && !oro && dist([meta.x, meta.y], yo) < 9) return palo = [0, 0];
    if (ya() > atasco) { if (dist(yo, ultimo) < .8 && Math.hypot(...palo)) { desvio = ya() + 1300; dir = az(0, 6.28); } ultimo = [...yo]; atasco = ya() + 1200; }
    const dx = meta.x - yo[0], dy = meta.y - yo[1], d = Math.hypot(dx, dy) || 1;
    palo = ya() < desvio ? [Math.cos(dir), Math.sin(dir)] : [dx / d, dy / d];
  }
  function paso() {
    const r = Sala.S.sala; if (!vivo || !Sala.S.ok || r?.fase !== 'juego') return;
    if (toca('#rSi', 900, 2200) || toca('.premioChapa ~ #deja', 1800, 2600)) return;
    if (hay('#reto') || !$('combate').hidden) { palo = [0, 0]; const l = [...document.querySelectorAll('#acciones [data-i]:not([disabled])')]; if (l.length && !ocupado && ya() > sigue) { sigue = ya() + az(1200, 3000); if (l[0].dataset.visto) elige(l).click(); else l.forEach(b => b.dataset.visto = 1); } return; }
    if (toca('#cajon', 700, 1300) || toca('#sigue', 1300, 2200)) return;
    if (hojaDe === 'retar') { const l = [...document.querySelectorAll('[data-reta]:not([disabled])')]; if (ya() < sigue) return; retara = ya() + az(18000, 40000); return l.length ? elige(l).click() : cierra(); }
    if (!$('hoja').hidden) return;
    if (!Sala.ocupada() && I.piezas) {
      const p = Object.keys(I.piezas).find(p => nivelDe(p) < 5 && I.piezas[p] - I.seis.filter(x => x === p).length >= 3); if (p) return Sala.haz({ k: 'fus', p });
      const m = plantilla(); if ([...m].sort().join() !== [...I.seis].sort().join()) return Sala.haz({ k: 'seis', seis: m });
    }
    if (ya() > retara && !(r.tregua > 0)) { retara = ya() + 12000; sigue = ya() + az(1200, 2200); palo = [0, 0]; return $('bCompite').click(); }
    anda();
  }
  setInterval(paso, 120);
  return { pon(v) { vivo = v; meta = null; palo = [0, 0]; retara = ya() + az(12000, 35000); } };
})();
// Atajos de demo.html para ver la victoria y el final sin esperar. Solo valen en el móvil del anfitrión; el juego normal no carga este archivo.
const Prueba = {
  // Gana el combate en curso; si no hay ninguno, abre uno con alguien que esté libre y lo gana al momento.
  combate() {
    const r = S.sala; if (!S.host || r?.fase !== 'juego' || dv?.fin || volando) return;
    let d = Reglas.de(r, S.id); const cuenta = () => Sala.haz({ k: 'listo', m: cargado });
    if (d?.fase === 'reto') { r.duelos = r.duelos.filter(x => x !== d); d = null; }
    if (!d) {
      const b = r.jug.find(j => j.id !== S.id && j.on && !Reglas.de(r, j.id)); if (!b) return avisa('Ahora mismo todos están combatiendo.');
      const p = j => (j.seis.length ? j.seis : ['piedra1']).map(p => ({ p, f: 0 }));
      r.duelos.push(d = { i: r.n++, a: S.id, b: b.id, fase: 'juego', t: 14, ronda: 1, p: [p(Sala.mio()), p(b)], e: [null, null], j: null, g: null, m: '' }); cuenta();
      return void setTimeout(() => { if (S.sala === r && r.duelos.includes(d) && Reglas.vivo(d)) { Reglas.fin(r, d, S.id, 'prueba'); cuenta(); } }, 1500);
    }
    Reglas.fin(r, d, S.id, 'prueba'); cuenta();
  },
  // Termina la partida con las chapas que haya; con ganar = true, te deja por delante de todos.
  final(ganar) {
    const r = S.sala; if (!S.host || r?.fase !== 'juego') return;
    if (ganar) { const y = Sala.mio(); y.ch = Math.max(y.ch, 1 + Math.max(0, ...r.jug.filter(j => j !== y).map(j => j.ch))); }
    // Nada más empezar no hay nada que contar: se inventa una partida para que el resumen se vea entero
    if (r.hecho < 90) { const d = n => Math.random() * n | 0; r.cmb = 0; for (const j of r.jug) { if (!ganar || j !== Sala.mio()) j.ch = d(5); j.de = d(4); Object.assign(j.st, { caj: 5 + d(12), oro: d(3), fus: d(5), ret: d(7), top: Math.min(j.ch, 1 + d(4)), m: 200 + d(900) }); for (let i = 0; i < 6; i++) { const p = sorteo(PROB); j.pz[p] = (j.pz[p] || 0) + 1; } r.cmb += j.ch; } r.hecho = r.dura * 60; if (ganar) { const y = Sala.mio(); y.ch = 1 + Math.max(...r.jug.map(j => j.ch)); r.cmb += y.ch; y.st.top = Math.min(3, y.ch); } }
    Sala.acaba();
  },
};
