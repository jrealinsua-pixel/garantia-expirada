// M14 (p3), part of npm run e2e: what the visitors of the Sala de Espera are good for. Each one first
// says its piece and then opens its panel; what was chosen there leaves with the next run.
// On its own, with its pictures in capturas/: node tools/e2e-espera.ts (E2E_BIG=1: with big text).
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

const PROFILE = {
  runs: 7, downs: 5, bosses: { 'nevera-suprema': 2, 'router-wifi': 1 }, visitors: ['buzon', 'regalo', 'fichador', 'mochila', 'cajero'],
  times: { 1: 201, 2: 318, 3: 402 }, suggestions: ['limpieza'], found: { items: ['pila', 'manual', 'regleta', 'tarjeta', 'cinta'], actives: [], weapons: [] },
};

export async function waitingRoom(
  page: Page, url: string, shot: (name: string) => Promise<unknown>, tapKeys: (...keys: string[]) => Promise<void>, throughHub: () => Promise<void>,
): Promise<void> {
  const before = await page.evaluate<string | null>("localStorage.getItem('garantia-expirada/perfil')");
  const hub = async (profile: string | null): Promise<void> => {
    await page.evaluate(`localStorage.setItem('garantia-expirada/perfil', ${JSON.stringify(profile ?? '{}')})`);
    await page.goto(`${url}?mostrador`);
    await page.waitForFunction("window.__GE__ && window.__GE__.state().ready && window.__GE__.scene.world.room.kind === 'hub'", undefined, { timeout: 20000 });
  };
  await hub(JSON.stringify(PROFILE));
  const open = async (kind: string): Promise<void> => {
    await page.evaluate(`(() => { const w = window.__GE__.scene.world;
      const c = w.room.stations.find((s) => s.kind === '${kind}'); w.player.x = c.x; w.player.y = c.y + 22; })()`);
    await page.waitForTimeout(300);
    // Pressing on: its piece, page after page, and then the panel.
    for (let i = 0; i < 12 && (await page.evaluate<number>('window.__GE__.scene.panel.length')) === 0; i++) {
      await tapKeys('KeyF');
      await page.waitForTimeout(200);
    }
    if ((await page.evaluate<number>('window.__GE__.scene.panel.length')) === 0) throw new Error(`${kind}: no abre su panel`);
    await page.waitForTimeout(350);
  };
  await open('fichador');
  await shot('69c-espera-marcas.png');
  await open('buzon');
  await tapKeys('KeyF');
  await page.waitForTimeout(150);
  await shot('69d-espera-sugerencia.png');
  await open('regalo');
  await tapKeys('KeyF', 'KeyF');
  await page.waitForTimeout(150);
  await shot('69e-espera-envoltorio.png');
  const prep = await page.evaluate<{ gift?: string; suggestion?: string }>('window.__GE__.scene.world.prep');
  if (!prep.gift || !prep.suggestion) throw new Error(`La Sala de Espera no apunta lo elegido: ${JSON.stringify(prep)}`);
  // (The Mochila, sitting there too, only talks: no panel.)
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'mochila'); w.player.x = c.x + 34; w.player.y = c.y + 22; })()");
  await page.waitForTimeout(400);
  await tapKeys('KeyF');
  await page.waitForTimeout(600);
  await shot('69g-espera-mochila.png');
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const c = w.room.stations.find((s) => s.kind === 'cajero'); w.player.x = c.x + 30; w.player.y = c.y + 10; })()");
  await page.waitForTimeout(500);
  await tapKeys('KeyF');
  await page.waitForTimeout(600);
  await shot('69h-espera-cajero.png');
  await throughHub();
  await page.waitForTimeout(900);
  await shot('69f-espera-en-la-partida.png');
  const got = await page.evaluate<boolean>(`(() => { const w = window.__GE__.scene.world;
    return w.player.items[0] === '${prep.gift}' && w.player.tickets === 0 && w.suggestion?.id === '${prep.suggestion}'; })()`);
  if (!got) throw new Error('Lo elegido en la Sala de Espera no sale con la partida');
  console.log('Sala de Espera: las marcas del Reloj, la sugerencia del Buzón y el envoltorio del Regalo salen con la partida.');
  // M14 (p4): the Mochila's parcel rides on the toaster's head, takes two blows and gets to the boss's room.
  await hub(JSON.stringify({ ...PROFILE, visitors: ['buzon'] }));
  await page.goto(`${url}?semilla=visita&planta=3&visita=mochila`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const c = w.room.stations[0]; w.player.x = c.x - 30; w.player.y = c.y + 26; })()");
  await page.waitForTimeout(1200);
  await tapKeys('KeyF');
  await page.waitForTimeout(700);
  await shot('68f-visita-mochila.png');
  await page.evaluate('window.__GE__.scene.world.floor.visit.rooms = 2');
  await page.keyboard.down('a');
  await page.waitForTimeout(350);
  await shot('68g-visita-pedido-abollado.png');
  await page.keyboard.up('a');
  await page.evaluate(`(() => { const s = window.__GE__.scene; const w = s.world; w.noDamage = true;
    w.room.kind = 'boss'; })()`);
  await page.waitForFunction("window.__GE__.scene.world.pickups.some((k) => k.item === 'casco-talla-unica')", undefined, { timeout: 4000 })
    .catch(() => { throw new Error('Entregado el pedido, no aparece el casco'); });
  await page.waitForTimeout(500);
  await shot('68h-visita-pedido-entregado.png');
  console.log('La Mochila: el pedido en la cabeza, abollado y entregado.');
  // M14 (p5): the Cajero explains itself, takes every coupon, its clock runs; and the boss falls in time.
  await page.goto(`${url}?semilla=visita&planta=3&visita=cajero`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.evaluate("(() => { const w = window.__GE__.scene.world; w.noDamage = true; w.player.coupons = 14; const c = w.room.stations[0]; w.player.x = c.x - 34; w.player.y = c.y + 26; })()");
  await page.waitForTimeout(1200);
  await tapKeys('KeyF');
  await page.waitForTimeout(900);
  await shot('68i-visita-cajero.png');
  if ((await page.evaluate<number>('window.__GE__.scene.world.player.coupons')) !== 14) throw new Error('El Cajero se queda los cupones sin explicarse');
  for (let i = 0; i < 12 && (await page.evaluate<number>('window.__GE__.scene.world.player.coupons')) > 0; i++) {
    await tapKeys('KeyF');
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(500);
  await shot('68j-visita-cajero-ingreso.png');
  if ((await page.evaluate<number>('window.__GE__.scene.world.floor.visit.saved')) !== 14) throw new Error('El Cajero no acepta el ingreso');
  // (Any boss will do for it, wherever it falls.)
  await page.evaluate(`(() => { const g = window.__GE__, w = g.scene.world; g.spawnIdle('lavadora-eco', w.player.x - 60, w.player.y + 10);
    const b = w.enemies[w.enemies.length - 1]; b.damageTaken = b.def.hp; })()`);
  await page.waitForFunction("window.__GE__.scene.world.pickups.some((k) => k.weapon === 'hucha')", undefined, { timeout: 5000 })
    .catch(() => { throw new Error('Cumplido el plazo, no aparece la Hucha'); });
  await page.waitForTimeout(600);
  await shot('68k-visita-cajero-intereses.png');
  // The pig in hand, fattening up.
  await page.evaluate("(() => { const w = window.__GE__.scene.world; const k = w.pickups.find((o) => o.weapon === 'hucha'); w.player.x = k.x; w.player.y = k.y; })()");
  await page.waitForTimeout(200);
  await tapKeys('KeyF');
  await page.waitForFunction("window.__GE__.scene.world.player.weapon.base.id === 'hucha'", undefined, { timeout: 4000 });
  await page.evaluate('window.__GE__.scene.world.player.weapon.ammo = 12');
  await page.waitForFunction('window.__GE__.scene.world.player.weapon.ammo >= 15', undefined, { timeout: 6000 }).catch(() => { throw new Error('La Hucha no da intereses'); });
  await shot('68l-hucha.png');
  console.log('El Cajero: se explica, se queda los cupones, corre el plazo y devuelve la mitad más con su Hucha.');
  await hub(before);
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
    if (process.env.E2E_BIG) await page.evaluate("localStorage.setItem('garantia-expirada/opciones', JSON.stringify({ bigText: true }))");
    const tapKeys = async (...keys: string[]): Promise<void> => {
      for (const k of keys) {
        await page.keyboard.press(k);
        await page.waitForTimeout(60);
      }
    };
    const throughHub = async (): Promise<void> => {
      await page.evaluate("(() => { const w = window.__GE__.scene.world; const b = w.room.belt; w.player.x = b.x + b.w / 2; w.player.y = b.y + b.h + 12; })()");
      await page.keyboard.down('w');
      await page.waitForFunction('!!window.__GE__.scene.world.floor && !!window.__GE__.state().slip', undefined, { timeout: 9000 });
      await page.keyboard.up('w');
      for (let i = 0; i < 8 && (await page.evaluate<boolean>('!!window.__GE__.state().slip')); i++) {
        await page.mouse.down();
        await page.waitForTimeout(120);
        await page.mouse.up();
        await page.waitForTimeout(500);
      }
    };
    await waitingRoom(page, url, (name) => page.screenshot({ path: join(out, name) }), tapKeys, throughHub);
  } finally {
    await browser.close();
    server.close();
  }
}
