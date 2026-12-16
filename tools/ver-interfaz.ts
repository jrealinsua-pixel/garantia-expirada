// M14c (a11): la interfaz en el juego de verdad, a 2×: marcador lleno, ventana de descripción,
// barra del jefe, pausa, opciones, inventario, controles, glosario y portada.
// node tools/ver-interfaz.ts <carpeta> — hace antes `npm run build`.
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';

interface P {
  goto(u: string): Promise<unknown>;
  waitForFunction(f: string, a?: unknown, o?: object): Promise<unknown>;
  evaluate<T>(f: string): Promise<T>;
  screenshot(o: object): Promise<Buffer>;
  waitForTimeout(ms: number): Promise<void>;
  keyboard: { press(k: string): Promise<void> };
  on(e: string, f: (x: Error) => void): void;
}
const { chromium } = requirePackage<{ chromium: { launch(o?: object): Promise<{ newPage(o: object): Promise<P>; close(): Promise<void> }> } }>('playwright', '');
const out = process.argv[2] ?? join(ROOT, 'capturas/interfaz');
mkdirSync(out, { recursive: true });
const { server, url } = await serve(join(ROOT, 'dist'));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => console.error('ERROR', e.message));
  const shot = (n: string): Promise<Buffer> => page.screenshot({ path: join(out, `${n}.png`) });
  const ready = (): Promise<unknown> => page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  const tap = async (...ks: string[]): Promise<void> => {
    for (const k of ks) {
      await page.keyboard.press(k);
      await page.waitForTimeout(160);
    }
  };
  await page.goto(url);
  await page.waitForTimeout(2500);
  await shot('0-portada');
  await page.goto(`${url}?semilla=e2e-planta`);
  await ready();
  await page.waitForTimeout(600);
  await shot('1-inicio');
  // Everything at once: loans, a half heart, items, an active half charged, coupons and tickets.
  await page.evaluate(`(() => { const g = window.__GE__, w = g.scene.world, p = w.player; w.noDamage = true; w.enemies.length = 0;
    for (const id of ['pila', 'resistencia', 'garantia', 'etiqueta', 'manual', 'broca', 'cinta']) g.giveItem(id);
    g.giveActive('encuesta'); p.active.charge = 1; p.coupons = 27; p.tickets = 3; p.hp = p.def.maxHp - 3; p.shield = 3; p.turbo = true; p.surge = 2; p.weapon.ammo = 5; })()`);
  await page.evaluate(`window.__GE__.scene.showCard('objeto-resistencia', 'Resistencia de recambio', 'Objeto pasivo',
    'Pieza no original. Calienta más de lo que pone en la caja.',
    [{ text: 'Daño +30 %', good: true }, { text: 'Cadencia -15 %', good: false }], 0xffd95a)`);
  await page.waitForTimeout(400);
  await shot('2-descripcion');
  await page.waitForTimeout(9000);
  await shot('3-marcador');
  await tap('Escape');
  await shot('4-pausa');
  await tap('ArrowDown', 'Enter', 'ArrowDown');
  await shot('5-inventario');
  await tap('Escape', 'ArrowDown', 'Enter');
  await shot('6-menu');
  await tap('Escape', 'ArrowDown', 'Enter');
  await shot('7-menu');
  await tap('Escape', 'ArrowDown', 'Enter');
  await shot('8-menu');
  await page.goto(`${url}?semilla=e2e-jefa&sala=jefe`);
  await ready();
  await page.waitForTimeout(6500);
  await page.evaluate(`(() => { const w = window.__GE__.scene.world; w.noDamage = true; const e = w.enemies.find((x) => x.def.boss); e.damageTaken = e.def.hp * 0.3; })()`);
  await page.waitForTimeout(250);
  await shot('9-jefe');
  // The big face.
  await page.evaluate(`localStorage.setItem('garantia-expirada/opciones', JSON.stringify({ bigText: true }))`);
  await page.goto(`${url}?semilla=e2e-planta`);
  await ready();
  await page.waitForTimeout(500);
  await page.evaluate(`window.__GE__.scene.showCard('objeto-resistencia', 'Resistencia de recambio', 'Objeto pasivo',
    '¿Quemó el piñón? Pieza no original. Calienta más de lo que pone en la caja.', [{ text: 'Daño +30 %', good: true }], 0xffd95a)`);
  await page.waitForTimeout(300);
  await shot('a-texto-grande');
} finally {
  await b.close();
  server.close();
}
