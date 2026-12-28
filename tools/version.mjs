// Huella de lo que se publica: si cambia algo del juego, cambia VERSION. La escribe sola «npm test» (pretest); no se edita a mano.
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const raiz = new URL('../', import.meta.url), h = createHash('sha1');
for (const f of readdirSync(raiz).filter(f => /\.(js|css)$/.test(f) && f !== 'version.js' && f !== 'demo-bot.js' || f === 'index.html').sort()) h.update(f).update(readFileSync(new URL(f, raiz)));
writeFileSync(new URL('version.js', raiz), `const VERSION = '${h.digest('hex').slice(0, 8)}';\n`);
