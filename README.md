# Maleza

Juego web para móvil: caminas con GPS, abres cajas de cartón repartidas por el mapa, consigues piedras, papeles y tijeras de nivel 1 a 5, montas un equipo de seis y compites. HTML/CSS/JS puro, sin build.

- `piezas.js`: tipos, niveles, probabilidades (`PROB`, `PROB_ORO`), reglas (`duelo`) y dibujos. `juego.js`: mapa, GPS, cajas, equipo y combate.
- `guardado/`: criaturas de Antonio y su código, retirados del juego.
- `mapas.js`: «Crear mapa». Descarga la foto aérea (PNOA, IGN) y los edificios, caminos y agua (OpenStreetMap vía OpenFreeMap), pinta la foto con un filtro de pincel y reparte las cajas. La foto se guarda en IndexedDB.
- Atribución obligatoria, visible en el mapa: PNOA CC-BY 4.0 scne.es · OpenFreeMap © OpenMapTiles · © OpenStreetMap.
- `pintor.js`: repinta el mapa sobre la foto (clasifica por color, contornos suaves, copas, tejados) y lo guarda por trozos. La persona mide siempre lo mismo (`PERSONA` en `juego.js`).
- La partida y la calibración del GPS se guardan solo en el móvil. **No subir coordenadas al repo.**
- Medida del mapa 0, dibujado a mano: `ESCALA` en `juego.js` (metros por píxel de la foto, estimada).
- Necesita HTTPS para que el navegador dé la ubicación.

## Estilo

Tinta marrón oscura (`TINTA`), luz desde arriba a la izquierda, tres tonos por volumen, colores de `PALETA` y textura de pincel. Las piezas (`arbol`, `casa`, `caja`, `escena`) están en `pintor.js` y las usan todos los mapas y los combates.

## Ritmo

Pensado para partidas de hasta una hora. En `juego.js`: `VUELVE` (segundos hasta que sale otra caja) y `ORO_CADA` (segundos entre cajas doradas). En `mapas.js`: `cuantas` (cajas por mapa).

Tres piezas iguales de la reserva se fusionan en una del nivel siguiente (`fusiona`). Colores por nivel: gris, azul, morado, amarillo y rojo (`TONOS` en `piezas.js` y `.nv` en `style.css`).

## Jugar en grupo

Hasta 10 móviles en una sala. Se entra con el QR o el enlace, que lleva la clave tras la `#`.
- `red.js`: la red de Pique (MQTT, servidores públicos gratuitos) con todo cifrado (AES-GCM): por ahí viajan posiciones. No quitar el cifrado.
- `sala.js`: reglas (`Reglas`, sin pantalla ni red) y sala (`Sala`): el anfitrión tiene el estado y lo difunde; si calla unos 9 s, sigue otro. Las acciones van numeradas y se repiten hasta que constan. Tiempos arriba: `ENFRIA`, `REVANCHA`, `T_RETO`, `T_TURNO`.
- `grupo.js`: portada, vestíbulo, los demás en el mapa, retos, ranking y podio.
- Si cambia el formato de los mensajes, subir `PROTO`.
- Probar: `node tests/reglas.js`. Con `?net=local&yo=a` (y `yo=b`…) varias pestañas del mismo navegador juegan sin internet.
- Límite: el anfitrión se fía de lo que dice cada móvil sobre dónde está.
