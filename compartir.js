'use strict';
// POSTAL del resultado para mandarla al grupo: el podio con los personajes en el prado y lo más destacado. Nunca lleva el mapa ni dónde se ha jugado.
const Postal = (() => {
  const W = 1080, H = 1350, TIN = '#2a1c12', ROJO = '#c2512f';
  const FR = [700, 'Fredoka'], NU = [800, 'Nunito'], GO = [400, '"Gochi Hand"'];
  async function pinta({ l, g: ganan, datos }) { // l: jugadores por orden; ganan: quien ha ganado; datos: Final.curiosos
    await Promise.all([Arte.listo, ...['700 80px Fredoka', '800 30px Nunito', '400 40px "Gochi Hand"'].map(f => document.fonts?.load(f).catch(() => {}))]);
    const medalla = new Image(); medalla.src = 'arte/medalla.webp'; await medalla.decode().catch(() => {});
    const cv = document.createElement('canvas'); Pintor.escena(cv, W, H, 1); const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
    const cabe = (t, [w, f], n, max = 1e4) => { do g.font = `${w} ${n}px ${f}`; while (g.measureText(t).width > max && (n -= 2) > 14); return g.measureText(t).width; };
    const texto = (t, x, y, f, n, col, max) => { cabe(t, f, n, max); g.fillStyle = col; g.fillText(t, x, y); }, caja = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const gira = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
    const rotulo = (t, y, n, col, lw) => { cabe(t, FR, n, W - 80); g.strokeStyle = '#4a2d18'; g.lineWidth = lw; for (const d of [9, 0]) g.strokeText(t, W / 2, y + d); g.fillStyle = col; g.fillText(t, W / 2, y); };
    rotulo('Maleza', 92, 68, '#fff', 18); rotulo(!ganan.length ? 'Nadie ha ganado chapas' : ganan.length > 1 ? '¡Empate!' : `¡Gana ${ganan[0].n}!`, 206, 98, '#ffcf6e', 24);
    // Lo más destacado, en notas con celo
    const notas = datos.slice(0, 4), filas = Math.ceil(notas.length / 2), pieY = H - 78, ny = pieY - filas * 124, base = ny - 26;
    // Podio: bloques de cartón del color de cada uno
    const P = l.slice(0, 3).map(j => ({ j, pos: 1 + l.filter(q => q.ch > j.ch || q.ch === j.ch && q.de < j.de).length })), orden = P.length === 3 ? [P[1], P[0], P[2]] : P, hueco = 18, bw = 300, x0 = (W - orden.length * bw - (orden.length - 1) * hueco) / 2, sitio = base - 236 - 372;
    orden.forEach(({ j, pos }, i) => {
      const h = Math.max(204, sitio * [1, .76, .58][pos - 1]), x = x0 + i * (bw + hueco), y = base - h, m = x + bw / 2, tapa = 40;
      caja(x + 14, y + 20, bw, h, 'rgba(40,25,15,.3)'); caja(x, y, bw, h, TIN); caja(x + 6, y + 6, bw - 12, h - 12, COLORES[j.c]); caja(x + bw - 34, y + 6, 28, h - 12, 'rgba(50,25,10,.16)');
      caja(x + 6, y + 6, bw - 12, tapa, ['#ffc93c', '#d3dce4', '#dd9458'][pos - 1]); caja(x + 6, y + 6, bw - 12, 10, 'rgba(255,255,255,.55)'); caja(x, y + tapa + 6, bw, 6, TIN);
      const pw = pos === 1 ? 264 : 236; g.fillStyle = 'rgba(40,25,15,.3)'; g.beginPath(); g.ellipse(m, y + 12, pw * .3, 12, 0, 0, 7); g.fill(); if (Arte.hojas.explorador) Arte.persona(g, j, 0, m, y + 20, pw, true);
      const ty = y + tapa + 74; gira(m, ty - 16, i % 2 ? -.025 : .025, () => { const w = cabe(j.n, FR, 46, bw - 60) + 36; caja(-w / 2 + 5, -27, w, 64, 'rgba(90,60,30,.35)'); caja(-w / 2, -33, w, 64, '#fff6c9'); g.fillStyle = TIN; g.fillText(j.n, 0, 15); });
      const cy = ty + 86; const w = cabe(j.ch, FR, 84); g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,.8)'; g.strokeText(j.ch, m - 36, cy); g.fillStyle = TIN; g.fillText(j.ch, m - 36, cy); if (medalla.width) g.drawImage(medalla, m - 36 + w / 2 + 6, cy - 72, 84, 84);
    });
    notas.forEach((a, i) => {
      const x = 46 + (notas.length % 2 && i === notas.length - 1 ? 250 : i % 2 * 500), y = ny + Math.floor(i / 2) * 124 + 8;
      caja(x + 5, y + 7, 488, 100, 'rgba(40,25,15,.4)'); caja(x, y, 488, 100, '#fffdf7'); gira(x + 244, y, -.05, () => caja(-46, -11, 92, 22, 'rgba(255,226,140,.9)'));
      texto(a.t, x + 244, y + 48, GO, 38, ROJO, 456); texto(`${a.n} · ${a.d}`, x + 244, y + 82, NU, 28, TIN, 456);
    });
    caja(0, H - 66, W, 66, '#fbf6ea'); caja(0, H - 66, W, 6, TIN); texto(location.host, W / 2, H - 20, FR, 34, TIN);
    return new Promise((ok, mal) => cv.toBlob(b => b ? ok(b) : mal(Error('sin imagen')), 'image/png'));
  }
  // 'mandada' | 'guardada' | 'nada'. La imagen llega ya hecha: los móviles solo dejan compartir justo después del toque
  async function manda(blob) {
    const f = new File([blob], 'maleza-podio.png', { type: 'image/png' }), d = { files: [f], text: `Así ha quedado la partida de Maleza. ¿Quién se apunta? ${location.origin}${location.pathname}` };
    if (navigator.canShare?.(d)) { try { await navigator.share(d); return 'mandada'; } catch (e) { if (e?.name === 'AbortError') return 'nada'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'guardada';
  }
  return { pinta, manda };
})();
