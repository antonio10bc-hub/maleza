'use strict';
// AYUDA «i», como la de Pique: tarjetas que se pasan con el dedo, cada una con una captura real y muy pocas palabras.
// Cada paso: imagen de img/ayuda, texto y, si hay que tocar algo, dónde (en %). Las imágenes no se piden hasta abrirla.
const PASOS = [['busca', 'Camina hasta una caja'], ['abre', 'Ábrela', 50, 50], ['fusiona', 'Tres iguales: ¡fusiona!', 61, 67], ['reta', 'Reta a otro jugador', 82, 37], ['combate', 'Saca tu mejor pieza', 11, 79], ['gana', 'Gana quien tenga más chapas']];
function ayuda() {
  let n = 0;
  modal(`<div class="ayuda" role="dialog" aria-label="Cómo se juega"><button id="ayX" aria-label="Cerrar">✕</button><div class="pasos">${PASOS.map(([k, t, x, y], i) => `<figure><div class="foto"><img src="img/ayuda/${k}.webp" alt="" width="600" height="800">${x == null ? '' : `<i class="dedo" style="left:${x}%;top:${y}%"></i>`}</div><figcaption><b>${i + 1}</b>${t}</figcaption></figure>`).join('')}</div><div class="puntos" aria-hidden="true">${PASOS.map(() => '<i></i>').join('')}</div><button class="ok" id="aySig"></button></div>`);
  const tira = $('modal').querySelector('.pasos'), puntos = [...$('modal').querySelectorAll('.puntos i')];
  const marca = i => { n = i; puntos.forEach((p, k) => p.classList.toggle('on', k === i)); $('aySig').textContent = i === PASOS.length - 1 ? '¡Entendido!' : 'Siguiente'; };
  tira.onscroll = () => { const i = Math.round(tira.scrollLeft / tira.clientWidth); if (i !== n && PASOS[i]) marca(i); };
  $('aySig').onclick = () => n < PASOS.length - 1 ? tira.scrollTo({ left: (n + 1) * tira.clientWidth, behavior: quieto ? 'auto' : 'smooth' }) : cierraModal();
  $('ayX').onclick = cierraModal; marca(0); $('aySig').focus({ preventScroll: true }); suena('open');
}
