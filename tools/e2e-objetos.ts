// M14 (v5b) and (v6), part of npm run e2e: the active items and the passive ones of those batches, seen
// at work. On its own, with its pictures in capturas/: node tools/e2e-objetos.ts
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';

/** What this needs of Playwright's page. */
interface Page {
  goto(url: string): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, opts?: { timeout: number }): Promise<unknown>;
  evaluate<T>(fn: string): Promise<T>;
  screenshot(o: { path: string }): Promise<unknown>;
  keyboard: { press(k: string): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

/** `n` slow enemy bullets round the toaster, `r` px away, flying at it; fired by the last enemy. */
const ringOf = (n: number, r: number): string => `(() => { const w = window.__GE__.scene.world; const p = w.player; const from = w.enemies.at(-1);
  for (let i = 0; i < ${n}; i++) { const a = (i / ${n}) * Math.PI * 2 + 0.2;
    w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x + Math.cos(a) * ${r}, y: p.y - 9 + Math.sin(a) * ${r}, vx: -Math.cos(a) * 25, vy: -Math.sin(a) * 25,
      r: 4, life: 6, damage: 1, knockback: 0, color: i % 2 ? 'red' : 'cyan', age: 0, dir: a + Math.PI, speed: 25, h: 8, by: 'aspirador', from: from && from.id }); } })()`;

export async function itemsV5b(page: Page, url: string, shot: (name: string) => Promise<unknown>, tapKeys: (...keys: string[]) => Promise<void>): Promise<void> {
  const open = async (query: string, setup: string): Promise<void> => {
    await page.goto(`${url}?${query}`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; ${setup} })()`);
  };
  // Waits (frame by frame) until `cond` holds, and then `ms` more, so the picture catches the moment.
  const until = async (cond: string, what: string, ms = 0): Promise<void> => {
    await page.waitForFunction(cond, undefined, { timeout: 6000 }).catch(() => { throw new Error(what); });
    if (ms) await page.waitForTimeout(ms);
  };
  // The passive ones on the toaster, rolling: the trail of tacks.
  await open('semilla=e2e-v5b&sala=sala-pruebas', `w.player.x = 300; w.player.y = 300; w.player.coupons = 18;
    for (const id of ['airbag-segunda-mano', 'monedero-electronico', 'caja-chinchetas']) g.giveItem(id);`);
  await page.waitForTimeout(1000);
  await shot('20g-objeto-v5b.png');
  await page.evaluate('window.__GE__.scene.controls.override = { aimX: 420, aimY: 300, moveX: 1, roll: true }');
  await until("window.__GE__.scene.world.bullets.filter((b) => b.look === 'tack').length >= 4", 'La voltereta no deja chinchetas');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await page.waitForTimeout(350);
  await shot('20h-chinchetas.png');
  // A blow with enemies close by: the airbag.
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; const p = w.player; w.enemies.length = 0; w.dummies.length = 0; w.bullets.length = 0;
    for (const [id, dx, dy] of [['aspirador', 45, 5], ['microondas', -50, 12], ['batidora', 10, -45]]) g.spawnIdle(id, p.x + dx, p.y + dy); })()`);
  await page.waitForTimeout(300);
  await page.evaluate(ringOf(8, 70));
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.invulnerable = 0; })()`);
  await page.evaluate(ringOf(1, 3));
  await until('window.__GE__.scene.world.player.invulnerable > 0', 'La bala no hiere', 60);
  await shot('20i-airbag.png');
  // Bullets all round, sent back to the sender.
  await open('semilla=e2e-v5b&sala=sala-pruebas', `w.player.x = 300; w.player.y = 300; g.giveActive('remitente');`);
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.enemies.length = 0; w.dummies.length = 0; w.bullets.length = 0;
    g.spawnIdle('aspirador', w.player.x + 150, w.player.y - 30); })()`);
  await page.waitForTimeout(500);
  await page.evaluate(ringOf(12, 75));
  await page.waitForTimeout(250);
  await shot('20j-remitente-antes.png');
  await tapKeys('KeyQ');
  await until("window.__GE__.scene.world.bullets.some((b) => b.look === 'returned')", 'Devuélvase al Remitente no devuelve nada', 60);
  await shot('20k-remitente.png');
  // The shop, its goods swapped for others.
  await open('semilla=e2e-v5b&sala=tienda', `g.giveActive('cambio'); const k = w.pickups.find((p) => p.kind === 'objeto'); w.player.x = k.x; w.player.x -= 34; w.player.y = k.y + 6;`);
  const goods = 'window.__GE__.scene.world.pickups.filter((k) => k.price && k.item).map((k) => k.item).join()';
  await page.waitForTimeout(400);
  await shot('20l-cambio-antes.png');
  const before = await page.evaluate<string>(goods);
  await tapKeys('KeyQ');
  await page.waitForTimeout(250);
  await shot('20m-cambio.png');
  await page.waitForTimeout(900);
  await shot('20n-cambio-despues.png');
  const after = await page.evaluate<string>(goods);
  if (before === after) throw new Error(`Cambio sin Ticket no cambia nada: ${before}`);
  console.log(`Objetos (v5b): chinchetas, airbag, balas devueltas y cambio en la tienda (${before} → ${after}).`);
}

/** M14 (v6): the satellite, the drone, the gas of whoever falls, the fault light with the rubber feet, and the small ad. */
export async function itemsV6(page: Page, url: string, shot: (name: string) => Promise<unknown>, tapKeys: (...keys: string[]) => Promise<void>): Promise<void> {
  const open = async (query: string, setup: string): Promise<void> => {
    await page.goto(`${url}?${query}`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies.length = 0; ${setup} })()`);
  };
  const until = async (cond: string, what: string, ms = 0): Promise<void> => {
    await page.waitForFunction(cond, undefined, { timeout: 8000 }).catch(() => { throw new Error(what); });
    if (ms) await page.waitForTimeout(ms);
  };
  const W = 'window.__GE__.scene.world';
  const solo = 'w.dummies.length = 0; w.pickups.length = 0; w.player.x = 300; w.player.y = 300;';
  // Feet down and the light on: two hearts short, standing still.
  await open('semilla=e2e-v6&sala=sala-pruebas', `${solo} for (const id of ['piloto-averia', 'patas-antideslizantes']) g.giveItem(id);`);
  await page.waitForTimeout(300);
  await page.evaluate(`${W}.player.hp -= 4`);
  await until(`(${W}.player.plantT || 0) > 0.4`, 'Las patas no se apoyan', 250);
  await shot('20o-piloto-y-patas.png');
  // The drone delivers with nobody aiming, and the satellite goes round.
  await open('semilla=e2e-v6&sala=sala-pruebas', `${solo} for (const id of ['dron-reparto', 'satelite-averiado']) g.giveItem(id); g.spawnIdle('microondas', 420, 280);`);
  await until(`${W}.bullets.some((b) => b.look === 'parcel' && b.age > 0.12)`, 'El dron no reparte');
  await shot('20p-dron-y-satelite.png');
  // A ring of bullets: the satellite stops one and goes dark.
  await page.evaluate(ringOf(14, 60));
  await until(`${W}.player.orbit.rest > 0`, 'El satélite no para ninguna', 50);
  await shot('20q-satelite-para.png');
  // One falls among others: the gas.
  await open('semilla=e2e-v6&sala=sala-pruebas', `${solo} g.giveItem('bombona-camping');
    for (const [id, x, y] of [['aspirador', 400, 290], ['bombilla', 425, 310], ['batidora', 385, 315]]) g.spawnIdle(id, x, y);`);
  await page.waitForTimeout(300);
  await page.evaluate(`(() => { const en = ${W}.enemies[0]; en.damageTaken = en.def.hp; })()`);
  await until(`!(${W}.gas || []).length && ${W}.enemies.some((e) => e.damageTaken > 0)`, 'La bombona no explota', 90);
  await shot('20r-bombona.png');
  // What lies on the floor, sold.
  await open('semilla=e2e-v6&planta=1', `g.giveActive('vendo'); const p = w.player;
    for (const [kind, id, dx] of [['objeto', 'garantia', -30], ['arma', 'grapadora', 30]]) w.pickups.push({ id: w.nextId++, kind, value: 1,
      x: p.x + dx, y: p.y - 12, vx: 0, vy: 0, age: 1, ...(kind === 'arma' ? { weapon: id } : { item: id }) });`);
  await page.waitForTimeout(400);
  await shot('20s-vendo-antes.png');
  const before = await page.evaluate<number>(`${W}.player.coupons`);
  await tapKeys('KeyQ');
  await until(`${W}.pickups.some((k) => k.kind === 'cupon')`, 'Vendo por No Usar no vende', 120);
  await shot('20t-vendo.png');
  await until(`${W}.player.coupons > ${before} + 10`, 'Los cupones no llegan');
  console.log('Objetos (v6): piloto, patas, dron, satélite, bombona y venta de lo que sobra.');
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
    const tapKeys = async (...keys: string[]): Promise<void> => {
      for (const k of keys) {
        await page.keyboard.press(k);
        await page.waitForTimeout(60);
      }
    };
    for (const part of [itemsV5b, itemsV6]) await part(page, url, (name) => page.screenshot({ path: join(out, name) }), tapKeys);
  } finally {
    await browser.close();
    server.close();
  }
}
