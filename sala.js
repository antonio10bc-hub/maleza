'use strict';
// SALA. Reparto como en Pique: el anfitrión tiene el estado y lo difunde; los demás le mandan lo que hacen.
// Si calla, sigue el siguiente con la última copia (sube term). Aquí no hay pantallas: van en grupo.js.
const ENFRIA = 20, REVANCHA = 180, T_RETO = 15, T_TURNO = 10, T_VER = 3.7, MAX_JUG = 30, PROTO = 6, CARAS = 4;
const TREGUA = 180; // al empezar, segundos sin poder retar a nadie. En partidas de menos de 10 minutos, el 30 % del tiempo
// COLORES: pasteles para las tarjetas de jugador (sala, retar, ranking y final). VIVOS: los mismos, para la camiseta y la chincheta.
const COLORES = ['#f49189', '#8fb8ee', '#bea0e6', '#98d694', '#f2a5cc', '#f8d872', '#86d3cd', '#c9a27e', '#c6e27a', '#f8ae76',
  '#ffc4b5', '#a9def5', '#9fa3ea', '#b5ecd0', '#ec8fe0', '#cf8a98', '#b9bd7c', '#c3c7cc', '#8d8a96', '#f4efe4',
  '#ff7f6e', '#6f8fd8', '#b784a7', '#d9f2a0', '#ffd6e8', '#e0bc4f', '#6fb5c4', '#b58c7a', '#7fbf8a', '#ded0fb'];
const VIVOS = ['#d9482b', '#2f7fd1', '#8a4fc9', '#2e9c5a', '#e0679f', '#e8b21c', '#1f9c9c', '#7a5238', '#9ccc3a', '#e8792b',
  '#ff9f87', '#5fc0ef', '#3a3fae', '#6fd6a5', '#c41fae', '#8e1f3b', '#7c8030', '#8a929c', '#34323c', '#f1ece0',
  '#f4443c', '#23468f', '#6d2a5c', '#c9e84a', '#ffb3d4', '#a87f00', '#0e5a6b', '#4a2a1c', '#14532d', '#b9a2f5'];
const NOM_COLOR = ['Rojo', 'Azul', 'Morado', 'Verde', 'Rosa', 'Amarillo', 'Turquesa', 'Marrón', 'Lima', 'Naranja', 'Salmón', 'Celeste', 'Añil', 'Menta', 'Fucsia', 'Granate', 'Oliva', 'Gris', 'Negro', 'Blanco', 'Coral', 'Cobalto', 'Ciruela', 'Pistacho', 'Chicle', 'Mostaza', 'Petróleo', 'Chocolate', 'Bosque', 'Lavanda'];
const PIELES = ['#fde0cb', '#f6c5a0', '#e0a677', '#c28658', '#99633f', '#75492f'];
const PELOS = ['Corto', 'Melena', 'Rizado', 'Coletas']; // mismo orden que arte/explorador.webp
const GORROS = ['Sin nada', 'Paja', 'Gorra', 'Vaquero', 'Lana', 'Boina', 'Safari', 'Pescador', 'Flores', 'Pañuelo', 'Casco', 'Mago', 'Oso']; // mismo orden que arte/sombreros.webp

const Reglas = {
  az: (a, b) => a + Math.random() * (b - a),
  nombre: n => String(n || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 14) || 'Jugador',
  nueva: () => ({ term: 1, rev: 0, fase: 'sala', mapa: 0, dura: 30, mando: false, queda: 0, n: 1, jug: [], cajas: [], pend: [], oro: null, oroEn: 0, duelos: [], noti: null, tregua: 0, vz: 0, hecho: 0, cmb: 0, tras: 0 }),
  // st, para el resumen final: cajas, doradas, fusiones, retos lanzados, racha actual y mejor, metros andados
  equipa: j => Object.assign(j, { pz: { piedra1: 1, papel1: 1, tijera1: 1 }, seis: ['piedra1', 'papel1', 'tijera1'], ch: 0, de: 0, enf: 0, ban: {}, st: { caj: 0, oro: 0, fus: 0, ret: 0, rac: 0, top: 0, m: 0 } }),
  jug: (r, id) => r.jug.find(j => j.id === id),
  // Aspecto: c camiseta (única en la sala), pi piel, pe peinado, so sombrero. Lo que no valga se queda como estaba.
  viste(r, j, a) {
    if (!a || typeof a !== 'object') return; const va = (v, l) => Number.isInteger(v) && v >= 0 && v < l.length;
    if (va(a.c, COLORES) && !r.jug.some(q => q !== j && q.c === a.c)) j.c = a.c; if (va(a.pi, PIELES)) j.pi = a.pi; if (va(a.pe, PELOS)) j.pe = a.pe; if (va(a.so, GORROS)) j.so = a.so;
  },
  entra(r, id, n, a) {
    let j = this.jug(r, id); n = this.nombre(n);
    for (let base = n, k = 2; r.jug.some(q => q.id !== id && q.n.toLowerCase() === n.toLowerCase()); k++) n = `${base.slice(0, 11)} ${k}`;
    if (j) { j.n = n; j.on = true; return j; }
    if (r.jug.length >= MAX_JUG) return null;
    r.jug.push(j = this.equipa({ id, n, on: true, op: 0, l: 0, ult: null, pi: 1, pe: 0, so: 1, c: COLORES.findIndex((_, i) => !r.jug.some(q => q.c === i)) })); this.viste(r, j, a);
    return j;
  },
  sale(r, id) { for (const d of r.duelos) if ((d.a === id || d.b === id) && this.vivo(d)) d.fase === 'reto' ? this.no(d, 'sale') : this.fin(r, d, d.a === id ? d.b : d.a, 'sale'); r.jug = r.jug.filter(j => j.id !== id); },
  avisa(r, t, id = '') { r.noti = { n: r.n++, t, id }; },

  empieza(r, mundo, pos) {
    if (!mundo || r.fase !== 'sala') return false;
    r.jug = r.jug.filter(j => j.on); r.jug.forEach(j => this.equipa(j));
    Object.assign(r, { fase: 'juego', queda: r.dura * 60, tregua: Math.min(TREGUA, r.dura * 18), pend: [], oro: null, oroEn: this.az(90, 150), duelos: [], noti: null, hecho: 0, cmb: 0, tras: 0 });
    r.cajas = mundo.sitios(Math.min(MAX_JUG * 3, Math.max(mundo.cuantas, r.jug.length * 3)), pos).map(p => this.caja(r, p));
    if (!r.cajas.length) r.pend = [3]; // zonas muy pequeñas: se vuelve a intentar
    return true;
  },
  caja: (r, p) => ({ i: r.n++, x: p.x, y: p.y }),

  // Pasa el tiempo. Devuelve si ha cambiado algo que haya que contar.
  tic(r, dt, mundo, pos) {
    if (r.fase === 'fin') r.tras += dt; // reloj de la secuencia final
    if (r.fase !== 'juego') return false;
    let ch = false; r.queda -= dt; r.hecho += dt; if (r.tregua > 0 && (r.tregua = Math.max(0, r.tregua - dt)) === 0) ch = true;
    for (const j of r.jug) { j.enf = Math.max(0, j.enf - dt); for (const k in j.ban) if ((j.ban[k] -= dt) <= 0) delete j.ban[k]; }
    if (r.queda <= 0) { Object.assign(r, { fase: 'fin', queda: 0, tras: 0, oro: null, duelos: [], cajas: [], pend: [] }); return true; }
    r.pend = r.pend.map(t => t - dt);
    if (mundo) {
      const listas = r.pend.filter(t => t <= 0).length;
      if (listas) { r.pend = r.pend.filter(t => t > 0); const l = mundo.sitios(listas, [...pos, ...r.cajas.map(k => [k.x, k.y])]); r.cajas.push(...l.map(p => this.caja(r, p))); for (let i = l.length; i < listas; i++) r.pend.push(10); ch = true; }
      if (r.oro) { if ((r.oro.queda -= dt) <= 0) { r.oro = null; r.oroEn = this.az(150, 270); this.avisa(r, 'La caja dorada se ha esfumado.'); ch = true; } }
      else if ((r.oroEn -= dt) <= 0) {
        const p = mundo.sitios(1, [...pos, ...r.cajas.map(k => [k.x, k.y])])[0]; r.oroEn = 20;
        if (p) { r.oro = { ...this.caja(r, p), queda: Math.max(90, ...pos.map(q => Math.hypot(q[0] - p.x, q[1] - p.y) + 60)) }; ch = true; }
      }
    }
    for (const d of r.duelos) {
      if ((d.t -= dt) > 0) continue; ch = true;
      if (d.fase === 'reto') this.no(d, 'tiempo');
      else if (d.fase === 'juego') { for (const k of [0, 1]) if (d.e[k] == null) d.e[k] = elegible(d.p[k]); this.resuelve(d); }
      else if (d.fase === 'ver') { const [m, n] = d.p.map(l => l.some(x => !x.f)); 
        if (d.des ? d.q : m !== n) this.fin(r, d, (d.des ? d.q > 0 : m) ? d.a : d.b, '');
        else { if (!m || d.des) { d.des = true; d.p = [0, 1].map(() => ['piedra1', 'papel1', 'tijera1'].map(p => ({ p, f: 0 }))); } Object.assign(d, { fase: 'juego', t: T_TURNO, e: [null, null], ronda: d.ronda + 1 }); } // sin nadie en pie: desempate a una
      }
      else d.fuera = true;
    }
    r.duelos = r.duelos.filter(d => !d.fuera);
    return ch;
  },

  /* Combates: reto → juego ⇄ ver → fin. p: piezas de cada bando; e: elección, que solo conoce el anfitrión. */
  vivo: d => d.fase === 'reto' || d.fase === 'juego' || d.fase === 'ver',
  de(r, id) { return r.duelos.find(d => (d.a === id || d.b === id) && this.vivo(d)); },
  no(d, m) { d.fase = 'no'; d.m = m; d.t = 3; },
  resuelve(d) { const [x, y] = [d.p[0][d.e[0]], d.p[1][d.e[1]]], q = duelo(x.p, y.p); if (q <= 0) x.f = 1; if (q >= 0) y.f = 1; Object.assign(d, { fase: 'ver', t: T_VER, j: [...d.e], q }); },
  fin(r, d, g, m) {
    Object.assign(d, { fase: 'fin', t: 8, g, m }); const [a, b] = [this.jug(r, d.a), this.jug(r, d.b)];
    if (a) a.ban[d.b] = REVANCHA; if (b) b.ban[d.a] = REVANCHA;
    if (g) { const [w, l] = g === d.a ? [a, b] : [b, a]; r.cmb++; if (w) { w.ch++; w.st.top = Math.max(w.st.top, ++w.st.rac); } if (l) { l.de++; l.st.rac = 0; } if (w && l) this.avisa(r, `${w.n} gana a ${l.n}`, d.a + d.b); }
  },

  // Lo que pide un jugador. El anfitrión decide; si no se puede, no pasa nada.
  opera(r, j, o) {
    const bien = l => Array.isArray(l) && l.length <= 6 && l.every(p => l.filter(q => q === p).length <= (Object.hasOwn(j.pz, p) ? j.pz[p] : 0));
    if (o.k === 'listo') { j.l = +o.m || 0; return; }
    if (o.k === 'nom') { if (r.fase === 'sala') this.entra(r, j.id, o.n); return; }
    if (o.k === 'av') { if (r.fase === 'sala') this.viste(r, j, o); return; }
    if (r.fase !== 'juego') return;
    const d = this.de(r, j.id), yo = d && (d.a === j.id ? 0 : 1);
    if (o.k === 'seis') { if (bien(o.seis)) j.seis = [...o.seis]; }
    else if (o.k === 'fus') {
      const p = String(o.p); if (!Object.hasOwn(j.pz, p) || nivelDe(p) >= NIVELES || j.pz[p] - j.seis.filter(q => q === p).length < 3) return;
      const q = tipoDe(p) + (nivelDe(p) + 1); if (!(j.pz[p] -= 3)) delete j.pz[p]; j.pz[q] = (j.pz[q] || 0) + 1; j.st.fus++;
    } else if (o.k === 'coge') {
      const dor = r.oro?.i === o.i, k = dor ? r.oro : r.cajas.find(k => k.i === o.i); if (!k || !dor && j.enf > 0) return;
      const p = sorteo(dor ? PROB_ORO : PROB), nueva = !j.pz[p], entra = j.seis.length < 6; j.pz[p] = (j.pz[p] || 0) + 1; if (entra) j.seis.push(p);
      j.ult = { n: r.n++, p, dor, nueva, entra }; j.st.caj++; if (dor) j.st.oro++;
      if (dor) { r.oro = null; r.oroEn = this.az(150, 270); this.avisa(r, `${j.n} se lleva la caja dorada`, j.id); }
      else { r.cajas = r.cajas.filter(q => q !== k); r.pend.push(this.az(20, 45)); j.enf = ENFRIA; }
    } else if (o.k === 'reto') {
      const b = this.jug(r, o.a); if (d || !b || b === j || r.tregua > 0) return;
      const n = { i: r.n++, a: j.id, b: b.id, fase: 'reto', t: T_RETO, ronda: 1, p: [[], []], e: [null, null], j: null, g: null, m: '' }; r.duelos.push(n); j.st.ret++;
      if (!b.on || this.de({ duelos: r.duelos.filter(x => x !== n) }, b.id) || j.ban[b.id] || !j.seis.length || !b.seis.length) this.no(n, 'ocupado');
    } else if (!d) return;
    else if (o.k === 'resp' && d.fase === 'reto') {
      if (!o.si || yo === 0) return this.no(d, yo === 0 ? 'cancela' : 'rechaza');
      if (yo === 1) { const de = id => this.jug(r, id).seis.slice().sort((a, b) => nivelDe(b) - nivelDe(a) || a.localeCompare(b)).map(p => ({ p, f: 0 })); d.p = [de(d.a), de(d.b)]; if (!d.p[0].length || !d.p[1].length) return this.no(d, 'ocupado'); d.fase = 'juego'; d.t = T_TURNO + 4; }
    } else if (o.k === 'saca' && d.fase === 'juego') { if (d.e[yo] == null && d.p[yo][o.x] && !d.p[yo][o.x].f) { d.e[yo] = o.x; if (d.e.every(v => v != null)) this.resuelve(d); } }
    else if (o.k === 'cara') { const c = d.c ||= [null, null]; if (d.fase !== 'reto' && Number.isInteger(o.i) && o.i >= 0 && o.i < CARAS && !(c[yo] && r.hecho - c[yo].h < .7)) c[yo] = { n: r.n++, i: o.i, h: r.hecho }; }
    else if (o.k === 'rinde' && d.fase !== 'reto') this.fin(r, d, yo ? d.a : d.b, 'rinde');
  },
  // Copia para los demás: sin desvelar qué ha elegido cada uno.
  publica: r => ({ ...r, duelos: r.duelos.map(({ e, ...d }) => ({ ...d, ya: e.map(v => v != null) })) }),
  // Lo que llega de fuera se comprueba antes de usarlo.
  sano(r) {
    const num = Number.isFinite, pz = p => /^(piedra|papel|tijera)[1-5]$/.test(p), id = t => /^j[a-z0-9]{11}$/.test(t), xy = k => k && num(k.i) && num(k.x) && num(k.y);
    if (!r || !num(r.term) || !num(r.rev) || !num(r.queda) || !num(r.dura) || !num(r.tregua) || !num(r.vz) || !num(r.hecho) || !num(r.cmb) || !num(r.tras) || !['sala', 'juego', 'fin'].includes(r.fase) || !Array.isArray(r.jug) || r.jug.length > MAX_JUG || !Array.isArray(r.cajas) || !r.cajas.every(xy) || !Array.isArray(r.pend) || !Array.isArray(r.duelos) || r.oro && !(xy(r.oro) && num(r.oro.queda))) return false;
    for (const j of r.jug) { if (!id(j.id) || !COLORES[j.c] || !PIELES[j.pi] || !PELOS[j.pe] || !GORROS[j.so] || !j.pz || !Object.entries(j.pz).every(([p, n]) => pz(p) && num(n)) || !Array.isArray(j.seis) || !j.seis.every(pz) || !num(j.ch) || !num(j.de) || !num(j.enf) || !num(j.op) || !j.ban || !j.st || !['caj', 'oro', 'fus', 'ret', 'rac', 'top', 'm'].every(k => num(j.st[k])) || j.ult && !pz(j.ult.p)) return false; j.n = this.nombre(j.n); }
    for (const d of r.duelos) { if (!num(d.i) || !num(d.t) || !num(d.ronda) || !Array.isArray(d.p) || d.p.length !== 2 || !d.p.every(l => Array.isArray(l) && l.every(x => pz(x?.p))) || d.c && !(Array.isArray(d.c) && d.c.length === 2 && d.c.every(q => !q || num(q.n) && num(q.h) && Number.isInteger(q.i) && q.i >= 0 && q.i < CARAS))) return false; d.e ||= [null, null]; }
    return true;
  },
};
// Bots: los mueve el anfitrión y juegan con las mismas reglas que una persona (Reglas.opera).
const BOTS = ['Lucía', 'Marcos', 'Nuria', 'Bruno', 'Vera', 'Hugo', 'Alma', 'Teo', 'Iris', 'Leo', 'Carla', 'Dani', 'Emma', 'Gael', 'Julia', 'Lola', 'Mateo', 'Noa', 'Pablo', 'Sara', 'Adrián', 'Berta', 'Ciro', 'Elsa', 'Fabio', 'Inés', 'Jon', 'Lara', 'Max', 'Olivia'];
const Bots = {
  m: new Map(),
  tic(r, dt, mundo, pos) { // pos: Map con el sitio de cada uno. Devuelve si alguno ha hecho algo.
    if (r.fase !== 'juego') { this.m.clear(); return false; }
    let ch = false; const { az } = Reglas, haz = (j, o) => { Reglas.opera(r, j, o); ch = true; };
    for (const j of r.jug) {
      if (!j.bot) continue;
      let b = this.m.get(j.id); if (!b) this.m.set(j.id, b = { t: az(1, 4), reta: az(5, 60), meta: 0, en: '', desvio: 0, dir: 0, para: az(0, 3), harto: 60 });
      b.t -= dt; b.reta -= dt; const d = Reglas.de(r, j.id);
      if (d) { // retado o combatiendo: piensa un poco, como una persona
        const yo = d.a === j.id ? 0 : 1, en = `${d.i}${d.fase}${d.ronda}`;
        if (b.en !== en) { b.en = en; b.t = az(1.5, 4.5); }
        else if (b.t <= 0) { b.t = 2; if (d.fase === 'reto' && yo) haz(j, { k: 'resp', si: Math.random() < .9 }); else if (d.fase === 'juego' && d.e[yo] == null) haz(j, { k: 'saca', x: elegible(d.p[yo]) }); }
        continue;
      }
      if (b.t <= 0) {
        b.t = az(1, 2.5);
        const f = Object.keys(j.pz).find(p => nivelDe(p) < NIVELES && j.pz[p] - j.seis.filter(q => q === p).length >= 3); if (f) haz(j, { k: 'fus', p: f });
        const m = Object.entries(j.pz).flatMap(([p, n]) => Array(n).fill(p)).sort((a, b) => nivelDe(b) - nivelDe(a) || a.localeCompare(b)).slice(0, 6);
        if (m.join() !== [...j.seis].sort((a, b) => nivelDe(b) - nivelDe(a) || a.localeCompare(b)).join()) haz(j, { k: 'seis', seis: m });
        if (b.reta <= 0 && !(r.tregua > 0)) { b.reta = az(60, 150); const l = r.jug.filter(q => q !== j && q.on && !(j.ban[q.id] > 0) && q.seis.length && !Reglas.de(r, q.id)); if (l.length) { haz(j, { k: 'reto', a: l[Math.random() * l.length | 0].id }); continue; } }
      }
      if (!mundo) continue;
      const p = pos.get(j.id) || [...mundo.camp], lejos = k => Math.hypot(k.x - p[0], k.y - p[1]); pos.set(j.id, p);
      if ((b.para -= dt) > 0) continue;
      let k = r.oro || r.cajas.find(q => q.i === b.meta); if ((b.harto -= dt) < 0) { k = null; b.harto = 60; }
      if (!k) { k = [...r.cajas].sort((a, c) => lejos(a) - lejos(c))[Math.random() * Math.min(3, r.cajas.length) | 0]; if (!k) continue; b.meta = k.i; b.harto = 60; }
      if (lejos(k) < 1.5) { if (k === r.oro || j.enf <= 0) { haz(j, { k: 'coge', i: k.i }); b.meta = 0; b.para = az(2.5, 5); } continue; }
      const v = Math.min(lejos(k), (r.mando ? 3 : 1.2) * dt), a = (b.desvio -= dt) > 0 ? b.dir : Math.atan2(k.y - p[1], k.x - p[0]), q = [p[0] + Math.cos(a) * v, p[1] + Math.sin(a) * v];
      if (mundo.pasa(p, q)) pos.set(j.id, q); else { b.desvio = az(.8, 2.5); b.dir = az(0, 6.28); } // rodea lo que le corta el paso
    }
    return ch;
  },
};
const elegible = l => { const v = l.map((x, i) => x.f ? -1 : i).filter(i => i >= 0); return v[Math.random() * v.length | 0]; };

const Sala = (() => {
  const Q = new URLSearchParams(location.search), rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => (x % 36).toString(36)).join('');
  const K = 'maleza.' + (Q.get('yo') || ''), lee = k => { try { return JSON.parse(localStorage.getItem(K + k)); } catch { return null; } }, pon = (k, v) => { try { v == null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, JSON.stringify(v)); } catch {} };
  const quien = lee('yo') || { id: 'j' + rid(11), s: rid(24) }; pon('yo', quien);
  const red = new Red(), claves = new Map(), visto = new Map();
  const S = { id: quien.id, clave: '', nombre: lee('nombre') || '', av: { c: 0, pi: 1, pe: 0, so: 1, ...lee('aspecto') }, host: false, ok: false, hay: false, hostId: null, sala: null, mapa: null, pos: new Map() };
  let cb = {}, oido = 0, pidio = 0, intentos = 0, antes = 0, latido = 0, difundido = 0, guardado = 0, sucio = false, cola = [], enviado = 0, num = 0, creada = -1e9, sitio = null, sitioEn = 0;
  const ahora = () => performance.now(), mio = () => S.sala && Reglas.jug(S.sala, S.id);
  const graba = () => { guardado = ahora(); pon('sala', S.clave ? { clave: S.clave, host: S.host, sala: S.sala, mapa: S.mapa, t: Date.now() } : null); };
  const cuenta = () => { cb.estado?.(); };
  const difunde = () => { sucio = false; difundido = ahora(); S.sala.rev++; red.broadcast({ type: 'STATE', v: PROTO, r: Reglas.publica(S.sala) }); cuenta(); graba(); }; // primero se pinta: guardar tarda más, por el mapa
  const posis = () => S.sala.jug.map(j => S.pos.get(j.id)).filter(Boolean);
  const abre = () => red.connect({ clave: S.clave, clientId: S.id, secret: quien.s, isHost: S.host, onMessage: llega, onStatus: st => { S.hay = st === 'connected'; if (S.hay) S.host ? (difunde(), daMapa()) : pide(); cb.red?.(st); } });
  const miMapa = () => S.mapa ? `${S.mapa.id}:${S.mapa.vz || 0}` : ''; // qué mapa tengo y con qué zonas
  const pide = () => { pidio = ahora(); red.sendToHost({ type: 'JOIN', v: PROTO, n: S.nombre, a: S.av, m: miMapa() }); };
  const daMapa = a => { if (!S.mapa) return; const m = { type: 'MAPA', m: S.mapa }; a ? red.sendToClient(a, m) : red.broadcast(m); };
  function limpia() { claves.clear(); visto.clear(); S.pos.clear(); cola = []; num = 0; oido = pidio = ahora(); intentos = 0; }

  function crea(nombre) {
    limpia(); Object.assign(S, { clave: claveNueva(), nombre: Reglas.nombre(nombre), host: true, ok: true, hostId: S.id, sala: Reglas.nueva(), mapa: null }); creada = ahora();
    pon('nombre', S.nombre); Reglas.entra(S.sala, S.id, S.nombre, S.av); abre(); difunde();
  }
  function entra(nombre, clave, copia) {
    limpia(); Object.assign(S, { clave, nombre: Reglas.nombre(nombre), host: false, ok: false, hostId: null, sala: copia?.sala || null, mapa: copia?.mapa || null });
    pon('nombre', S.nombre); abre();
  }
  // Tras recargar: se vuelve a entrar con la última copia; si nadie contesta, se sigue desde ella.
  function vuelve(clave) { const s = lee('sala'); if (!s || !esClave(s.clave) || clave && s.clave !== clave || Date.now() - s.t > 3 * 36e5 || !Reglas.sano(s.sala)) return false; entra(S.nombre, s.clave, s); return true; }
  function sal() { red.disconnect(); limpia(); Object.assign(S, { clave: '', host: false, ok: false, hostId: null, sala: null, mapa: null }); pon('sala', null); }

  // Cada acción va numerada y se repite hasta que el estado la da por hecha: los mensajes sueltos se pueden perder.
  function haz(o) {
    if (!S.sala) return;
    if (S.host) { sirve(S.id, ++mio().op, o, true); return; }
    num = Math.max(num, mio()?.op || 0) + 1; cola.push({ n: num, o }); if (cola.length === 1) manda();
  }
  const manda = () => { if (cola.length) { enviado = ahora(); red.sendToHost({ type: 'OP', n: cola[0].n, o: cola[0].o }); } };
  function sirve(id, n, o, propia) {
    const j = Reglas.jug(S.sala, id); if (!j || !o || typeof o !== 'object') return;
    if (!propia) { if (!Number.isSafeInteger(n) || n <= j.op) { sucio = true; return; } j.op = n; }
    Reglas.opera(S.sala, j, o); difunde();
  }
  // Ajustes del anfitrión
  const pone = (k, v) => { if (S.host && S.sala.fase === 'sala') { S.sala[k] = v; difunde(); } };
  const ponMapa = m => { if (!S.host || S.sala.fase !== 'sala') return; const { id, nombre, origen, r, edif, caminos, agua, lim, camp, foto, sinVec, zonas = [], vz = 0 } = m; S.mapa = { id, nombre, origen, r, edif, caminos, agua, lim, camp, foto, sinVec, zonas, vz }; S.sala.mapa = id; S.sala.vz = vz; daMapa(); difunde(); };
  const ponZonas = (zonas, vz) => { if (S.host && S.mapa && S.sala.fase === 'sala') { S.mapa.zonas = zonas; S.mapa.vz = S.sala.vz = vz; daMapa(); difunde(); } };
  const bot = () => {
    if (!S.host || S.sala.fase !== 'sala') return; const l = BOTS.filter(n => !S.sala.jug.some(j => j.n === n));
    const j = Reglas.entra(S.sala, 'j' + rid(11), l[Math.random() * l.length | 0] || 'Bot', { pi: Math.random() * PIELES.length | 0, pe: Math.random() * PELOS.length | 0, so: 1 + Math.random() * (GORROS.length - 1) | 0 }); if (j) { j.bot = true; difunde(); }
  };
  const renombra = n => { n = Reglas.nombre(n); S.nombre = n; pon('nombre', n); haz({ k: 'nom', n }); };
  const viste = a => { Object.assign(S.av, a); pon('aspecto', S.av); haz({ k: 'av', ...a }); };
  const empieza = () => { if (S.host && Reglas.empieza(S.sala, cb.mundo?.(), posis())) difunde(); };
  const acaba = () => { if (S.host && S.sala.fase === 'juego') { S.sala.queda = 0; Reglas.tic(S.sala, 0); difunde(); } };
  const otra = () => { if (S.host && S.sala.fase === 'fin') { S.sala.fase = 'sala'; difunde(); } };
  const echa = id => { if (S.host && id !== S.id) { Reglas.sale(S.sala, id); S.pos.delete(id); difunde(); } };
  const aqui = (x, y) => { sitio = [+x.toFixed(1), +y.toFixed(1)]; };

  function llega(m) {
    if (!m || typeof m !== 'object' || m.from === S.id || !/^j[a-z0-9]{11}$/.test(m.from)) return; const t = ahora();
    if (m.type === 'STATE') {
      const r = m.r; if (m.v !== PROTO) return cb.vieja?.(); if (!Reglas.sano(r)) return;
      if (S.host && t - creada < 8000 && S.sala.term === 1 && S.sala.jug.every(j => j.bot || j.id === S.id)) { S.clave = claveNueva(); creada = t; abre(); cb.clave?.(); return difunde(); } // ese código ya era de otra sala
      if (S.host) { // dos anfitriones: manda el relevo más reciente
        if (r.term < S.sala.term || r.term === S.sala.term && m.from > S.id) return difunde();
        S.host = false; red.setHostRole(false); pide();
      } else if (S.hostId && m.from !== S.hostId && S.sala && (r.term < S.sala.term || !Reglas.jug(S.sala, m.from))) return;
      if (S.ok && m.from === S.hostId && r.term === S.sala.term && r.rev < S.sala.rev) return;
      oido = t; S.hostId = m.from; const dentroEstoy = !!Reglas.jug(r, S.id);
      if (S.ok && !dentroEstoy) { sal(); return cb.fuera?.('El anfitrión te ha sacado de la sala.'); }
      S.sala = r; if (!dentroEstoy) return; S.ok = true;
      const op = mio().op, van = cola.length; cola = cola.filter(q => q.n > op); if (cola.length && (cola.length < van || t - enviado > 300)) manda();
      if (t - guardado > 1000) graba(); return cuenta();
    }
    if (S.host) {
      const j = Reglas.jug(S.sala, m.from), k = claves.get(m.from);
      if (m.type === 'DROPPED') { if (j) visto.set(m.from, t - 6000); return; }
      if (k ? k !== m.s : typeof m.s !== 'string' || m.s.length < 16) return; if (j?.bot) return; claves.set(m.from, m.s); visto.set(m.from, t);
      if (m.type === 'JOIN') { if (m.v !== PROTO) return red.sendToClient(m.from, { type: 'VIEJA' }); if (!Reglas.entra(S.sala, m.from, m.n, m.a)) return red.sendToClient(m.from, { type: 'LLENA' }); difunde(); if (S.mapa && m.m !== miMapa()) daMapa(m.from); return; }
      if (!j) return; if (!j.on) { j.on = true; sucio = true; }
      if (m.type === 'AQUI') { if (Number.isFinite(m.x) && Number.isFinite(m.y)) S.pos.set(m.from, [m.x, m.y]); }
      else if (m.type === 'OP') sirve(m.from, m.n, m.o);
      else if (m.type === 'PIDE') { sucio = true; if (m.m !== miMapa()) daMapa(m.from); }
      else if (m.type === 'LEAVE') { Reglas.sale(S.sala, m.from); S.pos.delete(m.from); difunde(); }
    } else if (m.type === 'LLENA' && !S.ok) { sal(); cb.fuera?.('La sala está llena.'); }
    else if (m.type === 'VIEJA' && !S.ok) cb.vieja?.();
    else if (m.from === S.hostId) {
      if (m.type === 'POS') {
        oido = t; S.pos.clear(); for (const [id, p] of Object.entries(m.p || {})) if (Array.isArray(p) && p.every(Number.isFinite)) S.pos.set(id, p);
        if (S.sala && Number.isFinite(m.q) && Math.abs(m.q - S.sala.queda) > 1) S.sala.queda = m.q;
        if (S.sala && (m.rev > S.sala.rev || S.sala.mapa && miMapa() !== `${S.sala.mapa}:${S.sala.vz}`)) red.sendToHost({ type: 'PIDE', m: miMapa() }); // se perdió algo
      } else if (m.type === 'MAPA' && m.m && Array.isArray(m.m.edif) && Array.isArray(m.m.caminos) && Array.isArray(m.m.agua) && Array.isArray(m.m.origen) && m.m.origen.every(Number.isFinite) && m.m.r >= 30 && m.m.r <= 250) {
        oido = t; const z = m.m.zonas = (Array.isArray(m.m.zonas) ? m.m.zonas : []).filter(l => Array.isArray(l) && l.length > 2 && l.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)));
        if (S.mapa?.id !== m.m.id) { S.mapa = m.m; graba(); cuenta(); } else if (S.mapa.vz !== m.m.vz) { S.mapa.zonas = z; S.mapa.vz = m.m.vz; graba(); } // mismo mapa con otras zonas: no se vuelve a dibujar
      }
      else if (m.type === 'HOST_CLOSED' && S.sala) { S.sala.jug = S.sala.jug.filter(j => j.id !== m.from); oido = t - 7500; }
    }
  }

  // Metros de cada uno, de 4 en 4 para que no sume el baile del GPS; un salto grande no cuenta
  const pasos = new Map();
  function anda(r) { for (const j of r.jug) { const p = S.pos.get(j.id), a = pasos.get(j.id); if (!p) continue; const d = a ? Math.hypot(p[0] - a[0], p[1] - a[1]) : 99; if (d < 4) continue; if (d < 40) j.st.m += d; pasos.set(j.id, [...p]); } }
  function bucle() {
    const t = ahora(), dt = Math.min(5, (t - antes) / 1000); antes = t; const r = S.sala; if (!S.clave) return;
    if (S.host) {
      if (sitio) S.pos.set(S.id, sitio);
      const mu = cb.mundo?.(); let ch = Reglas.tic(r, dt, mu, posis()); if (Bots.tic(r, dt, mu, S.pos)) ch = true; if (r.fase === 'juego') anda(r); else pasos.clear();
      for (const j of r.jug) if (!j.bot && j.id !== S.id && j.on && t - (visto.get(j.id) ?? (visto.set(j.id, t), t)) > 10000) { j.on = false; ch = true; }
      if (ch || sucio && t - difundido > 200) difunde(); else if (t - latido > 1000) { latido = t; red.broadcast({ type: 'POS', p: Object.fromEntries(S.pos), q: r.queda, rev: r.rev }); if (t - guardado > 5000) graba(); }
    } else {
      if (r?.fase === 'fin') r.tras += dt;
      if (r?.fase === 'juego') { r.hecho += dt; r.queda = Math.max(0, r.queda - dt); r.tregua = Math.max(0, r.tregua - dt); if (r.oro) r.oro.queda -= dt; for (const j of r.jug) { j.enf = Math.max(0, j.enf - dt); for (const k in j.ban) j.ban[k] -= dt; } for (const d of r.duelos) d.t -= dt; }
      if (S.hay && !S.ok && t - pidio > 1800) { pide(); if (++intentos % 4 === 0) red.switchBroker(); if (intentos === 5) cb.lenta?.(); }
      if (S.ok && t - latido > (sitio && t - sitioEn > 900 ? 950 : 3000)) { latido = sitioEn = t; red.sendToHost(sitio ? { type: 'AQUI', x: sitio[0], y: sitio[1] } : { type: 'HERE' }); }
      if (S.ok && cola.length && t - enviado > 1200) manda();
      const tope = S.ok ? 9000 : 5500;
      if (r && t - oido > tope && S.hay) { // el anfitrión no contesta: releva el primero que tenga el mapa
        const l = r.jug.filter(j => !j.bot && (j.on || j.id === S.id) && (j.id !== S.hostId || j.id === S.id)).sort((a, b) => (b.l === r.mapa) - (a.l === r.mapa)), i = l.findIndex(j => j.id === S.id);
        if (i >= 0 && t - oido > tope + i * 2500) {
          const h = S.hostId && S.hostId !== S.id && Reglas.jug(r, S.hostId); if (h) h.on = false;
          r.term++; for (const d of r.duelos) d.e ||= [null, null]; for (const d of r.duelos) delete d.ya;
          S.host = S.ok = true; S.hostId = S.id; claves.clear(); visto.clear(); const pend = cola; cola = []; red.setHostRole(true); mio().on = true; difunde(); pend.forEach(q => sirve(S.id, q.n, q.o)); cb.relevo?.();
        }
      }
    }
    cb.tic?.();
  }
  const inicia = c => { cb = c; antes = ahora(); setInterval(bucle, 200); };
  return { S, mio, inicia, crea, entra, vuelve, sal, haz, pone, ponMapa, ponZonas, bot, renombra, viste, empieza, acaba, otra, echa, aqui, ocupada: () => cola.length > 0 };
})();
