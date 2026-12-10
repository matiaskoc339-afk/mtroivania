import assert from 'node:assert/strict';
import test from 'node:test';
import { species } from '../src/data/bestiary';
import { rooms, type Surface } from '../src/data/world';
import {
  physics,
  liftY,
  fitsBody,
  clearBody,
  type Body,
} from '../src/core/physics';
import { Simulation } from '../src/core/simulation';
import { dt, input, setup } from './helpers';

const chamber = (platforms: Surface[]) => ({ ...rooms[0], platforms });
const body = (changes: Partial<Body> = {}): Body => ({
  x: 100,
  y: 190,
  w: 20,
  h: 40,
  vx: 0,
  vy: 0,
  facing: 1,
  ground: false,
  ...changes,
});
const slab = { x: 200, y: 120, w: 100, depth: 12, solid: true };
test('Barrido de paredes finas desde ambos lados y cabeza contra dintel', () => {
  const r = chamber([{ ...slab, w: 3, depth: 130 }]);
  for (const [x, vx, expected] of [
    [100, 2400, 192.2],
    [310, -2400, 210.8],
  ]) {
    const b = body({ x, vx });
    physics(b, 0.1, r, 1, 0);
    assert.ok(Math.abs(b.x - expected) < 1e-6);
    assert.equal(b.vx, 0);
  }
  const b = body({ x: 250, vy: -960 });
  physics(b, 0.1, chamber([slab]), 1, 0);
  assert.equal(b.y - b.h, 132);
  assert.equal(b.vy, 0);
  assert.equal(b.ground, false);
});
test('Una entrada diagonal por la esquina aterriza también con pasos largos', () => {
  for (const parts of [1, 2, 12]) {
    const b = body({ x: 172.2, y: 100, vx: 400, vy: 400 });
    for (let i = 0; i < parts; i++)
      physics(b, 0.1 / parts, chamber([slab]), 1, 0);
    assert.equal(b.y, slab.y);
    assert.ok(b.x > slab.x);
  }
});
test('Ascensor transporta en ambos sentidos durante un ciclo completo', () => {
  const lift = { x: 30, y: 280, w: 100, lift: true };
  const b = body({ x: 66, y: 280, ground: true });
  for (let i = 1; i <= 1200; i++) {
    physics(b, dt, chamber([lift]), i * dt);
    assert.ok(Math.abs(b.y - liftY(lift, i * dt)) < 1e-6);
    assert.ok(b.ground);
  }
});
test('Un cambio de volumen recupera espacio libre y una posición válida se conserva', () => {
  const r = chamber([slab]);
  const b = body({ x: 250, y: 176, h: 60 });
  assert.equal(fitsBody(r, b.x, b.y, b.w, b.h), false);
  clearBody(b, r);
  assert.equal(fitsBody(r, b.x, b.y, b.w, b.h), true);
  const recovered = { ...b };
  clearBody(b, r);
  assert.deepEqual(b, recovered);
});
function walk(w: Simulation, target: number, jump = false) {
  const held = target > w.p.x ? 'right' : 'left';
  for (let i = 0; i < 360; i++) {
    const moving =
      Math.abs(w.p.x - target) > 2 &&
      (held === 'right' ? w.p.x < target : w.p.x > target);
    w.tick(dt, input(moving ? [held] : [], i === 0 && jump ? ['jump'] : []));
    if (!moving && w.p.ground) return;
  }
  assert.fail(
    'Tramo inaccesible hasta ' + target + ' desde ' + w.p.x + ', ' + w.p.y
  );
}
test('Vuelta física de las Salinas a la Escalinata por el desván sin alas', () => {
  const w = setup(5);
  // Previously cleared room. The route uses ordinary walking, jumping and interaction.
  for (const room of [rooms[5], rooms[6]])
    w.s.dead.push(...room.enemies.map((e) => e.uid));
  w.enter(5, 75, rooms[5].floor);
  walk(w, 144);
  walk(w, 225, true);
  assert.equal(w.p.y, w.r.floor - 46);
  walk(w, 258);
  walk(w, 351, true);
  walk(w, 405);
  w.tick(dt, input([], ['interact']));
  assert.equal(w.r.id, 6);
  walk(w, 117);
  walk(w, 195, true);
  walk(w, 215);
  walk(w, 305, true);
  assert.equal(w.p.y, w.r.floor - 98);
  walk(w, 259, true);
  assert.equal(w.p.y, w.r.floor - 146);
  walk(w, 287);
  walk(w, 366, true);
  assert.equal(w.p.y, w.r.floor - 191);
  walk(w, 532);
  w.tick(dt, input([], ['interact']));
  assert.equal(w.r.id, 2);
  assert.ok(w.s.doors.includes('lever-salt'));
  assert.equal(w.p.y, w.r.floor - 114);
  assert.equal(w.s.wings, false);
});
test('Una caída devuelve los pies al último apoyo alto', () => {
  const w = setup(2);
  w.enter(2, 560, w.r.floor - 114);
  for (let i = 0; i < 8; i++) w.tick(dt, input());
  const y = w.p.y;
  w.p.y = w.r.height + 90;
  w.tick(dt, input());
  assert.equal(w.p.y, y);
  assert.ok(w.s.hp < 100);
});

test('Las 150 llegadas admiten al humano y a las 18 formas sobre un apoyo fijo', () => {
  for (const room of rooms) {
    for (const d of room.doors) {
      const x =
        d.edge === 'left'
          ? 43
          : d.edge === 'right'
            ? room.width - 43
            : d.x + 24;
      const message = room.name + ' desde ' + rooms[d.to].name;
      assert.ok(
        room.platforms.some(
          (p) => !p.lift && p.y === d.y && x >= p.x && x <= p.x + p.w
        ),
        message
      );
      for (const b of [{ bodyWidth: 19, height: 46 }, ...species])
        assert.ok(fitsBody(room, x, d.y, b.bodyWidth, b.height), message);
    }
  }
});
