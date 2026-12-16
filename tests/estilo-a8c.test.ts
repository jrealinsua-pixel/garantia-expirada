// M14c (a8c): floor 2 (Informática) in the new style: the raised floor, the partitions, the wall
// of screens and the server racks (src/art/informatica-nuevo.ts, used by src/art/room.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, hueSat, luminance } from '../src/art/paleta.ts';
import { SCREENS, backWall, paintPanel, panel, rackUnit, screen, wallTop } from '../src/art/informatica-nuevo.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom, doorCells } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');

function painted(id: string, seed = 'a8c') {
  const room = buildRoom(ROOMS[id]!);
  const tiles = room.tiles.slice();
  for (const d of room.doors) for (const c of doorCells(room.cols, room.rows, d.dir)) tiles[c.r * room.cols + c.c] = 1;
  return { room, art: paintRoom({ ...room, tiles, level: 2 }, seed) };
}

test('estilo a8c: la placa del suelo técnico tiene junta honda, bisel con luz arriba y a la izquierda y pocos colores', () => {
  for (const alt of [false, true]) {
    const S = new Canvas(24, 24);
    panel(S, new Rng('placa'), 0, 0, alt);
    const colours = new Set<string>();
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) colours.add(key(S.get(x, y)));
    assert.ok(colours.size <= 9, `${colours.size} colores en una placa lisa`);
    const face = luminance(S.get(3, 12));
    assert.equal(key(S.get(10, 0)), key(MATERIALS.tecnico[6]!));
    assert.equal(key(S.get(0, 10)), key(MATERIALS.tecnico[6]!));
    assert.ok(luminance(S.get(10, 1)) > face && luminance(S.get(1, 10)) > face, 'bisel con luz');
    assert.ok(luminance(S.get(10, 23)) < face && luminance(S.get(23, 10)) < face, 'bisel en sombra');
  }
});

test('estilo a8c: las variantes de la placa se notan y no se salen de su casilla', () => {
  for (const v of ['perforated', 'lifted', 'grommet', 'worn', 'sticker'] as const) {
    for (let i = 0; i < 12; i++) {
      const S = new Canvas(72, 72);
      const plain = new Canvas(72, 72);
      panel(S, new Rng('v'), 24, 24, false);
      panel(plain, new Rng('v'), 24, 24, false);
      paintPanel(S, new Rng(v + i), 24, 24, false, v);
      let changed = 0;
      for (let y = 0; y < 72; y++) {
        for (let x = 0; x < 72; x++) {
          if (x < 24 || x >= 48 || y < 24 || y >= 48) assert.equal(S.get(x, y)[3], 0, `${v}: pinta fuera en ${x},${y}`);
          else if (key(S.get(x, y)) !== key(plain.get(x, y))) changed++;
        }
      }
      assert.ok(changed >= 20, `${v}: apenas cambia (${changed} píxeles)`);
    }
  }
});

test('estilo a8c: el suelo sigue verde, oscuro y sin ruido de píxeles, y las paredes son más oscuras', () => {
  for (const id of ['servidores', 'cpd-cruz', 'portatiles-exposicion', 'tienda-informatica']) {
    const { room, art } = painted(id);
    const sum = [0, 0, 0];
    let lum = 0;
    let n = 0;
    let lonely = 0;
    for (let r = 3; r < room.rows - 1; r++) {
      for (let c = 1; c < room.cols - 1; c++) {
        if (room.tiles[r * room.cols + c] === 1 || room.outside?.[r * room.cols + c]) continue;
        for (let y = r * 24 + 3; y < r * 24 + 21; y++) {
          for (let x = c * 24 + 3; x < c * 24 + 21; x++) {
            const p = art.canvas.get(x, y);
            for (let k = 0; k < 3; k++) sum[k]! += p[k]!;
            lum += luminance(p);
            n++;
            const me = key(p);
            if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => key(art.canvas.get(x + dx!, y + dy!)) !== me)) lonely++;
          }
        }
      }
    }
    const { h } = hueSat([sum[0]! / n, sum[1]! / n, sum[2]! / n, 255]);
    if (id !== 'tienda-informatica') assert.ok(h > 130 && h < 185, `${id}: tono ${h.toFixed(0)}`);
    assert.ok(lum / n > 0.03 && lum / n < 0.075, `${id}: luminancia ${(lum / n).toFixed(3)}`);
    assert.ok(lonely / n < 0.05, `${id}: ${((lonely / n) * 100).toFixed(1)} % de píxeles sueltos`);
  }
  const W = new Canvas(24, 24);
  wallTop(W, new Rng('m'), 0, 0);
  let wall = 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) wall += luminance(W.get(x, y));
  assert.ok(wall / 576 < luminance(MATERIALS.tecnico[3]!) * 0.7, 'la pared es más oscura que el suelo');
});

test('estilo a8c: cada pantalla enseña algo distinto y cabe en su marco', () => {
  const seen = new Set<string>();
  for (const kind of SCREENS) {
    for (const [w, h] of [[7, 5], [8, 4], [15, 10]] as const) {
      const S = new Canvas(w + 4, h + 4);
      screen(S, new Rng('s'), 2, 2, w, h, kind);
      let all = '';
      for (let y = 0; y < h + 4; y++) {
        for (let x = 0; x < w + 4; x++) {
          const inside = x >= 2 && x < w + 2 && y >= 2 && y < h + 2;
          assert.equal(S.get(x, y)[3], inside ? 255 : 0, `${kind} ${w}×${h}: ${x},${y}`);
          all += key(S.get(x, y)) + ';';
        }
      }
      seen.add(all);
    }
  }
  assert.equal(seen.size, SCREENS.length * 3);
});

test('estilo a8c: la pared de pantallas solo pinta en su sitio, está llena y deja libre la puerta', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
    const S = new Canvas(480, 48);
    backWall(S, new Rng(seed), 24, 456, [216, 264]);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 480; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 456 && y >= 8 && y < 47 ? 255 : 0, `${seed}: ${x},${y}`);
    let full = 0;
    for (let x = 24; x < 456; x++) if ([18, 20, 22].some((y) => luminance(S.get(x, y)) > 0.02)) full++;
    assert.ok(full / 432 > 0.65, `${seed}: ${Math.round((full / 432) * 100)} % de la balda de arriba`);
  }
});

test('estilo a8c: el armario de servidores no se sale de su casilla y lleva tinta en los lados abiertos', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      rackUnit(S, new Rng('r' + bits), 24, 24, o);
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) assert.equal(S.get(x, y)[3], x >= 24 && x < 48 && y >= 24 && y < 48 ? 255 : 0, `${JSON.stringify(o)} ${x},${y}`);
      for (let k = 25; k < 47; k++) {
        if (o.left) assert.equal(key(S.get(24, k)), key(INK));
        if (o.right) assert.equal(key(S.get(47, k)), key(INK));
        if (o.up) assert.equal(key(S.get(k, 24)), key(INK));
        if (o.front) assert.equal(key(S.get(k, 47)), key(INK));
      }
      assert.ok(luminance(S.get(28, 28)) > luminance(MATERIALS.tecnico[3]!) * 1.2, 'la tapa destaca del suelo');
    }
  }
});
