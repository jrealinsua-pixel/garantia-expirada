// M14 (v2), part of npm run e2e: the Molinillo, the Imanes, the Extintor, the Táper and the Datáfono,
// each picked up from its pedestal in the Sala de Pruebas and doing what only it does.
// On its own, with its pictures in capturas/: node tools/e2e-armas.ts
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';

/** What this needs of Playwright's page. */
interface Page {
  goto(url: string): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, opts?: { timeout: number; polling?: number }): Promise<unknown>;
  evaluate<T>(fn: string): Promise<T>;
  screenshot(o: { path: string }): Promise<unknown>;
  keyboard: { press(k: string): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

/** Weapon, its picture, what has to be seen before taking it, and where the enemies stand. */
const CASES: ReadonlyArray<readonly [string, string, string, string]> = [
  ['molinillo', '19r-molinillo.png', 'w.player.weapon.spin >= 0.95 && w.bullets.length >= 6', '[[470, 250], [500, 290]]'],
  ['imanes', '19s-imanes.png', 'window.__pulled >= 2', '[[440, 264], [470, 310], [480, 215], [510, 270]]'],
  ['extintor', '19t-extintor.png', 'window.__cut >= 3', '[[470, 264]]'],
  ['taper', '19u-taper.png', 'w.bullets.some((b) => b.lob && b.age > b.lob.time * 0.45) && w.steam.some((s) => s.stink)', '[[505, 252], [425, 225]]'],
  ['datafono', '19v-datafono.png', 'w.enemies.some((e) => e.plans && e.plans.length >= 2 && e.hitT <= 0)', '[[430, 264], [480, 225]]'],
];

export async function weaponsV2(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  await page.goto(`${url}?semilla=armas-v2&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  for (const [k, [id, name, cond, spots]] of CASES.entries()) {
    // Over its pedestal, and F.
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.bullets = [];
      w.enemies = [];
      const c = w.pickups.find((p) => p.weapon === '${id}'); w.player.x = c.x; w.player.y = c.y; })()`);
    await page.waitForTimeout(150);
    await page.keyboard.press('f');
    await page.waitForFunction(`window.__GE__.scene.world.player.weapon.base.id === '${id}'`, undefined, { timeout: 4000 })
      .catch(() => { throw new Error(`No se ha cogido: ${id}`); });
    await page.waitForTimeout(350);
    if (k === 3) await shot('19w-ficha-taper.png');
    // Enemies that neither fall nor do anything, where the case wants them; the room restocks them.
    await page.evaluate('window.__GE__.scene.world.player.x = 340; window.__GE__.scene.world.player.y = 290; window.__pulled = 0; window.__cut = 0; window.__pins = []');
    await page.waitForFunction("window.__GE__.scene.world.enemies.filter((e) => e.state !== 'gone' && !/bombilla|polilla/.test(e.def.id)).length >= 4", undefined, { timeout: 12000 });
    // Once its card is gone.
    await page.waitForFunction('!(window.__GE__.scene.card.bottom > 0)', undefined, { timeout: 12000 });
    await page.waitForTimeout(300);
    await page.evaluate(`(() => { const s = window.__GE__.scene, w = s.world; const spots = ${spots};
      w.room.props = w.room.props.filter((p) => p.x < 300 || p.x > 560 || p.y < 180);
      const es = w.enemies.filter((e) => e.state !== 'gone' && !/bombilla|polilla/.test(e.def.id)).slice(0, spots.length);
      w.enemies = es; w.emitters = []; w.bullets = [];
      es.forEach((e, i) => { e.def = { ...e.def, hp: 9999 }; e.damageTaken = 0; Object.assign(e, { x: spots[i][0], y: spots[i][1], vx: 0, vy: 0, state: 'idle', until: 999, t: 0 }); });
      w.dummies = []; window.__pins = '${id}' === 'imanes' ? [] : es.map((e, i) => [e, spots[i][0], spots[i][1]]);
      if ('${id}' === 'extintor') for (let i = 0; i < 14; i++) w.bullets.push({ id: w.nextId++, owner: 'enemy', x: 440 + (i % 5) * 13, y: 215 + i * 7,
        vx: -55, vy: 0, r: 3, life: 9, damage: 1, knockback: 0, color: i % 2 ? 'red' : 'cyan', age: 0, dir: Math.PI, speed: 55, h: 16 });
      if (!window.__spy) { window.__spy = true; const read = () => {
        for (const e of s.world.events) { if (e.type === 'pull') window.__pulled++; if (e.type === 'bulletCut') window.__cut++; }
        for (const [e, x, y] of window.__pins) { e.x = x; e.y = y; e.state = 'idle'; e.until = 999; }
        requestAnimationFrame(read); }; read(); }
      s.controls.override = { aimX: ${id === 'taper' ? 468 : 520}, aimY: ${id === 'taper' ? 246 : 252}, fire: true }; })()`);
    await page.waitForFunction(`(() => { const w = window.__GE__.scene.world; return ${cond}; })()`, undefined, { timeout: 9000, polling: 16 })
      .catch(async () => { await shot('fallo-arma.png'); throw new Error(`${id}: no se ve lo suyo (${cond})`); });
    await shot(name);
    await page.evaluate('window.__GE__.scene.controls.override = null');
    await page.waitForTimeout(250);
  }
  console.log('Armas de la v2: el molinillo coge velocidad, los imanes arrastran, el extintor apaga, el táper apesta y el datáfono cobra.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  execSync('node tools/build.ts', { cwd: ROOT, stdio: 'inherit' });
  const out = join(ROOT, 'capturas');
  mkdirSync(out, { recursive: true });
  type Launched = { newPage(o: object): Promise<Page>; close(): Promise<void> };
  const { chromium } = requirePackage<{ chromium: { launch(o: object): Promise<Launched> } }>('playwright', 'Instálalo con «npm install -g playwright».');
  const { server, url } = await serve(join(ROOT, 'dist'));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    await weaponsV2(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
