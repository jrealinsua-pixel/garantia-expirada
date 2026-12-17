import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ringCanvas, ringed, ringRadius } from '../src/render/aros.ts';
import { DEFAULT_SETTINGS, parseSettings } from '../src/render/settings.ts';

test('el aro es blanco por dentro, oscuro por fuera, cerrado y hueco', () => {
  for (const r of [5, 8, 14]) {
    const cv = ringCanvas(r);
    const side = r * 2 + 3;
    const look = (x: number, y: number): string => {
      const [R, , , A] = cv.get(x, y);
      return !A ? 'nada' : R > 200 ? 'claro' : 'oscuro';
    };
    // Spreading from the middle, it is stopped all round by white, and never gets to the dark edge.
    const seen = new Set<number>();
    const todo = [[r + 1, r + 1]];
    const wall = new Set<string>();
    while (todo.length) {
      const [x, y] = todo.pop()! as [number, number];
      assert.ok(x >= 0 && y >= 0 && x < side && y < side, `radio ${r}: abierto`);
      if (seen.has(y * side + x)) continue;
      const what = look(x, y);
      if (what !== 'nada') {
        wall.add(what);
        continue;
      }
      seen.add(y * side + x);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    assert.deepEqual([...wall], ['claro'], `radio ${r}`);
    assert.ok(seen.size > r * r * 2.4, 'hueco');
    assert.equal(look(r + 1, 0), 'oscuro');
  }
});

test('solo las balas enemigas llevan aro, con aire alrededor del dibujo', () => {
  assert.ok(ringed({ owner: 'enemy' }));
  assert.ok(!ringed({ owner: 'player' }));
  for (const size of [8, 10, 16, 24]) assert.ok(ringRadius(size) > size / 2 + 1);
  assert.ok(ringRadius(200) < 40);
});

test('la opción viene apagada y se guarda', () => {
  assert.equal(DEFAULT_SETTINGS.rings, false);
  assert.equal(parseSettings('{"rings":true}').rings, true);
  assert.equal(parseSettings('{"rings":"sí"}').rings, false);
});
