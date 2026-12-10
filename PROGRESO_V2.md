# HELL MORTIS 2.0 · Cuaderno de desarrollo

## Auditoría de la base ce70c20

El proyecto distribuye una simulación TypeScript, un renderizador Phaser y menús DOM. Los planos contienen 68 salas y 160 enemigos con identificador. El suelo se compone de segmentos y fosos. Las piezas elevadas de los planos son plataformas de un sentido. Las paredes del suelo se comprueban en la posición final y solo en una banda de 65 unidades. El render dibuja piedra más abajo de esa banda. Los saltos carecen de contacto de cabeza. Al caer, el juego recuerda la abscisa del último apoyo y reaparece a la altura del suelo, incluso si el apoyo era elevado.

Las conexiones tienen destino y puerta recíproca. Algunas ya exigen una subida, una palanca, una misión o las alas. El mapa dibuja rectángulos idénticos y enlaza sus centros. La cámara sigue incluso pequeños saltos. El combate ya dispone de noqueo, ejecución, posesión, asimilación y recuperación por especie. El santuario ya guarda por decisión del jugador y permite equipar formas. El archivo incluye la sala activa. Al volver a otra sala se reconstruyen los enemigos vivos a partir de su aparición original. El archivo de las especies, los estados individuales fuera de sala y el desarrollo de las disciplinas requieren otra iteración.

Los dos minijefes y Aporion tienen lógica de combate, recompensas y pruebas de simulación. Las misiones y el corazón de Aporion participan en la progresión. El audio se sintetiza en el navegador. Los personajes y fondos usan imágenes locales. Se conserva la economía finita documentada en docs/ECONOMIA.md.

## Entrega 1 · La ruta de la sal

La Escalinata de Sal tiene dos niveles. El camino inferior permite pasar bajo los arcos y observar los accesos. Para seguir hacia la Playa de los Náufragos hay que subir tres plataformas y usar la puerta oriental. La segunda puerta de la galería tiene un cerrojo. La entrada elevada de las Salinas Grises conduce a la planta baja de la Casa de la Sal. Desde allí se puede alcanzar el objeto de misión en la galería, subir en sentido contrario al descansillo y explorar el desván. Su palanca abre el regreso a la Escalinata. Este circuito se completa en forma humana antes de adquirir las Alas del Olvido.

```mermaid
flowchart LR
    O[Oratorio de la Bruma] <--> E[Escalinata de Sal]
    E <-->|Galería oriental| P[Playa de los Náufragos]
    P <--> B[Las Barcas Varadas]
    B <--> S[Salinas Grises]
    S <-->|Entrada elevada| C[Casa de la Sal]
    C <-->|Cerrojo que se abre en el desván| E
    S <--> D[Dientes del Estuario]
```

El Limbo conserva sus 68 salas, sus 160 enemigos comunes y los identificadores de la primera edición. Se reconstruyeron tres salas y se añadió un atajo. El motor de colisiones, la cámara y la cartografía nuevos funcionan en todo el capítulo. Los planos nuevos especifican el grosor de las galerías. La cámara anticipa la marcha y responde al cuerpo dentro de una franja vertical. El mapa a pantalla completa muestra dimensiones relativas, plataformas, nombres, pasos pendientes, cerrojos, santuarios y marcadores. La rueda acerca o aleja el plano sobre el puntero. Arrastrar permite recorrerlo. El minimapa del HUD indica el relieve estático, las puertas visibles, el altar y la posición dentro de la sala.

## Errores corregidos y pruebas que fallaron durante el desarrollo

| Observación | Corrección y comprobación |
|---|---|
| El movimiento rápido podía terminar al otro lado de una pared. Un salto podía atravesar una losa desde abajo. | Barrido hasta el primer contacto, con movimiento relativo al ascensor. Pruebas desde ambos lados de una pared de tres unidades, un choque de cabeza, una entrada diagonal y un ciclo completo de ascensor. |
| Una caída después de pisar una galería restauraba la coordenada del suelo. | La posición segura incluye la altura, se serializa en el encuentro y tiene una prueba de caída desde una galería. |
| Un cambio de volumen podía dejar el cuerpo dentro de la piedra. | La forma equipada comprueba si cabe antes de activarse. Se comprueba la posición al cambiar las dimensiones, entrar o recuperar el encuentro. Se probaron las 150 llegadas dirigidas con 19 tamaños corporales. |
| El primer ensayo de la subida al desván llegó al suelo en el salto de vuelta. | Se desplazó el borde del forjado y se amplió el hueco de giro. La prueba repite la subida con movimiento, saltos e interacción. |
| En el primer ensayo del mapa se intentó seleccionar una sala fuera del encuadre tras arrastrar y ampliar. | La prueba verifica primero el cambio real de encuadre y usa el control de centrado antes de seleccionar la sala. |
| El ensayo de navegador de la versión base agotó su espera de pared durante la asimilación. | Se amplió el margen del ensayo. La duración de la mecánica sigue midiéndose en tiempo de simulación. Se comprobaron adquisición de especie, sangre y recuperación. |
| Al repetir el combate sin detenerse para una captura, F podía perderse inmediatamente después del noqueo. | La pausa de impacto descartaba las pulsaciones sin leerlas. La escena conserva las entradas hasta el primer paso activo y congela también el reloj de las plataformas. La prueba de navegador fuerza esa ventana y pulsa F durante la pausa. |
| Chromium gestionado rechazó abrir una URL local de archivo con ERR_BLOCKED_BY_ADMINISTRATOR. | El ensayo alternativo entrega el HTML portátil como único documento, bloquea todas las peticiones HTTP posteriores y verifica el inicio de partida y la carga de otra región. Abrir el archivo con doble clic queda por probar en un navegador de escritorio ajeno a esa política. |

## Verificación reproducible

- `npm test` ejecuta 42 pruebas. Incluye un viaje continuo con entradas de juego, los tres combates de jefe y la salida del Limbo. Las pruebas costeras cubren el nuevo circuito, la estabilidad en ascensor y las llegadas del mapa. El recorrido lateral aísla la navegación usando salas previamente despejadas.
- `npm run build` comprueba los tipos y produce el juego distribuible. `node tools/portable.mjs HELL-MORTIS.html` genera la edición de un archivo a partir de la compilación.
- Con el servidor de desarrollo abierto, `PORTABLE_FILE=HELL-MORTIS.html npm run test:browser` recorre la interfaz en Chromium. Para un puerto alternativo se usa `GAME_URL`. Comprueba el ascenso de la Escalinata con teclas, el mapa con ratón, el guardado manual, dos golpes y posesión, la muerte y la carga. Los ensayos regionales posteriores usan estados preparados. El ensayo comprueba errores de página y respuestas de recursos.
- Las tres capturas siguientes pertenecen a esta entrega. La Escalinata corresponde al recorrido con teclado. Para fotografiar el interior de la casa y el mapa se cargó un estado de inspección junto a la galería.

![Galería de la Escalinata y puerta hacia la playa](docs/capturas-v2/Escalinata.webp)

![Casa de la Sal con planta baja, galería y desván](docs/capturas-v2/Casa-de-la-Sal.webp)

![Plano de la costa con el circuito de regreso y una sala marcada](docs/capturas-v2/Mapa-de-la-Costa.webp)

## Economía, controles y ejecución

| Concepto | Valor en esta entrega |
|---|---:|
| Individuos comunes | 160 |
| Sangre de los comunes | 7.651 |
| Sangre de los tres jefes | 1.820 |
| Depósitos y encargos | 1.000 |
| Total disponible | 10.471 |
| Coste de las diez técnicas disponibles | 6.450 |
| Recompensa por abrir el nuevo atajo | 0 |

El desglose por especie y técnica está en [ECONOMIA.md](docs/ECONOMIA.md). El artículo de misión conserva su identificador y su recompensa. El nuevo circuito no crea una fuente adicional de sangre.

Extrae el repositorio y abre `HELL-MORTIS.html` para jugar a la edición portátil. Para ejecutar el código fuente, usa `npm ci` y `npm run dev`. A/D mueve, Espacio salta, E interactúa y M abre el mapa. El [README](README.md) contiene el resto de controles. La descripción del motor y de la persistencia está en [ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Trabajo pendiente para completar la especificación 2.0

| Fase | Trabajo pendiente |
|---|---|
| Motor y físicas | Ampliar las pruebas de cambios forzados de forma en esquinas y ascensores, impactos de proyectiles contra arquitectura y trayectorias aéreas enemigas. Ajustar el encuadre de los jefes y probar el seguimiento en más resoluciones. |
| Mundo | Reconstruir las demás regiones con rutas verticales y edificios propios. Revisar las orientaciones de las puertas interiores y la legibilidad del plano con el Limbo completo descubierto. El minimapa muestra la sala en curso. |
| Santuarios y guardado | Diseñar la interfaz propia del santuario, la liberación de ranuras y el archivo de GÉNESIS. Ampliar la instantánea para persistir todas las salas exploradas y probar migraciones. |
| Combate y GÉNESIS | Refinar el combate humano, las ventanas de ejecución, la posesión entre salas, la cancelación y las tres acciones características de cada una de las 18 especies. |
| Enemigos | Percepción con obstáculos, navegación, comportamientos de especie y conservación de vida, noqueo y posición fuera de la sala activa. Revisar caídas y recompensas en cada tipo de foso. |
| Progresión | Nuevas disciplinas, efectos de reliquias y fragmentos, costes y una nueva simulación de la economía finita. |
| Jefes y narrativa | Reconstruir los encuentros de minijefes, las tres fases de Aporion, las alas, las conversaciones y los encargos del Limbo. |
| Pulido y aceptación | Ampliar animación, audio, transiciones, accesibilidad y pruebas de rendimiento. Recorrer todas las rutas secundarias, validar el capítulo actualizado sin herramientas de depuración y completar la matriz de aceptación de la especificación. |
