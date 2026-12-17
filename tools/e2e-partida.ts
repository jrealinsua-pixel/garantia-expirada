// M14d (c1), part of npm run e2e: a run left halfway waits on the title screen, and goes on from the
// entrance of its floor with what it carried. On its own, with its pictures in capturas/: node tools/e2e-partida.ts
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
  keyboard: { down(k: string): Promise<void>; up(k: string): Promise<void>; press(k: string): Promise<void> };
  mouse: { down(): Promise<void>; up(): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

const SAVE = "JSON.parse(localStorage.getItem('garantia-expirada/partida') ?? 'null')";
const world = (expr: string): string => `(() => { const w = window.__GE__.scene.world; const p = w.player; return ${expr}; })()`;

export async function keptRun(page: Page, url: string, shot: (name: string) => Promise<unknown>, tapKeys: (...keys: string[]) => Promise<void>): Promise<void> {
  const active = (scene: string): Promise<unknown> => page.waitForFunction(`window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('${scene}')`, undefined, { timeout: 20000 });
  const title = async (): Promise<void> => {
    await page.goto(url);
    await active('title');
    await page.waitForTimeout(400);
  };
  const onFloor = (level: number): Promise<unknown> =>
    page.waitForFunction(`(() => { const s = window.__GE__?.scene; return !!s && window.__GE_PHASER__.scene.isActive('game') && !s.leaving
      && !!s.world.floor && s.world.level === ${level} && !s.world.won; })()`, undefined, { timeout: 9000 });
  const slipAway = async (): Promise<void> => {
    for (let i = 0; i < 8 && (await page.evaluate<boolean>('!!window.__GE__.state().slip')); i++) {
      await page.mouse.down();
      await page.waitForTimeout(120);
      await page.mouse.up();
      await page.waitForTimeout(500);
    }
  };
  const ontoTheBelt = async (): Promise<void> => {
    await page.waitForFunction("window.__GE__ && window.__GE_PHASER__.scene.isActive('game') && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
    await page.waitForTimeout(400);
    await page.evaluate("(() => { const w = window.__GE__.scene.world; const b = w.room.belt; w.player.x = b.x + b.w / 2; w.player.y = b.y + b.h + 12; })()");
    await page.keyboard.down('w');
    await onFloor(1);
    await page.keyboard.up('w');
    await slipAway();
  };
  const must = (ok: unknown, why: string): void => {
    if (!ok) throw new Error(`Partida guardada: ${why}`);
  };
  await page.evaluate("localStorage.removeItem('garantia-expirada/partida')");
  await title();
  must(!(await page.evaluate<boolean>("window.__GE_PHASER__.scene.getScene('title').menu.items.some((i) => i.id === 'resumeRun')")), 'sin partida, la portada no debe ofrecer retomarla');
  await tapKeys('Enter');
  await ontoTheBelt();
  must((await page.evaluate<number>(`${SAVE}?.level`)) === 1, 'al empezar no se guarda');
  // Floor 1 is won with things in hand: floor 2 is kept before the report is even read.
  await page.evaluate(`(() => { const g = window.__GE__; g.giveItem('pila'); const w = g.scene.world; const p = w.player;
    w.noDamage = true; p.coupons = 9; p.hp = 3; w.lift = { x: p.x, y: p.y, t: 10 }; })()`);
  await page.waitForFunction(`${SAVE}?.level === 2`, undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Partida guardada: ganar la planta no guarda la siguiente'); });
  await page.waitForFunction('window.__GE__.scene.canAskNewUnit()', undefined, { timeout: 12000 });
  await tapKeys('r');
  await onFloor(2);
  const face = world("[w.seed, w.level, p.hp, p.coupons, p.items.join(), w.floor.layout.rooms.length, p.arsenal.map((a) => a.base.id).join()].join(' | ')");
  const before = await page.evaluate<string>(face);
  // Leaving from the pause menu says where it waits.
  await page.waitForTimeout(500);
  await tapKeys('Escape');
  await active('pause');
  await tapKeys('ArrowUp', 'Enter');
  await page.waitForTimeout(150);
  await shot('74a-partida-salir.png');
  await tapKeys('ArrowDown', 'Enter');
  await active('title');
  await page.waitForTimeout(400);
  await shot('74b-partida-portada.png');
  await tapKeys('ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('74c-partida-otra.png');
  await tapKeys('Escape');
  // The tab closed and opened again: it is still there.
  await title();
  await tapKeys('Enter');
  await onFloor(2);
  await page.waitForTimeout(1600);
  await shot('74d-partida-retomada.png');
  const after = await page.evaluate<string>(face);
  must(after === before, `no vuelve igual:\n  ${before}\n  ${after}`);
  must((await page.evaluate<number>('window.__GE__.scene.runBefore.kills + window.__GE__.scene.runBefore.seconds')) > 0, 'se pierde el tiempo de las plantas de antes');
  // A door does not go back to the save; and the end of the run takes it away.
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.player.coupons = 31; window.__GE__.scene.leaveRoom(); })()");
  await page.waitForTimeout(900);
  must((await page.evaluate<number>(world('p.coupons'))) === 31, 'cambiar de sala vuelve a cargar la partida');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; w.noDamage = false; p.hp = 1; p.invulnerable = 0;
    w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x - 10, y: p.y - 9, vx: 140, vy: 0, r: 2.5, life: 3, damage: 1, knockback: 0,
      color: 'red', age: 0, dir: 0, speed: 140, by: 'microondas' }); })()`);
  await page.waitForFunction(`${SAVE} === null`, undefined, { timeout: 4000 }).catch(() => { throw new Error('Partida guardada: una baja no la borra'); });
  await page.waitForFunction('window.__GE__.scene.canAskNewUnit()', undefined, { timeout: 12000 });
  await tapKeys('r');
  await page.waitForFunction("window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 9000 })
    .catch(() => { throw new Error('Partida guardada: tras la baja no se vuelve al Mostrador'); });
  console.log('La partida se guarda en cada planta, espera en la portada, vuelve igual y se borra con la baja.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  execSync('node tools/build.ts', { cwd: ROOT, stdio: 'inherit' });
  const out = join(ROOT, 'capturas');
  mkdirSync(out, { recursive: true });
  type Launched = { newPage(o: object): Promise<Page & { on(ev: string, cb: (e: Error) => void): void }>; close(): Promise<void> };
  const { chromium } = requirePackage<{ chromium: { launch(o: object): Promise<Launched> } }>('playwright', 'Instálalo con «npm install -g playwright».');
  const { server, url } = await serve(join(ROOT, 'dist'));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', (e) => {
      throw e;
    });
    await page.goto(url);
    const tapKeys = async (...keys: string[]): Promise<void> => {
      for (const k of keys) {
        await page.keyboard.press(k);
        await page.waitForTimeout(60);
      }
    };
    await keptRun(page, url, (name) => page.screenshot({ path: join(out, name) }), tapKeys);
  } finally {
    await browser.close();
    server.close();
  }
}
