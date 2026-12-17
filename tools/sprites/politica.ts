// M14 (j6): La Política de Devoluciones, floor 5's second boss (the seed draws it instead of the
// Centralita), in the new style (docs/ESTILO_ARTE.md, «M14c · El estilo nuevo»).
//
// A contract as tall as a wardrobe, hanging from its own roll: cream paper between two rolled ends, its
// title in heavy type for a brow, two eyes behind notary's half-moon glasses, the small print all over it,
// and for a mouth the dotted line where one signs (with its X, already filled in). A wax seal for a medal,
// a fountain pen in its hand. Jokes: the coffee ring of whoever gave up reading, the paper clip holding
// page 47, and, with the «particular conditions», the sticky notes amending what had been agreed, the
// yellow marker and the broken seal. Rolled up it is a tube with a red ribbon, and goes round.

import type { Canvas } from '../../src/art/canvas.ts';
import { INK, SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';

export const POLITICA_W = 84;
export const POLITICA_H = 92;
/** Where its feet touch the floor (EnemyDef.anchor). */
export const POLITICA_FEET = { x: 42, y: 90 } as const;
/** Its mouth, px from the feet (BossBrain.muzzle). */
export const POLITICA_MOUTH = { x: 3, y: 36 } as const;
export const POLITICA_PER_PHASE = 10;
export const POLITICA_FRAMES = { idle: [0, 1], walk: [2, 3, 4, 5], read: 6, clause: 7, asterisk: 8, flattered: 9, half: 20, roll: [21, 22, 23, 24], count: 25 } as const;

type Act = 'rest' | 'read' | 'clause' | 'asterisk' | 'flattered' | 'half';
interface Look {
  /** The particular conditions: amended, marked and cross. */
  amended: boolean;
  act: Act;
  bob: number;
  lift: -1 | 0 | 1;
  stride: number;
  /** How the paper stirs (phase of its ripple). */
  wave: number;
}

const X0 = 20;
const PW = 45;
const TOP = 15;
const BOTTOM = 77;
const CX = X0 + PW / 2;

/** Patent leather shoes with their spats, on thin black trouser legs. */
function feet(p: Paint, look: Look, top: number): void {
  const floor = POLITICA_FEET.y - 1;
  for (const [x, back, leg] of [[26 - look.stride, true, -1], [46 + look.stride, false, 1]] as const) {
    const y = floor - 4 - (look.lift === leg ? 3 : 0);
    p.rect(x + 2, top, 5, Math.max(1, y - top), 'traje', back ? 5 : 4);
    p.rect(x + 1, y - 2, 7, 3, 'abs', back ? 3 : 1);
    p.px(x + 6, y - 1, 'traje', 5);
    p.rect(x, y + 1, 13, 3, 'lacado', back ? 4 : 3);
    p.rect(x + 8, y + 1, 3, 1, 'lacado', back ? 2 : 1);
    p.rect(x, y + 4, 13, 1, 'lacado', 5);
  }
}

/** A grey suede glove, fingers together. */
function glove(p: Paint, x: number, y: number): void {
  p.ellipsoid(x + 4, y + 4, 4.3, 3.9, 'acero', { dither: 0, bias: -0.1 });
  p.ellipsoid(x + 7.4, y + 1.8, 1.6, 2.2, 'acero', { dither: 0 });
  p.rect(x + 1, y + 8, 7, 3, 'traje', 3);
  p.rect(x + 1, y + 8, 7, 1, 'traje', 1);
  p.px(x + 4, y + 9, 'laton', 1);
}

/** A rolled end of the paper: a cylinder `w` long, its spiral showing at the right end. */
function roll(p: Paint, x: number, y: number, w: number, h: number): void {
  p.cylinderH(x, y, w, h, 'crema');
  const r = h / 2;
  p.ellipsoid(x + w, y + r, 3, r, 'crema', { dither: 0, bias: -0.25 });
  p.px(x + w, y + r - 1, 'carton', 4);
  p.px(x + w + 1, y + r, 'carton', 4);
  p.px(x + w - 1, y + r + 1, 'carton', 4);
  p.rect(x, y + 1, 1, h - 2, 'crema', 4);
}

/** Small print: a row of words from `x` to `x1`, its gaps picked by `seed`. */
function print(p: Paint, x: number, x1: number, y: number, seed: number, m: Material, tone: number): void {
  for (let i = x; i <= x1; i++) if ((i * 7 + seed * 13) % 11 > 1 && ((i + seed * 3) % 9) !== 0) p.px(i, y, m, tone);
}

/** Letters of its title, 5 high. */
const TITLE: readonly string[] = ['###.###.#...#.###.#.###.###', '#.#.#.#.#...#..#..#.#...#.#', '###.#.#.#...#..#..#.#...###', '#...#.#.#...#..#..#.#...#.#', '#...###.###.#..#..#.###.#.#'];

function paper(p: Paint, look: Look, bottom: number): void {
  // The sheet: a slow ripple across it, so it is not a wall.
  const ripple = (x: number, y: number): number =>
    Math.sin((x - X0) * 0.14 + look.wave + y * 0.02) * 2.2 - Math.max(0, 3 - (x - X0)) * 0.5 - Math.max(0, x - X0 - PW + 4) * 0.6;
  p.heightShade(X0, TOP, PW, bottom - TOP, ripple, 'crema', { dither: 0.15, bias: 0.16 });
  p.rect(X0, TOP, PW, 2, 'crema', 4);
  // Yellowed edges.
  for (let y = TOP + 3; y < bottom; y += 1) if ((y * 5) % 7 < 3) p.px(X0 + PW - 1, y, 'carton', 1);
  // Under the title, which the game draws apart (makeTitulo): mirrored with the body it would not read.
  const ty = TOP + 4;
  p.rect(X0 + 5, ty + 6, PW - 10, 1, 'traje', 3);
  // Small print everywhere the face leaves room.
  const dark = [3, 2] as const;
  for (let y = ty + 25; y < bottom - 4; y += 2) {
    const mouth = y > 46 && y < 61;
    const s = y * 3;
    if (!mouth) print(p, X0 + 4, X0 + PW - 5, y, s, 'traje', dark[y % 4 === 0 ? 0 : 1]!);
    else {
      print(p, X0 + 3, X0 + 7, y, s, 'traje', 2);
      print(p, X0 + PW - 8, X0 + PW - 4, y, s, 'traje', 2);
    }
  }
  for (let y = ty + 9; y < ty + 24; y += 2) {
    print(p, X0 + 2, X0 + 5, y, y, 'traje', 2);
    print(p, X0 + PW - 6, X0 + PW - 3, y, y, 'traje', 2);
  }
}

function eyes(p: Paint, look: Look): void {
  const ey = TOP + 13;
  for (const [ex, side] of [[CX - 15.5, -1], [CX + 4.5, 1]] as const) {
    const x = Math.round(ex);
    p.ellipsoid(x + 5.5, ey + 5, 6, 5.3, 'carton', { dither: 0, bias: -0.3 });
    p.ellipsoid(x + 5.5, ey + 5, 5, 4.4, 'abs', { dither: 0, bias: 0.35 });
    if (look.act === 'flattered') {
      // Eyes shut, blissful: somebody is reading it.
      p.rect(x + 1, ey + 1, 9, 6, 'crema', 1);
      for (let i = 0; i < 9; i++) p.px(x + 1 + i, ey + (i === 0 || i === 8 ? 5 : i === 1 || i === 7 ? 6 : 7), 'traje', 5);
      p.ellipsoid(x + 5 + side * 2, ey + 11, 2.2, 1.2, 'rosa', { dither: 0 });
    } else {
      const down = look.act === 'clause' ? 2 : 0;
      p.rect(x + 5, ey + 3 + down, 4, 4, look.amended ? 'rojo' : 'verde', 3);
      p.rect(x + 5, ey + 6 + down, 4, 1, look.amended ? 'rojo' : 'verde', 5);
      p.rect(x + 6, ey + 4 + down, 2, 2, 'pantalla', 5);
      p.raw(x + 8, ey + 3 + down, SHINE);
      // Lids: bored (general conditions) or slanting in (the particular ones).
      for (let i = 0; i < 11; i++) {
        const k = side < 0 ? i : 10 - i;
        const h = look.amended || look.act !== 'rest' ? 1 + (k >> 1) : 4;
        p.rect(x + i, ey - 1, 1, h, 'crema', 2);
        p.px(x + i, ey - 1 + h, 'carton', 5);
      }
    }
    // The half-moon glasses: the rim under each eye, gold.
    for (let i = -6; i <= 6; i++) p.px(x + 5.5 + i, ey + 9 + Math.sqrt(Math.max(0, 36 - i * i)) * 0.7, 'laton', i < 0 ? 0 : 1);
    p.rect(x - 1, ey + 9, 13, 1, 'laton', 1);
  }
  p.rect(CX - 4, ey + 9, 8, 1, 'laton', 2);
}

function mouth(p: Paint, look: Look): void {
  const mx = POLITICA_FEET.x + POLITICA_MOUTH.x;
  const my = POLITICA_FEET.y - POLITICA_MOUTH.y;
  if (look.act === 'read' || look.act === 'asterisk') {
    // Wide open, reading it all out: letters on its tongue.
    const r = look.act === 'read' ? 9 : 7;
    p.ellipsoid(mx, my, r + 1, 5.6, 'carton', { dither: 0, bias: -0.35 });
    p.ellipsoid(mx, my, r, 4.6, 'pantalla', { dither: 0, bias: -0.6 });
    p.ellipsoid(mx, my + 3, r - 3, 1.8, 'granate', { dither: 0 });
    p.rect(mx - r + 3, my - 4, r * 2 - 6, 1, 'abs', 1);
    if (look.act === 'read') for (const [x, y] of [[-5, 0], [-1, 1], [3, 0]] as const) {
      p.rect(mx + x, my + y - 1, 3, 3, 'rojo', 2);
      p.raw(mx + x + 1, my + y, SHINE);
    }
    return;
  }
  // The dotted line, with its X; smiling a little when flattered.
  const smile = look.act === 'flattered' ? 2 : 0;
  for (let i = -12; i <= 12; i++) if (i % 3 !== 0) p.rect(mx - 1 + i, my + 2 - (Math.abs(i) > 8 ? smile : 0), 1, 1, 'traje', 5);
  for (const [x, y] of [[0, 0], [1, 1], [2, 2], [2, 0], [0, 2]] as const) p.rect(mx - 12 + x * 2, my - 5 + y * 2, 2, 2, look.amended ? 'rojo' : 'azul', 4);
  // A signature nobody remembers making.
  [0, -1, -3, -4, -2, 0, 1, 0, -2, -3, -1, 0, 0, -1, 0].forEach((dy, i) => p.px(mx - 4 + i, my + dy, 'azul', 4));
}

export function makePolitica(look: Look): Canvas {
  const p = new Paint(POLITICA_W, POLITICA_H);
  const half = look.act === 'half';
  const bottom = half ? 58 : BOTTOM;
  const d = half ? 24 : look.bob;
  feet(p, look, bottom + 5 + d);
  const b = new Paint(POLITICA_W, POLITICA_H);
  // The back glove: on its edge; up with the asterisk; on its chest, moved.
  if (!half) {
    const [gx, gy] = look.act === 'asterisk' ? [6, 20] : look.act === 'clause' ? [7, 56] : look.act === 'read' ? [5, 38] : [8, 52];
    if (look.act !== 'flattered') glove(b, gx, gy);
  }
  paper(b, look, bottom);
  if (!half) {
    eyes(b, look);
    mouth(b, look);
  } else {
    // Rolling itself up: only its eyes over the edge.
    eyes(b, { ...look, act: 'clause' });
  }
  if (!half) {
    // The wax seal and its ribbon (cracked, once amended), and the coffee ring.
    b.rect(X0 + 4, 66, 3, 9, 'granate', 3);
    b.rect(X0 + 9, 66, 3, 8, 'granate', 2);
    b.ellipsoid(X0 + 8, 64, 5.2, 5, 'rojo', { dither: 0, bias: -0.15, spec: true });
    b.ellipsoid(X0 + 8, 64, 2.8, 2.7, 'rojo', { dither: 0, bias: -0.45 });
    if (look.amended) for (const [x, y] of [[8, 59], [8, 60], [7, 61], [8, 62], [9, 63], [8, 64], [7, 65], [8, 66], [9, 67], [9, 68]] as const) b.raw(X0 + x, y, INK);
    for (let a = 0; a < 6.28; a += 0.22) if (a < 4.4 || a > 5) b.px(X0 + PW - 9 + Math.cos(a) * 5, 67 + Math.sin(a) * 4.5, 'carton', 2);
    if (look.amended) {
      // What had been agreed, amended: two sticky notes and the yellow marker.
      for (const [x, y, w, t] of [[X0 + PW - 9, 42, 13, 1], [X0 - 3, 58 - 14, 10, 1]] as const) {
        b.rect(x, y, w, 9, 'amarillo', t);
        b.rect(x, y, w, 1, 'amarillo', 0);
        b.rect(x + w - 2, y + 8, 2, 1, 'amarillo', 3);
        b.rect(x + 2, y + 3, w - 5, 1, 'rojo', 3);
        b.rect(x + 2, y + 5, w - 4, 1, 'rojo', 3);
      }
      for (let i = 0; i < 17; i++) if (i % 5 !== 4) b.px(X0 + 17 + i, 70, 'amarillo', 2);
      for (let i = 0; i < 17; i++) b.px(X0 + 17 + i, 71, 'amarillo', 1);
    }
  }
  // The paper clip on page 47.
  b.rect(X0 + PW - 8, TOP - 1, 4, 8, 'acero', 1);
  b.rect(X0 + PW - 7, TOP + 1, 2, 5, 'crema', 2);
  b.rect(X0 + PW - 4, TOP, 1, 7, 'acero', 4);
  // Its rolled ends.
  roll(b, X0 - 4, TOP - 9, PW + 7, 10);
  roll(b, X0 - 3, bottom - 2, PW + 5, half ? 14 : 8);
  if (look.act === 'flattered') glove(b, 40, 62);
  else if (!half) {
    if (look.act === 'asterisk') {
      // Its asterisk held up, red.
      const ax = 74;
      const ay = 15;
      for (let k = 0; k < 6; k++) for (let r = 0; r < 7; r += 0.5) b.rect(ax + Math.cos((k * Math.PI) / 3 + 0.5) * r, ay + Math.sin((k * Math.PI) / 3 + 0.5) * r, 2, 2, 'rojo', r > 5 ? 3 : 2);
      b.rect(ax, ay, 2, 2, 'rojo', 0);
      glove(b, 69, 25);
    } else {
      // The fountain pen: held; or striking, nib down, when it lays a clause.
      const [px, py] = look.act === 'clause' ? [70, 34] : [71, 44];
      b.rect(px, py, 4, 13, 'lacado', 3);
      b.rect(px, py, 1, 13, 'lacado', 1);
      b.rect(px, py + 4, 4, 1, 'laton', 1);
      if (look.act === 'clause') {
        b.rect(px, py + 22, 4, 3, 'laton', 1);
        b.rect(px + 1, py + 25, 2, 3, 'laton', 2);
        b.px(px + 1, py + 28, 'rojo', 2);
        b.rect(px + 1, py + 30, 2, 2, 'rojo', 2);
      }
      glove(b, look.act === 'clause' ? 68 : 68, look.act === 'clause' ? 46 : 54);
    }
  }
  p.stamp(b, 0, d);
  return p.outline();
}

/** Rolled up and rolling: a tube with its red ribbon, which goes round with the print (`k` 0-3). */
export function makePoliticaRoll(k: number): Canvas {
  const p = new Paint(POLITICA_W, POLITICA_H);
  const h = 23;
  const x = 14;
  const w = 52;
  const y = POLITICA_FEET.y - h;
  p.cylinderH(x, y, w, h, 'crema');
  // The loose edge of the paper, and lines of print going round with it.
  for (let j = 0; j < 3; j++) {
    const a = (((k + j * 1.33) % 4) / 4) * h;
    if (a < 2 || a > h - 3) continue;
    const yy = Math.round(y + a);
    print(p, x + 3, x + 17, yy, j + 2, 'traje', a < h / 2 ? 2 : 4);
    print(p, x + 33, x + w - 5, yy, j + 5, 'traje', a < h / 2 ? 2 : 4);
  }
  // The ribbon and what is left of the seal.
  for (let j = 0; j < h; j++) p.rect(x + 21, y + j, 8, 1, 'granate', j < 3 ? 2 : j < 8 ? 1 : j < 15 ? 2 : j < 20 ? 3 : 4);
  const s = [5, 11, 17, -9][k]!;
  if (s > 0) p.ellipsoid(x + 25, y + s, 5, k === 1 ? 5 : 3.2, 'rojo', { dither: 0, spec: true });
  // The end: the spiral of forty-eight pages.
  p.ellipsoid(x + w, y + h / 2, 6, h / 2, 'crema', { dither: 0, bias: -0.15 });
  for (let a = 0; a < 15; a += 0.12) {
    const r = a / 15;
    p.px(x + w - 0.5 + Math.cos(a + k * 1.57) * r * 4.6, y + h / 2 - 0.5 + Math.sin(a + k * 1.57) * r * 9.6, 'carton', 3);
  }
  return p.outline();
}

/** Where its title goes in the frame (EnemyAnim.badge), and its size. */
export const TITULO = { x: CX - 14.5, y: TOP + 4, w: 29, h: 5 } as const;

/** Its title, struck heavy over its eyes: in black, and in red once amended. */
export function makeTitulo(amended: boolean): Canvas {
  const p = new Paint(TITULO.w, TITULO.h);
  TITLE.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') p.px(i, j, amended ? 'granate' : 'traje', amended ? 3 : 5); }));
  return p.cv;
}

const REST: Look = { amended: false, act: 'rest', bob: 0, lift: 0, stride: 0, wave: 0 };

/** The sheet: POLITICA_PER_PHASE frames per phase, then half rolled up and the four of rolling (POLITICA_FRAMES). */
export function makePoliticaFrames(): Canvas[] {
  const phases = [false, true].flatMap((amended) => {
    const r: Look = { ...REST, amended };
    return [
      makePolitica(r),
      makePolitica({ ...r, bob: 1, wave: 0.9 }),
      makePolitica({ ...r, stride: 2, wave: 0.5 }),
      makePolitica({ ...r, bob: -1, lift: -1, wave: 1.2 }),
      makePolitica({ ...r, stride: -2, wave: 1.9 }),
      makePolitica({ ...r, bob: -1, lift: 1, wave: 2.6 }),
      makePolitica({ ...r, act: 'read', wave: 1 }),
      makePolitica({ ...r, act: 'clause', bob: 1 }),
      makePolitica({ ...r, act: 'asterisk', bob: -1 }),
      makePolitica({ ...r, act: 'flattered', bob: 1 }),
    ];
  });
  return [...phases, makePolitica({ ...REST, act: 'half' }), ...[0, 1, 2, 3].map(makePoliticaRoll)];
}

/** Size of each piece of its debris. */
export const POLITICA_BIT = 12;

/** What flies off it (`despiece-politica-devoluciones`): the seal, the glasses, the pen, a page, the paper clip and a sticky note. */
export function makePoliticaBits(): Canvas[] {
  const bits: Array<(p: Paint) => void> = [
    (p) => {
      p.ellipsoid(6, 6, 4.8, 4.8, 'rojo', { dither: 0, spec: true });
      p.ellipsoid(6, 6, 2.4, 2.4, 'rojo', { dither: 0, bias: -0.4 });
    },
    (p) => {
      for (const cx of [3, 8]) for (let a = 0; a < 6.3; a += 0.3) p.px(cx + Math.cos(a) * 2, 5 + Math.sin(a) * 2, 'laton', 1);
      p.px(5, 5, 'laton', 2);
      p.px(6, 5, 'laton', 2);
    },
    (p) => {
      for (let i = 0; i < 7; i++) p.rect(2 + i, 8 - i, 3, 2, 'lacado', i % 4 === 0 ? 1 : 3);
      p.rect(9, 1, 2, 2, 'laton', 1);
    },
    (p) => {
      p.rect(2, 1, 8, 10, 'crema', 1);
      p.rect(2, 1, 8, 1, 'crema', 0);
      for (let y = 3; y < 10; y += 2) print(p, 3, 8, y, y, 'traje', 3);
    },
    (p) => {
      p.rect(3, 1, 6, 10, 'acero', 1);
      p.rect(5, 3, 2, 7, 'traje', 5);
      p.rect(8, 2, 1, 9, 'acero', 4);
    },
    (p) => {
      p.rect(2, 2, 8, 8, 'amarillo', 1);
      p.rect(2, 2, 8, 1, 'amarillo', 0);
      p.rect(3, 5, 5, 1, 'rojo', 3);
      p.rect(3, 7, 4, 1, 'rojo', 3);
    },
  ];
  return bits.map((draw) => {
    const p = new Paint(POLITICA_BIT, POLITICA_BIT);
    draw(p);
    return p.outline();
  });
}
