// M14c (a9b): the things that stand in the way of a fight, in the new style (docs/ESTILO_ARTE.md,
// «Los trastos que se usan»): the box, the drum and the trolley of each floor, the tables (standing,
// tipped four ways, and the same five shot to pieces), the Regleta and the Garrafa.
//
// Two rules hold them together. One, what blows up is red with a yellow label, on every floor.
// Two, seen from above and the front: the top face is the lightest, the front in mid tones, and the
// edge between them catches the light. The boxes they collide with (src/data/props.ts) do not change.
import type { Canvas } from '../../src/art/canvas.ts';
import { MATERIALS, SHINE, toneAt, type Material, type Ramp6 } from '../../src/art/paleta.ts';
import { Paint, lightAt, norm } from '../../src/art/pintor.ts';
import { pixels } from './armas-nuevo.ts';

type Level = 1 | 2 | 3 | 4 | 5 | 6;
type Key = Record<string, readonly [Material, number]>;

export const BOX_W = 24;
export const BOX_H = 28;
export const DRUM_W = 18;
export const DRUM_H = 28;
export const CART_W = 28;
export const CART_H = 28;
export const TABLE_W = 28;
export const TABLE_H = 32;

/** Letters every drawing shares: capitals steel, small letters dark rubber, `k` near-ink, `w` white. */
const KEY: Key = {
  A: ['acero', 0], B: ['acero', 1], C: ['acero', 2], D: ['acero', 3], E: ['acero', 4], F: ['acero', 5], G: ['acero', 6],
  a: ['goma', 0], b: ['goma', 1], c: ['goma', 2], d: ['goma', 3], e: ['goma', 4], k: ['goma', 5],
  w: ['abs', 0], v: ['abs', 1], u: ['abs', 2],
  y: ['amarillo', 1], Y: ['amarillo', 2], z: ['amarillo', 3],
  r: ['rojo', 1], R: ['rojo', 2], q: ['rojo', 3], Q: ['rojo', 4],
  g: ['verde', 1], h: ['verde', 2], H: ['verde', 3],
  i: ['azul', 1], I: ['azul', 2], J: ['azul', 3], K: ['azul', 4],
};
const art = (p: Paint, x: number, y: number, rows: readonly string[], more: Key = {}): void => pixels(p, x, y, rows, { ...KEY, ...more });

/** A box: its top face `d` deep, the lit lip, and its front `h` high (tone `f`, lit at the left, in shade at the right and the foot). */
export function block(p: Paint, x: number, y: number, w: number, d: number, h: number, m: Material, f = 2, top = f - 1): void {
  p.rect(x, y, w, d, m, top);
  for (let i = 0; i < w; i++) p.px(x + i, y + d, m, Math.max(0, top - 1));
  p.px(x + w - 1, y + d, m, f);
  for (let j = 1; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const t = f + (i === 0 ? -1 : 0) + (i >= w - 2 ? 1 : 0) + (j === h - 1 ? 1 : 0);
      p.px(x + i, y + d + j, m, t);
    }
  }
}

/** How far a row drops in the middle of an upright cylinder seen a little from above. */
const sag = (i: number, w: number, curve: number): number => {
  const nx = ((i + 0.5) / w) * 2 - 1;
  return Math.round(curve * Math.sqrt(Math.max(0, 1 - nx * nx)));
};

/** An upright cylinder: shaded by columns, its foot curved; `y` is the row of its rim at the sides. */
export function can(p: Paint, x: number, y: number, w: number, h: number, m: Material, curve = 3, bias = 0): void {
  const R = MATERIALS[m] as Ramp6;
  for (let i = 0; i < w; i++) {
    const nx = ((i + 0.5) / w) * 2 - 1;
    const { light } = lightAt(norm([nx, -0.12, Math.sqrt(Math.max(0.02, 1 - nx * nx))]), bias);
    for (let j = 0; j < h + sag(i, w, curve); j++) p.px(x + i, y + j, m, toneAt(R, light, 0, 0, 0));
  }
}

/** A hoop round a can: a lit row and its shadow below, following the curve. */
function hoop(p: Paint, x: number, y: number, w: number, m: Material, lit: number, shade: number, curve = 3): void {
  for (let i = 0; i < w; i++) {
    const s = y + sag(i, w, curve);
    const right = i > w * 0.65 ? 1 : 0;
    p.px(x + i, s, m, lit + right);
    p.px(x + i, s + 1, m, Math.min(MATERIALS[m].length - 1, shade + right));
  }
}

/** The lid of a can: an ellipse with a lit rim. */
function lid(p: Paint, x: number, y: number, w: number, curve: number, m: Material, rim: number, inside: number): void {
  for (let i = 0; i < w; i++) {
    const s = sag(i, w, curve);
    for (let j = -s; j <= s; j++) {
      const edge = i === 0 || i === w - 1 || Math.abs(j) === s;
      p.px(x + i, y + j, m, edge ? (j < 0 ? rim + 1 : rim) : inside);
    }
  }
}

/** A wheel on its side: rubber, a steel hub. */
function wheel(p: Paint, cx: number, cy: number, r = 2): void {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.8) p.px(cx + x, cy + y, 'goma', x + y < -1 ? 2 : x + y > 1 ? 5 : 4);
  p.px(cx, cy, 'acero', 2);
}

const line = (p: Paint, x0: number, y0: number, x1: number, y1: number, m: Material, tone: number): void => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) p.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, m, tone);
};

/** The yellow label of what blows up, 8 × 7: a flame (or a bolt) in a warning diamond is too fine at this size, so it is a square with a fat black sign. */
const WARNING: Record<'flame' | 'bolt' | 'lines', readonly string[]> = {
  flame: ['yyykyyyy', 'yykkyyYY', 'yykkkkYY', 'ykkkkkkY', 'ykkyykkY', 'yykyykYY', 'zzzzzzzz'],
  bolt: ['yyyyyyyy', 'yyyykkYY', 'yyykkyYY', 'yykkkkYY', 'yyykkyYY', 'yykkyyYY', 'zzzzzzzz'],
  lines: ['yyyyyyyy', 'ykkkkkkY', 'yyyyyyYY', 'ykkkkyYY', 'yyyyyyYY', 'ykkkkkYY', 'zzzzzzzz'],
};

// ---------------------------------------------------------------------------------------------
// The box of each floor. Three of each (`v`), because they come in rows.

/** Planta 1: a returned box, taped up more times than it was opened, «este lado arriba» the wrong way up. */
function makeCaja(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  block(p, 1, 2, 22, 9, 16, 'carton');
  // The flaps: the seam, and a corner that will not stay down.
  p.rect(1, 6, 22, 1, 'carton', 3);
  p.rect(1, 5, 22, 1, 'carton', 0);
  art(p, 17, 1, ['.111', '1112', '2223'], { 1: ['carton', 0], 2: ['carton', 1], 3: ['carton', 4] });
  // Tape over the top and down the front, and a second go at it, crooked.
  p.rect(9, 2, 5, 9, 'crema', 1);
  p.rect(9, 2, 1, 9, 'crema', 0);
  p.rect(13, 2, 1, 9, 'crema', 2);
  p.rect(9, 11, 5, 6, 'crema', 3);
  p.rect(9, 11, 5, 1, 'crema', 1);
  p.rect(9, 6, 5, 1, 'crema', 4);
  art(p, 9, 17, ['3.3.3'], { 3: ['crema', 3] });
  art(p, 2, 3, ['1112....', '11111222', '22211111', '....2222'], { 1: ['crema', 1], 2: ['crema', 2] });
  if (v === 1) {
    // This one, «frágil»: the red band all round and the broken glass.
    p.rect(1, 13, 22, 4, 'rojo', 3);
    p.rect(1, 13, 22, 1, 'rojo', 2);
    art(p, 4, 14, ['w.w.ww.w..w', 'ww.www..ww.'], {});
    art(p, 15, 19, ['4.4.4', '44.44', '.444.', '..4..', '.444.'], { 4: ['carton', 4] });
    art(p, 1, 23, ['3', '33', '4443', '444444'], { 3: ['carton', 3], 4: ['carton', 4] });
    return p;
  }
  if (v === 2) {
    // And this one, open: a battery the size of a nail in a box the size of an oven, and the foam.
    p.rect(2, 3, 20, 7, 'carton', 5);
    p.rect(2, 3, 20, 1, 'carton', 4);
    art(p, 2, 5, ['.vv..v......vv..v...', 'vwuvwwv.vv.vwwvvwv.v', 'wuvwwuvwwuvwuvwwuvww', 'uvwuuvwuvvwuvwuuvwuv', 'vuuwvuuvuuvuuwvuuvuu'], {});
    art(p, 13, 5, ['gg.', 'ghL', 'HH.'], { L: ['laton', 0] });
    art(p, 1, 10, ['1111111111111111111111', '2222222222222222222223'], { 1: ['carton', 0], 2: ['carton', 1], 3: ['carton', 2] });
  }
  // The return sticker: red, a white arrow going back where it came from.
  art(p, 14, 14, ['rrrrrrrq', 'rRwRRRRq', 'rwwwwwRq', 'rRwRRRwq', 'rRRRRRwq', 'rRwwwwRq', 'qqqqqqqq']);
  // Two arrows that say «up», pointing at the floor.
  art(p, 2, 14, ['.4...4.', '.4...4.', '444.444', '.4...4.', '.......', '4444444'], { 4: ['carton', 4] });
  // A dented corner and a damp stain along the foot.
  art(p, 1, 23, ['3', '33', '4443', '444444'], { 3: ['carton', 3], 4: ['carton', 4] });
  return p;
}

/** Planta 2: a dead CRT monitor with a crack, and the sticky note that nobody read. */
function makeMonitor(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  // The hump of the tube behind, the front casing, the foot.
  block(p, 4, 1, 16, 7, 4, 'beige', 3, 2);
  for (let i = 0; i < 5; i++) p.rect(6 + i * 3, 3, 1, 4, 'beige', 4);
  block(p, 1, 7, 22, 2, 16, 'beige');
  p.rect(6, 24, 12, 2, 'beige', 4);
  p.rect(5, 26, 14, 1, 'beige', 5);
  // The glass: rounded corners, the reflection of the fluorescent, the crack.
  for (let y = 11; y <= 20; y++) {
    for (let x = 3; x <= 18; x++) {
      const corner = (x === 3 || x === 18) && (y === 11 || y === 20);
      if (corner) continue;
      const edge = x === 3 || y === 11;
      p.px(x, y, 'pantalla', edge ? 5 : x + y < 18 ? 3 : 4);
    }
  }
  art(p, 5, 12, ['1222', '22..', '2...'], { 1: ['pantalla', 0], 2: ['pantalla', 1] });
  if (v === 0) art(p, 10, 12, ['....1', '...1.', '.11..', '..211', '..1..', '.1...'], { 1: ['vidrio', 2], 2: ['vidrio', 0] });
  else if (v === 1) {
    // Still on, for whoever wants to read it: an error, and its code.
    p.rect(4, 12, 14, 8, 'azul', 5);
    art(p, 5, 13, ['iii.ii..', '........', 'iiiii.iii.ii', 'ii.iiii.i', '........', 'iii.i'], {});
  } else {
    // Somebody finally did it: a hole, and the dark inside.
    art(p, 8, 12, ['..1..1..', '.1kk1k1.', '1kkkkkk1', '.kkkkkk.', '1kkkkk1.', '..1kk1..', '.1..1...'], { 1: ['vidrio', 2], k: ['quemada', 3] });
  }
  // Brand plate, knobs and a light that is off.
  p.rect(3, 22, 5, 1, 'beige', 4);
  for (const x of [12, 14]) p.px(x, 22, 'beige', 4);
  p.px(20, 12, 'goma', 4);
  // The note: «no tocar», it must have said.
  if (v !== 1) art(p, v ? 2 : 16, v ? 17 : 16, ['yyyyyy', 'ykkkYY', 'yyyyYY', 'ykkYYz', 'yyYYz.']);
  return p;
}

/** Planta 3: a dolls' house with the works still going on: nobody lives there, somebody looks out. */
function makeDollhouse(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  const roof: Material = v === 1 ? 'turquesa' : 'violeta';
  // Walls.
  block(p, 2, 12, 20, 0, 15, v === 1 ? 'crema' : 'cartulina');
  // The roof: rows of scalloped tiles that widen towards the eaves.
  for (let j = 0; j < 12; j++) {
    const half = 6 + Math.floor((j * 6) / 11);
    for (let x = 12 - half; x < 12 + half; x++) {
      const scallop = j % 3 === 2 && (x + (Math.floor(j / 3) % 2) * 2) % 4 === 0;
      const t = j === 0 ? 0 : j % 3 === 2 ? (scallop ? 2 : 4) : x < 12 - half + 2 ? 1 : x > 10 + half - 2 ? 3 : 2;
      p.px(x, 2 + j, roof, t);
    }
  }
  p.rect(1, 14, 22, 1, roof, 5);
  p.rect(2, 15, 20, 1, v === 1 ? 'crema' : 'cartulina', 4);
  // The chimney.
  art(p, 15, 1, ['0112', '2223', '1223', '1223', '2234'], { 0: ['carton', 0], 1: ['carton', 1], 2: ['carton', 2], 3: ['carton', 3], 4: ['carton', 4] });
  // Windows: cream frames, pale glass; behind the right one, two eyes.
  for (const x of [3, 15]) art(p, x, 17, ['wwwwww', 'w12w2u', 'w22w3u', 'uuuuuu'], { 1: ['vidrio', 1], 2: ['vidrio', 2], 3: ['vidrio', 3] });
  if (v !== 1) art(p, v ? 4 : 16, 18, ['4n4n', '4444'], { 4: ['vidrio', 6], n: ['crema', 0] });
  // The door, and the builders' tape right across.
  art(p, 9, 18, ['.2233.', '223334', '223334', '223334', '2233y4', '223334', '223334', '223334', '223334'], { 2: ['haya', 3], 3: ['haya', 4], 4: ['haya', 5] });
  if (v === 1) {
    // Or the sign of the estate agent, with its price slashed.
    art(p, 15, 21, ['yyyyyy', 'ykkkkY', 'yrrrrY', 'zzzzzz', '..C...', '..C...'], {});
    return p;
  }
  for (let i = 0; i < 20; i++) {
    const y = 25 - Math.floor(i / 5);
    p.px(2 + i, y, Math.floor(i / 2) % 2 ? 'goma' : 'amarillo', Math.floor(i / 2) % 2 ? 5 : 1);
    p.px(2 + i, y - 1, Math.floor((i + 1) / 2) % 2 ? 'goma' : 'amarillo', Math.floor((i + 1) / 2) % 2 ? 5 : 2);
  }
  return p;
}

/** Planta 4: a filing cabinet whose middle drawer has not closed since the last audit. */
function makeFiling(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  block(p, 2, 3, 20, 6, 18, 'fieltro');
  // On top, a folder somebody left «for a minute», under its coffee ring.
  if (v === 0) art(p, 5, 3, ['1111111..', '12222222.', '122333222', '222322222'], { 1: ['carton', 0], 2: ['carton', 1], 3: ['carton', 3] });
  // (Or a cactus, the only one in the department that gets watered; or a pile of «urgente».)
  if (v === 1) art(p, 13, 0, ['..1..', '.123.', '11231', '.123.', '4555.', '.56..'], { 1: ['verde', 2], 2: ['verde', 3], 3: ['verde', 4], 4: ['teca', 0], 5: ['teca', 2], 6: ['teca', 4] });
  if (v === 2) art(p, 4, 0, ['.wwwwwwwww', 'wwrrrrwwwu', 'uuuuuuuuu.', '.wwwwwwwww', 'wwwwwwwwwu', 'uuuuuuuuu.'], {});
  // Drawers: the top and bottom ones shut.
  for (const y of [11, 22]) {
    p.rect(4, y, 16, 4, 'fieltro', 1);
    p.rect(4, y + 3, 16, 1, 'fieltro', 4);
    p.rect(19, y, 1, 4, 'fieltro', 3);
    art(p, 9, y + 1, ['wwwwAB', '....EE']);
  }
  if (v === 2) {
    // All shut, and the key snapped off in the lock.
    p.rect(4, 16, 16, 5, 'fieltro', 1);
    p.rect(4, 20, 16, 1, 'fieltro', 4);
    art(p, 9, 17, ['wwwwAB', '....EE']);
    art(p, 17, 12, ['L', 'l'], { L: ['laton', 0], l: ['laton', 2] });
    return p;
  }
  // The middle one sticks out, its papers on their way out too.
  p.rect(3, 16, 18, 1, 'fieltro', 5);
  art(p, 5, 13, ['..ww...u..vv..', '.wwwv.wvu.vwv.', 'wwvwvwwvuwvwwu'], {});
  block(p, 3, 15, 18, 1, 6, 'fieltro', 1, 1);
  p.rect(3, 21, 18, 1, 'fieltro', 5);
  art(p, 9, 17, ['wwwwAB', 'urru.E']);
  // «Activo n.º 00412».
  art(p, 18, 24, ['yy', 'zz']);
  return p;
}

/** Planta 5: two moulded chairs on their beam, bolted to the floor in case somebody got comfortable. */
export function makeChairs(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  // Feet and beam.
  for (const x of [4, 18]) {
    p.rect(x, 21, 2, 5, 'acero', 4);
    p.px(x, 21, 'acero', 2);
    p.rect(x - 2, 26, 6, 1, 'acero', 3);
    p.px(x - 2, 26, 'acero', 1);
  }
  p.rect(1, 20, 22, 2, 'acero', 2);
  p.rect(1, 20, 22, 1, 'acero', 1);
  // Shells: the back curves in, the seat dips (lit at its front lip).
  const SEAT = ['.2111111.', '211111122', '21kkkkk23', '211111123', '212222223', '212222223', '222222233', '223333334', '344444445', '111111112', '011111112', '122222223', '122222223',
    '233333334', '.4444445.'];
  const T: Key = Object.fromEntries([0, 1, 2, 3, 4, 5].map((t) => [String(t), ['haya', t] as const]));
  art(p, 1, 5, SEAT, { ...T, k: ['haya', 5] });
  art(p, 13, 5, SEAT, { ...T, k: ['haya', 5] });
  // The little table between them, with the number somebody gave up on.
  p.rect(10, 18, 3, 3, 'acero', 3);
  p.rect(10, 18, 3, 1, 'acero', 1);
  art(p, 10, 16, ['ww', 'wr']);
  // A crack in one; chewing gum on the other.
  if (v === 0) {
    art(p, 4, 9, ['4..', '.4.', '.44', '..4'], { 4: ['haya', 5] });
    art(p, 18, 15, ['12', '22'], { 1: ['rosa', 1], 2: ['rosa', 3] });
  } else if (v === 1) {
    // Today's paper, from some other today.
    art(p, 13, 13, ['.wwwwwwv', 'wDDwDDwv', 'wwwwwwwv', 'wDDDwDwu', 'wwwwwwuu'], {});
  } else {
    // «Asiento reservado»: for nobody, with two turns of tape.
    for (let i = 0; i < 9; i++) for (const k of [0, 1]) p.px(1 + i, 8 + k * 5 + Math.floor(i / 3), Math.floor(i / 2) % 2 ? 'goma' : 'amarillo', Math.floor(i / 2) % 2 ? 4 : 1 + k);
  }
  return p;
}

/** Planta 6: two stacking crates of parts that will be «como nuevas», the top one overflowing. */
function makeParts(v: number): Paint {
  const p = new Paint(BOX_W, BOX_H);
  block(p, 1, 13, 22, 3, 11, 'fieltro', 2, 1);
  for (let x = 4; x < 21; x += 4) {
    p.rect(x, 18, 1, 7, 'fieltro', 4);
    p.rect(x + 1, 18, 1, 7, 'fieltro', 1);
  }
  // The top crate, put down in a hurry.
  p.rect(2, 5, 19, 4, 'fieltro', 5);
  block(p, 2, 8, 19, 0, 9, 'fieltro', 2, 1);
  p.rect(2, 4, 19, 1, 'fieltro', 2);
  p.rect(2, 5, 1, 4, 'fieltro', 2);
  p.rect(20, 5, 1, 4, 'fieltro', 4);
  for (let x = 5; x < 19; x += 4) {
    p.rect(x, 10, 1, 5, 'fieltro', 3);
    p.rect(x + 1, 10, 1, 5, 'fieltro', 1);
  }
  p.rect(9, 10, 5, 2, 'fieltro', 6);
  // In it: a motor with its copper showing, a fan, a coil of red cable.
  if (v === 1) {
    // Hands: rubber gloves of other appliances, waiting for an owner.
    art(p, 3, 1, ['.11.11..', '11211231', '12222233', '.222233.', '.233333.', '..2333..'], { 1: ['rosa', 1], 2: ['rosa', 2], 3: ['rosa', 4] });
    art(p, 12, 2, ['1.11.1..', '12212231', '.222233.', '.223333.', '..2333..'], { 1: ['amarillo', 1], 2: ['amarillo', 2], 3: ['amarillo', 3] });
  } else if (v === 2) {
    // Plugs and their cables, cut off «para que no se vuelva a conectar».
    art(p, 3, 1, ['.L.L....bb.', '.bbbb..b..c', 'bcccd.b.bc.', '.cdd.b.c..c', '..d.bc..cc.', '..bb.......'], { L: ['laton', 0] });
    art(p, 13, 2, ['.vv...', 'v..uL.', 'v.vuuL', '.vuuu.', '..uu..'], { L: ['laton', 1] });
  } else art(p, 3, 1, ['.ABBCD..', 'ABBBCDE.', 'AoOoODEC', 'BoOoODE.', 'BCCCDDE.', '.CDDEE..'], { o: ['oxido', 0], O: ['oxido', 1] });
  if (v === 0) {
    art(p, 11, 2, ['..bb...', '.bdcb..', 'bcAdcb.', '.bcdb..', '..bb...'], {});
    art(p, 15, 3, ['.rRq.', 'r..Rq', 'R.r.q', '.Rqq.'], {});
  }
  // The green label, on before anybody looked.
  art(p, 13, 18, ['gggggggg', 'ghhhhwhH', 'gwhhwhhH', 'ghwwhhhH', 'ghhwhhhH', 'HHHHHHHH']);
  return p;
}

// ---------------------------------------------------------------------------------------------
// What blows up: red, with the yellow label. Frame 0 whole, frame 1 shot and leaking.

/** Planta 1: the drum of used oil. */
function makeOilDrum(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  can(p, 2, 5, 14, 19, 'rojo');
  hoop(p, 2, 10, 14, 'rojo', 1, 4);
  hoop(p, 2, 19, 14, 'rojo', 1, 4);
  lid(p, 2, 5, 14, 3, 'rojo', 1, 3);
  // The bung, and the oil round it that says it was filled in a hurry.
  art(p, 9, 3, ['BC.', 'CE4', '344'], { 3: ['quemada', 3], 4: ['quemada', 4] });
  art(p, 5, 13, WARNING.flame);
  for (const [x, y, n] of [[13, 8, 5], [12, 8, 3]] as const) p.rect(x, y, 1, n, 'quemada', 4);
  return p;
}

/** Planta 2: the battery of a UPS, swollen. It is still «under observation», since March. */
function makeSwollenBattery(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  // A block whose sides bulge: the lid no longer fits.
  for (let j = 0; j < 21; j++) {
    const half = 6 + Math.min(2, Math.round(2.6 * Math.sin(((j + 1) / 22) * Math.PI)));
    for (let i = -half; i < half; i++) {
      const nx = (i + 0.5) / half;
      const { light } = lightAt(norm([nx * 0.75, ((j - 8) / 20) * 0.9, 0.75]), 0.02);
      p.px(9 + i, 6 + j, 'rojo', toneAt(MATERIALS.rojo as Ramp6, light, 0, 0, 0));
    }
  }
  p.rect(3, 26, 12, 1, 'rojo', 4);
  // The lid, lifted at one side, and its two terminals.
  art(p, 2, 3, ['...........1..', '.....111112222', '111122222222..', '22222222333333', '444444444444..'], { 1: ['goma', 1], 2: ['goma', 2], 3: ['goma', 3], 4: ['goma', 5] });
  art(p, 4, 1, ['AB', 'CD', 'RQ'], {});
  art(p, 11, 1, ['AB', 'CD', 'JK'], {});
  // Acid crust under the gap.
  art(p, 3, 8, ['01.0', '1.1.', '..1.'], { 0: ['cian', 0], 1: ['cian', 1] });
  // The display (it says nothing good) and the label.
  art(p, 5, 11, ['eeeeeeee', 'ererrree', 'eeeeeeee']);
  art(p, 5, 16, WARNING.bolt);
  return p;
}

/** Planta 3: a helium tank, with two balloons from a party nobody came to. */
function makeHelium(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  // Strings first, then the balloons (one half down).
  line(p, 5, 7, 8, 11, 'acero', 2);
  line(p, 13, 9, 10, 11, 'acero', 2);
  p.ellipsoid(4.5, 4.2, 3.4, 3.8, 'azul', { dither: 0, spec: true });
  p.px(4, 8, 'azul', 4);
  p.ellipsoid(13.2, 6, 3.2, 3.1, 'fucsia', { dither: 0, spec: true });
  p.px(13, 9, 'fucsia', 4);
  // The tank: a round shoulder, the valve in its collar.
  p.ellipsoid(9, 15, 6, 4.6, 'rojo', { dither: 0 });
  can(p, 3, 15, 12, 10, 'rojo', 2);
  art(p, 7, 9, ['.BC.', 'ACDE', 'LlmE'], { L: ['laton', 0], l: ['laton', 1], m: ['laton', 2] });
  art(p, 5, 16, WARNING.lines);
  hoop(p, 3, 23, 12, 'abs', 1, 3, 2);
  return p;
}

/** Planta 4: the coffee urn of the meeting room, on since 2009. */
function makeUrn(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  // Three feet, the red body, the steel lid with its knob.
  for (const x of [3, 8, 13]) p.rect(x, 25, 2, 2, 'goma', 4);
  can(p, 2, 8, 14, 15, 'rojo');
  hoop(p, 2, 8, 14, 'acero', 1, 4);
  for (let i = 0; i < 14; i++) p.px(2 + i, 22 + sag(i, 14, 3), 'acero', i < 5 ? 1 : i < 10 ? 2 : 4);
  p.ellipsoid(9, 8, 6.6, 4.4, 'acero', { dither: 0 });
  art(p, 7, 2, ['bbcd', 'cdde']);
  // The level glass: coffee, all the way up.
  art(p, 4, 13, ['A', '2', '3', '3', '4', 'D'], { 2: ['tostada', 3], 3: ['tostada', 4], 4: ['tostada', 5] });
  art(p, 6, 13, WARNING.lines.map((r) => r.slice(0, 7)));
  // The tap, dripping.
  art(p, 13, 18, ['bb.', 'CBE', '.DE'], {});
  p.px(15, 22, 'tostada', 4);
  p.px(15, 24, 'tostada', 3);
  return p;
}

/** Planta 5: the complaints box, with so many inside that it hums. */
function makeComplaints(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  // Its post.
  p.rect(7, 20, 4, 5, 'acero', 4);
  p.rect(7, 20, 1, 5, 'acero', 2);
  art(p, 4, 25, ['.BCCCCDE..', 'DDDDDDEEEF']);
  // Sheets sticking out of the top, then the box.
  art(p, 4, 1, ['.ww....w..', 'wwv..wwwv.', 'wuwv.wuuv.', 'wwwvwwwwvw', 'wuuvwuuwvw'], {});
  block(p, 2, 5, 14, 3, 13, 'rojo');
  p.rect(4, 6, 10, 1, 'goma', 5);
  art(p, 5, 4, ['wwv.', 'wuv.'], {});
  art(p, 10, 4, ['wwv', 'wuv'], {});
  art(p, 5, 10, WARNING.lines);
  // The padlock nobody has the key to.
  art(p, 8, 17, ['.BB.', 'LllM', 'LkmM'], { L: ['laton', 0], l: ['laton', 1], m: ['laton', 1], M: ['laton', 2] });
  return p;
}

/** Planta 6: a drum of grease that has been used, changed and used again. */
function makeGrease(): Paint {
  const p = new Paint(DRUM_W, DRUM_H);
  can(p, 2, 5, 14, 19, 'rojo', 3, -0.16);
  hoop(p, 2, 9, 14, 'rojo', 2, 5);
  hoop(p, 2, 20, 14, 'rojo', 2, 5);
  // The open top, full to the brim, and the brush left inside.
  lid(p, 2, 5, 14, 3, 'rojo', 1, 3);
  for (let i = 1; i < 13; i++) for (let j = -sag(i, 14, 2); j <= sag(i, 14, 2); j++) p.px(2 + i, 5 + j, 'quemada', j < 0 ? 3 : 4);
  art(p, 5, 4, ['11', '.2'], { 1: ['quemada', 1], 2: ['quemada', 2] });
  art(p, 10, 0, ['...1', '..12', '..2.', '.12.', 'EF..', 'FF..'], { 1: ['haya', 2], 2: ['haya', 3] });
  art(p, 5, 13, WARNING.flame);
  // Grease down the side, over the label and all.
  for (const [x, y, n] of [[4, 7, 9], [3, 7, 5], [12, 8, 6], [13, 8, 11]] as const) p.rect(x, y, 1, n, 'quemada', x === 4 || x === 12 ? 3 : 4);
  p.px(4, 8, 'quemada', 1);
  art(p, 2, 8, ['R'], { R: ['oxido', 1] });
  art(p, 10, 21, ['RR', '.R'], { R: ['oxido', 2] });
  return p;
}

/** The same drum, hit: three holes with bright torn rims, and what it had inside running out. */
function leaking(p: Paint, juice: Material, tone: number): Paint {
  const holes: ReadonlyArray<readonly [number, number, number]> = [[4, 12, 6], [12, 10, 9], [9, 21, 4]];
  for (const [x, y, n] of holes) {
    if (!p.filled(x, y)) continue;
    art(p, x, y, ['ke', 'kk']);
    p.px(x - 1, y, 'acero', 1);
    p.px(x, y - 1, 'acero', 2);
    for (let j = 0; j < n; j++) if (p.filled(x, y + 2 + j)) p.px(x, y + 2 + j, juice, tone + (j === n - 1 ? -1 : 0));
  }
  return p;
}

// ---------------------------------------------------------------------------------------------
// The trolley of each floor: low, bullets go over it.

/** Planta 1: a shopping trolley without its coin, and one wheel that wants to go elsewhere. */
function makeTrolley(): Paint {
  const p = new Paint(CART_W, CART_H);
  // Chassis and wheels (the back one, twisted).
  line(p, 6, 14, 9, 23, 'acero', 4);
  line(p, 9, 22, 23, 22, 'acero', 3);
  line(p, 23, 18, 23, 23, 'acero', 4);
  wheel(p, 9, 24);
  art(p, 21, 22, ['.bc.', 'bcde', 'cCde', 'cdek', '.ek.']);
  // The inside of the basket, the things in it, then its near side in wire.
  for (let y = 7; y <= 18; y++) p.rect(5 + Math.floor((y - 7) / 5), y, 21 - Math.floor((y - 7) / 5), 1, 'acero', 6);
  p.rect(6, 6, 20, 1, 'acero', 3);
  art(p, 8, 3, ['.1112.', '112223', '122223', '122223', '122223', '233334', '233334', '233334', '233334', '333344'], { 1: ['menta', 0], 2: ['menta', 2], 3: ['menta', 3], 4: ['menta', 4] });
  art(p, 14, 6, ['00111', '11212', '22222', '22r22', '22222', '22222', '33333'], { 0: ['carton', 0], 1: ['carton', 1], 2: ['carton', 2], 3: ['carton', 3] });
  art(p, 19, 4, ['..II..', '.iIIJ.', 'iIIJJK', 'IIcJKK', 'IIIJKK', 'JJJKKK', 'JJKKKK'], {});
  for (let y = 10; y <= 18; y++) {
    const x0 = 4 + Math.floor((y - 10) / 4);
    for (let x = x0; x <= 26 - Math.floor((y - 10) / 6); x++) {
      const wire = y === 10 || y === 18 || y === 14 || (x - 4) % 4 === 0;
      if (wire) p.px(x, y, 'acero', y === 10 ? 0 : y === 18 ? 3 : (x - 4) % 4 === 0 ? 1 : 2);
    }
  }
  p.rect(4, 11, 23, 1, 'acero', 3);
  // The handle: red plastic, with the empty coin slot.
  line(p, 2, 5, 4, 10, 'acero', 2);
  art(p, 0, 3, ['.rrrr', 'rRRRq', '.qqqQ']);
  art(p, 2, 6, ['yy', 'kY', 'zz']);
  return p;
}

/** Planta 2: an office chair that has held three heads of department and a stuffing of yellow foam. */
function makeChair(): Paint {
  const p = new Paint(CART_W, CART_H);
  const T: Key = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((t) => [String(t), ['fieltro', Math.max(0, t - 1)] as const]));
  // Star base, castors, gas lift.
  art(p, 5, 20, ['.......BD.......', '.....bbcddd.....', '..bbbccdddddee..', 'bbccccdddddeeeee'], {});
  for (const x of [5, 13, 21]) wheel(p, x, 25, 1);
  p.rect(12, 17, 3, 4, 'acero', 2);
  p.rect(12, 17, 1, 4, 'acero', 0);
  p.rect(14, 17, 1, 4, 'acero', 4);
  // The back, padded: lit along its top edge.
  art(p, 4, 1, [
    '..11111..',
    '.1122223.',
    '112222233',
    '122222334',
    '122222334',
    '122322334',
    '122yY2334',
    '123Yz3334',
    '122333344',
    '122222344',
    '122223345',
    '.22233345',
    '.23333445',
    '..444455.',
  ], T);
  // Armrest and the seat.
  art(p, 12, 9, ['abbbbbbc.', '.cddddde.', '......d..', '......d..', '......e..']);
  art(p, 7, 13, ['..1111111111111..', '.111222222222223.', '11222222222222334', '22222222222233345', '.4444444444445556'], T);
  return p;
}

/** Planta 3: a rocking horse with half its mane, smiling because it was painted that way. */
function makeHorse(): Paint {
  const p = new Paint(CART_W, CART_H);
  // Rockers: a curved runner, a brace.
  for (let x = 1; x < 27; x++) {
    const y = 25 - Math.round(((x - 13.5) / 12.5) ** 2 * 5);
    p.px(x, y, 'rojo', x < 10 ? 2 : 3);
    p.px(x, y + 1, 'rojo', 4);
  }
  // Legs, the far pair darker.
  for (const [x, t] of [[9, 4], [18, 4], [6, 2], [20, 2]] as const) {
    p.rect(x, 16, 3, 8, 'haya', t);
    p.rect(x, 16, 1, 8, 'haya', t - 1);
    p.rect(x, 22, 3, 2, 'goma', t === 2 ? 3 : 4);
  }
  // Body and neck, turned in one piece of beech.
  p.ellipsoid(14, 14.5, 9, 4.6, 'haya', { dither: 0 });
  art(p, 18, 5, ['..11222', '.112223', '1122233', '1122233', '122233.', '122233.', '22233..'], { 1: ['haya', 0], 2: ['haya', 1], 3: ['haya', 2] });
  // The head, looking right, with its painted eye and smile.
  art(p, 20, 2, ['.1.1...', '1112...', '1112222', '11k2223', '122222n', '2222nnn', '.333333'], { 1: ['haya', 0], 2: ['haya', 1], 3: ['haya', 3], n: ['haya', 4] });
  // Mane and tail: what is left of the wool.
  art(p, 17, 3, ['..r', '.rR', 'rRq', '.R.', 'rR.', '...', 'Rq.', '.q.'], {});
  art(p, 2, 11, ['.rR.', 'rRqq', 'Rq..', 'q.q.', '.q..'], {});
  // Saddle, girth and the handle through the head.
  art(p, 10, 9, ['.iiiiii.', 'iIIIIIIJ', 'IIIIIIJJ', '.JJyJJK.', '...K....', '...K....', '...K....', '...K....'], {});
  art(p, 18, 8, ['BBBC'], {});
  // The price it never fetched.
  art(p, 22, 11, ['.k', 'ww', 'wr', 'uu'], {});
  return p;
}

/** One leaf: a pointed oval from (x, y) to its tip, lit on the half that looks up, the rib dark. */
function leaf(p: Paint, x: number, y: number, tipX: number, tipY: number, wide: number, tone: number): void {
  const len = Math.hypot(tipX - x, tipY - y);
  const [ux, uy] = [(tipX - x) / len, (tipY - y) / len];
  for (let py = 0; py < p.cv.h; py++) {
    for (let px = 0; px < p.cv.w; px++) {
      const along = ((px - x) * ux + (py - y) * uy) / len;
      const side = (py - y) * ux - (px - x) * uy;
      if (along < 0 || along > 1) continue;
      const half = wide * Math.sin(Math.PI * Math.min(1, along ** 0.8)) ** 0.8;
      if (Math.abs(side) > half) continue;
      const up = side * Math.sign(ux || 1) < 0;
      p.px(px, py, 'verde', Math.abs(side) < 0.5 && along < 0.85 ? tone + 1 : up ? tone - 1 : tone);
    }
  }
}

/** Planta 4: a plastic plant. It is the only one on the floor that has not asked for leave. */
function makePlant(): Paint {
  const p = new Paint(CART_W, CART_H);
  for (const [tx, ty, w, t] of [[1, 15, 2.6, 4], [26, 15, 2.6, 4], [7, 1, 2.6, 4], [21, 1, 2.6, 4], [2, 8, 3, 3], [25, 8, 3, 3], [14, 0, 3, 3], [5, 12, 2.6, 2], [23, 13, 2.6, 2]] as const) {
    leaf(p, 14, 17, tx, ty, w, t);
  }
  // Dust on the top leaves.
  for (const [x, y] of [[14, 3], [13, 6], [6, 9], [8, 11], [21, 9], [22, 12], [5, 12]] as const) if (p.filled(x, y)) p.px(x, y, 'abs', 2);
  // The pot: a tapering can with its rim, the soil (polystyrene) and the price still on.
  for (let j = 0; j < 9; j++) can(p, 8 + Math.floor(j / 4), 17 + j, 12 - 2 * Math.floor(j / 4), 1, 'teca', 0);
  can(p, 7, 16, 14, 2, 'teca', 0, 0.12);
  p.rect(8, 15, 12, 1, 'quemada', 3);
  art(p, 15, 20, ['ww', 'wr']);
  p.rect(10, 26, 8, 1, 'teca', 5);
  return p;
}

/** Planta 5: the mop bucket and the sign. The floor is dry; the sign has been there since the opening. */
function makeMop(): Paint {
  const p = new Paint(CART_W, CART_H);
  // The mop: the pole leaning back, its grey strands over the wringer.
  line(p, 2, 1, 7, 13, 'haya', 1);
  line(p, 3, 1, 8, 13, 'haya', 3);
  // The bucket, on castors.
  for (const x of [4, 12]) wheel(p, x, 25, 1);
  block(p, 2, 13, 12, 4, 8, 'azul', 3, 4);
  p.rect(3, 14, 10, 3, 'maquinaria', 4);
  art(p, 4, 14, ['3..33', '.33..'], { 3: ['maquinaria', 2] });
  art(p, 4, 10, ['.wvwvw..', 'wvuwvuw.', 'vuwvuvwu', 'uvuvuuvu', '.u.uu.u.'], {});
  art(p, 2, 19, ['i', 'i', 'i'], {});
  art(p, 5, 20, ['wwwww', 'wIIIw', 'wwwww'], {});
  // The sign: an A of yellow plastic, the figure on its way down.
  for (let j = 0; j < 20; j++) {
    const half = 2 + Math.floor((j * 4.4) / 19);
    for (let i = -half; i <= half; i++) p.px(20 + i, 6 + j, 'amarillo', i === -half ? 1 : i > half - 2 ? 3 : 2);
  }
  p.rect(18, 6, 5, 1, 'amarillo', 0);
  p.rect(19, 7, 3, 1, 'goma', 4);
  art(p, 17, 10, ['..kk...', '..kk.k.', '.kkkk..', 'k.kk...', '..kkk..', '.k...kk', 'k......'], {});
  p.rect(16, 21, 9, 1, 'rojo', 3);
  p.rect(16, 23, 6, 1, 'goma', 4);
  return p;
}

/** Planta 6: a pallet jack under a pallet that nobody remembers ordering. */
function makeJack(): Paint {
  const p = new Paint(CART_W, CART_H);
  // The pallet: deck boards from above, the near side with its blocks, the forks in the gaps.
  for (let i = 0; i < 4; i++) {
    p.rect(8, 11 + i * 3, 19, 2, 'haya', 2);
    p.rect(8, 11 + i * 3, 19, 1, 'haya', 1);
    p.rect(8, 13 + i * 3, 19, 1, 'haya', 5);
    for (const x of [10, 17, 25]) p.px(x, 11 + i * 3, 'haya', 4);
  }
  art(p, 19, 14, ['4....', '.44..', '...4.'], { 4: ['haya', 4] });
  p.rect(8, 22, 19, 4, 'haya', 6);
  p.rect(8, 22, 19, 1, 'haya', 3);
  for (const x of [8, 16, 24]) {
    p.rect(x, 23, 3, 3, 'haya', 3);
    p.rect(x, 23, 1, 3, 'haya', 2);
  }
  for (const x of [11, 19]) {
    p.rect(x, 24, 5, 2, 'azul', 3);
    p.rect(x, 24, 5, 1, 'azul', 1);
  }
  // A strap left on, and the green label.
  p.rect(13, 11, 2, 12, 'goma', 4);
  art(p, 18, 17, ['ggggg', 'ghwhH', 'HHHHH']);
  // The pump, its wheel, and the handle up with its lever.
  block(p, 1, 14, 7, 2, 9, 'azul');
  art(p, 2, 18, ['ABCDE', 'CDDEE']);
  wheel(p, 4, 25, 1);
  line(p, 3, 14, 3, 5, 'azul', 2);
  line(p, 4, 14, 4, 5, 'azul', 4);
  art(p, 0, 1, ['.abbbbc.', 'ab....cd', 'bc....de', '.cddddd.', '..IJK...'], {});
  p.px(6, 4, 'rojo', 1);
  return p;
}

const BOXES: Record<Level, (v: number) => Paint> = { 1: makeCaja, 2: makeMonitor, 3: makeDollhouse, 4: makeFiling, 5: makeChairs, 6: makeParts };
const DRUMS: Record<Level, readonly [() => Paint, Material, number]> = {
  1: [makeOilDrum, 'quemada', 4],
  2: [makeSwollenBattery, 'cian', 2],
  3: [makeHelium, 'vidrio', 2],
  4: [makeUrn, 'tostada', 5],
  5: [makeComplaints, 'abs', 1],
  6: [makeGrease, 'quemada', 3],
};
const CARTS: Record<Level, () => Paint> = { 1: makeTrolley, 2: makeChair, 3: makeHorse, 4: makePlant, 5: makeMop, 6: makeJack };

/** Three different ones per floor: GameScene picks by the tile it stands on. */
export const makeBoxFrames = (n: Level): Canvas[] => [0, 1, 2].map((v) => BOXES[n](v).outline());
export const makeDrumFrames = (n: Level): Canvas[] => {
  const [draw, juice, tone] = DRUMS[n];
  return [draw().outline(), leaking(draw(), juice, tone).outline()];
};
export const makeCart = (n: Level): Canvas => CARTS[n]().outline();

// ---------------------------------------------------------------------------------------------
// Tables. Frames: standing, tipped north, south, east and west; standing with other things on it,
// and the four tipped ones shot to pieces.

interface TableLook {
  top: Material;
  /** Tone of the top seen from above. */
  tone: number;
  under: Material;
  underTone: number;
  leg: Material;
  legTone: number;
  /** What is on it (x, y from the top's own corner: 22 × 11), a bit of it may stand up. */
  dress: (p: Paint, x: number, y: number) => void;
  /** Another way to find it (frame 5: standing, it never gets shot to pieces). */
  other: (p: Paint, x: number, y: number) => void;
  /** The tag, 5 × 3. */
  tag: readonly string[];
}

const TABLES: Record<Level, TableLook> = {
  // The bargains: odd socks, a box with no lid, and the sign that takes another ten per cent off.
  1: {
    top: 'carton', tone: 1, under: 'carton', underTone: 3, leg: 'acero', legTone: 2,
    dress: (p, x, y) => {
      art(p, x + 1, y - 2, ['..1111..', '.122223.', '1kkkkk23', '1iIkrR23', '22222233', '33333334'], { 1: ['crema', 1], 2: ['crema', 2], 3: ['crema', 3], 4: ['crema', 4] });
      art(p, x + 12, y + 4, ['ww.....', 'rrR....', 'wwvvR..', '.rrRqq.', '..uuuu.'], {});
      art(p, x + 14, y - 4, ['rrrrrr', 'rwRRwq', 'rRRwRq', 'rRwRRq', 'rwRRwq', 'qqqqqq', '..CD..'], {});
    },
    other: (p, x, y) => {
      art(p, x + 1, y - 3, ['..222...', '.2...2..', '1111111.', '12222234', '1rrrrr34',
        '12222234', '.333334.'], { 1: ['menta', 1], 2: ['menta', 2], 3: ['menta', 3], 4: ['menta', 4], r: ['menta', 0] });
      art(p, x + 12, y + 1, ['iiiJ.....', 'IIIIJ.ww.', 'JJJJJwwvu', '.....vvuu'], {});
      art(p, x + 10, y + 7, ['.wwwwww', 'wrrwrru', 'uuuuuu.'], {});
    },
    tag: ['rrrrq', 'rwwwq', 'qqqqq'],
  },
  // A demo laptop chained to the table, and the card that says it is not for sale either.
  2: {
    top: 'beige', tone: 1, under: 'beige', underTone: 3, leg: 'acero', legTone: 2,
    dress: (p, x, y) => {
      art(p, x + 2, y - 5, ['bbbbbbbbbb', 'b22222222d', 'b23333332d', 'b23222222d', 'b23322222d', 'b22222222d', 'deeeeeeeee'], { 2: ['verde', 5], 3: ['verde', 1] });
      art(p, x + 1, y + 2, ['bbbbbbbbbbbc', 'bkckckckckkd', 'bckckckckckd', 'ddddeeeedddd'], {});
      art(p, x + 13, y + 5, ['D.D...', '.D.DD.', '.....D'], {});
      art(p, x + 16, y + 1, ['wwww', 'wrrv', 'wvvv', 'uuuu'], {});
    },
    other: (p, x, y) => {
      art(p, x + 2, y - 4, ['bbbbbbbbbb', 'bkkkkkkkkd', 'bk2kkkkkkd', 'bkk2kk2kkd', 'bkkk22kkkd', 'bkkkkkkkkd', 'deeeeeeeee', '...bccd...', '..bbccdd..'], { 2: ['vidrio', 2] });
      art(p, x + 14, y + 2, ['.www..', 'wwwvu.', 'wDwvu.', 'wvvuu.', '.uuu..'], {});
      art(p, x + 3, y + 8, ['ddd.ddd.ddd'], {});
    },
    tag: ['iiiiJ', 'iwwwJ', 'JJJJJ'],
  },
  // The children's corner: a drawing of a family and their warranty, and three crayons of eleven.
  3: {
    top: 'amarillo', tone: 1, under: 'amarillo', underTone: 3, leg: 'rojo', legTone: 2,
    dress: (p, x, y) => {
      art(p, x + 2, y + 1, ['wwwwwwwwv', 'wywwrrwhv', 'wwirrrrhv', 'wwiwrrwhv', 'whhhhhhhv', 'vvvvvvvvu'], {});
      art(p, x + 13, y + 2, ['iiIw...', '.......', '..rrRw.', '.......', 'ghHw...'], {});
      art(p, x + 16, y - 1, ['.12.', '1223', '2233', '2334'], { 1: ['violeta', 1], 2: ['violeta', 2], 3: ['violeta', 3], 4: ['violeta', 4] });
    },
    other: (p, x, y) => {
      art(p, x + 2, y - 3, ['..rR..', '..Rq..', '.iIyY.', '.IJYz.', 'ghrRiI', 'hHRqIJ', 'HHqqJJ'], {});
      art(p, x + 10, y + 3, ['rR..iI', 'Rq..IJ'], {});
      art(p, x + 16, y + 1, ['.www.', 'wkwkw', 'wwrww', '.wvu.'], {});
    },
    tag: ['11112', '1www2', '22222'],
  },
  // An office desk: the report, the mug, and the stapler that everybody knows whose it is.
  4: {
    top: 'abs', tone: 2, under: 'abs', underTone: 4, leg: 'goma', legTone: 3,
    dress: (p, x, y) => {
      art(p, x + 1, y + 1, ['.wwwwwwww', 'wwwwwwwwu', 'wDDDDDwwu', 'wwwwwwwwu', 'wDDDwrRwu', 'wwwwwwwwu', 'uuuuuuuu.'], {});
      art(p, x + 13, y - 1, ['.2332.', '123321', 'iIIIJ1', 'iIIIJJ', 'iIIIJ.', '.JJJ..'], { 1: ['azul', 1], 2: ['azul', 0], 3: ['tostada', 5] });
      art(p, x + 12, y + 6, ['rrrrrr..', 'qqqqqqq.', 'DDDDDDDE'], {});
    },
    other: (p, x, y) => {
      art(p, x + 1, y - 4, ['bbbbbbbbbbb', 'bJJJJJJJJJd', 'bJiiiJJJJJd', 'bJJJJJJJJJd', 'bJiiiiiJJJd', 'bJJJJJJJJJd', 'deeeeeeeeee', '....bcd....', '..bbbccdd..'], {});
      art(p, x + 2, y + 7, ['vvvvvvvvv', 'uDuDuDuDu'], {});
      art(p, x + 15, y + 1, ['yyyy', 'ykkY', 'yyYY', 'kkyY', 'yYYz'], {});
    },
    tag: ['yyyyY', 'ykkkY', 'zzzzz'],
  },
  // The waiting room: magazines from another government and a plastic cup with a tooth mark.
  5: {
    top: 'haya', tone: 1, under: 'haya', underTone: 4, leg: 'acero', legTone: 2,
    dress: (p, x, y) => {
      art(p, x + 2, y, ['..222222.', '.2www2223', '.22222223', '.22112223', 'iiiiii223', 'iwwwiJ223', 'iiniiJ33.', 'inniiJ...', 'JJJJJJ...'], { 1: ['piel', 1], 2: ['fucsia',
        3], 3: ['fucsia', 5], n: ['piel', 1] });
      art(p, x + 13, y - 2, ['.ww.', 'wvvu', 'wwvu', 'wwvu', '.wu.'], {});
      art(p, x + 14, y + 5, ['wwwwwv', 'whhhwv', 'wwwwwv', 'uuuuuu'], {});
    },
    other: (p, x, y) => {
      art(p, x + 3, y - 4, ['...1..1.', '.1.11.1.', '.11213..', '..1223..', '.wwwwv..', '.wiiwv..', '.wwwvu..', '..wvu...'], { 1: ['verde', 2], 2: ['verde', 3], 3: ['verde', 4] });
      art(p, x + 12, y + 2, ['.wwwwwwwv', 'wwDDDDwvu', 'wDDDDwwvu', 'wwwwwwwu.', 'uuuuuuu..'], {});
    },
    tag: ['iiiiJ', 'iwwwJ', 'JJJJJ'],
  },
  // The bench: a vice, and a toaster opened up, still warm. Don't look.
  6: {
    top: 'teca', tone: 1, under: 'teca', underTone: 4, leg: 'nave', legTone: 1,
    dress: (p, x, y) => {
      art(p, x + 8, y + 3, ['444444', '.444444', '..444.'], { 4: ['teca', 5] });
      art(p, x + 1, y - 2, ['BCD.BCD', 'CCD.CCE', 'CDDDDDE', 'DDEEEEF', '.EEEEF.', '..BD...', '.BBCCD.'], {});
      art(p, x + 11, y - 2, ['.ABBBBBC.', 'ABoOoOoCD', 'BCkkkkkDD', 'BCoOoOoDE', 'BCCCCCCDE', 'CDDDDDDEE'], { o: ['tostada', 1], O: ['rojo', 1] });
      art(p, x + 18, y + 6, ['AD', '.D'], {});
    },
    other: (p, x, y) => {
      art(p, x + 2, y - 3, ['.rrrrrrr.', 'rRRRRRRRq', 'rRCBBCRRq', 'qqqqqqqqq', 'RRRRRRRRQ', 'RRRRyRRRQ', 'qqqqqqqQQ'], {});
      art(p, x + 13, y + 1, ['A......D', 'BC....CD', '.BCCCCD.', '.....D..', 'rR.BCCCC', '.RqDDDDD'], {});
    },
    tag: ['ggggh', 'gwwwH', 'HHHHH'],
  },
};
const TAG: Key = { 1: ['rosa', 1], 2: ['rosa', 3] };

/** A leg, 2 wide, lit at the left. */
function leg(p: Paint, x: number, y: number, h: number, L: TableLook, far = false): void {
  p.rect(x, y, 1, h, L.leg, L.legTone + (far ? 2 : -1));
  p.rect(x + 1, y, 1, h, L.leg, L.legTone + (far ? 2 : 1));
  if (!far) p.rect(x, y + h - 1, 2, 1, 'goma', 4);
}

/** Wood grain, or the scratches of the laminate: short strokes a tone down. */
function grain(p: Paint, x: number, y: number, L: TableLook): void {
  for (const [dx, dy, n] of [[2, 2, 6], [13, 1, 5], [8, 8, 6], [1, 9, 3], [17, 7, 4]] as const) p.rect(x + dx, y + dy, n, 1, L.top, L.tone + 1);
}

function tableStanding(L: TableLook, other = false): Paint {
  const p = new Paint(TABLE_W, TABLE_H);
  for (const x of [6, 20]) leg(p, x, 23, 5, L, true);
  p.rect(6, 26, 16, 1, L.leg, L.legTone + 2);
  for (const x of [4, 22]) leg(p, x, 24, 7, L);
  // The top from above, its lit lip and its edge.
  p.rect(3, 11, 22, 11, L.top, L.tone);
  p.rect(24, 11, 1, 11, L.top, L.tone + 1);
  grain(p, 3, 11, L);
  p.rect(3, 22, 22, 1, L.top, L.tone - 1);
  p.rect(3, 23, 22, 1, L.top, L.tone + 1);
  p.rect(3, 24, 22, 1, L.top, L.tone + 3);
  (other ? L.other : L.dress)(p, 3, 11);
  art(p, 18, 22, L.tag, TAG);
  return p;
}

/** Tipped with its top to the north: the underside looks at us and the legs stick out. */
function tableNorth(L: TableLook): Paint {
  const p = new Paint(TABLE_W, TABLE_H);
  const u = L.underTone;
  p.rect(3, 5, 22, 14, L.under, u);
  p.rect(3, 5, 22, 1, L.top, L.tone - 1);
  p.rect(3, 6, 22, 1, L.top, L.tone + 1);
  p.rect(24, 7, 1, 12, L.under, u + 1);
  p.rect(3, 18, 22, 1, L.under, u + 2);
  // The frame under it (a raised rim), the stamp of where it was made.
  p.rect(5, 8, 18, 1, L.under, u - 1);
  p.rect(5, 9, 18, 1, L.under, u + 1);
  p.rect(5, 16, 18, 1, L.under, u + 1);
  p.rect(11, 11, 7, 3, L.under, u + 1);
  art(p, 12, 12, ['1.11.'], { 1: [L.under, u - 1] });
  // The lower legs lie on the floor towards us; the upper ones stick up in the air.
  for (const x of [4, 22]) leg(p, x, 17, 13, L);
  for (const x of [7, 19]) {
    p.rect(x, 8, 2, 8, L.leg, L.legTone);
    p.rect(x, 8, 1, 8, L.leg, L.legTone - 1);
    p.rect(x, 15, 2, 2, 'goma', 3);
    p.px(x, 15, 'goma', 1);
  }
  return p;
}

/** Tipped with its top to the south: the top faces us, the legs peek over it. */
function tableSouth(L: TableLook): Paint {
  const p = new Paint(TABLE_W, TABLE_H);
  for (const x of [6, 20]) {
    leg(p, x, 8, 9, L, true);
    p.rect(x, 7, 2, 2, 'goma', 3);
  }
  p.rect(6, 12, 16, 1, L.leg, L.legTone + 2);
  // Its edge, then the top standing up: a tone down from when it was lit from above.
  p.rect(3, 15, 22, 1, L.top, L.tone - 1);
  p.rect(3, 16, 22, 1, L.top, L.tone);
  p.rect(3, 17, 22, 14, L.top, L.tone + 1);
  p.rect(3, 17, 1, 13, L.top, L.tone);
  p.rect(24, 17, 1, 14, L.top, L.tone + 2);
  p.rect(3, 30, 22, 1, L.top, L.tone + 3);
  for (const [dx, dy, n] of [[2, 3, 6], [5, 8, 8], [14, 11, 5], [2, 11, 3]] as const) p.rect(3 + dx, 16 + dy, n, 1, L.top, L.tone + 2);
  art(p, 17, 18, L.tag, TAG);
  return p;
}

/** Tipped with its top to the east: the top is a narrow wall, the legs out to the west. */
function tableEast(L: TableLook): Paint {
  const p = new Paint(TABLE_W, TABLE_H);
  // Legs: lower pair on the floor, upper pair in the air.
  for (const [y, far] of [[8, 0], [17, 0], [20, 1], [28, 1]] as const) {
    p.rect(9, y, 12, 1, L.leg, L.legTone - 1 + far);
    p.rect(9, y + 1, 12, 1, L.leg, L.legTone + 1 + far);
    p.rect(8, y, 2, 2, 'goma', 3);
  }
  p.rect(13, 10, 1, 18, L.leg, L.legTone + 2);
  // The underside, a sliver; the thickness of the top, lit; and the face it turns to the east.
  p.rect(19, 6, 3, 25, L.under, L.underTone + 1);
  p.rect(19, 6, 1, 25, L.under, L.underTone);
  p.rect(22, 5, 2, 26, L.top, L.tone);
  p.rect(22, 5, 1, 26, L.top, L.tone - 1);
  p.rect(24, 6, 2, 25, L.top, L.tone + 2);
  p.rect(19, 30, 7, 1, L.top, L.tone + 3);
  p.rect(20, 5, 4, 1, L.top, L.tone - 1);
  return p;
}

/**
 * The same table shot to pieces: holes with a splintered lip, bites out of its edges and a split
 * right across. Only its board: the legs hold on to the end.
 */
function battered(p: Paint, L: TableLook, seed: number): Paint {
  const board = (x: number, y: number): boolean => p.filled(x, y) && (p.mat[y]![x] === L.top || p.mat[y]![x] === L.under);
  const spots: Array<[number, number]> = [];
  for (let y = 0; y < TABLE_H; y++) for (let x = 0; x < TABLE_W; x++) if (board(x, y)) spots.push([x, y]);
  const pick = (i: number): [number, number] => spots[(seed * 131 + i * 8191 + i * i * 37) % spots.length]!;
  const deep = MATERIALS[L.top].length - 1;
  // Splinters: the pale inside of the board next to a hole.
  for (let i = 0; i < 9; i++) {
    const [x, y] = pick(i);
    for (const [dx, dy, t] of [[0, 0, deep], [1, 0, deep], [0, 1, deep], [1, 1, deep - 1], [-1, 0, 0], [0, -1, 0]] as const) if (board(x + dx, y + dy)) p.px(x + dx, y + dy, L.top, t);
  }
  // Bites out of the outline.
  let bites = 0;
  for (let i = 0; i < 400 && bites < 7; i++) {
    const [x, y] = pick(i + 20);
    if (!board(x, y) || (p.filled(x - 1, y) && p.filled(x + 1, y) && p.filled(x, y - 1))) continue;
    p.erase(x, y);
    const inner = p.filled(x - 1, y) ? -1 : 1;
    if (board(x + inner, y)) p.px(x + inner, y, L.top, 0);
    bites++;
  }
  return p;
}

function mirrored(p: Paint): Paint {
  const out = new Paint(p.cv.w, p.cv.h);
  for (let y = 0; y < p.cv.h; y++) {
    for (let x = 0; x < p.cv.w; x++) {
      out.cv.put(p.cv.w - 1 - x, y, p.cv.get(x, y));
      out.mat[y]![p.cv.w - 1 - x] = p.mat[y]![x]!;
    }
  }
  return out;
}

export function makeTableFrames(n: Level): Canvas[] {
  const L = TABLES[n];
  const tipped = [tableNorth, tableSouth, tableEast, (l: TableLook): Paint => mirrored(tableEast(l))];
  return [
    tableStanding(L),
    ...tipped.map((f) => f(L)),
    tableStanding(L, true),
    ...tipped.map((f, i) => battered(f(L), L, n * 7 + i + 1)),
  ].map((p) => p.outline());
}

// ---------------------------------------------------------------------------------------------

/**
 * The Regleta Sobrecargada, 24 × 18: a power strip with an adapter on an adapter and a charger that
 * belongs to nobody. Frame 0 live (its switch lit), 1 resting.
 */
export function makeRegletaFrames(): Canvas[] {
  return [true, false].map((live) => {
    const p = new Paint(24, 18);
    // Cables, under everything.
    art(p, 1, 12, ['..dd', 'ddc.', 'e...'], {});
    art(p, 20, 14, ['.dd', '..d', '...'], {});
    // The strip: yellowed plastic, its top with the sockets, its front.
    p.rect(2, 9, 20, 4, 'crema', 1);
    p.rect(2, 13, 20, 1, 'crema', 0);
    p.rect(2, 14, 20, 2, 'crema', 3);
    p.rect(2, 16, 20, 1, 'crema', 4);
    p.rect(21, 9, 1, 8, 'crema', 4);
    // Scorched round the second socket, and the warning half peeled.
    art(p, 7, 12, ['3344433', '..333..'], { 3: ['quemada', 1], 4: ['quemada', 2] });
    art(p, 4, 14, ['yyyY', 'ykY.']);
    // A fat black plug.
    art(p, 3, 5, ['abbc', 'bccd', 'bccd', 'bcdd', 'ccde', 'ddee', 'eeek'], {});
    // The white «ladrón» with a red charger on top, its light on.
    art(p, 8, 5, ['wwwwv', 'wvvvu', 'w33vu', 'wvvvu', 'w333u', 'vvuuu', 'uuuu3'], { 3: ['abs', 4] });
    art(p, 9, 1, ['rRq', 'rRq', 'RRq', 'qqQ'], {});
    if (live) p.raw(10, 2, SHINE);
    // A charger as big as what it charges.
    art(p, 14, 4, ['bbbc', 'bddd', live ? 'bdgd' : 'bdHd', 'cddd', 'cdde', 'ddde', 'ddee', 'eeek'], {});
    // The switch at the end.
    art(p, 19, 10, live ? ['yr', 'rR', 'Rq'] : ['QQ', 'qQ', 'QQ'], {});
    return p.outline();
  });
}

/**
 * The Garrafa de Agua «de Manantial», 18 × 24: clear blue plastic, ribs, the water inside with its
 * surface and its bubbles, and a label with a mountain that has never seen a spring. Frame 1: shot
 * once, squirting, half empty.
 */
export function makeJugFrames(): Canvas[] {
  return [false, true].map((holed) => {
    const p = new Paint(18, 24);
    const water = holed ? 15 : 9;
    // The neck and its cap with the seal nobody broke.
    can(p, 6, 3, 6, 4, 'vidrio', 0);
    art(p, 5, 1, ['iIIIJJKK', 'IIJJJJKK'], {});
    p.rect(6, 3, 6, 1, 'azul', 1);
    // Shoulders and body.
    p.ellipsoid(9, 10, 7, 4.6, 'vidrio', { dither: 0 });
    can(p, 2, 10, 14, 10, 'vidrio', 2);
    for (let y = water; y < 22; y++) {
      for (let x = 2; x < 16; x++) {
        if (!p.filled(x, y)) continue;
        const i = x - 2;
        p.px(x, y, 'azul', y === water ? 0 : i < 2 ? 2 : i < 4 ? 1 : i < 9 ? 2 : i < 12 ? 3 : 4);
      }
    }
    // Ribs: each one lit above, dark below.
    for (const y of [11, 19]) for (let i = 1; i < 13; i++) p.px(2 + i, y + sag(i, 14, 1), y >= water ? 'azul' : 'vidrio', y >= water ? 4 : 3);
    // The long reflection of the window.
    p.rect(4, 9, 1, 11, 'vidrio', 0);
    for (const [x, y] of [[12, 12], [10, 20], [6, 20]] as const) if (y > water) p.px(x, y, 'vidrio', 1);
    // The label.
    art(p, 5, 13, ['yyywwyyyY', 'yyJwwJyyY', 'yJJJwJJJY', 'JJJJJJJJJ', 'zzzzzzzzz'], {});
    if (holed) {
      art(p, 13, 15, ['ke'], {});
      art(p, 15, 15, ['0.', '10'], { 0: ['vidrio', 0], 1: ['azul', 1] });
      line(p, 10, 8, 12, 11, 'vidrio', 5);
    }
    return p.outline();
  });
}
