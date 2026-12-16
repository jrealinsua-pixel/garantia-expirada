// M14c (a8b): the warehouse's back wall (pipe, lamps, pallet rack) and the free-standing shelving
// in the new style (src/art/almacen-estanterias.ts, used by src/art/room.ts for level 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas } from '../src/art/canvas.ts';
import { MATERIALS, luminance, type Material } from '../src/art/paleta.ts';
import { LOOSE, PLANKS, RACK_BACK, backRack, shelfUnit, tubeLamp } from '../src/art/almacen-estanterias.ts';
import { paintRoom } from '../src/art/room.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';

const key = (c: readonly number[]): string => c.join(',');
const rack = (seed: string, lamps: number[] = [96, 288]): Canvas => {
  const S = new Canvas(384, 48);
  backRack(S, new Rng(seed), 24, 360, lamps);
  return S;
};

test('estilo a8b: los electrodomésticos sueltos caben en la balda de arriba y casi todos en la de abajo', () => {
  for (const it of LOOSE) {
    const w = it.art[0]!.length;
    assert.ok(it.art.every((r) => r.length === w), `${it.name}: filas de distinto ancho`);
    assert.ok(it.art.length <= PLANKS[0]!.room, `${it.name}: no cabe`);
    for (const m of it.ramps) assert.ok(MATERIALS[m as Material], `${it.name}: material ${m}`);
  }
  assert.ok(LOOSE.filter((it) => it.art.length <= PLANKS[1]!.room).length >= 4);
});

test('estilo a8b: la estantería del fondo solo pinta entre los muros y debajo del techo, y está surtida', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const S = rack(seed);
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 384; x++) {
        // The uprights' feet stick out one pixel on each side.
        const inside = x >= 23 && x <= 360 && y >= 8 && y < 47;
        assert.equal(S.get(x, y)[3], inside && (x > 23 && x < 360 || S.get(x, y)[3] === 255) ? 255 : 0, `${seed}: ${x},${y}`);
      }
    }
    // Something on most of each plank, two pixels above it.
    for (const { y } of PLANKS) {
      let full = 0;
      for (let x = 24; x < 360; x++) if (luminance(S.get(x, y - 2)) > luminance(RACK_BACK) * 1.5) full++;
      assert.ok(full / 336 > 0.6 && full / 336 < 0.99, `${seed}: balda ${y} al ${Math.round((full / 336) * 100)} %`);
    }
  }
});

test('estilo a8b: el género es decorado: más apagado que las balas y más oscuro lejos de las lámparas', () => {
  let near = 0;
  let far = 0;
  let nn = 0;
  let nf = 0;
  const bright = luminance(MATERIALS.amarillo[1]!);
  for (let i = 0; i < 30; i++) {
    const S = rack('luz' + i, [60]);
    for (let y = 12; y < 40; y++) {
      for (let x = 24; x < 360; x++) {
        const l = luminance(S.get(x, y));
        if (x < 90) (near += l), nn++;
        else if (x > 150) (far += l), nf++;
      }
    }
    let hot = 0;
    for (let y = 8; y < 47; y++) for (let x = 24; x < 360; x++) if (luminance(S.get(x, y)) > bright) hot++;
    assert.ok(hot / (39 * 336) < 0.03, `${hot} píxeles tan vivos como una bala`);
  }
  assert.ok(far / nf < (near / nn) * 0.9, `lejos ${(far / nf).toFixed(3)}, cerca ${(near / nn).toFixed(3)}`);
});

test('estilo a8b: la estantería exenta no se sale de su casilla, lleva tinta en los lados abiertos y género delante', () => {
  for (const front of [false, true]) {
    for (let bits = 0; bits < 8; bits++) {
      const o = { front, up: !!(bits & 1), left: !!(bits & 2), right: !!(bits & 4) };
      const S = new Canvas(72, 72);
      shelfUnit(S, new Rng('u' + bits), 24, 24, o);
      const ink = key([20, 15, 32, 255]);
      for (let y = 0; y < 72; y++) {
        for (let x = 0; x < 72; x++) {
          const inside = x >= 24 && x < 48 && y >= 24 && y < 48;
          assert.equal(S.get(x, y)[3], inside ? 255 : 0, `${JSON.stringify(o)} en ${x},${y}`);
        }
      }
      for (let k = 25; k < 47; k++) {
        if (o.left) assert.equal(key(S.get(24, k)), ink);
        if (o.right) assert.equal(key(S.get(47, k)), ink);
        if (o.up) assert.equal(key(S.get(k, 24)), ink);
        if (o.front) assert.equal(key(S.get(k, 47)), ink);
      }
      // The top is lighter than the floor plates: it reads as something standing on them.
      assert.ok(luminance(S.get(28, 28)) > luminance(MATERIALS.suelo[3]!) * 1.3);
    }
  }
});

test('estilo a8b: en la sala, las lámparas encendidas cuelgan delante del género y cada sala sale siempre igual', () => {
  const L = new Canvas(44, 12);
  tubeLamp(L, 0, 8);
  const room = buildRoom(ROOMS['carga-descarga']!);
  const a = paintRoom({ ...room, level: 1 }, 'x');
  const b = paintRoom({ ...room, level: 1 }, 'x');
  for (let y = 0; y < 48; y++) for (let x = 0; x < a.canvas.w; x++) assert.equal(key(a.canvas.get(x, y)), key(b.canvas.get(x, y)));
  const north = a.doors.find((d) => d.dir === 'N');
  for (const l of a.lamps) {
    if (north && Math.abs(north.x + north.w / 2 - l.x) < 60) continue;
    assert.equal(key(a.canvas.get(l.x + 10, 10)), key(L.get(32, 10)), `lámpara en ${l.x}`);
  }
  // Another seed, other goods.
  const c = paintRoom({ ...room, level: 1 }, 'y');
  let diff = 0;
  for (let y = 12; y < 40; y++) for (let x = 24; x < a.canvas.w - 24; x++) if (key(a.canvas.get(x, y)) !== key(c.canvas.get(x, y))) diff++;
  assert.ok(diff > 500);
});
