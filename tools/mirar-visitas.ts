// M14 (p1): capturas de los personajes de visita en la entrada de una planta: pidiendo, con el encargo en marcha y pagando.
// node tools/mirar-visitas.ts [salida] [planta]
import { join } from 'node:path';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';
interface P {
  goto(u: string): Promise<unknown>;
  waitForFunction(f: string, a?: unknown, o?: object): Promise<unknown>;
  evaluate<T>(f: string): Promise<T>;
  screenshot(o: object): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  keyboard: { press(k: string): Promise<void> };
}
const { chromium } = requirePackage<{ chromium: { launch(o?: object): Promise<{ newPage(o: object): Promise<P>; close(): Promise<void> }> } }>('playwright', '');
const outDir = process.argv[2] ?? join(ROOT, 'capturas');
const level = process.argv[3] ?? '2';
const { server, url } = await serve(join(ROOT, 'dist'));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } });
  for (const id of ['buzon', 'regalo', 'fichador']) {
    await page.goto(`${url}?semilla=visita&planta=${level}&visita=${id}`);
    await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
    await page.waitForTimeout(400);
    await page.evaluate("(() => { const w = window.__GE__.scene.world; const c = w.room.stations[0]; w.player.x = c.x - 30; w.player.y = c.y + 26; })()");
    await page.waitForTimeout(300);
    await page.keyboard.press('f');
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(outDir, `visita-${id}-pide.png`) });
    await page.waitForTimeout(400);
    if (id === 'fichador') {
      // Into a combat room with the errand on: the clock runs; and then it is cleared in time.
      await page.evaluate("(() => { const w = window.__GE__.scene.world; w.noDamage = true; const r = w.room.doors[0]; w.player.x = r.x + r.w / 2; w.player.y = r.y + 12; })()");
      await page.waitForFunction('window.__GE__.scene.world.doorsShut', undefined, { timeout: 8000 });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: join(outDir, 'visita-reloj-corre.png') });
      await page.evaluate("(() => { const w = window.__GE__.scene.world; w.floor.visit.rooms = 2; for (const e of w.enemies) e.damageTaken = e.def.hp; })()");
      await page.waitForFunction('!window.__GE__.scene.world.doorsShut', undefined, { timeout: 8000 });
      await page.waitForTimeout(900);
      await page.screenshot({ path: join(outDir, 'visita-reloj-paga.png') });
    }
    if (id === 'regalo') {
      await page.keyboard.press('f');
      await page.waitForTimeout(700);
      await page.screenshot({ path: join(outDir, `visita-${id}-paga.png`) });
    }
  }
} finally {
  await b.close();
  server.close();
}
