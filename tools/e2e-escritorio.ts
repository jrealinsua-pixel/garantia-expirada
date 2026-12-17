// M15: opens the desktop version for real and plays a little: the title, the options, a run that is
// kept on disk, closing it and going on with it, full screen, no internet, and leaving from the menu.
//   npm run e2e:escritorio                 with Electron from escritorio/node_modules
//   npm run e2e:escritorio -- empaquetado  with the program the installers carry (escritorio/salida/)
// Pictures in capturas/escritorio-*.png. On Linux without a screen: xvfb-run -a npm run e2e:escritorio
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, requirePackage } from './lib/deps.ts';
import { prepare } from './escritorio.ts';

interface Page {
  evaluate<T>(fn: string): Promise<T>;
  screenshot(o: { path: string }): Promise<unknown>;
  keyboard: { down(k: string): Promise<void>; up(k: string): Promise<void>; press(k: string): Promise<void> };
  mouse: { move(x: number, y: number): Promise<void>; down(): Promise<void>; up(): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}
interface Program {
  firstWindow(o?: { timeout: number }): Promise<Page>;
  evaluate<T>(fn: (e: { BrowserWindow: { getAllWindows(): Array<{ isFullScreen(): boolean; getContentSize(): number[] }> } }) => T): Promise<T>;
  close(): Promise<void>;
  waitForEvent(e: 'close', o: { timeout: number }): Promise<unknown>;
}
interface Playwright {
  _electron: { launch(o: { executablePath: string; args: string[]; timeout: number }): Promise<Program> };
}

const HERE = join(ROOT, 'escritorio');
const SHOTS = join(ROOT, 'capturas');

function must(ok: unknown, why: string): void {
  if (!ok) throw new Error(`Escritorio: ${why}`);
}

/** Waits for something in the page. (Playwright's own wait needs eval, which the game's policy does not allow.) */
async function seen(page: Page, expr: string, ms: number): Promise<void> {
  const end = Date.now() + ms;
  while (!(await page.evaluate<boolean>(`!!(${expr})`))) {
    must(Date.now() < end, `no llega a pasar: ${expr}`);
    await page.waitForTimeout(100);
  }
}

/** The program electron-builder left in escritorio/salida/ for this system. */
function packagedProgram(): string {
  const out = join(HERE, 'salida');
  if (process.platform === 'win32') return join(out, 'win-unpacked/garantia-expirada.exe');
  if (process.platform === 'linux') return join(out, 'linux-unpacked/garantia-expirada');
  const dir = join(out, process.arch === 'arm64' ? 'mac-arm64' : 'mac');
  // (The bundle has an accent, which a Mac's disk may spell in two ways: better to look than to guess.)
  const bundle = readdirSync(dir).find((f) => f.endsWith('.app'));
  must(bundle, `no hay programa en ${dir}`);
  const bin = join(dir, bundle!, 'Contents/MacOS');
  return join(bin, readdirSync(bin)[0]!);
}

async function main(): Promise<void> {
  const packaged = process.argv[2] === 'empaquetado' ? packagedProgram() : null;
  if (!packaged) await prepare();
  const program = packaged ?? (createRequire(join(HERE, 'package.json'))('electron') as string);
  must(existsSync(program), `no encuentro el programa ${program}`);
  const { _electron } = requirePackage<Playwright>('playwright', 'Instálalo con «npm install -g playwright».');
  mkdirSync(SHOTS, { recursive: true });
  const home = mkdtempSync(join(tmpdir(), 'garantia-'));
  const saves = join(home, 'partidas');
  const kept = <T>(name: string): T => JSON.parse(readFileSync(join(saves, name), 'utf8')) as T;
  // (As root, in a container, Chromium does not start with its sandbox.)
  const root = process.platform === 'linux' && process.getuid?.() === 0;
  const launch = async (): Promise<{ app: Program; page: Page }> => {
    const app = await _electron.launch({ executablePath: program, args: [...(packaged ? [] : [HERE]), `--user-data-dir=${home}`, ...(root ? ['--no-sandbox'] : [])], timeout: 60000 });
    const page = await app.firstWindow({ timeout: 60000 });
    await seen(page, "window.__GE_PHASER__?.scene.isActive('title')", 60000);
    await page.waitForTimeout(600);
    return { app, page };
  };
  const shot = (page: Page, name: string): Promise<unknown> => page.screenshot({ path: join(SHOTS, `escritorio-${name}.png`) });
  const press = async (page: Page, ...keys: string[]): Promise<void> => {
    for (const k of keys) {
      await page.keyboard.press(k);
      await page.waitForTimeout(120);
    }
  };
  /** Moves the title's cursor to a line and presses it. */
  const choose = async (page: Page, id: string): Promise<void> => {
    const steps = await page.evaluate<number>(`(() => { const m = window.__GE_PHASER__.scene.getScene('title').menu; return m.items.findIndex((i) => i.id === '${id}') - m.index; })()`);
    for (let i = 0; i < Math.abs(steps); i++) await press(page, steps > 0 ? 'ArrowDown' : 'ArrowUp');
    await press(page, 'Enter');
  };
  const lines = (page: Page): Promise<string[]> => page.evaluate<string[]>("window.__GE_PHASER__.scene.getScene('title').menu.items.map((i) => i.id)");
  const isFull = (app: Program): Promise<boolean> => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isFullScreen() ?? false);
  const until = async (ok: () => boolean | Promise<boolean>, why: string, ms = 8000): Promise<void> => {
    const end = Date.now() + ms;
    while (!(await ok())) {
      must(Date.now() < end, why);
      await new Promise((r) => setTimeout(r, 100));
    }
  };

  let { app, page } = await launch();
  try {
    must(!(await lines(page)).includes('resumeRun'), 'recién instalado no hay partida que retomar');
    must((await lines(page)).at(-1) === 'exit', 'la portada no ofrece salir');
    const view = await page.evaluate<{ w: number; h: number; dpr: number; zoom: number; gl: boolean }>(
      '({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, zoom: window.__GE_PHASER__.scale.zoom, gl: window.__GE_PHASER__.renderer.type === 2 })');
    console.log(`Ventana de ${view.w} × ${view.h} (×${view.zoom}, ${view.dpr} px por punto), ${view.gl ? 'WebGL' : 'canvas'}.`);
    must(view.zoom >= 1 && view.w >= 480 * view.zoom && view.h >= 270 * view.zoom, 'el juego no cabe en la ventana');
    await shot(page, 'portada');

    // The options go to disk.
    await choose(page, 'options');
    await press(page, 'ArrowLeft', 'ArrowLeft');
    await until(() => existsSync(join(saves, 'opciones.json')), 'las opciones no se guardan en disco');
    must(kept<{ volume: number }>('opciones.json').volume === 5, 'el volumen guardado no es el elegido');
    await shot(page, 'opciones');
    await press(page, 'Escape');

    // A run: the Mostrador, the belt, floor 1. It is kept on the way in.
    await choose(page, 'start');
    await seen(page, "window.__GE__ && window.__GE_PHASER__.scene.isActive('game') && window.__GE__.scene.world.room.kind === 'hub'", 20000);
    await page.waitForTimeout(500);
    await page.evaluate("(() => { const w = window.__GE__.scene.world; const b = w.room.belt; w.player.x = b.x + b.w / 2; w.player.y = b.y + b.h + 12; })()");
    await page.keyboard.down('w');
    await seen(page, '!!window.__GE__.scene.world.floor && window.__GE__.scene.world.level === 1', 15000);
    await page.keyboard.up('w');
    await until(() => existsSync(join(saves, 'partida.json')), 'la partida no se guarda en disco');
    must(kept<{ level: number }>('partida.json').level === 1, 'la partida guardada no es de la planta 1');
    for (let i = 0; i < 12 && (await page.evaluate<boolean>('!!window.__GE__.state().slip')); i++) {
      await page.mouse.down();
      await page.waitForTimeout(120);
      await page.mouse.up();
      await page.waitForTimeout(500);
    }
    await page.mouse.move(view.w * 0.75, view.h * 0.4);
    await page.keyboard.down('d');
    await page.mouse.down();
    await page.waitForTimeout(700);
    await shot(page, 'planta');
    await page.mouse.up();
    await page.keyboard.up('d');
    const t0 = await page.evaluate<number>('window.__GE__.scene.world.tick');
    const f0 = await page.evaluate<number>('window.__GE_PHASER__.loop.frame');
    await page.waitForTimeout(2000);
    const frames = (await page.evaluate<number>('window.__GE_PHASER__.loop.frame')) - f0;
    console.log(`En la planta: ${Math.round(frames / 2)} fotogramas por segundo.`);
    must((await page.evaluate<number>('window.__GE__.scene.world.tick')) > t0, 'el juego no avanza');

    // Nothing gets out, and nothing but the game gets in.
    const reach = (url: string): Promise<string> => page.evaluate<string>(`fetch('${url}').then((r) => 'llega ' + r.status, () => 'no llega')`);
    must((await reach('https://example.com/')) === 'no llega', 'la ventana llega a internet');
    must((await reach('juego://garantia/%2e%2e/main.cjs')) !== 'llega 200', 'la ventana lee fuera del juego');
    must((await page.evaluate<string>('typeof process + typeof require')) === 'undefinedundefined', 'la página ve Node');

    // Another window on top: the game waits.
    await page.evaluate("window.dispatchEvent(new Event('blur'))");
    await seen(page, "window.__GE_PHASER__.scene.isActive('pause')", 4000);
    await shot(page, 'pausa');

    // Closed halfway, opened again: it is all there.
    await app.close();
    ({ app, page } = await launch());
    must((await lines(page))[0] === 'resumeRun', 'al volver a abrir no ofrece retomar la partida');
    must((await page.evaluate<number>("JSON.parse(window.__GE_ESCRITORIO__.load('garantia-expirada/opciones')).volume")) === 5, 'al volver a abrir no están las opciones');
    await shot(page, 'retomar');

    // Full screen from the options (as with a gamepad: no gesture needed), and it is remembered.
    await choose(page, 'options');
    await press(page, 'ArrowDown', 'ArrowDown', 'Enter');
    await until(() => isFull(app), 'no se pone a pantalla completa');
    await until(() => kept<{ completa: boolean }>('ventana.json').completa, 'no recuerda la pantalla completa');
    await page.waitForTimeout(900);
    const line = await page.evaluate<boolean>("window.__GE_PHASER__.scene.getScene('title').menu.items.find((i) => i.id === 'fullscreen').value");
    must(line, 'las opciones no dicen que está a pantalla completa');
    await shot(page, 'completa');
    await app.close();
    ({ app, page } = await launch());
    await until(() => isFull(app), 'al volver a abrir no está a pantalla completa');

    const errors = await page.evaluate<string[]>('window.__GE_ERRORS__');
    must(errors.length === 0, `errores en la página: ${errors.join(' · ')}`);

    // And out by the last line of the menu.
    const closed = app.waitForEvent('close', { timeout: 10000 });
    await choose(page, 'exit').catch(() => undefined);
    await closed;
    console.log('✔ Versión de escritorio: abre, juega, guarda en disco, retoma, pantalla completa y sale.');
  } catch (e) {
    await shot(page, 'fallo').catch(() => undefined);
    await app.close().catch(() => undefined);
    throw e;
  } finally {
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

await main();
process.exit(0);
