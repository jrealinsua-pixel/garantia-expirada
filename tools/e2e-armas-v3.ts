// M14 (v3), part of npm run e2e: the Tendedero, the Lector, the Dardos, the Tubo and the Tragaperras, each in
// the toaster's hand and doing what only it does.
// On its own, with its pictures in capturas/: node tools/e2e-armas-v3.ts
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
}

const CASES: readonly Case[] = [
  { id: 'tendedero', shot: '19x-tendedero.png', cond: 'w.bullets.some((b) => b.cord && b.cord.hits.length >= 2 && b.age > 0.5)', spots: [[70, 6], [64, -26], [130, 34], [185, -6]] },
  { id: 'lector', shot: '19y-lector.png', cond: 'w.player.scan && w.player.scan.n >= 6 && w.bullets.length >= 1', spots: [[110, -10], [130, 50]] },
  { id: 'dardos', shot: '19z-dardos.png', cond: 'w.darts.length >= 4 && w.bullets.length >= 1', spots: [[105, -8], [140, 45]] },
  { id: 'tubo', shot: '19za-tubo.png', cond: 'w.bullets.some((b) => b.flown > 170) && seen.hit >= 2', spots: [[225, 0]] },
  { id: 'tragaperras', shot: '19zb-tragaperras.png', cond: "w.bullets.filter((b) => b.prize === 'siete' && b.age > 0.2).length >= 8", spots: [[95, -10], [-90, 20], [20, 75]],
    setup: "const ws = w.player.weapon; const only = [{ ...ws.base.reels[3], count: 14 }]; ws.def = { ...ws.def, reels: only };" },
];

export async function weaponsV3(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  await page.goto(`${url}?semilla=armas-v3&sala=sala-pruebas`);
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
    if (c.id === 'lector') await shot('19zc-ficha-lector.png');
    await page.waitForFunction('!(window.__GE__.scene.card.bottom > 0)', undefined, { timeout: 12000 });
    // In the middle of the room, nothing in the way, with enemies that neither fall nor move.
    await page.evaluate(`(() => { const g = window.__GE__, s = g.scene, w = s.world; w.player.x = 250; w.player.y = 228; w.enemies.length = 0; w.dummies.length = 0; w.emitters = []; w.bullets = [];
      w.room.props = []; w.restockT = 1e9; ${c.setup ?? ''}
      const spots = ${JSON.stringify(c.spots)};
      spots.forEach(([dx, dy], i) => g.spawnIdle(['aspirador', 'microondas', 'batidora'][i % 3], w.player.x + dx, w.player.y + dy));
      window.__pins = w.enemies.map((e) => [e, e.x, e.y]);
      for (const e of w.enemies) e.def = { ...e.def, hp: 9999 };
      window.__seen = {};
      if (!window.__spy3) { window.__spy3 = true; const read = () => {
        for (const e of s.world.events) window.__seen[e.type] = (window.__seen[e.type] || 0) + 1;
        for (const [e, x, y] of window.__pins) Object.assign(e, { x, y, vx: 0, vy: 0, state: 'idle', until: 999 });
        requestAnimationFrame(read); }; read(); } })()`);
    await page.waitForTimeout(450);
    const [dx, dy] = c.spots[0]!;
    await page.evaluate(`(() => { const s = window.__GE__.scene, p = s.world.player; s.controls.override = { aimX: p.x + ${dx}, aimY: p.y - 18 + ${dy}, fire: true }; })()`);
    await page.waitForFunction(`(() => { const w = window.__GE__.scene.world, seen = window.__seen; return ${c.cond}; })()`, undefined, { timeout: 9000, polling: 16 })
      .catch(async () => { await shot('fallo-arma.png'); throw new Error(`${c.id}: no se ve lo suyo (${c.cond})`); });
    await shot(c.shot);
    await page.evaluate('window.__GE__.scene.controls.override = null');
    if (c.id === 'dardos') {
      // Over the darts: they go back in.
      await page.evaluate(`(() => { const w = window.__GE__.scene.world; const d = w.darts[0]; w.player.x = d.x; w.player.y = d.y; })()`);
      await page.waitForFunction('window.__seen.dartUp >= 1', undefined, { timeout: 4000 }).catch(() => { throw new Error('Los dardos no se recogen'); });
    }
    await page.waitForTimeout(250);
  }
  console.log('Armas de la v3: el tendedero barre, el lector sube el precio, los dardos se recogen, el tubo crece y la tragaperras paga.');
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
    await weaponsV3(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
