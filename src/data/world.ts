export const regions = [
  'Embarcadero de los Muertos',
  'Costa de las Almas',
  'Bosque del Olvido',
  'Aldea sin Nombre',
  'Torre Derrumbada',
  'Cementerio de los Olvidados',
  'Biblioteca de los Muertos',
  'Catacumbas',
  'Prisión de las Almas',
  'Pozo de los Lamentos',
  'Catedral Vacía',
  'Camino del Juicio',
  'Cámara del Guardián',
  'Puerta de Lujuria',
];
export const backdrops = [
  'shore',
  'shore',
  'wood',
  'village',
  'shore',
  'grave',
  'library',
  'crypt',
  'crypt',
  'well',
  'nave',
  'nave',
  'nave',
  'well',
];
export interface Surface {
  x: number;
  y: number;
  w: number;
  solid?: boolean;
  depth?: number;
  lift?: boolean;
}
export interface Spawn {
  uid: string;
  kind: number;
  x: number;
  y: number;
}
export interface Door {
  to: number;
  x: number;
  y: number;
  edge?: 'left' | 'right';
  key?: string;
  gate?: string;
  unlock?: boolean;
  label?: string;
}
export interface Feature {
  k:
    | 'shrine'
    | 'npc'
    | 'find'
    | 'relic'
    | 'fragment'
    | 'lore'
    | 'boss'
    | 'chest'
    | 'book'
    | 'boat'
    | 'exit'
    | 'future';
  id: number;
  x: number;
  y: number;
  text?: string;
  seal?: string;
}
export interface Room {
  id: number;
  name: string;
  region: number;
  width: number;
  height: number;
  floor: number;
  map: [number, number];
  platforms: Surface[];
  enemies: Spawn[];
  doors: Door[];
  features: Feature[];
  hazards: number[];
}
// Each platform is left edge / elevation above the floor / width. Gaps are left edge / width.
// Each actor is species / spawn x / optional platform index (starting at one).
type Plan = [
  string,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  string,
];
const plans: Plan[] = [
  ['Muelle del Aqueronte', 0, 900, 370, 0, 2, '370/38/106 540/72/130', '', ''],
  ['Oratorio de la Bruma', 0, 690, 360, 1, 2, '260/46/100 432/86/110', '', ''],
  [
    'Escalinata de Sal',
    0,
    860,
    380,
    2,
    2,
    '210/38/100 325/76/115 468/114/214 696/58/90',
    '',
    '',
  ],
  [
    'Playa de los Náufragos',
    1,
    940,
    370,
    3,
    2,
    '480/48/110',
    '',
    '1/390 1/748',
  ],
  [
    'Las Barcas Varadas',
    1,
    1040,
    370,
    4,
    2,
    '240/35/115 480/50/120 720/72/112',
    '520/75',
    '1/350 2/730/3 3/870',
  ],
  [
    'Salinas Grises',
    1,
    880,
    370,
    5,
    2,
    '170/46/112 298/92/228 548/50/103',
    '',
    '2/368/2 1/562 3/729',
  ],
  [
    'Casa de la Sal',
    1,
    680,
    360,
    5,
    1,
    '136/48/92 288/98/360 214/146/87 346/191/266',
    '',
    '1/352 2/452/2',
  ],
  [
    'Dientes del Estuario',
    1,
    1120,
    380,
    6,
    2,
    '260/34/96 475/54/108 680/89/100 878/52/98',
    '332/77 760/80',
    '3/211 1/592 3/914',
  ],
  [
    'Linde de las Ánimas',
    1,
    920,
    370,
    7,
    2,
    '285/48/120 510/68/152',
    '',
    '2/338/1 3/552 1/763',
  ],
  [
    'Raíz del Umbral',
    2,
    980,
    380,
    8,
    2,
    '225/42/120 435/82/124 650/118/100',
    '',
    '3/360 4/654 5/791',
  ],
  [
    'Dosel Quebrado',
    2,
    1050,
    430,
    9,
    2,
    '145/47/108 326/92/120 502/140/110 700/183/126 870/125/102',
    '',
    '5/357/2 6/706/4 7/882',
  ],
  [
    'Ribera de Musgo',
    2,
    990,
    375,
    10,
    2,
    '257/39/106 460/67/146 700/48/112',
    '551/88',
    '3/225 4/471 7/810',
  ],
  [
    'Sauce Hueco',
    2,
    760,
    375,
    10,
    1,
    '180/50/80 334/82/100 488/112/120',
    '',
    '6/367/2 3/605 4/695',
  ],
  [
    'Galería de Espinas',
    2,
    1110,
    410,
    11,
    2,
    '180/52/117 370/100/114 542/147/114 743/98/100 900/50/95',
    '',
    '5/409/2 3/522 4/790 7/948',
  ],
  [
    'Claro de las Voces',
    2,
    905,
    370,
    12,
    2,
    '205/42/110 499/73/138',
    '',
    '6/409 7/630 4/765',
  ],
  [
    'Nido de Ceniza',
    2,
    870,
    390,
    12,
    1,
    '175/45/110 340/91/108 562/135/145',
    '',
    '5/232/1 6/580/3 3/701',
  ],
  [
    'Copa del Último Árbol',
    2,
    840,
    420,
    13,
    1,
    '185/46/112 350/92/100 530/210/165',
    '',
    '7/245 4/472 5/651',
  ],
  [
    'Camino de las Casas',
    3,
    925,
    370,
    13,
    2,
    '255/37/130 520/74/116',
    '',
    '1/305 3/618 4/780',
  ],
  [
    'Plaza de los Ausentes',
    3,
    1040,
    390,
    14,
    2,
    '222/45/142 555/81/125 735/117/104',
    '',
    '1/508 8/782',
  ],
  ['Capilla sin Nombre', 3, 700, 370, 14, 1, '210/44/96 400/84/101', '', ''],
  [
    'Casa de las Dos Velas',
    3,
    825,
    370,
    15,
    1,
    '200/42/94 360/82/124 560/52/85',
    '',
    '2/390/2 6/649 1/231',
  ],
  [
    'Calle del Aljibe',
    3,
    1020,
    375,
    15,
    2,
    '198/46/118 382/88/114 660/40/133',
    '543/75',
    '4/267 3/428 1/704 8/853',
  ],
  [
    'Base de la Torre',
    4,
    945,
    415,
    11,
    3,
    '220/50/116 400/95/107 580/139/105 742/179/130',
    '',
    '8/330 9/611/3 10/786',
  ],
  [
    'Caja de Escaleras',
    4,
    800,
    510,
    12,
    3,
    '112/51/108 264/99/110 409/150/108 550/202/121 370/254/118 200/304/100',
    '',
    '9/275/2 8/485 9/584/4',
  ],
  [
    'Campanario Partido',
    4,
    845,
    450,
    13,
    3,
    '156/42/120 337/94/103 520/144/114 685/191/100',
    '',
    '10/346 9/575/3',
  ],
  [
    'Pretil de los Cuervos',
    4,
    990,
    385,
    14,
    3,
    '225/43/105 455/62/120 730/44/95',
    '300/85 594/75',
    '8/407 9/490/2 10/837',
  ],
  ['Puente de Ceniza', 4, 885, 370, 15, 3, '', '', ''],
  [
    'Arco sin Juramento',
    4,
    900,
    380,
    16,
    3,
    '214/49/105 397/90/125 648/60/114',
    '',
    '8/333 9/437/2',
  ],
  [
    'Cruce de Ruinas',
    4,
    945,
    380,
    17,
    3,
    '210/39/102 427/79/130 600/115/123',
    '',
    '9/485/2 8/737',
  ],
  [
    'Campo de Lápidas',
    5,
    985,
    376,
    18,
    3,
    '230/39/126 471/74/112 689/45/114',
    '',
    '13/343 2/503/2 8/803',
  ],
  [
    'Pórtico del Duelo',
    5,
    850,
    370,
    19,
    3,
    '230/44/98 420/89/125',
    '',
    '12/330 13/620 2/735',
  ],
  [
    'Camino de los Tejos',
    5,
    1040,
    380,
    20,
    3,
    '186/46/101 370/87/118 644/47/121',
    '518/70',
    '12/279 8/616 13/844',
  ],
  [
    'Osario Sellado',
    5,
    710,
    390,
    19,
    4,
    '170/48/112 365/94/102',
    '',
    '2/206/1 12/516',
  ],
  [
    'Cripta de las Raíces',
    5,
    780,
    375,
    20,
    4,
    '181/42/90 350/85/118 571/48/107',
    '',
    '13/367 2/603/3',
  ],
  [
    'Mausoleo del Agua',
    5,
    925,
    380,
    21,
    3,
    '202/52/110 403/95/130 656/64/115',
    '',
    '13/264 12/578 8/761',
  ],
  [
    'Capilla Funeraria',
    5,
    875,
    370,
    22,
    3,
    '250/47/105 435/86/111',
    '',
    '2/295/1 13/544 8/725',
  ],
  [
    'Vestíbulo de los Libros',
    6,
    900,
    385,
    20,
    2,
    '190/42/116 380/91/128 581/136/106',
    '',
    '11/323 2/413/2 12/688',
  ],
  [
    'Archivo Sumergido',
    6,
    875,
    425,
    21,
    2,
    '153/51/115 332/101/128 516/151/133 695/102/96',
    '',
    '2/371/2 11/623',
  ],
  [
    'Sala de los Índices',
    6,
    1020,
    400,
    22,
    2,
    '234/45/120 470/90/128 703/133/116',
    '',
    '11/302 12/619 2/754/3',
  ],
  [
    'Scriptorium Velado',
    6,
    760,
    375,
    22,
    1,
    '200/51/133 405/91/126',
    '',
    '11/351 2/492/2',
  ],
  [
    'Pasadizo del Copista',
    6,
    895,
    380,
    23,
    2,
    '220/40/105 453/78/124 655/44/115',
    '556/82',
    '12/324 11/727',
  ],
  [
    'Galerías del Nicho',
    7,
    985,
    380,
    23,
    3,
    '200/39/115 410/76/124 689/41/123',
    '',
    '15/292 5/448/2 13/655 2/811',
  ],
  [
    'Sima de Cal',
    7,
    880,
    440,
    24,
    3,
    '158/46/109 320/92/104 490/138/118 674/180/111',
    '391/82',
    '15/214 5/534/3 2/732',
  ],
  [
    'Presa de las Urnas',
    7,
    990,
    405,
    25,
    3,
    '184/49/120 378/94/113 578/141/119 788/91/102',
    '',
    '13/308 15/508 2/621/3',
  ],
  [
    'Túnel de las Manos',
    7,
    1040,
    370,
    26,
    3,
    '260/45/100 524/62/133 785/43/117',
    '393/70',
    '15/269 5/564/2 15/705 13/887',
  ],
  [
    'Boca de Hierro',
    7,
    900,
    370,
    27,
    3,
    '234/41/115 489/76/129',
    '',
    '13/307 2/532/2 15/747',
  ],
  [
    'Galería de los Grilletes',
    8,
    1020,
    395,
    28,
    3,
    '219/46/107 414/87/120 633/124/110',
    '',
    '14/344 8/643 12/841',
  ],
  [
    'Patio de la Argolla',
    8,
    960,
    380,
    29,
    3,
    '205/40/100 440/82/121 665/50/119',
    '',
    '15/263 14/505 8/775',
  ],
  [
    'Celda Muda',
    8,
    780,
    400,
    29,
    4,
    '189/46/108 377/95/118 579/136/106',
    '',
    '12/288 14/547 15/680',
  ],
  [
    'Patíbulo Bajo',
    8,
    960,
    386,
    30,
    3,
    '234/43/120 478/75/116 712/42/111',
    '348/76',
    '8/287 15/533 14/791',
  ],
  ['Sala del Verdugo', 8, 915, 385, 31, 3, '', '', ''],
  [
    'Celdas Abiertas',
    8,
    890,
    375,
    32,
    3,
    '214/46/106 406/88/111 628/52/103',
    '',
    '8/328 12/580 15/749',
  ],
  [
    'Brocal de los Lamentos',
    9,
    870,
    435,
    33,
    3,
    '136/47/109 304/97/118 480/145/121 659/192/104',
    '380/76',
    '6/341/2 2/543/3 15/735',
  ],
  [
    'Los Puentes Hundidos',
    9,
    1000,
    430,
    34,
    3,
    '168/50/103 356/95/106 537/139/126 753/88/108',
    '262/85 654/82',
    '5/215/1 6/579/3 15/833',
  ],
  [
    'Fondo sin Eco',
    9,
    790,
    490,
    34,
    4,
    '143/50/108 312/101/121 478/153/115 642/206/105',
    '',
    '2/344/2 5/623',
  ],
  [
    'Ascensor de las Voces',
    9,
    825,
    470,
    35,
    3,
    '140/42/110 325/91/114 520/143/125 654/198/106',
    '',
    '6/399 15/673',
  ],
  [
    'Nártex de las Efigies',
    10,
    960,
    395,
    36,
    3,
    '220/44/113 439/88/114 650/127/114',
    '',
    '16/321 11/485/2 17/792',
  ],
  [
    'Nave del Vidrio',
    10,
    1070,
    410,
    37,
    3,
    '185/49/111 379/96/123 585/142/126 820/93/103',
    '',
    '17/298 11/416/2 16/705 8/927',
  ],
  [
    'Transepto Negro',
    10,
    980,
    380,
    38,
    3,
    '240/45/114 468/85/138 729/56/110',
    '',
    '18/364 8/639 11/823',
  ],
  [
    'Coro de Piedra',
    10,
    940,
    440,
    38,
    2,
    '151/48/119 325/99/118 506/148/122 676/198/118',
    '',
    '16/375/2 17/582 18/780',
  ],
  [
    'Claustro de la Lluvia',
    10,
    1020,
    389,
    39,
    3,
    '212/40/109 439/78/127 689/46/126',
    '332/77',
    '8/252 16/489/2 11/834',
  ],
  [
    'Escalinata del Silencio',
    10,
    920,
    417,
    40,
    3,
    '146/45/110 330/93/125 523/140/122 719/93/111',
    '',
    '17/302 11/578/3 18/759',
  ],
  ['Camino del Juicio', 11, 1100, 385, 41, 3, '280/39/120 525/73/133', '', ''],
  ['Vigilia del Último Nombre', 11, 690, 360, 41, 2, '215/41/105', '', ''],
  ['Cámara de Aporion', 12, 1000, 405, 42, 3, '', '', ''],
  [
    'Escala de las Alas',
    12,
    920,
    460,
    43,
    3,
    '220/46/125 428/173/145 655/209/145',
    '',
    '',
  ],
  ['Oratorio del Alba', 13, 720, 370, 44, 3, '225/43/106', '', ''],
  ['Puerta de Lujuria', 13, 850, 390, 45, 3, '250/40/120 452/76/135', '', ''],
];
const numbers = (s: string) =>
  s.trim()
    ? s
        .trim()
        .split(/\s+/)
        .map((t) => t.split('/').map(Number))
    : [];
export const rooms: Room[] = plans.map(
  ([name, region, width, height, mx, my, ledges, gaps, actors], id) => {
    const floor = height - 49;
    const platforms: Surface[] = numbers(ledges).map(([x, h, w]) => ({
      x,
      y: floor - h,
      w,
    }));
    if (id === 23 || id === 55)
      platforms.push({ x: 55, y: floor - 10, w: 80, lift: true });
    const enemies = numbers(actors).map(([kind, x, ledge], i) => ({
      uid: id + '-' + i,
      kind,
      x,
      y: ledge ? platforms[ledge - 1].y : floor,
    }));
    let left = 0;
    for (const [x, w] of numbers(gaps)) {
      platforms.push({ x: left, y: floor, w: x - left, solid: true });
      left = x + w;
    }
    platforms.push({ x: left, y: floor, w: width - left, solid: true });
    return {
      id,
      name,
      region,
      width,
      height,
      floor,
      map: [mx, my],
      platforms,
      enemies,
      doors: [],
      features: [],
      hazards: [42, 44, 47, 53].includes(id) ? [width - 225] : [],
    };
  }
);
// Built floors share collision dimensions with the visible masonry.
for (const [id, index, depth] of [[2, 2, 23], [5, 1, 18], [6, 1, 18], [6, 3, 16]]) {
  Object.assign(rooms[id].platforms[index], { solid: true, depth });
}
function connect(
  a: number,
  b: number,
  ax: number | 'left' | 'right',
  bx: number | 'left' | 'right',
  opts: {
    key?: string;
    gate?: string;
    ay?: number;
    by?: number;
    reverse?: boolean;
  } = {}
) {
  const door = (
    from: number,
    to: number,
    at: typeof ax,
    elev: number,
    unlock: boolean
  ) =>
    rooms[from].doors.push({
      to,
      x: at === 'left' ? 9 : at === 'right' ? rooms[from].width - 9 : at,
      y: rooms[from].floor - elev,
      edge: typeof at === 'string' ? at : undefined,
      key: opts.key,
      gate: opts.gate,
      unlock,
    });
  door(a, b, ax, opts.ay ?? 0, false);
  door(b, a, bx, opts.by ?? 0, opts.reverse ?? false);
}
function path(ids: number[]) {
  ids.slice(1).forEach((b, i) => connect(ids[i], b, 'right', 'left'));
}
path([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14, 17, 18, 21]);
path([
  22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 34, 35, 41, 42, 43, 44, 45, 46, 47,
  49, 50, 51, 52, 53, 55, 56, 57, 58, 60, 61, 62, 64, 65,
]);
path([36, 37, 38, 40]);
path([66, 67]);
connect(5, 6, 410, 'left', { ay: 92 });
connect(2, 6, 565, 533, { ay: 114, by: 191, key: 'lever-salt', reverse: true });
connect(11, 12, 710, 'left');
connect(14, 15, 623, 'left');
connect(15, 16, 'right', 'left');
connect(18, 19, 390, 'left');
connect(18, 20, 675, 'left');
connect(13, 22, 902, 'left');
connect(21, 28, 'right', 350, { gate: 'boss19' });
connect(30, 32, 415, 'left', { key: 'wall-osario' });
connect(32, 33, 'right', 'left', { gate: 'quest2' });
connect(31, 36, 410, 'left');
connect(38, 39, 502, 'left', { gate: 'riddle' });
connect(40, 46, 'right', 495);
connect(47, 48, 375, 'left');
connect(53, 54, 490, 'left');
connect(58, 59, 423, 'left');
connect(62, 63, 690, 'left');
connect(65, 66, 724, 'left', { ay: 209, gate: 'wings' });
// Elevated exit landings make the climb part of traversing these chambers.
for (const [from, to, x, elevation] of [
  [2, 3, 642, 114],
  [23, 24, 250, 304],
  [42, 43, 756, 180],
  [55, 56, 699, 198],
]) {
  const exit = rooms[from].doors.find((d) => d.to === to)!;
  exit.edge = undefined;
  exit.x = x;
  exit.y = rooms[from].floor - elevation;
}
// The lever exists on the far side of each shortcut.
connect(9, 27, 490, 691, { key: 'lever-ash', reverse: true, gate: 'boss19' });
connect(18, 34, 815, 745, { key: 'lever-village', reverse: true });
connect(35, 51, 660, 456, { key: 'lever-prison', reverse: true });
connect(46, 55, 762, 371, { key: 'lever-depth', reverse: true });
connect(55, 60, 715, 855, { key: 'lever-nave', reverse: true });
function put(
  r: number,
  k: Feature['k'],
  id: number,
  x: number,
  h = 0,
  text?: string
) {
  rooms[r].features.push({ k, id, x, y: rooms[r].floor - h, text });
}
put(0, 'boat', 0, 270);
put(1, 'shrine', 0, 365);
put(19, 'shrine', 1, 360);
put(35, 'shrine', 2, 380);
put(63, 'shrine', 3, 355);
put(66, 'shrine', 4, 352);
put(26, 'boss', 19, 602);
put(50, 'boss', 20, 615);
put(64, 'boss', 21, 682);
put(18, 'npc', 0, 213);
put(20, 'npc', 1, 433);
put(29, 'npc', 2, 190);
put(47, 'npc', 3, 147);
put(6, 'find', 0, 445, 98);
put(12, 'find', 1, 548, 112);
put(32, 'find', 2, 423, 94);
put(48, 'find', 3, 631, 136);
put(16, 'relic', 2, 620, 210);
put(15, 'relic', 1, 630, 135);
put(39, 'relic', 3, 467, 91);
put(54, 'relic', 4, 694, 206);
put(59, 'relic', 5, 743, 198);
put(7, 'relic', 6, 710, 89);
put(24, 'relic', 7, 730, 191);
put(33, 'relic', 9, 625, 48);
put(32, 'fragment', 0, 530);
put(42, 'fragment', 1, 684, 180);
put(37, 'fragment', 2, 562, 151);
put(57, 'fragment', 3, 630, 142);
put(33, 'fragment', 5, 406, 85);
put(10, 'chest', 0, 756, 183);
put(23, 'chest', 1, 247, 304);
put(44, 'chest', 2, 840, 43);
put(60, 'chest', 3, 479, 78);
put(54, 'future', 0, 505, 153);
put(38, 'book', 0, 260, 45);
put(38, 'book', 1, 531, 90);
put(38, 'book', 2, 752, 133);
put(
  38,
  'lore',
  0,
  135,
  0,
  'El copista dejó tres palabras en el margen. «Primero el río, después la ceniza, al fin el nombre».'
);
put(
  2,
  'lore',
  1,
  445,
  76,
  'Un nombre raspado en la piedra. Al tocarlo, tu mano recuerda una puerta que nunca has visto.'
);
put(
  36,
  'lore',
  2,
  623,
  136,
  'Registro de llegadas. Hay una línea sin fecha. La tinta refleja tu rostro.'
);
put(
  62,
  'lore',
  3,
  345,
  39,
  'Donde debería estar el nombre del guardián, alguien ha bordado un par de alas.'
);
put(67, 'exit', 0, 681);
export const population = rooms.flatMap((r) => r.enemies);

// These six deposits have a breakable masonry covering. Their contents stay hidden
// both in the world and on the map until a strike removes the covering.
for (const [room, kind, id] of [
  [10, 'chest', 0],
  [23, 'chest', 1],
  [44, 'chest', 2],
  [60, 'chest', 3],
  [37, 'fragment', 2],
  [15, 'relic', 1],
] as const) {
  const item = rooms[room].features.find((f) => f.k === kind && f.id === id)!;
  item.seal = 'seal-' + room;
}
