# HELL MORTIS

*One soul. Nine circles. Endless forms.*

Un metroidvania de acción para navegador de escritorio. Un joven despierta a orillas del Aqueronte con un poder que le permite tomar el cuerpo de las criaturas que derrota. El capítulo recorre el Limbo hasta la Puerta de Lujuria.

## Actualización del Limbo

La primera entrega de la versión 2.0 reconstruye la Escalinata de Sal, las Salinas Grises y la Casa de la Sal. En la Escalinata, sube hasta la puerta de la playa. En las Salinas, busca la entrada elevada de la casa. Su desván permite abrir un paso de vuelta. Pulsa **M** para consultar el plano, usa la rueda para acercarte y arrástralo para recorrerlo. El alcance, las capturas y los resultados de pruebas están en [PROGRESO_V2.md](PROGRESO_V2.md).

## Jugar

[Descarga HELL-MORTIS.html](https://raw.githubusercontent.com/matiaskoc339-afk/mtroivania/main/HELL-MORTIS.html) o extrae el ZIP del repositorio. Abre **HELL-MORTIS.html** en un navegador de escritorio con teclado y ratón. Este archivo contiene el motor, los gráficos, las fuentes y el audio sintetizado. Para jugar desde un servidor local, usa el proyecto que se describe a continuación o sirve la carpeta compilada con `python -m http.server 3000 --directory dist` y abre `http://localhost:3000`.

Camina a la derecha y habla con Caronte. El primer santuario está en la habitación siguiente. Para conservar la partida, acércate, pulsa **E** y elige **Guardar partida**. Al morir, la barca de Caronte devuelve el mundo al último guardado manual. Sin un guardado de esa partida, la travesía comienza en el muelle. El navegador conserva un único archivo de progreso por origen. Vuelve a la misma dirección y al mismo perfil para continuar.

En la costa, dos golpes humanos bastan para noquear a un Condenado Hueco. Un ataque adicional lo ejecuta. Acércate y pulsa **F** para poseerlo. Sobrevive durante la asimilación para conservar su forma y su rasgo. La primera especie asimilada ocupa la primera ranura. Las demás se equipan en los santuarios. **Tab** muestra el objetivo principal y el archivo del alma.

## Desarrollo

Requisitos comprobados con Node.js 24 y npm 11. Se recomienda Node.js 22.12 o posterior.

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. El servidor usa ese puerto de forma estricta. También puedes elegir otro con `npm run dev -- --port 3001`.

```bash
npm test
npm run build
```

La compilación entrega `dist/` para un servidor HTTP estático. Para reconstruir la edición de un solo archivo, ejecuta `npm run portable`. El resultado es `dist/HELL-MORTIS.html`.

## Controles

| Acción | Control inicial |
|---|---|
| Movimiento | A / D o flechas horizontales |
| Salto variable | Espacio. Mantenerlo aumenta la altura |
| Ataque básico y ejecución | Clic izquierdo o J |
| Especial de la forma | Clic derecho o K |
| Ataque cargado humano | Mantener y soltar al adquirir Ruptura espiritual |
| Esquiva | Mayús izquierda |
| Interactuar, leer, recoger o usar una puerta | E |
| Poseer al enemigo noqueado cercano | F |
| Adoptar la forma equipada | Q |
| Volver al cuerpo humano | R |
| Seleccionar ranura disponible | 1–4 |
| Inventario, archivo, rasgos y misiones | Tab |
| Mapa y marcadores | M |
| Pausa | Esc |

La configuración permite reasignar acciones, ajustar cuatro niveles de sonido y alternar la sacudida de cámara o la pantalla completa. En el menú principal se puede navegar con flechas e Intro. La música y el ambiente comienzan con la interacción del jugador.

## Contenido

68 habitaciones conectadas a mano, 14 regiones, 160 individuos de 18 especies, dos minijefes y Aporion en tres fases. El mundo incluye cinco santuarios, cuatro misiones, diez reliquias, seis fragmentos, cinco atajos y secretos de exploración. El desenlace exige absorber el corazón y usar las alas. Después se puede volver para completar el archivo y los encargos.

## Pruebas de navegador

Con el servidor en marcha y Chromium instalado, ejecuta `npm run test:browser`. El ejecutable predeterminado es `/usr/bin/chromium`. Las variables opcionales `CHROMIUM_BIN`, `GAME_URL`, `CAPTURES_DIR` y `PORTABLE_FILE` permiten cambiar el navegador, la URL, la captura de imágenes y la comprobación de la edición autónoma. Las pruebas crean un perfil aislado. El parámetro de desarrollo `?debug` activa la inspección de cajas físicas y el acceso a escenarios de prueba.

## Documentación

- [Arquitectura y ampliación](docs/ARQUITECTURA.md)
- [Economía y distribución](docs/ECONOMIA.md)
- [Progreso, pruebas y limitaciones](docs/PROGRESO.md)
- [Procedencia de los recursos](docs/RECURSOS.md)
