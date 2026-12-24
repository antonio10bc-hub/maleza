# Maleza

Juego web para móvil: caminas con GPS por la hierba alta de un terreno pequeño, encuentras criaturas, luchas y te haces su amigo. HTML/CSS/JS puro, sin build. Nombre, criaturas y arte originales.

- `bichos.js`: especies y tipos; dibujos de Antonio en `img/`. `juego.js`: mapa, GPS y combate.
- `mapas.js`: «Crear mapa». Descarga la foto aérea (PNOA, IGN) y los edificios, caminos y agua (OpenStreetMap vía OpenFreeMap), pinta la foto con un filtro de pincel y reparte la hierba. La foto se guarda en IndexedDB.
- Atribución obligatoria, visible en el mapa: PNOA CC-BY 4.0 scne.es · OpenFreeMap © OpenMapTiles · © OpenStreetMap.
- `pintor.js`: repinta el mapa sobre la foto (clasifica por color, contornos suaves, copas, tejados) y lo guarda por trozos. La persona mide siempre lo mismo (`PERSONA` en `juego.js`).
- La partida y la calibración del GPS se guardan solo en el móvil. **No subir coordenadas al repo.**
- Medida del mapa 0, dibujado a mano: `ESCALA` en `juego.js` (metros por píxel de la foto, estimada).
- Necesita HTTPS para que el navegador dé la ubicación.

## Estilo

Tinta marrón oscura (`TINTA`), luz desde arriba a la izquierda, tres tonos por volumen, colores de `PALETA` y textura de pincel. Las piezas (`arbol`, `casa`, `brizna`, `escena`) están en `pintor.js` y las usan todos los mapas y los combates.
