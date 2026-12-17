// M14c (a9b): the things that stand in the way of a fight, in the new style
// (tools/sprites/props-nuevo.ts, tools/sprites/estanteria.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { MATERIALS, hueSat } from '../src/art/paleta.ts';
import { legibility } from '../src/art/pintor.ts';
import { PROPS } from '../src/data/props.ts';
import { allSheets } from '../tools/sprites/build.ts';

const sheets = allSheets();
const frames = (key: string): Canvas[] => {
  const s = sheets[key]!;
  return Array.from({ length: s.canvas.w / s.frameW }, (_, f) => {
    const cv = new Canvas(s.frameW, s.frameH);
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) cv.put(x, y, s.canvas.get(f * s.frameW + x, y));
    return cv;
  });
};
const LEVELS = [1, 2, 3, 4, 5, 6] as const;
const key = (id: string, n: number): string => (n === 1 ? id : `${id}-${n}`);
const opaque = (cv: Canvas): Array<{ x: number; y: number; c: RGBA }> => cv.p.flatMap((r, y) => r.map((c, x) => ({ x, y, c }))).filter((p) => p.c[3] === 255);
const FLOOR: Record<number, RGBA> = {
  1: MATERIALS.suelo[2]!, 2: MATERIALS.tecnico[2]!, 3: MATERIALS.ciruela[2]!, 4: MATERIALS.moqueta[2]!, 5: MATERIALS.linoleo[2]!, 6: MATERIALS.baldosa[2]!,
};

test('estilo a9b: lo que explota es rojo y lleva la etiqueta amarilla, en las seis plantas; las cajas y los carros, no', () => {
  const share = (cv: Canvas, from: number, to: number): number => {
    const px = opaque(cv);
    return px.filter((p) => {
      const { h, s, l } = hueSat(p.c);
      const inside = from <= to ? h >= from && h <= to : h >= from || h <= to;
      return inside && s > 0.45 && l > 0.2;
    }).length / px.length;
  };
  for (const n of LEVELS) {
    const drum = frames(key('barril', n))[0]!;
    assert.ok(share(drum, 330, 16) > 0.2, `barril de la planta ${n}: ${share(drum, 330, 16).toFixed(2)} de rojo`);
    assert.ok(share(drum, 35, 52) > 0.06, `barril de la planta ${n}: ${share(drum, 35, 52).toFixed(2)} de amarillo`);
    for (const id of ['caja', 'carrito']) {
      for (const cv of frames(key(id, n))) assert.ok(share(cv, 330, 16) < 0.18, `${id} de la planta ${n} parece explosivo`);
    }
  }
});

test('estilo a9b: el dibujo cubre su caja de choque y pisa el suelo', () => {
  for (const n of LEVELS) {
    for (const id of ['caja', 'barril', 'carrito', 'mesa']) {
      const { box } = PROPS[id]!;
      const s = sheets[key(id, n)]!;
      const px = opaque(frames(key(id, n))[0]!);
      const xs = px.map((p) => p.x - s.frameW / 2);
      const ys = px.map((p) => p.y - s.frameH);
      assert.equal(Math.max(...ys), -1, `${key(id, n)}: no toca el suelo`);
      assert.ok(Math.min(...ys) <= box.y, `${key(id, n)}: más bajo que su caja`);
      assert.ok(Math.min(...xs) <= box.x + 1 && Math.max(...xs) + 1 >= box.x + box.w - 1, `${key(id, n)}: más estrecho que su caja`);
      assert.ok(Math.min(...xs) >= box.x - 4 && Math.max(...xs) + 1 <= box.x + box.w + 4, `${key(id, n)}: las balas pasarían por encima del dibujo`);
    }
  }
});

test('estilo a9b: se leen sobre el suelo de su planta', () => {
  for (const n of LEVELS) {
    for (const id of ['caja', 'barril', 'carrito', 'mesa']) {
      for (const [f, cv] of frames(key(id, n)).entries()) {
        const l = legibility(cv, FLOOR[n]!);
        assert.ok(l.darkEdge >= 0.8, `${key(id, n)} ${f}: borde oscuro ${l.darkEdge.toFixed(2)}`);
        assert.ok(l.edgeContrast >= 1.6, `${key(id, n)} ${f}: contraste ${l.edgeContrast.toFixed(2)}`);
        assert.ok(l.melts <= 0.45, `${key(id, n)} ${f}: se funde ${l.melts.toFixed(2)}`);
      }
    }
  }
});

test('estilo a9b: a medio romper, otro dibujo: bidón y garrafa agujereados, mesas astilladas hacia sus cuatro lados; y en fila, sin repetirse', () => {
  for (const n of LEVELS) {
    const [whole, shot] = frames(key('barril', n));
    assert.notDeepEqual(whole!.p, shot!.p, `barril ${n}`);
    const t = frames(key('mesa', n));
    assert.equal(t.length, 10);
    assert.notDeepEqual(t[0]!.p, t[5]!.p, `mesa ${n}: las dos de pie son iguales`);
    const boxes = frames(key('caja', n));
    assert.equal(new Set(boxes.map((b) => JSON.stringify(b.p))).size, 3, `caja ${n}: repetida`);
    for (let i = 1; i < 5; i++) {
      const diff = t[i]!.p.flat().filter((c, j) => c.join() !== t[i + 5]!.p.flat()[j]!.join()).length;
      assert.ok(diff > 20, `mesa ${n}, postura ${i}: solo cambian ${diff} píxeles`);
    }
  }
  assert.equal(frames('garrafa').length, 2);
  assert.equal(frames('estanteria').length, 2);
  // The game uses them: the tables' second half and the leaking frame.
  const src = readFileSync('src/render/GameScene.ts', 'utf8');
  assert.match(src, /const TABLE_BATTERED = 5;/);
  assert.match(src, /LEAKS: ReadonlySet<string> = new Set\(\['barril', 'garrafa'\]\)/);
});

test('estilo a9b: las cajas fuertes se distinguen de lo que explota y entre sí, y abiertas enseñan el oro', () => {
  const violet = (cv: Canvas): number => opaque(cv).filter((p) => hueSat(p.c).h > 250 && hueSat(p.c).h < 290 && hueSat(p.c).s > 0.3).length / opaque(cv).length;
  const gold = (cv: Canvas): number => opaque(cv).filter((p) => p.y < 18 && hueSat(p.c).h > 35 && hueSat(p.c).h < 58 && hueSat(p.c).s > 0.5).length;
  const red = (cv: Canvas): number => opaque(cv).filter((p) => (hueSat(p.c).h > 330 || hueSat(p.c).h < 16) && hueSat(p.c).s > 0.45).length / opaque(cv).length;
  for (const id of ['cofre', 'cofre-premium']) {
    const [shut, open] = frames(id);
    assert.ok(gold(open!) > gold(shut!) + 40, `${id}: abierta tiene que brillar`);
    assert.ok(red(shut!) < 0.12, `${id}: parece explosiva`);
    const ys = opaque(shut!).map((p) => p.y);
    assert.equal(Math.max(...ys), sheets[id]!.frameH - 1, `${id}: pisa el suelo`);
  }
  const [rare, plain] = [violet(frames('cofre-premium')[0]!), violet(frames('cofre')[0]!)];
  assert.ok(rare > plain + 0.2, `la premium, violeta: ${rare.toFixed(2)} y ${plain.toFixed(2)}`);
});
