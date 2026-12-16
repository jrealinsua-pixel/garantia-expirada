// M14c (a8d): floor 3 (Juguetería) in the new style: the foam mats and their tabs, the padded
// walls, the toy shelves (src/art/jugueteria-nuevo.ts, used by src/art/room.ts for level 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, luminance, type Material } from '../src/art/paleta.ts';
import { EVA } from '../src/art/jugueteria.ts';
import { TOYS, foam, mat, matTab, missingMat, paintMat, toyShelfUnit, toyWall, wallTop, wallpaper } from '../src/art/jugueteria-nuevo.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

test('estilo a8d: cada loseta tiene canto de luz arriba y a la izquierda, sombra abajo y a la derecha y la cara lisa', () => {
  for (const { c } of EVA) {
    const f = foam(c);
    assert.ok(luminance(f.lit) > luminance(f.face) && luminance(f.face) > luminance(f.low) && luminance(f.low) > luminance(f.groove));
    const S = new Canvas(24, 24);
    mat(S, new Rng('m'), 0, 0, c);
    const colours = new Set<string>();
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) colours.add(key(S.get(x, y)));
    assert.ok(colours.size <= 6, `${colours.size} colores en una loseta lisa`);
    assert.equal(key(S.get(10, 0)), key(f.groove));
    assert.equal(key(S.get(10, 1)), key(f.lit));
    assert.equal(key(S.get(1, 10)), key(f.lit));
    assert.equal(key(S.get(23, 10)), key(f.low));
  }
});

test('estilo a8d: la pestaña del puzle entra en la loseta de al lado, en las cuatro direcciones, con su ranura', () => {
  const [a, b] = [EVA[0]!.c, EVA[2]!.c];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const S = new Canvas(48, 48, b);
    matTab(S, 24, 24, dx, dy, a);
    const tones = new Set([foam(a).face, foam(a).lit, foam(a).low].map(key));
    let n = 0;
    let groove = 0;
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const c = key(S.get(x, y));
        if (c === key(b)) continue;
        assert.ok(Math.abs(x - 24) <= 6 && Math.abs(y - 24) <= 6, `pestaña lejos del borde: ${x},${y}`);
        if (tones.has(c)) n++;
        else groove++;
      }
    }
    assert.ok(n >= 24 && groove >= 12, `${dx},${dy}: ${n} de pestaña y ${groove} de ranura`);
    // It goes into the neighbour, not the other way.
    assert.ok(tones.has(key(S.get(24 + dx * 3 - (dx < 0 ? 1 : 0), 24 + dy * 3 - (dy < 0 ? 1 : 0)))));
  }
});

test('estilo a8d: las variantes de la loseta se notan y no se salen de su casilla', () => {
  for (const v of ['letter', 'chewed', 'faded', 'sticker', 'missing'] as const) {
    for (let i = 0; i < 12; i++) {
      const S = new Canvas(72, 72);
      const plain = new Canvas(72, 72);
      const base = EVA[i % EVA.length]!.c;
      mat(S, new Rng('v'), 24, 24, base);
      mat(plain, new Rng('v'), 24, 24, base);
      if (v === 'missing') missingMat(S, new Rng(v + i), 24, 24);
      else paintMat(S, new Rng(v + i), 24, 24, base, v);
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

test('estilo a8d: los juguetes sueltos están bien dibujados y caben en las baldas', () => {
  for (const t of TOYS) {
    const w = t.art[0]!.length;
    assert.ok(t.art.every((r) => r.length === w), `${t.name}: filas de distinto ancho`);
    assert.ok(t.art.length <= 13 && w <= 14, `${t.name}: no cabe`);
    for (const m of t.ramps) assert.ok(MATERIALS[m as Material], `${t.name}: material ${m}`);
  }
  assert.ok(TOYS.filter((t) => t.art.length <= 10).length >= 4, 'pocos caben abajo');
});

test('estilo a8d: la pared del fondo solo pinta entre los muros, con papel de nubes y las baldas llenas', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const S = new Canvas(384, 48);
    wallpaper(S, new Rng(seed), 24, 360);
    const paper = S.clone();
    toyWall(S, new Rng(seed), 24, 360, [96, 288]);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 384; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 360 && y < 47 ? 255 : 0, `${seed}: ${x},${y}`);
    for (const y of [24, 38]) {
      let full = 0;
      for (let x = 24; x < 360; x++) if (Math.abs(luminance(S.get(x, y)) - luminance(paper.get(x, y))) > 0.012) full++;
      assert.ok(full / 336 > 0.55, `${seed}: balda ${y} al ${Math.round((full / 336) * 100)} %`);
    }
  }
});

test('estilo a8d: las paredes acolchadas casan entre casillas y son más oscuras que el suelo; el suelo, sin ruido', () => {
  const W = new Canvas(48, 48);
  for (const x of [0, 24]) for (const y of [0, 24]) wallTop(W, x, y);
  let sum = 0;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      assert.equal(key(W.get(x, y)), key(W.get(x + 24, y + 24)));
      sum += luminance(W.get(x, y));
    }
  }
  for (const id of ['carga-descarga', 'pasillo-devoluciones', 'almacen-ele']) {
    const room = buildRoom(ROOMS[id]!);
    const art = paintRoom({ ...room, level: 3 }, 'a8d');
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
    assert.ok(sum / 576 < (lum / n) * 0.7, `${id}: las paredes no son más oscuras`);
    assert.ok(lonely / n < 0.05, `${id}: ${((lonely / n) * 100).toFixed(1)} % de píxeles sueltos`);
  }
});

test('estilo a8d: la estantería de juguetes no se sale de su casilla y lleva tinta en los lados abiertos', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      toyShelfUnit(S, new Rng('t' + bits), 24, 24, o);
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
