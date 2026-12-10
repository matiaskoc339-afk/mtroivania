import { beast, bosses, type Move } from '../data/bestiary';
import { rooms, type Door, type Feature, type Room } from '../data/world';
import { relics, fragments, quests } from '../data/items';
import {
  add,
  advanceQuest,
  absorbHeart,
  claim,
  defeatBoss,
  eliminate,
  gateOpen,
  humanDamage,
  leaveForm,
  maxHP,
  possess,
  tickSoul,
  trait,
  transform,
  worn,
  type State,
} from './state';
import { approach, clamp, clearBody, fitsBody, physics, type Body } from './physics';
import {
  floating,
  guardMove,
  heavy,
  projectile,
  projectiles,
  ranged,
  reach,
  windup,
} from './combat';
import type { Action } from './input';
export interface Input {
  held(a: Action): boolean;
  tap(a: Action): boolean;
  released(a: Action): boolean;
}
export type Event = {
  type: string;
  text?: string;
  sub?: string;
  x?: number;
  y?: number;
  kind?: number;
  n?: number;
  dir?: number;
  move?: Move;
};
export type AI =
  | 'idle'
  | 'patrol'
  | 'chase'
  | 'wind'
  | 'active'
  | 'recover'
  | 'guard'
  | 'hurt'
  | 'ko'
  | 'gone';
export interface Enemy extends Body {
  uid: string;
  kind: number;
  hp: number;
  max: number;
  mode: AI;
  t: number;
  cycle: number;
  move: Move;
  homeX: number;
  homeY: number;
  root: number;
  flash: number;
  phase: number;
  struck: boolean;
  age: number;
  dive: boolean;
  hanging: boolean;
  koStrike: number;
}
export interface Shot {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  time: number;
  damage: number;
  good: boolean;
  move: Move;
  size: number;
  delay: number;
  strike: number;
}
const snapshotFields = [
  'time',
  'activeTime',
  'iframes',
  'dodge',
  'dodgeCD',
  'root',
  'coyote',
  'buffer',
  'airJump',
  'hover',
  'wing',
  'hitstop',
  'attack',
  'attackLength',
  'attackCD',
  'combo',
  'comboTimer',
  'specialCD',
  'guard',
  'counter',
  'stepClock',
  'motion',
  'hurt',
  'entryLock',
  'lastSafe',
  'lastSafeY',
  'bossActive',
  'transformFX',
  'playerDive',
  'attackId',
] as const;
export interface EncounterSnapshot {
  room: number;
  player: Body;
  enemies: Enemy[];
  shots: Shot[];
  timing: Partial<Record<(typeof snapshotFields)[number], number | boolean>>;
  pending: Simulation['pending'];
}
export class Simulation {
  r!: Room;
  p: Body = { x: 0, y: 0, vx: 0, vy: 0, ground: true, w: 19, h: 46, facing: 1 };
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  events: Event[] = [];
  time = 0;
  activeTime = 0;
  iframes = 0;
  dodge = 0;
  dodgeCD = 0;
  root = 0;
  coyote = 0;
  buffer = 0;
  airJump = false;
  hover = 0;
  wing = 0;
  hitstop = 0;
  attack = 0;
  attackId = 0;
  attackLength = 0;
  attackCD = 0;
  combo = 0;
  comboTimer = 0;
  charge = 0;
  charging = false;
  specialCD = 0;
  guard = 0;
  counter = 0;
  stepClock = 0;
  motion = 0;
  hurt = 0;
  entryLock = 0;
  death = false;
  playerDive = false;
  blocked = false;
  lastSafe = 80;
  lastSafeY = 0;
  bossActive = false;
  transformFX = 0;
  pending: { move: Move; amount: number; at: number; extra: boolean } | null =
    null;
  constructor(public s: State) {
    this.enter(s.room, s.x, s.y);
    const snap = s.encounter;
    delete s.encounter;
    if (
      snap?.room === s.room &&
      snap.player &&
      Array.isArray(snap.enemies) &&
      Array.isArray(snap.shots)
    ) {
      this.p = { ...snap.player };
      clearBody(this.p, this.r);
      this.sync();
      this.enemies = snap.enemies.map((e) => ({ ...e }));
      this.shots = snap.shots.map((p) => ({ ...p }));
      this.pending = snap.pending ? { ...snap.pending } : null;
      for (const key of snapshotFields)
        if (typeof snap.timing?.[key] === typeof this[key])
          Object.assign(this, { [key]: snap.timing[key] });
    }
  }
  snapshot(): EncounterSnapshot {
    return {
      room: this.r.id,
      player: { ...this.p },
      enemies: this.enemies.map((e) => ({ ...e })),
      shots: this.shots.filter((s) => s.on).map((p) => ({ ...p })),
      timing: Object.fromEntries(snapshotFields.map((f) => [f, this[f]])),
      pending: this.pending ? { ...this.pending } : null,
    };
  }
  emit(type: string, text = '', sub = '') {
    this.events.push({ type, text, sub, x: this.p.x, y: this.p.y });
  }
  fx(type: string, x: number, y: number, dir = 1, move?: Move, n?: number) {
    this.events.push({ type, x, y, dir, move, n });
  }
  sound(name: string) {
    this.emit('sound', name);
  }
  sync() {
    this.s.x = this.p.x;
    this.s.y = this.p.y;
  }
  newEnemy(uid: string, kind: number, x: number, y: number): Enemy {
    const b = kind <= 18 ? beast(kind) : null,
      boss = bosses[kind - 19];
    const h = b?.height ?? boss.height,
      w = b?.bodyWidth ?? boss.width,
      hp = b?.hp ?? boss.hp;
    return {
      uid,
      kind,
      x,
      y: y - (floating(kind) ? 18 : 0),
      vx: 0,
      vy: 0,
      ground: true,
      w,
      h,
      facing: -1,
      hp,
      max: hp,
      mode: 'idle',
      t: 0.5,
      cycle: 0,
      move: 'claw',
      homeX: x,
      homeY: y,
      root: 0,
      flash: 0,
      phase: 1,
      struck: false,
      age: 0,
      dive: false,
      hanging: kind === 5,
      koStrike: 0,
    };
  }
  enter(id: number, x: number, y: number) {
    this.r = rooms[id];
    this.s.room = id;
    add(this.s.seen, id);
    Object.assign(this.p, { x, y, vx: 0, vy: 0, ground: false });
    clearBody(this.p, this.r);
    this.lastSafe = this.p.x;
    this.lastSafeY = this.p.y;
    this.sync();
    this.activeTime = 0;
    this.entryLock = 0.32;
    this.playerDive = false;
    this.bossActive = false;
    this.pending = null;
    this.attack = 0;
    this.dodge = 0;
    this.guard = 0;
    this.root = 0;
    this.charging = false;
    this.charge = 0;
    this.coyote = 0;
    this.buffer = 0;
    this.airJump = false;
    this.hover = 0.32;
    this.wing = 0;
    this.enemies = this.r.enemies
      .filter(
        (e) => !this.s.dead.includes(e.uid) && e.uid !== this.s.form?.source
      )
      .map((e) => this.newEnemy(e.uid, e.kind, e.x, e.y));
    const boss = this.r.features.find((f) => f.k === 'boss');
    if (boss && !this.s.bosses.includes(boss.id))
      this.enemies.push(
        this.newEnemy('boss' + boss.id, boss.id, boss.x, boss.y)
      );
    this.shots.forEach((s) => (s.on = false));
    this.emit('room', this.r.name);
  }
  interactable():
    | { label: string; feature?: Feature; door?: Door }
    | undefined {
    const p = this.p,
      s = this.s,
      candidates: {
        d: number;
        label: string;
        feature?: Feature;
        door?: Door;
      }[] = [];
    for (const f of this.r.features) {
      if (
        (f.seal && !s.doors.includes(f.seal)) ||
        (f.k === 'relic' && this.r.id === 16 && !s.wings)
      )
        continue;
      let label = '';
      if (f.k === 'boat')
        label = s.genesis ? 'Hablar con Caronte' : 'Escuchar a Caronte';
      if (f.k === 'shrine') label = 'Santuario';
      if (f.k === 'npc') label = quests[f.id].npc;
      if (f.k === 'find' && s.quests[f.id] < 2) label = quests[f.id].item;
      if (f.k === 'lore') label = 'Leer inscripción';
      if (f.k === 'book') label = ['Ceniza', 'Nombre', 'Río'][f.id];
      if (
        ['relic', 'fragment', 'chest'].includes(f.k) &&
        !s.collected.includes(f.k + f.id)
      )
        label = f.k === 'chest' ? 'Abrir cofre' : 'Recoger';
      if (f.k === 'boss' && f.id === 21 && s.bosses.includes(21) && !s.wings)
        label = 'Absorber el corazón';
      if (f.k === 'future') label = 'Examinar el sello';
      if (f.k === 'exit') label = 'Cruzar la puerta';
      if (label && Math.abs(p.x - f.x) < 52 && Math.abs(p.y - f.y) < 55)
        candidates.push({ d: Math.abs(p.x - f.x), label, feature: f });
    }
    for (const d of this.r.doors) {
      if (d.edge || Math.abs(p.x - d.x) > 43 || Math.abs(p.y - d.y) > 44)
        continue;
      let label = rooms[d.to].name;
      if (d.key && !s.doors.includes(d.key))
        label = d.key.startsWith('wall')
          ? 'Piedra agrietada'
          : d.unlock
            ? 'Accionar palanca'
            : 'Cerrojo al otro lado';
      candidates.push({ d: Math.abs(p.x - d.x), label, door: d });
    }
    return candidates.sort((a, b) => a.d - b.d)[0];
  }
  travel(d: Door) {
    if (this.bossActive) {
      this.emit('hint', 'La cámara está sellada.');
      return false;
    }
    if (this.s.room === 0 && !this.s.genesis) {
      this.emit('hint', 'Caronte te espera junto a la barca.');
      return false;
    }
    if (
      this.r.features.some(
        (f) => f.k === 'boss' && !this.s.bosses.includes(f.id)
      ) &&
      d.edge === 'right'
    ) {
      this.emit('hint', 'El paso sigue custodiado.');
      return false;
    }
    if (this.r.id === 64 && d.to === 65 && !this.s.wings) {
      this.emit('hint', 'El corazón de Aporion aún te espera.');
      return false;
    }
    if (!gateOpen(this.s, d.gate)) {
      this.emit(
        'hint',
        d.gate === 'riddle'
          ? 'Las tres lecturas deben seguir la inscripción.'
          : d.gate === 'quest2'
            ? 'El enterrador conserva esta llave.'
            : d.gate === 'wings'
              ? 'Una corriente asciende por el hueco.'
              : 'El Caballero sin Juramento custodia el acceso.'
      );
      return false;
    }
    if (d.key && !this.s.doors.includes(d.key)) {
      if (d.unlock) {
        add(this.s.doors, d.key);
        this.sound('chain');
        this.emit('hint', 'Atajo abierto');
      } else {
        this.emit(
          'hint',
          d.key.startsWith('wall')
            ? 'La piedra cede bajo el filo.'
            : 'El cerrojo está al otro lado.'
        );
        return false;
      }
    }
    const dest = rooms[d.to];
    const back = dest.doors.find((x) => x.to === this.r.id)!;
    const x =
      back.edge === 'left'
        ? 43
        : back.edge === 'right'
          ? dest.width - 43
          : back.x + 24;
    this.enter(d.to, x, back.y);
    return true;
  }
  dialogue(title: string, msg: string) {
    this.blocked = true;
    this.emit('dialog', title, msg);
  }
  interact() {
    const hit = this.interactable();
    if (!hit) return;
    if (hit.door) {
      this.travel(hit.door);
      return;
    }
    const f = hit.feature!,
      s = this.s;
    this.sound('interact');
    switch (f.k) {
      case 'boat': {
        const first = !s.genesis;
        s.genesis = true;
        if (first) this.genesis();
        this.dialogue(
          'Caronte',
          first
            ? 'Buscas en tu memoria la otra orilla. Solo recuerdas una puerta. Caronte mira la luz bajo tu piel. «GÉNESIS. ¿Por qué iba Dios a confiarte algo así? Cuando un cuerpo caiga, podrás tomarlo. Elige bien».'
            : '«Los santuarios recuerdan si tú se lo pides. El río se lleva todo lo demás».'
        );
        break;
      }
      case 'shrine':
        this.sync();
        this.blocked = true;
        this.emit('shrine');
        break;
      case 'npc': {
        const q = quests[f.id],
          stage = s.quests[f.id];
        advanceQuest(s, f.id, false);
        this.dialogue(
          q.npc,
          stage === 2
            ? q.end + '  ·  ' + q.reward
            : stage === 3
              ? '«Ya has hecho tu parte, caminante».'
              : stage === 0
                ? q.start
                : q.objective
        );
        if (stage === 2) this.sound('gain');
        break;
      }
      case 'find':
        advanceQuest(s, f.id, true);
        this.dialogue(quests[f.id].item, quests[f.id].found);
        break;
      case 'relic':
      case 'fragment':
      case 'chest':
        if (claim(s, f.k, f.id)) {
          this.sound('gain');
          this.fx('gold', f.x, f.y - 18);
          this.dialogue(
            f.k === 'relic'
              ? relics[f.id][0]
              : f.k === 'fragment'
                ? fragments[f.id][0]
                : 'Sangre de los Condenados',
            f.k === 'relic'
              ? relics[f.id][1] + ' Equípala en un santuario.'
              : f.k === 'fragment'
                ? fragments[f.id][1]
                : 'Obtienes 150 de sangre.'
          );
        }
        break;
      case 'lore':
        add(s.lore, f.id);
        this.dialogue('Inscripción', f.text!);
        break;
      case 'book': {
        if (s.doors.includes('riddle')) {
          this.emit('hint', 'El pasadizo está abierto.');
          break;
        }
        const order = [2, 0, 1];
        s.riddle = order[s.riddle] === f.id ? s.riddle + 1 : f.id === 2 ? 1 : 0;
        if (s.riddle === 3) {
          add(s.doors, 'riddle');
          this.sound('chain');
          this.emit('hint', 'Se abre el Scriptorium Velado.');
        } else
          this.emit(
            'hint',
            s.riddle
              ? 'Una página responde.'
              : 'Las páginas vuelven al principio.'
          );
        break;
      }
      case 'boss':
        if (absorbHeart(s)) {
          this.genesis();
          this.dialogue(
            'Alas del Olvido',
            'El corazón late una vez en tu mano. Las alas de Aporion aparecen cuando saltas de nuevo en el aire.'
          );
        }
        break;
      case 'future':
        this.dialogue(
          'Sello sumergido',
          'Un pulso llega del otro lado. Esta cerradura pertenece a un círculo más profundo.'
        );
        break;
      case 'exit':
        if (s.wings) {
          s.completed = true;
          this.blocked = true;
          this.emit('ending');
        }
        break;
    }
  }
  genesis() {
    this.transformFX = 0.55;
    this.fx('gold', this.p.x, this.p.y - 24);
    this.sound('magic');
  }
  nearbyKO() {
    return this.enemies.find(
      (e) =>
        e.mode === 'ko' &&
        Math.abs(e.x - this.p.x) < 67 &&
        Math.abs(e.y - this.p.y) < 57
    );
  }
  useSoul() {
    const e = this.nearbyKO();
    if (!e || !possess(this.s, e.kind, e.uid, true)) return;
    e.mode = 'gone';
    this.p.x = e.x;
    this.p.y = e.y;
    this.iframes = this.s.grades[3] ? 0.95 : 0.35;
    this.genesis();
    this.emit('hint', 'Posees a ' + beast(e.kind).name);
  }
  release(destroyed = false) {
    const f = this.s.form;
    if (!f) return;
    const source = f.source;
    const note = leaveForm(this.s);
    if (source) {
      const spawn = this.r.enemies.find((e) => e.uid === source);
      if (spawn) {
        this.enemies = this.enemies.filter((e) => e.uid !== source);
        const e = this.newEnemy(source, spawn.kind, this.p.x + 32, this.p.y);
        e.mode = 'recover';
        e.t = 1.2;
        this.enemies.push(e);
      }
    }
    this.genesis();
    this.emit('hint', destroyed ? 'El cuerpo prestado se deshace.' : note);
    this.iframes = 0.8;
  }
  attackStart(special: boolean, charged = false) {
    if (
      this.attackCD > 0 ||
      this.root > 0 ||
      (this.dodge > 0 && !this.s.grades[2]) ||
      (special && this.specialCD > 0)
    )
      return;
    const s = this.s,
      f = s.form,
      b = f ? beast(f.kind) : null;
    if (special && !b && !charged) {
      if (s.grades[0] < 2) {
        this.emit(
          'hint',
          'El ataque especial pertenece a las formas asimiladas.'
        );
        return;
      }
      charged = true;
    }
    let move: Move = b ? (special ? b.special : b.basic) : 'sword';
    if (!special && !charged)
      this.combo = this.comboTimer > 0 ? (this.combo % 3) + 1 : 1;
    else this.combo = 0;
    let amount = b ? b.damage : humanDamage(s) * (this.combo === 3 ? 1.5 : 1);
    if (this.combo === 3 && worn(s, 2)) amount *= 1.25;
    if (charged) amount *= 1.95;
    if (special && b) amount *= 1.28;
    if (this.counter > 0) {
      amount *= 2;
      this.counter = 0;
      if (s.grades[1] >= 2) s.hp = Math.min(maxHP(s), s.hp + 4);
    }
    this.attackId++;
    this.comboTimer = 0.72;
    this.attackLength = heavy(move) ? 0.46 : charged ? 0.43 : 0.26;
    this.attack = this.attackLength;
    this.attackCD = this.attackLength + (heavy(move) ? 0.12 : 0.015);
    this.pending = {
      move,
      amount,
      at: this.attackLength * (charged ? 0.5 : 0.72),
      extra: false,
    };
    this.sound(
      projectile(move)
        ? 'magic'
        : move === 'chain' || move === 'pull'
          ? 'chain'
          : 'swing'
    );
    if (special) this.specialCD = 1.4;
    if (charged && s.grades[0] >= 3)
      this.shoot(
        'quake',
        this.p.x,
        this.p.y - 5,
        this.p.facing,
        amount * 0.65,
        true
      );
  }
  shoot(
    move: Move,
    x: number,
    y: number,
    dir: number,
    damage: number,
    good: boolean,
    angle = 0,
    delay = 0,
    strike = this.attackId
  ) {
    let shot = this.shots.find((s) => !s.on);
    if (!shot) {
      if (this.shots.length > 80) return;
      shot = {} as Shot;
      this.shots.push(shot);
    }
    const [speed, vy, size] = projectiles[move] ?? [
      move === 'root' ? 0 : 185,
      0,
      7,
    ];
    const gravity = ['stone', 'earth', 'rubble', 'volley'].includes(move)
      ? 240
      : 0;
    Object.assign(shot, {
      on: true,
      x,
      y,
      vx: dir * speed,
      vy: vy + angle,
      gravity,
      time: move === 'root' ? 1.4 : move === 'quake' ? 1.75 : 2.45,
      damage,
      good,
      move,
      size,
      delay,
      strike,
    });
    if (
      good &&
      ['orb', 'burst', 'seal', 'feather'].includes(move) &&
      trait(this.s, 6)
    )
      shot.time *= 1.05;
  }
  perform(
    move: Move,
    body: Body,
    damage: number,
    good: boolean,
    enemy?: Enemy
  ) {
    const dir = body.facing,
      px = body.x + dir * body.w * 0.4,
      py = body.y - body.h * 0.5;
    if (guardMove(move)) {
      if (good) this.guard = move === 'ward' ? 1.3 : 1;
      else if (enemy) {
        enemy.mode = 'guard';
        enemy.t = 1.05;
      }
      if (move === 'ward') this.shoot('seal', px, py, dir, damage * 0.65, good);
      this.fx('guard', px, py);
      return;
    }
    if (projectile(move)) {
      const angles =
        move === 'burst' || move === 'feather'
          ? [-52, 0, 52]
          : move === 'volley'
            ? [-38, 2, 43]
            : [0];
      const aim =
        !good && ['orb', 'web', 'arrow', 'seal'].includes(move)
          ? clamp(
              ((this.p.y - this.p.h * 0.45 - py) /
                Math.max(32, Math.abs(this.p.x - px))) *
                projectiles[move]![0],
              -85,
              85
            )
          : 0;
      angles.forEach((v) =>
        this.shoot(move, px, py, dir, damage, good, v + aim)
      );
      return;
    }
    if (move === 'root') {
      const target = good
        ? this.enemies
            .filter((e) => e.mode !== 'gone' && Math.abs(e.x - body.x) < 190)
            .sort((a, b) => Math.abs(a.x - body.x) - Math.abs(b.x - body.x))[0]
        : this.p;
      this.shoot(
        'root',
        target?.x ?? px + 65 * dir,
        (target?.y ?? body.y) - 7,
        dir,
        damage,
        good,
        0,
        0.4
      );
      return;
    }
    if (move === 'quake') {
      for (const sign of [-1, 1])
        this.shoot(move, px, body.y - 6, sign, damage, good);
      this.fx('dust', px, body.y);
      return;
    }
    if (move === 'blink') {
      body.x = clamp(body.x + dir * 64, 24, this.r.width - 24);
      if (good) this.iframes = 0.32;
      this.fx('gold', px, py);
    }
    if (move === 'rush' || move === 'ambush') {
      body.vx = dir * (good ? 360 : 260);
      if (good) {
        this.motion = 0.23;
        if (this.s.form?.kind === 3 && body.ground) body.vy = -162;
      }
    }
    if (move === 'dive') {
      if (body.ground) body.vy = -230;
      else body.vy = 310;
      body.vx = dir * 160;
      if (good) {
        this.motion = 0.35;
        this.playerDive = true;
      } else if (enemy) enemy.dive = true;
    }
    this.melee(move, body, damage, good, enemy);
  }
  melee(move: Move, body: Body, damage: number, good: boolean, enemy?: Enemy) {
    const dir = body.facing,
      rad =
        reach(move) * (move === 'cry' && good && trait(this.s, 6) ? 1.05 : 1),
      wide = ['cry', 'wing', 'bell'].includes(move);
    this.fx('slash', body.x, body.y - body.h * 0.44, dir, move, rad);
    const overlaps = (e: Body) => {
      const dx = (e.x - body.x) * dir;
      return (
        dx < rad + e.w * 0.5 &&
        dx > -(wide ? rad : e.w * 0.55) &&
        Math.abs(e.y - e.h * 0.44 - (body.y - body.h * 0.44)) <
          (e.h + body.h) * 0.32 + 9
      );
    };
    if (good) {
      for (const e of this.enemies)
        if (e.mode !== 'gone' && overlaps(e)) {
          const applied = this.hitEnemy(e, damage, move, dir);
          if (applied && move === 'drain' && this.s.form)
            this.s.form.hp = Math.min(this.s.form.max, this.s.form.hp + 5);
          if (applied && move === 'pull') e.x = body.x + dir * 29;
        }
      for (const f of this.r.features)
        if (
          f.seal &&
          !this.s.doors.includes(f.seal) &&
          Math.abs(f.x - body.x) < rad + 10 &&
          Math.abs(f.y - body.y) < 46
        ) {
          add(this.s.doors, f.seal);
          this.fx('dust', f.x, f.y - 16);
          this.emit('hint', 'El muro ocultaba una ofrenda.');
        }
      for (const d of this.r.doors)
        if (
          d.key?.startsWith('wall') &&
          !this.s.doors.includes(d.key) &&
          Math.abs(d.x - body.x) < rad + 12 &&
          Math.abs(d.y - body.y) < 55
        ) {
          add(this.s.doors, d.key);
          this.fx('dust', d.x, d.y - 15);
          this.emit('hint', 'La losa revela un osario.');
        }
    } else if (overlaps(this.p)) {
      this.hitPlayer(damage, dir, move);
      if (move === 'pull' && this.iframes < 0.8) this.p.x = body.x + dir * 37;
      if (move === 'drain' && enemy)
        enemy.hp = Math.min(enemy.max, enemy.hp + 3);
    }
  }
  hitEnemy(
    e: Enemy,
    damage: number,
    move: Move,
    dir: number,
    strike = this.attackId
  ) {
    if (e.mode === 'gone') return false;
    if (e.mode === 'ko') {
      if (strike && strike === e.koStrike) return false;
      if (eliminate(this.s, e.uid, e.kind, true)) {
        e.mode = 'gone';
        this.fx('blood', e.x, e.y - e.h * 0.45);
        this.fx('reward', e.x, e.y - e.h, 1, undefined, beast(e.kind).blood);
        this.sound('gain');
      }
      return true;
    }
    const block = e.mode === 'guard' && e.facing === -dir;
    if (block && !(this.combo === 3 && this.s.grades[0]) && !heavy(move)) {
      this.fx('guard', e.x, e.y - e.h / 2);
      e.t = Math.min(e.t, 0.18);
      e.cycle++;
      return false;
    }
    const s = this.s;
    damage *=
      1 +
      (e.root > 0 && trait(s, 5) ? 0.05 : 0) +
      (projectile(move) && trait(s, 9) ? 0.05 : 0) +
      (e.ground && trait(s, 13) ? 0.05 : 0) +
      (Math.abs(this.p.vx) > 45 && trait(s, 15) ? 0.05 : 0) +
      (!this.p.ground && trait(s, 16) ? 0.08 : 0);
    e.hp = Math.max(0, e.hp - Math.round(damage));
    e.flash = 0.15;
    e.vx = dir * (heavy(move) ? 120 : 75) * (trait(s, 14) ? 1.05 : 1);
    this.fx('hit', e.x, e.y - e.h * 0.52, dir);
    this.sound('hit');
    this.hitstop = 0.04;
    if (e.hp <= 0) {
      if (e.kind > 18) {
        e.mode = 'gone';
        this.bossActive = false;
        defeatBoss(s, e.kind);
        this.shots.forEach((p) => (p.on = false));
        this.fx('gold', e.x, e.y - e.h * 0.5);
        this.sound('gain');
        this.dialogue(
          e.kind === 21 ? 'El último recuerdo' : bosses[e.kind - 19].name,
          e.kind === 21
            ? 'Las cadenas caen. Donde estuvieron sus alas queda un corazón que aún recuerda cómo volar.'
            : e.kind === 20
              ? 'Las celdas se abren. GÉNESIS despierta una segunda ranura de transformación.'
              : 'Su juramento se extingue. Obtienes el Corazón del Mártir y se abre el atajo hacia el bosque.'
        );
      } else {
        e.mode = 'ko';
        e.koStrike = strike;
        e.t = 5.5 * (trait(s, 10) ? 1.05 : 1) + (worn(s, 7) ? 2 : 0);
        e.vx = dir * 40;
        this.sound('ko');
        if (!s.dead.length && !s.known.length)
          this.emit(
            'hint',
            'Ataca para ejecutar o pulsa posesión para tomar el cuerpo.'
          );
      }
      return true;
    }
    if (move === 'web' || move === 'root') e.root = 1.5;
    if (
      e.kind < 19 &&
      ((e.kind !== 17 && e.kind !== 18) ||
        heavy(move) ||
        this.combo === 3 ||
        move === 'cry')
    ) {
      e.mode = 'hurt';
      e.t = move === 'cry' ? 0.62 : 0.21;
    }
    return true;
  }
  hitPlayer(damage: number, dir: number, move: Move) {
    if (this.death) return false;
    if (this.iframes > 0) {
      if (this.dodge > 0.03 && this.s.grades[1]) this.counter = 1;
      return false;
    }
    if (
      this.guard > 0 &&
      (this.p.facing === -dir || this.s.form?.kind === 11)
    ) {
      this.fx('guard', this.p.x, this.p.y - 24);
      this.guard = 0;
      this.melee(
        'shield',
        this.p,
        this.s.form ? beast(this.s.form.kind).damage : 10,
        true
      );
      return false;
    }
    const s = this.s;
    damage = Math.round(
      damage *
        (worn(s, 5) ? 1.2 : 1) *
        (trait(s, projectile(move) ? 17 : 8) ? 0.95 : 1)
    );
    this.iframes = 0.92;
    this.hurt = 0.25;
    this.p.vx = dir * 116 * (trait(s, 7) ? 0.95 : 1);
    this.motion = 0.13;
    if (move === 'web' || move === 'root') this.root = 0.68;
    this.fx('hurt', this.p.x, this.p.y - 22, dir);
    this.sound('hurt');
    if (s.form) {
      s.form.hp = Math.max(0, s.form.hp - damage);
      if (!s.form.hp) this.release(true);
    } else {
      s.hp = Math.max(0, s.hp - damage);
      if (!s.hp) {
        this.death = true;
        this.blocked = true;
        this.emit('death');
        this.sound('death');
      }
    }
    return true;
  }
  updateEnemies(dt: number) {
    let attacking = this.enemies.filter(
      (e) => e.mode === 'wind' || e.mode === 'active'
    ).length;
    for (const e of this.enemies) {
      if (e.mode === 'gone') continue;
      e.age += dt;
      e.t -= dt;
      e.root = Math.max(0, e.root - dt);
      e.flash = Math.max(0, e.flash - dt);
      const boss = e.kind > 18,
        dx = this.p.x - e.x,
        dist = Math.abs(dx),
        b = boss ? null : beast(e.kind);
      if (e.mode === 'ko') {
        e.vx = approach(e.vx, 0, 390 * dt);
        physics(e, dt, this.r, this.activeTime);
        if (e.t <= 0) {
          e.hp = Math.max(1, Math.ceil(e.max * 0.4));
          e.mode = 'recover';
          e.t = 0.7;
          this.fx('dust', e.x, e.y);
        }
        continue;
      }
      if (e.hanging) {
        if (dist > 165 && e.hp === e.max) {
          e.x = e.homeX + Math.sin(e.age * 0.8) * 3;
          e.y = e.homeY - 76 + Math.sin(e.age * 1.4) * 3;
          e.ground = false;
          continue;
        }
        e.hanging = false;
        e.vy = 48;
        e.mode = 'wind';
        e.t = 0.3;
        e.move = 'web';
        e.facing = dx >= 0 ? 1 : -1;
      }
      const groundBefore = e.ground;
      if (boss && dist < 310 && !this.bossActive) {
        this.bossActive = true;
        this.emit(
          'hint',
          e.kind === 21
            ? '«Hasta Dios ha olvidado nuestros nombres».'
            : bosses[e.kind - 19].name
        );
      }
      if (e.kind === 21) {
        const phase = e.hp / e.max > 0.65 ? 1 : e.hp / e.max > 0.3 ? 2 : 3;
        if (phase !== e.phase) {
          e.phase = phase;
          e.mode = 'recover';
          e.t = 1.05;
          this.fx('gold', e.x, e.y - 65);
          this.emit(
            'hint',
            phase === 2 ? 'Las alas del olvido' : 'El último recuerdo'
          );
        }
      }
      if (e.mode === 'wind' && e.t <= 0) {
        e.mode = 'active';
        e.t = e.move === 'rush' ? 0.4 : e.move === 'double' ? 0.32 : 0.22;
        e.struck = false;
        this.perform(
          e.move,
          e,
          b?.enemyDamage ?? bosses[e.kind - 19].damage,
          false,
          e
        );
        if (e.kind === 3 && e.move === 'rush') e.vy = -158;
      } else if (e.mode === 'active') {
        if (
          !e.struck &&
          (e.move === 'rush' ||
            (e.move === 'double' && e.t < 0.12) ||
            (e.move === 'dive' && e.ground))
        ) {
          if (Math.abs(dx) < reach(e.move) + 12) {
            this.melee(
              e.move,
              e,
              b?.enemyDamage ?? bosses[e.kind - 19].damage,
              false,
              e
            );
            e.struck = true;
          }
        }
        if (e.t <= 0) {
          e.mode = 'recover';
          e.t = boss ? (e.phase === 3 ? 0.63 : 0.85) : 0.65;
          e.vx *= 0.28;
        }
      } else if (['guard', 'hurt', 'recover'].includes(e.mode)) {
        e.vx = approach(e.vx, 0, 390 * dt);
        if (e.t <= 0) {
          e.mode = 'chase';
          e.t = 0.19;
          if (e.move === 'guard') e.cycle = 1;
        }
      } else if (e.mode !== 'wind') {
        const detect = boss
          ? this.bossActive
          : dist < 278 || (e.mode === 'chase' && dist < 365);
        e.mode = detect ? 'chase' : 'patrol';
        e.facing = detect ? (dx >= 0 ? 1 : -1) : e.facing;
        const pat =
          b?.pattern ??
          bosses[e.kind - 19].patterns[
            Math.min(e.phase - 1, bosses[e.kind - 19].patterns.length - 1)
          ];
        const move = pat[e.cycle % pat.length] as Move;
        const far =
          projectile(move) ||
          ['root', 'dive', 'rush', 'quake', 'blink'].includes(move);
        const desired = ranged(e.kind)
          ? 132
          : e.kind === 7
            ? 73
            : e.kind === 17
              ? 52
              : 38;
        const speed = b
          ? b.speed * (e.kind === 3 ? 78 : 48)
          : e.phase === 3
            ? 83
            : 60;
        let walk = detect
          ? dist > desired
            ? e.facing
            : ranged(e.kind) && dist < 78
              ? -e.facing
              : 0
          : Math.sign(e.homeX + Math.sin(e.age * 0.63) * 34 - e.x) * 0.3;
        if (!detect && [7, 16, 17, 18].includes(e.kind)) walk = 0;
        if (e.root > 0) walk = 0;
        e.vx = approach(e.vx, walk * speed, dt * 340);
        if (
          detect &&
          e.t <= 0 &&
          dist < (guardMove(move) ? 135 : far ? 245 : reach(move) + 20) &&
          Math.abs(this.p.y - e.y) < (far ? 155 : 90) &&
          attacking < (boss ? 1 : 2) &&
          e.root <= 0
        ) {
          e.mode = 'wind';
          e.move = move;
          e.cycle++;
          e.t = windup(move) * (boss ? 1.28 : 1);
          e.vx = 0;
          attacking++;
          if (
            e.kind === 21 &&
            e.phase >= 2 &&
            ['dive', 'feather', 'volley'].includes(move)
          ) {
            e.vy = -274;
            e.dive = true;
          }
          if (move === 'cry') this.sound('cry');
          if (move === 'chain' || move === 'pull') this.sound('chain');
        } else if (
          e.ground &&
          detect &&
          this.p.y < e.y - 40 &&
          dist < 135 &&
          !floating(e.kind) &&
          [3, 4, 5, 16, 19, 21].includes(e.kind)
        )
          e.vy = -265;
      }
      if (
        e.mode === 'wind' &&
        e.kind === 21 &&
        e.phase >= 2 &&
        e.dive &&
        e.vy > -100
      ) {
        e.vy = -190;
        e.dive = false;
        this.fx('wings', e.x, e.y - 40);
      }
      if (floating(e.kind) && !['hurt', 'ko'].includes(e.mode)) {
        e.x = clamp(e.x + e.vx * dt, 20, this.r.width - 20);
        e.y = approach(
          e.y,
          Math.min(e.homeY - 14, this.p.y - 8) + Math.sin(e.age * 2) * 10,
          dt * 68
        );
        e.ground = false;
      } else {
        if (e.ground && e.mode === 'chase' && e.vx) {
          const next = e.x + Math.sign(e.vx) * (e.w * 0.4 + 8);
          if (
            !this.r.platforms.some(
              (p) => next >= p.x && next <= p.x + p.w && Math.abs(p.y - e.y) < 7
            ) &&
            this.p.y <= e.y + 10
          ) {
            if ([3, 4, 15, 16].includes(e.kind)) e.vy = -210;
            else e.vx = 0;
          }
        }
        physics(e, dt, this.r, this.activeTime);
        if (e.y > this.r.height + 70) {
          e.x = e.homeX;
          e.y = e.homeY;
          e.vy = 0;
        }
        if (!groundBefore && e.ground && e.dive) {
          e.dive = false;
          this.perform('quake', e, b?.enemyDamage ?? 19, false, e);
        }
      }
    }
  }
  updateShots(dt: number) {
    for (const k of this.shots) {
      if (!k.on) continue;
      k.time -= dt;
      k.delay -= dt;
      if (k.delay > 0) continue;
      k.vy += k.gravity * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (
        k.time < 0 ||
        k.x < 0 ||
        k.x > this.r.width ||
        k.y > this.r.height + 40
      ) {
        k.on = false;
        continue;
      }
      if (k.y >= this.r.floor - 2 && k.gravity) {
        k.on = false;
        if (k.move === 'earth')
          this.shoot(
            'root',
            k.x,
            this.r.floor - 6,
            1,
            k.damage * 0.65,
            k.good,
            0,
            0.18,
            k.strike
          );
        if (k.move === 'rubble')
          for (const d of [-1, 1])
            this.shoot(
              'quake',
              k.x,
              this.r.floor - 6,
              d,
              k.damage * 0.62,
              k.good,
              0,
              0,
              k.strike
            );
        continue;
      }
      const hits = (b: Body) =>
        Math.abs(k.x - b.x) < b.w * 0.5 + k.size &&
        k.y > b.y - b.h - k.size &&
        k.y < b.y + k.size;
      if (k.good) {
        const e = this.enemies.find((e) => e.mode !== 'gone' && hits(e));
        if (e) {
          this.hitEnemy(e, k.damage, k.move, Math.sign(k.vx) || 1, k.strike);
          k.on = false;
        }
      } else if (hits(this.p)) {
        this.hitPlayer(k.damage, Math.sign(k.vx) || 1, k.move);
        k.on = false;
      }
    }
  }
  tick(dt: number, input: Input) {
    if (this.blocked || this.death) return;
    this.time += dt;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    this.activeTime += dt;
    const s = this.s,
      p = this.p;
    const timed = [
      'iframes',
      'dodge',
      'dodgeCD',
      'root',
      'wing',
      'attackCD',
      'comboTimer',
      'specialCD',
      'guard',
      'counter',
      'motion',
      'hurt',
      'entryLock',
      'transformFX',
    ] as const;
    for (const k of timed) this[k] = Math.max(0, this[k] - dt);
    const prior = s.form?.kind,
      source = s.form?.source;
    const soul = tickSoul(s, dt);
    if (soul) {
      this.genesis();
      this.emit('hint', source ? soul + ' · ' + beast(prior!).name : soul);
      if (source)
        this.fx('reward', p.x, p.y - 52, 1, undefined, beast(prior!).blood);
    }
    for (let i = 0; i < s.slots; i++)
      if (input.tap(('slot' + (i + 1)) as Action)) s.slot = i;
    if (input.tap('possess')) this.useSoul();
    if (input.tap('transform')) {
      const selected = beast(s.equipped[s.slot]);
      if (!s.form && selected && !fitsBody(this.r, p.x, p.y, selected.bodyWidth, selected.height))
        this.emit('hint', 'El cuerpo necesita más espacio.');
      else if (transform(s)) this.genesis();
      else
        this.emit(
          'hint',
          !s.equipped[s.slot]
            ? 'Asimila una especie para obtener tu primera forma.'
            : s.form
              ? 'Ya controlas un cuerpo.'
              : 'La esencia aún se recupera.'
        );
    }
    if (input.tap('cancel') && s.form) this.release();
    const b = s.form ? beast(s.form.kind) : null;
    const height = b?.height ?? 46, width = b?.bodyWidth ?? 19;
    if (p.h !== height || p.w !== width) {
      p.h = height;
      p.w = width;
      clearBody(p, this.r);
    }
    const axis = Number(input.held('right')) - Number(input.held('left'));
    if (axis && this.dodge <= 0 && this.attack <= 0) p.facing = axis;
    if (input.tap('dodge') && this.dodgeCD <= 0 && this.root <= 0) {
      this.dodge = 0.23;
      this.iframes = Math.max(this.iframes, 0.17);
      this.dodgeCD = s.grades[2] >= 2 ? 0.51 : 0.72;
      this.sound('dodge');
      this.fx('dust', p.x, p.y);
    }
    const speed = 152 * (b?.speed ?? 1) * (trait(s, 3) ? 1.05 : 1);
    if (this.dodge > 0) p.vx = p.facing * 310 * (trait(s, 4) ? 1.08 : 1);
    else if (this.motion <= 0)
      p.vx = approach(
        p.vx,
        this.root > 0 ? 0 : axis * speed * (this.attack > 0 ? 0.6 : 1),
        (p.ground ? 960 : worn(s, 6) ? 850 : 550) * dt
      );
    this.coyote = p.ground ? 0.085 : Math.max(0, this.coyote - dt);
    if (p.ground) {
      this.airJump = false;
      this.hover = 0.34;
    }
    this.buffer = input.tap('jump') ? 0.12 : Math.max(0, this.buffer - dt);
    if (
      this.buffer > 0 &&
      this.root <= 0 &&
      (this.coyote > 0 || (s.wings && !this.airJump))
    ) {
      const second = this.coyote <= 0;
      p.vy = second ? -355 : -365;
      p.ground = false;
      this.coyote = 0;
      this.buffer = 0;
      this.sound(second ? 'wings' : 'jump');
      if (second) {
        this.airJump = true;
        this.wing = 0.32;
        this.fx('wings', p.x, p.y - 18);
        if (s.grades[4])
          for (const dir of [-1, 1])
            this.shoot('feather', p.x, p.y - 24, dir, 16, true);
      }
    }
    if (input.released('jump') && p.vy < -145) p.vy = -145;
    if (b?.id === 2 && input.held('jump') && p.vy > 0 && this.hover > 0) {
      this.hover -= dt;
      p.vy = Math.min(32, p.vy);
    }
    const wasGround = p.ground;
    physics(p, dt, this.r, this.activeTime);
    if (p.ground) {
      if (!wasGround) {
        this.fx('dust', p.x, p.y);
        if (b?.id === 16 && this.playerDive) {
          this.playerDive = false;
          this.perform('quake', p, b.damage, true);
          for (const dir of [-1, 1])
            this.shoot('stone', p.x, p.y - 11, dir, b.damage * 0.65, true);
        }
      }
      const safe = this.r.platforms.find(
        (q) => q.solid && p.x > q.x + 18 && p.x < q.x + q.w - 18 && p.y === q.y
      );
      if (safe) {
        this.lastSafe = p.x;
        this.lastSafeY = p.y;
      }
      if (Math.abs(p.vx) > 55) {
        this.stepClock -= dt;
        if (this.stepClock <= 0) {
          this.sound('step');
          this.stepClock = 0.3;
        }
      }
    }
    if (p.y > this.r.height + 52) {
      p.x = this.lastSafe;
      p.y = this.lastSafeY;
      clearBody(p, this.r);
      p.vx = p.vy = 0;
      this.iframes = 0;
      this.hitPlayer(12, 0, 'fist');
    }
    for (const x of this.r.hazards)
      if (Math.abs(x - p.x) < 14 && p.y > this.r.floor - 8)
        this.hitPlayer(10, -p.facing, 'earth');
    if (this.death) return;
    if (input.tap('attack')) {
      this.charge = 0;
      this.charging = true;
      this.attackStart(false);
    }
    if (this.charging && input.held('attack')) this.charge += dt;
    if (input.released('attack')) {
      if (this.charge >= 0.48 && ((!b && s.grades[0] >= 2) || b?.id === 9))
        this.attackStart(false, true);
      this.charging = false;
      this.charge = 0;
    }
    if (input.tap('special')) {
      if (b || s.grades[0] < 2) this.attackStart(true);
      else {
        this.charging = true;
        this.charge = 0;
      }
    }
    if (this.charging && input.held('special')) this.charge += dt;
    if (this.charging && input.released('special')) {
      if (this.charge >= 0.48) this.attackStart(false, true);
      this.charging = false;
      this.charge = 0;
    }
    if (this.attack > 0) {
      this.attack = Math.max(0, this.attack - dt);
      if (this.pending && this.attack <= this.pending.at) {
        const a = this.pending;
        this.perform(a.move, p, a.amount, true);
        if (a.move === 'double' && !a.extra) {
          a.at = 0.035;
          a.extra = true;
        } else this.pending = null;
      }
    }
    if (input.tap('interact')) {
      this.interact();
      if (this.blocked) return;
    }
    this.updateEnemies(dt);
    if (this.blocked) return;
    this.updateShots(dt);
    if (!this.blocked && this.entryLock <= 0 && axis) {
      const d = this.r.doors.find(
        (d) =>
          (d.edge === 'left' && axis < 0 && p.x < Math.max(18, p.w / 2 + 3)) ||
          (d.edge === 'right' &&
            axis > 0 &&
            p.x > this.r.width - Math.max(18, p.w / 2 + 3))
      );
      if (d && Math.abs(p.y - d.y) < 65) {
        if (!this.travel(d)) {
          p.x = d.edge === 'left' ? 28 : this.r.width - 28;
          this.entryLock = 0.7;
        }
      }
    }
    this.sync();
  }
}
