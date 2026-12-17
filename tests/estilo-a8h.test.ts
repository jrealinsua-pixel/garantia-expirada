// M14c (a8h): the doorways (src/art/puertas.ts) and the shutters (tools/sprites/persianas-nuevo.ts) in the new style.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, luminance } from '../src/art/paleta.ts';
import { FRAME, frame, passage, type Opening } from '../src/art/puertas.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { buildRoom } from '../src/sim/room.ts';
import { HOUSING, makeShutterFrames } from '../tools/sprites/persianas-nuevo.ts';

const key = (c: readonly number[]): string => c.join(',');
const OPENINGS: readonly Opening[] = [
  { dir: 'N', x: 40, y: 14, w: 48, h: 34 },
  { dir: 'S', x: 40, y: 14, w: 48, h: 24 },
  { dir: 'E', x: 40, y: 14, w: 24, h: 48 },
  { dir: 'W', x: 40, y: 14, w: 24, h: 48 },
];
const SIZES = [['n', 48, 33], ['s', 48, 24], ['v', 24, 48]] as const;

test('estilo a8h: el paso llena su hueco, es más oscuro que el suelo de la sala y se apaga hacia fuera', () => {
  for (let level = 1; level <= 6; level++) {
    const room = buildRoom(ROOMS['carga-descarga']!);
    const art = paintRoom({ ...room, level }, 'a8h');
    let floor = 0;
    let n = 0;
    for (let y = 5 * 24; y < 8 * 24; y++) for (let x = 8 * 24; x < 12 * 24; x++, n++) floor += luminance(art.canvas.get(x, y));
    floor /= n;
    for (const d of OPENINGS) {
      const S = new Canvas(140, 90);
      passage(S, d, level);
      // The mean of a slice of the opening across the way out, `k` px from the threshold.
      const slice = (k: number): number => {
        let sum = 0;
        const len = d.dir === 'N' || d.dir === 'S' ? d.w - 24 : d.h - 20;
        for (let i = 0; i < len; i++) {
          const across = 12 + i;
          const [x, y] = d.dir === 'N' ? [d.x + across, d.y + d.h - 5 - k] : d.dir === 'S' ? [d.x + across, d.y + 4 + k] : [d.dir === 'E' ? d.x + 4 + k : d.x + d.w - 5 - k, d.y + 2 + across];
          sum += luminance(S.get(x, y));
        }
        return sum / len;
      };
      assert.ok(slice(0) < floor, `planta ${level}, ${d.dir}: el paso es más claro que la sala`);
      assert.ok(slice(16) < slice(0) * 0.7, `planta ${level}, ${d.dir}: no se apaga`);
      for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) assert.equal(S.get(x, y)[3] > 0, x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h, `planta ${level}, ${d.dir}: ${x},${y}`);
    }
  }
});

test('estilo a8h: cada planta tiene su marco, y no sale más de lo que dice', () => {
  for (const d of OPENINGS) {
    const seen = new Set<string>();
    for (let level = 1; level <= 6; level++) {
      const S = new Canvas(140, 90);
      frame(S, d, level);
      seen.add(S.p.join());
      const mx = d.dir === 'N' || d.dir === 'S' ? FRAME + 1 : 0;
      const my = d.dir === 'N' ? 6 : d.dir === 'S' ? 0 : FRAME + 1;
      for (let y = 0; y < S.h; y++) {
        for (let x = 0; x < S.w; x++) {
          if (S.get(x, y)[3] === 0) continue;
          assert.ok(x >= d.x - mx && x < d.x + d.w + mx && y >= d.y - my && y < d.y + d.h + (d.dir === 'N' ? 0 : my), `planta ${level}, ${d.dir}: pinta en ${x},${y}`);
        }
      }
    }
    assert.equal(seen.size, 6, `${d.dir}: dos plantas con el mismo marco`);
  }
});

test('estilo a8h: las persianas, con su caja y su piloto: rojo cerrada, verde abierta, y lo demás igual', () => {
  for (const [id, w, h] of SIZES) {
    const seen = new Set<string>();
    for (let level = 1; level <= 6; level++) {
      const s = makeShutterFrames(w, h, level);
      assert.deepEqual([s.w, s.h], [w * 2, h]);
      seen.add(s.p.join());
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          assert.equal(s.get(x, y)[3], 255, `${id}-${level}: hueco en ${x},${y}`);
          const pilot = y < HOUSING && Math.abs(x - w / 2) < 6;
          if (!pilot) assert.equal(key(s.get(x, y)), key(s.get(w + x, y)), `${id}-${level}: cambia fuera del piloto en ${x},${y}`);
        }
      }
      assert.equal(key(s.get(w / 2, 4)), key(MATERIALS.rojo[2]!));
      assert.equal(key(s.get(w + w / 2, 4)), key(MATERIALS.verde[2]!));
      // The rubber lip it lands on.
      for (let x = 0; x < w; x++) assert.equal(key(s.get(x, h - 1)), key(INK));
    }
    assert.equal(seen.size, 6, `persiana-${id}: dos plantas iguales`);
  }
});

test('estilo a8h: lo que queda a la vista con la persiana subida es la caja entera', () => {
  const src = readFileSync(new URL('../src/render/GameScene.ts', import.meta.url), 'utf8');
  assert.match(src, new RegExp(`SHUTTER_ROLLED = ${HOUSING};`));
});
