// M14c (a11c): la letra grande suavizada, la Q y el logotipo de la portada.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBigFontAtlas, buildFontAtlas, epx, FONT_CHARS, FONT_H, GLYPHS, glyphMask, smooth, type Mask } from '../src/art/font.ts';
import { makeLogo } from '../src/art/logo.ts';
import { HUD_W } from '../src/render/hud.ts';
import { TITLE } from '../src/data/texts.ts';

const parse = (...rows: string[]): Mask => rows.map((r) => [...r].map((c) => c === '#'));
const show = (m: Mask): string[] => m.map((r) => r.map((p) => (p ? '#' : '.')).join(''));

test('el suavizado respeta las rectas y redondea las esquinas', () => {
  assert.deepEqual(show(epx(parse('...', '###', '...'))), ['......', '......', '######', '######', '......', '......'], 'un trazo recto no cambia');
  const corner = show(epx(parse('....', '.##.', '.##.', '....')));
  assert.equal(corner[2], '...##...', 'la esquina de un cuadrado pierde su punta');
  // A diagonal joins up instead of touching by the corners.
  const diag = epx(parse('#..', '.#.', '..#'));
  assert.ok(diag[1]![2] || diag[2]![1], 'la diagonal se une');
});

test('la letra grande mide justo el doble, así que las maquetaciones no cambian', () => {
  const small = buildFontAtlas();
  const big = buildBigFontAtlas();
  assert.equal(big.canvas.h, small.canvas.h * 2);
  for (const ch of FONT_CHARS) {
    const a = small.cells.get(ch)!;
    const b = big.cells.get(ch)!;
    assert.equal(b.w, a.w * 2, `«${ch}» no mide el doble`);
    assert.equal(b.x, a.x * 2);
  }
});

test('no hay dos letras iguales, ni de cerca la O y la Q, ni en pequeño ni en grande', () => {
  for (const draw of [(m: Mask): Mask => m, smooth]) {
    const seen = new Map<string, string>();
    for (const [ch, g] of GLYPHS) {
      const k = show(draw(glyphMask(g))).join('/');
      assert.ok(!seen.has(k), `«${ch}» y «${seen.get(k)}» son iguales`);
      seen.set(k, ch);
    }
  }
  // The pairs that get confused keep some distance in the big face.
  const ink = (c: string): string => show(smooth(glyphMask(GLYPHS.get(c)!))).join('');
  for (const [a, b] of ['DO', 'UV', 'OQ', 'ÜU', 'ÑN', '5S'].map((x) => [...x])) {
    const [p, q] = [ink(a!), ink(b!)];
    let n = 0;
    for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) n++;
    assert.ok(n >= 4, `«${a}» y «${b}» se distinguen en ${n} px`);
  }
  const rows = (c: string): string[] => GLYPHS.get(c)!.rows;
  assert.ok(rows('Q')[FONT_H - 1]!.includes('#') && !rows('O')[FONT_H - 1]!.includes('#'), 'la Q lleva el rabo por debajo de la línea');
});

test('el logotipo cabe en la portada, entero y con su última letra descolgada', () => {
  const l = makeLogo(TITLE);
  assert.ok(l.w <= HUD_W - 40 && l.h <= 60, `${l.w} × ${l.h}`);
  // Nothing touches the border: no letter is cut off.
  for (let x = 0; x < l.w; x++) assert.ok(l.get(x, 0)[3] === 0 && l.get(x, l.h - 1)[3] === 0, `cortado en x = ${x}`);
  for (let y = 0; y < l.h; y++) assert.ok(l.get(0, y)[3] === 0 && l.get(l.w - 1, y)[3] === 0, `cortado en y = ${y}`);
  // The other A (the one before the D) stands straight; the last does not look like it.
  const gold = (x0: number, x1: number): number => {
    let low = 0;
    for (let y = 0; y < l.h; y++) for (let x = x0; x < x1; x++) if (l.get(x, y)[0] > 240 && l.get(x, y)[1] > 170) low = Math.max(low, y);
    return low;
  };
  assert.ok(gold(l.w - 26, l.w) > gold(0, l.w - 34), 'la última cuelga más abajo');
});
