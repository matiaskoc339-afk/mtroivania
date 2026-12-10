import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir, readFile } from 'node:fs/promises';
const base = process.env.GAME_URL ?? 'http://127.0.0.1:3000/';
const output = process.env.CAPTURES_DIR;
const executablePath = process.env.CHROMIUM_BIN ?? '/usr/bin/chromium';
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const errors = [],
  broken = [];
if (output) await mkdir(output, { recursive: true });
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) broken.push(r.status() + ' ' + r.url());
  });
};
const page = await browser.newPage({ viewport: { width: 1365, height: 768 } });
watch(page);
const capture = async (name) => {
  if (output) await page.screenshot({ path: output + '/' + name + '.png' });
};
const check = async (fn, arg, timeout = 12000) =>
  page.waitForFunction(fn, arg, { timeout });
const get = async (fn) => page.evaluate(fn);
const press = async (key) => {
  await page.keyboard.down(key);
  await page.waitForTimeout(44);
  await page.keyboard.up(key);
  await page.waitForTimeout(65);
};
async function walkRight(fn, arg, timeout = 13000) {
  await page.keyboard.down('d');
  try {
    await check(fn, arg, timeout);
  } finally {
    await page.keyboard.up('d');
  }
}
try {
  await page.goto(base + '?debug');
  await check(() => window.limboDebug?.scene.ready);
  await page.evaluate(() => {
    window.limboDebug.scene.debug = false;
  });
  assert.ok(await page.getByRole('button', { name: 'Continuar' }).isDisabled());
  for (const [width, height] of [
    [1024, 576],
    [1280, 720],
    [1440, 900],
    [1365, 768],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await get(
        () =>
          document.querySelector('.title-nav').getBoundingClientRect().bottom <
          document.querySelector('.bottomline').getBoundingClientRect().top
      ),
      'El menú cabe a ' + width + ' × ' + height
    );
  }
  await capture('00-Menu');
  await page.getByRole('button', { name: 'Configuración' }).click();
  await page.getByRole('button', { name: 'Controles', exact: true }).click();
  await page.locator('[data-act="bind:jump"]').click();
  await press('v');
  assert.equal(await page.locator('[data-act="bind:jump"]').innerText(), 'V');
  await page.getByRole('button', { name: 'Restablecer controles' }).click();
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.getByRole('button', { name: 'Nueva partida' }).click();
  await check(() => window.limboDebug.scene.sim?.p.ground);
  assert.equal(await get(() => window.limboDebug.scene.sim.s.hp), 100);
  await capture('01-Embarcadero');
  await press('m');
  await page.getByRole('dialog', { name: 'Mapa del Limbo' }).waitFor();
  await page.locator('[data-act="marker:0"]').click();
  await press('m');
  await check(() => !window.limboDebug.panel);
  await press('Escape');
  await page.getByRole('dialog', { name: 'Pausa' }).waitFor();
  await press('Escape');
  await check(() => !window.limboDebug.panel);
  await walkRight(() => window.limboDebug.scene.sim.p.x > 239);
  await press('e');
  await page.getByRole('dialog', { name: 'Caronte' }).waitFor();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await walkRight(() => window.limboDebug.scene.sim.r.id === 1);
  await walkRight(() => window.limboDebug.scene.sim.p.x > 335);
  await press('e');
  await page.getByRole('dialog', { name: 'Santuario' }).waitFor();
  const saveKey = 'hell-mortis.limbo.manual.v1';
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), saveKey),
    null
  );
  await page.getByRole('button', { name: 'Recuperar vida' }).click();
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), saveKey),
    null
  );
  await page.getByRole('button', { name: 'Guardar partida' }).click();
  const saved = await page.evaluate((k) => localStorage.getItem(k), saveKey);
  assert.ok(saved);
  await capture('02-Santuario');
  await press('Escape');
  await check(() => !window.limboDebug.panel);
  await walkRight(() => window.limboDebug.scene.sim.r.id === 2);
  // Climb the three landings with actual movement and jump inputs.
  for (const [launch, height] of [[165, 38], [280, 76], [418, 114]]) {
    await walkRight(x => window.limboDebug.scene.sim.p.x >= x, launch);
    await page.keyboard.down('d');
    await page.keyboard.down('Space');
    try {
      await check(h => {
        const w = window.limboDebug.scene.sim;
        return w.p.ground && w.p.y === w.r.floor - h;
      }, height);
    } finally {
      await page.keyboard.up('Space');
      await page.keyboard.up('d');
    }
  }
  await walkRight(() => window.limboDebug.scene.sim.p.x >= 622);
  await capture('Escalinata');
  await press('e');
  await check(() => window.limboDebug.scene.sim.r.id === 3);
  await walkRight(() => {
    const w = window.limboDebug.scene.sim;
    return w.enemies[0].x - w.p.x < 41;
  });
  const canvas = page.locator('#stage canvas');
  await canvas.click({ position: { x: 400, y: 320 } });
  await check(() => {
    const w = window.limboDebug.scene.sim;
    return w.enemies[0].hp < w.enemies[0].max && w.attackCD <= 0;
  });
  await canvas.click({ position: { x: 400, y: 320 } });
  await check(() => !!window.limboDebug.scene.sim.nearbyKO());
  await capture('03-Noqueo');
  // Force the narrow post-hit window so the input-buffer regression is repeatable.
  await page.evaluate(() => { window.limboDebug.scene.sim.hitstop = 0.3; });
  await press('f');
  await check(() => !!window.limboDebug.scene.sim.s.form?.source);
  await capture('04-Posesion');
  await check(
    () => window.limboDebug.scene.sim.s.known.includes(1),
    null,
    30000
  );
  const earned = await get(() => window.limboDebug.scene.sim.s.blood);
  assert.equal(earned, 28);
  await press('q');
  await check(() => window.limboDebug.scene.sim.s.form?.kind === 1);
  await press('r');
  await check(
    () =>
      !window.limboDebug.scene.sim.s.form &&
      window.limboDebug.scene.sim.s.cool[1] > 0
  );
  await press('Tab');
  await page.getByRole('button', { name: 'Rasgos', exact: true }).click();
  await page.getByText('+5 % de daño humano.', { exact: true }).waitFor();
  await press('Tab');
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), saveKey),
    saved
  );
  // Reproducible fatal collision through the production damage/death path.
  await page.evaluate(() => {
    const scene = window.limboDebug.scene;
    scene.sim.iframes = 0;
    scene.sim.hitPlayer(200, 1, 'fist');
    scene.process();
  });
  await page.getByRole('dialog', { name: 'El precio del pasaje' }).waitFor();
  await check(
    () => window.limboDebug.scene.sim.r.id === 1 && !window.limboDebug.panel,
    null,
    6500
  );
  assert.deepEqual(
    await get(() => [
      window.limboDebug.scene.sim.s.blood,
      window.limboDebug.scene.sim.s.known,
      window.limboDebug.scene.sim.s.dead,
    ]),
    [0, [], []]
  );
  await page.reload();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await check(() => window.limboDebug.scene.sim?.r.id === 1);
  await page.evaluate(() => (window.limboDebug.scene.debug = false));
  // Render every region. Fixtures use the debug entry to select a chamber.
  for (const room of [6, 11, 18, 26, 30, 38, 44, 50, 54, 57, 62, 64, 67]) {
    await page.evaluate((id) => {
      const d = window.limboDebug,
        s = d.fresh();
      s.genesis = true;
      s.room = id;
      s.x = id === 64 ? 485 : id === 6 ? 365 : 300;
      if (id === 6) s.seen = [0, 1, 2, 3, 4, 5, 6];
      s.y = id === 6 ? 311 - 98 : 300;
      d.start(s, false);
      d.scene.debug = false;
    }, room);
    await check(() => {
      const s = window.limboDebug.scene;
      return s.back.texture.key === s.loadedRegion;
    });
    await page.waitForTimeout(160);
    if (room === 6) {
      await capture('Casa-de-la-Sal');
      await press('m');
      await page.getByRole('button', {name: 'Ver todo el mapa descubierto'}).click();
      const svg = page.locator('.mapwrap svg');
      const view = () => svg.evaluate(el => [el.viewBox.baseVal.x, el.viewBox.baseVal.width]);
      const original = await view();
      await svg.hover();
      await page.mouse.wheel(0, -120);
      await check(w => document.querySelector('.mapwrap svg').viewBox.baseVal.width < w, original[1]);
      const zoomed = await view();
      const rect = await svg.boundingBox();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y + 8, {steps: 5});
      await page.mouse.up();
      assert.notEqual((await view())[0], zoomed[0]);
      await page.getByRole('button', {name: 'Centrar en mi posición'}).click();
      await page.locator('[data-act="marker:6"]').click();
      assert.equal(await page.locator('[data-act="marker:6"]').getAttribute('aria-pressed'), 'true');
      await page.getByRole('button', {name: 'Ver todo el mapa descubierto'}).click();
      await capture('Mapa-de-la-Costa');
      await press('m');
    }
    if (room === 64) await capture('05-Aporion');
    if (room === 11) await capture('06-Bosque');
  }
  // UI fixtures for later chapters of the same route.
  await page.evaluate(() => {
    const d = window.limboDebug,
      v = d.fresh();
    Object.assign(v, {
      genesis: true,
      room: 1,
      x: 365,
      y: 311,
      blood: 1000,
      relics: [0],
      known: [3],
      equipped: [3, 0, 0, 0],
    });
    d.start(v, false);
  });
  await press('e');
  await page.getByRole('button', { name: 'Templado', exact: true }).click();
  await page
    .getByRole('button', { name: '400 de sangre', exact: true })
    .click();
  assert.equal(await get(() => window.limboDebug.scene.sim.s.grades[0]), 1);
  await page.getByRole('button', { name: 'Reliquias', exact: true }).click();
  await page.getByRole('button', { name: 'Equipar', exact: true }).click();
  assert.deepEqual(await get(() => window.limboDebug.scene.sim.s.worn), [0]);
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), saveKey),
    saved
  );
  await press('Escape');
  await page.evaluate(() => {
    const d = window.limboDebug,
      v = d.fresh();
    Object.assign(v, {
      genesis: true,
      room: 64,
      x: 682,
      y: 356,
      bosses: [19, 20, 21],
      slots: 2,
    });
    d.start(v, false);
  });
  await press('e');
  await page.getByRole('dialog', { name: 'Alas del Olvido' }).waitFor();
  await page.getByRole('button', { name: 'Continuar' }).click();
  assert.ok(await get(() => window.limboDebug.scene.sim.s.wings));
  await page.evaluate(() => {
    const w = window.limboDebug.scene.sim;
    w.enter(67, 681, 341);
  });
  if (process.env.LIMBO_END_FIXTURE) {
    const savedEnding = JSON.parse(
      await readFile(process.env.LIMBO_END_FIXTURE, 'utf8')
    );
    await page.evaluate(
      (state) => window.limboDebug.start(state, false),
      savedEnding
    );
  }
  await press('e');
  await page.getByRole('dialog', { name: 'I. LIMBO — SUPERADO' }).waitFor();
  await capture('07-Final');
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), saveKey),
    saved
  );
  await page.getByRole('button', { name: 'Regresar al Limbo' }).click();
  const measured = await page.evaluate(async () => {
    const frames = [];
    let last = performance.now();
    await new Promise((done) => {
      const next = (now) => {
        frames.push(now - last);
        last = now;
        if (frames.length >= 125) done();
        else requestAnimationFrame(next);
      };
      requestAnimationFrame(next);
    });
    frames.splice(0, 5);
    frames.sort((a, b) => a - b);
    return { medianMs: frames[60], p95Ms: frames[114] };
  });
  console.log('Muestra de fotogramas de Chromium', measured);
  if (process.env.PORTABLE_FILE) {
    // Deliver only the initial local HTML document. Block every subsequent network
    // request, including fonts and lazy region loads. file: URLs are managed on CI.
    const off = await browser.newContext({
      offline: true,
      viewport: { width: 1280, height: 720 },
    });
    const p = await off.newPage();
    watch(p);
    const requests = [];
    const standalone = await readFile(process.env.PORTABLE_FILE, 'utf8');
    const uri = new URL('offline-edition?debug', base).href;
    await p.route('**/*', async (route) => {
      const url = route.request().url();
      if (url === uri)
        await route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: standalone,
        });
      else if (/^https?:/.test(url)) {
        requests.push(url);
        await route.abort();
      } else await route.continue();
    });
    await p.goto(uri);
    await p.waitForFunction(() => window.limboDebug?.scene.ready);
    await p.getByRole('button', { name: 'Nueva partida' }).click();
    await p.waitForFunction(() => window.limboDebug?.scene.sim?.p.ground);
    await p.evaluate(() => {
      const d = window.limboDebug,
        v = d.fresh();
      v.room = 38;
      v.x = 125;
      v.y = 200;
      d.start(v, false);
    });
    await p.waitForFunction(
      () => window.limboDebug.scene.back.texture.key === 'library'
    );
    assert.deepEqual(requests, []);
    await off.close();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(broken, []);
  console.log(
    'Navegador verificado: menú, reasignación, movimiento, mapa, guardado, combate, posesión, transformación, muerte, carga y regiones.' +
      (process.env.PORTABLE_FILE ? ' Edición portátil verificada sin red.' : '')
  );
} finally {
  await browser.close();
}
