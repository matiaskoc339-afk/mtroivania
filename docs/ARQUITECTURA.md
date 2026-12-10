# Arquitectura

La simulación recibe acciones abstractas y avanza a pasos de 1/120 s. Phaser 3 administra la escena, la cámara y los gráficos sobre Canvas. La interfaz HTML y el sintetizador Web Audio consumen los mismos acontecimientos de juego. Esta separación permite probar una partida con entradas de teclado simuladas y sin dibujar fotogramas.

| Módulo | Responsabilidad |
|---|---|
| `src/data/world.ts` | Habitaciones con coordenadas, plataformas, fosos, ascensores, encuentros, puntos de interacción y conexiones recíprocas. Cada enemigo conserva un identificador estable de habitación e individuo. |
| `src/data/bestiary.ts` | Especies, dimensiones, recompensas, ataques, cadencias, rasgos y repertorios de jefe por fase. |
| `src/data/items.ts` | Reliquias, fragmentos, disciplinas, costes, objetivos y diálogos. |
| `src/core/state.ts` | Estado durable del mundo. Compras, ranuras, posesiones, archivo, misiones, recompensas únicas y guardado. |
| `src/core/physics.ts` | Integración del cuerpo, caras superiores unidireccionales, límites sólidos y desplazamiento de ascensores. Las coordenadas de pie son independientes del dibujo. |
| `src/core/combat.ts` | Alcance, preparación, peso, colores y balística de cada movimiento. |
| `src/core/simulation.ts` | Máquina de estados de enemigos, tiempo de ataque, formas controlables, transiciones, interacción, cámara de jefe y resolución del daño. |
| `src/world/scene.ts` | Adaptación a Phaser, expresiones corporales, cámara, capas de profundidad, iluminación, partículas, sonidos y HUD. |
| `src/core/input.ts`, `audio.ts`, `assets.ts` | Acciones reasignables, sintetizador por buses y carga de recursos para ambas ediciones. |
| `src/main.ts`, `src/ui/` | Entrada de la aplicación, menús, diálogos, santuario, mapa, opciones y accesibilidad de teclado. |

## Flujo de GÉNESIS

Un enemigo común con cero PV pasa a noqueo. La ejecución y la asimilación comparten el mismo registro de individuos eliminados. Cada orden de ataque tiene un identificador para que sus ondas secundarias respeten el noqueo producido por ese mismo golpe. La posesión retira al individuo del encuentro y crea un cuerpo con sus propios PV, ataques y dimensiones. Completar la asimilación añade la especie al archivo y liquida su recompensa. Si el huésped cae, el humano recupera el control y la especie queda disponible en el mundo.

Las formas adquiridas utilizan un temporizador y un periodo de espera por especie. La vida humana se conserva durante el cambio. El archivo de especies determina los rasgos permanentes, de modo que un duplicado nunca apila el mismo rasgo.

## Guardado y restauración

La acción explícita del santuario serializa el estado en `hell-mortis.limbo.manual.v1`. La instantánea conserva también el encuentro de esa sala, los proyectiles activos, las ventanas de ataque y los temporizadores. La carga crea nuevos objetos en memoria. El indicador de haber visto la travesía de Caronte se guarda aparte en el almacenamiento de la sesión. Los controles y volúmenes tienen su propia clave de preferencias.

Cada cambio de sala descarga los actores de la anterior. Los enemigos ejecutados o asimilados permanecen eliminados. Los supervivientes de una sala que se abandona vuelven a sus puestos cuando se regresa. La restauración de un guardado recupera el encuentro guardado en el santuario.

## Nuevos círculos

Asigna identificadores nuevos y estables a habitaciones, especies, guardianes, recompensas y puertas. Declara sus puntos de entrada y salida, sus permisos de acceso y sus recompensas. Extiende la tabla de acciones y sus efectos cuando una capacidad introduzca un verbo nuevo. Una futura versión del esquema de guardado debe migrar las claves actuales antes de guardar en el nuevo formato. Las ranuras tercera y cuarta ya tienen acciones de entrada reservadas.

## Carga y rendimiento

Las ocho ilustraciones regionales se solicitan al entrar por primera vez en un entorno que las utiliza. Las siluetas, poses de combate y elementos compartidos se cargan al inicio. Solo la habitación activa mantiene IA y colisiones. Los proyectiles se reutilizan y las partículas tienen un límite. El tamaño lógico es 704 × 396, con ajuste proporcional a la ventana. La simulación se detiene al abrir un menú o perder el foco.

## Geometría costera de la primera entrega 2.0

Cada pieza sólida admite una profundidad. Su coronación, sus flancos y su cara inferior intervienen en el barrido del cuerpo. En cada paso se resuelve el primer contacto y se proyecta el movimiento restante sobre la cara alcanzada. En los ascensores se calcula el desplazamiento relativo durante el paso. El punto seguro incluye altura. El ancho del cuerpo para el desplazamiento y las ventanas de daño de los ataques siguen caminos independientes.

El plano y el minimapa leen las salas, plataformas, puntos de paso y cerrojos de la simulación. El plano combina la posición regional con la escala física de cada sala. Una puerta interior se proyecta hacia el borde que da a su destino. La cartografía indica la posición relativa de los pies, el relieve y las conexiones descubiertas. La cámara mantiene una franja vertical de seguimiento y anticipa el desplazamiento horizontal. Los dos recursos costeros de pixel art se regeneran con `python3 tools/salt_architecture.py` y Pillow.
