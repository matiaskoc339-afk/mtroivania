import test from 'node:test';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { rooms } from '../src/data/world';
import { setup, dt, input } from './helpers';
import type { Simulation } from '../src/core/simulation';
import type { Action } from '../src/core/input';
import { manualSave, loadSave, restAtShrine } from '../src/core/state';
import { MemoryStore } from './helpers';

function duel(w: Simulation) {
  const boss = w.enemies.find((e) => e.kind > 18)!;
  const phases = new Set<number>();
  for (let i = 0; i < 120 * 120 && !w.death && boss.hp > 0; i++) {
    const dx = boss.x - w.p.x,
      d = Math.abs(dx),
      dir: Action = dx >= 0 ? 'right' : 'left';
    const held: Action[] = d > 31 || Math.sign(dx) !== w.p.facing ? [dir] : [],
      tap: Action[] = [];
    if (w.attackCD <= 0 && d < 61 && Math.abs(w.p.y - boss.y) < 76)
      tap.push('attack');
    const inbound = w.shots.some(
      (s) =>
        s.on &&
        !s.good &&
        Math.abs(s.x - w.p.x) < 32 &&
        (w.p.x - s.x) * s.vx >= 0 &&
        Math.abs(s.y - w.p.y + 20) < 36
    );
    if (
      w.dodgeCD <= 0 &&
      ((boss.mode === 'wind' && boss.t < 0.1 && d < 103) || inbound)
    )
      tap.push('dodge');
    if (w.p.ground && boss.y < w.p.y - 52 && d < 75) tap.push('jump');
    phases.add(boss.phase);
    w.tick(dt, input(held, tap));
    w.events.length = 0;
  }
  assert.ok(
    !w.death && boss.hp === 0,
    boss.uid + ' quedó con ' + boss.hp + ' PV, humano ' + w.s.hp
  );
  return phases;
}
for (const [room, id] of [
  [26, 19],
  [50, 20],
  [64, 21],
]) {
  test('Duelo con controles humanos sin mejoras · ' + rooms[room].name, () => {
    const w = setup(room);
    const phases = duel(w);
    assert.ok(w.s.bosses.includes(id));
    assert.deepEqual(w.s.grades, [0, 0, 0, 0, 0]);
    assert.equal(w.s.known.length, 0);
    if (id === 21) assert.deepEqual([...phases], [1, 2, 3]);
  });
}
function stepTo(
  w: Simulation,
  x: number,
  until: (w: Simulation) => boolean,
  maxSeconds: number,
  extra?: (w: Simulation, i: number, tap: Action[]) => void
) {
  for (let i = 0; i < maxSeconds / dt && !until(w); i++) {
    const dx = x - w.p.x,
      held: Action[] = Math.abs(dx) > 3 ? [dx > 0 ? 'right' : 'left'] : [],
      tap: Action[] = [];
    extra?.(w, i, tap);
    w.tick(dt, input(held, tap));
  }
  assert.ok(
    until(w),
    'Objetivo ' +
      x +
      ' en ' +
      w.r.name +
      '; x=' +
      w.p.x.toFixed(0) +
      ', y=' +
      w.p.y.toFixed(0)
  );
}
function finishLimbo(w: Simulation) {
  w.blocked = false;
  const heart = w.r.features.find((f) => f.k === 'boss')!;
  stepTo(w, heart.x, (w) => Math.abs(w.p.x - heart.x) < 38, 6);
  w.tick(dt, input([], ['interact']));
  assert.ok(w.s.wings);
  w.blocked = false;
  stepTo(w, w.r.width, (w) => w.r.id === 65, 10);
  const floor = w.r.floor;
  stepTo(
    w,
    238,
    (w) => w.p.ground && w.p.y === floor - 46,
    4,
    (w, i, t) => {
      if (w.p.x > 151 && w.p.ground && w.p.y === floor) t.push('jump');
    }
  );
  stepTo(w, 334, (w) => Math.abs(w.p.x - 334) < 3, 3);
  let jumps = 0;
  stepTo(
    w,
    483,
    (w) => w.p.ground && w.p.y === floor - 173,
    5,
    (w, i, t) => {
      if ((jumps === 0 && w.p.ground) || (jumps === 1 && w.p.vy >= -40)) {
        t.push('jump');
        jumps++;
      }
    }
  );
  assert.equal(jumps, 2);
  stepTo(
    w,
    700,
    (w) => w.p.ground && w.p.y === floor - 209,
    6,
    (w, i, t) => {
      if (w.p.ground && w.p.x > 550) t.push('jump');
    }
  );
  stepTo(w, 724, (w) => Math.abs(w.p.x - 724) < 12, 4);
  w.tick(dt, input([], ['interact']));
  assert.equal(w.r.id, 66);
  const store = new MemoryStore();
  stepTo(w, 352, (w) => Math.abs(w.p.x - 352) < 10, 5);
  w.tick(dt, input([], ['interact']));
  assert.ok(manualSave(w.s, store, w.blocked));
  assert.equal(loadSave(store)?.wings, true);
  w.blocked = false;
  stepTo(w, w.r.width, (w) => w.r.id === 67, 8);
  stepTo(w, 681, (w) => Math.abs(w.p.x - 681) < 18, 8);
  w.tick(dt, input([], ['interact']));
  assert.ok(w.s.completed);
  if (process.env.LIMBO_END_FIXTURE && w.s.seen.includes(26)) {
    w.sync();
    writeFileSync(process.env.LIMBO_END_FIXTURE, JSON.stringify(w.s));
  }
  assert.equal(store.writes, 1);
  w.blocked = false;
  stepTo(w, 0, (w) => w.r.id === 66, 10);
  stepTo(w, 352, (w) => Math.abs(w.p.x - 352) < 14, 6);
  w.tick(dt, input([], ['interact']));
  assert.ok(manualSave(w.s, store, w.blocked, w.snapshot()));
  assert.ok(loadSave(store)?.completed);
  w.blocked = false;
  stepTo(w, 0, (w) => w.r.id === 65, 10);
  assert.ok(w.s.wings);
}
test('Desafío de alas, guardado final, puerta y regreso por la misma ruta', () => {
  const w = setup(64);
  duel(w);
  finishLimbo(w);
});
test('Ruta principal continua, desde el muelle hasta la Puerta de Lujuria', () => {
  const w = setup(0);
  w.s.genesis = false;
  w.p.x = 100;
  const route = [
    0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 22, 23, 24, 25, 26, 27, 28, 29, 30,
    31, 34, 35, 41, 42, 43, 44, 45, 46, 47, 49, 50, 51, 35, 51, 52, 53, 55, 56,
    57, 58, 60, 61, 62, 63, 62, 64,
  ];
  for (let leg = 0; leg < route.length; leg++) {
    const id = route[leg];
    assert.equal(w.r.id, id);
    if (id === 0) {
      stepTo(w, 270, (w) => Math.abs(w.p.x - 270) < 24, 4);
      w.tick(dt, input([], ['interact']));
      assert.ok(w.s.genesis);
      w.blocked = false;
    }
    if ([1, 35, 63].includes(id)) {
      const altar = w.r.features.find((f) => f.k === 'shrine')!;
      stepTo(w, altar.x, (w) => Math.abs(w.p.x - altar.x) < 28, 10);
      w.tick(dt, input([], ['interact']));
      assert.ok(w.blocked);
      assert.ok(restAtShrine(w.s));
      w.blocked = false;
    }
    if ([26, 50, 64].includes(id)) {
      duel(w);
      w.blocked = false;
      if (id === 64) break;
    }
    const door = w.r.doors.find((d) => d.to === route[leg + 1])!;
    const elevated: Record<number, number[]> = {
      2: [250, 378, 510],
      23: [152, 307, 459, 609, 421, 251],
      42: [207, 363, 540, 722],
      55: [180, 369, 567, 699],
    };
    const tops = w.r.platforms.filter((p) => p.y < w.r.floor && !p.lift);
    const waypoints = elevated[id] ?? [];
    for (let stage = 0; stage < waypoints.length; stage++) {
      const target = tops[stage],
        cx = waypoints[stage];
      for (
        let j = 0;
        j < 1600 &&
        !(
          w.p.ground &&
          w.p.y === target.y &&
          w.p.x >= target.x - 5 &&
          w.p.x <= target.x + target.w + 5
        );
        j++
      ) {
        const dir: Action = cx > w.p.x ? 'right' : 'left',
          tap: Action[] = [],
          held: Action[] = Math.abs(cx - w.p.x) > 5 ? [dir] : [];
        const near = Math.abs(cx - w.p.x) < 131;
        if (w.p.ground && near) tap.push('jump');
        if (
          w.p.ground &&
          w.p.y === w.r.floor &&
          !near &&
          w.r.platforms.some(
            (p) =>
              p.solid &&
              p.x + p.w >= w.p.x &&
              p.x + p.w - w.p.x < 13 &&
              p.x + p.w < w.r.width - 9
          )
        )
          tap.push('jump');
        if (
          w.attackCD <= 0 &&
          w.enemies.some(
            (e) =>
              e.mode !== 'gone' &&
              Math.abs(e.x - w.p.x) < 51 &&
              Math.abs(e.y - w.p.y) < 50
          )
        )
          tap.push('attack');
        if (
          !w.p.ground &&
          w.p.vy > -75 &&
          Math.abs(cx - w.p.x) > 35 &&
          w.dodgeCD <= 0 &&
          Math.sign(cx - w.p.x) === w.p.facing
        )
          tap.push('dodge');
        w.tick(dt, input(held, tap));
        w.events.length = 0;
      }
      assert.ok(
        w.p.ground && Math.abs(w.p.y - target.y) < 1,
        'Escalada ' +
          id +
          ' piso ' +
          stage +
          ' x=' +
          w.p.x.toFixed(1) +
          ' y=' +
          w.p.y.toFixed(1) +
          ' PV=' +
          w.s.hp
      );
    }
    for (let j = 0; j < 5500 && w.r.id === id && !w.death; j++) {
      const dx = door.x - w.p.x,
        dir: Action = dx >= 0 ? 'right' : 'left',
        held: Action[] = [dir],
        tap: Action[] = [];
      const next = w.r.platforms
        .filter((p) => p.solid)
        .find((p) => w.p.x >= p.x - 2 && w.p.x <= p.x + p.w + 2);
      const gap =
        next &&
        dir === 'right' &&
        next.x + next.w < w.r.width - 2 &&
        next.x + next.w - w.p.x < 15;
      if (w.p.ground && gap) tap.push('jump');
      const foe = w.enemies.find(
        (e) =>
          e.mode !== 'gone' &&
          Math.abs(e.x - w.p.x) < 75 &&
          Math.abs(e.y - w.p.y) < 50
      );
      if (
        id < 56 &&
        foe &&
        w.attackCD <= 0 &&
        !gap &&
        !(!w.p.ground && next === undefined)
      )
        tap.push('attack');
      if (
        id >= 56 &&
        w.p.ground &&
        w.enemies.some(
          (e) =>
            e.mode !== 'gone' &&
            (e.x - w.p.x) * w.p.facing > 0 &&
            (e.x - w.p.x) * w.p.facing < 92
        )
      )
        tap.push('jump');
      if (id >= 56 && foe && !w.p.ground && w.dodgeCD <= 0) tap.push('dodge');
      if (foe && foe.mode === 'wind' && foe.t < 0.085 && w.dodgeCD <= 0)
        tap.push('dodge');
      if (w.p.ground && w.r.hazards.some((x) => x - w.p.x < 41 && x > w.p.x))
        tap.push('jump');
      if (!door.edge && Math.abs(dx) < 23 && Math.abs(door.y - w.p.y) < 35) {
        held.length = 0;
        tap.push('interact');
      }
      w.tick(dt, input(held, tap));
      w.events.length = 0;
    }
    assert.equal(
      w.r.id,
      route[leg + 1],
      'Trayecto ' +
        id +
        ' → ' +
        route[leg + 1] +
        ', x=' +
        w.p.x.toFixed(1) +
        ' y=' +
        w.p.y.toFixed(1) +
        ' PV=' +
        w.s.hp
    );
  }
  finishLimbo(w);
  assert.ok(w.s.completed);
  assert.deepEqual(w.s.bosses, [19, 20, 21]);
  assert.equal(w.s.known.length, 0);
  assert.deepEqual(w.s.grades, [0, 0, 0, 0, 0]);
});
