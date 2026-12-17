// M14 (v4), part of npm run e2e: the Raqueta, the Despertador, the Yoyó, the Puntero and the Teléfono, each in
// the toaster's hand and doing what only it does.
// On its own, with its pictures in capturas/: node tools/e2e-armas-v4.ts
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

interface Case {
  id: string;
  shot: string;
  /** What has to be seen before taking the picture, with `w` the world and `seen` the events so far by type. */
  cond: string;
  /** Where the enemies stand, from the toaster. */
  spots: ReadonlyArray<readonly [number, number]>;
  /** Before firing. */
  setup?: string;
  /** Where it aims, if not at the first of them. */
  aim?: readonly [number, number];
}

const CASES: readonly Case[] = [
  // Bullets hanging in front of it, for the racket to find.
  { id: 'raqueta', shot: '19zd-raqueta.png', cond: 'seen.batted >= 1 && w.swings.some((s) => s.t > 0.06)', spots: [[44, -4], [38, 26], [150, -20]],
    setup: "window.__feed = () => { const n = w.bullets.filter((b) => b.owner === 'enemy').length; for (let i = n; i < 6; i++) w.bullets.push({ id: w.nextId++, " +
      "owner: 'enemy', x: w.player.x + 62, y: w.player.y - 50 + i * 17, vx: -60, vy: 0, r: 4, life: 3, damage: 1, knockback: 0, color: 'red', age: 0, dir: Math.PI, speed: 60, h: 7 }); };" },
  { id: 'despertador', shot: '19ze-despertador.png', cond: 'w.clocks.length >= 5 && !w.clocks.some((c) => c.ring !== undefined)', spots: [[90, -6], [112, 20], [180, 40]] },
  { id: 'yoyo', shot: '19zf-yoyo.png', cond: 'seen.hit >= 5 && w.bullets.some((b) => b.leash && !b.returning)', spots: [[88, 18], [112, -14]] },
  { id: 'puntero', shot: '19zg-puntero.png', cond: 'seen.ray >= 6 && s.v4.beams.length >= 1', spots: [[-120, -70], [-150, 90]], aim: [-200, -60] },
  { id: 'telefono', shot: '19zh-telefono.png', cond: 'seen.hungUp >= 1', spots: [[95, -6], [130, 45]],
    setup: 'window.__weak = true;' },
];

export async function weaponsV4(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  await page.goto(`${url}?semilla=armas-v4&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  for (const c of CASES) {
    // Over its pedestal, and F.
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.bullets = []; w.enemies = [];
      const k = w.pickups.find((p) => p.weapon === '${c.id}'); w.player.x = k.x; w.player.y = k.y; })()`);
    await page.waitForTimeout(150);
    await page.keyboard.press('f');
    await page.waitForFunction(`window.__GE__.scene.world.player.weapon.base.id === '${c.id}'`, undefined, { timeout: 4000 })
      .catch(() => { throw new Error(`No se ha cogido: ${c.id}`); });
    await page.waitForTimeout(350);
    if (c.id === 'despertador') await shot('19zi-ficha-despertador.png');
    await page.waitForFunction('!(window.__GE__.scene.card.bottom > 0)', undefined, { timeout: 12000 });
    // In the middle of the room, nothing in the way, with enemies that neither fall nor move.
    await page.evaluate(`(() => { const g = window.__GE__, s = g.scene, w = s.world; w.player.x = 250; w.player.y = 228; w.enemies.length = 0; w.dummies.length = 0; w.emitters = []; w.bullets = [];
      w.room.props = []; w.restockT = 1e9; window.__feed = null; window.__weak = false; ${c.setup ?? ''}
      const spots = ${JSON.stringify(c.spots)};
      spots.forEach(([dx, dy], i) => g.spawnIdle(['aspirador', 'microondas', 'batidora'][i % 3], w.player.x + dx, w.player.y + dy));
      window.__pins = w.enemies.map((e) => [e, e.x, e.y]);
      for (const e of w.enemies) e.def = { ...e.def, hp: window.__weak ? 6 : 9999 };
      window.__seen = {};
      if (!window.__spy4) { window.__spy4 = true; const read = () => {
        if (window.__feed) window.__feed();
        for (const e of s.world.events) window.__seen[e.type] = (window.__seen[e.type] || 0) + 1;
        for (const [e, x, y] of window.__pins) Object.assign(e, { x, y, vx: 0, vy: 0, state: 'idle', until: 999 });
        requestAnimationFrame(read); }; read(); } })()`);
    await page.waitForTimeout(450);
    const [dx, dy] = c.aim ?? c.spots[0]!;
    await page.evaluate(`(() => { const s = window.__GE__.scene, p = s.world.player; s.controls.override = { aimX: p.x + ${dx}, aimY: p.y - 18 + ${dy}, fire: true }; })()`);
    await page.waitForFunction(`(() => { const s = window.__GE__.scene, w = s.world, seen = window.__seen; return ${c.cond}; })()`, undefined, { timeout: 9000, polling: 16 })
      .catch(async () => { await shot('fallo-arma.png'); throw new Error(`${c.id}: no se ve lo suyo (${c.cond})`); });
    await shot(c.shot);
    if (c.id === 'despertador') {
      await page.waitForFunction('window.__seen.clockBoom >= 2', undefined, { timeout: 5000, polling: 16 });
      await shot('19zj-despertador-suena.png');
    }
    await page.evaluate('window.__GE__.scene.controls.override = null');
    await page.waitForTimeout(250);
  }
  console.log('Armas de la v4: la raqueta devuelve, los despertadores suenan, el yoyó se queda fuera, el puntero rebota y el teléfono cuelga.');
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
    await weaponsV4(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
