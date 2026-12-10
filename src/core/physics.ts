import type { Room, Surface } from '../data/world';
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  ground: boolean;
  facing: number;
}
export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
export const approach = (v: number, w: number, amount: number) =>
  v + Math.sign(w - v) * Math.min(Math.abs(w - v), amount);
export const liftY = (s: Surface, time: number) =>
  s.y - (s.lift ? (1 - Math.cos(time * 0.68)) * 105 : 0);
export function physics(
  b: Body,
  dt: number,
  r: Room,
  time: number,
  gravity = 880
) {
  const oldY = b.y,
    oldX = b.x;
  const oldGround = b.ground;
  b.vy = Math.min(530, b.vy + gravity * dt);
  b.x = clamp(b.x + b.vx * dt, b.w / 2, r.width - b.w / 2);
  b.y += b.vy * dt;
  b.ground = false;
  let landing = Infinity;
  for (const p of r.platforms) {
    const top = liftY(p, time),
      before = liftY(p, time - dt);
    if (b.x + b.w * 0.39 <= p.x || b.x - b.w * 0.39 >= p.x + p.w) continue;
    if (b.vy >= 0 && oldY <= before + 1.1 && b.y >= top - 0.001) {
      landing = Math.min(landing, top);
      continue;
    }
    if (p.lift && oldGround && Math.abs(oldY - before) < 1 && b.vy >= 0) {
      landing = Math.min(landing, top);
      continue;
    }
    if (!p.solid || oldY <= top + 2 || oldY - b.h > top + 65) continue;
    if (oldX + b.w * 0.39 <= p.x) {
      b.x = p.x - b.w * 0.39;
      b.vx = 0;
    } else if (oldX - b.w * 0.39 >= p.x + p.w) {
      b.x = p.x + p.w + b.w * 0.39;
      b.vx = 0;
    }
  }
  if (landing !== Infinity) {
    b.y = landing;
    b.vy = 0;
    b.ground = true;
  }
}
