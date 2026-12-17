// The desktop version (M15): puts the built game and Electron's two scripts in escritorio/app/.
//   npm run escritorio                prepares it and opens it
//   npm run escritorio -- preparar    only prepares it
//   npm run escritorio -- instalador  and makes this system's installers, in escritorio/salida/
// Electron is in escritorio/package.json, not in the game's: `npm ci` inside escritorio/ brings it.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Canvas, scaled } from '../src/art/canvas.ts';
import { MATERIALS, INK } from '../src/art/paleta.ts';
import { buildOptions, copyStatic, esbuildHint, version } from './build.ts';
import { ROOT, importPackage, type Esbuild } from './lib/deps.ts';
import { decodePng, encodePng } from './sprites/png.ts';

const HERE = join(ROOT, 'escritorio');
export const APP = join(HERE, 'app');

/** The side of the icon in pixels of the game. */
export const ICON = 64;

/** The toaster on the red enamel of the shop's sign, with the screws that hold it. */
export function makeIcon(): Canvas {
  const cv = new Canvas(ICON, ICON);
  const R = MATERIALS.rojo;
  const a = 2;
  const b = ICON - 3;
  /** Rounded square: how far in from the side each of the first rows starts. */
  const round = [7, 5, 4, 3, 2, 1, 1];
  for (let y = a; y <= b; y++) {
    const inset = round[Math.min(y - a, b - y)] ?? 0;
    for (let x = a + inset; x <= b - inset; x++) {
      const edge = y === a || y === b || x === a + inset || x === b - inset || (Math.min(y - a, b - y) < round.length && Math.min(x - a, b - x) < (round[Math.min(y - a, b - y) - 1] ?? 0));
      cv.put(x, y, edge ? INK : y < a + 3 ? R[1]! : y > b - 5 ? R[4]! : R[3]!);
    }
  }
  // A yellow ring like a warranty seal behind it, so the steel stands out at 16 px too.
  const Y = MATERIALS.amarillo;
  for (let y = a + 4; y < b - 6; y++) {
    for (let x = a + 4; x < b - 3; x++) {
      const d = Math.hypot(x - 31.5, y - 30);
      if (d < 25.5) cv.put(x, y, d > 23.5 ? Y[3]! : Y[1]!);
    }
  }
  const sheet = decodePng(readFileSync(join(ROOT, 'public/assets/tostadora.png')));
  const W = 40;
  const H = 46;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = sheet.get(x, y);
      if (c[3] > 0) cv.put(x + 12, y + 11, c);
    }
  }
  return cv;
}

/** Everything the window needs, in escritorio/app/. */
export async function prepare(): Promise<void> {
  const esbuild = await importPackage<Esbuild>('esbuild', esbuildHint);
  rmSync(join(ROOT, 'dist'), { recursive: true, force: true });
  copyStatic();
  await esbuild.build(buildOptions(false));
  rmSync(APP, { recursive: true, force: true });
  mkdirSync(APP, { recursive: true });
  cpSync(join(ROOT, 'dist'), join(APP, 'juego'), { recursive: true });
  for (const name of ['main', 'preload']) {
    await esbuild.build({
      entryPoints: [join(HERE, `src/${name}.ts`)],
      outfile: join(APP, `${name}.cjs`),
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node22',
      external: ['electron'],
      logLevel: 'warning',
    });
  }
  const icon = makeIcon();
  // 1024 for the installers (they make the rest of the sizes), 256 for the window on Linux.
  mkdirSync(join(HERE, 'build'), { recursive: true });
  writeFileSync(join(HERE, 'build/icon.png'), encodePng(scaled(icon, 1024 / ICON)));
  writeFileSync(join(APP, 'icono.png'), encodePng(scaled(icon, 256 / ICON)));
}

/** Runs a tool from escritorio/node_modules with Node itself (no shell: the same on the three systems). */
function run(pkg: string, script: string, args: string[]): number {
  const file = join(HERE, 'node_modules', pkg, script);
  if (!existsSync(file)) {
    console.error(`Falta ${pkg}. Instálalo con «npm ci» dentro de escritorio/.`);
    return 2;
  }
  return spawnSync(process.execPath, [file, ...args], { cwd: HERE, stdio: 'inherit' }).status ?? 1;
}

if (import.meta.main) {
  const [what = 'abrir', ...rest] = process.argv.slice(2);
  if (!['abrir', 'preparar', 'instalador'].includes(what)) {
    console.error('Uso: npm run escritorio -- [abrir | preparar | instalador]');
    process.exit(2);
  }
  await prepare();
  console.log(`Escritorio listo en escritorio/app/ (versión ${version()}).`);
  if (what === 'abrir') process.exitCode = run('electron', 'cli.js', ['.', ...rest]);
  if (what === 'instalador') process.exitCode = run('electron-builder', 'cli.js', ['--publish', 'never', `-c.extraMetadata.version=${version()}`, ...rest]);
}
