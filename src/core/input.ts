export const defaults = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  attack: 'Mouse0',
  special: 'Mouse2',
  dodge: 'ShiftLeft',
  interact: 'KeyE',
  possess: 'KeyF',
  transform: 'KeyQ',
  cancel: 'KeyR',
  inventory: 'Tab',
  map: 'KeyM',
  pause: 'Escape',
  slot1: 'Digit1',
  slot2: 'Digit2',
  slot3: 'Digit3',
  slot4: 'Digit4',
};
export type Action = keyof typeof defaults;
export const labels: Record<Action, string> = {
  left: 'Mover a la izquierda',
  right: 'Mover a la derecha',
  jump: 'Saltar',
  attack: 'Ataque básico',
  special: 'Ataque especial',
  dodge: 'Esquivar',
  interact: 'Interactuar',
  possess: 'Poseer',
  transform: 'Transformarse',
  cancel: 'Regresar',
  inventory: 'Inventario',
  map: 'Mapa',
  pause: 'Pausa',
  slot1: 'Ranura 1',
  slot2: 'Ranura 2',
  slot3: 'Ranura 3',
  slot4: 'Ranura 4',
};
export function keyName(s: string) {
  return (
    (
      {
        Space: 'Espacio',
        Mouse0: 'Clic izq.',
        Mouse2: 'Clic der.',
        Escape: 'Esc',
        ShiftLeft: 'Mayús',
        ArrowDown: '↓',
        ArrowUp: '↑',
        ArrowLeft: '←',
        ArrowRight: '→',
        Enter: 'Intro',
      } as Record<string, string>
    )[s] ?? s.replace(/^Key|^Digit/, '')
  );
}
export function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem('hell-mortis.preferences') || '{}');
  } catch {
    return {};
  }
}
const saved = readPrefs() ?? {};
const initialVolume = [0.78, 0.46, 0.7, 0.42];
export const prefs = {
  keys: { ...defaults, ...saved.keys } as Record<Action, string>,
  volume: initialVolume.map((v, i) =>
    Number.isFinite(saved.volume?.[i])
      ? Math.min(1, Math.max(0, Number(saved.volume[i])))
      : v
  ),
  mute: saved.mute === true,
  shake: saved.shake !== false,
};
export function savePrefs() {
  try {
    localStorage.setItem('hell-mortis.preferences', JSON.stringify(prefs));
  } catch {
    /* Preferences remain available in memory. */
  }
}
export class Controls {
  held = new Set<string>();
  pressed = new Set<string>();
  released = new Set<string>();
  constructor(public active: () => boolean) {
    window.addEventListener('keydown', (e) => {
      if (!this.active() || e.repeat) return;
      if (
        Object.values(prefs.keys).includes(e.code) ||
        ['ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK'].includes(e.code)
      ) {
        e.preventDefault();
        this.down(e.code);
      }
    });
    window.addEventListener('keyup', (e) => this.up(e.code));
    document.querySelector('#stage')!.addEventListener('pointerdown', (e) => {
      if (this.active()) {
        e.preventDefault();
        this.down('Mouse' + (e as PointerEvent).button);
      }
    });
    window.addEventListener('pointerup', (e) => this.up('Mouse' + e.button));
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => this.clear());
  }
  down(c: string) {
    if (!this.held.has(c)) this.pressed.add(c);
    this.held.add(c);
  }
  up(c: string) {
    if (this.held.delete(c)) this.released.add(c);
  }
  is(a: Action, set = this.held) {
    const alt: Partial<Record<Action, string>> = {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      attack: 'KeyJ',
      special: 'KeyK',
    };
    if (set.has(prefs.keys[a])) return true;
    const alias = alt[a];
    return (
      !!alias && set.has(alias) && !Object.values(prefs.keys).includes(alias)
    );
  }
  tap(a: Action) {
    return this.is(a, this.pressed);
  }
  finish() {
    this.pressed.clear();
    this.released.clear();
  }
  clear() {
    this.held.clear();
    this.finish();
  }
}
