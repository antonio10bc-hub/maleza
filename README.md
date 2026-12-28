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

Pensado para partidas de hasta una hora, aunque el anfitrión puede poner los minutos que quiera. En `juego.js`: `VUELVE` (segundos hasta que sale otra caja) y `ORO_CADA` (segundos entre cajas doradas). En `mapas.js`: `cuantas` (cajas por mapa).

Tres piezas iguales de la reserva se fusionan en una del nivel siguiente (`fusiona`). Colores por nivel: gris, azul, morado, amarillo y rojo (`TONOS` en `piezas.js` y `.nv` en `style.css`).

## Jugar en grupo

Hasta 30 móviles en una sala. Se entra con el QR, el enlace o el código de 5 letras y números. La clave del cifrado sale de ese código (PBKDF2, en `red.js`): es cómoda de dictar, pero mucho más débil que una clave larga.
- `red.js`: la red de Pique (MQTT, servidores públicos gratuitos) con todo cifrado (AES-GCM): por ahí viajan posiciones. No quitar el cifrado.
- `sala.js`: reglas (`Reglas`, sin pantalla ni red) y sala (`Sala`): el anfitrión tiene el estado y lo difunde; si calla unos 9 s, sigue otro. Las acciones van numeradas y se repiten hasta que constan. Tiempos arriba: `ENFRIA`, `REVANCHA`, `T_RETO`, `T_TURNO`.
- `grupo.js`: portada, vestíbulo, los demás en el mapa, retos y ranking.
- `final.js`: secuencia de fin de partida (recuento, clasificación, campeón y datos curiosos), al mismo tiempo en todos los móviles.
- Si cambia el formato de los mensajes, subir `PROTO`.
- Probar: `npm test` (antes escribe `version.js`, la huella de lo publicado: hay que pasarlo antes de cada push). Con `?net=local&yo=a` (y `yo=b`…) varias pestañas del mismo navegador juegan sin internet.
- Límite: el anfitrión se fía de lo que dice cada móvil sobre dónde está.
- `demo.html` + `demo-bot.js`: varios móviles en una página, el tuyo y los de los bots, sin servidores. No toca la partida guardada (`DEMO` en `juego.js`).
- Sala: misma composición que la de Pique (`vestibulo()` en `grupo.js`). Los bots los mueve el anfitrión (`Bots` en `sala.js`) con las mismas reglas que una persona.
- Zonas: el anfitrión dibuja dónde salen las cajas (`zonas()` en `juego.js`, `m.zonas`). Solo se ven al dibujarlas, nunca en partida. `vz` marca la versión, para que lleguen a los demás.
- No se puede retar hasta pasados 3 minutos (`TREGUA` en `sala.js`), o el 30 % de la partida si dura menos de 10.
- `version.js`: al volver a la pestaña, si hay otra versión publicada se recarga sola en la portada o en la sala, nunca en plena partida (`miraVersion` en `juego.js`).
- La cabeza junto a cada nombre: `cab(j)` (elemento `<cara-yo>`, en `arte.js`) y `rico(texto, jugadores)` en `grupo.js`.
- `caras.js`: caritas para el rival mientras elige pieza; van en el combate (`d.c`) y las valida el anfitrión.
- `mano.js`: la mano que enseña a andar, abrir una caja y sacar pieza la primera vez (`gesto()` en `juego.js`); después avisan las llamadas.
- `compartir.js`: la postal del podio que se manda al grupo desde el final. No lleva el mapa ni ningún dato del sitio.
- Móviles justos: el mapa baja de nitidez solo (2, 1,5 y 1) si no llega a unos 38 fotogramas por segundo y se recuerda una semana; `?lite=1` la fuerza al mínimo. No se pinta nada debajo de los trozos ya hechos (`Pintor.cubre`), ni el mapa detrás del combate o del final.
- `ayuda.js`: el botón «i», como el de Pique, con capturas reales en `img/ayuda/`.
- Demo: `demo.html` (varios móviles) y `demo.html?solo` (solo el tuyo, contra bots). Sus botones de arriba ganan un combate, ganan la partida o la terminan al momento; están en `Prueba`, en `demo-bot.js`, y no salen en el juego normal.
- Audio: `sonido.js` es el motor de Cubilete; la música y los efectos se componen en `tools/audio/` y se generan con `node tools/audio/render.mjs` (solo macOS), que escribe `audio/` y `sonido-datos.js`. Música y sonidos se apagan por separado en Ajustes.
- Arte: `arte.js` pinta los dibujos y monta cada personaje por capas: cuerpo con peinado (`explorador.webp`), sombrero (`sombreros.webp`) y máscaras (`-m`) para teñir la camiseta y la piel. Todo sale de `arte/lamina-gemini.jpg`, `arte/lamina-gemini-personajes.jpg` y `arte/lamina-gemini-sombreros.jpg`; `tools/arte/recorta.js` los recorta, los amplía y genera los `.webp` y `arte-datos.js`. Las láminas que se le dieron a Gemini son `arte/lamina-iconos.png`, `arte/lamina-personajes.png` y `arte/lamina-sombreros.png`, con sus `arte/instrucciones-gemini*.md`.
- Icono: `arte/icono.webp` es el original (2000 × 2000) y de él salen los `arte/icono-*.png`. `icono-redondo-512.png` lleva más margen porque Android lo recorta en círculo.

`ui.css` va encima de `style.css` y pone la interfaz de Pique y Cubilete (cartulina, celo y cuaderno). No toca el mapa ni los dibujos. La letra a mano es Gochi Hand, de Huerta Tipográfica, con licencia OFL.
