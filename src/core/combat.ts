import type { Move } from '../data/bestiary';
export const projectiles: Partial<Record<Move, [number, number, number]>> = {
  orb: [126, 0, 5],
  arrow: [258, 0, 3],
  web: [183, -5, 5],
  stone: [176, -85, 5],
  earth: [167, -136, 6],
  rubble: [152, -155, 8],
  feather: [207, 0, 4],
  burst: [168, 0, 5],
  volley: [220, -98, 3],
  seal: [104, 0, 7],
};
export const projectile = (m: Move) => !!projectiles[m];
export const guardMove = (m: Move) => m === 'guard' || m === 'ward';
export const heavy = (m: Move) =>
  [
    'bell',
    'fist',
    'shield',
    'axe',
    'rubble',
    'quake',
    'dive',
    'earth',
  ].includes(m);
export const ranged = (k: number) => [2, 6, 9, 11].includes(k);
export const floating = (k: number) => [2, 6].includes(k);
export const reach = (m: Move) =>
  (
    ({
      chain: 104,
      pull: 130,
      lash: 84,
      cry: 92,
      wing: 95,
      axe: 76,
      shovel: 67,
      bell: 62,
      fist: 66,
      crawl: 51,
      shield: 58,
      ambush: 62,
      bite: 42,
    }) as Partial<Record<Move, number>>
  )[m] ?? 53;
export const windup = (m: Move) =>
  guardMove(m)
    ? 0.17
    : heavy(m)
      ? 0.66
      : m === 'rush'
        ? 0.54
        : projectile(m)
          ? 0.55
          : 0.36;
export const colorFor = (m: Move) =>
  (
    ({
      orb: 0xa3d8db,
      arrow: 0xd5b984,
      web: 0xd9e4d8,
      stone: 0xbebcae,
      earth: 0xa77f55,
      rubble: 0xb6ad96,
      feather: 0xe4d0ac,
      burst: 0xb5c9f0,
      volley: 0xdfc4a0,
      seal: 0xc6a3e3,
      quake: 0xe3a85b,
      root: 0xb4c67a,
    }) as Partial<Record<Move, number>>
  )[m] ?? 0xf3d3a0;
