import test from 'node:test';
import { Simulation } from '../src/core/simulation';
import assert from 'node:assert/strict';
import {
  fresh,
  possess,
  eliminate,
  leaveForm,
  humanDamage,
  maxHP,
  transform,
  manualSave,
  loadSave,
  tickSoul,
  defeatBoss,
  absorbHeart,
  advanceQuest,
  claim,
  equipRelic,
  buy,
  gateOpen,
} from '../src/core/state';
import { rooms, population } from '../src/data/world';
import { species, beast } from '../src/data/bestiary';
import { techniques } from '../src/data/items';
import { input, setup, run, MemoryStore, dt } from './helpers';
import { physics } from '../src/core/physics';
test('Inicio humano: 100 PV, daño 10, una ranura y ningún corazón', () => {
  const s = fresh();
  assert.deepEqual(
    [s.hp, humanDamage(s), s.slots, s.wings, s.blood, s.worn.length],
    [100, 10, 1, false, 0, 0]
  );
});
test('Un segundo impulso en el aire exige las alas y se repone al aterrizar', () => {
  const w = setup(1);
  run(w, 0.08);
  run(w, 0.18, ['jump']);
  const v = w.p.vy;
  w.tick(dt, input(['jump'], ['jump']));
  assert.ok(w.p.vy > v);
  w.s.wings = true;
  w.tick(dt, input(['jump'], ['jump']));
  assert.ok(w.p.vy < -320);
  assert.ok(w.wing > 0);
  const second = w.p.vy;
  w.tick(dt, input(['jump'], ['jump']));
  assert.ok(w.p.vy > second);
  run(w, 1.2);
  assert.equal(w.wing, 0);
  assert.equal(w.p.ground, true);
  assert.equal(w.airJump, false);
});
test('Salto variable, coyote time y salto anticipado', () => {
  const w = setup(1);
  run(w, 0.03);
  w.tick(dt, input(['jump'], ['jump']));
  w.tick(dt, input([], [], ['jump']));
  assert.ok(w.p.vy > -146);
  w.p.ground = false;
  w.coyote = 0.04;
  w.tick(dt, input(['jump'], ['jump']));
  assert.ok(w.p.vy < -340);
  w.p.y = w.r.floor - 1;
  w.p.vy = 150;
  w.p.ground = false;
  w.coyote = 0;
  w.tick(dt, input(['jump'], ['jump']));
  w.tick(dt, input(['jump']));
  assert.ok(w.p.vy < -340);
});
test('Combo humano 10/10/15 con ventanas activas separadas', () => {
  const w = setup(1);
  const e = w.newEnemy('objetivo', 18, 140, w.r.floor);
  w.enemies = [e];
  for (const hp of [90, 80, 65]) {
    w.tick(dt, input(['attack'], ['attack']));
    assert.notEqual(e.hp, hp);
    run(w, 0.34);
    assert.equal(e.hp, hp);
    e.x = 140;
    e.mode = 'recover';
    e.t = 2;
  }
});
test('Daño cero → noqueo, recuperación parcial y ejecución definitiva', () => {
  const w = setup(),
    e = w.enemies[0];
  assert.equal(possess(w.s, e.kind, e.uid, false), false);
  w.hitEnemy(e, e.max, 'claw', 1);
  assert.equal(e.mode, 'ko');
  assert.equal(w.s.dead.length, 0);
  run(w, 6);
  assert.ok(e.hp > 0);
  w.hitEnemy(e, e.hp, 'claw', 1);
  w.hitEnemy(e, 10, 'claw', 1);
  assert.equal(e.mode, 'gone');
  const blood = w.s.blood;
  w.hitEnemy(e, 40, 'claw', 1);
  assert.equal(w.s.blood, blood);
  w.enter(4, 90, rooms[4].floor);
  w.enter(3, 90, rooms[3].floor);
  assert.ok(!w.enemies.some((x) => x.uid === e.uid));
});
test('Las 18 posesiones transfieren dimensiones, movilidad, ataque y esencia', () => {
  for (const b of species) {
    const w = setup(1),
      e = w.newEnemy('test-' + b.id, b.id, 130, w.r.floor);
    w.enemies = [e];
    w.p.x = 110;
    w.hitEnemy(e, 999, 'claw', 1);
    w.useSoul();
    assert.equal(w.s.form?.kind, b.id);
    run(w, 0.23, ['right']);
    assert.equal(w.p.h, b.height);
    assert.equal(w.p.w, b.bodyWidth);
    assert.ok(w.p.vx > 0);
    w.attackStart(true);
    run(w, 0.44);
    assert.ok(
      w.events.some((e) => ['slash', 'guard', 'sound'].includes(e.type))
    );
    run(w, 6.6);
    assert.ok(w.s.known.includes(b.id));
    assert.equal(w.s.form, null);
    assert.ok(w.s.dead.includes(e.uid));
  }
});
test('La segunda asimilación concede sangre una vez y no duplica rasgos', () => {
  const s = fresh();
  s.genesis = true;
  for (const uid of ['a', 'b']) {
    assert.ok(possess(s, 1, uid, true));
    leaveForm(s, true);
  }
  assert.deepEqual(s.known, [1]);
  assert.equal(humanDamage(s), 10.5);
  assert.equal(s.blood, 56);
  assert.equal(eliminate(s, 'a', 1, true), false);
});
test('Destrucción del huésped, cancelación y vida humana independiente', () => {
  const w = setup(),
    e = w.enemies[0];
  w.s.hp = 43;
  w.hitEnemy(e, 40, 'bite', 1);
  w.p.x = e.x;
  w.useSoul();
  w.iframes = 0;
  w.hitPlayer(99, 1, 'fist');
  assert.equal(w.s.hp, 43);
  assert.equal(w.s.form, null);
  assert.deepEqual(w.s.known, []);
  assert.deepEqual(w.s.dead, []);
  assert.ok(w.enemies.some((a) => a.uid === e.uid && a.mode !== 'gone'));
});
test('Duración y cooldown individuales, archivo conservado al cambiar ranura', () => {
  const s = fresh();
  s.genesis = true;
  s.known = [1, 3];
  s.equipped[0] = 1;
  s.hp = 42;
  assert.ok(transform(s));
  assert.equal(s.form!.time, 30);
  s.form!.hp = 1;
  tickSoul(s, 31);
  assert.equal(s.form, null);
  assert.equal(s.cool[1], 25);
  assert.equal(transform(s), false);
  s.equipped[0] = 3;
  assert.ok(transform(s));
  leaveForm(s);
  assert.deepEqual(s.known, [1, 3]);
  assert.equal(s.hp, 42);
  tickSoul(s, 31);
  assert.ok(transform(s));
});
test('Coloso: tres puñetazos básicos noquean a otro coloso', () => {
  const w = setup(1),
    e = w.newEnemy('otro', 18, 130, w.r.floor);
  for (let i = 0; i < 3; i++) w.hitEnemy(e, beast(18).damage, 'fist', 1);
  assert.equal(e.mode, 'ko');
});
test('Esquiva con invulnerabilidad limitada y guardia frontal', () => {
  const w = setup(1);
  run(w, 0.05, ['dodge']);
  assert.equal(w.hitPlayer(15, 1, 'sword'), false);
  run(w, 0.25);
  assert.ok(w.hitPlayer(15, 1, 'sword'));
  assert.equal(w.s.hp, 85);
  w.iframes = 0;
  w.guard = 1;
  w.p.facing = -1;
  assert.equal(w.hitPlayer(22, 1, 'sword'), false);
  w.guard = 1;
  assert.equal(w.hitPlayer(22, -1, 'sword'), true);
});
test('Guardia del caballero, rotura del finalizador y control por red', () => {
  const w = setup(1),
    e = w.newEnemy('c', 8, 140, w.r.floor);
  e.mode = 'guard';
  e.facing = -1;
  assert.equal(w.hitEnemy(e, 10, 'sword', 1), false);
  w.combo = 3;
  w.s.grades[0] = 1;
  assert.ok(w.hitEnemy(e, 15, 'sword', 1));
  assert.equal(e.hp, 35);
  w.hitEnemy(e, 10, 'web', 1);
  assert.ok(e.root > 0);
});
test('Reposo en santuario y adquisiciones no escriben progreso', () => {
  const st = new MemoryStore(),
    s = fresh();
  s.blood = 1500;
  eliminate(s, 'a', 3, true);
  s.hp = maxHP(s);
  buy(s, 0);
  claim(s, 'relic', 0);
  claim(s, 'fragment', 0);
  defeatBoss(s, 19);
  assert.equal(st.writes, 0);
  assert.equal(manualSave(s, st, true), false);
  assert.equal(loadSave(st), null);
});
test('El guardado manual restaura una instantánea completa e independiente', () => {
  const w = setup(1),
    s = w.s,
    st = new MemoryStore();
  s.x = 365;
  s.blood = 2500;
  s.hp = 71;
  advanceQuest(s, 2, false);
  s.cool[3] = 4;
  assert.ok(manualSave(s, st, true));
  const original = loadSave(st)!;
  eliminate(s, '3-0', 1, true);
  buy(s, 0);
  claim(s, 'relic', 1);
  claim(s, 'fragment', 0);
  defeatBoss(s, 20);
  advanceQuest(s, 2, true);
  advanceQuest(s, 2, false);
  possess(s, 2, '4-1', true);
  leaveForm(s, true);
  s.doors.push('riddle');
  s.markers.push(3);
  s.seen.push(3);
  s.hp = 0;
  assert.equal(st.writes, 1);
  assert.deepEqual(loadSave(st), original);
  assert.equal(original.blood, 2500);
  assert.equal(original.hp, 71);
  assert.deepEqual(original.dead, []);
  assert.deepEqual(original.grades, [0, 0, 0, 0, 0]);
  assert.deepEqual(original.known, []);
  assert.equal(original.quests[2], 1);
  assert.deepEqual(original.bosses, []);
  assert.equal(original.slots, 1);
});
test('Un santuario exige interacción explícita y proximidad física', () => {
  const w = setup(1),
    st = new MemoryStore();
  w.s.x = 365;
  assert.equal(manualSave(w.s, st, false), false);
  assert.ok(manualSave(w.s, st, true));
  w.s.x = 33;
  assert.equal(manualSave(w.s, st, true), false);
  assert.equal(st.writes, 1);
});
test('Las cuatro misiones admiten descubrimiento previo sin duplicar recompensa', () => {
  const s = fresh();
  for (let i = 0; i < 4; i++) {
    if (i % 2) advanceQuest(s, i, false);
    assert.ok(advanceQuest(s, i, true));
    assert.ok(advanceQuest(s, i, false));
    assert.equal(s.quests[i], 3);
    assert.equal(advanceQuest(s, i, false), false);
  }
  assert.equal(s.blood, 400);
  assert.deepEqual(s.relics, [8]);
  assert.deepEqual(s.fragments, [4]);
  assert.ok(gateOpen(s, 'quest2'));
});
test('Diez reliquias y seis fragmentos únicos, capacidad espiritual y límites al retirar', () => {
  const s = fresh();
  for (let i = 0; i < 10; i++) {
    assert.ok(claim(s, 'relic', i));
    assert.equal(claim(s, 'relic', i), false);
  }
  for (let i = 0; i < 6; i++) {
    assert.ok(claim(s, 'fragment', i));
    assert.equal(claim(s, 'fragment', i), false);
  }
  assert.equal(maxHP(s), 124);
  assert.ok(equipRelic(s, 0));
  assert.equal(maxHP(s), 149);
  assert.ok(equipRelic(s, 5));
  assert.equal(equipRelic(s, 2), false);
  s.hp = 149;
  assert.ok(equipRelic(s, 0));
  assert.equal(s.hp, 124);
  assert.ok(Math.abs(humanDamage(s) - 16.2) < 1e-9);
});
test('Templado cobra una vez y respeta requisitos narrativos', () => {
  const s = fresh();
  assert.equal(buy(s, 0), false);
  s.blood = 5000;
  assert.ok(buy(s, 0));
  assert.ok(buy(s, 0));
  assert.equal(buy(s, 0), false);
  assert.equal(s.blood, 3750);
  defeatBoss(s, 20);
  assert.ok(buy(s, 0));
  assert.equal(buy(s, 4), false);
  s.wings = true;
  assert.ok(buy(s, 4));
});
test('Minijefes otorgan sus recompensas una sola vez y no son asimilables', () => {
  const w = setup(26),
    j = w.enemies[0];
  w.hitEnemy(j, 999, 'fist', 1);
  assert.ok(w.s.relics.includes(0));
  assert.ok(w.s.doors.includes('lever-ash'));
  assert.equal(defeatBoss(w.s, 19), false);
  w.enter(50, 120, rooms[50].floor);
  w.hitEnemy(w.enemies[0], 999, 'claw', 1);
  assert.equal(w.s.slots, 2);
  assert.equal(possess(w.s, 20, 'boss20', true), false);
});
test('Aporion cambia patrones en tres fases y el corazón desbloquea las alas', () => {
  const w = setup(64),
    e = w.enemies[0];
  w.p.x = e.x - 120;
  for (const [hp, phase] of [
    [600, 1],
    [375, 2],
    [172, 3],
  ]) {
    e.hp = hp;
    w.updateEnemies(0.01);
    assert.equal(e.phase, phase);
  }
  w.hitEnemy(e, 700, 'fist', 1);
  assert.equal(w.s.wings, false);
  w.p.x = rooms[64].features[0].x;
  w.blocked = false;
  w.interact();
  assert.equal(w.s.wings, true);
  assert.equal(absorbHeart(w.s), false);
});
test('Un atajo se abre desde el lado opuesto y se conserva al regresar', () => {
  const w = setup(18);
  const d = w.r.doors.find((d) => d.to === 34)!;
  assert.equal(w.travel(d), false);
  w.enter(34, 745, rooms[34].floor);
  assert.ok(w.travel(w.r.doors.find((d) => d.to === 18)!));
  assert.ok(w.s.doors.includes('lever-village'));
  assert.ok(w.travel(d));
  assert.equal(w.r.id, 34);
});
test('Muros rompibles y acertijo solo revelan su contenido al resolverlos', () => {
  const w = setup(30);
  w.p.x = 390;
  w.p.facing = 1;
  w.melee('sword', w.p, 10, true);
  assert.ok(w.s.doors.includes('wall-osario'));
  w.enter(38, 260, rooms[38].floor - 45);
  w.interact();
  assert.equal(w.s.riddle, 0);
  for (const id of [2, 0, 1]) {
    const f = w.r.features.find((f) => f.k === 'book' && f.id === id)!;
    w.p.x = f.x;
    w.p.y = f.y;
    w.interact();
  }
  assert.ok(w.s.doors.includes('riddle'));
  assert.ok(gateOpen(w.s, 'riddle'));
  w.enter(15, 602, rooms[15].floor - 135);
  assert.equal(w.interactable()?.feature?.k, undefined);
  w.melee('sword', w.p, 10, true);
  assert.equal(w.interactable()?.feature?.k, 'relic');
});
test('Geografía conectada con posiciones y habitantes únicos y rutas reversibles', () => {
  assert.equal(rooms.length, 68);
  assert.equal(population.length, 160);
  assert.equal(new Set(population.map((e) => e.uid)).size, 160);
  assert.equal(new Set(population.map((e) => e.kind)).size, 18);
  const all = new Set([0]),
    q = [0];
  while (q.length) {
    for (const d of rooms[q.shift()!].doors) {
      if (!all.has(d.to)) {
        all.add(d.to);
        q.push(d.to);
      }
    }
  }
  assert.equal(all.size, 68);
  for (const r of rooms) {
    for (const d of r.doors)
      assert.ok(rooms[d.to].doors.some((q) => q.to === r.id));
    for (const e of r.enemies) assert.ok(e.x >= 0 && e.x <= r.width);
  }
  assert.equal(
    rooms.flatMap((r) => r.features).filter((f) => f.k === 'shrine').length,
    5
  );
  assert.equal(
    new Set(
      rooms
        .flatMap((r) => r.doors)
        .filter((d) => d.key?.startsWith('lever'))
        .map((d) => d.key)
    ).size,
    5
  );
});
test('Economía cerrada cubre todas las compras del capítulo', () => {
  const s = fresh();
  population.forEach((e) => eliminate(s, e.uid, e.kind, true));
  const total = s.blood;
  population.forEach((e) => eliminate(s, e.uid, e.kind, true));
  assert.equal(s.blood, total);
  for (const id of [19, 20, 21]) defeatBoss(s, id);
  for (let i = 0; i < 4; i++) {
    claim(s, 'chest', i);
    advanceQuest(s, i, true);
    advanceQuest(s, i, false);
  }
  assert.ok(
    s.blood >= techniques.flatMap((x) => x.costs).reduce((a, b) => a + b, 0)
  );
  assert.equal(s.blood, total + 350 + 570 + 900 + 600 + 400);
});
test('Colisiones de plataforma unidireccional y paredes del foso', () => {
  const r = rooms[4],
    p = {
      x: 500,
      y: r.floor - 12,
      vx: 0,
      vy: -200,
      h: 40,
      w: 20,
      ground: false,
      facing: 1,
    };
  const plat = r.platforms[1];
  p.x = plat.x + 20;
  p.y = plat.y + 8;
  physics(p, 0.05, r, 0);
  assert.ok(p.y < plat.y + 8);
  p.y = plat.y - 3;
  p.vy = 80;
  physics(p, 0.05, r, 0);
  assert.equal(p.y, plat.y);
  assert.ok(p.ground);
  p.x = 580;
  p.y = r.floor + 20;
  p.vx = 500;
  p.vy = 0;
  physics(p, 0.04, r, 0);
  assert.ok(p.x < 595);
});
test('Reutilización de proyectiles y limpieza de entidades al cambiar de habitación', () => {
  const w = setup(1);
  for (let i = 0; i < 60; i++) {
    w.shoot('arrow', 300, 150, 1, 12, true);
    w.shots[0].on = false;
  }
  assert.equal(w.shots.length, 1);
  w.shoot('arrow', 300, 150, 1, 12, true);
  w.enter(50, 110, rooms[50].floor);
  assert.equal(w.shots.filter((x) => x.on).length, 0);
  assert.equal(w.enemies.length, 1);
});
test('Guardado de un encuentro activo junto al santuario, con cuerpo y proyectiles', () => {
  const w = setup(35);
  w.p.x = 380;
  w.p.y = w.r.floor;
  w.sync();
  w.s.known = [2];
  w.s.equipped[0] = 2;
  transform(w.s);
  w.s.form!.hp = 9;
  w.enemies[0].hp = 4;
  w.enemies[0].mode = 'wind';
  w.enemies[0].t = 0.07;
  w.shoot('orb', 352, w.r.floor - 19, 1, 12, false);
  w.iframes = 0.15;
  const store = new MemoryStore();
  const encounter = w.snapshot();
  assert.ok(manualSave(w.s, store, true, encounter));
  const saved = loadSave(store)!;
  const copy = new Simulation(saved);
  assert.deepEqual(copy.snapshot(), encounter);
  assert.equal(copy.s.form?.hp, 9);
});
test('Los dos impactos de una misma orden conservan la decisión de posesión', () => {
  const w = setup(),
    e = w.enemies[0];
  w.hitEnemy(e, 22, 'claw', 1, 41);
  assert.equal(e.mode, 'ko');
  assert.equal(w.hitEnemy(e, 14, 'claw', 1, 41), false);
  assert.ok(!w.s.dead.includes(e.uid));
  w.hitEnemy(e, 10, 'claw', 1, 42);
  assert.ok(w.s.dead.includes(e.uid));
});
test('Cuerpo grande y alas limitadas respetan los accesos del mapa', () => {
  const w = setup(9);
  w.s.known = [18];
  w.s.equipped[0] = 18;
  transform(w.s);
  w.p.x = w.r.width - 26;
  run(w, 0.7, ['right']);
  assert.equal(w.r.id, 10);
  w.enter(65, 724, rooms[65].floor - 209);
  w.interact();
  assert.equal(w.r.id, 65);
});
test('Las dieciocho especies tienen repertorios diferenciados y pueden ejecutarse', () => {
  const patterns = new Set(
    species.map((b) => b.pattern.join('/') + '|' + b.special + '|' + b.basic)
  );
  assert.equal(patterns.size, 18);
  for (const b of species) {
    const w = setup(1),
      e = w.newEnemy('specimen', b.id, 145, w.r.floor);
    w.hitEnemy(e, b.hp, 'sword', 1, 1);
    w.hitEnemy(e, 10, 'sword', 1, 2);
    assert.equal(e.mode, 'gone');
    assert.equal(w.s.blood, b.blood);
  }
});
