import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrowPixels, EDGE_INSET, edgeMarks, type EdgeEnemy } from '../src/render/bordes.ts';

const VIEW = { x: 100, y: 50, w: 480, h: 270 };
const en = (x: number, y: number, state = 'walk'): EdgeEnemy => ({ x, y, state, mid: 0 });
const MIDX = 340;
const MIDY = 185;

test('quien carga el ataque fuera de la pantalla se señala en el borde, en su dirección', () => {
  const at = (x: number, y: number): unknown => edgeMarks([en(x, y, 'warn')], VIEW)[0];
  assert.deepEqual(at(700, MIDY), { x: 480 - EDGE_INSET, y: 135, dir: 0, hot: true });
  assert.deepEqual(at(MIDX, 400), { x: 240, y: 270 - EDGE_INSET, dir: 2, hot: true });
  assert.deepEqual(at(20, MIDY), { x: EDGE_INSET, y: 135, dir: 4, hot: true });
  assert.deepEqual(at(MIDX, 10), { x: 240, y: EDGE_INSET, dir: 6, hot: true });
  assert.deepEqual(at(700, 400), { x: 480 - EDGE_INSET, y: 270 - EDGE_INSET, dir: 1, hot: true });
  // In the picture, or half in it, no.
  assert.equal(at(MIDX, MIDY), undefined);
  assert.equal(at(VIEW.x - 3, MIDY), undefined);
});

test('a los tranquilos solo se les señala cuando quedan pocos; a los que no están, nunca', () => {
  const far = [en(700, 100), en(700, 200), en(700, 300)];
  assert.deepEqual(edgeMarks(far, VIEW).map((m) => m.hot), [false, false, false]);
  assert.deepEqual(edgeMarks([...far, en(MIDX, MIDY)], VIEW), []);
  for (const state of ['gone', 'lurk', 'dying']) assert.deepEqual(edgeMarks([en(700, 100, state)], VIEW), [], state);
  // One hiding does not count among the ones left, either.
  assert.equal(edgeMarks([...far, en(MIDX, MIDY, 'lurk')], VIEW).length, 3);
});

test('dos flechas no se pisan, y gana la del que va a atacar', () => {
  const marks = edgeMarks([en(700, 200), en(720, 203, 'warn')], VIEW);
  assert.equal(marks.length, 1);
  assert.equal(marks[0]!.hot, true);
});

test('las flechas no se meten debajo del marcador', () => {
  const hud = [{ x: 3, y: 3, w: 60, h: 28 }, { x: 400, y: 240, w: 77, h: 27 }];
  for (const [x, y] of [[0, 0], [0, 60], [110, 0], [700, 400], [560, 400], [700, 310]] as const) {
    const [m] = edgeMarks([en(x, y, 'warn')], VIEW, hud);
    assert.ok(m, `${x},${y}`);
    for (const b of hud) assert.ok(m.x <= b.x - 4 || m.x >= b.x + b.w + 4 || m.y <= b.y - 4 || m.y >= b.y + b.h + 4, `${x},${y}: ${JSON.stringify(m)}`);
    assert.ok(m.x >= EDGE_INSET && m.x <= 480 - EDGE_INSET && m.y >= EDGE_INSET && m.y <= 270 - EDGE_INSET);
  }
});

test('las ocho flechas son la misma girada: miran a donde dicen', () => {
  for (let dir = 0; dir < 8; dir++) {
    const a = (dir * Math.PI) / 4;
    for (const r of [3, 4]) {
      const px = arrowPixels(dir, r);
      // Wide at the back, its tip in front.
      const along = px.map((p) => p.x * Math.cos(a) + p.y * Math.sin(a));
      assert.ok(Math.max(...along) >= r - 0.01, `${dir}: punta`);
      assert.ok(Math.min(...along) > -r - 0.01, `${dir}: cola`);
      assert.ok(px.every((p) => Math.abs(p.x) <= r && Math.abs(p.y) <= r), `${dir}`);
    }
  }
});
