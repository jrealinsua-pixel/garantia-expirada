// M14c (a10c): the rest of the enemy bullets, what is lobbed and what lies on the floor, in the new
// style (tools/sprites/balas-enemigas-nuevo.ts, src/art/charco.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puddleRuns } from '../src/art/charco.ts';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { INK, hueSat, luminance } from '../src/art/paleta.ts';
import { ENEMY_SHOT_SHEETS, makeInkSquare, makeTinPuddle } from '../tools/sprites/balas-enemigas-nuevo.ts';
import { allSheets } from '../tools/sprites/build.ts';

const src = readFileSync('src/render/GameScene.ts', 'utf8');
const block = (name: string): string => src.slice(src.indexOf(`const ${name}`)).split('\n};')[0]!;
/** Bullet colour → texture, as the game has it. */
const TEXTURES = new Map([...block('BULLET_TEXTURES').matchAll(/(\w+): '([\w-]+)'/g)].map((m) => [m[1]!, m[2]!]));
/** Bullet colour → frames it goes through and how many drawings. */
const ANIM = new Map([...block('BULLET_ANIM').matchAll(/(\w+): \[\d+, (\d+)(?:, (\d+))?\]/g)].map((m) => [m[1]!, Number(m[2]) * Number(m[3] ?? 1)]));

const sheets = allSheets();
const frames = (key: string): Canvas[] => {
  const s = sheets[key]!;
  return Array.from({ length: s.canvas.w / s.frameW }, (_, f) => {
    const cv = new Canvas(s.frameW, s.frameH);
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) cv.put(x, y, s.canvas.get(f * s.frameW + x, y));
    return cv;
  });
};
const pixels = (cv: Canvas): Array<{ x: number; y: number; c: RGBA }> => cv.p.flatMap((row, y) => row.map((c, x) => ({ x, y, c }))).filter((p) => p.c[3] > 0);

test('estilo a10c: cada color de bala tiene su hoja y el juego recorre justo los fotogramas que hay', () => {
  assert.equal(TEXTURES.size, 36);
  for (const [color, key] of TEXTURES) {
    assert.ok(sheets[key], `${color}: falta ${key}`);
    assert.equal(sheets[key]!.canvas.w / sheets[key]!.frameW, ANIM.get(color) ?? 2, `${color} (${key})`);
  }
  for (const color of ANIM.keys()) assert.ok(TEXTURES.has(color), color);
});

test('estilo a10c: las balas enemigas son rojas o cian, con el centro blanco y sin una gota de tinta', () => {
  for (const [color, key] of TEXTURES) {
    for (const [f, cv] of frames(key).entries()) {
      const px = pixels(cv);
      const name = `${key} ${f}`;
      assert.ok(px.filter((p) => luminance(p.c) > 0.85).length >= 2, `${name}: núcleo blanco`);
      assert.equal(px.filter((p) => p.c.every((v, i) => v === INK[i])).length, 0, `${name}: borde de su color, no de tinta`);
      // Coloured pixels: the toaster's orange and yellow (18–60°) are hers alone; the gold of a chip is a detail.
      const coloured = px.filter((p) => hueSat(p.c).s > 0.45 && luminance(p.c) < 0.85);
      const hers = coloured.filter((p) => hueSat(p.c).h >= 18 && hueSat(p.c).h <= 60).length;
      assert.ok(hers <= px.length * 0.15, `${name}: ${hers} píxeles de los de la tostadora`);
      const theirs = coloured.filter((p) => {
        const { h } = hueSat(p.c);
        return h < 18 || h > 325 || (h > 165 && h < 215) || (color === 'accessory' && h > 290);
      }).length;
      assert.ok(theirs >= px.length * 0.3, `${name}: solo ${theirs} de ${px.length} de su color`);
    }
  }
});

test('estilo a10c: las balas no mienten: el dibujo llena su fotograma y está centrado', () => {
  for (const key of TEXTURES.values()) {
    const all = frames(key).flatMap(pixels);
    const { frameW: w, frameH: h } = sheets[key]!;
    const xs = all.map((p) => p.x);
    const ys = all.map((p) => p.y);
    assert.ok(Math.max(...xs) - Math.min(...xs) >= w - 3 && Math.max(...ys) - Math.min(...ys) >= h - 3, `${key}: se queda pequeña`);
    for (const cv of frames(key)) {
      const px = pixels(cv);
      const mx = px.reduce((a, p) => a + p.x + 0.5, 0) / px.length - w / 2;
      const my = px.reduce((a, p) => a + p.y + 0.5, 0) / px.length - h / 2;
      assert.ok(Math.hypot(mx, my) <= 1.6, `${key}: descentrada ${mx.toFixed(1)}, ${my.toFixed(1)}`);
    }
  }
});

test('estilo a10c: las hojas miden lo que dicen y ningún fotograma se repite seguido', () => {
  for (const [key, [, w, h]] of Object.entries(ENEMY_SHOT_SHEETS)) {
    const s = sheets[key]!;
    assert.deepEqual([s.frameW, s.frameH, s.canvas.w % w, s.canvas.h], [w, h, 0, h], key);
    const fr = frames(key);
    for (let f = 1; f < fr.length; f++) assert.notDeepEqual(fr[f]!.p, fr[f - 1]!.p, `${key} ${f}`);
  }
});

test('estilo a10c: en el suelo: la escarcha y la tinta dejan ver el suelo; el estaño, tuyo, va de naranja', () => {
  for (const cv of frames('escarcha')) {
    const px = pixels(cv);
    assert.ok(px.filter((p) => p.c[3] < 200).length > px.length * 0.6, 'hielo fino');
    // The area that slows you down is the one you see: radius 22, flattened to 0.6.
    assert.ok(Math.abs(px.length / (Math.PI * 22 * 13.2) - 1) < 0.12, `${px.length} píxeles`);
  }
  const ink = makeInkSquare();
  assert.ok(pixels(ink).filter((p) => p.c[3] < 200).length > 400);
  const rim = pixels(makeTinPuddle()).filter((p) => hueSat(p.c).h >= 18 && hueSat(p.c).h <= 45 && hueSat(p.c).s > 0.6);
  assert.ok(rim.length > 40);
});

test('estilo a10c: el charco no sale de lo que moja, respeta las paredes y siempre es el mismo', () => {
  const p = { x: 100.5, y: 80, rx: 26, ry: 15 };
  const runs = puddleRuns(p, () => false);
  assert.deepEqual(runs, puddleRuns(p, () => false));
  let area = 0;
  const seen = new Set<string>();
  for (const r of runs) {
    for (let x = r.x; x < r.x + r.w; x++) {
      assert.ok(Math.hypot((x + 0.5 - p.x) / p.rx, (r.y + 0.5 - p.y) / p.ry) <= 1, `${x},${r.y} fuera`);
      assert.ok(!seen.has(`${x},${r.y}`), 'ningún píxel dos veces');
      seen.add(`${x},${r.y}`);
      area++;
    }
  }
  assert.ok(area > Math.PI * p.rx * p.ry * 0.7, `cubre ${area}`);
  assert.deepEqual([...new Set(runs.map((r) => r.part))].sort(), ['dark', 'deep', 'light', 'shine', 'water']);
  const cut = puddleRuns(p, (x) => x < 100);
  assert.ok(cut.length > 0 && cut.every((r) => r.x >= 100));
  assert.notDeepEqual(puddleRuns({ ...p, x: 140.5 }, () => false).map((r) => [r.x - 40, r.y, r.w]), runs.map((r) => [r.x, r.y, r.w]), 'cada charco, su forma');
});
