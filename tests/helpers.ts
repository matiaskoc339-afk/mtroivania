import { Simulation, type Input } from '../src/core/simulation';
import { fresh } from '../src/core/state';
import { rooms } from '../src/data/world';
import type { Action } from '../src/core/input';
export const dt = 1 / 120;
export function input(
  held: Action[] = [],
  tap: Action[] = [],
  released: Action[] = []
): Input {
  return {
    held: (a) => held.includes(a),
    tap: (a) => tap.includes(a),
    released: (a) => released.includes(a),
  };
}
export function run(sim: Simulation, seconds: number, held: Action[] = []) {
  for (let i = 0; i < Math.round(seconds / dt); i++)
    sim.tick(dt, input(held, i === 0 ? held : []));
}
export function setup(id = 3) {
  const s = fresh();
  s.genesis = true;
  s.room = id;
  s.x = 110;
  s.y = rooms[id].floor;
  return new Simulation(s);
}
export class MemoryStore {
  raw: string | null = null;
  writes = 0;
  setItem(_k: string, v: string) {
    this.raw = v;
    this.writes++;
  }
  getItem() {
    return this.raw;
  }
}
