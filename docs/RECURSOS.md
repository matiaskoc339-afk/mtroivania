# Recursos y créditos

Las siete láminas de `artwork/` se produjeron para HELL MORTIS mediante generación de imágenes asistida por IA. Incluyen la ilustración de Caronte, dos cuadrículas de fondos, criaturas en reposo y en ataque, poses del protagonista y objetos del escenario. Los gráficos de `public/assets/` son las versiones recortadas, con transparencia y escaladas para el juego.

La animación combina las dieciséis poses humanas, poses de ataque por especie, ciclos de marcha o vuelo derivados de su anatomía y efectos del motor. Las partículas, alas momentáneas, marcas de impacto, sigilo, mapa y controles se dibujan para el proyecto. Los cuadros de combate se separan mediante componentes conexos para conservar las siluetas y retirar la clave magenta.

`python tools/art.py` reconstruye las texturas rasterizadas a partir de las láminas. El proceso de autoría requiere Python, Pillow, NumPy y SciPy. Los recursos finales ya están incluidos en el ZIP y en la edición de un solo archivo.

Las catorce composiciones de región y los tres motivos de jefe se conservan en `src/data/score.ts`. La música y los efectos usan síntesis original en `src/core/audio.ts`. El recurso de audio editable es la propia partitura programada, con secuencias interválicas, osciladores, envolventes, filtros y ambiente de ruido. No requiere muestras externas.

Las familias Cinzel, Cormorant Garamond y Barlow se sirven localmente a través de Fontsource. Las licencias SIL Open Font License de las tres familias acompañan esta distribución. Phaser 3 y EventEmitter3 incluyen sus licencias de distribución en `docs/licencias/`. El proyecto usa Vite, TypeScript, esbuild, tsx y Playwright Core como herramientas de construcción o prueba.
