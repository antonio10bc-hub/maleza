'use strict';
// Criaturas originales, inspiradas en la flora, fauna y piedra de la sierra.
// Sol seca a Rocío, Rocío desgasta a Piedra, Piedra da sombra a Sol.
const VENCE = { Sol: 'Rocío', 'Rocío': 'Piedra', Piedra: 'Sol' };
const ojos = (x1, x2, y, r = 6) => [x1, x2].map(x =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#35211a" stroke="none"/><circle cx="${x - 2}" cy="${y - 2}" r="${r / 3}" fill="#fff" stroke="none"/>`).join('');
const svg = s => `<svg viewBox="0 0 120 120" fill="none" stroke="#35211a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${s}</svg>`;
const petalos = [0, 72, 144, 216, 288].map(a => `<ellipse cx="60" cy="22" rx="19" ry="22" fill="#fffaf0" transform="rotate(${a} 60 50)"/><circle cx="60" cy="33" r="4" fill="#8e2440" stroke="none" transform="rotate(${a} 60 50)"/>`).join('');
const ESPECIES = {
  jarilla: { n: 'Jarilla', t: 'Sol', vida: 2, atq: 0, raro: 0, esp: 'Polen al sol', d: 'Flor de jara que baja de la mata a pasear cuando nadie mira.',
    s: svg(`<path d="M48 78l-10 34M72 78l10 34" stroke-width="7"/><path d="M50 92q-24-10-30 6 18 10 30-2zM70 92q24-10 30 6-18 10-30-2z" fill="#5f8f3a"/>${petalos}<circle cx="60" cy="50" r="19" fill="#f5b82e"/>${ojos(53, 67, 48, 4)}<path d="M55 57q5 5 10 0"/>`) },
  solagarto: { n: 'Solagarto', t: 'Sol', vida: 0, atq: 2, raro: 0, esp: 'Tumbada ardiente', d: 'Lleva un reloj de sol en el lomo. Siempre llega tarde.',
    s: svg(`<path d="M84 86q34 6 30-24-4 12-26 8z" fill="#d98a2b"/><path d="M40 92l-8 18M80 92l8 18" stroke-width="8"/><path d="M8 66q4-22 28-18 14-10 34-2 26 10 22 34-4 18-34 18-26 0-32-16-18 0-18-16z" fill="#e8a53a"/><circle cx="66" cy="52" r="20" fill="#fff4dc"/><path d="M66 52V37M66 52l10 6M66 52l-13 4"/>${ojos(24, 24, 60, 5)}<path d="M12 72q10 4 20-1"/>`) },
  candilla: { n: 'Candilla', t: 'Sol', vida: 3, atq: 3, raro: 1, esp: 'Fogonazo', d: 'Rara. Un farolillo con alas que alguien se dejó encendido.',
    s: svg(`<path d="M42 54Q6 18 8 58q8 22 36 14zM78 54q36-36 34 4-8 22-36 14z" fill="#cfe8e4"/><path d="M50 30Q44 8 28 12M70 30q6-22 22-18"/><rect x="40" y="28" width="40" height="14" rx="6" fill="#75503c"/><path d="M42 42h36l6 48q-24 22-48 0z" fill="#ffd95a"/><path d="M60 98q-15-12 0-28 15 16 0 28z" fill="#f07a2a"/>${ojos(52, 68, 57, 5)}`) },
  gotacol: { n: 'Gotacol', t: 'Rocío', vida: 3, atq: 0, raro: 0, esp: 'Goterón', d: 'Caracol que guarda en la concha el rocío de toda la semana.',
    s: svg(`<path d="M10 104q0-12 14-12V64q0-14 13-14t13 14v22h48q14 6 14 18z" fill="#e6c48f"/><path d="M30 52L22 34M44 52l6-18"/><circle cx="22" cy="32" r="5" fill="#35211a"/><circle cx="50" cy="32" r="5" fill="#35211a"/><path d="M76 14q34 40 26 62-8 20-28 18-24-2-26-24Q48 50 76 14z" fill="#5fb6c4"/><path d="M76 78q-12-2-10-14 6-10 16-4 8 8 2 18" stroke="#e8fbff"/><path d="M30 74q6 5 12 0"/>`) },
  nieblina: { n: 'Nieblina', t: 'Rocío', vida: 0, atq: 2, raro: 0, esp: 'Bruma fría', d: 'Polilla hecha de niebla. Desaparece hacia las once.',
    s: svg(`<path d="M56 58Q20 4 8 34q-6 24 18 30-18 10-8 26 18 16 38-20zM64 58q36-54 48-24 6 24-18 30 18 10 8 26-18 16-38-20z" fill="#dce7ee"/><circle cx="28" cy="42" r="7" fill="#7d9fc0"/><circle cx="92" cy="42" r="7" fill="#7d9fc0"/><path d="M52 34Q46 16 36 16M68 34q6-18 16-18"/><ellipse cx="60" cy="66" rx="17" ry="34" fill="#a9c3d6"/><path d="M47 78h26M50 90h20"/>${ojos(53, 67, 52, 5)}`) },
  tejarudo: { n: 'Tejarudo', t: 'Piedra', vida: 4, atq: 0, raro: 0, esp: 'Alud de tejas', d: 'Se acorazó con tejas caídas. Las casas viejas le dan hambre.',
    s: svg(`<path d="M34 92v16M56 94v14M86 92v16" stroke-width="9"/><path d="M8 82q2-18 22-18l12 26q-26 10-34-8z" fill="#dcb088"/><path d="M26 92q-4-58 40-60 44 4 46 60z" fill="#c9623a"/><path d="M42 92q-2-34 16-59M66 92V32M92 92Q90 58 74 33M30 70q9 9 18 0 9 9 18 0 11 9 21 0 9 9 20 0"/>${ojos(22, 22, 76, 4)}`) },
  berrocal: { n: 'Berrocal', t: 'Piedra', vida: 6, atq: 1, raro: 0, esp: 'Rodar cuesta abajo', d: 'Tres pedruscos en equilibrio. Lleva mil años sin caerse.',
    s: svg(`<ellipse cx="60" cy="90" rx="48" ry="21" fill="#8f857d"/><ellipse cx="57" cy="58" rx="37" ry="21" fill="#a99c92"/><ellipse cx="64" cy="29" rx="25" ry="17" fill="#c2b7ac"/><path d="M42 21q18-18 40-4-6 9-14 4-6 9-13 2-8 5-13-2z" fill="#7c9a3e"/><path d="M20 84l12 6M88 96l10-6"/>${ojos(46, 68, 57, 5)}<path d="M52 67q6 3 12 0"/>`) },
  cabrumbre: { n: 'Cabrumbre', t: 'Piedra', vida: 7, atq: 4, raro: 1, esp: 'Topetazo de granito', d: 'Muy rara. Sus cuernos son dos trozos de montaña.',
    s: svg(`<path d="M44 86v24M60 88v22M84 88v22M98 84v26" stroke-width="8"/><path d="M36 66q30-18 64-4 14 16 2 32-30 8-60 0z" fill="#75665c"/><path d="M34 34Q28 2 58 6q22 4 20 26-8-14-22-10-8 4-8 14zM22 38Q4 20 14 4q-14 6-12 24 4 16 18 20z" fill="#c2b7ac"/><path d="M12 48q12-20 34-12 12 10 6 30-6 16-22 16Q8 78 12 48z" fill="#93837a"/><path d="M24 81l4 17 8-18" fill="#fff4dc"/>${ojos(24, 40, 54, 5)}<path d="M24 70q6 3 11-1"/>`) },
};
