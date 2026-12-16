// M14c (a8e): floor 4 (Oficinas) in the new style: the cord carpet, the ceiling-tile walls, the
// office along the back wall, the cubicle cupboards (src/art/oficinas-nuevo.ts, level 4 of src/art/room.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, hueSat, luminance } from '../src/art/paleta.ts';
import { THINGS, backWall, carpet, cubicleUnit, paintCarpet, values, wallTop } from '../src/art/oficinas-nuevo.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a8e: la moqueta es gris, de cara lisa, con el cordoncillo a lo ancho en una y a lo largo en la otra', () => {
  for (const across of [true, false]) {
    const S = new Canvas(24, 24);
    carpet(S, 0, 0, across);
    const colours = new Set<string>();
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) colours.add(key(S.get(x, y)));
    assert.equal(colours.size, 4, 'cara, cordón, junta y canto');
    assert.ok(hueSat(S.get(10, 9)).s < 0.12, 'la moqueta no es gris');
    // A cord runs whole along its direction, and is only one pixel thick across it.
    const cord = key(across ? S.get(5, 3) : S.get(3, 5));
    for (let k = 1; k < 23; k++) assert.equal(key(across ? S.get(k, 3) : S.get(3, k)), cord);
    assert.notEqual(key(across ? S.get(5, 4) : S.get(4, 5)), cord);
  }
});

test('estilo a8e: las variantes de la moqueta se notan y no se salen de su casilla', () => {
  for (const v of ['stain', 'worn', 'patch', 'gum', 'curled'] as const) {
    for (let i = 0; i < 16; i++) {
      const across = i % 2 === 0;
      const S = new Canvas(72, 72);
      const plain = new Canvas(72, 72);
      carpet(S, 24, 24, across);
      carpet(plain, 24, 24, across);
      paintCarpet(S, new Rng(v + i), 24, 24, across, v);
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

test('estilo a8e: los muebles del fondo están bien dibujados y caben de pie', () => {
  assert.ok(THINGS.length >= 8);
  for (const t of THINGS) {
    const w = t.art[0]!.length;
    assert.ok(t.art.every((r) => r.length === w), `${t.name}: filas de distinto ancho (${t.art.map((r) => r.length).join()})`);
    assert.ok(t.art.length <= 26 && w <= 18, `${t.name}: no cabe`);
  }
});

test('estilo a8e: la pared del fondo va de muro a muro, deja libre la puerta y tiene sitio para los valores', () => {
  let bare = 0;
  let words = 0;
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
    const S = new Canvas(480, 48);
    const free = backWall(S, new Rng(seed), 24, 456, [120, 360], [216, 264]);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 480; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 456 && y >= 10 && y < 47 ? 255 : 0, `${seed}: ${x},${y}`);
    // Nothing stands in front of the door: only the plasterboard and its dado.
    const at = new Set<string>();
    for (let x = 216; x < 264; x++) at.add(key(S.get(x, 30)));
    assert.ok(at.size <= 2, `${seed}: hay algo delante de la puerta`);
    for (const [a, b] of free) assert.ok(a >= 24 && b <= 456 && a < b && (b < 216 || a >= 264), `${seed}: tramo ${a}–${b}`);
    bare += free.length;
    const before = S.clone();
    const n = values(S, new Rng(seed), free, () => true);
    words += n;
    let changed = 0;
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 480; x++) {
        if (key(S.get(x, y)) === key(before.get(x, y))) continue;
        changed++;
        assert.ok(free.some(([a, b]) => x >= a && x <= b), `${seed}: letra fuera de su tramo en ${x}`);
      }
    }
    assert.equal(changed > 0, n > 0);
    assert.equal(values(S, new Rng(seed), free, () => false), 0);
  }
  assert.ok(bare >= 8 && words >= 6, `${bare} tramos y ${words} valores en ocho salas`);
});

test('estilo a8e: las paredes son más oscuras que el suelo; el suelo, sin ruido y con la luz de siempre', () => {
  const W = new Canvas(24 * 8, 24);
  const rng = new Rng('w');
  for (let i = 0; i < 8; i++) wallTop(W, rng, i * 24, 0);
  let sum = 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < W.w; x++) sum += luminance(W.get(x, y));
  for (const id of ['carga-descarga', 'pasillo-devoluciones', 'almacen-ele', 'columnas-oficina']) {
    const room = buildRoom(ROOMS[id]!);
    const art = paintRoom({ ...room, level: 4 }, 'a8e');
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

test('estilo a8e: el armario de cubículo no se sale de su casilla, lleva tinta en los lados abiertos y tela delante', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      cubicleUnit(S, new Rng('t' + bits), 24, 24, o);
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 48 && y >= 24 && y < 48 ? 255 : 0, `${JSON.stringify(o)} ${x},${y}`);
      for (let k = 25; k < 47; k++) {
        if (o.left) assert.equal(key(S.get(24, k)), key(INK));
        if (o.right) assert.equal(key(S.get(47, k)), key(INK));
        if (o.up) assert.equal(key(S.get(k, 24)), key(INK));
        if (o.front) assert.equal(key(S.get(k, 47)), key(INK));
      }
      let felt = 0;
      for (let y = 24; y < 48; y++) for (let x = 24; x < 48; x++) if (key(S.get(x, y)) === key(MATERIALS.fieltro[3]!)) felt++;
      assert.equal(felt > 60, front);
    }
  }
});
