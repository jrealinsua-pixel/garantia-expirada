// M14d (c2), part of npm run e2e: a run with nothing but a gamepad, from the title to the report and back.
// On its own, with its pictures in capturas/: node tools/e2e-mando.ts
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

/** A pretend pad: __PAD__ holds its buttons and sticks, __RUMBLE__ the shakes it has been asked for. */
const PLUG = (id: string): string => `(() => {
  window.__RUMBLE__ = [];
  const pad = window.__PAD__ = { id: '${id}', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0],
    vibrationActuator: { playEffect: (kind, o) => { window.__RUMBLE__.push(o); return Promise.resolve('complete'); } } };
  navigator.getGamepads = () => [pad];
})()`;

export async function gamepadRun(page: Page, url: string, shot: (name: string) => Promise<unknown>): Promise<void> {
  const must = (ok: unknown, why: string): void => {
    if (!ok) throw new Error(`Con el mando: ${why}`);
  };
  const active = (scene: string): Promise<unknown> => page.waitForFunction(`window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('${scene}')`, undefined, { timeout: 20000 });
  const set = (i: number, on: boolean): Promise<unknown> => page.evaluate(`window.__PAD__.buttons[${i}].pressed = ${on}`);
  const press = async (i: number, ms = 110): Promise<void> => {
    await set(i, true);
    await page.waitForTimeout(ms);
    await set(i, false);
    await page.waitForTimeout(110);
  };
  const stick = (n: 0 | 2, x: number, y: number): Promise<unknown> => page.evaluate(`(() => { window.__PAD__.axes[${n}] = ${x}; window.__PAD__.axes[${n + 1}] = ${y}; })()`);
  const texts = (scene: string): Promise<string> =>
    page.evaluate<string>(`window.__GE_PHASER__.scene.getScene('${scene}').children.list.filter((o) => o.type === 'BitmapText' && o.visible && o.alpha > 0).map((o) => o.text).join(' | ')`);
  const [A, B, LB, RT, START, UP, DOWN] = [0, 1, 4, 7, 9, 12, 13];
  const KEYBOARD = /\bESC\b|INTRO|WASD|ESPACIO|RAT[ÓO]N|\bCLIC\b/i;

  await page.evaluate("['partida', 'opciones'].forEach((k) => localStorage.removeItem('garantia-expirada/' + k))");
  await page.goto(url);
  await active('title');
  must(KEYBOARD.test(await texts('title')), 'sin mando, la portada debe nombrar las teclas');
  await page.evaluate(PLUG('Xbox 360 Controller'));
  await press(DOWN);
  await press(UP);
  must(!KEYBOARD.test(await texts('title')), `la portada sigue nombrando teclas: ${await texts('title')}`);
  await shot('75a-mando-portada.png');
  // Held down, the cross goes on by itself.
  const at = (): Promise<number> => page.evaluate<number>("window.__GE_PHASER__.scene.getScene('title').menu.index");
  await press(DOWN, 750);
  must((await at()) >= 3, `la cruceta no repite al mantenerla (${await at()})`);
  while ((await at()) !== 0) await press(DOWN, 60);
  await press(A);
  await page.waitForFunction("window.__GE__ && window.__GE_PHASER__.scene.isActive('game') && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  await page.waitForTimeout(700);
  must(!KEYBOARD.test(await texts('game')), `el Mostrador nombra teclas: ${await texts('game')}`);
  await shot('75b-mando-mostrador.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const b = w.room.belt; w.player.x = b.x + b.w / 2; w.player.y = b.y + b.h + 12; })()");
  await stick(0, 0, -1);
  await page.waitForFunction('!!window.__GE__.scene.world.floor && !!window.__GE__.state().slip', undefined, { timeout: 9000 });
  await stick(0, 0, 0);
  await page.waitForTimeout(500);
  must(!KEYBOARD.test(await texts('game')), `la ficha nombra teclas: ${await texts('game')}`);
  for (let i = 0; i < 8 && (await page.evaluate<boolean>('!!window.__GE__.state().slip')); i++) {
    await press(LB);
    await page.waitForTimeout(450);
  }
  // Somebody a little off the stick's line: the shots go to it all the same, and are felt.
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; const p = w.player; w.noDamage = true; w.room.props = w.room.props.filter((o) => o.y < p.y - 60);
    g.spawnIdle('mando', p.x + 110, p.y + 12); window.__RUMBLE__.length = 0; })()`);
  await stick(2, 1, 0.2);
  await page.waitForTimeout(250);
  await set(RT, true);
  await page.waitForTimeout(900);
  await shot('75c-mando-planta.png');
  await set(RT, false);
  await stick(2, 0, 0);
  must((await page.evaluate<number>('window.__GE__.state().enemyDamage')) > 0 || (await page.evaluate<number>('window.__GE__.state().kills')) > 0, 'los disparos no llegan a quien está casi en línea');
  must((await page.evaluate<number>('window.__RUMBLE__.length')) > 0, 'no vibra al disparar');
  must(await page.evaluate<boolean>("window.__GE__.scene.controls.mode === 'pad'"), 'la mira no es la del mando');
  // Through a door, the aim is still the pad's.
  await page.evaluate('window.__GE__.scene.leaveRoom()');
  await page.waitForTimeout(900);
  must(await page.evaluate<boolean>("window.__GE__.scene.controls.mode === 'pad'"), 'al cambiar de sala la mira vuelve al ratón');
  // Pause, the options, and back.
  await press(START);
  await active('pause');
  must(!KEYBOARD.test(await texts('pause')), `la pausa nombra teclas: ${await texts('pause')}`);
  while ((await page.evaluate<string>("window.__GE_PHASER__.scene.getScene('pause').menu.current.id")) !== 'options') await press(DOWN, 60);
  await press(A);
  await page.waitForTimeout(150);
  await shot('75d-mando-opciones.png');
  await press(B);
  await press(B);
  await page.waitForFunction("!window.__GE_PHASER__.scene.isActive('pause')", undefined, { timeout: 3000 });
  // Down, and from the report: B to the title.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; w.noDamage = false; p.hp = 1; p.invulnerable = 0;
    w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x - 10, y: p.y - 9, vx: 140, vy: 0, r: 2.5, life: 3, damage: 1, knockback: 0,
      color: 'red', age: 0, dir: 0, speed: 140, by: 'microondas' }); })()`);
  await page.waitForFunction('window.__GE__.scene.canAskNewUnit()', undefined, { timeout: 12000 });
  await page.waitForTimeout(400);
  must(!KEYBOARD.test(await texts('game')), `el parte nombra teclas: ${await texts('game')}`);
  await shot('75e-mando-parte.png');
  await press(B);
  await active('title');
  // A key pressed, and the texts are the keyboard's again.
  await page.evaluate("window.__PAD__.id = 'DualSense Wireless Controller (Vendor: 054c)'");
  await press(DOWN);
  must(/CRUZ/i.test(await texts('title')), 'un mando de PlayStation debe tener sus botones');
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(100);
  must(KEYBOARD.test(await texts('title')), 'al volver al teclado, los textos no vuelven');
  await page.evaluate(`(() => { navigator.getGamepads = () => []; localStorage.removeItem('garantia-expirada/partida'); })()`);
  console.log('Con el mando: de la portada al parte sin nombrar una tecla, con ayuda de puntería y vibración.');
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
    await page.goto(url);
    await gamepadRun(page, url, (name) => page.screenshot({ path: join(out, name) }));
  } finally {
    await browser.close();
    server.close();
  }
}
