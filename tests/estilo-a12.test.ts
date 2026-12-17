// M14c (a12): light and atmosphere (src/art/luz.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hueSat, luminance } from '../src/art/paleta.ts';
import type { Canvas } from '../src/art/canvas.ts';
import {
  beamCanvas, BULLET_LIGHT, bulletLight, crowdDim, FLOOR_LIGHTS, floorLight, gloomCanvas, glowCanvas, shadowCanvas, shadowSize, SHADOW, tubeLevel, vignetteCanvas,
} from '../src/art/luz.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { allSheets } from '../tools/sprites/build.ts';
import type { BulletColor } from '../src/sim/patterns.ts';

const alphas = (cv: Canvas): Set<number> => new Set(cv.p.flatMap((row) => row.map((c) => c[3])));

test('estilo a12: cada planta tiene su luz: lámpara clara, rincones oscuros y de color, y ninguna igual a otra', () => {
  assert.equal(FLOOR_LIGHTS.length, 7);
  for (const [i, l] of FLOOR_LIGHTS.entries()) {
    assert.ok(luminance([...l.lamp, 255]) > 0.6, `lámpara ${i}`);
    assert.ok(luminance([...l.shade, 255]) < 0.02, `sombra ${i}`);
    assert.ok(hueSat([...l.shade, 255]).s > 0.15, `sombra gris en ${i}`);
    // The floor still shows in the darkest corner: nothing hides there.
    assert.ok(l.gloom > 0.1 && l.gloom <= 0.4, `penumbra ${i}`);
  }
  assert.equal(new Set(FLOOR_LIGHTS.map((l) => l.shade.join())).size, 7);
  assert.equal(floorLight(3), FLOOR_LIGHTS[3]);
  assert.equal(floorLight(3, true), FLOOR_LIGHTS[0]);
  assert.equal(floorLight(99), FLOOR_LIGHTS[6]);
});

test('estilo a12: las motas del aire no se confunden con una bala: pocas, pálidas y lentas', () => {
  for (const [i, l] of FLOOR_LIGHTS.entries()) {
    assert.ok(l.motes.count <= 24, `planta ${i}`);
    assert.ok(Math.hypot(l.motes.vx, l.motes.vy) < 20, `planta ${i}`);
    for (const c of l.motes.colors) assert.ok((Math.max(...c) - Math.min(...c)) / Math.max(...c) < 0.35, `planta ${i}: ${c}`);
  }
});

test('estilo a12: la sombra es violeta, más honda en el centro, y tan ancha como el cuerpo de quien la echa', () => {
  assert.ok(SHADOW[2] > SHADOW[0] && SHADOW[0] > SHADOW[1]);
  const cv = shadowCanvas(13, 5);
  assert.equal(alphas(cv).size, 3);
  assert.ok(cv.get(13, 5)[3] > cv.get(0, 5)[3] && cv.get(0, 5)[3] > 0);
  for (const e of Object.values(ENEMIES)) {
    const { rx, ry } = shadowSize(e.hurt.w);
    assert.ok(rx * 2 >= e.hurt.w && rx * 2 <= e.hurt.w + 8, e.id);
    assert.ok(ry < rx, e.id);
  }
});

test('estilo a12: la luz va en escalones limpios y el centro de la pantalla queda sin viñeta', () => {
  assert.deepEqual([...alphas(glowCanvas(13, 11))].sort((a, b) => a - b), [0, 85, 170, 255]);
  assert.ok(alphas(beamCanvas(44, 112, 38)).size <= 9);
  const v = vignetteCanvas(480, 270, FLOOR_LIGHTS[2]!.shade);
  for (let y = 100; y < 170; y++) for (let x = 180; x < 300; x++) assert.equal(v.get(x, y)[3], 0);
  assert.ok(v.get(0, 0)[3] > 100 && v.get(0, 0)[3] < 160);
});

test('estilo a12: la penumbra respeta la pared del fondo y lo que hay bajo las lámparas, y nunca pasa de su tope', () => {
  const light = FLOOR_LIGHTS[1]!;
  const cv = gloomCanvas({ w: 600, h: 400, top: 48, lamps: [{ x: 150, y: 170 }, { x: 450, y: 170 }] }, light);
  assert.equal(cv.get(5, 20)[3], 0);
  assert.equal(cv.get(150, 170)[3], 0);
  assert.equal(cv.get(450, 200)[3], 0);
  assert.equal(cv.get(2, 398)[3], Math.round(255 * light.gloom));
  assert.equal(Math.max(...alphas(cv)), Math.round(255 * light.gloom));
  // Without lamps there is nothing to be away from.
  assert.equal(alphas(gloomCanvas({ w: 40, h: 60, top: 48, lamps: [] }, light)).size, 1);
});

test('estilo a12: cada bala echa al suelo la luz de su color (la del dibujo), y muchas juntas, menos cada una', () => {
  const src = readFileSync('src/render/GameScene.ts', 'utf8');
  const block = src.slice(src.indexOf('const BULLET_TEXTURES')).split('\n};')[0]!;
  const sheets = allSheets();
  let seen = 0;
  for (const [, color, key] of block.matchAll(/(\w+): '([\w-]+)'/g)) {
    // SÍ and NO share a sheet, one of each colour.
    if (color === 'help') continue;
    let red = 0;
    let blue = 0;
    for (const row of sheets[key!]!.canvas.p) for (const c of row) if (c[3] > 0) (red += c[0]), (blue += c[2]);
    assert.equal(bulletLight('enemy', color as BulletColor), red > blue ? BULLET_LIGHT.hot : BULLET_LIGHT.cold, color!);
    seen++;
  }
  assert.equal(seen, 31);
  assert.equal(bulletLight('player', 'red'), BULLET_LIGHT.mine);
  assert.equal(crowdDim(10), 1);
  assert.ok(crowdDim(100) < 0.5 && crowdDim(1000) === 0.3);
});

test('estilo a12: solo parpadea el tubo averiado, y casi siempre está encendido', () => {
  let low = 0;
  for (let i = 0; i < 7300; i++) {
    assert.equal(tubeLevel(i / 1000, 0, false), 1);
    if (tubeLevel(i / 1000, 0.4, true) < 1) low++;
  }
  assert.ok(low > 0 && low / 7300 < 0.08, String(low));
});
