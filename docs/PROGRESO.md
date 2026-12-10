# Progreso de la entrega del Limbo

## Estado por fase

| Fase | Trabajo integrado | Verificación |
|---|---|---|
| 1. Movimiento y combate | Aceleración, salto variable, coyote time, salto anticipado, esquiva, combo 10/10/15, plataformas unidireccionales, fosos y cámara lateral. | Física por pasos fijos, colisiones laterales, ventanas activas y pruebas de movimiento mediante teclado y ratón. |
| 2. GÉNESIS | Noqueo recuperable, ejecución, posesión, asimilación, archivo, rasgos, ranuras y formas con PV propios. | Ciclo de las 18 especies y un ciclo entero de la primera especie en Chromium. |
| 3. Progresión | Sangre finita, diez técnicas, diez reliquias, seis fragmentos y cinco disciplinas. | Costes, límites de equipamiento, requisitos narrativos, cobro único y aplicación de efectos. |
| 4. Persistencia | Cinco santuarios, guardado explícito, restauración, preferencias separadas y barca de Caronte. | Comparación de instantáneas y restauración tras una muerte real de la simulación en el navegador. |
| 5. Exploración | 68 habitaciones, rutas alternativas, cinco atajos de palanca, depósitos rompibles, osario, cámara de raíces, acertijo de biblioteca y cuatro encargos. | Conectividad, regreso desde las puertas, persistencia de encargos y recorrido continuo. |
| 6. Encuentros | 160 enemigos fijos, 18 repertorios jugables, ataques a distancia, defensas, absorción, control de terreno y combate de grupo. | Identificadores únicos, gasto de recursos por individuo, patrones de acción y control de los cuerpos. |
| 7. Guardianes | Caballero sin Juramento, Verdugo sin Rostro, tres fases de Aporion, Corazón del Olvido, alas temporales y desenlace. | Los tres duelos con controles humanos, sin compras, absorción, salto de salida y guardado manual después del desenlace. |
| 8. Presentación y entrega | Ilustraciones, protagonistas y criaturas animados, partitura de región y jefe, efectos, menús en español y edición autónoma. | Compilación de producción, capturas dentro del juego y arranque de la versión portátil con red bloqueada. |

## Evidencia reproducible

`npm test` ejecuta **35 grupos de pruebas**. La prueba de recorrido continuo empieza en el muelle, obtiene GÉNESIS de Caronte, pasa por los tres jefes, utiliza un atajo para volver a un santuario, supera la subida de doble salto y cruza la puerta final. El controlador envía acciones al mismo simulador que usa el navegador. Consulta posiciones y ventanas de ataque para decidir cuándo actuar. Utiliza la función de descanso de los santuarios y conserva la sangre sin gastar.

`npm run test:browser` usa Chromium con un perfil temporal. Inicia la partida desde el menú, camina hasta Caronte, guarda, ejecuta el combo de la costa, posee y asimila al condenado, adopta la forma, la cancela y abre el inventario. Para probar la muerte de forma reproducible, aplica un impacto fatal a través del sistema de daño; la interfaz, la travesía y la carga siguen su curso normal. Para revisar pantallas tardías, la prueba selecciona salas o prepara inventarios mediante el modo de depuración.

La partida continua de referencia alcanzó la puerta con 48 habitaciones descubiertas, los tres jefes derrotados, las alas adquiridas y los cinco grados de compra iniciales intactos. La captura del desenlace usa el estado obtenido en ese recorrido.

El mismo recorrido de interfaz prueba la reasignación de salto, la pausa, los marcadores, una compra real, una reliquia equipada, el diálogo de las alas y la pantalla final. Comprueba la integridad del guardado previo. Las comprobaciones de presentación incluyen cuatro tamaños de ventana de escritorio, desde 1024 × 576 hasta 1440 × 900. Se inspeccionaron capturas de la presentación, el embarcadero, la posesión y Aporion. Las capturas incluidas proceden del motor en ejecución. En una muestra de 120 intervalos de animación en la Puerta de Lujuria, Chromium registró una mediana de 16,7 ms y un percentil 95 de 16,8 ms.

La prueba de la edición portátil entrega el documento HTML inicial al navegador y bloquea todo acceso de red posterior. Arranca una partida y abre la biblioteca para ejercitar la carga regional de recursos incrustados. La prueba exige cero peticiones HTTP adicionales, cero errores de ejecución de página y cero respuestas HTTP fallidas en el recorrido principal.

## Correcciones verificadas

- Las dos lecturas de una misma tecla al cerrar el mapa o la pausa podían reabrir el menú. El cierre consume la pulsación.
- En la Sima de Cal, un fragmento competía con la salida elevada por el mismo punto de interacción. Tienen posiciones diferentes.
- El ancho de las formas pesadas podía impedirles activar un borde de habitación. Los umbrales tienen en cuenta el cuerpo actual.
- Los proyectiles secundarios de una sola orden podían ejecutar al objetivo que acababan de noquear. Los impactos conservan la identidad de la orden y respetan esa decisión.
- El guardado en una sala con enemigos conserva también sus acciones y proyectiles en curso. Al cargar se reconstruye la instantánea, incluidos los temporizadores del huésped.

## Límites y tareas pendientes

- La duración objetivo de dos a tres horas está pendiente de sesiones cronometradas con jugadores nuevos. El recorrido automatizado mide accesibilidad y reglas, y aprovecha información precisa de la simulación.
- Ocho ilustraciones ambientales se combinan con arquitectura, objetos, paletas, niebla y geometría local para las catorce regiones. Algunas comparten pintura de fondo.
- El protagonista tiene poses dibujadas de marcha, ataque, salto, golpe y caída. Las criaturas combinan pose base, pose de ataque y animación por anatomía. Algunas transiciones de daño, noqueo y asimilación utilizan deformaciones, partículas y luz. Una ampliación artística posible son fotogramas exclusivos para cada transición de cada especie.
- La verificación de navegador se realizó en Chromium de escritorio con teclado y ratón. Quedan pendientes pruebas específicas en Safari y Firefox y una campaña de rendimiento en varios equipos.
- El navegador gestionado bloquea las navegaciones directas a `file://`. La comprobación autónoma descrita arriba ejercita el HTML íntegro sin red después de la entrega inicial. Se incluye además la compilación HTTP para jugar con un servidor local.

El tesoro sellado del Pozo de los Lamentos queda reservado para una habilidad de un círculo posterior. El recorrido, el guardado final y el regreso al Limbo están disponibles en esta entrega.
