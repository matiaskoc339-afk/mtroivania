import { beast, bosses } from '../data/bestiary';
import { relics, techniques } from '../data/items';
import type { EncounterSnapshot } from './simulation';
import { rooms } from '../data/world';
export const SAVE_KEY = 'hell-mortis.limbo.manual.v1';
export interface Vessel {
  kind: number;
  hp: number;
  max: number;
  time: number;
  total: number;
  source: string | null;
}
export interface State {
  version: 1;
  room: number;
  x: number;
  y: number;
  hp: number;
  blood: number;
  genesis: boolean;
  wings: boolean;
  completed: boolean;
  known: number[];
  equipped: number[];
  slot: number;
  slots: number;
  cool: number[];
  form: Vessel | null;
  dead: string[];
  bosses: number[];
  relics: number[];
  worn: number[];
  fragments: number[];
  grades: number[];
  quests: number[];
  collected: string[];
  doors: string[];
  seen: number[];
  markers: number[];
  lore: number[];
  riddle: number;
  visitedAt: number;
  encounter?: EncounterSnapshot;
}
export function fresh(): State {
  return {
    version: 1,
    room: 0,
    x: 100,
    y: rooms[0].floor,
    hp: 100,
    blood: 0,
    genesis: false,
    wings: false,
    completed: false,
    known: [],
    equipped: [0, 0, 0, 0],
    slot: 0,
    slots: 1,
    cool: Array(19).fill(0),
    form: null,
    dead: [],
    bosses: [],
    relics: [],
    worn: [],
    fragments: [],
    grades: [0, 0, 0, 0, 0],
    quests: [0, 0, 0, 0],
    collected: [],
    doors: [],
    seen: [0],
    markers: [],
    lore: [],
    riddle: 0,
    visitedAt: 0,
  };
}
export function add<T>(a: T[], x: T) {
  if (a.includes(x)) return false;
  a.push(x);
  return true;
}
export const trait = (s: State, id: number) => s.known.includes(id);
export const worn = (s: State, id: number) => s.worn.includes(id);
export const frag = (s: State, id: number) => s.fragments.includes(id);
export const maxHP = (s: State) =>
  Math.round(
    (100 + 12 * Number(frag(s, 0)) + 12 * Number(frag(s, 5))) *
      (1 + (trait(s, 18) ? 0.08 : 0) + (worn(s, 0) ? 0.2 : 0))
  );
export const humanDamage = (s: State) =>
  (10 + (frag(s, 1) ? 2 : 0)) *
  (1 + (trait(s, 1) ? 0.05 : 0) + (worn(s, 5) ? 0.35 : 0));
export const capacity = (s: State) => 5 + Number(s.bosses.includes(20));
export const bloodFor = (kind: number) => beast(kind).blood;
export function eliminate(s: State, uid: string, kind: number, exec: boolean) {
  if (!add(s.dead, uid)) return false;
  s.blood += bloodFor(kind);
  if (exec)
    s.hp = Math.min(
      maxHP(s),
      s.hp + (trait(s, 12) ? 3 : 0) + (worn(s, 9) ? 5 : 0)
    );
  return true;
}
export function possess(s: State, kind: number, uid: string, ko: boolean) {
  if (!s.genesis || s.form || !ko || s.dead.includes(uid) || kind > 18)
    return false;
  const b = beast(kind);
  const time =
    6 /
    (1 +
      (trait(s, 2) ? 0.05 : 0) +
      (worn(s, 8) ? 0.25 : 0) +
      (frag(s, 4) ? 0.15 : 0));
  const max = b.hp + (s.grades[3] >= 2 ? 10 : 0);
  s.form = { kind, source: uid, time, total: time, hp: max, max };
  return true;
}
export function transform(s: State) {
  const kind = s.equipped[s.slot];
  if (!s.genesis || s.form || !s.known.includes(kind) || s.cool[kind] > 0)
    return false;
  const b = beast(kind);
  const time = (b.duration + (frag(s, 2) ? 4 : 0)) * (worn(s, 3) ? 1.3 : 1);
  const max = b.hp + (s.grades[3] >= 2 ? 10 : 0);
  s.form = { kind, source: null, time, total: time, hp: max, max };
  return true;
}
export function leaveForm(s: State, complete = false) {
  const f = s.form;
  if (!f) return '';
  let result = '';
  if (f.source) {
    if (complete && eliminate(s, f.source, f.kind, false)) {
      const first = add(s.known, f.kind);
      if (first && !s.equipped[0]) s.equipped[0] = f.kind;
      result = first ? 'Esencia asimilada' : 'Asimilación completa';
    } else result = 'Asimilación interrumpida';
  } else {
    s.cool[f.kind] = Math.max(
      1,
      (beast(f.kind).cooldown - (frag(s, 3) ? 3 : 0)) *
        (trait(s, 11) ? 0.95 : 1) *
        (worn(s, 4) ? 0.85 : 1)
    );
    result = 'Forma humana';
  }
  s.form = null;
  return result;
}
export function tickSoul(s: State, dt: number) {
  for (const id of s.known) s.cool[id] = Math.max(0, s.cool[id] - dt);
  if (s.form) {
    s.form.time -= dt;
    if (s.form.time <= 0) return leaveForm(s, true);
  }
  return '';
}
export function defeatBoss(s: State, id: number) {
  const b = bosses.find((b) => b.id === id);
  if (!b || !add(s.bosses, id)) return false;
  s.blood += b.reward;
  if (id === 19) {
    add(s.relics, 0);
    add(s.doors, 'lever-ash');
  }
  if (id === 20) s.slots = 2;
  return true;
}
export function absorbHeart(s: State) {
  if (s.wings || !s.bosses.includes(21)) return false;
  s.wings = true;
  return true;
}
export function equipRelic(s: State, id: number) {
  if (!s.relics.includes(id)) return false;
  if (worn(s, id)) {
    s.worn = s.worn.filter((v) => v !== id);
    s.hp = Math.min(s.hp, maxHP(s));
    return true;
  }
  if (
    s.worn.reduce((n, k) => n + relics[k][2], 0) + relics[id][2] >
    capacity(s)
  )
    return false;
  s.worn.push(id);
  return true;
}
export function buy(s: State, track: number) {
  const grade = s.grades[track],
    cost = techniques[track].costs[grade];
  if (
    !cost ||
    s.blood < cost ||
    (grade === 2 && !s.bosses.includes(20)) ||
    (track === 4 && !s.wings)
  )
    return false;
  s.blood -= cost;
  s.grades[track]++;
  return true;
}
export function claim(
  s: State,
  kind: 'relic' | 'fragment' | 'chest',
  id: number
) {
  if (!add(s.collected, kind + id)) return false;
  if (kind === 'relic') add(s.relics, id);
  if (kind === 'fragment') {
    add(s.fragments, id);
    if (id === 0 || id === 5) s.hp = Math.min(maxHP(s), s.hp + 12);
  }
  if (kind === 'chest') s.blood += 150;
  return true;
}
export function advanceQuest(s: State, id: number, finding: boolean) {
  const stage = s.quests[id];
  if (finding) {
    if (stage > 1) return false;
    s.quests[id] = 2;
    return true;
  }
  if (stage === 0) {
    s.quests[id] = 1;
    return true;
  }
  if (stage !== 2) return false;
  s.quests[id] = 3;
  if (id === 0) s.blood += 180;
  if (id === 1) claim(s, 'fragment', 4);
  if (id === 2) s.blood += 220;
  if (id === 3) claim(s, 'relic', 8);
  return true;
}
export function gateOpen(s: State, gate?: string) {
  return (
    !gate ||
    (gate === 'wings' && s.wings) ||
    (gate === 'quest2' && s.quests[2] === 3) ||
    (gate === 'riddle' && s.doors.includes('riddle')) ||
    (gate.startsWith('boss') && s.bosses.includes(+gate.slice(4)))
  );
}
export function atShrine(s: State) {
  return (
    rooms[s.room]?.features.some(
      (f) =>
        f.k === 'shrine' && Math.abs(f.x - s.x) < 70 && Math.abs(f.y - s.y) < 62
    ) ?? false
  );
}
export function restAtShrine(s: State) {
  if (!atShrine(s)) return false;
  s.hp = maxHP(s);
  return true;
}
export function manualSave(
  s: State,
  storage: Pick<Storage, 'setItem'>,
  explicit: boolean,
  encounter?: EncounterSnapshot
) {
  if (!explicit || !atShrine(s)) return false;
  storage.setItem(
    SAVE_KEY,
    JSON.stringify({ ...s, encounter, visitedAt: Date.now() })
  );
  return true;
}
export function loadSave(storage: Pick<Storage, 'getItem'>): State | null {
  try {
    const s = JSON.parse(storage.getItem(SAVE_KEY) || 'null');
    if (!s || s.version !== 1 || !rooms[s.room]) return null;
    const schema = fresh();
    for (const key of Object.keys(schema) as (keyof State)[]) {
      if (Array.isArray(schema[key])) {
        if (!Array.isArray(s[key])) return null;
      } else if (typeof schema[key] === 'number' && !Number.isFinite(s[key]))
        return null;
      else if (typeof schema[key] === 'boolean' && typeof s[key] !== 'boolean')
        return null;
    }
    if (
      s.known.some((n: number) => !Number.isInteger(n) || n < 1 || n > 18) ||
      s.worn.some((n: number) => !relics[n]) ||
      s.slots < 1 ||
      s.slots > 4 ||
      s.grades.length !== 5 ||
      s.cool.length < 19 ||
      (s.form && !beast(s.form.kind))
    )
      return null;
    return s;
  } catch {
    return null;
  }
}
