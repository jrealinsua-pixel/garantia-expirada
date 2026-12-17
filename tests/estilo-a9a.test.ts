// M14c (a9a): the junk on each floor in the new style (src/art/decor.ts): six pieces per floor, drawn as
// letters over the palette, with their ink outline, darker than what can be used or picked up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECOR_DIM, JUNK, junk, junkNames } from '../src/art/decor.ts';
import { INK, MATERIALS, luminance, mix } from '../src/art/paleta.ts';
import { Rng } from '../src/sim/rng.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a9a: seis trastos por planta, y salen todos, del derecho y del revés', () => {
  JUNK.forEach((set, k) => {
    assert.equal(set.length, 6, `planta ${k + 1}`);
    const rng = new Rng('a9a' + k);
    const seen = new Map<string, Set<string>>();
    for (let i = 0; i < 400; i++) {
      const p = junk(rng, k + 1);
      seen.set(p.name, (seen.get(p.name) ?? new Set()).add(p.canvas.p.join('|')));
    }
    assert.deepEqual([...seen.keys()].sort(), junkNames(k + 1).sort());
    for (const j of set) {
      const want = j.ramps.length * j.art.length * (j.flip ? 2 : 1);
      assert.equal(seen.get(j.name)!.size, want, `${j.name}: ${seen.get(j.name)!.size} versiones de ${want}`);
    }
  });
});

test('estilo a9a: cada trasto solo usa colores de la paleta, hundidos, y va cerrado con tinta', () => {
  const allowed = new Set([key(INK), ...Object.values(MATERIALS).flat().map((c) => key(mix(c, INK, DECOR_DIM)))]);
  for (let level = 1; level <= 6; level++) {
    const rng = new Rng('tinta' + level);
    for (let i = 0; i < 60; i++) {
      const { name, canvas: c } = junk(rng, level);
      let n = 0;
      for (let y = 0; y < c.h; y++) {
        for (let x = 0; x < c.w; x++) {
          const p = c.get(x, y);
          if (p[3] === 0) continue;
          n++;
          assert.ok(allowed.has(key(p)), `${name}: color ${key(p)} en ${x},${y}`);
          // Only ink touches the outside.
          const edge = x === 0 || y === 0 || x === c.w - 1 || y === c.h - 1 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => c.get(x + dx!, y + dy!)[3] === 0);
          if (edge) assert.equal(key(p), key(INK), `${name}: sin contorno en ${x},${y}`);
          assert.ok(luminance(p) < 0.5, `${name}: brilla en ${x},${y}`);
        }
      }
      assert.ok(n > 50, `${name}: casi vacío`);
    }
  }
});

test('estilo a9a: nunca dos trastos iguales seguidos', () => {
  for (let level = 1; level <= 6; level++) {
    const rng = new Rng('seguidos' + level);
    let last: string | undefined;
    for (let i = 0; i < 200; i++) {
      const p = junk(rng, level, last);
      assert.notEqual(p.name, last);
      last = p.name;
    }
  }
});
