// M14c (a10a, a10b): the effects and the bullets in the new style (tools/sprites/efectos-nuevo.ts
// and balas-nuevo.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Canvas } from '../src/art/canvas.ts';
import { MATERIALS, contrast, hueSat, luminance } from '../src/art/paleta.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { PROPS } from '../src/data/props.ts';
import * as BL from '../tools/sprites/balas-nuevo.ts';
import * as FX from '../tools/sprites/efectos-nuevo.ts';
import { allSheets } from '../tools/sprites/build.ts';

const sheets = allSheets();
const frame = (key: string, f: number): Canvas => {
  const s = sheets[key]!;
  const cv = new Canvas(s.frameW, s.frameH);
  for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) cv.put(x, y, s.canvas.get(f * s.frameW + x, y));
  return cv;
};
const count = (key: string): number => sheets[key]!.canvas.w / sheets[key]!.frameW;
const pixels = (cv: Canvas): Array<readonly [number, number, readonly number[]]> =>
  [...Array(cv.w * cv.h).keys()].map((i) => [i % cv.w, Math.floor(i / cv.w), cv.get(i % cv.w, Math.floor(i / cv.w))] as const).filter(([, , c]) => c[3]! > 0);
const light = (cv: Canvas): number => {
  const px = pixels(cv);
  return px.reduce((a, [, , c]) => a + luminance(c as [number, number, number, number]), 0) / px.length;
};

test('estilo a10: las explosiones y las bajas crecen, se enfrían y se deshacen en pedazos', () => {
  for (const key of ['explosion', 'cortocircuito', 'baja', 'polvo']) {
    const n = count(key);
    const area = Array.from({ length: n }, (_, f) => pixels(frame(key, f)).length);
    const top = area.indexOf(Math.max(...area));
    assert.ok(top > 0 && top < n - 1, `${key}: lo más grande en el fotograma ${top} de ${n}`);
    assert.ok(area[n - 1]! > 0 && area[n - 1]! < area[top]! * 0.35, `${key}: al final queda ${area[n - 1]} de ${area[top]}`);
    assert.ok(light(frame(key, 0)) > light(frame(key, n - 1)) * 2, `${key}: se enfría`);
    // Nothing is cut by the edge of its frame.
    const { frameW: w, frameH: h } = sheets[key]!;
    for (let f = 0; f < n; f++) {
      const edge = pixels(frame(key, f)).filter(([x, y]) => x === 0 || y === 0 || x === w - 1 || y === h - 1).length;
      assert.ok(edge <= Math.max(4, w * 0.1), `${key} ${f}: ${edge} píxeles en el borde`);
    }
  }
});

test('estilo a10: la bola de fuego no miente: no pasa del radio en que la explosión hace daño', () => {
  const blasts = Object.values(PROPS).filter((p) => p.blast);
  for (const p of blasts) {
    const size = p.id === 'regleta' ? FX.SHORT_SIZE : FX.BOOM_SIZE;
    assert.ok(size / 2 <= p.blast!.radius && size / 2 > p.blast!.radius * 0.7, `${p.id}: ${size / 2} px para un radio de ${p.blast!.radius}`);
  }
});

test('estilo a10: impactos y destellos empiezan al blanco y acaban en nada', () => {
  for (const key of ['impacto', 'impacto-critico', 'impacto-pared']) {
    assert.equal(count(key), FX.STAR_FRAMES);
    const a = pixels(frame(key, 0)).length;
    const z = pixels(frame(key, FX.STAR_FRAMES - 1)).length;
    assert.ok(z > 0 && z < a / 2, `${key}: ${a} → ${z}`);
  }
  assert.equal(count('fogonazo'), FX.FLASH_KINDS.length * FX.FLASH_FRAMES);
  assert.deepEqual(Object.values(WEAPONS).filter((w) => w.look.flash).map((w) => w.id).sort(), ['almidon', 'cafetera', 'extintor', 'plancha', 'tubo']);
});

const MINE = Object.values(WEAPONS).map((w) => w.look.bullet);
const THEIRS = ['bala-roja', 'bala-cian', 'bala-cubito'];

test('estilo a10: cada bala tiene dos fotogramas distintos, centrados en el punto que golpea', () => {
  for (const key of [...MINE, ...THEIRS]) {
    assert.equal(count(key), BL.BULLET_FRAMES, key);
    const [a, b] = [frame(key, 0), frame(key, 1)];
    assert.notDeepEqual(pixels(a), pixels(b), key);
    for (const cv of [a, b]) assert.ok(cv.get(Math.floor(cv.w / 2), Math.floor(cv.h / 2))[3] > 0 || key === 'bala-grapa' || key === 'bala-onda', `${key}: hueca en el centro`);
  }
});

test('estilo a10: las tuyas son naranjas y amarillas; las suyas, rojas o cian con el centro blanco', () => {
  for (const key of MINE) {
    const px = pixels(frame(key, 0));
    const warm = px.filter(([, , c]) => {
      const { h, s } = hueSat(c as [number, number, number, number]);
      return s > 0.5 && h >= 18 && h <= 60;
    }).length;
    assert.ok(warm / px.length > 0.55, `${key}: ${Math.round((warm / px.length) * 100)} % cálida`);
  }
  for (const key of THEIRS) {
    for (let f = 0; f < 2; f++) {
      const cv = frame(key, f);
      const white = pixels(cv).filter(([, , c]) => luminance(c as [number, number, number, number]) > 0.9).length;
      assert.ok(white >= 6, `${key}: ${white} píxeles blancos`);
      // Inside its dark rim, everything stands out from the warehouse's floor.
      const inner = pixels(cv).filter(([x, y]) => Math.hypot(x + 0.5 - cv.w / 2, y + 0.5 - cv.h / 2) < 3);
      const out = inner.filter(([, , c]) => contrast(c as [number, number, number, number], MATERIALS.suelo[2]!) > 1.5).length;
      assert.ok(out > inner.length * 0.8, `${key}: solo destaca ${out} de ${inner.length}`);
    }
  }
});

test('estilo a10: las letras de las balas cuadran y el juego pide hojas que existen', () => {
  assert.throws(() => BL.sheet([['11', '1']], {}), /columnas/);
  const src = readFileSync('src/render/GameScene.ts', 'utf8');
  for (const [, key] of src.matchAll(/this\.burst\('([a-z-]+)'/g)) assert.ok(sheets[key!], String(key));
  assert.ok(sheets['quemadura']);
});
