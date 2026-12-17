// M14b (h11a2): the Estantería Inestable, a tall display rack of returns that goes over when it is
// shot enough. Standing (whole, and battered), and lying: on its side (to the right; flipped for
// the left), face down towards the camera (S), on its back away from it (N), and in a heap.
// Redrawn in M14c (a9b) (docs/ESTILO_ARTE.md, «Los trastos que se usan»): painted steel with
// perforated uprights, a pegboard back, and on its shelves the same returned appliances as the
// pallet racks of the warehouse (LOOSE in src/art/almacen-estanterias.ts).
import type { Canvas } from '../../src/art/canvas.ts';
import { LOOSE } from '../../src/art/almacen-estanterias.ts';
import type { Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { pixels } from './armas-nuevo.ts';
import { block } from './props-nuevo.ts';

/** Standing frame size, and where its feet are (bottom-centre). */
export const SHELF_W = 26;
export const SHELF_H = 50;
/** Lying on its side, top to the right (flipped for the left): its feet 12 px in from the left, 1 px from the bottom. */
export const FALLEN_H_W = 50;
export const FALLEN_H_H = 22;
/** Lying face down towards the camera (it went over to the south): its feet 11 px in, 22 px up from the bottom. */
export const FALLEN_S_W = 22;
export const FALLEN_S_H = 40;
/** Lying on its back away from the camera (north): its feet 11 px in, 1 px from the bottom. */
export const FALLEN_N_W = 22;
export const FALLEN_N_H = 42;
/** In a heap where it stood (no room to fall anywhere): its feet at the bottom-centre. */
export const HEAP_W = 30;
export const HEAP_H = 20;

/** Steel painted blue-grey: lighter than any floor's walls, darker than what it carries. */
const RACK: Material = 'fieltro';

/** The pegboard back: hardboard with its rows of holes, in the dark of the rack. */
function pegboard(p: Paint, x: number, y: number, w: number, h: number, tone = 4): void {
  p.rect(x, y, w, h, 'teca', tone);
  for (let j = 1; j < h; j += 3) for (let i = 1 + ((j % 2) as number); i < w; i += 3) p.px(x + i, y + j, 'teca', tone + 1);
}

/** Letters of LOOSE's drawings, as materials. */
const LOOSE_KEY: Record<string, readonly [Material, number]> = {
  g: ['goma', 2], G: ['goma', 4], k: ['goma', 5], t: ['tostada', 2], y: ['amarillo', 2], r: ['rojo', 3], c: ['cian', 3],
  a: ['acero', 2], A: ['acero', 4], v: ['vidrio', 2], V: ['vidrio', 4], u: ['vidrio', 5],
};

/** A returned appliance, its foot on row `y` (exclusive), turned on its side if `lying`. */
function loose(p: Paint, x: number, y: number, name: string, m: Material, lying = false): void {
  const rows = LOOSE.find((l) => l.name === name)!.art;
  const key = { ...LOOSE_KEY, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((t) => [String(t), [m, t] as const])) };
  const w = Math.max(...rows.map((r) => r.length));
  const art = lying ? Array.from({ length: w }, (_, i) => rows.map((r) => r[w - 1 - i] ?? '.').join('')) : rows;
  pixels(p, x, y - art.length, art, key);
}

/** A cardboard box with its tape. */
function carton(p: Paint, x: number, y: number, w: number, d: number, h: number): void {
  block(p, x, y, w, d, h, 'carton');
  const t = x + Math.floor(w / 2) - 1;
  p.rect(t, y, 2, d, 'crema', 1);
  p.rect(t, y + d, 2, Math.min(3, h - 1), 'crema', 2);
}

/** A price tag on a shelf's lip. */
function tag(p: Paint, x: number, y: number): void {
  pixels(p, x, y, ['yyy', 'zkz'], { y: ['amarillo', 1], z: ['amarillo', 2], k: ['goma', 5] });
}

const STICKER = ['yy', 'ky', 'yk', 'yy', 'zz'] as const;
const STICKER_KEY: Record<string, readonly [Material, number]> = { y: ['amarillo', 1], z: ['amarillo', 2], k: ['goma', 5] };

/**
 * Standing: frame 0 whole, with a box too many on top; frame 1 battered (a shelf hanging, the top
 * box sliding off, an upright bent, things on their side).
 */
export function makeShelfFrames(): Canvas[] {
  return [false, true].map((hit) => {
    const p = new Paint(SHELF_W, SHELF_H);
    const x = 2;
    const top = 8;
    const foot = SHELF_H - 1;
    pegboard(p, x + 2, top, 18, foot - top - 2);
    // The shadow each shelf throws on the board under it.
    const shelves = [20, 33, 46] as const;
    for (const y of [top, ...shelves.slice(0, 2).map((s) => s + 3)]) p.rect(x + 2, y, 18, 2, 'teca', 6);
    // What is on them.
    loose(p, x + 3, 20, 'tostadora', 'crema');
    pixels(p, x + 15, 14, ['.12.', '1223', '1k23', '1223', '2334', '2334'], { 1: ['menta', 1], 2: ['menta', 2], 3: ['menta', 3], 4: ['menta', 4], k: ['goma', 4] });
    const drop = hit ? 2 : 0;
    if (hit) loose(p, x + 4, 34, 'radio', 'granate');
    else {
      loose(p, x + 3, 33, 'radio', 'granate');
      pixels(p, x + 16, 28, ['112', '223', '223', '223', '334'], { 1: ['carton', 0], 2: ['carton', 1], 3: ['carton', 2], 4: ['carton', 3] });
    }
    loose(p, x + 3, 46, 'monitor', 'beige');
    if (hit) pixels(p, x + 16, 42, ['.33', '3222', '2333', '3344'], { 2: ['carton', 1], 3: ['carton', 2], 4: ['carton', 3] });
    else pixels(p, x + 16, 39, ['1222', '2233', '2233', 'rRRq', '2233', '2233', '3344'],
      { 1: ['abs', 0], 2: ['abs', 1], 3: ['abs', 2], 4: ['abs', 3], r: ['rojo', 1], R: ['rojo', 2], q: ['rojo', 3] });
    // The shelves: a lit lip, its shade. The middle one, hit, hangs from one side.
    shelves.forEach((y, i) => {
      for (let k = 0; k < 20; k++) {
        const s = y + (hit && i === 1 ? Math.round((k / 19) * drop) : 0);
        p.px(x + 1 + k, s, RACK, 0);
        p.px(x + 1 + k, s + 1, RACK, 2);
        p.px(x + 1 + k, s + 2, RACK, 3);
      }
    });
    // Uprights with their holes: the left one lit, the right one in shade.
    for (let y = top - 1; y < foot; y++) {
      const bend = hit && y > 22 && y < 32 ? 1 : 0;
      p.px(x, y, RACK, 1);
      p.px(x + 1, y, RACK, y % 3 === 0 ? 5 : 2);
      p.px(x + 20 + bend, y, RACK, y % 3 === 0 ? 5 : 2);
      p.px(x + 21 + bend, y, RACK, 4);
    }
    // The cap, and on it the stack that makes it top-heavy.
    p.rect(x, top - 2, 22, 1, RACK, 0);
    p.rect(x, top - 1, 22, 1, RACK, 2);
    p.rect(x, foot - 1, 22, 1, RACK, 4);
    if (hit) {
      // Sliding off to the right, its flaps open.
      for (let i = 0; i < 13; i++) {
        const s = Math.floor(i / 3);
        p.rect(x + 9 + i, 1 + s, 1, 2, 'carton', 1);
        p.px(x + 9 + i, 3 + s, 'carton', 0);
        p.rect(x + 9 + i, 4 + s, 1, 4, 'carton', i > 10 ? 3 : 2);
      }
      p.rect(x + 14, 2, 2, 4, 'crema', 2);
    } else {
      carton(p, x + 3, 1, 15, 2, 3);
    }
    tag(p, x + 6, shelves[0] + 1);
    tag(p, x + 14, shelves[1] + 1 + drop);
    tag(p, x + 5, shelves[2] + 1);
    // «No apoyarse», on the upright.
    pixels(p, x, 24, STICKER, STICKER_KEY);
    pixels(p, x + 20, 38, ['o.', 'Oo', '.O'], { o: ['oxido', 1], O: ['oxido', 2] });
    return p.outline();
  });
}

/** A shelf seen as a bar across, upright on the page. */
function barV(p: Paint, x: number, y: number, h: number): void {
  p.rect(x, y, 1, h, RACK, 0);
  p.rect(x + 1, y, 1, h, RACK, 2);
  p.rect(x + 2, y, 1, h, RACK, 4);
}

/** On its side: the lower upright along the floor, the upper one its top edge. */
export function makeShelfFallenSide(): Canvas {
  const p = new Paint(FALLEN_H_W, FALLEN_H_H);
  const x0 = 2;
  const w = 42;
  pegboard(p, x0, 7, w, 12);
  p.rect(x0, 8, w, 2, 'teca', 6);
  // What stayed in, on its back: the monitor, the toaster, a box.
  loose(p, x0 + 1, 20, 'monitor', 'beige', true);
  loose(p, x0 + 15, 20, 'tostadora', 'crema', true);
  carton(p, x0 + 28, 11, 8, 3, 5);
  for (const x of [x0, x0 + 12, x0 + 24, x0 + 38]) barV(p, x, 7, 12);
  // The uprights: from above now, the top one lit, the bottom one on the floor.
  for (let i = 0; i < w; i++) {
    p.px(x0 + i, 5, RACK, 0);
    p.px(x0 + i, 6, RACK, i % 3 === 1 ? 5 : 1);
    p.px(x0 + i, 7, RACK, 3);
    p.px(x0 + i, 18, RACK, 2);
    p.px(x0 + i, 19, RACK, i % 3 === 1 ? 6 : 4);
    p.px(x0 + i, 20, RACK, 5);
  }
  pixels(p, x0 + 18, 18, ['yyyyy', 'yykyz'], STICKER_KEY);
  // What came out past the end.
  carton(p, 39, 1, 9, 3, 5);
  carton(p, 43, 11, 6, 3, 5);
  pixels(p, 35, 17, ['112.', '2233', '3k34', '.44.'], { 1: ['menta', 1], 2: ['menta', 2], 3: ['menta', 3], 4: ['menta', 4], k: ['goma', 4] });
  return p.outline();
}

/** Face down towards the camera: its pegboard back, with the cross brace, and what sticks out at the top. */
export function makeShelfFallenFront(): Canvas {
  const p = new Paint(FALLEN_S_W, FALLEN_S_H);
  pegboard(p, 2, 2, 18, 31, 2);
  // The brace, and the crack where it hit the floor.
  for (let i = 0; i < 28; i++) {
    const x = 3 + Math.round((i * 15) / 27);
    p.px(x, 4 + i, RACK, 1);
    p.px(x + 1, 4 + i, RACK, 3);
    p.px(18 - Math.round((i * 15) / 27), 4 + i, RACK, 2);
  }
  pixels(p, 4, 17, ['k.......', 'kkk.....', '.1kkk..k', '...1kkkk', '.....11k'], { k: ['teca', 6], 1: ['teca', 0] });
  for (let y = 2; y < 33; y++) {
    p.px(1, y, RACK, 0);
    p.px(2, y, RACK, y % 3 === 0 ? 5 : 2);
    p.px(19, y, RACK, y % 3 === 0 ? 5 : 3);
    p.px(20, y, RACK, 4);
  }
  p.rect(1, 1, 20, 1, RACK, 0);
  p.rect(1, 2, 20, 2, RACK, 3);
  p.rect(1, 32, 20, 1, RACK, 0);
  p.rect(1, 33, 20, 1, RACK, 3);
  // Boxes and a radio squashed out at what was the top.
  carton(p, 1, 33, 8, 2, 4);
  pixels(p, 9, 34, ['1111111', '12gg223', '2gkkg33', '33gg334', '4444444'], { 1: ['granate', 1], 2: ['granate', 2], 3: ['granate', 3], 4: ['granate', 4], g: ['goma', 2], k: ['goma', 5] });
  carton(p, 15, 32, 6, 2, 4);
  pixels(p, 16, 8, ['zz', 'yk', 'ky', 'yy'], STICKER_KEY);
  return p.outline();
}

/** On its back, away from the camera: its shelves are bars across and the goods lie in between. */
export function makeShelfFallenBack(): Canvas {
  const p = new Paint(FALLEN_N_W, FALLEN_N_H);
  pegboard(p, 2, 7, 18, 33);
  loose(p, 4, 40, 'monitor', 'beige');
  loose(p, 4, 28, 'radio', 'granate');
  loose(p, 5, 17, 'tostadora', 'crema');
  for (const y of [7, 17, 28, 38]) {
    p.rect(1, y, 20, 1, RACK, 0);
    p.rect(1, y + 1, 20, 1, RACK, 2);
    p.rect(1, y + 2, 20, 1, RACK, 4);
  }
  for (let y = 7; y < 41; y++) {
    p.px(1, y, RACK, 1);
    p.px(2, y, RACK, y % 3 === 0 ? 5 : 2);
    p.px(19, y, RACK, y % 3 === 0 ? 5 : 2);
    p.px(20, y, RACK, 4);
  }
  // The boxes that flew off over its top.
  carton(p, 2, 1, 9, 3, 5);
  carton(p, 13, 0, 7, 3, 5);
  pixels(p, 1, 22, STICKER, STICKER_KEY);
  return p.outline();
}

/** In a heap: the uprights crossed, the boards under them, everything else on top. */
export function makeShelfHeap(): Canvas {
  const p = new Paint(HEAP_W, HEAP_H);
  pegboard(p, 4, 11, 22, 7);
  p.rect(4, 11, 22, 1, 'teca', 1);
  const bar = (x0: number, y0: number, x1: number, y1: number): void => {
    for (let i = 0; i <= x1 - x0; i++) {
      const y = Math.round(y0 + ((y1 - y0) * i) / (x1 - x0));
      p.px(x0 + i, y, RACK, 0);
      p.px(x0 + i, y + 1, RACK, i % 3 === 1 ? 5 : 2);
      p.px(x0 + i, y + 2, RACK, 4);
    }
  };
  loose(p, 8, 12, 'tostadora', 'crema');
  bar(1, 8, 28, 15);
  carton(p, 19, 4, 8, 3, 5);
  loose(p, 1, 19, 'radio', 'granate');
  bar(6, 17, 27, 13);
  pixels(p, 22, 13, ['1222', '2233', 'rRRq', '2233', '3344'], { 1: ['abs', 0], 2: ['abs', 1], 3: ['abs', 2], 4: ['abs', 3], r: ['rojo', 1], R: ['rojo', 2], q: ['rojo', 3] });
  pixels(p, 15, 14, ['yyyy', 'kyyk'], STICKER_KEY);
  return p.outline();
}
