// M14c (a8g): floor 6 (the Taller de Reacondicionado) in the new style: the octagonal tiles, the
// sheet-metal walls, the workshop along the back wall, the parts cages (src/art/taller-nuevo.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, luminance } from '../src/art/paleta.ts';
import { LOW, TALL, cageUnit, paintTiles, pegboard, quarry, tiles, wallPaint, wallTop, workshop } from '../src/art/taller-nuevo.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a8g: la baldosa es lisa, octogonal, y sus cuatro tacos casan con los de al lado', () => {
  const S = new Canvas(72, 72);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) tiles(S, c * 24, r * 24);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let flat = 0;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (key(S.get(c * 24 + x, r * 24 + y)) === key(quarry(c, r))) flat++;
      assert.ok(flat > 576 * 0.7, `${c},${r}: solo ${flat} píxeles lisos`);
    }
  }
  // Round each inner corner, the insert is a whole diamond: green inside, the joint at the same distance on every side.
  const green = new Set([key(MATERIALS.nave[3]!), key(MATERIALS.nave[4]!)]);
  for (const [cx, cy] of [[24, 24], [48, 24], [24, 48], [48, 48]] as const) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      for (let k = 0; k < 5; k++) assert.ok(green.has(key(S.get(cx + dx * k, cy + dy * k))), `taco ${cx},${cy} hacia ${dx},${dy} a ${k}`);
      assert.equal(key(S.get(cx + dx * 5, cy + dy * 5)), key(MATERIALS.baldosa[5]!));
    }
  }
});

test('estilo a8g: las variantes de la baldosa se notan y no se salen de su casilla', () => {
  for (const v of ['grease', 'chipped', 'drain', 'bolts', 'gone', 'solder'] as const) {
    for (let i = 0; i < 24; i++) {
      const S = new Canvas(72, 72);
      const plain = new Canvas(72, 72);
      tiles(S, 24, 24);
      tiles(plain, 24, 24);
      paintTiles(S, new Rng(v + i), 24, 24, v);
      let changed = 0;
      for (let y = 0; y < 72; y++) {
        for (let x = 0; x < 72; x++) {
          if (x < 24 || x >= 48 || y < 24 || y >= 48) assert.equal(S.get(x, y)[3], 0, `${v} (${i}): pinta fuera en ${x},${y}`);
          else if (key(S.get(x, y)) !== key(plain.get(x, y))) changed++;
        }
      }
      assert.ok(changed >= 15, `${v}: apenas cambia (${changed} píxeles)`);
    }
  }
});

test('estilo a8g: lo que hay al pie de la pared cabe en el sitio que dice ocupar', () => {
  assert.ok(TALL.length >= 6 && LOW.length >= 4);
  for (const t of [...TALL, ...LOW]) {
    const S = new Canvas(80, 60);
    t.draw(S, new Rng('t'), 20, 50, (c) => c);
    let n = 0;
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 80; x++) {
        if (S.get(x, y)[3] === 0) continue;
        n++;
        // One pixel of outline (two, for a handle) beyond what it says.
        assert.ok(x >= 18 && x < 20 + t.w + 2 && y >= 50 - t.h - 2 && y < 50, `${t.name}: pinta en ${x - 20},${y - 50}`);
      }
    }
    assert.ok(n > t.w * t.h * 0.4, `${t.name}: casi vacío`);
  }
  // The low ones go under the signs: never over the dado.
  for (const t of LOW) assert.ok(t.h <= 13, `${t.name}: demasiado alto para ir debajo de un cartel`);
});

test('estilo a8g: el taller no tapa lo que cuelga de la pared ni la puerta, y nada se sale', () => {
  const placed = new Set<string>();
  const taken = [[60, 120], [300, 330]] as const;
  for (let i = 0; i < 30; i++) {
    const S = new Canvas(480, 48);
    wallPaint(S, 24, 456);
    const bare = S.clone();
    for (const n of workshop(S, new Rng('e' + i), 24, 456, [120, 360], [216, 264], taken)) placed.add(n);
    let changed = 0;
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 480; x++) {
        if (key(S.get(x, y)) === key(bare.get(x, y))) continue;
        changed++;
        assert.ok(x >= 24 && x < 456 && y >= 10 && y < 47, `${i}: pinta fuera en ${x},${y}`);
        assert.ok(x < 216 || x >= 264, `${i}: algo delante de la puerta en ${x},${y}`);
        if (taken.some(([a, b]) => x >= a && x < b)) assert.ok(y >= 34, `${i}: tapa el cartel en ${x},${y}`);
      }
    }
    assert.ok(changed > 1200, `${i}: la pared está vacía`);
  }
  for (const n of ['banco', 'gavetas', 'antes-despues', ...[...TALL, ...LOW].map((t) => t.name)]) assert.ok(placed.has(n), `nunca sale ${n}`);
});

test('estilo a8g: en el tablero siempre falta alguna herramienta, y hay una nota de quién la tiene', () => {
  for (let i = 0; i < 20; i++) {
    const S = new Canvas(60, 20);
    pegboard(S, new Rng('p' + i), 2, 2, 6 * (7 + (i % 3)));
    let note = 0;
    for (let y = 0; y < 20; y++) for (let x = 0; x < 60; x++) if (key(S.get(x, y)) === key(MATERIALS.mostaza[0]!)) note++;
    assert.ok(note >= 15, `${i}: sin nota`);
  }
});

test('estilo a8g: las paredes son más oscuras que el suelo; el suelo, sin ruido y con la luz de siempre', () => {
  const W = new Canvas(24 * 8, 48);
  const rng = new Rng('w');
  for (let i = 0; i < 16; i++) wallTop(W, rng, (i % 8) * 24, i < 8 ? 0 : 24);
  let sum = 0;
  for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) sum += luminance(W.get(x, y));
  for (const id of ['banco-pruebas', 'almacen-piezas', 'taller-ele', 'taller-pilares']) {
    const room = buildRoom(ROOMS[id]!);
    const art = paintRoom({ ...room, level: 6 }, 'a8g');
    let lum = 0;
    let n = 0;
    let lonely = 0;
    for (let r = 3; r < room.rows - 1; r++) {
      for (let c = 1; c < room.cols - 1; c++) {
        if (room.tiles[r * room.cols + c] === 1 || room.outside?.[r * room.cols + c]) continue;
        for (let y = r * 24 + 3; y < r * 24 + 21; y++) {
          for (let x = c * 24 + 3; x < c * 24 + 21; x++) {
            lum += luminance(art.canvas.get(x, y));
            n++;
            const me = key(art.canvas.get(x, y));
            if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => key(art.canvas.get(x + dx!, y + dy!)) !== me)) lonely++;
          }
        }
      }
    }
    assert.ok(lum / n > 0.035 && lum / n < 0.085, `${id}: luminancia ${(lum / n).toFixed(3)}`);
    assert.ok(sum / (W.h * W.w) < (lum / n) * 0.7, `${id}: las paredes no son más oscuras`);
    assert.ok(lonely / n < 0.05, `${id}: ${((lonely / n) * 100).toFixed(1)} % de píxeles sueltos`);
  }
});

test('estilo a8g: la jaula no se sale de su casilla y lleva tinta en los lados abiertos', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      cageUnit(S, new Rng('t' + bits), 24, 24, o);
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 48 && y >= 24 && y < 48 ? 255 : 0, `${JSON.stringify(o)} ${x},${y}`);
      for (let k = 25; k < 47; k++) {
        if (o.left) assert.equal(key(S.get(24, k)), key(INK));
        if (o.right) assert.equal(key(S.get(47, k)), key(INK));
        if (o.up) assert.equal(key(S.get(k, 24)), key(INK));
        if (o.front) assert.equal(key(S.get(k, 47)), key(INK));
      }
    }
  }
});

test('estilo a8g: en una sala con forma, nada de la pared del fondo queda partido por la esquina', () => {
  // The L's two faces meet at column 9: no bench or machine may straddle it, so the wall's own paint shows on both sides.
  const room = buildRoom(ROOMS['taller-ele']!);
  for (let i = 0; i < 12; i++) {
    const art = paintRoom({ ...room, level: 6 }, 'ele' + i);
    const bare = new Canvas(24 * room.cols, 48);
    wallPaint(bare, 24, 24 * (room.cols - 1));
    for (let y = 34; y < 46; y++) assert.equal(key(art.canvas.get(9 * 24 + 1, y)), key(bare.get(9 * 24 + 1, y)), `ele${i}: algo cortado en la fila ${y}`);
  }
});
