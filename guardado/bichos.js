'use strict';
// Criaturas originales de Antonio: arte en img/. Todas miran a la izquierda.
// Cada tipo vence a otros dos.
const VENCE = { Brasa: ['Tierra', 'Noche'], Tierra: ['Tormenta', 'Marea'], Marea: ['Brasa', 'Noche'], Tormenta: ['Brasa', 'Marea'], Noche: ['Tormenta', 'Tierra'] };
const ESPECIES = {
  ascuruga: { n: 'Ascuruga', t: 'Brasa', vida: 2, atq: 1, raro: 0, esp: 'Bocado de ascuas', d: 'Oruga de lava. Donde duerme la siesta no vuelve a crecer la hierba.' },
  lotocroa: { n: 'Lotocroa', t: 'Tierra', vida: 4, atq: 0, raro: 0, esp: 'Abrazo de raíces', d: 'Cuando canta, la flor de su cabeza se abre un poco más.' },
  nutrial: { n: 'Nutrial', t: 'Marea', vida: 3, atq: 0, raro: 0, esp: 'Ola juguetona', d: 'Lleva conchas de un mar que nadie sabe dónde queda.' },
  chispielago: { n: 'Chispiélago', t: 'Tormenta', vida: 0, atq: 3, raro: 0, esp: 'Chispazo', d: 'Se cuelga de los cables para desayunar.' },
  broncacol: { n: 'Broncacol', t: 'Marea', vida: 5, atq: 0, raro: 0, esp: 'Baba a presión', d: 'Su concha de bronce funciona a vapor. Nadie la ha visto acelerar.' },
  amatuga: { n: 'Amatuga', t: 'Tierra', vida: 6, atq: 1, raro: 0, esp: 'Lluvia de cristales', d: 'Le crece una amatista nueva cada cien años.' },
  brisalobo: { n: 'Brisalobo', t: 'Tormenta', vida: 2, atq: 2, raro: 0, esp: 'Aullido de viento', d: 'Si de pronto refresca, es que ha pasado corriendo.' },
  candanima: { n: 'Candánima', t: 'Noche', vida: 1, atq: 2, raro: 0, esp: 'Llama fría', d: 'Vive en un farol y se ofende si lo soplas.' },
  martestela: { n: 'Martestela', t: 'Noche', vida: 4, atq: 4, raro: 1, esp: 'Anillo de estrellas', d: 'Rara. En su lomo se ve el cielo de otra noche.' },
  dragoscua: { n: 'Dragoscua', t: 'Brasa', vida: 6, atq: 4, raro: 1, esp: 'Aliento de volcán', d: 'Muy rara. Todavía es una cría, pero no se lo digas.' },
};
for (const k in ESPECIES) { ESPECIES[k].s = `<img src="img/${k}.webp" alt="" draggable="false">`; new Image().src = `img/${k}.webp`; }
// Partidas de la primera versión: cada criatura antigua pasa a ser una nueva.
const ANTES = { jarilla: 'lotocroa', gotacol: 'broncacol', tejarudo: 'amatuga', solagarto: 'ascuruga', candilla: 'candanima', nieblina: 'brisalobo', berrocal: 'amatuga', cabrumbre: 'dragoscua' };
