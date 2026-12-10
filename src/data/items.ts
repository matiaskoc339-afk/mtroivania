export const relics = [
  ['Corazón del Mártir', '+20 % de vida máxima.', 2],
  [
    'Ojo del Olvidado',
    'Un destello señala muros frágiles y accesos velados.',
    1,
  ],
  ['Colmillo del Verdugo', '+25 % de daño en el tercer golpe del combo.', 2],
  ['Lágrima Celestial', '+30 % de duración de las formas.', 3],
  ['Cadena de Caronte', '−15 % de espera al abandonar una forma.', 2],
  [
    'Corona del Hereje',
    '+35 % de daño humano. Recibes un 20 % más de daño.',
    3,
  ],
  ['Pluma Marchita', 'Mayor aceleración y control en el aire.', 1],
  ['Campana Silenciosa', 'Prolonga dos segundos el noqueo.', 2],
  ['Máscara Vacía', 'Asimilación un 25 % más veloz.', 2],
  ['Anillo del Sepulturero', 'Recuperas 5 PV por ejecución.', 2],
] as const;
export const fragments = [
  ['Fragmento vital', '+12 PV máximos.'],
  ['Fragmento de poder', '+2 de daño humano.'],
  ['Fragmento de esencia', '+4 s de transformación.'],
  ['Fragmento eterno', '−3 s de espera por forma.'],
  ['Fragmento de dominio', '+15 % de velocidad de asimilación.'],
  ['Fragmento vital antiguo', '+12 PV máximos.'],
];
export const techniques = [
  {
    name: 'Ofensiva',
    grades: ['Impacto quebrantador', 'Ruptura espiritual', 'Ejecución divina'],
    effects: [
      'El tercer golpe atraviesa la guardia.',
      'Mantén el ataque para cargar un golpe.',
      'El golpe cargado libera una onda.',
    ],
    costs: [400, 850, 1500],
  },
  {
    name: 'Defensa',
    grades: ['Réplica', 'Aliento de hierro'],
    effects: [
      'Una esquiva precisa prepara una réplica de doble daño.',
      'La réplica restaura 4 PV humanos.',
    ],
    costs: [300, 650],
  },
  {
    name: 'Movilidad',
    grades: ['Filo peregrino', 'Paso ligero'],
    effects: [
      'Puedes atacar durante la esquiva.',
      'La esquiva se recupera antes.',
    ],
    costs: [325, 700],
  },
  {
    name: 'GÉNESIS',
    grades: ['Velo natal', 'Cuerpo prestado'],
    effects: [
      'La posesión empieza con una breve barrera.',
      'La forma comienza con 10 PV adicionales.',
    ],
    costs: [375, 750],
  },
  {
    name: 'Corazones',
    grades: ['Plumas de juicio'],
    effects: ['El doble salto suelta plumas ofensivas.'],
    costs: [600],
  },
];
export const quests = [
  {
    name: 'El anciano sin memoria',
    npc: 'El anciano',
    start:
      'En mi dedo queda la marca de un anillo. Lo cambié por pan en la casa de la sal. ¿Recuerdas por mí?',
    objective: 'Busca la alianza en la Casa de la Sal y vuelve con el anciano.',
    item: 'Alianza de cobre',
    found: 'Dentro del aro se lee un nombre. Inés.',
    end: 'Inés. Por eso ponía dos platos. Quédate con la sangre, muchacho.',
    reward: '180 de sangre',
  },
  {
    name: 'La madre errante',
    npc: 'La madre',
    start:
      'Si oyes un silbido en los sauces, contesta dos veces. Mi hijo sabrá que voy de tu parte.',
    objective: 'Busca al niño junto al Sauce Hueco y regresa a la aldea.',
    item: 'El niño del sauce',
    found:
      '«Dile que todavía sé el camino». Un silbido te sigue hasta el sendero.',
    end: 'Ese silbido… Yo le enseñé. Por fin ha vuelto a casa.',
    reward: 'Fragmento de dominio',
  },
  {
    name: 'El enterrador',
    npc: 'El enterrador',
    start:
      'Cada noche llaman desde el osario. Tres golpes. La piedra suelta oculta una entrada.',
    objective: 'Abre el osario, escucha la urna y vuelve al enterrador.',
    item: 'Urna resonante',
    found: 'Tres semillas golpean la urna. Bajo la piedra aún crece un árbol.',
    end: 'Entonces dejaré entrar la lluvia. La cámara de las raíces es tuya.',
    reward: '220 de sangre y acceso a la cámara',
  },
  {
    name: 'El penitente',
    npc: 'El penitente',
    start:
      'Cerré la celda de mi hermano. Mi mano ya no puede girar la llave. La tuya sí.',
    objective: 'Libera al cautivo de la Celda Muda y vuelve al penitente.',
    item: 'Cautivo sin sombra',
    found:
      'La llave gira. El cautivo sale al pasillo y deja dos huellas de ceniza.',
    end: 'Escucha. Dos pasos donde antes solo había cadenas. Gracias.',
    reward: 'Máscara Vacía',
  },
];
