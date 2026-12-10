import { asset } from '../core/assets';
import Phaser from 'phaser';
import { Simulation, type Enemy, type Event } from '../core/simulation';
import { Controls, prefs, type Action } from '../core/input';
import { Soundscape } from '../core/audio';
import { beast, bosses } from '../data/bestiary';
import { rooms, backdrops, type Feature } from '../data/world';
import { spriteHeights } from '../data/spriteHeights';
import { colorFor } from '../core/combat';
import { clamp, depthOf, liftY } from '../core/physics';
import { worn, type State } from '../core/state';
const W = 704,
  H = 396;
type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: number;
  life: number;
  max: number;
  size: number;
};
type Mark = {
  type: string;
  x: number;
  y: number;
  dir: number;
  t: number;
  max: number;
  range: number;
  color: number;
};
export interface Bridge {
  event(e: Event): void;
  hud(sim: Simulation): void;
  active(): boolean;
  menu(k: string): void;
}
export class LimboScene extends Phaser.Scene {
  sim!: Simulation;
  keys!: Controls;
  bridge!: Bridge;
  soundscape!: Soundscape;
  ready = false;
  acc = 0;
  cosmetic = 0;
  player!: Phaser.GameObjects.Image;
  back!: Phaser.GameObjects.Image;
  layer!: Phaser.GameObjects.Container;
  under!: Phaser.GameObjects.Graphics;
  ink!: Phaser.GameObjects.Graphics;
  fog!: Phaser.GameObjects.Graphics;
  actors = new Map<string, Phaser.GameObjects.Image>();
  props: { obj: Phaser.GameObjects.Image; f: Feature }[] = [];
  lifts: { obj: Phaser.GameObjects.TileSprite; i: number }[] = [];
  walls: { obj: Phaser.GameObjects.Image; key: string; conceals?: boolean }[] =
    [];
  puffs: Particle[] = [];
  marks: Mark[] = [];
  loadedRegion = '';
  camX = 0;
  camY = 0;
  hudTime = 0;
  debug = false;
  observedFrames = 0;
  constructor() {
    super('Limbo');
  }
  preload() {
    this.load.spritesheet('strikes', asset('strikes.png'), {
      frameWidth: 168,
      frameHeight: 144,
    });
    this.load.image('shore', asset('shore.webp'));
    this.load.spritesheet('human', asset('human.png'), {
      frameWidth: 96,
      frameHeight: 80,
    });
    for (let i = 1; i <= 23; i++)
      this.load.spritesheet('gait' + i, asset('gait-' + i + '.png'), {
        frameWidth: 128,
        frameHeight: 128,
      });
    for (const key of [
      'stone',
      'salt-arcade',
      'salt-house',
      'timber',
      'shrine',
      'door',
      'chest',
      'crystal',
      'relic',
      'book',
      'stele',
      'boat',
      'lamp',
      'reeds',
      'ledge',
      'pier',
    ])
      this.load.image(key, asset(key + '.png'));
  }
  create() {
    this.back = this.add
      .image(0, 0, 'shore')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-10);
    const veil = this.textures.createCanvas('atmosphere', W, H);
    if (veil) {
      const ctx = veil.context;
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, 'rgba(12,20,28,0.18)');
      gradient.addColorStop(0.48, 'rgba(14,23,30,0.13)');
      gradient.addColorStop(0.84, 'rgba(12,20,25,0.36)');
      gradient.addColorStop(1, 'rgba(11,19,24,0.30)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);
      veil.refresh();
      this.add
        .image(0, 0, 'atmosphere')
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-7);
    }
    this.fog = this.add.graphics().setScrollFactor(0).setDepth(-5);
    this.layer = this.add.container(0, 0);
    this.under = this.add.graphics().setDepth(2);
    this.player = this.add.image(0, 0, 'human', 12).setDepth(5);
    this.ink = this.add.graphics().setDepth(8);
    this.ready = true;
    this.keys = new Controls(
      () => this.ready && !!this.sim && this.bridge?.active()
    );
    window.dispatchEvent(new Event('limbo-ready'));
  }
  startWorld(s: State, bridge: Bridge, sound: Soundscape) {
    this.bridge = bridge;
    this.soundscape = sound;
    this.sim = new Simulation(s);
    this.keys.clear();
    this.process();
    this.draw(0);
    this.bridge.hud(this.sim);
  }
  addProp(x: number, y: number, tex: string, scale = 1) {
    const o = this.add.image(x, y, tex).setOrigin(0.5, 1).setScale(scale);
    this.layer.add(o);
    return o;
  }
  backdrop() {
    const key = this.sim.r.id === 6 ? 'village' : backdrops[this.sim.r.region];
    if (this.loadedRegion === key) return;
    this.loadedRegion = key;
    const apply = () => {
      if (this.loadedRegion !== key || !this.textures.exists(key)) return;
      this.back
        .setTexture(key)
        .setDisplaySize(W + 106, H + 46)
        .setTint(this.sim.r.region === 12 ? 0xd1bdb1 : 0xd7dce0);
    };
    if (this.textures.exists(key)) apply();
    else {
      this.load.once('filecomplete-image-' + key, apply);
      this.load.image(key, asset(key + '.webp'));
      if (!this.load.isLoading()) this.load.start();
    }
  }
  build() {
    this.layer.removeAll(true);
    for (const o of this.actors.values()) o.destroy();
    this.actors.clear();
    this.props = [];
    this.lifts = [];
    this.walls = [];
    this.puffs = [];
    this.marks = [];
    const r = this.sim.r;
    this.backdrop();
    this.camX = clamp(this.sim.p.x - W * 0.42, 0, Math.max(0, r.width - W));
    this.camY = clamp(this.sim.p.y - H * 0.71, 0, Math.max(0, r.height - H));
    this.cameras.main.setScroll(this.camX, this.camY);
    if (r.id === 6)
      this.layer.add(this.add.image(254, r.floor - 265, 'salt-house').setOrigin(0));
    for (const p of r.platforms.filter(p => p.depth && r.id !== 6))
      this.layer.add(this.add.image(p.x, p.y, 'salt-arcade')
        .setOrigin(0).setDisplaySize(p.w, r.floor - p.y));
    for (const d of r.doors) {
      if (d.edge) continue;
      const wall =
        d.key?.startsWith('wall') && !this.sim.s.doors.includes(d.key);
      const o = this.addProp(
        d.x,
        d.y,
        wall ? 'stele' : 'door',
        wall ? 1.55 : 1.12
      );
      o.setTint(0xcbd0c8);
      if (wall) this.walls.push({ obj: o, key: d.key! });
      if (d.key === 'lever-salt' && !this.sim.s.doors.includes(d.key) && !d.unlock) {
        const bolt = this.add.graphics();
        this.layer.add(bolt);
        bolt.lineStyle(4, 0x262825).lineBetween(d.x - 14, d.y - 24, d.x + 14, d.y - 19);
        bolt.lineStyle(1, 0xb5a37e).lineBetween(d.x - 14, d.y - 26, d.x + 14, d.y - 21);
        bolt.fillStyle(0xb39259).fillRect(d.x + 4, d.y - 22, 5, 6);
      }
      if (d.unlock) this.addProp(d.x + 23, d.y, 'lamp', 0.6);
    }
    if ([0, 1, 3, 4, 26].includes(r.id)) {
      for (let x = 42; x < r.width; x += 131) {
        const post = this.add.rectangle(x, r.floor - 9, 4, 19, 0x373c3e);
        this.layer.add(post);
        if (x + 125 < r.width) {
          const rail = this.add.rectangle(
            x + 65,
            r.floor - 14,
            129,
            2,
            0x5a5b57
          );
          this.layer.add(rail);
        }
      }
    }
    if (r.id === 0) this.addProp(249, r.floor + 7, 'boat', 1.22);
    r.platforms.forEach((p, i) => {
      const dock = (r.id === 0 || r.id === 4 || r.id === 26) && p.solid;
      if (p.solid && !dock) {
        const base = this.add
          .tileSprite(p.x, p.y + 7, p.w, depthOf(p) - 7, 'stone')
          .setOrigin(0);
        base.setTint(0x939398);
        this.layer.add(base);
      }
      const key = dock || p.lift ? 'pier' : 'ledge';
      const h = p.solid ? Math.min(depthOf(p), dock ? 59 : 34) : p.lift ? 13 : 22;
      const o = this.add.tileSprite(p.x, p.y, p.w, h, key).setOrigin(0);
      o.setTileScale(1, h / (key === 'pier' ? 58 : 42));
      this.layer.add(o);
      if (p.lift) this.lifts.push({ obj: o, i });
    });
    for (
      let x = 76 + (r.id % 4) * 26;
      x < r.width - 50;
      x += 189 + (r.id % 3) * 44
    ) {
      if (!r.platforms.some((p) => p.solid && p.y === r.floor && p.x < x && x < p.x + p.w))
        continue;
      if ([0, 1, 2, 5].includes(r.region)) {
        this.addProp(x, r.floor + 1, 'reeds', 0.55 + (x % 7) / 13).setTint(
          r.region === 2 ? 0xafc7aa : 0xb3b4b6
        );
      } else if ((x + r.id) % 3 !== 0) this.addProp(x, r.floor, 'lamp', 0.65);
    }
    for (const f of r.features) {
      let tex = '';
      let sc = 1;
      if (f.k === 'shrine') tex = 'shrine';
      if (f.k === 'relic') ((tex = 'relic'), (sc = 0.75));
      if (f.k === 'fragment') ((tex = 'crystal'), (sc = 0.7));
      if (f.k === 'book') ((tex = 'book'), (sc = 0.85));
      if (f.k === 'lore' || f.k === 'future') tex = 'stele';
      if (f.k === 'chest') tex = 'chest';
      if (f.k === 'find')
        ((tex = ['relic', 'gait23', 'relic', 'gait23'][f.id]),
          (sc = f.id % 2 === 1 ? 0.36 : 0.66));
      if (f.k === 'boat') ((tex = 'gait22'), (sc = 0.56));
      if (f.k === 'npc')
        ((tex = f.id === 1 ? 'gait6' : 'gait23'),
          (sc = f.id === 1 ? 0.44 : 0.47));
      if (f.k === 'exit') ((tex = 'door'), (sc = 1.9));
      if (f.k === 'boss' && f.id === 21) ((tex = 'crystal'), (sc = 1));
      if (f.seal && !this.sim.s.doors.includes(f.seal)) {
        const cover = this.addProp(f.x, f.y, 'stele', 0.88).setTint(0xa8a79d);
        this.walls.push({ obj: cover, key: f.seal, conceals: true });
      }
      if (tex) {
        const o = this.addProp(f.x, f.y - (f.k === 'boat' ? 8 : 0), tex, sc);
        if (tex.startsWith('gait')) o.setFrame(0);
        if (f.k === 'npc')
          o.setTint([0xe0caae, 0xccdeda, 0xa9b2a5, 0xc4b4b0][f.id]);
        this.props.push({ obj: o, f });
      }
    }
    this.bridge.hud(this.sim);
  }
  process() {
    for (const e of this.sim.events.splice(0)) {
      if (e.type === 'room') this.build();
      if (e.type === 'sound') {
        this.soundscape?.play(e.text as Parameters<Soundscape['play']>[0]);
        continue;
      }
      if (
        ['hit', 'hurt', 'dust', 'gold', 'blood', 'guard', 'wings'].includes(
          e.type
        )
      ) {
        const palette: Record<string, number[]> = {
          hit: [0xffe5ab, 0xe6c395, 0xdd9760],
          hurt: [0xd97558, 0xe7a276],
          blood: [0xb54d4f, 0xe39b79, 0x914043],
          gold: [0xf1d296, 0xffe8aa, 0xaa925b],
          dust: [0x8f8a78, 0x6f7573],
          guard: [0xecdaa5, 0xfbf3d6],
          wings: [0xc4d4dd, 0xebe3cf],
        };
        const range = palette[e.type],
          count = e.type === 'gold' ? 34 : e.type === 'dust' ? 7 : 15;
        for (let i = 0; i < count && this.puffs.length < 155; i++) {
          const a = Math.random() * Math.PI * 2,
            v = 16 + Math.random() * 84,
            d = 0.18 + Math.random() * 0.46;
          this.puffs.push({
            x: e.x!,
            y: e.y!,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 17,
            c: range[i % range.length],
            life: d,
            max: d,
            size: 1 + Math.random() * 2,
          });
        }
        if ((e.type === 'hurt' || e.type === 'hit') && prefs.shake)
          this.cameras.main.shake(62, e.type === 'hurt' ? 0.0027 : 0.0014);
      }
      if (['slash', 'gold', 'guard', 'wings', 'reward'].includes(e.type))
        this.marks.push({
          type: e.type,
          x: e.x!,
          y: e.y!,
          dir: e.dir ?? 1,
          t: e.type === 'reward' ? 0.8 : 0.24,
          max: e.type === 'reward' ? 0.8 : 0.24,
          range: e.n ?? 50,
          color: colorFor(e.move ?? 'sword'),
        });
      this.bridge.event(e);
    }
  }
  update(_t: number, delta: number) {
    if (!this.sim || !this.bridge?.active()) return;
    const dt = Math.min(delta / 1000, 0.065);
    this.observedFrames++;
    for (const name of ['pause', 'inventory', 'map'] as const)
      if (this.keys.tap(name)) {
        this.keys.clear();
        this.bridge.menu(name);
        return;
      }
    this.acc += dt;
    let i = 0;
    while (this.acc >= 1 / 120 && i++ < 9 && this.bridge.active()) {
      const inHitstop = this.sim.hitstop > 0;
      this.sim.tick(1 / 120, {
        held: (a: Action) => this.keys.is(a),
        tap: (a: Action) => this.keys.tap(a),
        released: (a: Action) => this.keys.is(a, this.keys.released),
      });
      // A frozen step reads no gameplay input. Deliver its edges on the next live step.
      if (!inHitstop) this.keys.finish();
      this.acc -= 1 / 120;
      this.process();
    }
    this.draw(dt);
    this.hudTime -= dt;
    if (this.hudTime <= 0) {
      this.bridge.hud(this.sim);
      this.hudTime = 0.07;
    }
    this.soundscape.update(
      dt,
      this.sim.r.region,
      this.sim.bossActive
        ? (this.sim.enemies.find((e) => e.kind > 18)?.kind ?? 0)
        : 0
    );
  }
  actor(
    o: Phaser.GameObjects.Image,
    kind: number,
    x: number,
    y: number,
    h: number,
    dir: number,
    frame: number,
    lean = 0,
    squash = 1,
    striking = false
  ) {
    const key = striking ? 'strikes' : 'gait' + kind;
    if (o.texture.key !== key) o.setTexture(key);
    o.setFrame(striking ? kind : frame % 6);
    const scale = h / spriteHeights[kind];
    o.setOrigin(0.5, striking ? 138 / 144 : 122 / 128)
      .setPosition(x, y)
      .setScale(scale / squash, scale * squash)
      .setFlipX(dir < 0)
      .setRotation(lean * dir);
  }
  enemy(e: Enemy) {
    let o = this.actors.get(e.uid);
    if (!o) {
      o = this.add.image(0, 0, 'gait' + e.kind, 0).setDepth(4);
      this.actors.set(e.uid, o);
    }
    o.setVisible(e.mode !== 'gone');
    if (e.mode === 'gone') return;
    const t = this.cosmetic;
    const ko = e.mode === 'ko',
      wind = e.mode === 'wind';
    const run = Math.abs(e.vx) > 6,
      tall = [2, 6, 16, 21].includes(e.kind);
    const frame = Math.floor(t * (run ? 10 : tall ? 6 : 2));
    const lean = ko
      ? 1.17
      : wind
        ? -0.16
        : e.mode === 'active'
          ? 0.23
          : e.mode === 'hurt'
            ? -0.17
            : 0;
    this.actor(
      o,
      e.kind,
      e.x,
      e.y - (run && e.ground ? Math.abs(Math.sin(t * 10)) * 1.4 : 0),
      e.h,
      e.facing,
      frame,
      lean,
      ko ? 0.56 : wind ? 0.92 : 1 + Math.sin(t * 2 + e.kind) * 0.008,
      e.mode === 'active'
    );
    o.setTint(
      e.flash > 0
        ? 0xffe0b2
        : wind
          ? 0xeebc93
          : e.kind === 21 && e.phase === 3
            ? 0xe2b59e
            : 0xffffff
    ).setAlpha(e.kind === 4 && e.mode === 'chase' ? 0.53 : 1);
    const g = this.ink;
    if (ko) {
      for (let i = 0; i < 3; i++) {
        const px = e.x + Math.cos(t * 5 + i * 2.1) * 12,
          py = e.y - 18 + Math.sin(t * 5 + i * 2.1) * 3;
        g.fillStyle(0xffdc83);
        g.fillRect(px - 2, py, 5, 1);
        g.fillRect(px, py - 2, 1, 5);
      }
    } else if (wind) {
      const y = e.y - e.h - 9;
      g.lineStyle(1, 0xffcda2, 0.8);
      g.strokeTriangle(e.x, y - 5, e.x - 4, y + 3, e.x + 4, y + 3);
      g.fillStyle(0xffd5a8);
      g.fillRect(e.x, y - 2, 1, 3);
    }
    if (e.kind < 19 && e.hp < e.max && !ko) {
      const y = e.y - e.h - 6;
      g.fillStyle(0x101618, 0.8).fillRect(e.x - 13, y, 26, 3);
      g.fillStyle(0xb88968).fillRect(e.x - 12, y + 1, (24 * e.hp) / e.max, 1);
    }
    if (e.kind === 21 && e.phase === 1) {
      g.lineStyle(1, 0x928d78, 0.95);
      for (let i = 0; i < 8; i++) {
        g.strokeEllipse(
          e.x + (i - 4) * 3 * e.facing,
          e.y - e.h * 0.22 - i * 2.1,
          4,
          2
        );
      }
    }
    if (e.hanging) {
      g.lineStyle(1, 0xc4d0bf, 0.53);
      g.lineBetween(e.x, e.y - e.h, e.homeX, Math.max(0, e.homeY - 165));
    }
    if (e.mode === 'guard') {
      g.lineStyle(2, 0xc3b391, 0.74);
      g.beginPath();
      g.arc(
        e.x,
        e.y - e.h * 0.48,
        e.h * 0.52,
        e.facing > 0 ? -1.1 : 2,
        e.facing > 0 ? 1.1 : 4.3
      );
      g.strokePath();
    }
  }
  draw(dt: number) {
    const sim = this.sim,
      r = sim.r,
      p = sim.p,
      t = (this.cosmetic += dt),
      g = this.ink;
    g.clear();
    this.under.clear();
    this.fog.clear();
    const targetX = clamp(p.x - W * 0.48 + clamp(p.vx * 0.22, -42, 42), 0, Math.max(0, r.width - W));
    this.camX += (targetX - this.camX) * (1 - Math.exp(-dt * 5));
    const focus = p.y - p.h * 0.45;
    const relative = focus - this.camY;
    const targetY = clamp(this.camY + relative - clamp(relative, H * 0.43, H * 0.68),
      0, Math.max(0, r.height - H));
    this.camY += (targetY - this.camY) * (1 - Math.exp(-dt * 8));
    const cy = r.height < H ? r.height - H : this.camY;
    this.cameras.main.setScroll(Math.round(this.camX), Math.round(cy));
    this.back.setPosition(
      -12 - (this.camX / Math.max(1, r.width - W)) * 77,
      -14 - (this.camY / Math.max(1, r.height - H)) * 20
    );
    for (let j = 0; j < 5; j++) {
      const y = H * 0.58 + j * 12 + Math.sin(t * 0.17 + j) * 3;
      this.fog.fillStyle(0xb8c7ba, 0.014);
      this.fog.fillEllipse(
        ((j * 179 + t * (2 + j) - this.camX * 0.26) % (W + 200)) - 30,
        y,
        270,
        15 + j
      );
    }
    for (const { obj, i } of this.lifts)
      obj.y = liftY(r.platforms[i], sim.activeTime);
    for (const { obj, key } of this.walls)
      if (sim.s.doors.includes(key)) {
        if (obj.visible && this.walls.find((w) => w.obj === obj)?.conceals)
          obj.visible = false;
        else if (obj.visible) obj.setTexture('door').setScale(1);
      }
    for (const { obj, f } of this.props) {
      const hide =
        (!!f.seal && !sim.s.doors.includes(f.seal)) ||
        sim.s.collected.includes(f.k + f.id) ||
        (f.k === 'find' && sim.s.quests[f.id] >= 2) ||
        (f.k === 'boss' && (!sim.s.bosses.includes(21) || sim.s.wings));
      obj.visible = !hide;
      if (!hide && ['fragment', 'relic', 'boss'].includes(f.k)) {
        obj.y = f.y - 8 + Math.sin(t * 2 + f.x) * 3;
        this.under.fillStyle(0xe3c482, 0.09).fillCircle(f.x, obj.y - 12, 16);
      }
      if (!hide && f.k === 'shrine') {
        for (let j = 3; j >= 1; j--)
          this.under
            .fillStyle(0xe6be79, 0.038)
            .fillCircle(f.x, f.y - 39, j * 12 + Math.sin(t * 1.4));
      }
    }
    if (worn(sim.s, 1))
      for (const f of r.features)
        if (f.seal && !sim.s.doors.includes(f.seal)) {
          g.fillStyle(0xf9dc92, 0.8).fillCircle(
            f.x,
            f.y - 40 + Math.sin(t * 2) * 3,
            2
          );
        }
    if (worn(sim.s, 1))
      for (const d of r.doors)
        if (d.key || d.gate) {
          g.fillStyle(0xf5dd99, 0.75);
          g.fillCircle(d.x, d.y - 40 + Math.sin(t * 2) * 4, 2);
        }
    for (const x of r.hazards) {
      for (let j = -12; j <= 12; j += 6) {
        g.fillStyle(0x999b91);
        g.fillTriangle(
          x + j - 2,
          r.floor,
          x + j,
          r.floor - 10,
          x + j + 2,
          r.floor
        );
      }
    }
    if (sim.wing > 0) {
      this.drawWings(p.x, p.y - 25, sim.wing / 0.32);
    }
    if (p.ground)
      this.under
        .fillStyle(0x090e14, 0.39)
        .fillEllipse(p.x, p.y - 1, p.w * 1.28, 4);
    for (const e of sim.enemies) {
      if (e.ground && e.mode !== 'gone')
        this.under
          .fillStyle(0x090e14, 0.35)
          .fillEllipse(e.x, e.y - 1, e.w * 1.3, 4);
      this.enemy(e);
    }
    let frame = 12;
    if (sim.death) frame = 15;
    else if (sim.hurt > 0) frame = 13;
    else if (sim.dodge > 0) frame = 14;
    else if (sim.attack > 0)
      frame =
        4 + Math.min(3, Math.floor((1 - sim.attack / sim.attackLength) * 4));
    else if (!p.ground) frame = p.vy < -150 ? 9 : p.vy < 40 ? 10 : 11;
    else if (Math.abs(p.vx) > 8) frame = Math.floor(t * 11) % 4;
    if (sim.s.form) {
      this.actor(
        this.player,
        sim.s.form.kind,
        p.x,
        p.y,
        p.h,
        p.facing,
        Math.floor(t * (p.ground && Math.abs(p.vx) < 8 ? 3 : 10)),
        sim.attack > 0 ? 0.19 : sim.dodge > 0 ? 0.24 : 0,
        sim.attack > 0 ? 0.94 : 1,
        sim.attack > 0 && sim.attack < sim.attackLength * 0.75
      );
    } else {
      this.player
        .setTexture('human', frame)
        .setPosition(p.x, p.y)
        .setScale(0.72)
        .setRotation(0)
        .setOrigin(0.5, 75 / 80)
        .setFlipX(p.facing < 0);
    }
    this.player
      .setAlpha(sim.iframes > 0 && Math.floor(t * 19) % 2 ? 0.55 : 1)
      .setTint(sim.transformFX > 0.24 ? 0xffe3a4 : 0xffffff);
    if (sim.guard > 0) {
      g.lineStyle(2, 0xe5d49c, 0.8);
      g.strokeEllipse(p.x, p.y - p.h * 0.49, p.w + 15, p.h + 6);
    }
    if (sim.charging && sim.charge > 0.45 && sim.s.grades[0] >= 2) {
      g.fillStyle(0xffe4a5, 0.8);
      g.fillCircle(p.x + p.facing * 17, p.y - 20, 3);
    }
    for (const k of sim.shots) {
      if (!k.on) continue;
      const color = colorFor(k.move);
      if (k.move === 'root') {
        g.lineStyle(2, color, k.delay > 0 ? 0.4 : 0.95);
        g.beginPath();
        g.moveTo(k.x - 9, k.y + 6);
        g.lineTo(k.x - 4, k.y - 3);
        g.lineTo(k.x + 1, k.y + 1);
        g.lineTo(k.x + 8, k.y - 10);
        g.strokePath();
        continue;
      }
      g.lineStyle(k.move === 'quake' ? 3 : 2, color, 0.65);
      g.lineBetween(k.x - k.vx * 0.045, k.y - k.vy * 0.045, k.x, k.y);
      g.fillStyle(color, 0.91);
      if (['arrow', 'volley', 'feather'].includes(k.move))
        g.fillTriangle(
          k.x + Math.sign(k.vx) * 6,
          k.y,
          k.x - Math.sign(k.vx) * 3,
          k.y - 2,
          k.x - Math.sign(k.vx) * 3,
          k.y + 2
        );
      else {
        g.fillCircle(k.x, k.y, k.size * 0.75);
        g.fillStyle(0xffeed2, 0.12).fillCircle(k.x, k.y, k.size * 1.7);
      }
    }
    for (const m of this.marks) {
      m.t -= dt;
      const a = Math.max(0, m.t / m.max);
      g.lineStyle(1, m.color, a);
      if (m.type === 'slash') {
        const cx = m.x + m.dir * 6;
        for (let i = 0; i < 3; i++) {
          g.lineStyle(i === 1 ? 2 : 1, m.color, a * (1 - i * 0.2));
          g.beginPath();
          g.arc(
            cx,
            m.y,
            m.range * (0.61 + i * 0.09),
            m.dir > 0 ? -0.95 : 2.18,
            m.dir > 0 ? 0.78 : 3.93
          );
          g.strokePath();
        }
      } else if (m.type === 'gold' || m.type === 'guard')
        g.strokeCircle(m.x, m.y, 8 + (1 - a) * 33);
      else if (m.type === 'reward') {
        const x = m.x + (p.x - m.x) * (1 - a),
          y = m.y + (p.y - 18 - m.y) * (1 - a) - Math.sin(a * Math.PI) * 20;
        g.fillStyle(0xb46354, a).fillCircle(x, y, 3);
      }
    }
    this.marks = this.marks.filter((m) => m.t > 0);
    for (const a of this.puffs) {
      a.life -= dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy += 58 * dt;
      if (a.life > 0)
        g.fillStyle(a.c, a.life / a.max).fillRect(a.x, a.y, a.size, a.size);
    }
    this.puffs = this.puffs.filter((a) => a.life > 0);
    if (r.id === 0 || r.id === 4) {
      for (let i = 0; i < 24; i++) {
        const x = (i * 73 + t * (4 + (i % 4))) % r.width,
          y = r.floor + 16 + ((i * 9) % 40);
        g.lineStyle(1, 0xa0aeb0, 0.17);
        g.lineBetween(x, y, x + 5 + (i % 10), y);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = (i * 99.3 + t * (2 + (i % 3))) % (r.width + 15),
        y = r.floor - 20 - ((i * 47.3 + t * 2) % 230);
      g.fillStyle(i % 4 ? 0xc8d9ce : 0xf6cb83, 0.22 + 0.19 * Math.sin(i + t));
      g.fillRect(x, y, i % 4 ? 1 : 2, 1);
    }
    if (this.debug) {
      g.lineStyle(1, 0x66fda2);
      for (const b of [p, ...sim.enemies.filter((e) => e.mode !== 'gone')])
        g.strokeRect(b.x - b.w / 2, b.y - b.h, b.w, b.h);
      for (const b of r.platforms) g.lineBetween(b.x, b.y, b.x + b.w, b.y);
    }
  }
  drawWings(x: number, y: number, v: number) {
    const g = this.ink;
    for (const dir of [-1, 1]) {
      const lift = Math.sin(v * Math.PI) * 17;
      g.fillStyle(0x414753, 0.95);
      g.fillTriangle(x, y, x + dir * 32, y - 24 - lift, x + dir * 17, y + 2);
      for (let i = 0; i < 5; i++) {
        g.fillStyle(i % 2 ? 0x777a84 : 0x545f6a, 0.94);
        g.fillTriangle(
          x + dir * (5 + i * 4),
          y - 5 - i * 2,
          x + dir * (32 + i * 2),
          y - 23 + i * 5 - lift,
          x + dir * (15 + i * 2),
          y + i * 2
        );
      }
    }
  }
}
export function boot() {
  const scene = new LimboScene();
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'stage',
    width: W,
    height: H,
    backgroundColor: '#11191f',
    scene: [scene],
    pixelArt: true,
    roundPixels: true,
    render: { antialias: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    audio: { noAudio: true },
    banner: false,
  });
  return { scene, game };
}
