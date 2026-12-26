// TALLER DE VÓXELES: hace en 3D, con cartulina, todos los dibujos de arte/ (menos los iconos de la app) y los devuelve como imágenes.
// Lo usa genera-voxel.cjs; ahí se explica cómo se lanza. three.js se pasa desde fuera porque el juego no lo lleva.
const PAPEL = '.96,.86,.68';
export default function taller(THREE) {
  THREE.ColorManagement.enabled = false;
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true }); gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.setClearColor(0, 0);
  const azar = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  // modelo: casillas enteras; m es la zona que se tiñe (1 camiseta, 2 piel)
  class Modelo {
    v = new Map();
    pon(x, y, z, c, m = 0) { this.v.set(x + ',' + y + ',' + z, [x, y, z, c, m]); return this; }
    quita(x, y, z) { this.v.delete(x + ',' + y + ',' + z); return this; }
    hay(x, y, z) { return this.v.has(x + ',' + y + ',' + z); }
    caja(x0, y0, z0, x1, y1, z1, c, m = 0) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.pon(x, y, z, typeof c === 'function' ? c(x, y, z) : c, m); return this; }
    // relleno por fórmula: f devuelve color o nada
    forma(R, f, m = 0) { for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const c = f(x, y, z); if (c != null) this.pon(x, y, z, c, m); } return this; }
    // dibujo por filas de texto, con fondo de z0 a z1; ley: letra → color
    filas(F, ley, z0, z1, m = {}) { const h = F.length, w = Math.max(...F.map(l => l.length)); F.forEach((l, j) => [...l].forEach((q, i) => { if (ley[q] != null) this.caja(i - (w >> 1), h - 1 - j, z0, i - (w >> 1), h - 1 - j, z1, ley[q], m[q] || 0); })); return this; }
  }
  const CARAS = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  function malla(M) {
    const P = [], N = [], C = [], Q = [], S = [], H = [], Z = [], I = []; let n = 0;
    for (const [x, y, z, c, m] of M.v.values()) for (const [f, u, w] of CARAS) {
      if (M.hay(x + f[0], y + f[1], z + f[2])) continue;
      // cada lado de la cara: 1 si ahí se dobla hacia fuera (se ve el canto del papel), -1 si hay un bloque encima (rincón)
      const lado = d => M.hay(x + d[0] + f[0], y + d[1] + f[1], z + d[2] + f[2]) ? -1 : M.hay(x + d[0], y + d[1], z + d[2]) ? 0 : 1, neg = d => d.map(v => -v), L = [lado(neg(u)), lado(u), lado(neg(w)), lado(w)], a = azar(x + f[0] * 9, y + f[1] * 9, z + f[2] * 9);
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...[0, 1, 2].map(k => [x, y, z][k] + f[k] * .5 + u[k] * (i - .5) + w[k] * (j - .5))); N.push(...f); C.push((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); Q.push(i, j); S.push(...L); H.push(a); Z.push(m); }
      I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
    const g = new THREE.BufferGeometry(), at = (k, a, t) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, t)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aUv', Q, 2); at('aLado', S, 4); at('aAzar', H, 1); at('aZona', Z, 1); g.setIndex(I); return g;
  }
  const fino = { value: 0 }, papel = new THREE.MeshLambertMaterial({ vertexColors: true }); // fino: modelos de bloque pequeño (personas): sin juntas y con el canto más ancho
  papel.onBeforeCompile = s => { s.uniforms.fino = fino;
    s.vertexShader = 'attribute vec2 aUv; attribute vec4 aLado; attribute float aAzar; varying vec2 vQ; varying vec4 vL; varying float vA; attribute float aZona; varying float vZ; varying vec3 vN3;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = aUv; vL = aLado; vA = aAzar; vZ = aZona; vN3 = normal;');
    s.fragmentShader = `varying vec2 vQ; varying vec4 vL; varying float vA; varying float vZ; varying vec3 vN3; uniform float fino; float hz(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 d = vec4(vQ.x, 1. - vQ.x, vQ.y, 1. - vQ.y); vec3 k = diffuseColor.rgb * (1. + (vA - .5) * mix(.1, .02, fino));
        k *= 1. + (hz(vec2(floor(vQ.x * 5.), floor(vQ.y * 22.)) + vA * 9.) - .5) * mix(.06, .03, fino);                       // fibra del papel
        float junta = min(min(d.x, d.y), min(d.z, d.w)); k *= 1. - .1 * (1. - fino) * (1. - smoothstep(.0, .06, junta)); // junta entre bloques
        if (vZ > 2.5 && abs(vN3.y) < .5 && (vZ < 3.5 || abs(vN3.x) > .5)) { float o = abs(fract(vQ.x * 1.5) * 2. - 1.), y = .16 + .68 * o, e = abs(vQ.y - y); k *= .8; k = mix(k, vec3(1., .9, .72), .75 * (1. - smoothstep(.1, .17, e))); k = mix(k, vec3(.98, .88, .7), step(.88, abs(vQ.y - .5) * 2.) * .8); } // costado de cartón ondulado
        vec4 fuera = step(.5, vL) * (1. - smoothstep(vec4(mix(.07, .1, fino)), vec4(mix(.1, .16, fino)), d)), hondo = step(.5, -vL) * (1. - smoothstep(0., .55, d));
        k *= 1. - .22 * min(1., hondo.x + hondo.y + hondo.z + hondo.w);
        k = mix(k, mix(k, vec3(${PAPEL}), mix(.72, .5, fino)), max(max(fuera.x, fuera.y), max(fuera.z, fuera.w))); diffuseColor.rgb = k; }`); };
  const zona = new THREE.ShaderMaterial({ vertexShader: 'attribute float aZona; varying float z; void main(){ z = aZona; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float z; void main(){ gl_FragColor = vec4(step(.5, z) * step(z, 1.5), step(1.5, z) * step(z, 2.5), 0., 1.); }' });
  const tapa = new THREE.MeshBasicMaterial({ colorWrite: false });
  const sol = new THREE.DirectionalLight(0xfff0cf, 1.5), cielo = new THREE.HemisphereLight(0xffffff, 0xffdcc0, 2.45), relleno = new THREE.DirectionalLight(0xfff6ea, .55); // el relleno va siempre con la cámara: ninguna cara queda a contraluz
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06; sol.shadow.radius = 3;
  { const s = sol.shadow.camera; s.left = s.bottom = -26; s.right = s.top = 26; s.near = 1; s.far = 160; }
  // foto(modelo, {w, h, px por bloque, gira, baja (inclinación), cx, cy: dónde cae el origen en el lienzo, tapa: modelo que solo oculta}) → lienzo; zonas: la máscara
  function foto(M, { w, h, px, gira = 0, baja = .4, cx = w / 2, cy = h / 2, oculta, zonas }) {
    const E = 3, W = w * E, Hh = h * E, esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-cx / px, (w - cx) / px, cy / px, -(h - cy) / px, -200, 400), G = new THREE.Group(); gl.setSize(W, Hh, false);
    cam.position.set(0, Math.sin(baja) * 60, Math.cos(baja) * 60); cam.lookAt(0, 0, 0); sol.position.set(-30, 56, 46); relleno.position.copy(cam.position); esc.add(sol, sol.target, cielo, relleno, relleno.target, G); fino.value = +!!M.fino; G.rotation.y = gira;
    const m = new THREE.Mesh(malla(M), zonas ? zona : papel); G.add(m); for (const q of M.partes || []) { const g = new THREE.Mesh(malla(q.M).translate(0, -q.y, 0), m.material); g.position.set(q.x || 0, q.y, 0); if (q.z) g.rotation.z = q.giro; else g.rotation.x = q.giro; G.add(g); } G.children.forEach(q => { q.castShadow = q.receiveShadow = true; }); if (oculta) { const t = new THREE.Mesh(malla(oculta), tapa); t.renderOrder = -1; G.add(t); }
    gl.render(esc, cam); G.children.forEach(q => q.geometry.dispose());
    let k = gl.domElement; const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, w, h); return o;
  }
  return { Modelo, foto, azar };
}
export const mezcla = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round((a >> k & 255) + ((b >> k & 255) - (a >> k & 255)) * t) << k, 0);
export const claro = (c, k) => k > 1 ? mezcla(c, 0xffffff, k - 1) : mezcla(0x1c1420, c, k);
