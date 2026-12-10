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
export const depthOf = (s: Surface) => s.depth ?? 110;
const eps = 1e-7;
const halfWidth = (b: Body) => b.w * 0.39;

// Sweep each exposed face and resolve the first contact. The remaining
// displacement slides along that face. Moving platforms use relative motion.
export function physics(
  b: Body,
  dt: number,
  r: Room,
  time: number,
  gravity = 880
) {
  const half = halfWidth(b);
  b.vy = Math.min(530, b.vy + gravity * dt);
  let dx = clamp(b.x + b.vx * dt, half, r.width - half) - b.x;
  let dy = b.vy * dt;
  if (b.ground && b.vy >= 0) {
    const lift = r.platforms.find(
      (p) =>
        p.lift &&
        b.x + half > p.x &&
        b.x - half < p.x + p.w &&
        Math.abs(liftY(p, time - dt) - b.y) < eps
    );
    if (lift) dy += liftY(lift, time) - b.y;
  }
  b.ground = false;
  let elapsed = 0;
  for (let pass = 0; pass < 4 && elapsed < 1; pass++) {
    let first = 1,
      nx = 0,
      ny = 0,
      liftStep = 0;
    function contact(t: number, x: number, y: number, rise = 0) {
      if (t < -eps || t > first + eps || t > 1) return;
      if (t < first - eps) {
        nx = 0;
        ny = 0;
        liftStep = 0;
      }
      first = clamp(t, 0, first);
      if (x) nx = x;
      if (y) {
        ny = y;
        liftStep = rise;
      }
    }
    for (const p of r.platforms) {
      const end = liftY(p, time);
      const start = liftY(p, time - dt);
      const top = start + (end - start) * elapsed;
      const moving = end - top;
      const relative = dy - moving;
      const bottom = top + depthOf(p);
      const overlapsX = (t: number) => {
        const x = b.x + dx * t;
        return (
          (x + half > p.x + eps || (dx > 0 && x + half >= p.x - eps)) &&
          (x - half < p.x + p.w - eps ||
            (dx < 0 && x - half <= p.x + p.w + eps))
        );
      };
      if (relative > eps) {
        const t = (top - b.y) / relative;
        if (overlapsX(t)) contact(t, 0, -1, moving);
      }
      if (!p.solid) continue;
      if (relative < -eps) {
        const t = (bottom - (b.y - b.h)) / relative;
        if (overlapsX(t)) contact(t, 0, 1, moving);
      }
      if (Math.abs(dx) > eps) {
        const wall = dx > 0 ? p.x - half : p.x + p.w + half;
        const t = (wall - b.x) / dx;
        const foot = b.y + relative * t;
        if (foot > top + eps && foot - b.h < bottom - eps)
          contact(t, -Math.sign(dx), 0);
      }
    }
    b.x += dx * first;
    b.y += dy * first;
    if (!nx && !ny) break;
    elapsed += first * (1 - elapsed);
    dx = nx ? 0 : dx * (1 - first);
    dy = (ny ? liftStep : dy) * (1 - first);
    if (nx) b.vx = 0;
    if (ny) {
      b.vy = 0;
      b.ground = ny < 0;
    }
    if (Math.abs(dx) + Math.abs(dy) < eps) break;
  }
}

// Used for body changes and old saves. Touching a face is legal.
export function fitsBody(r: Room, x: number, y: number, w: number, h: number) {
  const half = w * 0.39;
  return (
    x >= half &&
    x <= r.width - half &&
    !r.platforms.some(
      (p) =>
        p.solid &&
        x + half > p.x + eps &&
        x - half < p.x + p.w - eps &&
        y > p.y + eps &&
        y - h < p.y + depthOf(p) - eps
    )
  );
}
// Restore a clear position on the nearest face for a forced return to human
// form or a save whose room gained masonry. Never change a valid position.
export function clearBody(b: Body, r: Room) {
  b.x = clamp(b.x, halfWidth(b), r.width - halfWidth(b));
  if (fitsBody(r, b.x, b.y, b.w, b.h)) return;
  const candidates = r.platforms
    .filter((p) => p.solid)
    .flatMap((p) => [
      { x: p.x - halfWidth(b), y: b.y },
      { x: p.x + p.w + halfWidth(b), y: b.y },
      { x: b.x, y: p.y },
      { x: b.x, y: p.y + depthOf(p) + b.h },
      { x: p.x + p.w / 2, y: p.y },
    ]);
  const nearest = candidates
    .filter((v) => v.y <= r.floor && fitsBody(r, v.x, v.y, b.w, b.h))
    .sort(
      (a, c) =>
        Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y)
    )[0];
  if (nearest) Object.assign(b, nearest, { vx: 0, vy: 0, ground: false });
}
