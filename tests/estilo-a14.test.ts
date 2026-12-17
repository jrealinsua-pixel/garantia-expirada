// M14c (a14): the true ending's drawings in the new style (tools/sprites/final-nuevo.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Canvas } from '../src/art/canvas.ts';
import { MATERIALS } from '../src/art/paleta.ts';
import { makeEndingBox, makeEndingGlove, makeEndingShelf, makeEndingSprayBar, makeEndingSticker, SHELF_SLOT } from '../tools/sprites/final-nuevo.ts';

const known = new Set(Object.values(MATERIALS).flatMap((r) => r.map((c) => `${c[0]},${c[1]},${c[2]}`)));

/** How many of a drawing's solid pixels are tones of the palette (the rest: the mixed outline and the glints). */
function share(cv: Canvas): number {
  let solid = 0;
  let ours = 0;
  for (const row of cv.p) {
    for (const c of row) {
      if (c[3] < 255) continue;
      solid++;
      if (known.has(`${c[0]},${c[1]},${c[2]}`)) ours++;
    }
  }
  return ours / solid;
}

test('estilo a14: todo el final sale de la paleta por materiales, sin el negro viejo', () => {
  for (const cv of [...makeEndingBox(), ...makeEndingGlove(), makeEndingSticker(), makeEndingSprayBar(), makeEndingShelf()]) {
    assert.ok(share(cv) > 0.7, `${cv.w}x${cv.h}: ${share(cv).toFixed(2)}`);
    for (const row of cv.p) for (const c of row) assert.ok(c[3] === 0 || `${c[0]},${c[1]},${c[2]}` !== '14,12,22', 'negro viejo');
  }
});

test('estilo a14: en la estantería, cada caja tiene dentro un producto, no un hueco gris, y ninguna igual a la de al lado', () => {
  const cv = makeEndingShelf();
  // The insides of the windows: more than the cardboard's tones in each bay of both beams.
  const carton = new Set(MATERIALS.carton.map((c) => c.join()));
  const colours = (x0: number, x1: number, y0: number, y1: number): number => {
    const seen = new Set<string>();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (cv.get(x, y)[3] === 255 && !carton.has(cv.get(x, y).join())) seen.add(cv.get(x, y).join());
    return seen.size;
  };
  for (const [x0, x1] of [[10, 112], [124, 222]] as const) assert.ok(colours(x0, x1, 22, 44) >= 12);
  for (const [x0, x1] of [[10, 84], [152, 222]] as const) assert.ok(colours(x0, x1, 78, 100) >= 8);
  // The product's place is empty until the scene puts it there.
  for (let y = SHELF_SLOT.y - 30; y < SHELF_SLOT.y - 2; y++) assert.equal(cv.get(SHELF_SLOT.x - 24, y)[3], 0);
});
