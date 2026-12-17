// M14c (a8f): floor 5 (Atención al Cliente) in the new style: the linoleum, the glazed walls, the
// waiting room along the back wall, the service counters (src/art/atencion-nuevo.ts, level 5 of src/art/room.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, luminance } from '../src/art/paleta.ts';
import { THINGS, counterUnit, lino, linoleum, paintLino, waitingRoom, wallPaint, wallTop } from '../src/art/atencion-nuevo.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a8f: el linóleo es de cara lisa, en rollos de dos casillas con su soldadura', () => {
  assert.ok(luminance(lino(false)) > luminance(lino(true)), 'los dos tintes no se distinguen');
  for (const alt of [false, true]) {
    for (const seam of [false, true]) {
      const S = new Canvas(24, 24);
      linoleum(S, new Rng('l'), 0, 0, alt, seam);
      let flat = 0;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (key(S.get(x, y)) === key(lino(alt))) flat++;
      assert.ok(flat > 576 * 0.85, `solo ${flat} píxeles lisos`);
      assert.equal(key(S.get(0, 12)) === key(MATERIALS.linoleo[5]!), seam);
    }
  }
});

test('estilo a8f: las variantes del linóleo se notan y no se salen de su casilla', () => {
  for (const v of ['scuff', 'burn', 'bubble', 'mended', 'feet'] as const) {
    for (let i = 0; i < 16; i++) {
      const alt = i % 2 === 0;
      const S = new Canvas(72, 72);
      const plain = new Canvas(72, 72);
      linoleum(S, new Rng('b'), 24, 24, alt, true);
      linoleum(plain, new Rng('b'), 24, 24, alt, true);
      paintLino(S, new Rng(v + i), 24, 24, alt, v);
      let changed = 0;
      for (let y = 0; y < 72; y++) {
        for (let x = 0; x < 72; x++) {
          if (x < 24 || x >= 48 || y < 24 || y >= 48) assert.equal(S.get(x, y)[3], 0, `${v}: pinta fuera en ${x},${y}`);
          else if (key(S.get(x, y)) !== key(plain.get(x, y))) changed++;
        }
      }
      assert.ok(changed >= 15, `${v}: apenas cambia (${changed} píxeles)`);
    }
  }
});

test('estilo a8f: los muebles del fondo están bien dibujados y caben de pie', () => {
  assert.ok(THINGS.length >= 6);
  for (const t of THINGS) {
    const w = t.art[0]!.length;
    assert.ok(t.art.every((r) => r.length === w), `${t.name}: filas de distinto ancho (${t.art.map((r) => r.length).join()})`);
    assert.ok(t.art.length <= 26 && w <= 18, `${t.name}: no cabe`);
  }
});

test('estilo a8f: la sala de espera no tapa lo que cuelga de la pared ni la puerta, y nada se sale', () => {
  const placed = new Set<string>();
  const taken = [[60, 120], [300, 330]] as const;
  for (let i = 0; i < 24; i++) {
    const S = new Canvas(480, 48);
    wallPaint(S, 24, 456);
    const bare = S.clone();
    for (const n of waitingRoom(S, new Rng('e' + i), 24, 456, [120, 360], [216, 264], taken)) placed.add(n);
    let changed = 0;
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 480; x++) {
        if (key(S.get(x, y)) === key(bare.get(x, y))) continue;
        changed++;
        assert.ok(x >= 24 && x < 456 && y >= 10 && y < 47, `${i}: pinta fuera en ${x},${y}`);
        assert.ok(x < 216 || x >= 264, `${i}: algo delante de la puerta en ${x},${y}`);
        // Under the sign, only the chairs (from row 32 down).
        if (taken.some(([a, b]) => x >= a && x < b)) assert.ok(y >= 32, `${i}: tapa el cartel en ${x},${y}`);
      }
    }
    assert.ok(changed > 1200, `${i}: la pared está vacía`);
  }
  for (const n of ['ventanilla', 'sillas', ...THINGS.map((t) => t.name)]) assert.ok(placed.has(n), `nunca sale ${n}`);
});

test('estilo a8f: las paredes son más oscuras que el suelo; el suelo, sin ruido y con la luz de siempre', () => {
  const W = new Canvas(24 * 8, 24);
  const rng = new Rng('w');
  for (let i = 0; i < 8; i++) wallTop(W, rng, i * 24, 0);
  let sum = 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < W.w; x++) sum += luminance(W.get(x, y));
  for (const id of ['carga-descarga', 'pasillo-devoluciones', 'almacen-ele', 'ventanillas']) {
    const room = buildRoom(ROOMS[id]!);
    const art = paintRoom({ ...room, level: 5 }, 'a8f');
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
    assert.ok(sum / (24 * W.w) < (lum / n) * 0.7, `${id}: las paredes no son más oscuras`);
    assert.ok(lonely / n < 0.05, `${id}: ${((lonely / n) * 100).toFixed(1)} % de píxeles sueltos`);
  }
});

test('estilo a8f: el mostrador no se sale de su casilla, lleva tinta en los lados abiertos y su mampara', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      counterUnit(S, new Rng('t' + bits), 24, 24, o);
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 48 && y >= 24 && y < 48 ? 255 : 0, `${JSON.stringify(o)} ${x},${y}`);
      for (let k = 25; k < 47; k++) {
        if (o.left) assert.equal(key(S.get(24, k)), key(INK));
        if (o.right) assert.equal(key(S.get(47, k)), key(INK));
        if (o.up) assert.equal(key(S.get(k, 24)), key(INK));
        if (o.front) assert.equal(key(S.get(k, 47)), key(INK));
      }
      // The perspex's lit edge, along the front only.
      assert.equal(key(S.get(36, 26)) === key(MATERIALS.vidrio[1]!), front);
    }
  }
});
