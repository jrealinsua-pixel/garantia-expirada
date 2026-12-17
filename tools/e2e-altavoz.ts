// M14 (v7b), part of npm run e2e: the Altavoz Inteligente hearing a shot, filling up and answering.
// On its own, with its pictures in capturas/: node tools/e2e-altavoz.ts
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
  mouse: { move(x: number, y: number): Promise<void>; down(): Promise<void>; up(): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

const W = 'window.__GE__.scene.world';
const EN = `${W}.enemies.find((e) => e.def.id === 'altavoz')`;

export async function speaker(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  const until = (cond: string, why: string, timeout = 9000): Promise<unknown> =>
    page.waitForFunction(cond, undefined, { timeout, polling: 16 }).catch(() => { throw new Error(why); });
  await page.goto(`${url}?semilla=e2e-altavoz-5&sala=taller-expres&planta=2`);
  await until('window.__GE__ && window.__GE__.state().ready', 'No arranca', 20000);
  // Only the speaker, to the right of the toaster, in a room without furniture.
  await page.evaluate(`(() => { const w = ${W}; w.noDamage = true; w.room.props = []; w.emitters = []; w.bullets = [];
    const en = ${EN}; if (!en) throw new Error('No hay altavoz en la sala de la prueba');
    w.enemies = [en]; w.player.x = en.x < 240 ? en.x + 130 : en.x - 130; w.player.y = en.y + 10; en.def = { ...en.def, hp: 999 }; })()`);
  await page.waitForTimeout(400);
  await shot('35ma-altavoz-dormido.png');
  // Firing upwards, away from it.
  await page.mouse.move(480, 30);
  await page.mouse.down();
  await until(`(${EN}.volume || 0) > 0.55`, 'El altavoz no oye los disparos');
  // Off without a sound: it goes on to where the last shot was fired from, marked on the floor.
  await page.mouse.up();
  await page.evaluate(`(() => { const w = ${W}; w.player.y -= 70; })()`);
  await page.waitForTimeout(120);
  await shot('35mb-altavoz-oye.png');
  await page.mouse.down();
  await until(`${EN}.state === 'warn' && ${EN}.t > 0.35`, 'El altavoz no se llena');
  await shot('35mc-altavoz-lleno.png');
  await page.mouse.up();
  await until(`${EN}.state === 'brake'`, 'El altavoz no contesta');
  await shot('35md-altavoz-contesta.png');
  await until(`${EN}.state === 'walk' && ${EN}.heardAt`, 'Callado, no pregunta si sigues ahí');
  await page.waitForTimeout(250);
  await shot('35me-altavoz-sigues-ahi.png');
  console.log('Altavoz Inteligente: oye los disparos, se llena y contesta.');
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
    await speaker(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
