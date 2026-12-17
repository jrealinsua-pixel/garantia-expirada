// npm run e2e: builds the game, opens it in headless Chromium, plays ~30 s with simulated
// keyboard and mouse, and saves screenshots to capturas/. Fails on page errors or if the game
// does not react to input.
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';
import { weaponsV2 } from './e2e-armas.ts';
import { weaponsV3 } from './e2e-armas-v3.ts';
import { speaker } from './e2e-altavoz.ts';
import { music } from './e2e-musica.ts';
import { edges } from './e2e-bordes.ts';
import { weaponsV4 } from './e2e-armas-v4.ts';
import { waitingRoom } from './e2e-espera.ts';
import { gamepadRun } from './e2e-mando.ts';
import { keptRun } from './e2e-partida.ts';
import { itemsV5b, itemsV6 } from './e2e-objetos.ts';
import { CHARACTERS } from '../src/data/characters.ts';
import { ROSTER } from '../src/data/unlocks.ts';

interface State {
  ready: boolean;
  tick: number;
  x: number;
  y: number;
  ammo: number;
  bullets: number;
  rolling: boolean;
  dummyDamage: number;
  warnings: number;
  charges: number;
  enemyDamage: number;
  fps: number;
  shots: number;
  kills: number;
  coupons: number;
  pickups: number;
  hp: number;
  over: boolean;
  report: string[];
  slip: { read: boolean; stamped: boolean; text: string } | null;
}

interface Page {
  goto(url: string): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, opts?: { timeout: number }): Promise<unknown>;
  evaluate<T>(fn: string): Promise<T>;
  screenshot(o: { path: string }): Promise<unknown>;
  keyboard: { down(k: string): Promise<void>; up(k: string): Promise<void>; press(k: string): Promise<void> };
  mouse: { move(x: number, y: number, o?: { steps: number }): Promise<void>; down(): Promise<void>; up(): Promise<void>; wheel(dx: number, dy: number): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
  on(ev: string, cb: (x: { message?: string; type?: () => string; text?: () => string }) => void): void;
}
interface Browser {
  newPage(o: { viewport: { width: number; height: number } }): Promise<Page>;
  close(): Promise<void>;
}
interface Playwright {
  chromium: { launch(o?: object): Promise<Browser> };
}

const seconds = Number(process.env.E2E_SECONDS ?? 30);
const out = join(ROOT, 'capturas');
mkdirSync(out, { recursive: true });

execSync('node tools/build.ts', { cwd: ROOT, stdio: 'inherit' });
const { chromium } = requirePackage<Playwright>('playwright', 'Instálalo con «npm install -g playwright».');
const { server, url } = await serve(join(ROOT, 'dist'));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors: string[] = [];
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => {
    if (m.type?.() === 'error') errors.push(m.text?.() ?? '');
  });
  await page.goto(url + '?semilla=e2e&sala=sala-pruebas');
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  // The scripted play is not about surviving: nothing hurts the toaster until the damage test at the end.
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  // The sounds are synthesised in the background before the first click (no stall on it): within
  // a few seconds every effect and song is ready, with no AudioContext yet.
  await page.waitForFunction('(() => { const s = window.__GE__.scene.sound2; return s.buffers.size >= 50 && s.songs.size >= 2 && !s.ctx; })()', undefined, { timeout: 8000 })
    .catch(() => { throw new Error('Los sonidos no se han preparado antes del primer clic'); });
  const state = (): Promise<State> => page.evaluate<State>('window.__GE__.state()');
  // Screen position of a world point.
  const toScreen = (x: number, y: number): Promise<{ x: number; y: number }> =>
    page.evaluate(`(() => {
      const s = window.__GE__.scene; const cam = s.cameras.main; const c = s.game.canvas.getBoundingClientRect();
      const z = c.width / 480; return { x: c.left + (${x} - cam.scrollX) * z, y: c.top + (${y} - cam.scrollY) * z };
    })()`);
  const dummy = (i: number): Promise<{ x: number; y: number }> => page.evaluate(`(() => { const d = window.__GE__.scene.world.dummies[${i}]; return { x: d.x, y: d.y - 16 }; })()`);
  const aimAt = async (wx: number, wy: number): Promise<void> => {
    const p = await toScreen(wx, wy);
    await page.mouse.move(p.x, p.y, { steps: 4 });
  };
  const shot = (name: string): Promise<unknown> => page.screenshot({ path: join(out, name) });
  // Walks with `key` held, pressing the interact button now and then, until `cond` holds (M14b
  // (h2): weapons, items and tickets are picked up with the button, not by walking over them).
  const grabWhileWalking = async (key: string, cond: string, timeout: number): Promise<void> => {
    await page.keyboard.down(key);
    const end = Date.now() + timeout;
    try {
      while (!(await page.evaluate<boolean>(cond))) {
        if (Date.now() > end) throw new Error(`No se ha cogido: ${cond}`);
        await page.keyboard.press('f');
        await page.waitForTimeout(60);
      }
    } finally {
      await page.keyboard.up(key);
    }
  };
  const tapKeys = async (...keys: string[]): Promise<void> => {
    for (const k of keys) {
      await page.keyboard.press(k);
      await page.waitForTimeout(60);
    }
  };

  /**
   * M9: «Partida nueva» (or ?mostrador) opens the Mostrador de Devoluciones; stepping on its
   * conveyor starts floor 1. Waits for the hub, puts the toaster just under the conveyor, walks
   * onto it and waits for the run's first room.
   */
  const throughHub = async (name?: string): Promise<void> => {
    const inHub = "window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'";
    await page.waitForFunction(`window.__GE_PHASER__.scene.isActive('game') && ${inHub}`, undefined, { timeout: 20000 })
      .catch(() => { throw new Error('«Partida nueva» no lleva al Mostrador'); });
    await page.waitForTimeout(500);
    if (name) await shot(name);
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; const b = w.room.belt; w.player.x = b.x + b.w / 2; w.player.y = b.y + b.h + 12; })()`);
    await page.keyboard.down('w');
    await page.waitForFunction("window.__GE__.scene.world.leftHub || !!window.__GE__.scene.world.floor", undefined, { timeout: 3000 })
      .catch(() => { throw new Error('Pisar la cinta del Mostrador no hace nada'); });
    await page.keyboard.up('w');
    await page.waitForFunction("!!window.__GE__.scene.world.floor && window.__GE__.state().ready", undefined, { timeout: 5000 })
      .catch(() => { throw new Error('La cinta del Mostrador no lleva a la planta 1'); });
    await readSlip(slipShots);
  };

  /**
   * M13: every run opens with the product's return slip. The simulation waits while it is up: the
   * conveyor reads it out, a shot reads the rest at once and stamps it, and another one gets on with
   * the run (a click: by then an earlier step may have moved the use key off the F).
   * With `shots`, a picture halfway through the reading and another one stamped.
   */
  let slipShots: [string, string] | undefined;
  const readSlip = async (shots?: [string, string]): Promise<void> => {
    await page.waitForFunction('!!window.__GE__.state().slip', undefined, { timeout: 3000 })
      .catch(() => { throw new Error('La partida no empieza con la ficha de devolución'); });
    const tick0 = (await state()).tick;
    if (shots) {
      await page.waitForTimeout(1300);
      await shot(shots[0]);
    }
    const click = async (): Promise<void> => {
      await page.mouse.down();
      await page.waitForTimeout(120);
      await page.mouse.up();
    };
    await click();
    await page.waitForFunction('window.__GE__.state().slip?.stamped', undefined, { timeout: 2000 })
      .catch(() => { throw new Error('Disparar no termina de leer la ficha ni la sella'); });
    if (shots) {
      await page.waitForTimeout(400);
      await shot(shots[1]);
    }
    if ((await state()).tick !== tick0) throw new Error('Con la ficha delante la partida no espera');
    await page.waitForTimeout(500);
    await click();
    await page.waitForFunction('!window.__GE__.state().slip', undefined, { timeout: 2000 })
      .catch(() => { throw new Error('La ficha de devolución no se cierra'); });
    slipShots = undefined;
  };

  const s0 = await state();
  // The drums of the Sala de Pruebas, as they stand at the start: a stray bullet can set one off
  // before its turn comes (M14b (h5): four hits), and then a fresh one is put back where it was.
  await page.evaluate(`(() => { window.__drums = window.__GE__.scene.world.room.props.filter((pr) => pr.def.id === 'barril')
    .map((pr) => ({ def: pr.def, x: pr.x, y: pr.y, box: { ...pr.box } })); })()`);
  await shot('01-inicio.png');

  const d0 = await dummy(0);
  await aimAt(d0.x, d0.y);
  await page.keyboard.down('d');
  await page.waitForTimeout(500);
  await shot('02-andando.png');
  await page.waitForTimeout(400);
  await page.keyboard.up('d');
  const s1 = await state();
  if (s1.x <= s0.x + 20) throw new Error(`La tostadora no se ha movido (x ${s0.x} → ${s1.x})`);

  await aimAt(d0.x, d0.y);
  await page.mouse.down();
  await page.waitForTimeout(450);
  await aimAt(d0.x, d0.y);
  await shot('03-disparando.png');
  await page.waitForTimeout(900);
  // The test room's returns walk about in real time: now and then one stands between the toaster and
  // the dummy and eats the whole burst. Keep firing at it (aiming again) for a few more seconds.
  for (let k = 0; k < 8 && (await state()).dummyDamage === 0; k++) {
    await aimAt(d0.x, d0.y);
    await page.waitForTimeout(400);
  }
  await page.mouse.up();
  const s2 = await state();
  if (s2.shots === 0) throw new Error('No se ha disparado');
  if (s2.dummyDamage === 0) throw new Error('Ninguna bala ha dado al maniquí');

  // Attack warning: an aimed burst (key 4) blinks, beeps and shows its direction before firing.
  await page.keyboard.press('4');
  await page.waitForTimeout(300);
  await shot('07-aviso.png');
  if ((await state()).warnings === 0) throw new Error('El ataque no ha avisado antes de disparar');
  await page.waitForTimeout(900);

  // Enemy bullet patterns (test room keys 1-5): check they read well on the floor.
  await page.keyboard.press('1');
  await page.waitForTimeout(700);
  await page.keyboard.press('2');
  await page.waitForTimeout(1400);
  await shot('06-patrones.png');

  await page.keyboard.down('s');
  await page.keyboard.press('Space');
  await page.waitForTimeout(120);
  await shot('04-rodando.png');
  await page.waitForTimeout(400);
  await page.keyboard.up('s');

  // Bombilla de Bajo Consumo and its moth: stand at a distance and wait for the spiral.
  // (It drifts about since M14b (h9a): if a stray shot already took it apart, a fresh one.)
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; let b = w.enemies.find((e) => e.def.id === 'bombilla');
    // (spawnIdle leaves it waiting for ever: this one has to light up, so it starts its count now.)
    if (!b) { window.__GE__.spawnIdle('bombilla', 300, 140); b = w.enemies.find((e) => e.def.id === 'bombilla'); b.t = 0; b.until = 0.3; }
    w.player.x = b.x + 20; w.player.y = b.y + 110; })()`);
  const bulb = await page.evaluate<{ x: number; y: number }>(`(() => { const b = window.__GE__.scene.world.enemies.find((e) => e.def.id === 'bombilla'); return { x: b.x, y: b.y - 20 }; })()`);
  await aimAt(bulb.x, bulb.y);
  const bulbFiring = `(() => { const w = window.__GE__.scene.world; const b = w.enemies.find((e) => e.def.id === 'bombilla');
    return b.state === 'fire' && b.t > 1.7; })()`;
  // Startup 1,8 s, a pause of up to 3,2 s, 1,2 s of warning and 1,7 s firing: up to 8 s, so 15 of margin.
  await page.waitForFunction(bulbFiring, undefined, { timeout: 15000 });
  await shot('08-bombilla.png');

  // Batidora de Mano: let it come close, and catch it winding up for a lunge, already in TURBO.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; let m = w.enemies.find((e) => e.def.id === 'batidora');
    if (!m) { window.__GE__.spawnIdle('batidora', w.player.x + 120, w.player.y); m = w.enemies.find((e) => e.def.id === 'batidora'); }
    m.damageTaken = Math.ceil(m.def.hp * 0.7); w.player.x = m.x - 70; w.player.y = m.y; })()`);
  const mixerWinding = `(() => { const m = window.__GE__.scene.world.enemies.find((e) => e.def.id === 'batidora');
    return !!m && m.state === 'warn' && m.turbo && m.t > m.until * 0.5; })()`;
  await page.waitForFunction(mixerWinding, undefined, { timeout: 6000 });
  await shot('08b-batidora.png');

  // Mandos a Distancia: stand near the group and catch one switching off like an old TV, with the
  // static crackling where it will come back.
  // (If the fights before have already taken the remotes down, one is put in, awake: what is
  // tested is how it switches off.)
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; let m = w.enemies.find((e) => e.def.id === 'mando');
    if (!m) { window.__GE__.spawnIdle('mando', w.player.x - 90, w.player.y + 20); m = w.enemies[w.enemies.length - 1]; m.until = 0; }
    w.player.x = m.x + 90; w.player.y = m.y - 20; })()`);
  const remoteBlinking = `(() => { const w = window.__GE__.scene.world;
    return w.enemies.some((e) => e.def.id === 'mando' && (e.state === 'gone' || (e.state === 'blink' && e.t > e.until * 0.4))); })()`;
  await page.waitForFunction(remoteBlinking, undefined, { timeout: 8000 }).catch(async () => {
    const st = await page.evaluate<string>(`JSON.stringify(window.__GE__.scene.world.enemies.map((e) => [e.def.id, e.state, Math.round(e.t * 10) / 10, Math.round(e.until * 10) / 10]))`);
    throw new Error(`El mando no se apaga como una tele vieja: ${st}`);
  });
  await shot('08c-mando.png');
  await page.waitForTimeout(600);

  // Taking an enemy apart: the microwave, already worn down, shot from close; then pick up its coupons.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const m = w.enemies.find((e) => e.def.id === 'microondas');
    m.damageTaken = m.def.hp - 3; w.player.x = m.x + 60; w.player.y = m.y + 6; w.player.weapon.ammo = w.player.weapon.def.magazine; w.player.weapon.reload = 0; })()`);
  const mw = await page.evaluate<{ x: number; y: number }>(`(() => { const m = window.__GE__.scene.world.enemies.find((e) => e.def.id === 'microondas'); return { x: m.x, y: m.y - 14 }; })()`);
  // Let the camera settle on the new spot, then keep the crosshair on it while firing.
  await page.waitForTimeout(700);
  await aimAt(mw.x, mw.y);
  await page.mouse.down();
  for (let i = 0; i < 40 && (await state()).kills === 0; i++) {
    // It moves while it is shot at: follow it (and reload it if the machine is slow and the magazine runs dry).
    const at = await page.evaluate<{ x: number; y: number } | null>(`(() => { const w = window.__GE__.scene.world; const m = w.enemies.find((e) => e.def.id === 'microondas');
      if (w.player.weapon.ammo === 0) { w.player.weapon.ammo = w.player.weapon.def.magazine; w.player.weapon.reload = 0; } return m ? { x: m.x, y: m.y - 14 } : null; })()`);
    if (at) await aimAt(at.x, at.y);
    await page.waitForTimeout(100);
  }
  await page.mouse.up();
  if ((await state()).kills === 0) {
    await shot('error-desmontaje.png');
    const dbg = await page.evaluate<string>(`(() => { const w = window.__GE__.scene.world; const m = w.enemies.find((e) => e.def.id === 'microondas');
      return JSON.stringify({ m: m && { x: m.x, y: m.y, dmg: m.damageTaken }, p: { x: w.player.x, y: w.player.y, aim: w.player.aim, ammo: w.player.weapon.ammo } }); })()`);
    throw new Error('El microondas no se ha desmontado: ' + dbg);
  }
  await page.waitForTimeout(160);
  await shot('09-desmontaje.png');
  // No damage numbers and no stamp over the dead (nota del humano del 2026-10-30).
  const floating = await page.evaluate<string[]>('window.__GE__.scene.floats.map((f) => f.t.text)');
  if (floating.length > 0) throw new Error(`Hay textos flotando al disparar y matar: ${JSON.stringify(floating)}`);
  await page.waitForTimeout(700);
  await shot('10-cupones.png');
  const sk = await state();
  if (sk.pickups === 0 && sk.coupons === 0) {
    // The loot roll can give nothing only for enemies whose range starts at 0: the microwave always drops some.
    throw new Error('El microondas no ha soltado cupones');
  }
  // Put them under the toaster (12 px to one side could be inside a wall when the fight has pushed it
  // against one), still (they may be sliding from the drop) and ready to be picked up.
  const dropped = await page.evaluate<string>(`JSON.stringify(window.__GE__.scene.world.pickups.map((k) => [k.kind, Math.round(k.x), Math.round(k.y), k.age.toFixed(2)]))`);
  // In the Sala de Pruebas the enemies move in real time: now and then the kill was another one,
  // with no coupons (the weapons on their pedestals are pickups too, so the check above passes).
  // The pickup is what is tested here: then two coupons are dropped by hand (M11 3).
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.pickups.some((k) => k.kind === 'cupon')"))) {
    console.log(`Sin cupones en el suelo tras la baja (${dropped}): se ponen dos a mano.`);
    await page.evaluate(`(() => { const w = window.__GE__.scene.world;
      for (let i = 0; i < 2; i++) w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: w.player.x, y: w.player.y, vx: 0, vy: 0, age: 1 }); })()`);
  }
  await page.evaluate(`(() => { const w = window.__GE__.scene.world;
    for (const k of w.pickups) if (k.kind === 'cupon') { k.x = w.player.x; k.y = w.player.y; k.vx = 0; k.vy = 0; k.age = Math.max(k.age, 1); } })()`);
  await page.waitForFunction('window.__GE__.state().coupons > 0', undefined, { timeout: 2500 }).catch(() => undefined);
  if ((await state()).coupons === 0) {
    const dbg = await page.evaluate<string>(`(() => { const w = window.__GE__.scene.world;
      return JSON.stringify({ p: [w.player.x, w.player.y, w.player.hp], k: w.pickups.map((k) => [k.kind, Math.round(k.x), Math.round(k.y)]) }); })()`);
    throw new Error(`La tostadora no ha recogido los cupones: antes ${dropped}, después ${dbg}`);
  }

  // Free play for the rest of the time: strafe around shooting at both dummies.
  const keys = ['w', 'a', 's', 'd'];
  const t0 = Date.now();
  let k = 0;
  while (Date.now() - t0 < Math.max(0, seconds - 5) * 1000) {
    const key = keys[k % 4]!;
    const d = await dummy(k % 2);
    await aimAt(d.x, d.y);
    await page.keyboard.down(key);
    await page.mouse.down();
    await page.waitForTimeout(700);
    if (k % 3 === 0) await page.keyboard.press('Space');
    await page.mouse.up();
    await page.keyboard.up(key);
    k++;
  }
  // Gamepad: a fake pad through the Gamepad API (standard mapping). Reload first, so the trigger
  // test does not land on an empty magazine.
  await page.keyboard.press('r');
  await page.waitForTimeout(1300);
  await page.evaluate(`(() => {
    const pad = { id: 'mando-falso', index: 0, connected: true, mapping: 'standard', timestamp: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.__PAD__ = pad;
    navigator.getGamepads = () => [pad];
  })()`);
  // In the middle of the empty row 3, so no box or enemy against its side can hold it back.
  await page.evaluate(`(() => { const p = window.__GE__.scene.world.player; p.x = 240; p.y = 3 * 24 + 12; p.vx = 0; p.vy = 0; })()`);
  const sp0 = await state();
  await page.evaluate(`(() => { const p = window.__PAD__; p.axes[0] = -1; p.axes[2] = -1; p.buttons[7].pressed = true; })()`);
  await page.waitForTimeout(700);
  await page.evaluate(`(() => { const p = window.__PAD__; p.axes[0] = 0; p.axes[2] = 0; p.buttons[7].pressed = false; })()`);
  const sp1 = await state();
  if (sp1.x >= sp0.x - 10) throw new Error(`El mando no mueve a la tostadora (x ${sp0.x} → ${sp1.x})`);
  if (sp1.shots <= sp0.shots) throw new Error('El gatillo del mando no dispara');
  await page.evaluate(`(() => { navigator.getGamepads = () => []; })()`);
  await page.mouse.move(10, 10);

  const d1 = await dummy(1);
  await aimAt(d1.x, d1.y);
  await page.mouse.down();
  await page.waitForTimeout(300);
  await shot('05-final.png');
  await page.mouse.up();
  const s3 = await state();
  console.log(
    `e2e: ${s3.tick} ticks, ${s3.shots} disparos, ${s3.dummyDamage} de daño al maniquí, ${s3.enemyDamage} a los enemigos, ` +
      `${s3.charges} embestidas, ${s3.kills} bajas, ${s3.coupons} cupones, ~${Math.round(s3.fps)} fps.`,
  );
  if (s3.charges === 0) throw new Error('El aspirador no ha embestido en toda la partida');
  if (s3.tick < 60 * seconds * 0.5) throw new Error(`La simulación va lenta: ${s3.tick} ticks en ${seconds} s`);

  // Damage: an enemy bullet at the toaster takes half a heart and leaves it blinking.
  // (From the left, or from the right if a box stands in the way on the left: it would stop it.)
  // A run kept by an earlier stretch (M14d (c1)) would be first on the title's menu.
  const noKeptRun = (): Promise<unknown> => page.evaluate("localStorage.removeItem('garantia-expirada/partida')");
  const bulletAt = (dx: number): string => `(() => { const w = window.__GE__.scene.world; const p = w.player; const y = p.y - 9;
    const blocked = (x0, x1) => w.room.props.some((pr) => pr.box.y <= y && y <= pr.box.y + pr.box.h && pr.box.x < Math.max(x0, x1) && pr.box.x + pr.box.w > Math.min(x0, x1));
    const s = blocked(p.x - ${dx}, p.x) ? -1 : 1;
    w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x - s * ${dx}, y, vx: 140 * s, vy: 0, r: 2.5, life: 3, damage: 1, knockback: 0,
      color: 'red', age: 0, dir: s > 0 ? 0 : Math.PI, speed: 140, by: 'microondas' }); })()`;
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
  const hp0 = (await state()).hp;
  await page.evaluate(bulletAt(24));
  await page.waitForTimeout(260);
  await shot('11-herida.png');
  const sh = await state();
  if (sh.hp !== hp0 - 1) throw new Error(`Una bala enemiga no quita medio corazón (${hp0} → ${sh.hp})`);
  // The Garantía Provisional (M9b 12a): one drops at its feet, it is picked up (paper heart after
  // the hearts in the HUD) and the next bullet takes it instead of the life.
  await page.waitForTimeout(1300);
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; const p = w.player; w.noDamage = true;
    g.dropShield(p.x + 14, p.y); })()`);
  await page.waitForTimeout(250);
  await shot('11b-garantia-en-el-suelo.png');
  await page.evaluate(`(() => { const p = window.__GE__.scene.world.player; const k = window.__GE__.scene.world.pickups.find((q) => q.kind === 'garantia'); p.x = k.x; p.y = k.y; })()`);
  await page.waitForTimeout(400);
  await shot('11c-garantia-cogida.png');
  const shield = await page.evaluate<number>('window.__GE__.scene.world.player.shield');
  if (shield !== 2) throw new Error(`La garantía provisional no se coge (${shield})`);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
  const hpBefore = (await state()).hp;
  await page.evaluate(bulletAt(24));
  await page.waitForTimeout(260);
  await shot('11d-garantia-cubre.png');
  const after = await page.evaluate<{ hp: number; shield: number }>('({ hp: window.__GE__.scene.world.player.hp, shield: window.__GE__.scene.world.player.shield })');
  if (after.hp !== hpBefore || after.shield !== 1) throw new Error(`La garantía no cubre el golpe (vida ${hpBefore} → ${after.hp}, garantía ${after.shield})`);
  // The special hearts (M9b 12b): a turbo and a surge heart drop, both are picked up (the HUD shows
  // the surge heart, the warranty and the turbo after the hearts), the shots come out orange, and a
  // bullet breaks the surge heart: a bolt to every enemy in the room.
  await page.waitForTimeout(1300);
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; const p = w.player; w.noDamage = true;
    g.dropHeart(p.x + 16, p.y - 4, 'turbo'); g.dropHeart(p.x + 34, p.y + 4, 'sobretension'); })()`);
  await page.waitForTimeout(300);
  await shot('11e-corazones-especiales.png');
  for (const kind of ['turbo', 'sobretension']) {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; const k = w.pickups.find((q) => q.kind === '${kind}'); if (k) { p.x = k.x; p.y = k.y; } })()`);
    await page.waitForTimeout(350);
  }
  const loans = await page.evaluate<{ surge: number; turbo: boolean }>('({ surge: window.__GE__.scene.world.player.surge, turbo: window.__GE__.scene.world.player.turbo })');
  if (loans.surge !== 2 || !loans.turbo) throw new Error(`Los corazones especiales no se cogen (${JSON.stringify(loans)})`);
  {
    const p = await state();
    await aimAt(p.x + 120, p.y - 30);
  }
  await page.mouse.down();
  await page.waitForTimeout(160);
  await shot('11f-modo-turbo.png');
  await page.mouse.up();
  await page.evaluate(`(() => { const g = window.__GE__; const p = g.scene.world.player;
    g.spawnIdle('polilla', p.x + 70, p.y - 50); g.spawnIdle('aspirador', p.x + 110, p.y + 30); g.spawnIdle('mando', p.x - 60, p.y + 40); })()`);
  await page.waitForTimeout(500);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.invulnerable = 0; w.player.rollT = -1; w.player.surge = 1; })()`);
  const hpSurge = (await state()).hp;
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.scene.world.player.surge === 0', undefined, { timeout: 3000 });
  await page.waitForTimeout(60);
  await shot('11g-sobretension.png');
  const zapped = await page.evaluate<{ hp: number; hit: number }>('({ hp: window.__GE__.scene.world.player.hp, hit: window.__GE__.scene.world.enemies.filter((e) => e.damageTaken > 0).length })');
  if (zapped.hp !== hpSurge || zapped.hit < 1) throw new Error(`La sobretensión no descarga (vida ${hpSurge} → ${zapped.hp}, tocados ${zapped.hit})`);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; for (const en of w.enemies) en.damageTaken = en.def.hp; w.player.turbo = false; w.player.shield = 0; })()`);
  // A drum of used oil (M9b 13a): battered (it smokes), lit (it blinks) and blown up (fireball,
  // scorch mark, and it is gone from the room).
  const drumAt = await page.evaluate<{ x: number; y: number } | null>(`(() => { const w = window.__GE__.scene.world; w.noDamage = true;
    w.bullets = w.bullets.filter((b) => b.owner !== 'enemy');
    const mid = (pr) => Math.hypot(pr.x - w.room.w / 2, pr.y - w.room.h / 2);
    if (!w.room.props.some((pr) => pr.def.id === 'barril')) for (const o of window.__drums ?? []) w.room.props.push({ ...o, box: { ...o.box } });
    // One whose blast leaves the table alone: the next step needs it standing.
    const clear = (pr) => w.room.props.every((o) => !o.def.tip || Math.hypot(o.x - pr.x, o.y - pr.y) > pr.def.blast.radius + 24);
    const d = w.room.props.filter((pr) => pr.def.id === 'barril' && clear(pr)).sort((a, b) => mid(a) - mid(b))[0]; if (!d) return null;
    w.player.x = d.x - 60; w.player.y = d.y + 20; d.damage = d.def.hp - 1; return { x: d.x, y: d.y }; })()`);
  if (drumAt) {
    await page.waitForTimeout(700);
    await shot('11h-bidon-tocado.png');
    await page.evaluate(`(() => { const d = window.__GE__.scene.world.room.props.find((pr) => pr.def.id === 'barril' && pr.x === ${drumAt.x} && pr.y === ${drumAt.y}); d.fuse = 0.3; })()`);
    await page.waitForTimeout(150);
    await shot('11i-bidon-encendido.png');
    await page.waitForFunction(`!window.__GE__.scene.world.room.props.some((pr) => pr.x === ${drumAt.x} && pr.y === ${drumAt.y})`, undefined, { timeout: 2000 });
    await page.waitForTimeout(60);
    await shot('11j-bidon-explota.png');
    await page.waitForTimeout(900);
    await shot('11k-bidon-quemado.png');
    await page.evaluate(`(() => { window.__GE__.scene.world.noDamage = false; })()`);
  } else throw new Error('La Sala de Pruebas no tiene bidón');
  // A bargain table (M9b 13b): «F: Volcar» next to it, over it goes away from the toaster, it stops
  // the bullets that come at its top, and shot to bits it breaks.
  await page.waitForTimeout(600);
  const tableAt = await page.evaluate<{ x: number; y: number } | null>(`(() => { const w = window.__GE__.scene.world; w.noDamage = true;
    const t = w.room.props.find((pr) => pr.def.id === 'mesa' && !pr.tipped); if (!t) return null;
    for (const en of w.enemies) en.damageTaken = en.def.hp;
    // A little to one side, so the toaster does not hide it from the camera.
    w.player.x = t.x - 8; w.player.y = t.box.y + t.box.h + 8; return { x: t.x, y: t.y }; })()`);
  if (!tableAt) throw new Error('La Sala de Pruebas no tiene mesa');
  // M14b (h7): rolling, the toaster jumps it (walking, it does not get through).
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; const t = w.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y});
    p.x = t.box.x - 22; p.y = t.box.y + t.box.h / 2 + 1; p.vx = 0; p.vy = 0; p.rollT = -1; p.rollCooldown = 0; })()`);
  await page.waitForTimeout(250);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.waitForFunction(`(() => { const w = window.__GE__.scene.world; const p = w.player; const t = w.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y});
    return p.x > t.box.x + 4; })()`, undefined, { timeout: 1500 });
  await shot('11ka-saltar-mesa.png');
  await page.waitForTimeout(600);
  await page.keyboard.up('d');
  const over = await page.evaluate<boolean>(`(() => { const w = window.__GE__.scene.world; const p = w.player; const t = w.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y});
    return p.x > t.box.x + t.box.w; })()`);
  if (!over) throw new Error('La tostadora no salta la mesa rodando');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; const t = w.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y});
    p.x = t.x - 8; p.y = t.box.y + t.box.h + 8; p.vx = 0; p.vy = 0; })()`);
  await page.waitForTimeout(400);
  await shot('11l-mesa-de-pie.png');
  await page.keyboard.press('f');
  await page.waitForTimeout(70);
  await shot('11m-mesa-volcando.png');
  const tipped = await page.evaluate<string | null>(`window.__GE__.scene.world.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y})?.tipped ?? null`);
  if (tipped !== 'N') throw new Error(`La mesa no se vuelca hacia el norte (${tipped})`);
  // Out of the way, so the camera sees the table take the bullets (and darken).
  await page.evaluate(`(() => { const p = window.__GE__.scene.world.player; p.x = ${tableAt.x} - 34; p.y = ${tableAt.y} + 22; })()`);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world;
    for (let i = 0; i < 5; i++) w.bullets.push({ id: w.nextId++, owner: 'enemy', x: ${tableAt.x} - 10 + i * 5, y: ${tableAt.y} - 40 - i * 5, vx: 0, vy: 150, r: 2.5,
      life: 3, damage: 1, knockback: 0, color: 'red', age: 0, dir: Math.PI / 2, speed: 150, h: 0, by: 'microondas' }); })()`);
  await page.waitForTimeout(240);
  await shot('11n-mesa-cubre.png');
  await page.waitForTimeout(250);
  const wear = await page.evaluate<number>(`window.__GE__.scene.world.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y})?.damage ?? 0`);
  if (wear < 3) throw new Error(`La mesa volcada no para las balas (${wear})`);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const t = w.room.props.find((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y});
    t.damage = t.def.tip.hp - 1; w.bullets.push({ id: w.nextId++, owner: 'enemy', x: t.x, y: t.y - 60, vx: 0, vy: 150, r: 2.5,
      life: 3, damage: 1, knockback: 0, color: 'red', age: 0, dir: Math.PI / 2, speed: 150, h: 0, by: 'microondas' }); })()`);
  await page.waitForFunction(`!window.__GE__.scene.world.room.props.some((pr) => pr.x === ${tableAt.x} && pr.y === ${tableAt.y})`, undefined, { timeout: 2000 });
  await page.waitForTimeout(90);
  await shot('11o-mesa-rota.png');
  // M14b (h11a1): a Regleta Sobrecargada where the table was, with the dummy and an enemy next to
  // it: it crackles (its reach lit on the floor), zaps them both, and lit it shorts out and is gone.
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world;
    for (const en of w.enemies) en.damageTaken = en.def.hp;
    g.placeProp('regleta', ${tableAt.x}, ${tableAt.y});
    const pr = w.room.props[w.room.props.length - 1]; pr.zapT = pr.def.zap.every - pr.def.zap.warn - 0.4;
    const d = w.dummies[0]; if (d) { d.x = ${tableAt.x} + 26; d.y = ${tableAt.y} + 6; }
    w.player.x = ${tableAt.x} - 58; w.player.y = ${tableAt.y} + 26; w.player.vx = 0; w.player.vy = 0; })()`);
  await page.evaluate(`window.__GE__.spawnIdle('aspirador', ${tableAt.x} - 24, ${tableAt.y} - 14)`);
  const dummyBefore = await page.evaluate<number>('window.__GE__.scene.world.dummies[0]?.damageTaken ?? 0');
  await page.waitForTimeout(950);
  await shot('11p-regleta-aviso.png');
  await page.waitForFunction(`(window.__GE__.scene.world.dummies[0]?.damageTaken ?? 0) > ${dummyBefore}`, undefined, { timeout: 2500 });
  await page.waitForTimeout(30);
  await shot('11q-regleta-descarga.png');
  await page.evaluate(`(() => { const pr = window.__GE__.scene.world.room.props.find((o) => o.def.id === 'regleta'); pr.damage = pr.def.hp; pr.fuse = 0.25; })()`);
  await page.waitForTimeout(120);
  await shot('11r-regleta-chispea.png');
  await page.waitForFunction(`!window.__GE__.scene.world.room.props.some((o) => o.def.id === 'regleta')`, undefined, { timeout: 2000 });
  await page.waitForTimeout(50);
  await shot('11s-regleta-cortocircuito.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; for (const en of w.enemies) en.damageTaken = en.def.hp; })()`);
  await page.waitForTimeout(400);
  // M14b (h11a2): an Estantería Inestable where the table was, an enemy on the tile to its right.
  // Shot from the left it takes the hits, wobbles with its landing shadowed, and goes over to the
  // right on top of the enemy; then it lies there as low cover.
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world;
    g.placeProp('estanteria', ${tableAt.x}, ${tableAt.y});
    w.player.x = ${tableAt.x} - 60; w.player.y = ${tableAt.y} + 2; w.player.vx = 0; w.player.vy = 0;
    const d = w.dummies[0]; if (d) { d.x = ${tableAt.x} - 30; d.y = ${tableAt.y} + 50; } })()`);
  await page.evaluate(`window.__GE__.spawnIdle('aspirador', ${tableAt.x} + 26, ${tableAt.y} - 4)`);
  await page.waitForTimeout(300);
  await shot('11t-estanteria.png');
  const shelfBullet = `(() => { const w = window.__GE__.scene.world; w.bullets.push({ id: w.nextId++, owner: 'player', x: ${tableAt.x} - 30, y: ${tableAt.y} - 8, vx: 300, vy: 0, r: 3,
      life: 3, damage: 1.6, knockback: 0, color: 'orange', age: 0, dir: 0, speed: 300, h: 0 }); })()`;
  for (let i = 0; i < 4; i++) {
    await page.evaluate(shelfBullet);
    await page.waitForTimeout(110);
  }
  await page.waitForFunction(`window.__GE__.scene.world.room.props.some((o) => o.fall)`, undefined, { timeout: 2000 });
  await page.waitForTimeout(260);
  await shot('11u-estanteria-tambalea.png');
  await page.waitForFunction(`window.__GE__.scene.world.room.props.some((o) => o.fallen === 'E')`, undefined, { timeout: 2000 });
  await page.waitForTimeout(60);
  await shot('11v-estanteria-cae.png');
  // Crushed: hurt, or gone from the room altogether.
  const unhurt = await page.evaluate<number>(`window.__GE__.scene.world.enemies.filter((en) => en.def.id === 'aspirador' && en.damageTaken === 0).length`);
  if (unhurt > 0) throw new Error('La estantería no aplasta al aspirador de al lado');
  await page.waitForTimeout(500);
  await shot('11w-estanteria-tumbada.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; for (const en of w.enemies) en.damageTaken = en.def.hp;
    w.room.props = w.room.props.filter((o) => !o.fallen); })()`);
  await page.waitForTimeout(300);
  // M14b (h11a3): a Regleta with a Garrafa de agua next to it. Two shots burst the jug into a
  // puddle; an enemy standing in the water, out of the Regleta's reach, still gets the zap.
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world;
    g.placeProp('regleta', ${tableAt.x}, ${tableAt.y});
    g.placeProp('garrafa', ${tableAt.x} + 24, ${tableAt.y});
    const pr = w.room.props.find((o) => o.def.id === 'regleta'); pr.zapT = 0;
    w.player.x = ${tableAt.x} - 50; w.player.y = ${tableAt.y} + 30; w.player.vx = 0; w.player.vy = 0; })()`);
  await page.waitForTimeout(250);
  await shot('11x-garrafa.png');
  for (let i = 0; i < 2; i++) {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets.push({ id: w.nextId++, owner: 'player', x: ${tableAt.x} + 24, y: ${tableAt.y} + 30, vx: 0, vy: -300, r: 3,
      life: 3, damage: 1, knockback: 0, color: 'orange', age: 0, dir: -Math.PI / 2, speed: 300, h: 0 }); })()`);
    await page.waitForTimeout(160);
  }
  await page.waitForFunction(`(window.__GE__.scene.world.room.puddles ?? []).length > 0`, undefined, { timeout: 2000 });
  await page.waitForTimeout(80);
  await shot('11y-garrafa-charco.png');
  await page.evaluate(`window.__GE__.spawnIdle('aspirador', ${tableAt.x} + 54, ${tableAt.y} - 4)`);
  await page.evaluate(`(() => { const pr = window.__GE__.scene.world.room.props.find((o) => o.def.id === 'regleta'); pr.zapT = pr.def.zap.every - pr.def.zap.warn + 0.05; })()`);
  await page.waitForTimeout(650);
  await shot('11z-charco-aviso.png');
  // Zapped through the water: hurt, or gone from the room altogether.
  await page.waitForFunction(`!window.__GE__.scene.world.enemies.some((en) => en.def.id === 'aspirador' && en.damageTaken === 0)`, undefined, { timeout: 2500 });
  await page.waitForTimeout(40);
  await shot('11za-charco-descarga.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; for (const en of w.enemies) en.damageTaken = en.def.hp;
    w.room.props = w.room.props.filter((o) => o.def.id !== 'regleta'); })()`);
  await page.waitForTimeout(300);
  await page.evaluate(`(() => { window.__GE__.scene.world.noDamage = false; })()`);
  // Down: with half a heart left, one more bullet ends it. The toaster comes apart (slices,
  // spring, screws), the sick-leave report drops in with its stamp, and R asks for a new unit.
  await page.waitForTimeout(1300);
  await page.evaluate(`(() => { const p = window.__GE__.scene.world.player; p.hp = 1; p.invulnerable = 0; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForTimeout(950);
  await shot('12-desmontaje.png');
  await page.waitForTimeout(2000);
  await shot('13-parte-de-baja.png');
  const rep = (await state()).report;
  if (!rep.some((l) => l.startsWith('Causa: ')) || !rep.some((l) => l.startsWith('Recomendación del fabricante: ')))
    throw new Error(`El parte de baja no trae causa o recomendación: ${JSON.stringify(rep)}`);
  console.log(`Parte de baja: ${rep.join(' | ')}`);
  await page.keyboard.press('r');
  await page.waitForFunction('!window.__GE__.state().over && window.__GE__.state().tick < 120', undefined, { timeout: 4000 });

  // Floor room templates (M3), slots filled for a deep room: they load, nothing breaks, and they read.
  for (const [i, sala] of ['carga-descarga', 'archivo-tickets', 'camara-garantias'].entries()) {
    await page.goto(`${url}?semilla=e2e-${sala}&sala=${sala}&profundidad=5`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    await page.waitForTimeout(1600);
    await shot(`14${'abc'[i]}-sala-${sala}.png`);
    const n = await page.evaluate<number>('window.__GE__.scene.world.enemies.length');
    if (n === 0) throw new Error(`La sala ${sala} no tiene enemigos`);
    if (!(await page.evaluate<boolean>('window.__GE__.scene.world.doorsShut'))) throw new Error(`La sala ${sala} no cierra las persianas`);
  }
  // M14b (h11c): rooms with more shape (an L, a cross, the corners cut off): the cut-out corners
  // are more of the outer wall, the back wall turning the corner.
  for (const [i, [sala, planta]] of ([['almacen-ele', 1], ['cpd-cruz', 2], ['despacho-esquina', 4], ['cruce-pasillos', 5]] as const).entries()) {
    await page.goto(`${url}?semilla=e2e-${sala}&sala=${sala}&planta=${planta}&profundidad=4`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    await page.waitForTimeout(1400);
    await shot(`14${'defg'[i]}-sala-forma-${sala}.png`);
    if ((await page.evaluate<number>('window.__GE__.scene.world.enemies.length')) === 0) throw new Error(`La sala ${sala} no tiene enemigos`);
  }
  // Clearing the last room rolls its shutters up.
  await page.evaluate('window.__GE__.scene.world.enemies.forEach((e) => { e.damageTaken = e.def.hp; })');
  await page.waitForTimeout(250);
  await shot('15a-persianas-subiendo.png');
  await page.waitForTimeout(900);
  await shot('15b-persianas-abiertas.png');
  if (await page.evaluate<boolean>('window.__GE__.scene.world.doorsShut')) throw new Error('Las persianas no se abren al vaciar la sala');

  // M8: floor 2 (Informática) has its own tiles, colour and rooms (its special rooms too).
  const p2 = ['sala=carga-descarga&profundidad=5', 'semilla=e2e-planta', 'sala=jefe-informatica', 'sala=tesoro-informatica', 'sala=tienda-informatica', 'sala=secreta-informatica'];
  for (const [i, q] of p2.entries()) {
    await page.goto(`${url}?semilla=e2e-p2-${i}&${q}&planta=2`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    if ((await page.evaluate<number>('window.__GE__.scene.world.level')) !== 2) throw new Error(`?planta=2 no pone la planta 2 (${q})`);
    await page.waitForTimeout(i === 2 ? 4200 : 1600);
    await shot(`33${'abcdef'[i]}-planta2-${['sala', 'entrada', 'jefe', 'tesoro', 'tienda', 'secreta'][i]}.png`);
  }

  // M10 (1, 2): floor 3 (Juguetería) has its own tiles, colour, obstacles, shutters and rooms.
  const p3 = ['sala=circuito-ocasion&profundidad=5', 'sala=entrada-jugueteria', 'sala=sala-pruebas', 'sala=jefe-jugueteria', 'sala=tienda-jugueteria', 'sala=secreta-jugueteria'];
  for (const [i, q] of p3.entries()) {
    await page.goto(`${url}?semilla=e2e-p3-${i}&${q}&planta=3`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    if ((await page.evaluate<number>('window.__GE__.scene.world.level')) !== 3) throw new Error(`?planta=3 no pone la planta 3 (${q})`);
    await page.waitForTimeout(i === 3 ? 4200 : 1600);
    await shot(`37${'abcdef'[i]}-planta3-${['sala', 'entrada', 'pruebas', 'jefe', 'tienda', 'secreta'][i]}.png`);
  }

  // M10 planta 4 (1, 2a, 2b): floor 4 (Oficinas) has its own tiles, colour, obstacles, shutters and
  // combat rooms; (2c) its own special rooms (the Muñeco fights in the Sala de Juntas until the Director, M10 planta 4 (5)).
  const p4 = ['sala=open-space&profundidad=5', 'sala=entrada-oficinas', 'sala=jefe-oficinas', 'sala=tienda-oficinas', 'sala=secreta-oficinas',
    'sala=reunion-correo&profundidad=5', 'sala=office-nevera&profundidad=5', 'sala=planta-diafana&profundidad=6',
    // (2b): six more combat rooms.
    'sala=hilera-cubiculos&profundidad=5', 'sala=curso-prevencion&profundidad=5', 'sala=comedor-empresa&profundidad=5',
    'sala=recursos-humanos&profundidad=5', 'sala=cabinas-concentracion&profundidad=5', 'sala=hot-desking&profundidad=6',
    // (2c): the stationery cupboard (the other four specials are above).
    'sala=tesoro-oficinas'];
  for (const [i, q] of p4.entries()) {
    await page.goto(`${url}?semilla=e2e-p4-${i}&${q}&planta=4`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    if ((await page.evaluate<number>('window.__GE__.scene.world.level')) !== 4) throw new Error(`?planta=4 no pone la planta 4 (${q})`);
    await page.waitForTimeout(i === 2 ? 4200 : 1600);
    const names = ['sala', 'entrada', 'jefe', 'tienda', 'secreta', 'reunion', 'office', 'reforma', 'cubiculos', 'formacion', 'comedor', 'rrhh', 'cabinas', 'compartidos', 'tesoro'];
    await shot(`50${'abcdefghijklmno'[i]}-planta4-${names[i]}.png`);
  }

  // M11 (1, 2a, 2b, 2c1, 2c2): floor 5 (Atención al Cliente) has its own tiles, colour, obstacles, shutters,
  // combat rooms, special rooms and boss room (the Centralita's, with its low counters).
  const p5 = ['sala=sala-espera&profundidad=5', 'sala=entrada-atencion', 'sala=jefe-atencion', 'sala=tienda-atencion', 'sala=secreta-atencion',
    'sala=ventanillas&profundidad=5', 'sala=cola-zigzag&profundidad=5', 'sala=locutorio-reclamaciones&profundidad=5',
    'sala=mostrador-reclamaciones&profundidad=5', 'sala=departamento-bajas&profundidad=6',
    'sala=punto-informacion&profundidad=5', 'sala=pasillo-mamparas&profundidad=5', 'sala=autoservicio&profundidad=5',
    'sala=mesa-formularios&profundidad=5', 'sala=cola-preferente&profundidad=6', 'sala=buzones-sugerencias&profundidad=5',
    'sala=tesoro-atencion'];
  for (const [i, q] of p5.entries()) {
    await page.goto(`${url}?semilla=e2e-p5-${i}&${q}&planta=5`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate('window.__GE__.scene.world.noDamage = true');
    if ((await page.evaluate<number>('window.__GE__.scene.world.level')) !== 5) throw new Error(`?planta=5 no pone la planta 5 (${q})`);
    await page.waitForTimeout(i === 2 ? 4200 : 1600);
    const names = ['espera', 'entrada', 'jefe', 'tienda', 'secreta', 'ventanillas', 'zigzag', 'locutorio', 'mostrador', 'bajas',
      'informacion', 'mamparas', 'autoservicio', 'formularios', 'preferente', 'buzones', 'tesoro'];
    await shot(`56${'abcdefghijklmnopq'[i]}-planta5-${names[i]}.png`);
  }

  // M8: floors in a row. A floor won (here, a lift under the toaster's feet at the entrance) and
  // R: the run goes on in floor 2 with the same toaster, coupons and all.
  await page.goto(`${url}?semilla=e2e-cadena`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.player.coupons = 37; w.lift = { x: w.player.x, y: w.player.y, t: 10 }; })()`);
  await page.waitForFunction('window.__GE__.state().won && window.__GE__.state().report.length > 0', undefined, { timeout: 8000 });
  await page.waitForTimeout(900);
  const chainReport = (await state()).report.join(' | ');
  if (!chainReport.includes('Informática')) throw new Error(`El parte no anuncia la planta 2: ${chainReport}`);
  await shot('34a-cadena-parte.png');
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.waitForFunction('window.__GE__.state().ready && !window.__GE__.state().won && window.__GE__.scene.world.level === 2', undefined, { timeout: 8000 });
  const chain = await page.evaluate<{ coupons: number; kind: string }>('(() => { const w = window.__GE__.scene.world; return { coupons: w.player.coupons, kind: w.room.kind }; })()');
  if (chain.coupons !== 37 || chain.kind !== 'start') throw new Error(`La planta 2 no sigue con la misma tostadora: ${JSON.stringify(chain)}`);
  await page.waitForTimeout(600);
  await shot('34b-cadena-planta2.png');
  // And from floor 2 up to the Juguetería (M10 3), the same way.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.lift = { x: w.player.x, y: w.player.y, t: 10 }; })()`);
  await page.waitForFunction('window.__GE__.state().won && window.__GE__.state().report.length > 0', undefined, { timeout: 8000 });
  await page.waitForTimeout(900);
  const chainReport3 = (await state()).report.join(' | ');
  if (!chainReport3.includes('Juguetería')) throw new Error(`El parte no anuncia la planta 3: ${chainReport3}`);
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.waitForFunction('window.__GE__.state().ready && !window.__GE__.state().won && window.__GE__.scene.world.level === 3', undefined, { timeout: 8000 });
  const chain3 = await page.evaluate<{ coupons: number; kind: string }>('(() => { const w = window.__GE__.scene.world; return { coupons: w.player.coupons, kind: w.room.kind }; })()');
  if (chain3.coupons !== 37 || chain3.kind !== 'start') throw new Error(`La planta 3 no sigue con la misma tostadora: ${JSON.stringify(chain3)}`);
  await page.waitForTimeout(600);
  await shot('34c-cadena-planta3.png');
  // And from the Juguetería up to the Oficinas (M10 planta 4 (3)).
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.lift = { x: w.player.x, y: w.player.y, t: 10 }; })()`);
  await page.waitForFunction('window.__GE__.state().won && window.__GE__.state().report.length > 0', undefined, { timeout: 8000 });
  await page.waitForTimeout(900);
  const chainReport4 = (await state()).report.join(' | ');
  if (!chainReport4.includes('Oficinas')) throw new Error(`El parte no anuncia la planta 4: ${chainReport4}`);
  await shot('34d-parte-planta3.png');
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.waitForFunction('window.__GE__.state().ready && !window.__GE__.state().won && window.__GE__.scene.world.level === 4', undefined, { timeout: 8000 });
  const chain4 = await page.evaluate<{ coupons: number; kind: string }>('(() => { const w = window.__GE__.scene.world; return { coupons: w.player.coupons, kind: w.room.kind }; })()');
  if (chain4.coupons !== 37 || chain4.kind !== 'start') throw new Error(`La planta 4 no sigue con la misma tostadora: ${JSON.stringify(chain4)}`);
  await page.waitForTimeout(600);
  await shot('34e-cadena-planta4.png');
  console.log('Plantas encadenadas: de la 1 a la 4, una tras otra, con la misma tostadora.');

  // M8: floor 2's own passive items, on a treasure pedestal and in the inventory.
  await page.goto(`${url}?semilla=e2e-objetos2&sala=tesoro&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  await page.waitForTimeout(1400);
  await shot('35a-planta2-tesoro.png');
  await page.evaluate(`(() => { const g = window.__GE__; for (const id of ['usb', 'antivirus', 'hdmi', 'ventilador', 'actualizacion']) g.giveItem(id); })()`);
  const own2 = await page.evaluate<number>("window.__GE__.scene.world.player.items.filter((id) => ['usb', 'antivirus', 'hdmi', 'ventilador', 'actualizacion'].includes(id)).length");
  if (own2 !== 5) throw new Error(`Faltan objetos de la planta 2 en la tostadora (${own2} de 5)`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('35b-planta2-inventario.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  // The gaming mouse: a critical hit on a dummy (every shot a critical, for the picture).
  await page.goto(`${url}?semilla=e2e-critico&sala=sala-pruebas&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies = [];
    for (const id of ['raton', 'bateria', 'cookies', 'avion', 'copia']) g.giveItem(id); w.player.weapon.def.bullets = { crit: { chance: 1, mul: 2 } };
    const d = w.dummies[0]; w.player.x = d.x - 80; w.player.y = d.y; })()`);
  await page.waitForTimeout(500);
  const dc = await dummy(0);
  await aimAt(dc.x, dc.y);
  await page.mouse.down();
  await page.waitForTimeout(450);
  await aimAt(dc.x, dc.y);
  await shot('35c-critico.png');
  await page.mouse.up();
  const crit = await page.evaluate<number>('window.__GE__.scene.world.dummies[0].damageTaken');
  // A critical Secador shot is 1.6 × 2.
  if (crit < 3) throw new Error(`El Ratón Gaming no hace críticos (${crit} de daño)`);
  // The backup: half a heart left and a bullet in the face; it comes back instead of going down.
  await page.waitForTimeout(700);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.hp = 1; w.player.invulnerable = 0; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction("window.__GE__.scene.world.player.hp === 2 && !window.__GE__.scene.world.player.items.includes('copia')", undefined, { timeout: 3000 });
  await page.waitForTimeout(350);
  await shot('35d-copia.png');
  if (await page.evaluate<boolean>('window.__GE__.state().over')) throw new Error('La Copia de Seguridad no ha evitado la baja');
  console.log('Planta 2: sus objetos pasivos, en el tesoro y en el inventario; el doble clic del ratón y la copia de seguridad.');

  // M10 (6a): floor 3's first five passive items in the inventory, and the empty box shrugging a hit off.
  const own3 = ['pilas-no-incluidas', 'muelle', 'purpurina', 'menu-infantil', 'caja-vacia'];
  await page.goto(`${url}?semilla=e2e-objetos3&sala=sala-pruebas&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies = [];
    for (const id of ${JSON.stringify(own3)}) g.giveItem(id); })()`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('39a-planta3-inventario.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  let shrugged = false;
  for (let i = 0; i < 25 && !shrugged; i++) {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.hp = w.player.def.maxHp; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
    await page.evaluate(bulletAt(24));
    await page.waitForTimeout(200);
    shrugged = await page.evaluate<boolean>('(() => { const w = window.__GE__.scene.world; return w.player.hp === w.player.def.maxHp && w.player.invulnerable > 0; })()');
  }
  if (!shrugged) throw new Error('La Caja de Cartón Vacía no ha parado ni un golpe en 25');
  await shot('39b-era-solo-la-caja.png');
  // M10 (6b1): the vibrating pad shakes a ring of bullets out of the toaster when it is hit
  // (the box taken away, so the hit lands).
  await page.waitForTimeout(1200);
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; g.giveItem('mando-vibracion');
    w.player.mods = w.player.mods.filter((m) => m.id !== 'caja-vacia'); w.player.hp = w.player.def.maxHp; w.player.invulnerable = 0; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player').length >= 10", undefined, { timeout: 3000 });
  await page.waitForTimeout(260);
  await shot('39c-mando-vibracion.png');
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  console.log('Planta 3: sus cinco primeros objetos en el inventario, «Era solo la caja» y el corro del mando con vibración.');

  // M10 (6b2): mixed plasticine and glitter (Manualidades): the bullets stick to the wall in
  // glittery blobs. Then the virtual pet is fed when the test room is emptied.
  await page.goto(`${url}?semilla=e2e-plastilina&sala=sala-pruebas&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies = [];
    for (const id of ['plastilina', 'purpurina', 'mascota-virtual']) g.giveItem(id); w.player.x = 110; w.player.y = 200; })()`);
  await page.waitForTimeout(1600);
  await page.mouse.down();
  for (const y of [110, 160, 210, 260, 310]) {
    await aimAt(0, y);
    await page.waitForTimeout(260);
  }
  await page.mouse.up();
  await page.waitForTimeout(150);
  const stuck = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.stuck).length");
  if (stuck < 2) throw new Error(`La Plastilina Mezclada no deja pegotes (${stuck})`);
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.player.synergies.includes('manualidades')"))) throw new Error('No salta la sinergia Manualidades');
  await shot('39d-plastilina.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.petHurt = false; w.emptyT = w.room.restock - 0.05; })()`);
  await page.waitForFunction('(window.__GE__.scene.world.player.pet ?? 0) === 1', undefined, { timeout: 3000 });
  await page.waitForTimeout(350);
  await shot('39e-mascota.png');
  console.log('Planta 3: los pegotes de plastilina con purpurina (Manualidades) y la mascota virtual alimentada.');

  // M10 planta 4 (6a): floor 4's first five passive items in the inventory, then the mug lost at the first hit.
  const own4 = ['taza-empleado', 'corbata-lunes', 'cafe-maquina', 'silla-ruedas', 'bola-antiestres'];
  await page.goto(`${url}?semilla=e2e-objetos4&sala=sala-pruebas&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies = [];
    for (const id of ${JSON.stringify(own4)}) g.giveItem(id); })()`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('51a-planta4-inventario.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.hp = w.player.def.maxHp; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('(() => { const w = window.__GE__.scene.world; return w.player.hp < w.player.def.maxHp; })()', undefined, { timeout: 3000 });
  await page.waitForTimeout(250);
  await shot('51b-taza-perdida.png');
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  console.log('Planta 4: sus cinco primeros objetos en el inventario, y la taza perdida al primer golpe.');

  // M10 planta 4 (6b1): the Economato with the visitor's pass: every price a quarter off.
  await page.goto(`${url}?semilla=e2e-acreditacion&sala=tienda&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.player.coupons = 12;
    g.giveItem('acreditacion'); const k = w.pickups.find((q) => q.kind === 'ticket' && q.price !== undefined); w.player.x = k.x; w.player.y = k.y + 16; })()`);
  await page.waitForTimeout(900);
  const priceShown = await page.evaluate<string>(`(() => { const s = window.__GE__.scene;
    const k = s.world.pickups.find((q) => q.kind === 'ticket' && q.price !== undefined); return s.pickupSprites.get(k.id).price.text; })()`);
  if (priceShown !== '9') throw new Error(`Con la Acreditación el ticket debería costar 9 y pone ${priceShown}`);
  await shot('51c-acreditacion-tienda.png');
  console.log('Planta 4: la Acreditación de Visitante rebaja los precios del Economato.');

  // M10 planta 4 (6b2): Pósit de Urgente and Responder a Todos (Cadena de Correos): after a roll,
  // the urgent shot (yellow and red) hits and splits towards the others, its pieces urgent too.
  await page.goto(`${url}?semilla=e2e-correos-302&sala=oficina-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.holdT = 30;
    g.giveItem('posit-urgente'); g.giveItem('responder-todos'); })()`);
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.player.synergies.includes('cadena-correos')"))) throw new Error('No salta la sinergia Cadena de Correos');
  await page.waitForTimeout(1200);
  const mailTarget = await page.evaluate<{ x: number; y: number }>(`(() => { const w = window.__GE__.scene.world; const p = w.player;
    const e = w.enemies.filter((o) => o.state !== 'lurk').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return { x: e.x, y: e.y - 16 }; })()`);
  await aimAt(mailTarget.x, mailTarget.y);
  await page.keyboard.press('Space');
  await page.waitForFunction('window.__GE__.scene.world.player.urgent === true', undefined, { timeout: 2000 });
  await page.waitForTimeout(500);
  const mailAim = await page.evaluate<{ x: number; y: number }>(`(() => { const w = window.__GE__.scene.world; const p = w.player;
    const e = w.enemies.filter((o) => o.state !== 'lurk').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return { x: e.x, y: e.y - 16 }; })()`);
  await aimAt(mailAim.x, mailAim.y);
  await page.mouse.down();
  await page.waitForTimeout(40);
  await page.mouse.up();
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.reply && b.urgent && b.age > 0.06)", undefined, { timeout: 3000 });
  await shot('51d-cadena-correos.png');
  console.log('Planta 4: el Pósit de Urgente y Responder a Todos: la bala urgente se parte hacia los demás (Cadena de Correos).');

  // M11 (6a): floor 5's first five passive items in the inventory, the curly cord's corkscrew
  // bullets on their way to the dummies, and the expired promo code's stamp where a chest should be.
  const own5 = ['formulario-linea', 'tecla-almohadilla', 'tiempo-espera', 'codigo-caducado', 'cable-rizado'];
  await page.goto(`${url}?semilla=e2e-objetos5&sala=sala-pruebas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.enemies = [];
    for (const id of ${JSON.stringify(own5)}) g.giveItem(id); w.player.x = 110; w.player.y = 210; })()`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('52a-planta5-inventario.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  const dummy5 = await page.evaluate<{ x: number; y: number }>('(() => { const d = window.__GE__.scene.world.dummies[0]; return { x: d.x, y: d.y - 14 }; })()');
  await aimAt(dummy5.x, dummy5.y);
  await page.mouse.down();
  await page.waitForTimeout(420);
  await page.mouse.up();
  const waving = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player' && b.wave).length");
  if (waving < 1) throw new Error('El Cable de Teléfono Rizado no ondula las balas');
  await page.evaluate(`(() => { const s = window.__GE__.scene; const p = s.world.player; s.handleEvents([{ type: 'expired', x: p.x + 40, y: p.y + 10 }]); })()`);
  await page.waitForTimeout(250);
  await shot('52b-cable-rizado-caducado.png');
  console.log('Planta 5: sus cinco primeros objetos en el inventario, las balas en tirabuzón y la promoción caducada.');

  // M11 (6b1): in a room of floor 5, frozen: the answering machine plays a shot back (pale copies),
  // the queue ticket moves on («Van por el 13») and the enemy that hurt you blinks on the record.
  await page.goto(`${url}?semilla=e2e-contestador&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.holdT = 60;
    for (const id of ['numero-turno', 'contestador', 'llamada-grabada']) g.giveItem(id); })()`);
  await page.waitForTimeout(900);
  const callee = await page.evaluate<{ x: number; y: number }>(`(() => { const w = window.__GE__.scene.world; const p = w.player;
    const e = w.enemies.filter((o) => o.state !== 'lurk').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    e.markT = 6; e.markMul = 1.5; window.__GE__.scene.handleEvents([{ type: 'recorded', target: e.id, x: e.x, y: e.y, time: 6 }]);
    return { x: e.x, y: e.y - 14 }; })()`);
  // Away from it (a hit would turn it white while the room is frozen).
  await aimAt(callee.x < 240 ? callee.x + 260 : callee.x - 260, callee.y + 40);
  await page.mouse.down();
  await page.waitForTimeout(40);
  await page.mouse.up();
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.echo)", undefined, { timeout: 2000 });
  await page.evaluate(`(() => { const s = window.__GE__.scene; const p = s.world.player; s.handleEvents([{ type: 'queue', level: 1, top: false, x: p.x, y: p.y - 10 }]); })()`);
  await page.waitForTimeout(120);
  await shot('52c-contestador-grabada.png');
  console.log('Planta 5: el Contestador repite el disparo, el Número de Turno avanza y la Llamada Grabada marca al enemigo.');

  // M11 (6b2): the complaint form. The toaster fires away from the enemy that hurt it and the pink
  // copies turn round after it; over the toaster, the five-star rating counts a star.
  await page.goto(`${url}?semilla=e2e-reclamacion-195&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.holdT = 60;
    for (const id of ['hoja-reclamaciones', 'cinco-estrellas']) g.giveItem(id); })()`);
  await page.waitForTimeout(900);
  const culprit = await page.evaluate<{ x: number; y: number; px: number; py: number }>(`(() => { const w = window.__GE__.scene.world; const p = w.player;
    const e = w.enemies.filter((o) => o.state !== 'lurk').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    p.x = e.x > w.room.w / 2 ? e.x - 200 : e.x + 200; p.y = w.room.h - 70;
    w.player.complaint = { target: e.id, left: 3 };
    window.__GE__.scene.handleEvents([{ type: 'complaint', target: e.id, shots: 3, x: e.x, y: e.y }]);
    return { x: e.x, y: e.y - 14, px: p.x, py: p.y }; })()`);
  await page.waitForTimeout(200);
  // Straight away from it, to the side.
  await aimAt(culprit.px + (culprit.px > culprit.x ? 160 : -160), culprit.py + 30);
  await page.mouse.down();
  await page.waitForTimeout(260);
  await page.evaluate(`(() => { const s = window.__GE__.scene; const p = s.world.player; s.handleEvents([{ type: 'stars', stars: 3, need: 5, x: p.x, y: p.y - 10 }]); })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.chase !== undefined && b.age > 0.22)", undefined, { timeout: 2000 });
  await page.mouse.up();
  await shot('52d-hoja-reclamaciones.png');
  console.log('Planta 5: la Hoja de Reclamaciones manda las balas tras quien te ha dado y la Valoración cuenta estrellas.');

  // M8: the printer of floor 2. Invoices in the air, then a jam («Atasco de papel»).
  // (The seeds pick rooms with the enemy in them; the others are taken out, so only it is in the picture.)
  await page.goto(`${url}?semilla=e2e-impresora-12-256&sala=taller-expres&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = w.enemies.filter((e) => e.def.id === 'impresora'); })()");
  if (!(await page.evaluate<boolean>('window.__GE__.scene.world.enemies.length > 0'))) throw new Error('No hay impresora en la sala de la prueba');
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.color === 'invoice')", undefined, { timeout: 12000 });
  await page.waitForTimeout(250);
  await shot('35e-impresora.png');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'jam' && e.t > 0.15)", undefined, { timeout: 25000 });
  await shot('35f-impresora-atasco.png');
  console.log('Impresora: facturas al vuelo y un atasco de papel.');

  // M8: the fake chargers: lying as bait, then jumping up and giving a shock.
  await page.goto(`${url}?semilla=e2e-cargador-2-9&sala=taller-expres&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  // Only the chargers, and the toaster near them (but not near enough to wake them), so the camera shows them.
  // Left on their own they would jump up at once (M9b): they are told to be patient for this test.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = w.enemies.filter((e) => e.def.id === 'cargador');
    for (const e of w.enemies) { e.until = 60; e.phase = -60; }
    const c = w.enemies[0]; w.player.x = c.x - 110; w.player.y = c.y + 30; })()`);
  await page.waitForTimeout(1200);
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.enemies.every((e) => e.state === 'lurk')"))) throw new Error('Los cargadores no esperan tirados en el suelo');
  await shot('35g-cargador-cebo.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const c = w.enemies[0]; w.player.x = c.x - 52; w.player.y = c.y; w.player.vx = 0; w.player.vy = 0; })()");
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'reveal')", undefined, { timeout: 3000 });
  await page.waitForTimeout(200);
  await shot('35h-cargador-descubierto.png');
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.owner === 'enemy' && b.color === 'cyan')", undefined, { timeout: 8000 });
  await page.waitForTimeout(120);
  await shot('35i-cargador-calambre.png');
  console.log('Cargador Falso: de cebo en el suelo a calambre.');

  // M8: the wireless mouse: frozen without signal, the spot where it will turn up marked.
  await page.goto(`${url}?semilla=e2e-raton-6-14&sala=taller-expres&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = w.enemies.filter((e) => e.def.id === 'raton-inalambrico');
    const r = w.enemies[0]; w.player.x = r.x - 60; w.player.y = r.y + 70; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'warn' && e.t > 0.45)", undefined, { timeout: 8000 });
  await shot('35j-raton-congelado.png');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'brake')", undefined, { timeout: 3000 });
  await page.waitForTimeout(150);
  await shot('35k-raton-clic.png');
  console.log('Ratón Inalámbrico: se congela, aparece donde marcaba y hace clic.');

  // M8: the webcam: recording you with its line of sight, then sharing its screen with the microwave.
  await page.goto(`${url}?semilla=e2e-webcam-17-1556&sala=taller-expres&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.room.props = [];
    w.enemies = w.enemies.filter((e) => e.def.id === 'webcam' || e.def.id === 'microondas');
    if (!w.enemies.some((e) => e.def.id === 'webcam')) throw new Error('No hay webcam en la sala de la prueba');
    const c = w.enemies.find((e) => e.def.id === 'webcam'); w.player.x = c.x - 120; w.player.y = c.y + 20; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'webcam' && e.state === 'warn' && e.t > 0.6)", undefined, { timeout: 8000 });
  await shot('35l-webcam-grabando.png');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'webcam' && e.state === 'brake')", undefined, { timeout: 3000 });
  await page.waitForTimeout(160);
  await shot('35m-webcam-comparte.png');
  console.log('Webcam: graba con la línea de mira y comparte pantalla.');

  // M14 (v7b): the smart speaker.
  await speaker(page, url, shot);
  // M14e: the songs, heard for real (tools/e2e-musica.ts).
  await music(page, url);
  await edges(page, url, shot);

  // M10 (4a): the wind-up robot: running and bouncing (a fan of nuts on each bounce), run down
  // with its line over it, and winding itself up.
  await page.goto(`${url}?semilla=e2e-robot&sala=taller-expres`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('robot-cuerda', p.x + 60, p.y - 70); const r = w.enemies[0]; r.state = 'jam'; r.t = 0; r.until = 0.6; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.color === 'nut')", undefined, { timeout: 8000 });
  await page.waitForTimeout(140);
  await shot('35n-robot-rebote.png');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'robot-cuerda' && e.state === 'stun' && e.t > 0.15)", undefined, { timeout: 7000 });
  await shot('35o-robot-agotado.png');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'robot-cuerda' && e.state === 'jam' && e.t > 0.2)", undefined, { timeout: 3000 });
  await shot('35p-robot-cuerda.png');
  console.log('Robot de Cuerda: rebota soltando tuercas, se le acaba la cuerda y se la da solo.');

  // M10 planta 4 (4a): the shredder. Shot from the front it swallows the bullets (no damage) and
  // spits strips of paper back; then, close and in front, it warns with its blades red and lunges.
  await page.goto(`${url}?semilla=e2e-destructora-54&sala=planta-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; p.weapon.ammo = p.weapon.def.magazine; p.weapon.reload = 0; g.spawnIdle('destructora', p.x + 150, p.y - 10); })()`);
  await page.waitForTimeout(700);
  const shred = await page.evaluate<{ x: number; y: number }>(`(() => { const e = window.__GE__.scene.world.enemies[0]; e.until = 99; return { x: e.x, y: e.y - 14 }; })()`);
  await aimAt(shred.x, shred.y);
  await page.mouse.down();
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.color === 'strip')", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La destructora no escupe tiras de papel al tragarse balas'); });
  await page.mouse.up();
  await page.waitForTimeout(160);
  await shot('50p-destructora-tiras.png');
  const swallowed = await page.evaluate<{ hurt: number; n: number }>('(() => { const e = window.__GE__.scene.world.enemies[0]; return { hurt: e.damageTaken, n: e.swallowed }; })()');
  if (swallowed.hurt !== 0 || swallowed.n < 4) throw new Error(`De frente no debería hacerle daño: ${JSON.stringify(swallowed)}`);
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.bullets = []; const e = w.enemies[0]; e.until = e.t + 0.1; })()");
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'warn' && e.t > 0.2)", undefined, { timeout: 6000 })
    .catch(() => { throw new Error('La destructora no avisa antes de lanzarse'); });
  await shot('50q-destructora-atasco.png');
  console.log('Destructora: se traga las balas de frente, escupe tiras y avisa antes de lanzarse.');

  // M10 planta 4 (4b): the photocopier. Lid up, the green light and the line to the vacuum it
  // copies; the grey copy beside its original; and, broken, its copies fading out.
  await page.goto(`${url}?semilla=e2e-fotocopiadora&sala=planta-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('aspirador', p.x + 90, p.y - 40); g.spawnIdle('batidora', p.x + 70, p.y + 45); g.spawnIdle('fotocopiadora', p.x + 170, p.y + 5); })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'fotocopiadora' && e.state === 'warn' && e.t > 0.55)", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La fotocopiadora no se pone a copiar'); });
  await shot('50r-fotocopiadora-escanea.png');
  await page.waitForFunction('window.__GE__.scene.world.enemies.filter((e) => e.copyOf !== undefined).length >= 2', undefined, { timeout: 12000 })
    .catch(() => { throw new Error('La fotocopiadora no saca copias'); });
  await page.waitForTimeout(500);
  await shot('50s-fotocopiadora-copias.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const e = w.enemies.find((o) => o.def.id === 'fotocopiadora'); e.damageTaken = e.def.hp; })()");
  await page.waitForTimeout(450);
  await shot('50t-fotocopiadora-sin-toner.png');
  const copiesLeft = await page.evaluate<number>('window.__GE__.scene.world.enemies.length');
  await page.waitForTimeout(900);
  const copiesAfter = await page.evaluate<number>('window.__GE__.scene.world.enemies.length');
  if (copiesAfter !== 2) throw new Error(`Al romperla, sus copias tenían que caer: quedaban ${copiesLeft} y luego ${copiesAfter}`);
  console.log('Fotocopiadora: escanea, saca copias grises y sin tóner se destiñen.');

  // M10 planta 4 (4c): the DENEGADO stamp. Up in the air with its square shadow over the toaster;
  // the ink on the floor; and a roll denied on it («Solicitud denegada»).
  await page.goto(`${url}?semilla=e2e-sello&sala=planta-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('sello', p.x + 80, p.y + 10); g.spawnIdle('sello', p.x - 90, p.y - 30);
    w.enemies.forEach((e, i) => { e.until = 0.4 + i * 0.5; e.volleys = 1 + i; }); })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'sello' && e.state === 'warn' && e.t > 0.3)", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('El sello no sube a estampar'); });
  await shot('50u-sello-aviso.png');
  await page.waitForFunction('window.__GE__.scene.world.ink.length >= 2', undefined, { timeout: 10000 })
    .catch(() => { throw new Error('El sello no deja tinta'); });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const k = w.ink[w.ink.length - 1]; k.t = 0;
    w.player.x = k.x + 6; w.player.y = k.y + 4; w.player.vx = 0; w.player.vy = 0; w.player.rollCooldown = 0; w.bullets = []; })()`);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.waitForTimeout(160);
  await page.keyboard.up('d');
  const rolled = await page.evaluate<boolean>('window.__GE__.scene.world.player.rollT >= 0');
  if (rolled) {
    const why = await page.evaluate<string>(`(() => { const w = window.__GE__.scene.world; const p = w.player;
      return JSON.stringify({ p: [Math.round(p.x), Math.round(p.y)], ink: w.ink.map((k) => [Math.round(k.x), Math.round(k.y), +k.t.toFixed(2)]) }); })()`);
    throw new Error(`En la tinta no se tenía que poder rodar ${why}`);
  }
  await shot('50v-sello-denegado.png');
  console.log('Sello: sube con su sombra, estampa tinta y en ella la voltereta se deniega.');

  // M10 planta 4 (4d): the portable air conditioner. Its cone of cold air with the streaks, the
  // toaster pushed along in it and its bullets bending away; then the frost it blows.
  await page.goto(`${url}?semilla=e2e-climatizador-302&sala=planta-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('climatizador', p.x - 120, p.y + 5); g.spawnIdle('batidora', p.x + 110, p.y - 40); w.enemies[0].until = 1.6; })()`);
  const acStart = await page.evaluate<number>('window.__GE__.scene.world.player.x');
  const acAim = await page.evaluate<{ x: number; y: number }>("(() => { const e = window.__GE__.scene.world.enemies[0]; return { x: e.x, y: e.y - 16 }; })()");
  await aimAt(acAim.x, acAim.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await shot('50w-climatizador-cono.png');
  await page.mouse.up();
  const acPushed = await page.evaluate<number>('window.__GE__.scene.world.player.x');
  if (acPushed <= acStart + 5) throw new Error(`El aire del climatizador no empuja a la tostadora (${acStart} → ${acPushed})`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy' && b.color === 'ice').length >= 4", undefined, { timeout: 6000 })
    .catch(() => { throw new Error('El climatizador no sopla escarcha'); });
  await page.waitForTimeout(150);
  await shot('50x-climatizador-copos.png');
  console.log('Climatizador: el cono de aire frío empuja a la tostadora, tuerce sus balas y sopla escarcha.');

  // M14b (h9d): the floor 4 enemies that kept their distance move their own way. The air
  // conditioner on its hose, plugged into the wall: the toaster out of its reach, the hose taut.
  // And the photocopier hiding behind a vacuum cleaner, on the far side from the toaster.
  await page.goto(`${url}?semilla=e2e-manguera&sala=planta-diafana&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; p.y = Math.min(p.y, 230); g.spawnIdle('climatizador', Math.max(40, p.x - 190), 52); w.enemies[0].until = 99; })()`);
  const hoseEnd = '(() => { const e = window.__GE__.scene.world.enemies[0]; return e.plug && Math.hypot(e.x - e.plug.x, e.y - e.plug.y) > e.plug.reach - 4; })()';
  await page.waitForFunction(hoseEnd, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('El climatizador no llega al final de su manguera'); });
  await page.waitForTimeout(200);
  await shot('50xa-climatizador-manguera.png');
  const hoseStretch = await page.evaluate<number>("(() => { const e = window.__GE__.scene.world.enemies[0]; return Math.hypot(e.x - e.plug.x, e.y - e.plug.y) - e.plug.reach; })()");
  if (hoseStretch > 1) throw new Error(`El climatizador se pasa de su manguera (${hoseStretch.toFixed(1)} px)`);
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('aspirador', p.x + 110, p.y); g.spawnIdle('fotocopiadora', p.x + 60, p.y + 70);
    const a = w.enemies[0]; a.state = 'stun'; a.until = 99; w.enemies[1].until = 99; })()`);
  const hidden = `(() => { const w = window.__GE__.scene.world; const [a, c] = w.enemies; const p = w.player;
    return c && Math.hypot(c.x - p.x, c.y - p.y) > Math.hypot(a.x - p.x, a.y - p.y) + 15 && Math.abs(c.y - a.y) < 14; })()`;
  await page.waitForFunction(hidden, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La fotocopiadora no se esconde detrás del aspirador'); });
  await shot('50xb-fotocopiadora-escondida.png');
  console.log('Planta 4: el climatizador va atado a su manguera y la fotocopiadora se esconde detrás de los demás.');

  // M11 (4a): the ticket dispenser. A turn called (the circle with its number and countdown),
  // missed (red, the fan of tickets), and the next one served (green).
  await page.goto(`${url}?semilla=e2e-dispensador-62&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('dispensador-turnos', p.x - 120, p.y - 10); w.enemies[0].callT = 0.2; w.enemies[0].until = 99; })()`);
  await page.waitForFunction("(() => { const t = window.__GE__.scene.world.enemies[0]?.turn; return t && t.state === 'called' && t.t > 0.6; })()", undefined, { timeout: 6000 })
    .catch(() => { throw new Error('El dispensador no llama ningún turno'); });
  await shot('50y-dispensador-turno.png');
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy' && b.color === 'ticket').length >= 12", undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Turno perdido y el dispensador no escupe su abanico'); });
  await page.waitForTimeout(120);
  await shot('50z-dispensador-perdido.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; const d = w.enemies[0]; d.callT = 0; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies[0]?.turn?.state === 'called'", undefined, { timeout: 6000 })
    .catch(() => { throw new Error('El dispensador no llama el segundo turno'); });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const t = w.enemies[0].turn; w.player.x = t.x; w.player.y = t.y; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies[0]?.turn?.state === 'served'", undefined, { timeout: 2000 })
    .catch(() => { throw new Error('La tostadora en el círculo y el turno no se atiende'); });
  await page.waitForTimeout(200);
  await shot('50za-dispensador-atendido.png');
  console.log('Dispensador: llama un turno con su círculo, lo da por perdido con un abanico de tiques y atiende el siguiente.');
  // M14b (h9e1): between turns it goes along the walls, about its distance from the toaster.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; const d = w.enemies[0]; delete d.turn; d.callT = 99; d.until = 99; d.state = 'idle'; })()`);
  const onWall = `(() => { const w = window.__GE__.scene.world; const d = w.enemies[0]; const T = 24;
    const wall = (x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || r < 0 || c >= w.room.cols || r >= w.room.rows || w.room.tiles[r * w.room.cols + c] === 1; };
    return [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([ux, uy]) => wall(d.x + ux * 16, d.y + uy * 16)) && Math.hypot(d.vx, d.vy) < 2; })()`;
  await page.waitForFunction(onWall, undefined, { timeout: 10000 })
    .catch(() => { throw new Error('El dispensador no se pega a la pared'); });
  await shot('50zb-dispensador-pared.png');
  console.log('Dispensador: entre turno y turno va pegado a la pared.');

  // M11 (4b): the queue posts. Their tape across the toaster's way (walking into it, it stays on
  // its side), the ring of steel balls, and one broken: the tape snaps back into the other.
  await page.goto(`${url}?semilla=e2e-postes&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnPair('poste-cola', p.x - 40, p.y - 56, p.x + 40, p.y - 56); w.enemies[0].queueT = 99; })()`);
  // Which side of the tape the toaster is on (the sign of the cross product, with the tape as it is now).
  const tapeSide = "(() => { const w = window.__GE__.scene.world; const [a, b] = w.enemies; const p = w.player; return Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)); })()";
  const sideBefore = await page.evaluate<number>(tapeSide);
  await page.keyboard.down('w');
  await page.waitForTimeout(1400);
  await shot('50zb-postes-cinta.png');
  await page.keyboard.up('w');
  const tapes = await page.evaluate<number>('window.__GE__.scene.world.enemies.filter((e) => e.mate !== undefined).length');
  if (tapes !== 2) throw new Error('Los postes no tienen la cinta tendida');
  if ((await page.evaluate<number>(tapeSide)) !== sideBefore) throw new Error('La tostadora ha cruzado la cinta de los postes andando hacia ella');
  await page.evaluate('window.__GE__.scene.world.enemies[0].queueT = 0.1');
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy' && b.color === 'steel').length >= 4", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Los postes no sueltan sus bolas de acero'); });
  await page.waitForTimeout(150);
  await shot('50zc-postes-bolas.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; const b = w.enemies[1]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction("(() => { const e = window.__GE__.scene.world.enemies; return e.length === 1 && e[0].mate === undefined && e[0].state === 'reveal'; })()", undefined, { timeout: 3000 })
    .catch(() => { throw new Error('Roto un poste, el otro no suelta la cinta'); });
  await page.waitForTimeout(80);
  await shot('50zd-postes-sueltan.png');
  console.log('Postes de Cola: la cinta no se cruza, sueltan bolas de acero y, roto uno, la cinta vuelve al otro.');

  // M11 (4c): the virtual assistant. Its bubbles waiting halfway («…»), its shield of frequently
  // asked questions up after three shots from the same side, and «¿Le he ayudado?» when it breaks.
  await page.goto(`${url}?semilla=e2e-asistente&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('asistente-virtual', p.x + 120, p.y - 20); w.enemies[0].until = 0.2; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.color === 'bubble' && b.pause && !b.resumed && b.age > b.pause.at + 0.1)", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Los bocadillos del asistente no se paran a mitad de camino'); });
  await shot('50ze-asistente-escribiendo.png');
  const botAt = await page.evaluate<{ x: number; y: number }>("(() => { const e = window.__GE__.scene.world.enemies[0]; e.state = 'warn'; e.until = 999; return { x: e.x, y: e.y - 16 }; })()");
  await aimAt(botAt.x, botAt.y);
  await page.mouse.down();
  await page.waitForFunction('!!window.__GE__.scene.world.enemies[0]?.faq', undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Tres disparos desde el mismo sitio y el asistente no sube su escudo'); });
  await page.waitForTimeout(350);
  await shot('50zf-asistente-faq.png');
  await page.mouse.up();
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; const a = w.enemies[0]; a.damageTaken = a.def.hp; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy' && b.color === 'help').length >= 2", undefined, { timeout: 3000 })
    .catch(() => { throw new Error('Roto el asistente, no salen los botones de «¿Le he ayudado?»'); });
  await page.waitForTimeout(250);
  await shot('50zg-asistente-ayudado.png');
  console.log('Asistente Virtual: bocadillos que esperan a mitad de camino, escudo de preguntas frecuentes y «¿Le he ayudado?».');
  // M14b (h9e2): it evades the question. Aimed at for a moment, it glides out of the line of fire.
  await page.goto(`${url}?semilla=e2e-asistente-evasivas-310&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('asistente-virtual', p.x + 110, p.y); const a = w.enemies[0]; a.state = 'walk'; a.until = 999; })()`);
  const evadeAt = await page.evaluate<{ x: number; y: number }>('(() => { const e = window.__GE__.scene.world.enemies[0]; return { x: e.x, y: e.y - 16 }; })()');
  await aimAt(evadeAt.x, evadeAt.y);
  await page.waitForFunction('(window.__GE__.scene.world.enemies[0]?.evade?.n ?? 0) >= 1', undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Apuntándole, el asistente no se aparta'); });
  await page.waitForTimeout(200);
  await shot('50zgb-asistente-evasivas.png');
  console.log('Asistente Virtual: si le apuntas, se aparta de la línea de tiro («Reformule su pregunta»).');

  // M11 (4d): the reception phone. Its three rings, its call (a fat ball that homes in), «Le paso
  // con un compañero» (the dotted line, then the swap) and, with nobody left, the hold music.
  await page.goto(`${url}?semilla=e2e-telefono&sala=ventanillas&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; g.spawnIdle('telefono-recepcion', p.x + 110, p.y - 10); const ph = w.enemies[0]; ph.until = 0.1; ph.volleys = 0; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy' && b.color === 'red').length >= 12", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('El teléfono no suena (no salen sus anillos de balas)'); });
  await shot('50zh-telefono-timbres.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; w.emitters = [];
    const ph = w.enemies[0]; ph.state = 'idle'; ph.t = 0; ph.until = 0.1; ph.volleys = 0; ph.callNext = true; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.color === 'call' && b.age > 0.35)", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('El teléfono no llama'); });
  await shot('50zi-telefono-llamada.png');
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.bullets = []; const p = w.player;
    g.spawnIdle('asistente-virtual', p.x - 130, p.y - 60); const ph = w.enemies[0]; ph.state = 'idle'; ph.t = 0; ph.until = 999; ph.damageTaken = ph.def.hp / 2; })()`);
  await page.waitForFunction('(window.__GE__.scene.world.enemies[0].transfer?.t ?? 0) > 0.45', undefined, { timeout: 3000 })
    .catch(() => { throw new Error('Pasada la mitad de su vida, el teléfono no pasa con un compañero'); });
  await shot('50zj-telefono-pasa.png');
  await page.waitForFunction('!window.__GE__.scene.world.enemies[0].transfer', undefined, { timeout: 3000 });
  await page.waitForTimeout(120);
  await shot('50zk-telefono-cambio.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.bullets = []; w.enemies = [w.enemies[0]]; const ph = w.enemies[0];
    ph.state = 'idle'; ph.t = 0; ph.until = 999; ph.transferCd = 0; ph.damageTaken += 0.5; })()`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.color === 'note' && b.age > 0.6).length >= 10", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Sin compañeros, el teléfono no pone a la tostadora en espera'); });
  await shot('50zl-telefono-espera.png');
  console.log('Teléfono de Recepción: timbres, llamada, «Le paso con un compañero» (se cambian de sitio) y la música de espera.');

  // M10 (4b): the remote-control car: drifting round the toaster (tyre marks), aiming its ram,
  // stalling (batteries not included) and overturned.
  await page.goto(`${url}?semilla=e2e-coche&sala=taller-expres`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; p.y -= 60; g.spawnIdle('coche-teledirigido', p.x + 90, p.y); const c = w.enemies[0]; c.state = 'walk'; c.t = 0; c.until = 1.5; c.stallT = 99; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'warn' && e.t > 0.2)", undefined, { timeout: 8000 });
  await shot('35q-coche-apunta.png');
  await page.evaluate("(() => { const c = window.__GE__.scene.world.enemies[0]; c.stallT = 0.3; })()");
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.state === 'off' && e.t > 0.15)", undefined, { timeout: 8000 });
  await shot('35r-coche-pilas.png');
  await page.evaluate("(() => { const c = window.__GE__.scene.world.enemies[0]; c.state = 'stun'; c.t = 0; c.until = 1.5; c.vx = 0; c.vy = 0; })()");
  await page.waitForTimeout(500);
  await shot('35s-coche-volcado.png');
  console.log('Coche Teledirigido: derrapa alrededor, apunta la embestida, se queda sin pilas y vuelca.');

  // M10 (4c): the bucket of pieces, on floor 3: lid up, a handful in the air (yellow marks where
  // they will land), then the pieces lying on the floor round the toaster.
  await page.goto(`${url}?semilla=e2e-cubo&sala=taller-expres&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; p.y -= 50; g.spawnIdle('cubo-piezas', p.x + 120, p.y - 10); const c = w.enemies[0]; c.state = 'idle'; c.t = 0; c.until = 0.6; })()`);
  await page.waitForFunction("window.__GE__.scene.world.frost.some((f) => f.brick !== undefined && f.t > -0.45 && f.t < -0.25)", undefined, { timeout: 8000 });
  await shot('35t-cubo-lanza.png');
  await page.evaluate("(() => { const c = window.__GE__.scene.world.enemies[0]; c.until = 0.2; })()");
  await page.waitForFunction("window.__GE__.scene.world.frost.filter((f) => f.brick !== undefined && f.t > 0.3).length >= 6", undefined, { timeout: 8000 });
  await shot('35u-cubo-piezas.png');
  console.log('Cubo de Piezas: levanta la tapa, lanza piezas en parábola y se quedan en el suelo.');

  // M10 (4d): the surprise envelope, on floor 3: hopping and spitting confetti, then torn open
  // (what comes out pops out sideways, with its line).
  await page.goto(`${url}?semilla=e2e-sobre-7&sala=taller-expres&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = []; w.bullets = [];
    const p = w.player; p.y -= 50; g.spawnIdle('sobre-sorpresa', p.x + 100, p.y - 10); g.spawnIdle('sobre-sorpresa', p.x - 90, p.y + 20);
    for (const e of w.enemies) { e.until = 0.3; } w.enemies[1].volleys = 0; })()`);
  await page.waitForFunction(
    "(() => { const w = window.__GE__.scene.world; return w.enemies[0].state === 'charge' && w.enemies[0].t > 0.15 && w.bullets.length > 3; })()",
    undefined,
    { timeout: 8000 },
  );
  await shot('35v-sobre-salta.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.bullets = []; for (const e of w.enemies) e.damageTaken = 99; })()");
  await page.waitForTimeout(260);
  await shot('35w-sobre-sorpresa.png');
  console.log('Sobre Sorpresa: salta, escupe confeti y al romperse sale la sorpresa.');

  // M8: el Router del Wifi, floor 2's boss: its card, the waves with their holes from it and its
  // repeaters, the reboot at half life and the dropped connections of phase 2.
  await page.goto(`${url}?semilla=e2e-router&sala=jefe-informatica&planta=2`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const routerJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'router-wifi')";
  if (!(await page.evaluate<boolean>(`!!${routerJs} && !!window.__GE__.scene.world.intro`))) throw new Error('El Router no está en la Sala de Redes o no se presenta');
  await page.waitForTimeout(2000);
  await shot('36a-router-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.waitForFunction("window.__GE__.scene.world.enemies.filter((e) => e.def.id === 'repetidor').length === 2", undefined, { timeout: 3000 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'cyan' && b.age > 0.5 && v.contains(b.x, b.y)).length >= 12; })()`,
    undefined,
    { timeout: 20000 },
  );
  await shot('36b-router-ondas.png');
  // M14b (h10a2): it hops to the repeater nearest the toaster, swapping places; the line warns of it.
  // (The toaster a little way from a repeater, so that one is nearer it than the Router: worth a hop.)
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const b = ${routerJs};
    const r = w.enemies.find((e) => e.def.id === 'repetidor' && e.owner === b.id);
    w.player.x = r.x + (r.x < w.room.w / 2 ? 100 : -100); w.player.y = r.y;
    b.x = w.room.w - r.x; b.y = w.room.h / 2; b.handoffIn = 0; })()`);
  await page.waitForFunction(`(() => { const b = ${routerJs}; return !!b.handoff && b.handoff.t < b.handoff.warn * 0.5; })()`, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('El Router no avisa de que salta a un repetidor'); });
  await shot('36ba-router-cambio-punto.png');
  await page.waitForFunction(`!${routerJs}.handoff`, undefined, { timeout: 4000 });
  await page.evaluate(`(() => { const b = ${routerJs}; b.damageTaken = Math.ceil(b.def.hp / 2) + 1; })()`);
  await page.waitForFunction(`${routerJs}.bossPhase === 1`, undefined, { timeout: 3000 });
  await page.waitForTimeout(2400);
  if ((await page.evaluate<string>(`${routerJs}.state`)) !== 'roar') throw new Error('El Router no se está reiniciando');
  if (await page.evaluate<boolean>("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'repetidor')")) throw new Error('Los repetidores siguen en pie durante el reinicio');
  await shot('36c-router-reinicio.png');
  await page.waitForFunction(`${routerJs}.state !== 'roar'`, undefined, { timeout: 4000 });
  await page.waitForFunction(
    `(() => { const w = window.__GE__.scene.world; const b = ${routerJs};
      return w.emitters.filter((e) => e.source === b.id && e.height <= 3 && e.t > -0.5).length >= 3; })()`,
    undefined,
    { timeout: 30000 },
  );
  await shot('36d-router-caidas.png');
  console.log('Router del Wifi: cartel, ondas con hueco y repetidores, reinicio y caídas de conexión.');

  // M14 (j2): la Lavadora Programa Eco, floor 1's second boss: its card, the foam of Prelavado,
  // stopping to weigh the load, the odd socks of Lavado bouncing off the walls and the spin.
  await page.goto(`${url}?semilla=e2e-lavadora&sala=jefe&jefe=À`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const lavJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'lavadora-eco')";
  if (!(await page.evaluate<boolean>(`!!${lavJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Lavadora no está en la sala del jefe o no se presenta');
  await page.waitForTimeout(2000);
  await shot('63a-lavadora-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.evaluate(`${lavJs}.muteIn = 99`);
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'foam' && b.age > 1.2 && v.contains(b.x, b.y)).length >= 10; })()`,
    undefined,
    { timeout: 20000 },
  ).catch(() => { throw new Error('La Lavadora no suelta espuma en el prelavado'); });
  await shot('63b-lavadora-espuma.png');
  // M14b (h10a1): it walks by pivots, leaning onto one corner and then the other.
  await page.waitForFunction(
    `(() => { const b = ${lavJs}; const st = b.def.brain.waddle.step;
      return b.state === 'idle' && Math.hypot(b.vx, b.vy) > 30 && b.waddleT > st * 0.4 && b.waddleT < st * 0.6; })()`,
    undefined,
    { timeout: 10000 },
  ).catch(() => { throw new Error('La Lavadora no anda a pivotes'); });
  await shot('63ba-lavadora-pivotes.png');
  await page.waitForFunction(`${lavJs}.state === 'idle'`, undefined, { timeout: 8000 });
  await page.evaluate(`${lavJs}.muteIn = 0`);
  await page.waitForFunction(`${lavJs}.state === 'stun'`, undefined, { timeout: 3000 })
    .catch(() => { throw new Error('La Lavadora no se para a pesar la carga'); });
  await page.waitForTimeout(500);
  await shot('63c-lavadora-pesando.png');
  await page.evaluate(`(() => { const b = ${lavJs}; b.damageTaken = Math.ceil(b.def.hp * 0.4); b.muteIn = 99; })()`);
  await page.waitForFunction(`${lavJs}.bossPhase === 1`, undefined, { timeout: 5000 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView; s.world.enemies.forEach((e) => { if (e.def.id === 'lavadora-eco') e.muteIn = 99; });
      return s.world.bullets.filter((b) => b.color === 'sock' && (b.bounce ?? 2) < 2 && v.contains(b.x, b.y)).length >= 2; })()`,
    undefined,
    { timeout: 25000 },
  ).catch(() => { throw new Error('Los calcetines de la Lavadora no rebotan'); });
  await shot('63d-lavadora-calcetines.png');
  await page.evaluate(`(() => { const b = ${lavJs}; b.damageTaken = Math.ceil(b.def.hp * 0.72); })()`);
  await page.waitForFunction(`${lavJs}.bossPhase === 2`, undefined, { timeout: 5000 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView; s.world.enemies.forEach((e) => { if (e.def.id === 'lavadora-eco') e.muteIn = 99; });
      return s.world.bullets.filter((b) => b.color === 'cyan' && b.age > 0.3 && v.contains(b.x, b.y)).length >= 18; })()`,
    undefined,
    { timeout: 25000 },
  ).catch(() => { throw new Error('La Lavadora no centrifuga'); });
  await shot('63e-lavadora-centrifugado.png');
  console.log('Lavadora Programa Eco: cartel, espuma, pesando la carga, calcetines que rebotan y centrifugado.');

  // M14 (j3): la Nube de Almacenamiento, floor 2's second boss: its card, the rain lanes marked and
  // falling, «Sincronizando…» with its bar, and the wall of folders once its storage is full.
  await page.goto(`${url}?semilla=e2e-nube&sala=jefe-informatica&jefe=Ç`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const nubeJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'nube-almacenamiento')";
  if (!(await page.evaluate<boolean>(`!!${nubeJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Nube no está en la sala del jefe o no se presenta');
  await page.waitForTimeout(2000);
  await shot('64a-nube-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  // Only one attack at a time, picked here: the rain (weights of the phase, in the page's data).
  const nubeOnly = (kind: string): string =>
    `(() => { const b = ${nubeJs}; const ph = b.def.brain.phases[b.bossPhase ?? 0]; ph.attacks.forEach((a) => { a.weight = a.kind === '${kind}' ? 1 : 0; }); })()`;
  await page.evaluate(nubeOnly('rain'));
  await page.waitForFunction(
    `window.__GE__.scene.world.emitters.filter((e) => e.mark === 'rain' && e.t > -0.45 && e.t < 0).length >= 3`,
    undefined,
    { timeout: 15000 },
  ).catch(() => { throw new Error('La Nube no marca las calles de la lluvia'); });
  await shot('64b-nube-calles.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView; return s.world.bullets.filter((b) => b.color === 'drop' && v.contains(b.x, b.y)).length >= 10; })()`,
    undefined,
    { timeout: 5000 },
  )
    .catch(() => { throw new Error('No llueve'); });
  await shot('64c-nube-lluvia.png');
  // M14b (h10a2): it hangs over the toaster, north of it, wherever it goes (over the furniture too).
  await page.keyboard.down('a');
  await page.waitForTimeout(900);
  await page.keyboard.up('a');
  await page.waitForFunction(
    `(() => { const b = ${nubeJs}; const p = window.__GE__.scene.world.player; return b.y < p.y - 40 && Math.abs(b.x - p.x) < 90; })()`,
    undefined,
    { timeout: 8000 },
  ).catch(() => { throw new Error('La Nube no se pone encima de la tostadora'); });
  await shot('64ca-nube-encima.png');
  await page.evaluate(nubeOnly('sync'));
  await page.waitForFunction(`(() => { const b = ${nubeJs}; return b.state === 'warn' && b.t > 1.6; })()`, undefined, { timeout: 15000 })
    .catch(() => { throw new Error('La Nube no sincroniza'); });
  await shot('64d-nube-sincronizando.png');
  // Shot hard enough while it fills: the bar breaks.
  await page.evaluate(`(() => { const b = ${nubeJs}; b.damageTaken += 9; })()`);
  await page.waitForFunction(`${nubeJs}.state === 'stun'`, undefined, { timeout: 3000 })
    .catch(() => { throw new Error('La barra de la Nube no se rompe'); });
  await page.waitForTimeout(300);
  await shot('64e-nube-error.png');
  await page.evaluate(`(() => { const b = ${nubeJs}; b.damageTaken = Math.ceil(b.def.hp * 0.55); })()`);
  await page.waitForFunction(`${nubeJs}.bossPhase === 1`, undefined, { timeout: 5000 });
  await page.evaluate(nubeOnly('folders'));
  await page.waitForFunction(`window.__GE__.scene.world.room.props.filter((p) => p.def.id === 'carpeta-nube').length >= 3`, undefined, { timeout: 15000 })
    .catch(() => { throw new Error('La Nube no suelta carpetas'); });
  await page.waitForTimeout(400);
  await shot('64f-nube-carpetas.png');
  console.log('Nube de Almacenamiento: cartel, calles de lluvia, lluvia, sincronizando y el muro de carpetas.');

  // M14 (j4): la Consola Edición Coleccionista, floor 3's second boss: its card, the cartridges, its
  // loot boxes (one opening by itself), the update, and the season pass with a season announced.
  await page.goto(`${url}?semilla=e2e-consola&sala=jefe-jugueteria&jefe=È`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const consolaJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'consola-coleccionista')";
  if (!(await page.evaluate<boolean>(`!!${consolaJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Consola no está en la sala del jefe o no se presenta');
  await page.waitForTimeout(2000);
  await shot('65a-consola-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  const consolaOnly = (pick: string): string =>
    `(() => { const b = ${consolaJs}; const ph = b.def.brain.phases[b.bossPhase ?? 0]; ph.attacks.forEach((a) => { a.weight = (a.pattern ?? a.kind) === '${pick}' ? 1 : 0; }); })()`;
  await page.evaluate(consolaOnly('consola-cartuchos'));
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView; return s.world.bullets.filter((b) => b.color === 'cartridge' && v.contains(b.x, b.y)).length >= 6; })()`,
    undefined,
    { timeout: 15000 },
  ).catch(() => { throw new Error('La Consola no dispara cartuchos'); });
  await shot('65b-consola-cartuchos.png');
  // M14b (h10b1): «Lag»: its ghost walks ahead of it, and it snaps over. (Away from the top wall, so
  // the camera has it whole.)
  await page.waitForFunction(
    `(() => { const b = ${consolaJs}; const g = b.lagGhost; return b.state === 'idle' && !!g && b.y > 150 && g.y > 150 && Math.hypot(g.x - b.x, g.y - b.y) > 22; })()`,
    undefined,
    { timeout: 30000 },
  ).catch(() => { throw new Error('El fantasma de la Consola no se separa de ella'); });
  await shot('65ba-consola-lag.png');
  await page.evaluate(consolaOnly('summon'));
  await page.waitForFunction(`window.__GE__.scene.world.enemies.filter((e) => e.def.id === 'caja-botin').length >= 2`, undefined, { timeout: 15000 })
    .catch(() => { throw new Error('La Consola no suelta cajas de botín'); });
  await page.evaluate(consolaOnly('consola-mando'));
  await page.waitForTimeout(900);
  await shot('65c-consola-cajas.png');
  await page.waitForFunction(`window.__GE__.scene.world.enemies.some((e) => e.def.id === 'caja-botin' && e.state === 'jam')`, undefined, { timeout: 9000 })
    .catch(() => { throw new Error('Las cajas de botín no tiemblan antes de abrirse'); });
  await page.waitForTimeout(500);
  await shot('65d-consola-caja-tiembla.png');
  // «Actualización obligatoria», now.
  await page.evaluate(`(() => { const b = ${consolaJs}; b.muteIn = 0; })()`);
  await page.waitForFunction(`${consolaJs}.state === 'stun'`, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La Consola no se para a actualizarse'); });
  await page.waitForTimeout(500);
  await shot('65e-consola-actualizando.png');
  await page.evaluate(`(() => { const b = ${consolaJs}; b.damageTaken = Math.ceil(b.def.hp * 0.55); })()`);
  await page.waitForFunction(`${consolaJs}.bossPhase === 1 && ${consolaJs}.season !== undefined`, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La Consola no saca el pase de temporada'); });
  await page.evaluate(`(() => { const b = ${consolaJs}; b.seasonT = 7.6; })()`);
  await page.waitForFunction(`${consolaJs}.season === 1`, undefined, { timeout: 3000 });
  await page.waitForTimeout(1200);
  await shot('65f-consola-temporada.png');
  console.log('Consola Edición Coleccionista: cartel, cartuchos, cajas de botín, una que tiembla, la actualización y el pase de temporada.');

  // M10 (5b): el Muñeco de Moda, floor 3's boss: its card, the accessories, the catwalk with its
  // flashes, and the sales (the tag on its box comes down and the repeated dolls come out).
  await page.goto(`${url}?semilla=e2e-muneco&sala=jefe-jugueteria&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const munecoJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'muneco-moda')";
  if (!(await page.evaluate<boolean>(`!!${munecoJs} && !!window.__GE__.scene.world.intro`))) throw new Error('El Muñeco no está en el Escaparate o no se presenta');
  await page.waitForTimeout(2000);
  await shot('38a-muneco-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'accessory' && b.age > 0.3 && v.contains(b.x, b.y)).length >= 8; })()`,
    undefined,
    { timeout: 25000 },
  );
  await shot('38b-muneco-accesorios.png');
  // M14b (h10b1): «Desfile»: between attacks it walks straight legs and poses at the end of each one.
  await page.waitForFunction(`(() => { const b = ${munecoJs}; return b.state === 'idle' && (b.catPose ?? 0) > 0.15 && b.catAcross !== undefined; })()`, undefined, { timeout: 20000 })
    .catch(() => { throw new Error('El Muñeco no posa al final de un tramo'); });
  await shot('38ba-muneco-desfile.png');
  // The catwalk: posing over its lane, then down it with the flashes going off behind.
  await page.waitForFunction(`(() => { const b = ${munecoJs}; return b.state === 'warn' && !!b.runTo && b.t > 0.3; })()`, undefined, { timeout: 40000 });
  await shot('38c-muneco-pose.png');
  await page.waitForFunction(
    `(() => { const w = window.__GE__.scene.world; return w.emitters.some((e) => e.mark === 'flash') &&
      w.bullets.filter((b) => b.by === 'muneco-moda' && b.color === 'red').length >= 12; })()`,
    undefined,
    { timeout: 6000 },
  );
  await shot('38d-muneco-pasarela.png');
  // The sales: down to −50 %, with its repeated dolls out.
  await page.evaluate(`(() => { const b = ${munecoJs}; b.damageTaken = Math.ceil(b.def.hp * 0.42); })()`);
  await page.waitForFunction(`${munecoJs}.bossPhase === 1`, undefined, { timeout: 3000 });
  await page.waitForTimeout(700);
  await shot('38e-muneco-rebajas.png');
  await page.evaluate(`(() => { const b = ${munecoJs}; b.damageTaken = Math.ceil(b.def.hp * 0.55); })()`);
  await page.waitForFunction(`${munecoJs}.bossPhase === 2`, undefined, { timeout: 3000 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'accessory' && b.age > 0.4 && v.contains(b.x, b.y)).length >= 14; })()`,
    undefined,
    { timeout: 25000 },
  );
  await shot('38f-muneco-anillos.png');
  const helpers = await page.evaluate<number>("window.__GE__.scene.world.enemies.filter((e) => e.def.id === 'munequito-repetido').length");
  if (helpers < 2) throw new Error(`Las rebajas no traen repetidos: ${helpers}`);
  // M10 (5c): «Fin de existencias». It breaks out of its box (left behind as an obstacle) and
  // spins on the spot, peeling off spirals of sale stickers.
  await page.evaluate(`(() => { const b = ${munecoJs}; b.damageTaken = Math.ceil(b.def.hp * 0.78); })()`);
  await page.waitForFunction(`${munecoJs}.bossPhase === 4`, undefined, { timeout: 3000 });
  await page.waitForTimeout(450);
  await shot('38g-muneco-sin-caja.png');
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.room.props.some((p) => p.def.id === 'caja-muneco')"))) throw new Error('El Muñeco no deja su caja');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'sticker' && b.age > 0.25 && v.contains(b.x, b.y)).length >= 18; })()`,
    undefined,
    { timeout: 25000 },
  );
  await shot('38h-muneco-pegatinas.png');
  console.log('Muñeco de Moda: cartel, accesorios, pasarela con destellos, rebajas con su etiqueta y sus repetidos, y sin caja con sus pegatinas.');

  // M10 planta 4 (5b): El Director de Recursos Inhumanos, floor 4's boss: his card, the business
  // cards, the dismissal letters, and the «Reestructuración» (the partitions marked and moving,
  // the slides, his own stamp).
  await page.goto(`${url}?semilla=e2e-director&sala=jefe-oficinas&planta=4`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const directorJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'director-rrhh')";
  if (!(await page.evaluate<boolean>(`!!${directorJs} && !!window.__GE__.scene.world.intro`))) throw new Error('El Director no está en la Sala de Juntas o no se presenta');
  await page.waitForTimeout(2000);
  await shot('39a-director-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'bizcard' && b.age > 0.3 && v.contains(b.x, b.y)).length >= 8; })()`,
    undefined,
    { timeout: 25000 },
  );
  await shot('39b-director-tarjetas.png');
  // M14b (h10b2): «Distancia de seguridad»: he rolls backwards in his chair, facing the toaster.
  await page.waitForFunction(
    `(() => { const b = ${directorJs}; const p = window.__GE__.scene.world.player;
      return b.kicked && b.state === 'idle' && Math.hypot(b.vx, b.vy) > 60 && (b.vx * (b.x - p.x) + b.vy * (b.y - p.y)) > 0 && b.y > 140; })()`,
    undefined,
    { timeout: 20000 },
  ).catch(() => { throw new Error('El Director no rueda hacia atrás en su silla'); });
  await shot('39ba-director-silla.png');
  // The letters in the air, their red rings on the carpet.
  await page.waitForFunction("window.__GE__.scene.world.frost.filter((f) => f.look === 'carta-despido' && f.t > -0.45 && f.t < -0.15).length >= 2", undefined, { timeout: 40000 });
  await shot('39c-director-cartas.png');
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.color === 'sheet' && b.age > 0.3).length >= 8", undefined, { timeout: 4000 });
  await shot('39d-director-folios.png');
  // «Reestructuración»: the clap, the partitions' new places marked with dashes.
  await page.evaluate(`(() => { const b = ${directorJs}; b.damageTaken = Math.ceil(b.def.hp * 0.42); })()`);
  await page.waitForFunction(`${directorJs}.bossPhase === 1`, undefined, { timeout: 3000 });
  await page.waitForFunction("window.__GE__.scene.world.room.props.some((p) => p.slide && p.slide.t > 0.5)", undefined, { timeout: 3000 });
  await shot('39e-director-reestructuracion.png');
  await page.waitForFunction("window.__GE__.scene.world.room.props.some((p) => p.slide && p.slide.t > p.slide.warn + 0.3)", undefined, { timeout: 3000 });
  await shot('39f-director-mamparas.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'slide' && b.age > 0.4 && v.contains(b.x, b.y)).length >= 14; })()`,
    undefined,
    { timeout: 30000 },
  );
  await shot('39g-director-diapositivas.png');
  // His stamp: two square shadows, then the ink.
  await page.waitForFunction("window.__GE__.scene.world.emitters.filter((e) => e.stamp && e.t > -0.35).length >= 2", undefined, { timeout: 40000 });
  await shot('39h-director-sello.png');
  await page.waitForFunction(`window.__GE__.scene.world.ink.some((k) => k.source === ${directorJs}.id && k.t > 0.3)`, undefined, { timeout: 3000 });
  await shot('39i-director-tinta.png');
  // M10 planta 4 (5c): «Despido procedente». He gets up, his chair rolls off on its own and rams;
  // on his feet he spins the line of cuts (a spiral with a hole to follow).
  await page.evaluate(`(() => { const b = ${directorJs}; b.damageTaken = Math.ceil(b.def.hp * 0.78); })()`);
  await page.waitForFunction(`${directorJs}.bossPhase === 2`, undefined, { timeout: 3000 });
  await page.waitForTimeout(450);
  await shot('39j-director-de-pie.png');
  const chairJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'silla-director')";
  if (!(await page.evaluate<boolean>(`!!${chairJs}`))) throw new Error('La silla del Director no sale rodando');
  await page.waitForFunction(`${chairJs} && ${chairJs}.state === 'warn'`, undefined, { timeout: 25000 });
  await shot('39k-director-silla.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'cut' && b.age > 0.8 && v.contains(b.x, b.y)).length >= 16; })()`,
    undefined,
    { timeout: 40000 },
  );
  await shot('39l-director-recortes.png');
  console.log(
    'Director de Recursos Inhumanos: cartel, tarjetas, cartas de despido y sus folios, reestructuración de mamparas, ' +
      'diapositivas, su sello, y de pie con la silla suelta y la línea de recortes.',
  );

  // M14 (j5): la Fuente de Agua de Oficina, floor 4's second boss: its card, the gulps that go out and
  // fall back, the paper cups, the splashes and their puddles, the filter, its bottle rolling loose
  // with both taps open, and the new one.
  await page.goto(`${url}?semilla=e2e-fuente&sala=jefe-oficinas&planta=4&jefe=Ò`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const fuenteJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'fuente-agua')";
  if (!(await page.evaluate<boolean>(`!!${fuenteJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Fuente no está en la sala del jefe o no se presenta');
  await page.waitForTimeout(2000);
  await shot('66a-fuente-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  const fuenteOnly = (pick: string): Promise<unknown> =>
    page.evaluate(`(() => { const b = ${fuenteJs}; b.muteIn = 99;
      b.def.brain.phases[b.bossPhase ?? 0].attacks.forEach((a) => { a.weight = (a.look ?? a.pattern) === '${pick}' ? 1 : 0; }); })()`);
  const fuenteBullets = async (color: string, n: number, age: number, name: string): Promise<void> => {
    await page.waitForFunction(
      `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
        return s.world.bullets.filter((b) => b.color === '${color}' && b.age > ${age} && v.contains(b.x, b.y)).length >= ${n}; })()`,
      undefined,
      { timeout: 25000 },
    ).catch(() => { throw new Error(`La Fuente no dispara ${color}`); });
    await shot(name);
  };
  await fuenteOnly('fuente-borboton');
  await fuenteBullets('glug', 10, 0.5, '66b-fuente-borboton.png');
  await fuenteOnly('fuente-vasos');
  await fuenteBullets('cone', 8, 0.35, '66c-fuente-vasos.png');
  await fuenteOnly('salpicon');
  await page.waitForFunction("(window.__GE__.scene.world.room.puddles ?? []).length >= 3 && window.__GE__.scene.world.bullets.some((b) => b.color === 'drop')", undefined, { timeout: 25000 })
    .catch(() => { throw new Error('La Fuente no moja el suelo'); });
  await shot('66d-fuente-charcos.png');
  await page.evaluate(`(() => { const b = ${fuenteJs}; b.muteIn = 0; })()`);
  await page.waitForFunction(`${fuenteJs}.state === 'stun'`, undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La Fuente no se para a limpiar el filtro'); });
  await page.waitForTimeout(400);
  await shot('66e-fuente-filtro.png');
  await page.evaluate(`(() => { const b = ${fuenteJs}; b.damageTaken = Math.ceil(b.def.hp * 0.45); })()`);
  await page.waitForFunction(`${fuenteJs}.bossPhase === 1`, undefined, { timeout: 8000 });
  await page.waitForTimeout(600);
  await shot('66f-fuente-sin-garrafa.png');
  await fuenteOnly('fuente-grifos');
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'garrafa-vacia' && e.state === 'charge')", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La garrafa vacía no sale rodando'); });
  await fuenteBullets('drop', 8, 0.2, '66g-fuente-grifos.png');
  await page.evaluate(`(() => { const b = ${fuenteJs}; b.damageTaken = Math.ceil(b.def.hp * 0.75); })()`);
  await page.waitForFunction(`${fuenteJs}.bossPhase === 2`, undefined, { timeout: 8000 });
  await fuenteOnly('fuente-borboton-2');
  await fuenteBullets('glug', 14, 0.4, '66h-fuente-garrafa-nueva.png');
  console.log('Fuente de Agua de Oficina: cartel, borbotones, vasos de cono, charcos, el filtro, la garrafa rodando, los dos grifos y la garrafa nueva.');

  // M14 (j6): la Política de Devoluciones, floor 5's second boss: its card, the small print, the
  // asterisks and their note, the clauses (marked, then in force), rolling, and the amended conditions.
  await page.goto(`${url}?semilla=e2e-politica&sala=jefe-atencion&planta=5&jefe=Ù`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const politicaJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'politica-devoluciones')";
  if (!(await page.evaluate<boolean>(`!!${politicaJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Política no está en la sala del jefe o no se presenta');
  await page.waitForTimeout(2000);
  await shot('67a-politica-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  const politicaOnly = (pick: string): Promise<unknown> =>
    page.evaluate(`(() => { const b = ${politicaJs}; b.muteIn = 99;
      b.def.brain.phases[b.bossPhase ?? 0].attacks.forEach((a) => { a.weight = (a.pattern ?? a.kind) === '${pick}' ? 1 : 0; }); })()`);
  const politicaWait = async (cond: string, name: string, what: string): Promise<void> => {
    await page.waitForFunction(`(() => { const w = window.__GE__.scene.world; const b = ${politicaJs}; return ${cond}; })()`, undefined, { timeout: 25000 })
      .catch(() => { throw new Error(`La Política: ${what}`); });
    await shot(name);
  };
  await politicaOnly('politica-letra');
  await politicaWait("w.bullets.filter((k) => k.color === 'letter').length >= 70", '67b-politica-letra.png', 'no suelta la letra pequeña');
  await politicaOnly('politica-asteriscos');
  await politicaWait("w.bullets.filter((k) => k.note && !k.resumed && k.age > 0.7).length >= 5", '67c-politica-asteriscos.png', 'no lanza asteriscos');
  await politicaOnly('clauses');
  await politicaWait('w.clauses.some((c) => c.t > c.warn * 0.6 && c.t < c.warn)', '67d-politica-clausulas-aviso.png', 'no marca cláusulas');
  await politicaWait('w.clauses.some((c) => c.t > c.warn + 0.2)', '67e-politica-clausulas.png', 'las cláusulas no entran en vigor');
  await politicaWait("b.scroll && b.scroll.mode === 'roll' && b.scroll.t > 0.2", '67f-politica-rodando.png', 'no se enrolla');
  await page.evaluate(`(() => { const b = ${politicaJs}; b.damageTaken = Math.ceil(b.def.hp * 0.55); })()`);
  await page.waitForFunction(`${politicaJs}.bossPhase === 1`, undefined, { timeout: 8000 });
  await politicaOnly('politica-renglones');
  await politicaWait("w.bullets.filter((k) => k.color === 'letter').length >= 24", '67g-politica-particulares.png', 'no lee los renglones');
  console.log('Política de Devoluciones: cartel, letra pequeña, asteriscos, cláusulas marcadas y en vigor, enrollada y las condiciones particulares.');

  // M11 (5b, 2c2): La Centralita, floor 5's boss, in her room of four departments and low counters:
  // her card, the voice menu (the zones lit, then the wrong ones red and the rain), her plugs and
  // hold music; and «Le paso con el departamento» (the circle on the toaster, put through to another
  // department, and her reception phone). Rolling over a low counter.
  await page.goto(`${url}?semilla=e2e-centralita&sala=jefe-atencion&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const centralitaJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'centralita')";
  if (!(await page.evaluate<boolean>(`!!${centralitaJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Centralita no está en su sala o no se presenta');
  await page.waitForTimeout(2000);
  await shot('51a-centralita-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  // The voice menu: the zones lit while she reads it out, then which one, then the rain.
  await page.waitForFunction(`(() => { const m = ${centralitaJs}.menu; return !!m && !m.said && m.t > 0.3; })()`, undefined, { timeout: 30000 });
  await shot('51b-centralita-menu.png');
  await page.waitForFunction(`(() => { const m = ${centralitaJs}.menu; return !!m && m.said && m.rainAt - m.t < 0.6 && !m.rained; })()`, undefined, { timeout: 4000 });
  await shot('51c-centralita-pulse.png');
  await page.waitForFunction(`(() => { const m = ${centralitaJs}.menu; return !!m && m.rained && m.t > m.rainAt + 0.08; })()`, undefined, { timeout: 4000 });
  await shot('51d-centralita-lluvia.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'plug' && b.age > 0.3 && v.contains(b.x, b.y)).length >= 6; })()`,
    undefined,
    { timeout: 40000 },
  );
  await shot('51e-centralita-clavijas.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'note' && b.age > 0.8 && v.contains(b.x, b.y)).length >= 12; })()`,
    undefined,
    { timeout: 40000 },
  );
  await shot('51f-centralita-espera.png');
  // M14b (h10b3): «Se arrastra con los cables»: her cord plugged into the wall, the lane marked, and
  // then hauling herself down it.
  await page.waitForFunction(`(() => { const c = ${centralitaJs}.cord; return !!c && c.t > c.warn * 0.7 && c.t < c.warn; })()`, undefined, { timeout: 15000 })
    .catch(() => { throw new Error('La Centralita no lanza su cable'); });
  await shot('51fa-centralita-cable.png');
  await page.waitForFunction(`(() => { const b = ${centralitaJs}; const c = b.cord; return !!c && c.t > c.warn && Math.hypot(b.vx, b.vy) > 90; })()`, undefined, { timeout: 15000 })
    .catch(() => { throw new Error('La Centralita no se arrastra por su cable'); });
  await shot('51fb-centralita-arrastre.png');
  // Rolling over a low counter: from just above the left one, rolling down, it lands below it.
  await page.waitForFunction(`!${centralitaJs}.menu`, undefined, { timeout: 5000 });
  const counter = await page.evaluate<{ x: number; top: number; bottom: number }>(`(() => {
    const pr = window.__GE__.scene.world.room.props.find((p) => p.def.id === 'mostrador-bajo' && p.x < window.__GE__.scene.world.room.w / 2);
    return { x: pr.x, top: pr.box.y, bottom: pr.box.y + pr.box.h }; })()`);
  await page.evaluate(`(() => { const p = window.__GE__.scene.world.player; p.x = ${counter.x}; p.y = ${counter.top - 6}; p.vx = 0; p.vy = 0; p.rollCooldown = 0; })()`);
  await page.keyboard.down('s');
  await page.keyboard.down('Space');
  await page.waitForTimeout(120);
  await shot('51g-centralita-mostrador-rodando.png');
  await page.keyboard.up('Space');
  await page.waitForFunction('!window.__GE__.state().rolling', undefined, { timeout: 2000 });
  await page.keyboard.up('s');
  const landed = await page.evaluate<number>('window.__GE__.scene.world.player.y');
  if (landed <= counter.bottom) throw new Error(`Rodando no se cruza el mostrador bajo (y ${landed}, el mostrador acaba en ${counter.bottom})`);
  // «Le paso con el departamento»: the phone she calls, the circle on the toaster, and put through.
  await page.evaluate(`(() => { const b = ${centralitaJs}; b.damageTaken = Math.ceil(b.def.hp * 0.42); })()`);
  await page.waitForFunction(`${centralitaJs}.bossPhase === 1`, undefined, { timeout: 3000 });
  await page.waitForTimeout(500);
  await shot('51h-centralita-departamentos.png');
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'telefono-recepcion')"))) throw new Error('La Centralita no llama a un Teléfono de Recepción');
  await page.waitForFunction(`(() => { const m = ${centralitaJs}.deptMark; return !!m && m.t > 0.35; })()`, undefined, { timeout: 15000 });
  await shot('51i-centralita-timbre.png');
  const putFrom = await page.evaluate<{ x: number; y: number }>('(() => { const p = window.__GE__.scene.world.player; return { x: p.x, y: p.y }; })()');
  await page.waitForFunction(`!${centralitaJs}.deptMark`, undefined, { timeout: 2000 });
  await page.waitForTimeout(180);
  await shot('51j-centralita-transferida.png');
  const putTo = await page.evaluate<{ x: number; y: number }>('(() => { const p = window.__GE__.scene.world.player; return { x: p.x, y: p.y }; })()');
  if (Math.hypot(putTo.x - putFrom.x, putTo.y - putFrom.y) < 40) throw new Error('La Centralita no pasa a la tostadora a otro departamento');
  // M11 (5c): «Se ha cortado la llamada». She tears her plugs out (they fly off all round), sweeps
  // the room with four arms of cord (shown first as dotted lines) and goes quiet now and then.
  await page.evaluate(`(() => { const b = ${centralitaJs}; b.damageTaken = Math.ceil(b.def.hp * 0.78); })()`);
  await page.waitForFunction(`${centralitaJs}.bossPhase === 2`, undefined, { timeout: 3000 });
  await page.waitForFunction(
    `window.__GE__.scene.world.bullets.filter((b) => b.color === 'plug' && b.age > 0.15).length >= 12`,
    undefined,
    { timeout: 4000 },
  );
  await shot('51k-centralita-arranca-clavijas.png');
  // In the open (where the transfers left her depends on timing): by a counter, half the coils
  // are born inside it and the sweep is too thin to show.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const b = ${centralitaJs}; const p = w.player;
    b.x = w.room.w * 0.7; b.y = 128; p.x = w.room.w * 0.45; p.y = 110; b.muteIn = 99; })()`);
  await page.waitForFunction(
    `window.__GE__.scene.world.emitters.some((e) => e.source === ${centralitaJs}.id && e.arms && e.t < 0 && e.t > -0.35)`,
    undefined,
    { timeout: 15000 },
  );
  await shot('51l-centralita-aviso-cables.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'cord' && v.contains(b.x, b.y)).length >= 50; })()`,
    undefined,
    { timeout: 6000 },
  );
  await shot('51m-centralita-cables.png');
  await page.evaluate(`${centralitaJs}.muteIn = 0`);
  await page.waitForFunction(`${centralitaJs}.state === 'stun' && ${centralitaJs}.t > 0.25`, undefined, { timeout: 8000 });
  await shot('51n-centralita-muda.png');
  console.log(
    'La Centralita: cartel, menú de voz (zonas, la buena y la lluvia), clavijas, música de espera, el mostrador bajo rodando, ' +
      'la transferencia de departamento, y la llamada cortada (las clavijas arrancadas, los cables que barren y muda).',
  );

  // A whole floor (the default page): walk out of the entrance through a door and into the next room.
  await page.goto(`${url}?semilla=e2e-planta`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const where = (): Promise<{ room: number; kind: string; shut: boolean; enemies: number }> =>
    page.evaluate(`(() => { const w = window.__GE__.scene.world; return { room: w.floor.current, kind: w.room.kind, shut: w.doorsShut, enemies: w.enemies.length }; })()`);
  const start = await where();
  if (start.kind !== 'start' || start.shut) throw new Error(`La planta no empieza en una entrada abierta: ${JSON.stringify(start)}`);
  await page.waitForTimeout(600);
  await shot('16a-planta-entrada.png');
  // Stand a few steps from a door and walk into it (east or west if there is one: it is a longer walk on screen).
  const door = await page.evaluate<{ dir: string }>(`(() => {
    const w = window.__GE__.scene.world; const ds = w.room.doors;
    const d = ds.find((x) => x.dir === 'E') || ds.find((x) => x.dir === 'W') || ds[0];
    const p = w.player;
    p.x = d.dir === 'E' ? d.x - 30 : d.dir === 'W' ? d.x + d.w + 30 : d.x + d.w / 2;
    p.y = d.dir === 'N' ? d.y + d.h + 30 : d.dir === 'S' ? d.y - 30 : d.y + d.h / 2 + 4;
    return { dir: d.dir };
  })()`);
  const key = { N: 'w', S: 's', E: 'd', W: 'a' }[door.dir] ?? 'd';
  await page.keyboard.down(key);
  await page.waitForFunction(`window.__GE__.scene.world.floor.current !== ${start.room}`, undefined, { timeout: 4000 });
  await page.waitForTimeout(60);
  await shot('16b-planta-fundido.png');
  // Still holding the key on the other side of the door: the toaster keeps walking in without
  // letting go and pressing it again (nota del humano del 2026-10-30).
  await page.waitForTimeout(500);
  const pos = (): Promise<{ x: number; y: number }> => page.evaluate('(() => { const p = window.__GE__.scene.world.player; return { x: p.x, y: p.y }; })()');
  const p0 = await pos();
  await page.waitForTimeout(300);
  const p1 = await pos();
  const walked = { N: p0.y - p1.y, S: p1.y - p0.y, E: p1.x - p0.x, W: p0.x - p1.x }[door.dir] ?? 0;
  if (walked < 8) throw new Error(`Con la tecla pulsada al cruzar la puerta, el personaje no sigue andando (${walked.toFixed(1)} px en 0,3 s)`);
  await page.keyboard.up(key);
  await page.waitForTimeout(700);
  await shot('16c-planta-sala-vecina.png');
  const next = await where();
  console.log(`Planta: de la sala ${start.room} (entrada) a la ${next.room} (${next.kind}, ${next.enemies} enemigos) por la puerta ${door.dir}`);
  if (next.kind === 'combat' && (!next.shut || next.enemies === 0)) throw new Error('Al entrar en una sala de combate no se cierran las persianas');
  if ((await state()).fps < 30) throw new Error(`Va lento en la planta: ${(await state()).fps} fps`);
  // Clear it and walk back the way we came.
  await page.evaluate('window.__GE__.scene.world.enemies.forEach((e) => { e.damageTaken = e.def.hp; })');
  await page.waitForTimeout(1200);
  const back = { N: 'S', S: 'N', E: 'W', W: 'E' }[door.dir]!;
  await page.evaluate(`(() => {
    const w = window.__GE__.scene.world; const d = w.room.doors.find((x) => x.dir === '${back}'); const p = w.player;
    p.x = d.dir === 'E' ? d.x - 20 : d.dir === 'W' ? d.x + d.w + 20 : d.x + d.w / 2;
    p.y = d.dir === 'N' ? d.y + d.h + 20 : d.dir === 'S' ? d.y - 20 : d.y + d.h / 2 + 4;
  })()`);
  const bkey = { N: 'w', S: 's', E: 'd', W: 'a' }[back] ?? 'a';
  await page.keyboard.down(bkey);
  await page.waitForFunction(`window.__GE__.scene.world.floor.current === ${start.room}`, undefined, { timeout: 4000 });
  await page.keyboard.up(bkey);
  await page.waitForTimeout(500);
  await shot('16d-planta-vuelta.png');
  // The minimap with the whole floor known (as if every room had been visited): icons and corridors.
  await page.evaluate('(() => { const s = window.__GE__.scene; s.world.floor.rooms.forEach((r) => { r.visited = true; }); s.drawMinimap(); })()');
  await page.waitForTimeout(100);
  await shot('16e-minimapa.png');
  // What is left in rooms behind shows on the map, one mark per kind (nota del humano del 2026-11-05).
  await page.evaluate(`(() => { const s = window.__GE__.scene; const f = s.world.floor;
    const others = f.rooms.map((r, i) => i).filter((i) => i !== f.current && f.layout.rooms[i].kind === 'combat');
    const k = (kind) => ({ id: 90000 + Math.floor(Math.random() * 1e5), kind, value: 1, x: 100, y: 100, vx: 0, vy: 0, age: 1 });
    f.rooms[others[0]].pickups.push(k('ticket'), k('cupon'), k('cupon'));
    f.rooms[others[1]].pickups.push(k('corazon'));
    f.rooms[others[2]].pickups.push(k('cupon'), k('corazon'), k('objeto'));
    s.drawMinimap(); })()`);
  await page.waitForTimeout(100);
  await shot('16f-minimapa-botin.png');
  // From the floor into the boss room (not the loose ?sala=jefe): the start room's door is rewired
  // to lead there, as if it were next door. She must be there, with her entrance, doors shut.
  await page.goto(`${url}?semilla=e2e-planta`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const toBoss = await page.evaluate<{ dir: string }>(`(() => {
    const w = window.__GE__.scene.world; const f = w.floor; const here = f.layout.rooms[f.current];
    const boss = f.layout.rooms[f.layout.boss]; const opp = { N: 'S', S: 'N', E: 'W', W: 'E' };
    const door = here.doors.find((d) => !d.secret && boss.doors.some((b) => b.dir === opp[d.dir])) || here.doors.find((d) => !d.secret);
    door.to = f.layout.boss;
    const d = w.room.doors.find((x) => x.dir === door.dir); const p = w.player;
    p.x = d.dir === 'E' ? d.x - 20 : d.dir === 'W' ? d.x + d.w + 20 : d.x + d.w / 2;
    p.y = d.dir === 'N' ? d.y + d.h + 20 : d.dir === 'S' ? d.y - 20 : d.y + d.h / 2 + 4;
    return { dir: door.dir };
  })()`);
  const tkey = { N: 'w', S: 's', E: 'd', W: 'a' }[toBoss.dir] ?? 'd';
  await page.keyboard.down(tkey);
  await page.waitForFunction(`window.__GE__.scene.world.room.kind === 'boss'`, undefined, { timeout: 4000 });
  await page.keyboard.up(tkey);
  await page.waitForTimeout(900);
  const inBoss = await page.evaluate<{ boss: boolean; intro: boolean; shut: boolean }>(
    '(() => { const w = window.__GE__.scene.world; return { boss: w.enemies.some((e) => e.def.boss), intro: !!w.intro, shut: w.doorsShut }; })()',
  );
  await shot('16f-planta-jefa.png');
  console.log(`Planta: de la entrada a la sala de la jefa por la puerta ${toBoss.dir}: ${JSON.stringify(inBoss)}`);
  // M9b: the floor's treasure room keeps two shut chests, and nothing loose (nota del humano del 2026-10-30).
  await page.goto(`${url}?semilla=e2e-planta`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const toTreasure = await page.evaluate<{ dir: string }>(`(() => {
    const w = window.__GE__.scene.world; w.noDamage = true; const f = w.floor; const here = f.layout.rooms[f.current];
    const t = f.layout.rooms.find((r) => r.kind === 'treasure'); const opp = { N: 'S', S: 'N', E: 'W', W: 'E' };
    const door = here.doors.find((d) => !d.secret && t.doors.some((b) => b.dir === opp[d.dir])) || here.doors.find((d) => !d.secret);
    door.to = t.id;
    const d = w.room.doors.find((x) => x.dir === door.dir); const p = w.player;
    p.x = d.dir === 'E' ? d.x - 20 : d.dir === 'W' ? d.x + d.w + 20 : d.x + d.w / 2;
    p.y = d.dir === 'N' ? d.y + d.h + 20 : d.dir === 'S' ? d.y - 20 : d.y + d.h / 2 + 4;
    return { dir: door.dir };
  })()`);
  const trkey = { N: 'w', S: 's', E: 'd', W: 'a' }[toTreasure.dir] ?? 'd';
  await page.keyboard.down(trkey);
  await page.waitForFunction(`window.__GE__.scene.world.room.kind === 'treasure'`, undefined, { timeout: 4000 });
  await page.keyboard.up(trkey);
  await page.waitForTimeout(900);
  const inTreasure = await page.evaluate<{ chests: number; loose: number; tickets: number }>(
    "(() => { const w = window.__GE__.scene.world; return { chests: w.room.props.filter((p) => p.chest).length,"
      + " loose: w.pickups.filter((k) => k.kind !== 'cupon').length, tickets: w.player.tickets }; })()",
  );
  if (inTreasure.chests !== 1 || inTreasure.loose !== 0 || inTreasure.tickets !== 1) {
    throw new Error(`El tesoro de la planta no tiene un cofre y nada suelto, o no se empieza con un ticket: ${JSON.stringify(inTreasure)}`);
  }
  await shot('16g-planta-tesoro.png');
  if (!inBoss.boss || !inBoss.intro || !inBoss.shut) throw new Error(`Al entrar desde la planta, la jefa no está o no se presenta: ${JSON.stringify(inBoss)}`);

  // The boss room (M4): La Nevera Suprema makes her entrance; firing again skips the rest.
  await page.goto(`${url}?semilla=e2e-jefe&sala=jefe`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  if (!(await page.evaluate<boolean>('!!window.__GE__.scene.world.intro'))) throw new Error('La sala del jefe no tiene presentación');
  await page.waitForTimeout(450);
  await shot('17a-jefe-entrada.png');
  await page.waitForTimeout(850);
  await shot('17b-jefe-nombre.png');
  await page.waitForTimeout(700);
  await shot('17c-jefe-lema.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.waitForTimeout(900);
  await shot('17d-jefe-combate.png');
  // The boss's song is on (the click above unlocked the sound).
  const song = await page.evaluate<string | null>('window.__GE__.scene.sound2.playing?.name ?? null');
  if (song !== 'jefa') throw new Error(`En la sala de la jefa suena «${song}» en vez de «jefa»`);
  if (!(await page.evaluate<boolean>('window.__GE__.scene.world.doorsShut'))) throw new Error('La sala del jefe no cierra las persianas');
  // Phase 1: ice cubes from the dispenser, then frost lobbed at the toaster that slows it down.
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'ice' && b.age > 0.4 && v.contains(b.x, b.y)).length >= 10; })()`,
    undefined,
    { timeout: 15000 },
  );
  await shot('17e-nevera-cubitos.png');
  await page.waitForFunction('window.__GE__.scene.world.frost.some((f) => f.t < 0 && f.t > -0.5)', undefined, { timeout: 20000 });
  await shot('17f-nevera-escarcha-aire.png');
  await page.waitForFunction('window.__GE__.scene.world.frost.some((f) => f.t > 0.3)', undefined, { timeout: 5000 });
  await page.evaluate(`(() => {
    const w = window.__GE__.scene.world; const f = w.frost.find((x) => x.t > 0.3); w.player.x = f.x; w.player.y = f.y;
  })()`);
  await page.keyboard.down('d');
  await page.waitForTimeout(300);
  await shot('17g-nevera-escarcha.png');
  await page.keyboard.up('d');
  // M14b (h10a1): she skates, pushing off and gliding on, and leaves a trail of frost behind her.
  await page.waitForFunction(
    `(() => { const w = window.__GE__.scene.world; const b = w.enemies[0];
      return w.frost.filter((f) => f.trail).length >= 2 && Math.hypot(b.vx, b.vy) > 70; })()`,
    undefined,
    { timeout: 15000 },
  ).catch(() => { throw new Error('La Nevera no patina dejando su rastro de escarcha'); });
  await shot('17ga-nevera-patina.png');
  if ((await state()).fps < 30) throw new Error(`Va lento contra la jefa: ${(await state()).fps} fps`);
  // Phase 2 («Oferta irrechazable»): half her life gone, the door opens; loyalty cards that chase
  // and expired products spat from the fridge.
  await page.evaluate(`(() => { const b = window.__GE__.scene.world.enemies[0]; b.damageTaken = Math.ceil(b.def.hp / 2) + 1; })()`);
  await page.waitForFunction('window.__GE__.scene.world.enemies[0].bossPhase === 1', undefined, { timeout: 3000 });
  // The phase change: she stops, the screen clears and the phase card comes up over her life bar.
  await page.waitForTimeout(450);
  if ((await page.evaluate<string>('window.__GE__.scene.world.enemies[0].state')) !== 'roar') throw new Error('La nevera no se detiene al cambiar de fase');
  if (await page.evaluate<boolean>("window.__GE__.scene.world.bullets.some((b) => b.owner === 'enemy')")) throw new Error('Quedan balas enemigas al cambiar de fase');
  await shot('17k-nevera-cambio-fase.png');
  // Between attacks, so the open door is not hidden by the warning blink.
  await page.waitForFunction("window.__GE__.scene.world.enemies[0].state === 'idle'", undefined, { timeout: 8000 });
  await shot('17h-nevera-fase2.png');
  await page.waitForFunction(`window.__GE__.scene.world.bullets.filter((b) => b.color === 'card' && b.age > 0.6).length >= 3`, undefined, { timeout: 20000 });
  await shot('17i-nevera-tarjetas.png');
  await page.waitForFunction('window.__GE__.scene.world.frost.some((f) => f.product !== undefined && f.t > -0.45)', undefined, { timeout: 20000 });
  await shot('17j-nevera-caducados.png');
  if ((await state()).fps < 30) throw new Error(`Va lento en la fase 2: ${(await state()).fps} fps`);
  // Her life runs out: she comes apart for a while, then «Liquidación total» and the shutters go up.
  await page.evaluate(`(() => { const b = window.__GE__.scene.world.enemies[0]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies[0]?.state === 'dying'", undefined, { timeout: 3000 });
  await page.waitForTimeout(1500);
  await shot('17l-nevera-cayendo.png');
  await page.waitForFunction('window.__GE__.scene.world.enemies.length === 0', undefined, { timeout: 5000 });
  await page.waitForTimeout(1100);
  await shot('17m-nevera-liquidada.png');
  if (await page.evaluate<boolean>('window.__GE__.scene.world.doorsShut')) throw new Error('Las persianas no suben al caer la jefa');
  // The reward: a spare heart among the coupons, and the goods lift down to the next floor.
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.pickups.some((k) => k.kind === 'corazon')"))) throw new Error('La jefa no suelta un corazón');
  if (!(await page.evaluate<boolean>('!!window.__GE__.scene.world.lift'))) throw new Error('No aparece el montacargas');
  await page.waitForFunction('window.__GE__.scene.world.lift.t > 3.1', undefined, { timeout: 5000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = w.lift.x - 40; w.player.y = w.lift.y; })()`);
  await page.waitForTimeout(150);
  await shot('17n-montacargas.png');
  await page.keyboard.down('d');
  await page.waitForFunction('window.__GE__.state().won', undefined, { timeout: 5000 });
  await page.keyboard.up('d');
  await page.waitForTimeout(700);
  await shot('17o-montacargas-bajando.png');
  await page.waitForFunction('window.__GE__.state().report.length > 0', undefined, { timeout: 5000 });
  await page.waitForTimeout(900);
  await shot('17p-planta-superada.png');
  const won = await state();
  console.log(`Planta superada: ${won.report.join(' | ')}`);
  // R asks for a new unit: the run starts again.
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.waitForFunction('window.__GE__.state().ready && !window.__GE__.state().won', undefined, { timeout: 5000 });

  // M11 (3): the last floor has no lift. Its boss falling (here set off by hand: the fall itself is
  // tested in tests/plantas.test.ts) wins the whole run a moment later, where the toaster stands:
  // «Su incidencia ha sido cerrada».
  await page.goto(`${url}?semilla=e2e-final&planta=5`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  // The win goes into the player's record: put the record back afterwards (it is checked later on).
  const recordBefore = await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')");
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = []; w.finale = { x: w.player.x, y: w.player.y, t: 0 }; })()`);
  await page.waitForFunction('window.__GE__.state().won', undefined, { timeout: 6000 });
  if (await page.evaluate<boolean>('!!window.__GE__.scene.world.lift')) throw new Error('En la última planta ha salido un montacargas');
  await page.waitForFunction('window.__GE__.state().report.length > 0', undefined, { timeout: 5000 });
  await page.waitForTimeout(900);
  await shot('17q-partida-ganada.png');
  const final = await state();
  if (!final.report.some((l: string) => l.includes('plantas'))) throw new Error(`El parte de la partida ganada no es el suyo: ${final.report.join(' | ')}`);
  console.log(`Partida ganada: ${final.report.join(' | ')}`);
  await page.evaluate(`(() => { const r = ${JSON.stringify(recordBefore)}; const key = 'garantia-expirada/perfil';
    if (r === null) localStorage.removeItem(key); else localStorage.setItem(key, r); })()`);

  // M12 (2): with the appointment (?cita=1), the Centralita falling wins the run and raises the
  // Servicio Técnico's lift instead (here she is set down at the entrance and beaten by hand: the
  // way it happens in her room is tested in tests/servicio-acceso.test.ts).
  await page.goto(`${url}?semilla=e2e-cita&planta=5&cita=1`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = [];
    window.__GE__.spawnIdle('centralita', w.player.x + 70, w.player.y - 40);
    const b = w.enemies[w.enemies.length - 1]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction('!!window.__GE__.scene.world.lift', undefined, { timeout: 8000 });
  if (!(await page.evaluate<boolean>('!!window.__GE__.scene.world.lift.service'))) throw new Error('Con cita, el montacargas no es el del Servicio Técnico');
  if (await page.evaluate<boolean>('!!window.__GE__.scene.world.finale')) throw new Error('Con cita, la partida se cierra en la planta 5');
  await page.waitForTimeout(900);
  await shot('17r-servicio-incidencia-cerrada.png');
  await page.waitForFunction('window.__GE__.scene.world.lift.t > 3.1', undefined, { timeout: 6000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = w.lift.x - 40; w.player.y = w.lift.y; })()`);
  await page.waitForTimeout(150);
  await shot('17s-servicio-montacargas.png');
  await page.keyboard.down('d');
  await page.waitForFunction('window.__GE__.state().won', undefined, { timeout: 5000 });
  await page.keyboard.up('d');
  await page.waitForTimeout(600);
  await shot('17t-servicio-subiendo.png');
  await page.waitForFunction('window.__GE__.state().report.length > 0', undefined, { timeout: 5000 });
  await page.waitForTimeout(900);
  await shot('17u-servicio-parte.png');
  const upReport = await state();
  if (!upReport.report.some((l: string) => l.includes('Servicio Técnico'))) throw new Error(`El parte no anuncia el Servicio Técnico: ${upReport.report.join(' | ')}`);
  console.log(`Con cita: ${upReport.report.join(' | ')}`);
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.waitForFunction('window.__GE__.state().ready && !window.__GE__.state().won && window.__GE__.scene.world.level === 6', undefined, { timeout: 5000 });
  await page.waitForTimeout(600);
  await shot('17v-servicio-planta-6.png');
  const noShop = "window.__GE__.scene.world.floor.rooms.every((st) => st.template.kind !== 'shop' && st.template.kind !== 'treasure')";
  if (!(await page.evaluate<boolean>(noShop))) throw new Error('El Servicio Técnico tiene tienda o tesoro');
  // M12 (3a): a workshop room, its enemies reconditioned (grey, with the green sticker).
  await page.goto(`${url}?semilla=e2e-taller&sala=banco-pruebas&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  await page.waitForTimeout(1500);
  await shot('17w-taller-banco-pruebas.png');
  await page.goto(`${url}?semilla=e2e-taller-2&sala=almacen-piezas&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  await page.waitForTimeout(1500);
  await shot('17x-taller-almacen.png');
  // M12 (3b3): the workshop's belts. The toaster put on the top one, standing still: carried
  // towards the rollers at the cage; the shot as it gets there.
  await page.goto(`${url}?semilla=e2e-taller-3&sala=cinta-clasificacion&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  if (await page.evaluate<number>('window.__GE__.scene.world.conveyors.length') !== 2) throw new Error('La Cinta de Clasificación sin sus dos cintas');
  const putOnBelt = 'const w = window.__GE__.scene.world; const c = w.conveyors.find((k) => k.bite > 0 && k.y < 150);';
  await page.evaluate(`(() => { ${putOnBelt} w.player.x = c.dirX > 0 ? c.x + c.w - 150 : c.x + 150; w.player.y = c.y + c.h / 2; })()`);
  const beltX0 = await page.evaluate<number>('window.__GE__.scene.world.player.x');
  await page.waitForTimeout(2600);
  const beltX1 = await page.evaluate<number>('window.__GE__.scene.world.player.x');
  if (Math.abs(beltX1 - beltX0) < 40) throw new Error(`La cinta no arrastra a la tostadora (${beltX0} → ${beltX1})`);
  await shot('17y-taller-cinta.png');
  // M12 (3c): the workshop's own forklift, in its own colours next to a reconditioned (grey) webcam.
  await page.goto(`${url}?semilla=e2e-carretilla-2&sala=zona-embalaje&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.enemies.some((e) => e.def.id === 'carretilla')"))) throw new Error('Sin carretilla en la Zona de Embalaje');
  await page.waitForTimeout(1200);
  await shot('17z-taller-carretilla.png');
  // M14b (h9e2): it steers like a forklift and, after each charge, backs up beeping.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const f = w.enemies.find((e) => e.def.id === 'carretilla');
    w.enemies = [f]; w.bullets = []; w.spawnsEnemies = false; f.x = w.player.x - 90; f.y = w.player.y; f.dirX = 1; f.dirY = 0; f.state = 'walk'; f.t = 0; f.until = 0; })()`);
  await page.waitForFunction("window.__GE__.scene.world.enemies[0]?.state === 'reverse'", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('La carretilla no da marcha atrás tras embestir'); });
  await page.waitForTimeout(250);
  await shot('17za-taller-carretilla-marcha-atras.png');
  // M12 (4a): La Trituradora, the final boss, at the end of the workshop: her card, the scanner
  // beam over the toaster with the diagnosis, and the refurbished pattern that answers it.
  await page.goto(`${url}?semilla=e2e-trituradora&sala=jefe-taller&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  const trituradoraJs = "window.__GE__.scene.world.enemies.find((e) => e.def.id === 'trituradora')";
  if (!(await page.evaluate<boolean>(`!!${trituradoraJs} && !!window.__GE__.scene.world.intro`))) throw new Error('La Trituradora no está en su sala o no se presenta');
  await page.waitForTimeout(2000);
  await shot('53a-trituradora-cartel.png');
  await page.mouse.move(240, 120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction('!window.__GE__.scene.world.intro', undefined, { timeout: 1500 });
  await page.waitForFunction(`(() => { const s = window.__GE__.scene; return s.scans.length > 0 && s.scans[0].t > 0.35; })()`, undefined, { timeout: 15000 });
  await shot('53b-trituradora-diagnostico.png');
  // M14b (h10b3): «Orugas»: lined up, its run marked on the floor; then driving down it.
  await page.waitForFunction(`(() => { const t = ${trituradoraJs}.tread; return !!t && t.mode === 'aim' && t.t > 0.2; })()`, undefined, { timeout: 20000 })
    .catch(() => { throw new Error('La Trituradora no marca su recorrido'); });
  await shot('53ba-trituradora-orugas.png');
  await page.waitForFunction(`(() => { const t = ${trituradoraJs}.tread; return !!t && t.mode === 'drive' && t.t > 0.5; })()`, undefined, { timeout: 10000 })
    .catch(() => { throw new Error('La Trituradora no avanza sobre sus orugas'); });
  await shot('53bb-trituradora-avanza.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'ice' && b.age > 0.5 && v.contains(b.x, b.y)).length >= 10; })()`,
    undefined,
    { timeout: 15000 },
  );
  await shot('53c-trituradora-cubitos.png');
  // The second diagnosis: the Router's coverage, refurbished.
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => b.color === 'cyan' && b.age > 0.6 && v.contains(b.x, b.y)).length >= 14; })()`,
    undefined,
    { timeout: 20000 },
  );
  await shot('53d-trituradora-cobertura.png');
  // M12 (4b): down to 60 %, «Despiece»: the floor runs towards the far wall, she goes over there and
  // spits screws, springs and keys; the toaster stood still is carried to the rollers.
  await page.evaluate(`(() => { const s = window.__GE__.scene; s.world.bullets = []; s.world.emitters = [];
    const b = ${trituradoraJs}; b.damageTaken = Math.ceil(b.def.hp * 0.41); })()`);
  await page.waitForFunction(`window.__GE__.scene.world.conveyors.length === 1`, undefined, { timeout: 5000 });
  await page.waitForTimeout(900);
  await shot('53e-despiece-cinta.png');
  await page.waitForFunction(
    `(() => { const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.bullets.filter((b) => ['screw', 'spring', 'key'].includes(b.color) && b.age > 0.4 && v.contains(b.x, b.y)).length >= 12; })()`,
    undefined,
    { timeout: 20000 },
  );
  await shot('53f-despiece-piezas.png');
  await page.waitForFunction(`window.__GE__.scene.world.player.x < 120 || window.__GE__.scene.world.player.x > 500`, undefined, { timeout: 20000 });
  await shot('53g-despiece-rodillos.png');
  // M12 (4c): down to 35 %, «Control de calidad»: «APTO» labels stuck on the floor (they slow you
  // down) and stacks of crates coming down from the far wall in, half a column at a time.
  await page.evaluate(`(() => { const s = window.__GE__.scene; s.world.bullets = []; s.world.emitters = [];
    const p = s.world.player; const b = ${trituradoraJs}; p.x = s.world.room.w / 2; p.y = 200;
    b.damageTaken = Math.ceil(b.def.hp * 0.76); })()`);
  await page.waitForFunction(`${trituradoraJs}.bossPhase === 2`, undefined, { timeout: 5000 });
  await page.waitForTimeout(700);
  await shot('53h-calidad-cartel.png');
  // Keep the toaster a few tiles in front of the crates (the belt would carry it off), so they are in the picture.
  const holdFront = `{ const s = window.__GE__.scene; const w = s.world; const p = w.player;
    const b = w.enemies.find((e) => e.def.id === 'trituradora'); const from = b.crates ? b.crates.from : -1;
    const boxes = w.room.props.filter((pr) => pr.def.id === 'pila-cajas').map((pr) => pr.box).concat(w.crates.map((d) => d.box));
    const front = from < 0 ? Math.max(24, ...boxes.map((k) => k.x + k.w)) : Math.min(w.room.w - 24, ...boxes.map((k) => k.x));
    p.x = front - from * 46; }`;
  // Half the room shut (four columns), the labels on the floor; then a chunk falling in the picture.
  await page.waitForFunction(
    `(() => { ${holdFront}; const w = window.__GE__.scene.world;
      return w.room.props.filter((pr) => pr.def.id === 'pila-cajas').length >= 46 && w.frost.some((f) => f.sticker && f.t > 0.3); })()`,
    undefined,
    { timeout: 45000 },
  );
  await page.waitForTimeout(200);
  await shot('53i-calidad-cajas.png');
  await page.waitForFunction(
    `(() => { ${holdFront}; const s = window.__GE__.scene; const v = s.cameras.main.worldView;
      return s.world.crates.some((d) => d.warn - d.t < 0.08 && v.contains(d.x, d.y - 110)); })()`,
    undefined,
    { timeout: 15000 },
  );
  await shot('53j-calidad-caen.png');
  const stacks = await page.evaluate<number>("window.__GE__.scene.world.room.props.filter((pr) => pr.def.id === 'pila-cajas').length");
  if (stacks < 46) throw new Error(`Las cajas del control de calidad no caen (${stacks})`);
  await page.evaluate(`(() => { const r = ${JSON.stringify(recordBefore)}; const key = 'garantia-expirada/perfil';
    if (r === null) localStorage.removeItem(key); else localStorage.setItem(key, r); })()`);

  // M5: modifiers. In the test room the toaster gets three bullets per shot, bigger and bouncing,
  // and a longer magazine (the HUD grows a second row of pips).
  await page.goto(`${url}?semilla=e2e-mods&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => {
    window.__GE__.scene.world.noDamage = true;
    window.__GE__.addModifier({
      id: 'prueba',
      stats: [{ stat: 'pellets', add: 2 }, { stat: 'spreadDeg', add: 8 }, { stat: 'bulletRadius', mul: 1.6 }, { stat: 'magazine', add: 16 }],
      bullets: { bounce: 2 },
    });
  })()`);
  const mag = await page.evaluate<number>('window.__GE__.scene.world.player.weapon.def.magazine');
  const baseMag = await page.evaluate<number>('window.__GE__.scene.world.player.weapon.base.magazine');
  if (mag !== baseMag + 16) throw new Error(`El modificador no cambia el cargador: ${mag}`);
  await page.mouse.move(60, 150);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await shot('18a-modificadores.png');
  await page.mouse.up();
  const bounced = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player' && b.bounce < 2).length");
  console.log(`Modificadores: cargador ${mag}, ${bounced} balas ya rebotadas en pantalla.`);

  // M13 (5): El Becario Eterno in the test room (?personaje=): its own sheet and bare hand,
  // stapling the dummies; then the room emptied and restocked counts as a room cleared unhurt,
  // and the green «Experiencia demostrable» rises over its head.
  await page.goto(`${url}?semilla=e2e-becario&sala=sala-pruebas&personaje=becario`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const intern = await page.evaluate<string>("(() => { const s = window.__GE__.scene; return s.world.player.base.def.id + ' ' + s.hero.texture.key + ' ' + s.hand.texture.key; })()");
  if (intern !== 'becario becario mano-becario') throw new Error(`El becario no sale: ${intern}`);
  await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; const p = w.player; w.noDamage = true;
    const e = w.enemies.filter((x) => x.state !== 'gone').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    s.controls.override = e ? { aimX: e.x, aimY: e.y - 14, fire: true } : { aimX: p.x + 80, aimY: p.y - 10, fire: true }; })()`);
  await page.waitForTimeout(450);
  await shot('19ba-becario.png');
  await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; s.controls.override = null;
    w.player.merit = 2; for (const e of w.enemies) e.damageTaken = e.def.hp; })()`);
  await page.waitForFunction('window.__GE__.scene.world.player.merit === 3', undefined, { timeout: 8000 })
    .catch(() => { throw new Error('Vaciar la sala no le da experiencia al becario'); });
  await page.waitForTimeout(250);
  await shot('19bb-becario-experiencia.png');
  console.log('Becario: su hoja y su mano; vaciar la sala de pruebas sin daño le da un punto de experiencia.');

  // M13 (6): el Móvil Reacondicionado in the test room: its rose sheet, the Notificaciones Push
  // fired straight up that bend towards the enemies; then standing still: the empty battery
  // blinks over it, and it switches off (the black screen with the logo).
  await page.goto(`${url}?semilla=e2e-movil&sala=sala-pruebas&personaje=movil`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const phone = await page.evaluate<string>("(() => { const s = window.__GE__.scene; return s.world.player.base.def.id + ' ' + s.hero.texture.key + ' ' + s.world.player.weapon.base.id; })()");
  if (phone !== 'movil movil notificaciones') throw new Error(`El móvil no sale: ${phone}`);
  // Beside the nearest enemy, a bit above it, shooting straight ahead: the bubbles bend down onto it.
  await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; const p = w.player; w.noDamage = true;
    const e = w.enemies.filter((x) => x.state !== 'gone').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (e) { p.x = e.x - 130; p.y = e.y - 50; }
    s.controls.override = { aimX: p.x + 200, aimY: p.y - 14, fire: true }; })()`);
  await page.waitForTimeout(700);
  const bent = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player' && Math.abs(b.vx) > Math.abs(b.vy) * 0.3).length");
  await shot('19bc-movil-notificaciones.png');
  await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; const p = w.player;
    s.controls.override = { aimX: p.x + 80, aimY: p.y - 10 }; p.stillT = 2.2; })()`);
  await page.waitForFunction('(window.__GE__.scene.world.player.stillT || 0) > 2.3 && window.__GE__.scene.lowBattery.visible', undefined, { timeout: 4000 })
    .catch(() => { throw new Error('La pila vacía no avisa antes de apagarse'); });
  await shot('19bd-movil-bateria.png');
  await page.waitForFunction("window.__GE__.scene.world.player.offT > 0.5 && window.__GE__.scene.hero.texture.key === 'movil-apagado'", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Quieto en combate, el móvil no se apaga'); });
  await shot('19be-movil-apagado.png');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  console.log(`Móvil: su hoja y sus notificaciones (${bent} torciendo hacia los enemigos); quieto, avisa y se apaga.`);

  // M13 (7c): each of the other four goes down its own way: its own pieces fly off (the Becario,
  // no scrap: he is not an appliance) and the sick-leave report has its name and its excuses.
  for (const who of ['batidora-vaso', 'plancha', 'becario', 'movil']) {
    await page.goto(`${url}?semilla=e2e-baja-${who}&sala=sala-pruebas&personaje=${who}`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; w.noDamage = false; p.hp = 1; p.invulnerable = 0; p.rollT = -1;
      for (const e of w.enemies) e.state = 'gone';
      w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x - 20, y: p.y - 9, vx: 140, vy: 0, r: 2.5, life: 3, damage: 1, knockback: 0,
        color: 'red', age: 0, dir: 0, speed: 140, by: 'microondas' }); })()`);
    await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 })
      .catch(() => { throw new Error(`${who}: una bala con medio corazón no le da de baja`); });
    await page.waitForTimeout(1000);
    const bits = await page.evaluate<string[]>("[...new Set(window.__GE__.scene.particles.map((q) => q.s.texture.key))]");
    await shot(`57-baja-${who}.png`);
    const want = { 'batidora-vaso': 'despiece-batidora', plancha: 'despiece-plancha', becario: 'despiece-becario', movil: 'despiece-movil' }[who]!;
    if (!bits.includes(want) || bits.includes('despiece')) throw new Error(`${who} no suelta sus piezas: ${bits.join(', ')}`);
    if ((who === 'becario') === bits.includes('chatarra')) throw new Error(`${who}: chatarra donde no toca (${bits.join(', ')})`);
    await page.waitForTimeout(2000);
    const rep = await page.evaluate<string[]>('window.__GE__.state().report');
    if (who === 'becario') await shot('57-parte-becario.png');
    const unit = rep.find((l) => l.startsWith('Unidad: ')) ?? '';
    if (unit.includes('Tostadora')) throw new Error(`El parte de baja de ${who} dice «${unit}»`);
    console.log(`Baja de ${who}: ${bits.filter((k) => k.startsWith('despiece')).join(', ')} · ${rep.slice(0, 3).join(' | ')}`);
  }
  console.log('Muertes: cada personaje suelta sus piezas y su parte de baja lleva su nombre y sus excusas.');

  // M5: weapons. The test room has the Grapadora and the Plancha on their pedestals: walk onto
  // them, fire each at the enemies, and change weapon with E and the mouse wheel.
  await page.goto(`${url}?semilla=e2e-armas&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const slotOf0 = (): Promise<string> => page.evaluate<string>('window.__GE__.scene.world.player.weapon.base.id');
  const goTo = (id: string, dx: number): Promise<unknown> =>
    page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const k = w.pickups.find((p) => p.weapon === '${id}'); w.player.x = k.x + ${dx}; w.player.y = k.y + 2; })()`);
  // M13 (2): the toaster's «Una de cada dos». A reload that refilled the magazine pops a slice of
  // toast towards where it aims (the second one burnt, smoking); both seen in flight.
  for (const [n, name] of [[0, '19aa-tostada.png'], [1, '19ab-tostada-quemada.png']] as const) {
    await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; const p = w.player; w.noDamage = true;
      p.toasts = ${n}; p.weapon.ammo = 0; p.weapon.reload = 0.05; p.toastPrimed = true;
      s.controls.override = { aimX: p.x + 120, aimY: p.y - 20, fire: false }; })()`);
    await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.toast)", undefined, { timeout: 3000 })
      .catch(() => { throw new Error('La recarga no hace saltar la tostada'); });
    await page.waitForTimeout(180);
    await shot(name);
    const kind = await page.evaluate<string>("(window.__GE__.scene.world.bullets.find((b) => b.toast) || {}).toast || ''");
    if (kind !== (n ? 'burnt' : 'golden')) throw new Error(`Tostada equivocada: ${kind}`);
    await page.waitForFunction("!window.__GE__.scene.world.bullets.some((b) => b.toast)", undefined, { timeout: 3000 });
  }
  await page.evaluate('window.__GE__.scene.controls.override = null');
  console.log('Tostadora: la recarga hace saltar una tostada dorada y luego una quemada que humea.');
  await goTo('grapadora', -40);
  await page.waitForTimeout(500);
  await shot('19a-arma-en-pedestal.png');
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 2', 4000);
  await page.waitForTimeout(250);
  await shot('19b-arma-recogida.png');
  const fireAtEnemy = (): Promise<unknown> =>
    page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; const p = w.player;
      const e = w.enemies.filter((x) => x.state !== 'gone').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      s.controls.override = e ? { aimX: e.x, aimY: e.y - 14, fire: true } : { aimX: p.x + 80, aimY: p.y - 10, fire: true }; })()`);
  await fireAtEnemy();
  await page.waitForTimeout(450);
  await shot('19c-grapadora.png');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await goTo('plancha', -14);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 3', 4000);
  // Up close to an enemy for the steam.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world;
    const e = w.enemies.find((x) => x.state !== 'gone' && x.def.id !== 'bombilla'); if (e) { w.player.x = e.x - 90; w.player.y = e.y; } })()`);
  // Let the camera catch up after the jump.
  await page.waitForTimeout(800);
  await fireAtEnemy();
  await page.waitForFunction("window.__GE__.scene.world.player.weapon.ammo < window.__GE__.scene.world.player.weapon.def.magazine", undefined, { timeout: 3000 });
  await page.waitForTimeout(10);
  await shot('19d-plancha.png');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  // M11 (6c2): the Megáfono de Reclamaciones, on the third pedestal: its arc of waves up close.
  await goTo('megafono', -14);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 4', 4000);
  // Below the item card, with two enemies in a row in front: the waves go through both.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = 360; w.player.y = 276;
    w.enemies.filter((x) => x.state !== 'gone' && x.def.id !== 'bombilla').slice(0, 2).forEach((e, i) => { e.x = 408 + 26 * i; e.y = 270; e.vx = 0; e.vy = 0; }); })()`);
  await page.waitForTimeout(250);
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 520, aimY: 262, fire: true }`);
  await page.waitForFunction("window.__GE__.scene.world.player.weapon.ammo < window.__GE__.scene.world.player.weapon.def.magazine", undefined, { timeout: 3000 });
  await page.waitForTimeout(90);
  await shot('19f-megafono.png');
  const waves = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player' && b.weapon === 'megafono').length");
  if (await slotOf0() !== 'megafono') throw new Error('No se ha cogido el Megáfono');
  console.log(`Megáfono: ${waves} ondas en pantalla.`);
  await page.evaluate('window.__GE__.scene.controls.override = null');
  // M11 (6c1): the Etiquetadora de Precios, on the fourth pedestal: labels stuck on an enemy, then «Rebajado».
  await goTo('etiquetadora', -14);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 5', 4000);
  // One enemy that does not fall (huge life) and stays put, and another just behind it for the blast.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = 360; w.player.y = 276;
    w.enemies.filter((x) => x.state !== 'gone' && x.def.id !== 'bombilla').slice(0, 2).forEach((e, i) => {
      e.def = { ...e.def, hp: 999 }; e.x = 430 + 16 * i; e.y = 276 + 14 * i; e.vx = 0; e.vy = 0; e.state = 'idle'; e.until = 999; e.t = 0; }); })()`);
  await page.waitForTimeout(250);
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 520, aimY: 264, fire: true }`);
  await page.waitForFunction("window.__GE__.scene.world.enemies.some((e) => (e.tags ?? 0) >= 2)", undefined, { timeout: 4000 });
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await shot('19g-etiquetas.png');
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 520, aimY: 264, fire: true }`);
  await page.waitForFunction("!window.__GE__.scene.world.enemies.some((e) => (e.tags ?? 0) >= 2)", undefined, { timeout: 4000 });
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await page.waitForTimeout(60);
  await shot('19h-rebajado.png');
  if (await slotOf0() !== 'etiquetadora') throw new Error('No se ha cogido la Etiquetadora');
  // M14 (l4b): the prize weapons, on the last two pedestals. The Soldador de Estaño against the
  // wall: the drops that miss stay stuck there, glowing; then the Mando Universal's pinpoints.
  await goTo('soldador', -14);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 6', 4000);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = 110; w.player.y = 230; })()`);
  await page.waitForTimeout(700);
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 0, aimY: 215, fire: true }`);
  await page.waitForFunction("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'player' && b.stuck).length >= 3", undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Las gotas del Soldador no se quedan pegadas'); });
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await page.waitForTimeout(80);
  await shot('19i-soldador.png');
  if (await slotOf0() !== 'soldador') throw new Error('No se ha cogido el Soldador');
  await goTo('mando', -14);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.arsenal.length === 7', 4000);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.x = 360; w.player.y = 276;
    w.enemies.filter((x) => x.state !== 'gone' && x.def.id !== 'bombilla').slice(0, 2).forEach((e, i) => {
      e.def = { ...e.def, hp: 999 }; e.x = 440 + 22 * i; e.y = 276; e.vx = 0; e.vy = 0; e.state = 'idle'; e.until = 999; e.t = 0; }); })()`);
  await page.waitForTimeout(700);
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 560, aimY: 264, fire: true }`);
  await page.waitForTimeout(260);
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await shot('19j-mando.png');
  if (await slotOf0() !== 'mando') throw new Error('No se ha cogido el Mando Universal');
  // M14 (v1): the five new ones, on the row below: each one doing what only it does.
  const V1: ReadonlyArray<readonly [string, string, string]> = [
    ['palomitera', '19k-palomitera.png', "w.bullets.filter((b) => b.piece).length >= 6"],
    ['videoclub', '19l-videoclub.png', "w.bullets.some((b) => b.returning) && w.bullets.filter((b) => b.weapon === 'videoclub').length >= 2"],
    ['ladron', '19m-ladron.png', "w.enemies.filter((e) => e.hitT > 0).length >= 2"],
    ['chicles', '19n-chicles.png', "w.bullets.some((b) => (b.rises ?? 0) >= 1) && w.bullets.length >= 3"],
    ['cafetera', '19o-cafetera-presion.png', "(w.player.weapon.press ?? 0) >= 0.8"],
  ];
  for (const [k, [id, name, cond]] of V1.entries()) {
    await goTo(id, -14);
    await grabWhileWalking('d', `window.__GE__.scene.world.player.arsenal.length === ${8 + k}`, 4000);
    if (await slotOf0() !== id) throw new Error(`No se ha cogido: ${id}`);
    if (k === 0) await page.waitForTimeout(250);
    if (k === 0) await shot('19p-ficha-arma-nueva.png');
    // The gumballs against the wall; the kernel into thin air, where the popcorn can be seen.
    const wall = id === 'chicles';
    const air = id === 'palomitera';
    // Three enemies that neither fall nor go anywhere: put back in their place every time it looks.
    const pin = `const w = window.__GE__.scene.world; const es = w.enemies.filter((x) => x.state !== 'gone' && x.def.id !== 'bombilla').slice(0, 3);
      es.forEach((e, i) => { e.def = { ...e.def, hp: 999 }; e.x = ${air ? 560 : 410} + 34 * i; e.y = 276 - 24 * (i % 2); e.vx = 0; e.vy = 0; e.state = 'idle'; e.until = 999; e.t = 0; });`;
    await page.evaluate(`(() => { ${pin} w.player.x = ${wall ? 70 : 330}; w.player.y = 276; })()`);
    await page.waitForTimeout(800);
    await page.evaluate(`window.__GE__.scene.controls.override = { aimX: ${wall ? 0 : 520}, aimY: ${wall ? 235 : air ? 330 : 264}, fire: true }`);
    await page.waitForFunction(`(() => { ${pin} return ${cond}; })()`, undefined, { timeout: 8000 })
      .catch(() => { throw new Error(`${id}: no se ve lo suyo (${cond})`); });
    if (air) await page.waitForTimeout(90);
    await shot(name);
    if (id === 'cafetera') {
      await page.evaluate('window.__GE__.scene.controls.override = { aimX: 520, aimY: 264, fire: false }');
      await page.waitForFunction("window.__GE__.scene.world.bullets.some((b) => b.weapon === 'cafetera' && b.power === 1)", undefined, { timeout: 2000 })
        .catch(() => { throw new Error('La Cafetera no suelta el café'); });
      await page.waitForTimeout(40);
      await shot('19q-cafetera-chorro.png');
    }
    await page.evaluate('window.__GE__.scene.controls.override = null');
    await page.waitForTimeout(300);
  }
  console.log('Armas nuevas: palomitas, discos que vuelven, corriente que salta, chicles que rebotan y café a presión.');
  const slotOf = (): Promise<string> => page.evaluate<string>('window.__GE__.scene.world.player.weapon.base.id');
  const before = await slotOf();
  await page.keyboard.press('e');
  await page.waitForTimeout(120);
  const afterE = await slotOf();
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(160);
  const afterWheel = await slotOf();
  await shot('19e-cambio-de-arma.png');
  if (before === afterE || afterE === afterWheel) throw new Error(`El cambio de arma no funciona: ${before} → ${afterE} → ${afterWheel}`);
  console.log(`Armas: ${before} → E → ${afterE} → rueda → ${afterWheel}.`);

  // M5: passive items. A treasure room played on its own has a weapon and an item on its
  // pedestals: walk onto the item, read its name and description, then try a full build.
  await page.goto(`${url}?semilla=e2e-objetos&sala=tesoro`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const item = await page.evaluate<string>(`(() => { const w = window.__GE__.scene.world; const k = w.pickups.find((p) => p.kind === 'objeto');
    w.player.x = k.x - 36; w.player.y = k.y + 2; return k.item; })()`);
  await page.waitForTimeout(600);
  await shot('20a-objeto-en-pedestal.png');
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.items.length === 1', 4000);
  await page.waitForTimeout(300);
  await shot('20b-objeto-recogido.png');
  await page.goto(`${url}?semilla=e2e-build&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; g.scene.world.noDamage = true; for (const id of ['manual', 'regleta', 'tarjeta', 'resistencia', 'garantia']) g.giveItem(id); })()`);
  await fireAtEnemy();
  await page.waitForTimeout(700);
  await shot('20c-build.png');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  const carried = await page.evaluate<number>('window.__GE__.scene.world.player.items.length');
  if (carried !== 5) throw new Error(`La tostadora lleva ${carried} objetos en vez de 5`);
  console.log(`Objetos: recogido ${item} en el tesoro; build de prueba con ${carried} objetos.`);
  // M14 (v5a): the new weapons' rules on the stapler: staples that pop, jump and come back.
  await page.goto(`${url}?semilla=e2e-v5a&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.player.x = 330; w.player.y = 276;
    for (const id of ['enganche-farola', 'canica-perdida', 'modo-reposo', 'devolucion-gratuita', 'palomitas-microondas']) g.giveItem(id); })()`);
  await page.waitForTimeout(1200);
  await shot('20d-objeto-v5a.png');
  await page.evaluate(`window.__GE__.scene.controls.override = { aimX: 520, aimY: 330, fire: true }`);
  await page.waitForFunction('window.__GE__.scene.world.bullets.some((b) => b.returning)', undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Devolución Gratuita: las balas no vuelven'); });
  await shot('20e-devolucion.png');
  await page.evaluate('window.__GE__.scene.controls.override = null');
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await tapKeys('ArrowDown', 'ArrowDown');
  await page.waitForTimeout(250);
  await shot('20f-inventario-v5a.png');
  await tapKeys('Escape', 'Escape');
  console.log('Objetos nuevos: palomitas, enganche, canica, reposo y devolución en el inventario, y las balas vuelven.');
  await itemsV5b(page, url, shot, tapKeys);
  await itemsV6(page, url, shot, tapKeys);

  // M5: active items. Pick one up in the treasure room, then in the test room put everything on
  // hold with the Música de Espera and wipe a pattern with the Encuesta (Q).
  await page.goto(`${url}?semilla=e2e-objetos&sala=tesoro`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const k = w.pickups.find((p) => p.kind === 'activo');
    w.player.x = k.x - 36; w.player.y = k.y + 2; })()`);
  await page.waitForTimeout(400);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.active !== null', 4000);
  await page.waitForTimeout(300);
  await shot('21a-activo-recogido.png');
  await page.goto(`${url}?semilla=e2e-activos&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; g.scene.world.noDamage = true; g.giveActive('espera'); })()`);
  await page.waitForTimeout(300);
  await page.keyboard.press('3');
  await page.waitForTimeout(500);
  await page.keyboard.press('q');
  await page.waitForTimeout(400);
  await shot('21b-musica-de-espera.png');
  if (!(await page.evaluate<boolean>('window.__GE__.scene.world.holdT > 0'))) throw new Error('La Música de Espera no pone la sala en espera');
  await page.waitForFunction('window.__GE__.scene.world.holdT === 0', undefined, { timeout: 6000 });
  await page.evaluate(`window.__GE__.giveActive('encuesta')`);
  await page.waitForTimeout(400);
  await page.keyboard.press('2');
  await page.waitForTimeout(450);
  const before2 = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy').length");
  await page.keyboard.press('q');
  await page.waitForTimeout(150);
  await shot('21c-encuesta.png');
  const after2 = await page.evaluate<number>("window.__GE__.scene.world.bullets.filter((b) => b.owner === 'enemy').length");
  if (before2 === 0 || after2 > 0) throw new Error(`La Encuesta no borra las balas: ${before2} → ${after2}`);
  await page.keyboard.press('q');
  await page.waitForTimeout(200);
  await shot('21d-sin-bateria.png');
  console.log(`Activos: en espera y encuesta (${before2} balas borradas).`);

  // M5: synergies. With the Manual en Chino already carried, pick up the Broca del Ocho in the
  // treasure room: Bricolaje Avanzado switches on, with its banner under the item's.
  await page.goto(`${url}?semilla=e2e-objetos&sala=tesoro`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; g.giveItem('manual'); const k = w.pickups.find((p) => p.kind === 'objeto');
    k.item = 'broca'; w.player.x = k.x - 36; w.player.y = k.y + 2; })()`);
  await page.waitForTimeout(400);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.synergies.includes("bricolaje")', 4000);
  await page.waitForTimeout(350);
  await shot('22-sinergia.png');
  console.log('Sinergias: Bricolaje Avanzado al juntar Manual y Broca.');

  // M5: chests. One drops in the test room; without a ticket it complains; with the ticket that
  // pops out next to it, it opens and leaves an item and coupons.
  await page.goto(`${url}?semilla=e2e-cofres&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; w.spawnsEnemies = false; w.enemies = [];
    g.placeChest(w.player.x + 70, w.player.y - 30); })()`);
  await page.waitForTimeout(150);
  await shot('23a-cofre-cayendo.png');
  await page.waitForTimeout(600);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.props.find((p) => p.chest); w.player.x = c.x; w.player.y = c.y + 30; })()`);
  await page.keyboard.down('w');
  await page.waitForTimeout(200);
  await page.keyboard.up('w');
  // In front of it, the prompt says which key opens it (nota del humano del 2026-10-30: an interact button).
  const prompt = (): Promise<string> => page.evaluate<string>('(() => { const t = window.__GE__.scene.prompt; return t && t.visible ? t.text : ""; })()');
  if (!/F: ABRIR/i.test(await prompt())) throw new Error(`Contra el cofre no sale «F: Abrir»: «${await prompt()}»`);
  await shot('23a2-cofre-boton.png');
  await page.keyboard.press('f');
  await page.waitForTimeout(250);
  await shot('23b-cofre-sin-ticket.png');
  await page.evaluate(`(() => { const c = window.__GE__.scene.world.room.props.find((p) => p.chest); window.__GE__.dropTicket(c.x + 40, c.y + 10); })()`);
  await page.waitForTimeout(300);
  if (await page.evaluate<boolean>('window.__GE__.scene.world.room.props.find((p) => p.chest).chest.open')) throw new Error('El cofre se abre sin ticket');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const k = w.pickups.find((p) => p.kind === 'ticket'); w.player.x = k.x - 20; w.player.y = k.y; })()`);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.tickets === 1', 3000);
  await page.waitForTimeout(200);
  await shot('23c-ticket-recogido.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.props.find((p) => p.chest); w.player.x = c.x; w.player.y = c.y + 22; })()`);
  await page.keyboard.down('w');
  await page.waitForTimeout(400);
  await page.keyboard.up('w');
  if (await page.evaluate<boolean>('window.__GE__.scene.world.room.props.find((p) => p.chest).chest.open')) throw new Error('El cofre se abre solo con andar contra él');
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.world.room.props.find((p) => p.chest).chest.open', undefined, { timeout: 3000 });
  await page.keyboard.down('a');
  await page.waitForTimeout(250);
  await page.keyboard.up('a');
  await page.waitForTimeout(300);
  await shot('23d-cofre-abierto.png');
  // The rare premium chest (nota del humano del 2026-10-30): wine-red and gold, its name in gold as it drops in.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; window.__GE__.placeChest(w.player.x + 60, w.player.y + 30, 'premium'); })()`);
  await page.waitForTimeout(500);
  await shot('23e-cofre-premium.png');
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.room.props.some((p) => p.chest && p.chest.tier === 'premium')"))) throw new Error('No hay cofre premium');
  // A passive item, an active one or a weapon (not one of the test room's pedestals: those are old).
  const fromChest = "window.__GE__.scene.world.pickups.some((k) => k.kind === 'objeto' || k.kind === 'activo' || (k.kind === 'arma' && k.age < 3))";
  if (!(await page.evaluate<boolean>(fromChest))) throw new Error('El cofre no suelta ningún objeto');
  console.log('Cofres: cerrado sin ticket, abierto con ticket y con su objeto.');

  // M5: the shop. The till greets; without coupons it says no; with them the item is bought.
  await page.goto(`${url}?semilla=e2e-tienda&sala=tienda`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const k = w.pickups.find((p) => p.kind === 'objeto');
    w.player.x = k.x; w.player.y = k.y + 46; })()`);
  await page.waitForTimeout(1100);
  await shot('24a-tienda.png');
  // Walk up until the shelf offers it (or 1,5 s at most), instead of a fixed time.
  await page.keyboard.down('w');
  await page.waitForFunction('(() => { const t = window.__GE__.scene.prompt; return !!t && t.visible && /COMPRAR/i.test(t.text); })()', undefined, { timeout: 1500 }).catch(() => undefined);
  await page.keyboard.up('w');
  if (!/F: COMPRAR POR 20/i.test(await prompt())) throw new Error(`Ante la balda no sale «F: Comprar por 20»: «${await prompt()}»`);
  await page.keyboard.press('f');
  await page.waitForFunction("window.__GE__.scene.world.events.some((e) => e.type === 'shop') || window.__GE__.scene.tillNoT > 0", undefined, { timeout: 3000 })
    .catch(() => { throw new Error('La caja no dice nada al pulsar F sin cupones'); });
  await page.waitForTimeout(250);
  await shot('24b-tienda-sin-cupones.png');
  if (await page.evaluate<number>('window.__GE__.scene.world.player.items.length')) throw new Error('Se compra sin cupones');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.coupons = 31; const k = w.pickups.find((p) => p.kind === 'objeto'); w.player.x = k.x; w.player.y = k.y + 10; })()`);
  await page.waitForTimeout(200);
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.world.player.items.length === 1', undefined, { timeout: 3000 })
    .catch(() => { throw new Error('Con cupones, F no compra el objeto'); });
  await page.waitForTimeout(350);
  await shot('24c-tienda-comprado.png');
  if (await page.evaluate<number>('window.__GE__.scene.world.player.coupons') !== 11) throw new Error('La compra no cobra 20 cupones');
  console.log('Tienda: saludo, sin cupones no vende y con cupones cobra 20 y da el objeto.');

  // M6: the pause menu. Esc freezes the game; options change and are kept; the controls are listed; Esc goes back.
  await page.goto(`${url}?semilla=e2e-pausa&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForFunction('window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  const pausedAt = await page.evaluate<number>('window.__GE__.scene.world.tick');
  await page.waitForTimeout(400);
  if ((await page.evaluate<number>('window.__GE__.scene.world.tick')) !== pausedAt) throw new Error('El juego sigue en pausa');
  await shot('25a-pausa.png');
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('25b-opciones.png');
  const saved = await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/opciones')");
  const so = JSON.parse(saved ?? '{}') as Record<string, unknown>;
  if (JSON.stringify([so.volume, so.music, so.shake, so.flashes, so.bigText]) !== JSON.stringify([4, 6, false, false, true])) throw new Error(`Opciones mal guardadas: ${saved}`);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('25c-controles.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  await page.waitForTimeout(300);
  if ((await page.evaluate<number>('window.__GE__.scene.world.tick')) === pausedAt) throw new Error('El juego no vuelve después de la pausa');
  await page.evaluate("localStorage.removeItem('garantia-expirada/opciones')");
  console.log('Pausa: congela el juego, guarda volumen 4, sin temblor, con destellos suaves y texto grande, enseña los controles y vuelve.');

  // M7: Opciones › Teclas. Rolling goes to K and up to I; then K rolls and the space bar does
  // not, I goes up and W does not; the controls hint says so.
  await page.goto(`${url}?semilla=e2e-teclas&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('32a-teclas.png');
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('32b-teclas-esperando.png');
  await tapKeys('k', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter', 'p', 'i');
  await page.waitForTimeout(150);
  await shot('32c-teclas-cambiadas.png');
  const keymap = JSON.parse((await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/opciones')")) ?? '{}').keys as Record<string, string[]>;
  if (keymap?.roll?.[0] !== 'KeyK' || keymap?.up?.[0] !== 'KeyI' || keymap.roll.includes('Space')) throw new Error(`Teclas mal guardadas: ${JSON.stringify(keymap)}`);
  await tapKeys('Escape', 'Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  await page.waitForTimeout(200);
  const yAt = (): Promise<number> => page.evaluate<number>('window.__GE__.scene.world.player.y');
  const holdKey = async (k: string, ms: number): Promise<number> => {
    const y0 = await yAt();
    await page.keyboard.down(k);
    await page.waitForTimeout(ms);
    await page.keyboard.up(k);
    await page.waitForTimeout(100);
    return (await yAt()) - y0;
  };
  if ((await holdKey('i', 300)) > -8) throw new Error('La I no sube después de cambiarla');
  if (Math.abs(await holdKey('w', 300)) > 0.5) throw new Error('La W sigue subiendo');
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await page.waitForTimeout(60);
  if (await page.evaluate<boolean>('window.__GE__.scene.world.player.rollT >= 0')) throw new Error('El espacio sigue rodando');
  await page.keyboard.press('k');
  await page.waitForFunction('window.__GE__.scene.world.player.rollT >= 0', undefined, { timeout: 1000 });
  const hint = await page.evaluate<string>('window.__GE__.scene.hintText');
  if (!hint.startsWith('I') || !hint.includes('K RODAR')) throw new Error(`La ayuda de controles no dice las teclas nuevas: ${hint}`);
  await page.evaluate("localStorage.removeItem('garantia-expirada/opciones')");
  console.log('Teclas: rodar a la K y subir a la I; la P (pausa) no se deja; la ayuda las nombra.');

  // M6: the inventory, in the pause menu, with a few items, an active one and a synergy.
  await page.goto(`${url}?semilla=e2e-inventario&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; g.scene.world.noDamage = true;
    for (const id of ['pila', 'resistencia', 'garantia', 'etiqueta', 'manual', 'broca', 'cinta']) g.giveItem(id); g.giveActive('espera'); })()`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('27a-inventario.png');
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.player.synergies.length > 0"))) throw new Error('La prueba del inventario no tiene sinergia');
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(150);
  await shot('27b-inventario-activo.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  console.log('Inventario: siete objetos, el activo y la sinergia, con las estadísticas antes y después.');
  // The sick-leave report lists what it was carrying; Esc goes from it to the title.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.hp = 1; w.player.invulnerable = 0; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForTimeout(3200);
  await shot('28-parte-con-equipaje.png');
  await page.keyboard.press('Escape');
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 4000 });
  console.log('Parte de baja: con su equipaje, y Esc lleva a la portada.');

  // M7: «Texto grande». The description window, the synergy's plate (after the window goes),
  // the room's name and the till's bubble, all at double size.
  await page.goto(`${url}?semilla=e2e-objetos&sala=tesoro`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`localStorage.setItem('garantia-expirada/opciones', JSON.stringify({ bigText: true }))`);
  await page.goto(`${url}?semilla=e2e-objetos&sala=tesoro`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.waitForTimeout(500);
  await shot('31a-texto-grande-sala.png');
  await page.evaluate(`(() => { const g = window.__GE__; const w = g.scene.world; w.noDamage = true; g.giveItem('manual'); const k = w.pickups.find((p) => p.kind === 'objeto');
    k.item = 'broca'; w.player.x = k.x - 36; w.player.y = k.y + 2; })()`);
  await page.waitForTimeout(400);
  await grabWhileWalking('d', 'window.__GE__.scene.world.player.synergies.includes("bricolaje")', 4000);
  await page.waitForTimeout(350);
  await shot('31b-texto-grande-objeto.png');
  if (await page.evaluate<boolean>('window.__GE__.scene.synergyText.alpha > 0')) throw new Error('Con texto grande, la sinergia sale encima de la ventana');
  await page.waitForFunction('window.__GE__.scene.synergyText.alpha === 1', undefined, { timeout: 9000 });
  await page.waitForTimeout(200);
  await shot('31c-texto-grande-sinergia.png');
  await page.goto(`${url}?semilla=e2e-tienda&sala=tienda`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const k = w.pickups.find((p) => p.kind === 'objeto');
    w.player.x = k.x; w.player.y = k.y + 46; })()`);
  await page.waitForTimeout(1100);
  await shot('31d-texto-grande-tienda.png');
  await page.goto(`${url}?semilla=e2e-inventario&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; for (const id of ['pila', 'resistencia', 'garantia', 'etiqueta', 'manual', 'broca', 'cinta']) g.giveItem(id);
    const w = g.scene.world; w.player.hp = 1; w.player.invulnerable = 0; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForTimeout(3200);
  await shot('31e-texto-grande-parte.png');
  await page.goto(`${url}?semilla=e2e-inventario&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const g = window.__GE__; g.scene.world.noDamage = true;
    for (const id of ['pila', 'resistencia', 'garantia', 'etiqueta', 'manual', 'broca', 'cinta']) g.giveItem(id); g.giveActive('encuesta'); })()`);
  await page.waitForTimeout(300);
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await page.waitForTimeout(200);
  await shot('31f-texto-grande-inventario.png');
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(150);
  await shot('31g-texto-grande-inventario-activo.png');
  // Seven items, the active one and two synergies: «Volver» is three lines down.
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(150);
  if ((await page.evaluate<string>('window.__GE_PHASER__.scene.getScene("pause").menu.current.id')) !== 'back') throw new Error('El inventario no llega a «Volver»');
  await shot('31h-texto-grande-inventario-volver.png');
  await tapKeys('Escape', 'Escape');
  await page.waitForFunction('!window.__GE__.scene.scene.isPaused()', undefined, { timeout: 3000 });
  // The boss card, with its motto at double size.
  await page.goto(`${url}?semilla=e2e-jefe&sala=jefe`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate('window.__GE__.scene.world.noDamage = true');
  await page.waitForTimeout(2300);
  await shot('31i-texto-grande-jefa.png');
  await page.evaluate("localStorage.removeItem('garantia-expirada/opciones')");
  console.log('Texto grande: ventana de descripción, sinergia después, nombre de sala, bocadillo de la caja, parte de baja, inventario y tarjeta de la jefa.');

  // M6: the title screen. Credits, then a run; from the pause, back to the title.
  await noKeptRun();
  await page.goto(url);
  await page.waitForFunction("window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 20000 });
  await page.waitForTimeout(500);
  await shot('26a-portada.png');
  await tapKeys('ArrowUp', 'Enter');
  await page.waitForTimeout(150);
  await shot('26b-creditos.png');
  await tapKeys('Escape', 'ArrowDown', 'Enter');
  await throughHub('26c-mostrador-desde-portada.png');
  await page.waitForTimeout(600);
  await shot('26c-partida-desde-portada.png');
  await tapKeys('Escape', 'ArrowUp', 'Enter');
  await page.waitForTimeout(150);
  await shot('26d-salir-al-menu.png');
  await tapKeys('ArrowDown', 'Enter');
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('title') && !window.__GE_PHASER__.scene.isActive('game')", undefined, { timeout: 5000 });
  console.log('Portada: créditos, partida nueva y vuelta a la portada desde la pausa.');

  // M6: the record. A run on a floor ends with the toaster down; the title's history shows it.
  // (The run just left is waiting, first on the menu: another one is asked for, and confirmed.)
  await tapKeys('ArrowDown', 'Enter', 'ArrowDown', 'Enter');
  await throughHub();
  await page.waitForTimeout(400);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.hp = 1; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForTimeout(3200);
  await page.keyboard.press('Escape');
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 4000 });
  const savedProfile = await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')");
  const prof = JSON.parse(savedProfile ?? '{}') as { runs?: number; downs?: number; causes?: Record<string, number> };
  if (prof.runs !== 1 || prof.downs !== 1 || !prof.causes?.['microondas:bullet']) throw new Error(`El historial no apunta la partida: ${savedProfile}`);
  await tapKeys('ArrowUp', 'ArrowUp', 'Enter');
  await page.waitForTimeout(150);
  await shot('29-historial.png');
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Historial: una reclamación, una baja por microondas.');

  // M14 (g2): the glossary, from the title. A record with a few enemies taken apart, a boss beaten,
  // one that took the toaster down and three weapons carried: the rest, silhouettes «Sin catalogar».
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', JSON.stringify({
    runs: 3, downs: 2, kills: 40, killed: { aspirador: 12, microondas: 9, bombilla: 6, polilla: 8, batidora: 4, 'nevera-suprema': 1 },
    bosses: { 'nevera-suprema': 1 }, causes: { 'mando:bullet': 1 }, found: { items: [], actives: [], weapons: ['secador', 'grapadora', 'plancha'] } }))`);
  await noKeptRun();
  await page.goto(url);
  await page.waitForFunction("window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 20000 });
  await page.waitForTimeout(400);
  await tapKeys('ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await page.waitForTimeout(150);
  await shot('58a-glosario.png');
  const glossaryOpen = await page.evaluate<string>('window.__GE_PHASER__.scene.getScene("title").screen');
  if (glossaryOpen !== 'glossary') throw new Error(`El glosario no se abre desde la portada (${glossaryOpen})`);
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(150);
  await shot('58b-glosario-sin-catalogar.png');
  await tapKeys('ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp');
  await page.waitForTimeout(150);
  await shot('58c-glosario-jefa.png');
  await tapKeys('ArrowRight', 'ArrowDown');
  await page.waitForTimeout(150);
  await shot('58d-glosario-armas.png');
  const tab = await page.evaluate<string>('window.__GE_PHASER__.scene.getScene("title").glossTab');
  if (tab !== 'weapons') throw new Error('Derecha no cambia el glosario a las armas');
  await tapKeys('Escape');
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Glosario: seis enemigos y la Nevera fichados, el mando que te tumbó, el resto sin catalogar; tres armas.');

  // M14 (l2): the achievements. A record with two earned (one not seen yet) and others on the way:
  // the title's «Glosario» says there is a new one; the «Méritos» tab lists them all, the new one
  // marked, and opening it clears the notice. Then a first breakdown earns «Primera reclamación» in
  // the run: its notice slides in over the report.
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', JSON.stringify({
    runs: 7, downs: 0, floorsCleared: 4, kills: 312, killed: { aspirador: 64, microondas: 40 }, coupons: 120, bosses: { 'nevera-suprema': 2, 'router-wifi': 1 },
    synergies: ['sobrecarga'], flawless: ['nevera-suprema'], achievements: ['venta-cruzada', 'ni-un-aranazo'], unseen: ['ni-un-aranazo'],
    found: { items: ['pila', 'resistencia'], actives: [], weapons: ['secador', 'grapadora'] } }))`);
  await noKeptRun();
  await page.goto(url);
  await page.waitForFunction("window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 20000 });
  await page.waitForTimeout(400);
  await tapKeys('ArrowUp', 'ArrowUp', 'ArrowUp');
  await page.waitForTimeout(150);
  await shot('62a-portada-merito-nuevo.png');
  await tapKeys('Enter', 'ArrowRight', 'ArrowRight');
  await page.waitForTimeout(150);
  if (await page.evaluate<string>('window.__GE_PHASER__.scene.getScene("title").glossTab') !== 'merits') throw new Error('La tercera pestaña del glosario no son los méritos');
  await tapKeys('ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(150);
  await shot('62b-meritos.png');
  const seen = JSON.parse((await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')")) ?? '{}') as { unseen?: string[]; achievements?: string[] };
  if (seen.unseen?.length || !seen.achievements?.includes('ni-un-aranazo')) throw new Error(`Ver los méritos no los da por vistos: ${JSON.stringify(seen)}`);
  await tapKeys('ArrowDown');
  await page.waitForTimeout(150);
  await shot('62c-meritos-en-progreso.png');
  // M14 (l4): a hard one in progress («Cliente habitual», 7/25) promises a reward that does not exist yet.
  await tapKeys('ArrowDown');
  await page.waitForTimeout(150);
  await shot('62f-merito-premio-nuevo.png');
  await tapKeys('Escape');
  await page.waitForTimeout(150);
  await tapKeys('Escape');
  await page.goto(url + '?mostrador');
  await throughHub();
  await page.waitForTimeout(400);
  // M14 (l3): the run keeps out the prizes of the achievements not earned, and only those.
  const locked = await page.evaluate<string[]>('window.__GE__.scene.world.locked');
  if (!locked.includes('garantia') || locked.includes('copia') || locked.includes('caja-vacia')) throw new Error(`La partida no bloquea lo que toca: ${locked.join(', ')}`);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const p = w.player; w.noDamage = false; p.hp = 1; p.invulnerable = 0; p.rollT = -1;
    w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x - 24, y: p.y - 9, vx: 140, vy: 0, r: 2.5, life: 3, damage: 1, knockback: 0,
      color: 'red', age: 0, dir: 0, speed: 140, by: 'microondas' }); })()`);
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForFunction("window.__GE__.state().merits.includes('primera-reclamacion')", undefined, { timeout: 3000 })
    .catch(() => { throw new Error('La primera baja no anuncia «Primera reclamación»'); });
  await page.waitForTimeout(500);
  await shot('62d-merito-conseguido.png');
  await page.waitForTimeout(2700);
  await shot('62e-merito-y-parte.png');
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Méritos: el aviso en la portada, la pestaña con el nuevo marcado y el aviso de «Primera reclamación» en la partida.');

  // M14 (r1): the daily challenge. From the title, the day's bulletin (with an attempt yesterday and
  // one today already); «Aprovechar la oferta» starts it: the return slip, then the gift's card; the
  // toaster down, the attempt is counted; the same day by link gives the same floor.
  const dayKeyJs = (back: number): string => `(() => { const d = new Date(); d.setDate(d.getDate() - ${back}); const t = (n) => String(n).padStart(2, '0');
    return \`\${d.getFullYear()}-\${t(d.getMonth() + 1)}-\${t(d.getDate())}\`; })()`;
  const today = await page.evaluate<string>(dayKeyJs(0));
  const yesterday = await page.evaluate<string>(dayKeyJs(1));
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', JSON.stringify({ runs: 2, dailies: {
    '${yesterday}': { tries: 1, level: 1, won: false, seconds: 95, kills: 7 }, '${today}': { tries: 1, level: 2, won: false, seconds: 412, kills: 38 } } }))`);
  await noKeptRun();
  await page.goto(url);
  await page.waitForFunction("window.__GE_PHASER__ && window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 20000 });
  await page.waitForTimeout(400);
  await tapKeys('ArrowDown', 'Enter');
  await page.waitForTimeout(150);
  await shot('59a-reto-del-dia.png');
  if ((await page.evaluate<string>('window.__GE_PHASER__.scene.getScene("title").screen')) !== 'daily') throw new Error('El reto del día no se abre desde la portada');
  await tapKeys('Enter');
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready && !!window.__GE__.scene.world.floor', undefined, { timeout: 8000 })
    .catch(() => { throw new Error('«Aprovechar la oferta» no empieza el reto'); });
  await readSlip();
  await page.waitForTimeout(500);
  await shot('59b-reto-regalo.png');
  const daily = await page.evaluate<{ seed: string; items: string[]; who: string; layout: string }>(`(() => { const w = window.__GE__.scene.world;
    return { seed: w.seed, items: [...w.player.items], who: w.player.base.def.id, layout: JSON.stringify(w.floor.layout) }; })()`);
  if (daily.seed !== `reto-${today}` || daily.items.length !== 1 || daily.who !== 'tostadora') throw new Error(`El reto no empieza como debe: ${JSON.stringify({ ...daily, layout: undefined })}`);
  // The day's gift may be a second life (Copia de Seguridad): shots until the toaster stays down.
  for (let i = 0; i < 12 && !(await state()).over; i++) {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.hp = Math.min(w.player.hp, 1); w.player.invulnerable = 0; w.player.rollT = -1; })()`);
    await page.evaluate(bulletAt(24));
    await page.waitForTimeout(500);
  }
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 }).catch(() => { throw new Error('La tostadora del reto no cae'); });
  await page.waitForTimeout(3600);
  await shot('59c-reto-parte.png');
  const afterDaily = JSON.parse((await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')")) ?? '{}') as { dailies?: Record<string, { tries: number; level: number }> };
  if (afterDaily.dailies?.[today]?.tries !== 2 || afterDaily.dailies[today]!.level !== 2) throw new Error(`El reto no apunta el intento (o pisa el mejor): ${JSON.stringify(afterDaily.dailies)}`);
  await page.goto(`${url}?reto=${today}`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready && !!window.__GE__.scene.world.floor', undefined, { timeout: 20000 });
  const again = await page.evaluate<string>('JSON.stringify(window.__GE__.scene.world.floor.layout)');
  if (again !== daily.layout) throw new Error('El mismo reto no da la misma planta');
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Reto del día: el boletín en la portada, la ficha y el regalo, el intento apuntado sin pisar el mejor, y la misma planta por enlace.');

  // M14 (r2): the rare room, the Oficina de Financiación. A good weapon and a good item on its
  // shelves, for a heart each; financing one takes a heart container for good.
  await page.goto(`${url}?semilla=e2e-financiacion&sala=financiacion`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const k = w.pickups.find((p) => p.pay === 'vida' && p.weapon);
    w.player.x = k.x; w.player.y = k.y + 12; })()`);
  await page.waitForTimeout(1500);
  await shot('60a-financiacion.png');
  const maxBefore = await page.evaluate<number>('window.__GE__.scene.world.player.def.maxHp');
  await tapKeys('KeyF');
  await page.waitForTimeout(500);
  await shot('60b-financiacion-firmada.png');
  const fin = await page.evaluate<{ max: number; arsenal: number; left: number }>(`(() => { const w = window.__GE__.scene.world;
    return { max: w.player.def.maxHp, arsenal: w.player.arsenal.length, left: w.pickups.filter((k) => k.pay === 'vida').length }; })()`);
  if (fin.max !== maxBefore - 2 || fin.arsenal !== 2 || fin.left !== 1) throw new Error(`Financiar no cobra un corazón o no da el arma: ${JSON.stringify(fin)}`);
  console.log('Sala rara: la Oficina de Financiación vende un arma y un objeto buenos por un corazón cada uno.');

  // M14 (r2b): the second rare room, the Sorteo de Fidelización: three scratch cards, five coupons
  // each; scratching one pays and says what it won (and drops it).
  await page.goto(`${url}?semilla=e2e-sorteo&sala=sorteo&planta=3`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.player.coupons = 16;
    const k = w.pickups.filter((p) => p.kind === 'rasca').sort((a, b) => a.x - b.x)[1]; w.player.x = k.x; w.player.y = k.y + 12; })()`);
  await page.waitForTimeout(1500);
  await shot('60c-sorteo.png');
  await tapKeys('KeyF');
  await page.waitForTimeout(700);
  await shot('60d-sorteo-rascado.png');
  const raffled = await page.evaluate<{ coupons: number; cards: number }>(`(() => { const w = window.__GE__.scene.world;
    return { coupons: w.player.coupons, cards: w.pickups.filter((k) => k.kind === 'rasca').length }; })()`);
  if (raffled.cards !== 2 || raffled.coupons < 10) throw new Error(`Rascar no cobra o no gasta la rasca: ${JSON.stringify(raffled)}`);
  console.log('Sala rara: el Sorteo de Fidelización cobra seis cupones por rasca y dice lo que ha tocado.');

  // M14 (p1): the visitors at the entrance. The Reloj de Fichar asks, its clock runs in the next room,
  // and the prize turns up there; the Regalo takes a ticket and leaves its bow.
  const meet = async (id: string): Promise<void> => {
    await page.goto(`${url}?semilla=visita&planta=1&visita=${id}`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.evaluate("(() => { const w = window.__GE__.scene.world; w.noDamage = true; const c = w.room.stations[0]; w.player.x = c.x - 30; w.player.y = c.y + 26; })()");
    await page.waitForTimeout(1200);
    await tapKeys('KeyF');
    await page.waitForFunction('!!window.__GE__.scene.bubble', undefined, { timeout: 3000 }).catch(() => { throw new Error(`${id} no dice nada en la entrada`); });
    await page.waitForTimeout(500);
  };
  await meet('buzon');
  await shot('68a-visita-buzon.png');
  await meet('fichador');
  await shot('68b-visita-reloj.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const r = w.room.doors[0]; w.player.x = r.x + r.w / 2; w.player.y = r.y + 12; })()");
  await page.waitForFunction('window.__GE__.scene.world.doorsShut', undefined, { timeout: 8000 });
  await page.waitForTimeout(2000);
  await shot('68c-visita-contrarreloj.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.shutTick = w.tick; w.floor.visit.rooms = 2; for (const e of w.enemies) e.damageTaken = e.def.hp; })()");
  await page.waitForFunction("window.__GE__.scene.world.pickups.some((k) => k.item === 'horas-extra')", undefined, { timeout: 8000 })
    .catch(() => { throw new Error('Cumplido el encargo del Reloj, no aparecen las Horas Extra'); });
  await page.waitForTimeout(700);
  await shot('68d-visita-cumplida.png');
  await meet('regalo');
  await page.evaluate('window.__GE__.scene.bubbleT = 0; window.__GE__.scene.tillNext = []');
  await page.waitForTimeout(300);
  await tapKeys('KeyF');
  await page.waitForTimeout(700);
  const swapped = await page.evaluate<boolean>("(() => { const w = window.__GE__.scene.world; return w.player.tickets === 0 && w.pickups.some((k) => k.item === 'lazo-reutilizado'); })()");
  if (!swapped) throw new Error('El Regalo no cambia el ticket por el lazo');
  await shot('68e-visita-regalo.png');
  console.log('Visitas: el Buzón, el Reloj (contrarreloj y premio en la sala) y el Regalo (ticket por lazo).');

  // M9: the secret room keeps a story document on the floor; walking over it files it.
  await page.goto(`${url}?semilla=e2e-documento&sala=secreta`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const k = w.pickups.find((p) => p.kind === 'documento');
    w.player.x = k.x; w.player.y = k.y + 34; })()`);
  await page.waitForTimeout(600);
  await shot('39-documento-secreto.png');
  await grabWhileWalking('w', 'window.__GE__.scene.world.docs.length === 1', 3000);
  await page.waitForTimeout(250);
  await shot('39b-documento-archivado.png');
  console.log('Sala secreta: el documento está en el suelo y se coge al pisarlo.');

  // M9: the Mostrador de Devoluciones. Every run starts on its conveyor and ends back at its counter.
  await page.goto(`${url}?mostrador`);
  await page.waitForFunction("window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  await page.waitForTimeout(1200);
  await shot('40-mostrador.png');
  // Nobody shoots in there: holding the trigger fires nothing.
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.up();
  if ((await page.evaluate<number>('window.__GE__.scene.world.bullets.length')) !== 0) throw new Error('En el Mostrador se dispara');
  slipShots = ['41a-ficha-leyendo.png', '41b-ficha-sellada.png'];
  await throughHub();
  console.log('Ficha de devolución: la cinta la lee, disparar la sella y disparar otra vez empieza la partida.');
  await page.waitForTimeout(700);
  await shot('41-de-la-cinta-a-la-planta.png');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = false; w.player.hp = 1; w.player.invulnerable = 0; w.player.rollT = -1; })()`);
  await page.evaluate(bulletAt(24));
  await page.waitForFunction('window.__GE__.state().over', undefined, { timeout: 3000 });
  await page.waitForTimeout(3200);
  await page.keyboard.press('r');
  await page.waitForFunction("window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Tras el parte de baja no se vuelve al Mostrador'); });
  await page.waitForTimeout(600);
  await shot('42-vuelta-al-mostrador.png');
  // At the counter the Caja stamps the sick-leave report: «Motivo de la devolución: …».
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'caja'); w.player.x = c.x; w.player.y = c.y + 40; })()`);
  await page.keyboard.down('w');
  await page.waitForTimeout(500);
  await page.keyboard.up('w');
  // Walking up says nothing: the interact button does (nota del humano del 2026-10-30).
  if (await page.evaluate<boolean>('!!window.__GE__.scene.bubble')) throw new Error('La Caja habla sin pulsar el botón de interactuar');
  await page.keyboard.press('f');
  await page.waitForFunction('!!window.__GE__.scene.bubble', undefined, { timeout: 3000 }).catch(() => { throw new Error('La Caja de Devoluciones no dice nada'); });
  const said = await page.evaluate<string>('window.__GE__.scene.bubble.t.text');
  if (!said.startsWith('MOTIVO DE LA DEVOLUCI')) throw new Error(`La Caja no empieza por el motivo de la baja: «${said}»`);
  await page.waitForTimeout(500);
  await shot('43-la-caja-habla.png');
  // The ticket machine and the phone talk too, each in its own bubble.
  const standAt = async (kind: string, dy: number, expect: string, name: string): Promise<void> => {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === '${kind}'); w.player.x = c.x; w.player.y = c.y + ${dy}; })()`);
    await page.waitForTimeout(150);
    await page.keyboard.press('f');
    await page.waitForFunction(`(() => { const b = window.__GE__.scene.bubble; return !!b && b.t.text.includes(${JSON.stringify(expect)}); })()`, undefined, { timeout: 4000 })
      .catch(async () => { throw new Error(`${kind} no dice «${expect}»: «${await page.evaluate<string>('window.__GE__.scene.bubble?.t.text ?? ""')}»`); });
    await page.waitForTimeout(400);
    await shot(name);
  };
  await standAt('turnos', 8, 'ATENDIENDO AL 12', '44-maquina-de-turnos.png');
  await standAt('telefono', 2, '', '45-telefono.png');
  // Back at the phone in the same visit: not the whole recording again, a short line of its own.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.y += 70; })()`);
  await page.waitForFunction('!window.__GE__.scene.bubble', undefined, { timeout: 9000 }).catch(() => { throw new Error('El bocadillo del teléfono no se va al irse'); });
  await standAt('telefono', 2, 'PARA VOLVER A ESCUCHAR', '45b-telefono-otra-vez.png');
  // Nothing is fired in the Mostrador: no ammo in the corner.
  if ((await page.evaluate<number>('window.__GE__.scene.ammoText.alpha')) !== 0) throw new Error('En el Mostrador sale la munición');
  // With a boss beaten, the Chatarrero is there and gives a hint.
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', JSON.stringify({ runs: 3, downs: 2, bosses: { 'nevera-suprema': 1 } }))`);
  await page.goto(`${url}?mostrador`);
  await page.waitForFunction("window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.room.stations.some((s) => s.kind === 'chatarrero')"))) throw new Error('El Chatarrero no sale tras vencer a un jefe');
  await standAt('chatarrero', 8, '', '46-chatarrero.png');
  // M14 (p2): down in the waiting room, the visitors already helped; the one that was not, no.
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', JSON.stringify({ runs: 3, downs: 2, bosses: { 'nevera-suprema': 1 }, visitors: ['buzon', 'regalo'] }))`);
  await page.goto(`${url}?mostrador`);
  await page.waitForFunction("window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  if (await page.evaluate<boolean>("window.__GE__.scene.world.room.stations.some((s) => s.kind === 'fichador')")) throw new Error('El Reloj está en la Sala de Espera sin haberle ayudado');
  await page.waitForTimeout(500);
  await shot('69a-mostrador-entero.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.player.x = 170; w.player.y = 340; })()");
  await page.waitForTimeout(700);
  await standAt('regalo', 22, '', '69b-sala-de-espera.png');
  await weaponsV2(page, url, shot);
  await weaponsV3(page, url, shot);
  await weaponsV4(page, url, shot);
  // M14d: the run kept between visits and the gamepad. (Their runs stay out of the record of the rest.)
  const record = await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')");
  await keptRun(page, url, shot, tapKeys);
  await gamepadRun(page, url, shot);
  await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', ${JSON.stringify(record ?? '{}')})`);
  await waitingRoom(page, url, shot, tapKeys, throughHub);
  // The board opens its panel: the Batidora is unlocked (the Nevera fell), the rest are silhouettes.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'tablon'); w.player.x = c.x; w.player.y = c.y + 6; })()`);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.panel.length > 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('El tablón no enseña nada'); });
  const boardTexts = await page.evaluate<string[]>("window.__GE__.scene.panel.filter((o) => o.type === 'BitmapText').map((o) => o.text)");
  const boardOk = boardTexts.some((t) => t.startsWith('RÁPIDA Y FRÁGIL')) && boardTexts.some((t) => t.includes('JEFE DE INFORMÁTICA'));
  if (!boardOk) throw new Error(`El tablón no enseña lo desbloqueado y lo que falta: ${boardTexts.join(' | ')}`);
  // M13 (8): the Mostrador knows who is unlocked, so the runs that leave from it can hand out the
  // Batidora's Picahielos to the others (weaponPool).
  if (!(await page.evaluate<boolean>("window.__GE__.scene.world.unlocked.includes('batidora-vaso')"))) throw new Error('El Mostrador no se lleva los desbloqueos del perfil');
  await page.waitForTimeout(400);
  await shot('47-tablon.png');
  // M13 (3): F again puts the Batidora de Vaso on display, and the toaster becomes her right there.
  await page.keyboard.press('f');
  await page.waitForFunction("window.__GE__.scene.world.player.base.def.id === 'batidora-vaso'", undefined, { timeout: 3000 })
    .catch(() => { throw new Error('F en el tablón no pone en exposición a la Batidora'); });
  await page.waitForTimeout(500);
  await shot('47b-tablon-batidora.png');
  // Walking away closes it.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.y += 60; })()`);
  await page.waitForFunction('window.__GE__.scene.panel.length === 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('El tablón no se cierra al irse'); });
  // M13, criterion «the five tell apart at first sight in a screenshot»: the other four stand in a
  // row next to the Batidora on display, drawn from their own sheets (first idle frame, the feet
  // where the game puts them, a shadow each), and are taken away after the shot.
  const looks = JSON.stringify(ROSTER.map((r) => ({ id: r.id, ...CHARACTERS[r.id]!.look })));
  const lineup = await page.evaluate<string>(`(() => { const s = window.__GE__.scene; const p = s.world.player; const looks = ${looks};
    s.world.noDamage = true; p.vx = 0; p.vy = 0; p.facing = 1;
    p.x = Math.round(p.x); const i0 = looks.findIndex((l) => l.id === p.base.def.id);
    const made = []; const missing = [];
    looks.forEach((l, i) => { if (i === i0) return;
      if (!s.textures.exists(l.sheet)) { missing.push(l.sheet); return; }
      const x = p.x + (i - i0) * 46, y = p.y;
      made.push(s.add.image(x, y + 1, s.heroShadow.texture.key).setDepth(-50000));
      made.push(s.add.sprite(x, y, l.sheet, 0).setOrigin(l.feetX / l.w, l.feetY / l.h).setDepth(y)); });
    window.__lineup = made; return missing.join(',') || String(made.length / 2); })()`);
  if (lineup !== '4') throw new Error(`Los cinco no se ponen en fila: ${lineup}`);
  await page.waitForTimeout(300);
  await shot('47c-los-cinco.png');
  await page.evaluate('(() => { for (const o of window.__lineup) o.destroy(); window.__lineup = []; })()');
  // The archivador: the Nevera's albarán is in (beating her filed it); F (interact) turns the sheet.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'archivador'); w.player.x = c.x + 14; w.player.y = c.y + 4; })()`);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.panel.length > 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('El archivador no enseña nada'); });
  const sheet = (): Promise<string> => page.evaluate<string>("window.__GE__.scene.panel.filter((o) => o.type === 'BitmapText').map((o) => o.text).join(' | ')");
  const first = await sheet();
  if (!first.includes('ALBARÁN DE ENTRADA') || !first.includes('HOJA 1 DE 3')) throw new Error(`El archivador no abre el albarán: ${first}`);
  await page.keyboard.press('f');
  await page.waitForFunction("window.__GE__.scene.panel.some((o) => o.type === 'BitmapText' && o.text === 'HOJA 2 DE 3')", undefined, { timeout: 2000 })
    .catch(async () => { throw new Error(`F no pasa la hoja del archivador: ${await sheet()}`); });
  await page.waitForTimeout(300);
  await shot('49-archivador.png');
  // M12: the Servicio Técnico's «Cita previa» by the board: each requirement, how far along, and F opens it.
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.player.y += 80; })()`);
  await page.waitForFunction('window.__GE__.scene.panel.length === 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('El archivador no se cierra al irse'); });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'cita'); w.player.x = c.x; w.player.y = c.y + 6; })()`);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.panel.length > 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('La cita previa no enseña nada'); });
  const cita = await sheet();
  if (!cita.includes('CITA PREVIA') || !cita.includes('1/5') || !cita.includes('PLAZO DE RESOLUCI')) throw new Error(`La cita previa no cuenta lo que falta: ${cita}`);
  await page.waitForTimeout(300);
  await shot('49b-cita-previa.png');
  // With big text it still fits: one line per character.
  await page.evaluate(`localStorage.setItem('garantia-expirada/opciones', JSON.stringify({ bigText: true }))`);
  await page.goto(`${url}?mostrador`);
  await page.waitForFunction("window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'tablon'); w.player.x = c.x; w.player.y = c.y + 6; })()`);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction('window.__GE__.scene.panel.length > 0', undefined, { timeout: 3000 }).catch(() => { throw new Error('El tablón no enseña nada con texto grande'); });
  await page.waitForTimeout(400);
  await shot('48-tablon-texto-grande.png');
  await page.evaluate("localStorage.removeItem('garantia-expirada/opciones')");
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Mostrador: se empieza en él, la cinta lleva a la planta 1, tras el parte de baja se vuelve; la Caja, la máquina de turnos, el teléfono y el Chatarrero hablan;'
    + ' el tablón enseña a los cinco, el archivador sus documentos y la cita previa sus requisitos.');

  // M13 (3): the Batidora de Vaso in a room of the store: her ice crusher (two orange cubes a
  // pull), then a roll through three enemies standing still and a spray of bullets: the blades grind
  // each one once and cut the bullets they go through.
  await page.goto(`${url}?semilla=e2e-batidora&sala=sala-pruebas&personaje=batidora-vaso`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  if ((await page.evaluate<string>('window.__GE__.scene.world.player.base.def.id')) !== 'batidora-vaso') throw new Error('?personaje=batidora-vaso no juega con la Batidora');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const p = w.player;
    for (const d of w.dummies) { d.x = 40; d.y = 360; }
    window.__GE__.spawnIdle('aspirador', p.x + 150, p.y - 40); window.__GE__.spawnIdle('microondas', p.x + 150, p.y + 30); })()`);
  await page.waitForTimeout(300);
  const tgt = await page.evaluate<{ x: number; y: number }>('(() => { const p = window.__GE__.scene.world.player; return { x: p.x + 150, y: p.y - 20 }; })()');
  await aimAt(tgt.x, tgt.y);
  await page.mouse.down();
  await page.waitForTimeout(260);
  await shot('55a-batidora-picahielos.png');
  await page.mouse.up();
  const cubes = await page.evaluate<number>('window.__GE__.scene.shots');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.enemies = []; w.bullets = []; const p = w.player;
    window.__GE__.spawnIdle('aspirador', p.x + 34, p.y - 2); window.__GE__.spawnIdle('microondas', p.x + 62, p.y + 4); window.__GE__.spawnIdle('aspirador', p.x + 88, p.y - 4);
    for (let i = 0; i < 6; i++) w.bullets.push({ id: w.nextId++, owner: 'enemy', x: p.x + 50 + i * 10, y: p.y - 9 + (i % 2 ? 6 : -6),
      vx: -20, vy: 0, r: 3.5, life: 6, damage: 1, knockback: 0, color: i % 2 ? 'red' : 'cyan', age: 0, dir: Math.PI, speed: 20, h: 0 }); })()`);
  await aimAt(tgt.x + 60, tgt.y + 20);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await shot('55b-batidora-giro-cuchillas.png');
  await page.waitForTimeout(450);
  await page.keyboard.up('d');
  const ground = await page.evaluate<{ hit: number; cut: number }>(`(() => { const w = window.__GE__.scene.world;
    return { hit: w.enemies.filter((e) => e.damageTaken >= 4).length, cut: 6 - w.bullets.filter((b) => b.owner === 'enemy').length }; })()`);
  await shot('55c-batidora-despues.png');
  if (ground.hit < 2) throw new Error(`El giro de cuchillas no tritura a los que toca: ${ground.hit} de 3`);
  if (ground.cut < 3) throw new Error(`El giro de cuchillas no rompe las balas que atraviesa: ${ground.cut} de 6`);
  console.log(`Batidora de Vaso: ${cubes} disparos del Picahielos; rodando tritura a ${ground.hit} de 3 y rompe ${ground.cut} de 6 balas.`);

  // M13 (4): the Plancha de Vapor in the test room: her starch spray leaves an enemy stiff (pale,
  // flakes falling, slower), then she irons her way past two enemies standing just off her path:
  // the trail of steam she leaves scalds both.
  await page.goto(`${url}?semilla=e2e-plancha&sala=sala-pruebas&personaje=plancha`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  if ((await page.evaluate<string>('window.__GE__.scene.world.player.base.def.id')) !== 'plancha') throw new Error('?personaje=plancha no juega con la Plancha');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const p = w.player;
    for (const d of w.dummies) { d.x = 40; d.y = 360; }
    window.__GE__.spawnIdle('aspirador', p.x + 70, p.y - 10); })()`);
  await page.waitForTimeout(300);
  const starchAt = await page.evaluate<{ x: number; y: number }>('(() => { const p = window.__GE__.scene.world.player; return { x: p.x + 70, y: p.y - 22 }; })()');
  await aimAt(starchAt.x, starchAt.y);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await shot('56a-plancha-almidon.png');
  await page.mouse.up();
  const starched = await page.evaluate<boolean>("window.__GE__.scene.world.enemies.some((e) => e.slowLook === 'starch' && e.slowT > 0)");
  if (!starched) throw new Error('El Pulverizador de Almidón no deja tieso a nadie');
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.enemies = []; w.bullets = []; const p = w.player;
    window.__GE__.spawnIdle('aspirador', p.x + 40, p.y + 7); window.__GE__.spawnIdle('aspirador', p.x + 80, p.y - 7); })()`);
  await aimAt(starchAt.x + 120, starchAt.y - 40);
  await page.keyboard.down('d');
  await page.waitForTimeout(1100);
  await shot('56b-plancha-suela-caliente.png');
  await page.keyboard.up('d');
  await page.waitForTimeout(500);
  const scalded = await page.evaluate<{ hurt: number; steam: number }>(`(() => { const w = window.__GE__.scene.world;
    return { hurt: w.enemies.filter((e) => e.damageTaken > 0).length, steam: w.steam.length }; })()`);
  await shot('56c-plancha-rastro.png');
  if (scalded.hurt < 2) throw new Error(`La suela caliente no quema a los que pisan el vapor: ${scalded.hurt} de 2`);
  console.log(`Plancha de Vapor: el almidón deja tieso; el rastro (${scalded.steam} nubes) quema a ${scalded.hurt} de 2.`);

  // M12 (5): the true ending. On the Servicio Técnico's floor the Trituradora falling (set down and
  // beaten by hand: her fall in her room is tested in tests/final.test.ts) gives no report: the screen
  // goes dark and the workshop takes the toaster: the belt, the wash, the new heating element, the box,
  // the shelf of floor 1 at the price of a new one, the last line and the credits; then the title.
  await page.goto(`${url}?semilla=e2e-final-verdadero&planta=6`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = [];
    window.__GE__.spawnIdle('trituradora', w.player.x + 90, w.player.y - 30);
    const b = w.enemies[w.enemies.length - 1]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('final')", undefined, { timeout: 30000 })
    .catch(() => { throw new Error('Vencida la Trituradora, no empieza el final verdadero'); });
  if (await page.evaluate<number>("JSON.parse(localStorage.getItem('garantia-expirada/perfil')).endings") !== 1) throw new Error('El final no se apunta en el perfil');
  const finalAt = async (shotId: string, t: number, name: string): Promise<void> => {
    await page.waitForFunction(`(() => { const s = window.__GE_FINAL__.state(); return s.shot === '${shotId}' && s.t >= ${t}; })()`, undefined, { timeout: 20000 })
      .catch(() => { throw new Error(`El final no llega al plano «${shotId}»`); });
    await shot(name);
  };
  await finalAt('cinta', 2.6, '54a-final-cinta.png');
  await finalAt('limpieza', 7.4, '54b-final-limpieza.png');
  await finalAt('resistencia', 11.9, '54c-final-resistencia.png');
  await finalAt('caja', 20.2, '54d-final-caja.png');
  await finalAt('estanteria', 22.6, '54e-final-estanteria.png');
  await finalAt('estanteria', 28.0, '54f-final-el-producto.png');
  await page.waitForFunction("window.__GE_FINAL__.state().phase === 'credits'", undefined, { timeout: 8000 });
  await page.waitForTimeout(5200);
  await shot('54g-final-creditos.png');
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction("window.__GE_FINAL__.state().phase === 'end'", undefined, { timeout: 3000 });
  await page.waitForTimeout(700);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('title')", undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Tras los créditos no se vuelve a la portada'); });
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Final verdadero: la cinta, la limpieza, la resistencia, la caja, la estantería de la planta 1, los créditos y la portada.');

  // M13 (7b): each one its own ending. The Plancha's: her sheet (not the toaster's), what the workshop
  // repairs, the «Pack Vuelta al Cole» label on the box, and her shelf and price.
  await page.goto(`${url}?semilla=e2e-final-plancha&planta=6&personaje=plancha`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.enemies = [];
    window.__GE__.spawnIdle('trituradora', w.player.x + 90, w.player.y - 30);
    const b = w.enemies[w.enemies.length - 1]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction("window.__GE_PHASER__.scene.isActive('final')", undefined, { timeout: 15000 })
    .catch(() => { throw new Error('Con la plancha, vencida la Trituradora, no empieza el final'); });
  if (await page.evaluate<string>("window.__GE_PHASER__.scene.getScene('final').character") !== 'plancha-vapor') throw new Error('El final de la plancha sale con otro dibujo');
  await finalAt('resistencia', 12.4, '54h-final-plancha-reparacion.png');
  await finalAt('caja', 20.2, '54i-final-plancha-caja.png');
  await finalAt('estanteria', 25.6, '54j-final-plancha-estanteria.png');
  await page.evaluate("localStorage.removeItem('garantia-expirada/perfil')");
  console.log('Final de la plancha: su dibujo, su reparación, la etiqueta del pack en la caja y su estantería.');
} catch (e) {
  failed = true;
  // With the line it happened on: most waits say nothing but «timeout».
  const line = (e as Error).stack?.split('\n').find((l) => /tools\/e2e[\w-]*\.ts:\d+/.test(l))?.trim() ?? '';
  console.error('✖ e2e:', (e as Error).message, line);
} finally {
  await browser.close();
  server.close();
}
if (errors.length) {
  failed = true;
  console.error('✖ Errores en la página:\n' + errors.join('\n'));
}
if (failed) process.exit(1);
console.log('✔ e2e: capturas en capturas/');
