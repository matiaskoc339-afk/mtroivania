import './ui/style.css';
import { markup } from './core/assets';
import { boot, type Bridge } from './world/scene';
import { Soundscape } from './core/audio';
import { type Simulation, type Event as GameEvent } from './core/simulation';
import {
  defaults,
  keyName,
  labels,
  prefs,
  savePrefs,
  type Action,
} from './core/input';
import {
  add,
  buy,
  capacity,
  equipRelic,
  fresh,
  humanDamage,
  loadSave,
  manualSave,
  maxHP,
  restAtShrine,
  type State,
} from './core/state';
import { beast, bosses } from './data/bestiary';
import { relics, fragments, quests, techniques } from './data/items';
import { rooms, regions } from './data/world';
import { icon } from './ui/icons';
import { bindMap, miniMap, renderMap } from './ui/map';
const el = (id: string) => document.getElementById(id)!;
const title = el('title'),
  hudNode = el('hud'),
  overlay = el('overlay'),
  notice = el('notice');
const audio = new Soundscape();
const { scene, game } = boot();
let playing = false,
  panel = '',
  section = 'Resumen',
  shrine = false,
  ownedSave = false,
  backTo = '',
  settingsTab = 'Sonido',
  binding: Action | null = null,
  toastTimer = 0,
  deathTimer = 0;
let mapOverview = false;
let suppressPointerClickUntil = 0;
let noteTitle = '',
  noteBody = '',
  lastHUD = '',
  outcomeSeen = false;
const s = () => scene.sim.s;
const esc = (x: string) =>
  x.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const button = (act: string, txt: string, gold = false, disabled = false) =>
  '<button class="btn ' +
  (gold ? 'gold' : '') +
  '" data-act="' +
  act +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  txt +
  '</button>';
const key = (a: Action) => '<kbd>' + esc(keyName(prefs.keys[a])) + '</kbd>';
function toast(msg: string) {
  notice.textContent = msg;
  notice.className = 'show';
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (notice.className = ''), 2600);
}
function mainMenu() {
  playing = false;
  panel = '';
  binding = null;
  shrine = false;
  title.hidden = false;
  hudNode.hidden = overlay.hidden = true;
  notice.className = '';
  audio.paused = true;
  const save = loadSave(localStorage);
  markup(
    title,
    '<div class="title-frame"><b></b><b></b><b></b><b></b></div><header class="topline"><div class="topbrand"><img src="./assets/sigil.svg" alt=""><span>MENÚ PRINCIPAL</span></div><div class="utilities"><button class="utility" data-act="mute" title="' +
      (prefs.mute ? 'Activar sonido' : 'Silenciar') +
      '" aria-label="' +
      (prefs.mute ? 'Activar sonido' : 'Silenciar') +
      '">' +
      icon(prefs.mute ? 'mute' : 'volume', 17) +
      '</button><button class="utility" data-act="full" aria-label="Pantalla completa" title="Pantalla completa">' +
      icon('full', 16) +
      '</button></div></header>' +
      '<section class="title-content"><div class="eyebrow chapter">Círculo I<i></i>Limbo</div><h1 aria-label="Hell Mortis"><span>HELL</span><span>MORTIS</span></h1><p class="motto" lang="en">One soul. Nine circles. Endless forms.</p><nav class="title-nav" aria-label="Menú principal">' +
      '<button class="nav-item primary" data-act="new">' +
      icon('sword', 19) +
      'Nueva partida<span class="trail">' +
      icon('arrow', 19) +
      '</span></button>' +
      '<button class="nav-item" data-act="continue" ' +
      (save ? '' : 'disabled') +
      '>' +
      icon('save', 17) +
      'Continuar' +
      (save ? '' : '<span class="trail">' + icon('lock', 13) + '</span>') +
      '</button><button class="nav-item" data-act="settings">' +
      icon('settings', 18) +
      'Configuración</button><button class="nav-item" data-act="credits">' +
      icon('book', 18) +
      'Créditos</button></nav></section>' +
      '<footer class="bottomline"><div class="keyhints"><span><kbd>↑</kbd><kbd>↓</kbd> Navegar</span><span><kbd>↵</kbd> Seleccionar</span></div><div class="place">' +
      icon('location', 14) +
      'Orillas del Aqueronte</div></footer>' +
      Array.from(
        { length: 14 },
        (_, i) =>
          '<i class="ash" style="left:' +
          (36 + ((i * 17) % 58)) +
          '%;top:' +
          (23 + ((i * 11) % 64)) +
          '%;animation-delay:-' +
          i * 0.53 +
          's"></i>'
      ).join('')
  );
}
function frame(
  name: string,
  label: string,
  body: string,
  wide = false,
  close = true,
  extra = ''
) {
  overlay.hidden = false;
  markup(
    overlay,
    '<section role="dialog" aria-modal="true" aria-label="' +
      esc(name) +
      '" class="panel ' +
      (wide ? 'wide ' : '') +
      extra +
      '"><header class="panel-head"><div><div class="eyebrow">' +
      label +
      '</div><h2>' +
      name +
      '</h2></div>' +
      (close
        ? '<button class="close" aria-label="Volver" data-act="back">' +
          icon('close', 14) +
          '</button>'
        : '') +
      '</header><div class="panel-body">' +
      body +
      '</div></section>'
  );
  if (!binding)
    overlay
      .querySelector<HTMLElement>(
        '.btn.gold, .tab.selected, .row-button, .btn, .close'
      )
      ?.focus({ preventScroll: true });
}
function pauseSim() {
  if (playing) {
    scene.sim.blocked = true;
    scene.keys.clear();
  }
  audio.paused = true;
}
function resume() {
  panel = '';
  shrine = false;
  binding = null;
  overlay.hidden = true;
  audio.paused = false;
  if (playing) {
    scene.sim.blocked = false;
    scene.keys.clear();
    scene.acc = 0;
    scene.bridge.hud(scene.sim);
  }
}
function show(k: string) {
  pauseSim();
  panel = k;
  if (k === 'pause') {
    shrine = false;
    frame(
      'Pausa',
      'Hell Mortis',
      '<div class="rows">' +
        [
          ['resume', 'Reanudar'],
          ['inventory', 'Inventario'],
          ['map', 'Mapa del Limbo'],
          ['settings', 'Configuración'],
          ['quit', 'Volver al menú principal'],
        ]
          .map(
            ([a, b]) =>
              '<button class="row-button" data-act="' +
              a +
              '">' +
              b +
              icon('arrow', 16) +
              '</button>'
          )
          .join('') +
        '</div>'
    );
  }
  if (k === 'settings') settings();
  if (k === 'credits')
    frame(
      'Créditos',
      'Hell Mortis',
      '<p class="story">One soul. Nine circles. Endless forms.</p><div class="line"><span>Diseño y desarrollo</span><b>HELL MORTIS · I. LIMBO</b></div><div class="line"><span>Arte original</span><span>Ilustración asistida por IA y pixel art</span></div><div class="line"><span>Partitura y efectos</span><span>Síntesis original en Web Audio</span></div><div class="line"><span>Motor</span><span>Phaser 3 · TypeScript</span></div><div class="actions">' +
        button('back', 'Volver', true) +
        '</div>'
    );
  if (k === 'inventory' || k === 'shrine') {
    section = 'Resumen';
    shrine = k === 'shrine';
    inventory();
  }
  if (k === 'map') {
    frame(
      'Mapa del Limbo',
      regions[scene.sim.r.region],
      '<div class="pills"><span class="pill">' +
        scene.sim.r.name +
        '</span><span class="pill">' +
        s().seen.length +
        ' / ' +
        rooms.length +
        ' habitaciones</span></div>' +
        renderMap(s(), mapOverview),
      true, true, 'map-panel'
    );
    bindMap(overlay.querySelector('.mapwrap svg')!);
  }
  if (k === 'quit')
    frame(
      'Abandonar la partida',
      'Menú principal',
      '<p>El progreso posterior a tu último guardado manual se perderá al salir.</p><div class="actions">' +
        button('resume', 'Seguir jugando', true) +
        button('title', 'Salir al menú') +
        '</div>'
    );
}
function start(state: State, fromSave: boolean) {
  window.clearTimeout(toastTimer);
  notice.className = '';
  if (!scene.ready) {
    toast('Preparando el Limbo…');
    window.addEventListener('limbo-ready', () => start(state, fromSave), {
      once: true,
    });
    return;
  }
  window.clearTimeout(deathTimer);
  ownedSave = fromSave;
  playing = true;
  panel = '';
  shrine = false;
  lastHUD = '';
  title.hidden = overlay.hidden = true;
  hudNode.hidden = false;
  audio.start();
  audio.paused = false;
  scene.startWorld(state, bridge, audio);
  scene.keys.clear();
  scene.acc = 0;
  outcomeSeen = false;
}
function settings() {
  const tabs =
    '<div class="tabs">' +
    ['Sonido', 'Controles', 'Pantalla']
      .map(
        (t) =>
          '<button class="tab ' +
          (settingsTab === t ? 'selected' : '') +
          '" data-act="settingsTab:' +
          t +
          '">' +
          t +
          '</button>'
      )
      .join('') +
    '</div>';
  let body = '';
  if (settingsTab === 'Sonido')
    body =
      ['General', 'Música', 'Efectos', 'Ambiente']
        .map(
          (n, i) =>
            '<div class="line"><label for="vol' +
            i +
            '">' +
            n +
            '</label><input id="vol' +
            i +
            '" type="range" min="0" max="100" data-vol="' +
            i +
            '" value="' +
            Math.round(prefs.volume[i] * 100) +
            '"><span id="percent' +
            i +
            '">' +
            Math.round(prefs.volume[i] * 100) +
            ' %</span></div>'
        )
        .join('') +
      '<div class="actions">' +
      button(
        'mute',
        icon(prefs.mute ? 'mute' : 'volume') +
          (prefs.mute ? 'Activar sonido' : 'Silenciar')
      ) +
      '</div>';
  if (settingsTab === 'Controles')
    body =
      '<p>Selecciona una acción y pulsa su nueva tecla o botón del ratón. Esc cancela la asignación.</p>' +
      (Object.entries(labels) as [Action, string][])
        .map(
          ([a, n]) =>
            '<div class="line"><span>' +
            n +
            '</span>' +
            button(
              'bind:' + a,
              binding === a ? 'Pulsa una tecla…' : esc(keyName(prefs.keys[a]))
            ) +
            '</div>'
        )
        .join('') +
      '<div class="actions">' +
      button('resetkeys', 'Restablecer controles') +
      '</div>';
  if (settingsTab === 'Pantalla')
    body =
      '<div class="rows">' +
      button('full', icon('full') + 'Alternar pantalla completa') +
      button(
        'shake',
        'Sacudida de cámara · ' + (prefs.shake ? 'Activada' : 'Desactivada')
      ) +
      '</div>';
  frame('Configuración', 'Preferencias', tabs + body);
}
function inventory() {
  const st = s();
  const tabs = shrine
    ? [
        'Resumen',
        'Reliquias',
        'GÉNESIS',
        'Rasgos',
        'Templado',
        'Corazones',
        'Fragmentos',
        'Misiones',
      ]
    : [
        'Resumen',
        'Reliquias',
        'GÉNESIS',
        'Rasgos',
        'Corazones',
        'Fragmentos',
        'Misiones',
      ];
  let body =
    '<div class="tabs">' +
    tabs
      .map(
        (t) =>
          '<button class="tab ' +
          (section === t ? 'selected' : '') +
          '" data-act="section:' +
          t +
          '">' +
          t +
          '</button>'
      )
      .join('') +
    '</div>';
  const entry = (n: string, d: string, action = '', pic = 0) =>
    '<div class="entry">' +
    (pic ? '<img src="./assets/actor-' + pic + '.png" alt="">' : '') +
    '<span><b>' +
    n +
    '</b><small>' +
    d +
    '</small></span>' +
    action +
    '</div>';
  if (section === 'Resumen') {
    const task = !st.genesis
      ? 'Habla con Caronte en el muelle.'
      : !st.bosses.includes(19)
        ? 'Busca la Torre Derrumbada por la galería de espinas del bosque.'
        : !st.bosses.includes(20)
          ? 'Cruza el cementerio y alcanza la prisión de las almas.'
          : !st.bosses.includes(21)
            ? 'Remonta el pozo y atraviesa la catedral hasta el Camino del Juicio.'
            : !st.wings
              ? 'Absorbe el corazón que dejó Aporion.'
              : !st.completed
                ? 'Usa las alas para alcanzar la Puerta de Lujuria.'
                : 'Has cruzado la puerta. El Limbo sigue abierto a la exploración.';
    body += '<p>' + task + '</p>';
    body +=
      '<div class="pills"><span class="pill">' +
      icon('blood', 14) +
      ' ' +
      st.blood +
      ' de sangre</span><span class="pill">' +
      st.hp +
      ' / ' +
      maxHP(st) +
      ' PV</span><span class="pill">' +
      Math.round(humanDamage(st) * 10) / 10 +
      ' de daño humano</span></div>';
    body +=
      entry(
        'GÉNESIS',
        st.known.length +
          ' / 18 esencias asimiladas · ' +
          st.slots +
          ' ranura' +
          (st.slots === 1 ? '' : 's')
      ) +
      entry(
        'El Limbo',
        st.seen.length +
          ' / 68 habitaciones · ' +
          st.dead.length +
          ' enemigos eliminados · ' +
          st.bosses.length +
          ' / 3 jefes'
      );
    if (shrine)
      body +=
        '<div class="actions">' +
        button('save', icon('save') + 'Guardar partida', true) +
        button('rest', icon('shrine') + 'Recuperar vida') +
        '</div><p style="font-size:13px;margin-top:12px">Guardar fija este momento del mundo. Descansar solo recupera la vida.</p>';
  }
  if (section === 'Reliquias') {
    const used = st.worn.reduce((a, i) => a + relics[i][2], 0);
    body += '<p>Capacidad espiritual · ' + used + ' / ' + capacity(st) + '</p>';
    if (!st.relics.length)
      body +=
        '<p>Tu relicario está vacío. Busca ofrendas en los caminos laterales.</p>';
    for (const id of st.relics) {
      const item = relics[id];
      body += entry(
        item[0],
        item[1] +
          ' Coste ' +
          item[2] +
          '.' +
          (st.worn.includes(id) ? ' Equipada.' : ''),
        shrine
          ? button('wear:' + id, st.worn.includes(id) ? 'Retirar' : 'Equipar')
          : ''
      );
    }
  }
  if (section === 'GÉNESIS') {
    body +=
      '<div class="pills">' +
      st.equipped
        .slice(0, st.slots)
        .map(
          (v, i) =>
            '<span class="pill">' +
            (i + 1) +
            ' · ' +
            (v ? beast(v).name : 'Vacía') +
            '</span>'
        )
        .join('') +
      '</div>';
    if (!st.known.length)
      body +=
        '<p>Noquea a un enemigo, acércate y pulsa ' +
        key('possess') +
        '. Sobrevive en su cuerpo hasta completar la asimilación.</p>';
    for (const id of st.known) {
      const b = beast(id);
      body += entry(
        b.name,
        b.description +
          ' ' +
          b.hp +
          ' PV · ' +
          b.damage +
          ' daño · ' +
          b.duration +
          ' s.',
        shrine
          ? '<div class="actions">' +
              Array.from({ length: st.slots }, (_, i) =>
                button('equip:' + id + '-' + i, 'Ranura ' + (i + 1))
              ).join('') +
              '</div>'
          : '',
        id
      );
    }
  }
  if (section === 'Rasgos')
    body += st.known.length
      ? st.known
          .map((id) => entry(beast(id).name, beast(id).trait, '', id))
          .join('')
      : '<p>La primera asimilación de cada especie deja un rasgo permanente.</p>';
  if (section === 'Templado') {
    body += '<p>' + st.blood + ' de sangre disponible</p>';
    techniques.forEach((t, i) => {
      const g = st.grades[i],
        c = t.costs[g];
      body += entry(
        t.name + ' · ' + (g + 1),
        c
          ? t.grades[g] +
              '. ' +
              t.effects[g] +
              (g === 2 && !st.bosses.includes(20)
                ? ' Requiere derrotar al Verdugo.'
                : '') +
              (i === 4 && !st.wings ? ' Requiere el Corazón del Olvido.' : '')
          : 'Disciplina completada.',
        c
          ? button(
              'buy:' + i,
              c + ' de sangre',
              false,
              st.blood < c ||
                (g === 2 && !st.bosses.includes(20)) ||
                (i === 4 && !st.wings)
            )
          : ''
      );
    });
  }
  if (section === 'Corazones')
    body += st.wings
      ? entry(
          'Corazón del Olvido',
          'Alas del Olvido. Pulsa salto en el aire para desplegar las alas. Se recuperan al tocar el suelo.'
        )
      : '<p>Aún no has absorbido ningún corazón de guardián.</p>';
  if (section === 'Fragmentos')
    body += st.fragments.length
      ? st.fragments
          .map((i) => entry(fragments[i][0], fragments[i][1]))
          .join('')
      : '<p>Aún no has encontrado fragmentos del alma.</p>';
  if (section === 'Misiones') {
    let count = 0;
    quests.forEach((q, i) => {
      if (st.quests[i]) {
        count++;
        body += entry(
          q.name,
          st.quests[i] === 3
            ? 'Resuelta · ' + q.reward
            : st.quests[i] === 2
              ? 'Regresa con ' + q.npc.toLowerCase() + '.'
              : q.objective
        );
      }
    });
    if (!count)
      body += '<p>Habla con las almas que aún conservan su nombre.</p>';
  }
  frame(shrine ? 'Santuario' : 'Inventario', scene.sim.r.name, body, true);
}
function back() {
  if (binding) {
    binding = null;
    settings();
    return;
  }
  if (panel === 'death') {
    if (outcomeSeen) restore();
    return;
  }
  if (panel === 'ending') {
    resume();
    return;
  }
  if (panel === 'settings' || panel === 'credits') {
    if (backTo === 'pause' && playing) {
      show('pause');
      return;
    }
    if (!playing) {
      mainMenu();
      return;
    }
  }
  if (playing) resume();
  else mainMenu();
}
function restore() {
  window.clearTimeout(deathTimer);
  outcomeSeen = true;
  try {
    sessionStorage.setItem('hell-mortis.charon-seen', '1');
  } catch {}
  const save = ownedSave ? loadSave(localStorage) : null;
  start(save ?? fresh(), !!save);
}
function doAction(act: string) {
  const [cmd, arg] = act.split(':');
  if (cmd === 'new') {
    start(fresh(), false);
    return;
  }
  if (cmd === 'continue') {
    const sv = loadSave(localStorage);
    if (sv) start(sv, true);
    return;
  }
  if (cmd === 'full') {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => toast('Pantalla completa no disponible en esta ventana.'));
    return;
  }
  if (cmd === 'mute') {
    prefs.mute = !prefs.mute;
    audio.start();
    audio.volume();
    savePrefs();
    if (panel === 'settings') settings();
    else if (!playing) mainMenu();
    return;
  }
  if (cmd === 'settings' || cmd === 'credits') {
    backTo = playing ? 'pause' : 'title';
    settingsTab = 'Sonido';
    show(cmd);
    return;
  }
  if (cmd === 'back') {
    back();
    return;
  }
  if (cmd === 'settingsTab') {
    settingsTab = arg;
    binding = null;
    settings();
    return;
  }
  if (cmd === 'bind') {
    binding = arg as Action;
    settings();
    return;
  }
  if (cmd === 'resetkeys') {
    prefs.keys = { ...defaults };
    savePrefs();
    settings();
    return;
  }
  if (cmd === 'shake') {
    prefs.shake = !prefs.shake;
    savePrefs();
    settings();
    return;
  }
  if (!playing) return;
  const st = s();
  if (cmd === 'resume') {
    resume();
    return;
  }
  if (['pause', 'shrine', 'inventory', 'map', 'quit'].includes(cmd)) {
    show(cmd);
    return;
  }
  if (cmd === 'title') {
    mainMenu();
    return;
  }
  if (cmd === 'restore') {
    restore();
    return;
  }
  if (cmd === 'section') {
    section = arg;
    inventory();
    return;
  }
  if (cmd === 'mapZoom') {
    mapOverview = !mapOverview;
    show('map');
    return;
  }
  if (cmd === 'marker') {
    const id = Number(arg);
    if (st.seen.includes(id)) {
      if (st.markers.includes(id))
        st.markers = st.markers.filter((x) => x !== id);
      else st.markers.push(id);
    }
    overlay.querySelector(`[data-act="marker:${id}"]`)?.setAttribute('aria-pressed', String(st.markers.includes(id)));
    return;
  }
  if (!shrine || panel !== 'shrine') return;
  if (cmd === 'rest' && restAtShrine(st)) {
    audio.play('shrine');
    toast('Vida humana restaurada.');
    inventory();
  }
  if (cmd === 'save') {
    scene.sim.sync();
    try {
      if (manualSave(st, localStorage, true, scene.sim.snapshot())) {
        ownedSave = true;
        audio.play('shrine');
        toast('Partida guardada en ' + scene.sim.r.name + '.');
      }
    } catch {
      toast('El navegador no ha podido guardar la partida.');
    }
    inventory();
  }
  if (cmd === 'wear') {
    if (!equipRelic(st, +arg)) toast('Capacidad espiritual insuficiente.');
    inventory();
  }
  if (cmd === 'buy') {
    if (buy(st, +arg)) {
      audio.play('gain');
      toast('Técnica adquirida.');
    }
    inventory();
  }
  if (cmd === 'equip') {
    const [id, slot] = arg.split('-').map(Number);
    if (slot >= st.slots || !st.known.includes(id)) return;
    const old = st.equipped.indexOf(id);
    if (old !== -1 && old !== slot) st.equipped[old] = st.equipped[slot];
    st.equipped[slot] = id;
    audio.play('interact');
    inventory();
  }
}
function rebind(code: string) {
  if (!binding) return;
  const other = (Object.entries(prefs.keys) as [Action, string][]).find(
    ([a, k]) => k === code && a !== binding
  );
  if (other) prefs.keys[other[0]] = prefs.keys[binding];
  prefs.keys[binding] = code;
  binding = null;
  savePrefs();
  settings();
}
document.addEventListener('click', (e) => {
  if (e.detail && performance.now() < suppressPointerClickUntil) {
    e.preventDefault();
    return;
  }
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!btn || btn.hasAttribute('disabled')) return;
  e.preventDefault();
  doAction(btn.dataset.act!);
});
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!binding) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    suppressPointerClickUntil = performance.now() + 350;
    rebind('Mouse' + e.button);
  },
  true
);
document.addEventListener('input', (e) => {
  const v = e.target as HTMLInputElement;
  if (v.dataset.vol !== undefined) {
    prefs.volume[+v.dataset.vol] = Number(v.value) / 100;
    el('percent' + v.dataset.vol).textContent = v.value + ' %';
    audio.start();
    audio.volume();
    savePrefs();
  }
});
window.addEventListener(
  'keydown',
  (e) => {
    if (binding) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'Escape') {
        binding = null;
        settings();
      } else rebind(e.code);
      return;
    }
    if (playing && !panel) return;
    const scope = panel ? overlay : title;
    if (!panel && playing) return;
    if (
      e.code === 'Escape' ||
      (panel &&
        playing &&
        ((panel === 'map' && e.code === prefs.keys.map) ||
          (panel === 'inventory' && e.code === prefs.keys.inventory) ||
          (panel === 'pause' && e.code === prefs.keys.pause)))
    ) {
      e.preventDefault();
      if (panel) {
        e.stopImmediatePropagation();
        back();
      }
      return;
    }
    if (
      e.target instanceof HTMLInputElement &&
      ['ArrowLeft', 'ArrowRight'].includes(e.code)
    )
      return;
    const nodes = Array.from(
      scope.querySelectorAll<HTMLElement>(
        panel
          ? 'button:not(:disabled),input,[role=button]'
          : '.title-nav button:not(:disabled)'
      )
    );
    if (
      ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code) &&
      nodes.length
    ) {
      e.preventDefault();
      const i = nodes.indexOf(document.activeElement as HTMLElement);
      const n =
        i < 0
          ? 0
          : (i +
              (e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1) +
              nodes.length) %
            nodes.length;
      nodes[n].focus();
    }
    if (e.code === 'Tab' && panel && nodes.length) {
      const idx = nodes.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && idx <= 0) {
        e.preventDefault();
        nodes.at(-1)!.focus();
      } else if (!e.shiftKey && idx === nodes.length - 1) {
        e.preventDefault();
        nodes[0].focus();
      }
    }
    if (
      e.code === 'Enter' &&
      !(document.activeElement instanceof HTMLButtonElement)
    ) {
      e.preventDefault();
      const chosen = (document.activeElement as HTMLElement)?.dataset.act;
      if (chosen) doAction(chosen);
      else if (!panel) doAction('new');
      else if (panel === 'dialog') resume();
    }
  },
  true
);
window.addEventListener('blur', () => {
  if (playing && !panel && !document.fullscreenElement) show('pause');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing && !panel) show('pause');
});
function event(e: GameEvent) {
  if (e.type === 'hint')
    toast(
      e.text!.startsWith('Esencia asimilada')
        ? e.text +
            ' · ' +
            keyName(prefs.keys.transform) +
            ' para transformarte.'
        : e.text!
    );
  if (e.type === 'shrine') show('shrine');
  if (e.type === 'dialog') {
    noteTitle = e.text!;
    noteBody = e.sub!;
    pauseSim();
    panel = 'dialog';
    const sceneArt =
      e.text === 'El último recuerdo'
        ? '<div class="dissolve"><img src="./assets/actor-21.png" alt="Las alas del guardián se deshacen"><span></span></div>'
        : e.text === 'Alas del Olvido'
          ? '<div class="heart-sigil"><img src="./assets/crystal.png" alt="Corazón del Olvido"></div>'
          : '';
    frame(
      noteTitle,
      e.text === 'Alas del Olvido' ? 'Corazón de guardián' : 'Limbo',
      sceneArt +
        '<p class="story">' +
        esc(noteBody) +
        '</p><div class="dialog-foot">' +
        button('resume', 'Continuar ' + icon('arrow', 15), true) +
        '</div>',
      false,
      false
    );
  }
  if (e.type === 'ending') {
    pauseSim();
    panel = 'ending';
    frame(
      'I. LIMBO — SUPERADO',
      'HELL MORTIS',
      '<div class="ending-panel"><img src="./assets/sigil.svg" alt=""><p class="story">Ocho círculos permanecen bajo tus pies.</p><p>' +
        s().seen.length +
        ' habitaciones descubiertas · ' +
        s().known.length +
        ' esencias asimiladas</p><div class="actions">' +
        button('resume', 'Regresar al Limbo', true) +
        button('quit', 'Menú principal') +
        '</div></div>',
      false,
      false
    );
  }
  if (e.type === 'death') {
    pauseSim();
    panel = 'death';
    outcomeSeen = sessionStorage.getItem('hell-mortis.charon-seen') === '1';
    frame(
      'El precio del pasaje',
      'Caronte',
      '<div class="death-scene"><img src="./assets/boat.png" alt="La barca cruza el río"></div><p class="story">«Solo puedo llevarte hasta donde dejaste un recuerdo».</p>' +
        (outcomeSeen ? button('restore', 'Omitir travesía', true) : ''),
      false,
      false,
      'death-panel'
    );
    deathTimer = window.setTimeout(restore, 3900);
  }
}
function hud(sim: Simulation) {
  const st = sim.s,
    form = st.form,
    ko = sim.nearbyKO(),
    hit = sim.interactable(),
    boss = sim.bossActive
      ? sim.enemies.find((e) => e.kind > 18 && e.mode !== 'gone')
      : null;
  const tutorial = form
    ? key('attack') +
      ' Ataque &nbsp; ' +
      key('special') +
      ' Especial' +
      (form.source ? '' : ' &nbsp; ' + key('cancel') + ' Regresar')
    : st.room === 0
      ? st.genesis
        ? key('right') + ' Hacia el oratorio'
        : key('left') +
          ' ' +
          key('right') +
          ' Moverse &nbsp; ' +
          key('jump') +
          ' Saltar &nbsp; ' +
          key('interact') +
          ' Hablar con Caronte'
      : st.room === 1
        ? 'El santuario permite guardar manualmente.'
        : st.room === 3 && !st.dead.length
          ? key('attack') + ' Atacar &nbsp; ' + key('dodge') + ' Esquivar'
          : '';
  const knot = [
    st.room,
    st.hp,
    maxHP(st),
    st.blood,
    st.slot,
    st.slots,
    st.equipped.join(','),
    st.known.length,
    form?.kind,
    form?.source,
    form?.hp,
    Math.ceil((form?.time ?? 0) * 10),
    st.cool.map(Math.ceil).join(','),
    boss?.hp,
    boss?.phase,
    hit?.label,
    ko?.uid,
    tutorial,
  ].join('|');
  const dot = document.querySelector('#mini-position');
  if (dot) {
    dot.setAttribute('cx', String(sim.p.x));
    dot.setAttribute('cy', String(sim.p.y - sim.p.h / 2));
  }
  if (knot === lastHUD) return;
  lastHUD = knot;
  const bar = (pct: number, c = '') =>
    '<div class="bar ' +
    c +
    '"><i style="width:' +
    Math.max(0, Math.min(100, pct)) +
    '%"></i></div>';
  const slotUI = Array.from({ length: st.slots }, (_, i) => {
    const kind = st.equipped[i];
    return (
      '<div class="slot ' +
      (i === st.slot ? 'active' : '') +
      '" title="' +
      (kind ? beast(kind).name : 'Ranura vacía') +
      '">' +
      (kind
        ? '<img src="./assets/actor-' +
          kind +
          '.png" alt="' +
          beast(kind).name +
          '">'
        : icon('diamond', 20)) +
      (kind && st.cool[kind] > 0
        ? '<span class="cool">' + Math.ceil(st.cool[kind]) + '</span>'
        : '') +
      '<small>' +
      (i + 1) +
      '</small></div>'
    );
  }).join('');
  const prompt =
    ko && !form
      ? key('possess') + ' Poseer &nbsp; ' + key('attack') + ' Ejecutar'
      : hit
        ? key('interact') + ' ' + esc(hit.label)
        : '';
  markup(
    hudNode,
    '<div class="hudtop"><div class="healthbox"><div class="human-seal"><img src="./assets/sigil.svg" alt=""></div><div><div class="vital"><span class="tiny">Vida humana</span><strong>' +
      st.hp +
      ' / ' +
      maxHP(st) +
      '</strong></div>' +
      bar((st.hp / maxHP(st)) * 100) +
      '<div class="blood">' +
      icon('blood', 14) +
      st.blood +
      '</div>' +
      (form
        ? '<div class="formlife"><div class="tiny">' +
          beast(form.kind).name +
          ' · ' +
          form.hp +
          ' PV</div>' +
          bar((form.hp / form.max) * 100, 'ess') +
          '<div class="tiny">' +
          (form.source ? 'Asimilación' : 'Duración') +
          ' · ' +
          Math.ceil(form.time) +
          ' s</div>' +
          bar(
            (form.source
              ? 1 - form.time / form.total
              : form.time / form.total) * 100,
            'gold'
          ) +
          '</div>'
        : '') +
      '</div></div><div class="roomlabel"><span class="tiny">' +
      regions[sim.r.region] +
      '</span><b>' +
      sim.r.name +
      '</b>' + miniMap(sim.r, st, sim.p.x, sim.p.y - sim.p.h / 2) + '</div></div>' +
      '<div class="hudbottom"><div class="slots">' +
      slotUI +
      (st.equipped[st.slot] && !form
        ? '<span class="formkey">' +
          key('transform') +
          ' ' +
          beast(st.equipped[st.slot]).name +
          '</span>'
        : '') +
      '</div><div class="hudshort"><button data-act="map" aria-label="Mapa">' +
      icon('map', 16) +
      key('map') +
      '</button><button data-act="inventory" aria-label="Inventario">' +
      icon('book', 15) +
      key('inventory') +
      '</button><button data-act="pause" aria-label="Pausa">' +
      icon('pause', 14) +
      '</button></div></div>' +
      (prompt ? '<div class="prompt">' + prompt + '</div>' : '') +
      (boss
        ? '<div class="bossmeter">' +
          bosses[boss.kind - 19].name +
          ' · ' +
          ['I', 'II', 'III'][boss.phase - 1] +
          bar((boss.hp / boss.max) * 100) +
          '</div>'
        : tutorial
          ? '<div class="tutorial">' + tutorial + '</div>'
          : '')
  );
}
const bridge: Bridge = {
  active: () => playing && !panel,
  event,
  hud,
  menu: show,
};
if (new URLSearchParams(location.search).has('debug')) {
  scene.debug = true;
  Object.defineProperty(window, 'limboDebug', {
    value: {
      scene,
      game,
      start,
      fresh,
      action: doAction,
      get panel() {
        return panel;
      },
    },
  });
}
mainMenu();
