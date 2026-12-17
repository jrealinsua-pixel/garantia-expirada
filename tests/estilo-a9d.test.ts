// M14c (a9d): the small things on the floor (src/art/suelo.ts): litter sunk into the ink and never a
// bullet's colour, paint that wears in clumps but keeps its words readable, and one look per floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas, hx } from '../src/art/canvas.ts';
import { LETTERS } from '../src/art/decor.ts';
import { INK, luminance, mix } from '../src/art/paleta.ts';
import { paintRoom } from '../src/art/room.ts';
import { CABLE_H, CABLE_W, FLOOR_LOOKS, LITTER, LITTER_DIM, RECEIPT, cable, carpet, floorWord, litterPiece, safetyLine, worn } from '../src/art/suelo.ts';
import { stencilWidth } from '../src/art/warehouse.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a9d: cinco restos o más por planta, pequeños, hundidos y de la paleta', () => {
  const ok = new Set(Object.values(LETTERS).map((c) => key(mix(c, INK, LITTER_DIM))));
  LITTER.forEach((set, k) => {
    assert.ok(set.length >= 5, `planta ${k + 1}`);
    assert.equal(new Set(set.map((l) => l.name)).size, set.length);
    for (const l of [RECEIPT, ...set]) {
      for (const art of l.art) for (const ch of art.join('')) assert.ok(ch === '.' || LETTERS[ch], `${l.name}: letra «${ch}»`);
      const rng = new Rng(l.name);
      for (let i = 0; i < 12; i++) {
        const p = litterPiece(rng, l);
        assert.ok(p.w <= 10 && p.h <= 7, `${l.name}: ${p.w}×${p.h}`);
        for (const c of p.p.flat()) if (c[3] > 0) assert.ok(ok.has(key(c)) && luminance(c) < 0.4, `${l.name}: ${key(c)}`);
      }
    }
  });
  const c = cable(new Rng('cable'));
  assert.deepEqual([c.w, c.h], [CABLE_W, CABLE_H]);
});

test('estilo a9d: la pintura se gasta a manchas, pero las palabras se siguen leyendo enteras', () => {
  const base = hx('#40486e');
  for (const at of [3, 40, 91]) {
    const S = new Canvas(200, 120, base);
    const ref = new Canvas(200, 120, base);
    floorWord(S, at, at, 'FUERA DE PLAZO', [200, 160, 60, 120]);
    for (let y = 0; y < 120; y++) for (let x = 0; x < 200; x++) if (key(S.get(x, y)) !== key(base)) ref.put(x, y, INK);
    let n = 0;
    for (const c of ref.p.flat()) if (key(c) === key(INK)) n++;
    // Every letter pixel is there, whole or faded: the same count anywhere on the floor.
    assert.equal(n, (() => {
      const T = new Canvas(200, 120, base);
      floorWord(T, 60, 60, 'FUERA DE PLAZO', [255, 255, 255, 255]);
      return T.p.flat().filter((c) => key(c) !== key(base)).length;
    })());
    assert.ok(stencilWidth('FUERA DE PLAZO') > 40);
  }
  // The safety line does lose stretches, and not at regular steps.
  const S = new Canvas(300, 300, base);
  safetyLine(S, { x0: 10, y0: 10, x1: 290, y1: 290 }, [200, 160, 60, 120]);
  const gone: number[] = [];
  for (let x = 10; x < 290; x++) if (x % 24 < 15 && key(S.get(x, 10)) === key(base)) gone.push(x);
  assert.ok(gone.length > 5 && gone.length < 100, `${gone.length}`);
  for (let i = 0; i < 200; i++) assert.ok(worn(i, i * 3) >= 0 && worn(i, i * 3) <= 1);
});

test('estilo a9d: cada planta con lo suyo, y la alfombra no tapa ninguna palabra ni la pisa la línea', () => {
  assert.equal(FLOOR_LOOKS.length, 6);
  assert.equal(new Set(FLOOR_LOOKS.map((l) => l.mat[0])).size, 6);
  for (const l of FLOOR_LOOKS) assert.ok(stencilWidth(l.mat[0]) <= 48, l.mat[0]);
  for (const [k, id] of ['tienda', 'tienda-informatica', 'tienda-jugueteria', 'tienda-oficinas', 'tienda-atencion'].entries()) {
    const art = paintRoom({ ...buildRoom(ROOMS[id]!, ['N', 'S']), level: k + 1 }, 'a9d').canvas;
    const want = new Canvas(44, 12);
    carpet(want, 0, 0, 44, 60, hx(FLOOR_LOOKS[k]!.carpet[0]), hx(FLOOR_LOOKS[k]!.carpet[1]));
    // The trim of the carpet's left side runs unbroken (the lamps tint it, so: no jumps).
    const x = Math.round(art.w / 2) - 22 + 2;
    for (let y = 4 * 24 + 4; y < art.h - 24 - 8; y++) {
      const [a, b] = [art.get(x, y), art.get(x, y + 1)];
      assert.ok(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 45, `${id}: cortada en ${y}`);
    }
  }
});
