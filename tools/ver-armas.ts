// M14c (a13): las diez armas en la mano, en el juego de verdad (arte, mano, HUD y apuntado).
// node tools/ver-armas.ts <salida.png> — hace antes `npm run build`.
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { Canvas } from '../src/art/canvas.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';
import { decodePng, encodePng } from './sprites/png.ts';

interface P {
  goto(u: string): Promise<unknown>;
  waitForFunction(f: string, a?: unknown, o?: object): Promise<unknown>;
  evaluate<T>(f: string): Promise<T>;
  screenshot(o: object): Promise<Buffer>;
  waitForTimeout(ms: number): Promise<void>;
}
const { chromium } = requirePackage<{ chromium: { launch(o?: object): Promise<{ newPage(o: object): Promise<P>; close(): Promise<void> }> } }>('playwright', '');
const out = process.argv[2] ?? join(ROOT, 'capturas/armas.png');
const { server, url } = await serve(join(ROOT, 'dist'));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
/** Aim offsets: right, up right, steep up left and down. */
const AIMS = [[120, -22], [80, -80], [-60, -120], [30, 90]] as const;
const W = 160;
const H = 130;
const ids = Object.keys(WEAPONS);
const HUD = 250;
const sheet = new Canvas(W * AIMS.length + HUD, H * ids.length);
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } });
  await page.goto(`${url}?semilla=armas&sala=sala-pruebas`);
  await page.waitForFunction('window.__GE__ && window.__GE__.state().ready', undefined, { timeout: 20000 });
  await page.waitForTimeout(1500);
  for (const [row, id] of ids.entries()) {
    const def = JSON.stringify(WEAPONS[id]);
    for (const [col, [dx, dy]] of AIMS.entries()) {
      await page.evaluate(`(() => { const s = window.__GE__.scene, p = s.world.player; s.world.noDamage = true; s.world.enemies.length = 0; s.world.enemyBullets && (s.world.enemyBullets.length = 0);
        const def = ${def}; Object.assign(p.weapon, { base: def, def, ammo: def.magazine, reload: 0 });
        s.controls.override = { aimX: p.x + ${dx}, aimY: p.y - 14 + ${dy}, fire: false }; })()`);
      await page.waitForTimeout(220);
      const at = await page.evaluate<{ x: number; y: number }>(`(() => { const s = window.__GE__.scene, c = s.cameras.main, p = s.world.player;
        return { x: (p.x - c.worldView.x) * 2, y: (p.y - 18 - c.worldView.y) * 2 }; })()`);
      const shot = decodePng(await page.screenshot({}));
      const cut = (x0: number, y0: number, ox: number, w = W): void => {
        for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (x0 + x >= 0 && y0 + y >= 0 && x0 + x < shot.w && y0 + y < shot.h) sheet.put(ox + x, row * H + y, shot.get(x0 + x, y0 + y));
      };
      cut(Math.round(at.x - W / 2), Math.round(at.y - H / 2), col * W);
      if (col === 0) cut(shot.w - HUD, shot.h - H, AIMS.length * W, HUD);
    }
  }
  writeFileSync(out, encodePng(sheet));
} finally {
  await b.close();
  server.close();
}
