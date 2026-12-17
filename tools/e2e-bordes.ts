// M14f (f1) and (f3), part of npm run e2e: the rings round the enemy's bullets, and the arrows on the edge of the screen for who is about to attack out of
// sight and for the last ones left. On its own, with its pictures in capturas/: node tools/e2e-bordes.ts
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
  waitForTimeout(ms: number): Promise<void>;
}

const G = 'window.__GE__.scene';

export async function edges(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  await page.goto(`${url}?semilla=e2e&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  // The toaster in a corner; three enemies out of the picture, stopped, one of them winding up its shot.
  await page.evaluate(`(() => { const w = ${G}.world; w.noDamage = true; w.bullets = []; w.emitters = [];
    w.player.x = 60; w.player.y = 80; w.enemies = w.enemies.slice(0, 3);
    const put = [[w.room.w - 40, 60, 'walk'], [w.room.w - 60, w.room.h - 40, 'warn'], [200, w.room.h - 40, 'walk']];
    ${G}.edgeTest = setInterval(() => w.enemies.forEach((en, i) => { const [x, y, state] = put[i]; en.x = x; en.y = y; en.state = state; en.t = 0; en.until = 9; }), 8); })()`);
  const drawn = `${G}.edgeG.commandBuffer.length > 0`;
  await page.waitForFunction(drawn, undefined, { timeout: 5000 }).catch(() => { throw new Error('No hay flechas para los de fuera de cuadro'); });
  await page.waitForTimeout(900);
  await shot('35mf-flechas-borde.png');
  // Nobody out of the picture, no arrows.
  await page.evaluate(`(() => { clearInterval(${G}.edgeTest); ${G}.world.enemies = []; })()`);
  await page.waitForFunction(`!(${drawn})`, undefined, { timeout: 3000 }).catch(() => { throw new Error('Las flechas se quedan sin nadie a quien señalar'); });
  // (f3) With the option on, a white ring round every enemy bullet, and none round the toaster's.
  const opts = "'garantia-expirada/opciones'";
  const before = await page.evaluate<string | null>(`localStorage.getItem(${opts})`);
  await page.evaluate(`localStorage.setItem(${opts}, JSON.stringify({ ...JSON.parse(localStorage.getItem(${opts}) || '{}'), rings: true }))`);
  try {
    await page.goto(`${url}?semilla=e2e&sala=sala-pruebas`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate(`${G}.world.noDamage = true`);
    const ringed = `(() => { const s = ${G}; const n = s.world.bullets.filter((b) => b.owner === 'enemy' && !b.stuck).length;
      return n >= 3 && s.rings.pool.filter((r) => r.visible).length === n; })()`;
    await page.waitForFunction(ringed, undefined, { timeout: 20000, polling: 16 }).catch(() => { throw new Error('Las balas enemigas no llevan su aro'); });
    await shot('35mg-balas-con-aro.png');
  } finally {
    await page.evaluate(before === null ? `localStorage.removeItem(${opts})` : `localStorage.setItem(${opts}, ${JSON.stringify(before)})`);
  }
  console.log('Flechas en el borde: señalan al que va a atacar fuera de cuadro y a los últimos. Y las balas enemigas, con su aro.');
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
    await edges(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
