// M14 (j5): La Fuente de Agua de Oficina, floor 4's second boss (the seed draws it instead of the
// Director), in the new style (docs/ESTILO_ARTE.md, «M14c · El estilo nuevo»), and its empty bottle.
//
// The office water cooler: a tall, narrow beige tower (yellowed, like everything bought in 2011) with
// nineteen litres of water on its head. Its face is its front: the recess for the cup is its mouth,
// with the drip tray for lower teeth and the two taps hanging from the top like fangs; over it, the
// sidelong eyes of someone who has heard everything. Jokes: the red tap that has never been hot (its
// note: «NO»), the tube of paper cones on its side, the filter light, always on, and the new bottle, a
// little greener than the last, with a paper clip in it.

import type { Canvas, RGBA } from '../../src/art/canvas.ts';
import { INK, SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { box34 } from './planta3-nuevo.ts';

export const FUENTE_W = 84;
export const FUENTE_H = 96;
/** Where its feet touch the floor (EnemyDef.anchor). */
export const FUENTE_FEET = { x: 40, y: 94 } as const;
/** Its taps, px from the feet (BossBrain.muzzle). */
export const FUENTE_TAPS = { x: 4, y: 30 } as const;
/** Frames per phase: with its bottle, without it, with the new one. */
export const FUENTE_PER_PHASE = 10;
export const FUENTE_FRAMES = { idle: [0, 1], walk: [2, 3, 4, 5], gulp: 6, cups: 7, taps: 8, filter: 9, count: 30 } as const;

type Bottle = 'full' | 'none' | 'new';
type Act = 'rest' | 'gulp' | 'cups' | 'taps' | 'filter';
interface Look {
  bottle: Bottle;
  act: Act;
  /** Which way the water leans in the bottle (−2 to 2), and how far its bubbles have gone up. */
  lean: number;
  air: number;
  bob: number;
  /** A foot off the floor (−1 the back one, 1 the front one), and how far apart they are. */
  lift: -1 | 0 | 1;
  stride: number;
}

// The tower: front 36 × 42 from (FX, FY), its side 6 deep on the left.
const DEPTH = 6;
const FX = 25;
const FY = 45;
const FW = 34;
const FH = 41;
const CX = FX + FW / 2;

/** Two sensible loafers on short steel legs. */
function feet(p: Paint, look: Look, top: number): void {
  const floor = FUENTE_FEET.y - 1;
  for (const [x, back, leg] of [[FX - 1 - look.stride, true, -1], [FX + FW - 13 + look.stride, false, 1]] as const) {
    const up = look.lift === leg ? 3 : 0;
    const y = floor - 5 - up;
    p.rect(x + 3, top, 4, Math.max(1, y - top), 'acero', back ? 4 : 3);
    p.rect(x + 3, top, 1, Math.max(1, y - top), 'acero', back ? 3 : 1);
    // The loafer: its tassel, a glint on the toe, the sole.
    p.rect(x + 1, y, 8, 2, 'polipiel', back ? 4 : 3);
    p.rect(x, y + 2, 14, 3, 'polipiel', back ? 4 : 3);
    p.rect(x + 9, y + 1, 3, 1, 'polipiel', back ? 3 : 2);
    p.rect(x + 9, y + 2, 3, 1, 'polipiel', back ? 3 : 1);
    p.rect(x + 5, y + 2, 2, 1, 'laton', 1);
    p.rect(x, y + 5, 14, 1, 'goma', 4);
  }
}

/** A white cotton glove (the one for handling the bottle), fingers curled. */
function glove(p: Paint, x: number, y: number): void {
  p.ellipsoid(x + 4, y + 4, 4.4, 4, 'abs', { dither: 0 });
  p.ellipsoid(x + 7.4, y + 1.8, 1.7, 2.2, 'abs', { dither: 0, bias: 0.1 });
  p.rect(x + 1, y + 8, 7, 2, 'azul', 3);
  p.rect(x + 1, y + 8, 7, 1, 'azul', 2);
}

/** A paper cone cup, point down, its brim towards us; `tilt` px its point leans. */
function cone(p: Paint, x: number, y: number, tilt = 0): void {
  for (let j = 0; j < 9; j++) {
    const half = 3.6 - j * 0.42;
    const cx = x + (tilt * j) / 8;
    for (let i = Math.round(cx - half); i <= Math.round(cx + half); i++) p.px(i, y + j, 'abs', i < cx - half * 0.4 ? 1 : i > cx + half * 0.5 ? 3 : 0);
  }
  p.rect(Math.round(x - 3), y - 1, 7, 1, 'rojo', 2);
  p.rect(Math.round(x - 2), y, 5, 1, 'abs', 4);
}

/** Half the bottle's width at row `y` (0 its top, BH its neck), or 0 outside. */
const BH = 33;
function bottleHalf(y: number): number {
  if (y < 0 || y >= BH) return 0;
  const r = y < 5 ? 14.5 * Math.sqrt(1 - ((5 - y) / 5.6) ** 2) : y > 25 ? 14.5 - (y - 25) * 1.45 : 14.5;
  // Two hoops pressed into the plastic.
  return y === 11 || y === 12 || y === 19 || y === 20 ? r - 1 : r;
}

/** The big bottle upside down on its head: clear plastic, the water leaning, air going up. */
function bottle(p: Paint, look: Look): void {
  const top = FY - DEPTH - BH + 6;
  const water: Material = look.bottle === 'new' ? 'turquesa' : 'azul';
  const swollen = look.act === 'gulp' ? 1 : 0;
  const level = look.bottle === 'new' ? 6 : 9;
  for (let y = 0; y < BH; y++) {
    const h = bottleHalf(y) + (y > 3 && y < 26 ? swollen : 0);
    for (let x = Math.ceil(CX - h); x < CX + h; x++) {
      const u = (x + 0.5 - CX) / h;
      const wet = y - level - (u * look.lean * 2.2) >= 0;
      const surface = wet && y - 1 - level - u * look.lean * 2.2 < 0;
      const hoop = y === 12 || y === 20;
      if (wet) {
        // Round: lighter to the left, its far side glowing with the light that comes through.
        const t = surface ? 0 : u < -0.72 ? 3 : u < -0.2 ? 2 : u < 0.45 ? 3 : u < 0.8 ? 2 : 4;
        p.px(x, top + y, water, Math.min(5, t + (hoop ? 1 : 0) + (y > 25 ? 1 : 0)));
      } else p.px(x, top + y, 'vidrio', u < -0.6 ? 2 : u > 0.7 ? 4 : hoop ? 4 : 3);
    }
  }
  // The window in the plastic, all the way down the lit side.
  for (let y = 4; y < 24; y++) if (y !== 11 && y !== 12 && y !== 19 && y !== 20) p.px(CX - 10, top + y, 'vidrio', 0);
  for (let y = 5; y < 10; y++) p.px(CX - 8, top + y, 'vidrio', 1);
  p.rect(CX - 6, top + 1, 8, 1, 'vidrio', 0);
  // Air going up.
  const bubbles: ReadonlyArray<readonly [number, number, number]> =
    look.act === 'gulp' ? [[0, 18, 5], [-6, 12, 2.6], [7, 13, 3], [4, 26, 2.4]] : look.air ? [[2, 15, 2.2], [-3, 23, 1.6]] : [[1, 22, 2], [5, 14, 1.3]];
  for (const [bx, by, r] of bubbles) {
    p.ellipsoid(CX + bx, top + by, r, r, 'cian', { dither: 0, bias: -0.1 });
    if (r > 2) p.raw(Math.round(CX + bx - r / 2), Math.round(top + by - r / 2), SHINE);
  }
  if (look.bottle === 'new') {
    // A paper clip, sunk, and something else.
    const cy = top + 22;
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [3, 1], [2, 2], [1, 2], [0, 2], [-1, 1], [4, 2], [4, 3], [3, 4], [2, 4], [1, 4]] as const) p.px(CX + 4 + x, cy + y - 5, 'acero', 1);
    for (const [x, y] of [[-7, 16], [-4, 22], [8, 21], [-9, 9 + level]] as const) p.px(CX + x, top + y, 'verde', 4);
  }
}

/** The face: eyes over the recess that is its mouth, the taps for fangs. */
function face(p: Paint, look: Look): void {
  const ey = FY + 4;
  for (const [ex, side] of [[CX - 13, -1], [CX + 2, 1]] as const) {
    p.ellipsoid(ex + 5.5, ey + 4.5, 5.8, 4.9, 'beige', { dither: 0, bias: -0.45 });
    p.ellipsoid(ex + 5.5, ey + 4.5, 4.6, 3.9, 'abs', { dither: 0, bias: 0.35 });
    if (look.act === 'filter') {
      // Shut tight: it hates this.
      p.rect(ex + 1, ey + 1, 9, 5, 'beige', 1);
      p.rect(ex + 1, ey + 6, 9, 1, 'beige', 6);
      p.px(ex + (side < 0 ? 10 : 0), ey + 5, 'beige', 5);
      continue;
    }
    const wide = look.act === 'taps' || (look.bottle === 'none' && look.act === 'rest');
    // Looking at you out of the corner of its eye (up, at what is missing, without its bottle).
    const up = look.bottle === 'none' && look.act === 'rest';
    const ix = up ? ex + 4 : ex + 6;
    const iy = up ? ey + 1 : ey + 3;
    p.rect(ix, iy, 4, 4, 'azul', look.bottle === 'new' ? 3 : 2);
    p.rect(ix, iy + 3, 4, 1, 'azul', 4);
    p.rect(ix + 1, iy + 1, 2, 2, 'pantalla', 5);
    p.raw(ix + 3, iy, SHINE);
    if (look.act === 'gulp') {
      // Holding it in: squeezed from above and below.
      p.rect(ex + 1, ey, 9, 3, 'beige', 1);
      p.rect(ex + 1, ey + 3, 9, 1, 'beige', 6);
      p.rect(ex + 1, ey + 7, 9, 2, 'beige', 1);
    } else if (!wide) {
      // The lids of someone who already knew: one half down, the other with its brow up.
      const h = side < 0 ? 4 : 2;
      p.rect(ex, ey - 1, 11, h, 'beige', 1);
      p.rect(ex, ey - 1 + h, 11, 1, 'beige', 6);
    } else p.rect(ex + 1, ey, 9, 1, 'beige', 5);
    // The brow, in the blue of the bottle's stopper.
    const by = side < 0 ? ey - 1 : ey - 3;
    if (up) p.rect(ex + 2, ey - 2, 7, 1, 'azul', 4);
    else for (let i = 0; i < 9; i++) p.rect(ex + 1 + i, by + (look.act === 'rest' ? 0 : side < 0 ? i >> 2 : (8 - i) >> 2), 1, 2, 'azul', 4);
  }
  // The recess.
  const my = FY + 16;
  const mh = 15;
  const mx = CX - 11;
  p.rect(mx - 1, my - 1, 24, mh + 2, 'beige', 4);
  p.rect(mx, my, 22, mh, 'pantalla', 5);
  p.rect(mx, my, 22, 2, 'pantalla', 4);
  p.rect(mx - 1, my + mh + 1, 24, 1, 'beige', 0);
  // The drip tray: the lower teeth.
  for (let i = 0; i < 11; i++) p.rect(mx + i * 2, my + mh - 3, 1, 3, 'acero', 2);
  p.rect(mx, my + mh - 1, 22, 1, 'acero', 4);
  // The taps: cold and «hot».
  for (const [tx, m] of [[mx + 4, 'azul'], [mx + 13, 'rojo']] as const) {
    p.rect(tx, my - 2, 5, 3, m, 2);
    p.rect(tx, my - 2, 5, 1, m, 1);
    p.rect(tx + 4, my - 1, 1, 2, m, 4);
    p.rect(tx + 1, my + 1, 3, 4, 'acero', 1);
    p.rect(tx + 3, my + 1, 1, 4, 'acero', 4);
    if (look.act === 'taps') {
      // Both open: a stream each, splashing in the tray.
      p.rect(tx + 1, my + 5, 3, mh - 7, 'cian', 1);
      p.rect(tx + 1, my + 5, 1, mh - 7, 'cian', 0);
      p.rect(tx, my + mh - 4, 5, 2, 'cian', 1);
    } else if (look.air) p.rect(tx + 1, my + 6, 2, 2, 'cian', 1);
  }
  if (look.act === 'gulp') {
    // Its mouth full to the top.
    p.rect(mx, my + 5, 22, mh - 5, 'azul', 3);
    p.rect(mx, my + 5, 22, 1, 'cian', 1);
    for (const [x, y] of [[3, 8], [9, 7], [15, 9], [19, 7]] as const) p.rect(mx + x, my + y, 2, 2, 'cian', 1);
  }
}

/** One frame. */
export function makeFuente(look: Look): Canvas {
  const p = new Paint(FUENTE_W, FUENTE_H);
  const d = look.bob;
  feet(p, look, FY + FH + d);
  const b = new Paint(FUENTE_W, FUENTE_H);
  // The back glove: low; on the bottle, steadying it, when it gulps; up in alarm without it.
  const back: Record<Act, readonly [number, number]> = { rest: [8, 62], gulp: [10, 30], cups: [7, 58], taps: [7, 52], filter: [9, 66] };
  const [gx, gy] = look.act === 'rest' && look.bottle === 'none' ? [9, 36] : back[look.act];
  if (look.act !== 'gulp') glove(b, gx, gy);
  box34(b, FX - DEPTH, FY, FW, FH, DEPTH, 'beige', { top: [0, 1], side: [4, 4], front: [1, 2, 3] });
  b.rect(FX + FW - 1, FY + 1, 1, FH - 2, 'beige', 4);
  // The grille of the compressor down its side.
  for (let y = FY + 12; y < FY + FH - 8; y += 3) b.rect(FX - 5, y - 2, 4, 1, 'beige', 6);
  // The collar the bottle sits in.
  b.ellipsoid(CX - 2, FY - 2.5, 12, 4, 'beige', { dither: 0, bias: -0.15 });
  b.ellipsoid(CX - 2, FY - 3.5, 9.5, 2.8, 'pantalla', { dither: 0, bias: -0.5 });
  if (look.bottle !== 'none') {
    const t = new Paint(FUENTE_W, FUENTE_H);
    bottle(t, look);
    b.stamp(t, -2 + Math.sign(look.lean) * (Math.abs(look.lean) > 1 ? 1 : 0), look.act === 'gulp' ? -1 : 0);
    // The front lip of the collar, over the neck.
    for (let x = -10; x <= 9; x++) b.rect(CX - 2 + x, FY - 1 + (Math.abs(x) < 7 ? 0 : -1), 1, 2, 'beige', x < -4 ? 0 : 1);
  } else {
    // The spike inside, and the last drop.
    b.rect(CX - 3, FY - 7, 2, 5, 'acero', 1);
    b.rect(CX - 1, FY - 6, 1, 4, 'acero', 4);
    b.rect(CX + 4, FY - 4, 3, 1, 'cian', 1);
    for (let x = -10; x <= 9; x++) b.rect(CX - 2 + x, FY - 1 + (Math.abs(x) < 7 ? 0 : -1), 1, 2, 'beige', x < -4 ? 0 : 1);
  }
  face(b, look);
  // The filter light: on since 2011 (it blinks while it clears it).
  b.rect(FX + FW - 5, FY + 34, 2, 2, look.act === 'filter' ? 'amarillo' : 'rojo', 1);
  b.px(FX + FW - 5, FY + 35, look.act === 'filter' ? 'amarillo' : 'rojo', 3);
  // The note on it, a corner lifting: «NO» (it does not work, it is not hot, do not ask).
  b.rect(FX + 3, FY + 33, 11, 7, 'amarillo', 1);
  b.rect(FX + 3, FY + 33, 11, 1, 'amarillo', 0);
  b.rect(FX + 12, FY + 39, 2, 1, 'amarillo', 3);
  // (Its «NO» is drawn apart, makeNota: mirrored with the body it would not read.)
  // A coffee ring somebody left, and scuffs at the foot.
  for (const [x, y] of [[18, 37], [19, 38], [21, 38], [22, 37]] as const) b.px(FX + x, FY + y, 'beige', 4);
  for (const [x, y] of [[FX + 1, FY + FH - 2], [FX + FW - 4, FY + FH - 2], [FX - 4, FY + FH - 6]] as const) b.px(x, y, 'oxido', 2);
  // The tube of paper cones on its far side: points down, always the last three.
  const tx = FX + FW;
  b.rect(tx, FY + 3, 7, 19, 'vidrio', 2);
  b.rect(tx, FY + 3, 1, 19, 'vidrio', 4);
  b.rect(tx + 5, FY + 3, 1, 19, 'vidrio', 0);
  b.rect(tx, FY + 2, 7, 1, 'acero', 1);
  if (look.act !== 'cups') for (const y of [FY + 8, FY + 12, FY + 16]) {
    b.rect(tx + 1, y, 5, 1, 'rojo', 2);
    b.rect(tx + 1, y + 1, 5, 2, 'abs', 1);
  }
  b.rect(tx + 2, FY + 22, 3, 2, 'abs', 1);
  b.px(tx + 3, FY + 24, 'abs', 3);
  if (look.act === 'gulp') glove(b, gx, gy);
  // The front glove: low; up with a hand of cones; on the cold tap; with the filter out.
  if (look.act === 'cups') {
    cone(b, 67, 35, -2);
    cone(b, 73, 37, 0);
    cone(b, 79, 41, 1);
    glove(b, 69, 46);
  } else if (look.act === 'filter') {
    // The filter: it was white.
    b.rect(69, 56, 8, 13, 'carton', 3);
    for (let y = 57; y < 68; y += 2) b.rect(69, y, 8, 1, 'carton', 4);
    b.rect(69, 56, 8, 2, 'acero', 2);
    b.rect(69, 67, 8, 2, 'acero', 3);
    b.rect(72, 60, 3, 3, 'verde', 4);
    glove(b, 68, 68);
  } else glove(b, look.act === 'taps' ? 68 : 67, look.act === 'taps' ? 48 : 66);
  p.stamp(b, 0, d);
  const out = p.outline();
  const put = (x: number, y: number, c: RGBA): void => {
    if (x >= 0 && y >= 0 && x < out.w && y < out.h && out.get(x, y)[3] === 0) out.put(x, y, c);
  };
  // Drops off the side when the water swings hard, and all over when it gulps.
  const drop: RGBA = [158, 208, 247, 220];
  if (Math.abs(look.lean) === 2 && look.bottle !== 'none') {
    const s = Math.sign(look.lean);
    for (const [x, y] of [[18, 20], [20, 24], [17, 28]] as const) put(Math.round(CX - 2 - s * x), y + d, drop);
  }
  return out;
}

/** Where the «NO» of its note goes in the frame (EnemyAnim.badge), and its size. */
export const NOTA = { x: FX + 5, y: FY + 34, w: 8, h: 4 } as const;

export function makeNota(): Canvas {
  const p = new Paint(NOTA.w, NOTA.h);
  ['#..#.###', '##.#.#.#', '#.##.#.#', '#..#.###'].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') p.raw(x, y, INK); }));
  return p.cv;
}

const REST: Look = { bottle: 'full', act: 'rest', lean: 0, air: 0, bob: 0, lift: 0, stride: 0 };

/** The sheet: FUENTE_PER_PHASE frames per phase (FUENTE_FRAMES says which). */
export function makeFuenteFrames(): Canvas[] {
  return (['full', 'none', 'new'] as const).flatMap((bottle) => {
    const r: Look = { ...REST, bottle };
    return [
      makeFuente(r),
      makeFuente({ ...r, air: 1, bob: 1 }),
      makeFuente({ ...r, lean: 1, stride: 2 }),
      makeFuente({ ...r, lean: 2, bob: -1, lift: -1, air: 1 }),
      makeFuente({ ...r, lean: -1, stride: 1, bob: 1 }),
      makeFuente({ ...r, lean: -2, bob: -1, lift: 1 }),
      makeFuente({ ...r, act: 'gulp', bob: 1 }),
      makeFuente({ ...r, act: 'cups', lean: -1 }),
      makeFuente({ ...r, act: 'taps', lean: 1 }),
      makeFuente({ ...r, act: 'filter', bob: 1 }),
    ];
  });
}

export const GARRAFA_W = 40;
export const GARRAFA_H = 30;
/** Where the bottle touches the floor (EnemyDef.anchor of `garrafa-vacia`). */
export const GARRAFA_FEET = { x: 19, y: 28 } as const;

/**
 * The empty bottle on its side, its neck to the right: 0-3 rolling (the label and the glint go
 * round), 4-5 rocking before it sets off, 6 settling.
 */
export function makeGarrafaVacia(roll: number, rock = 0): Canvas {
  const p = new Paint(GARRAFA_W, GARRAFA_H);
  const R = 11;
  const cy = GARRAFA_FEET.y - 1 - R;
  const L = 27;
  for (let x = 0; x < L; x++) {
    const hoop = x === 9 || x === 10 || x === 18 || x === 19;
    const r = (x < 4 ? R * Math.sqrt(1 - ((4 - x) / 4.6) ** 2) : x > 21 ? R - (x - 21) * 1.3 : R) - (hoop ? 1 : 0);
    const lift = rock ? Math.round(((x - L / 2) / L) * 3 * rock) : 0;
    for (let y = Math.ceil(cy - r); y < cy + r; y++) {
      const v = (y + 0.5 - cy) / r;
      const t = v < -0.75 ? 1 : v < -0.35 ? 2 : v < 0.35 ? 3 : v < 0.75 ? 4 : 5;
      p.px(3 + x, y + lift, 'azul', Math.min(5, t - 1 + (x === 10 || x === 19 ? 1 : 0)));
    }
    // See-through: the floor's dark seen across its middle, and the dregs along the bottom.
    if (x > 2 && x < 24) {
      p.px(3 + x, cy + R - 3 + lift, 'cian', 2);
      if (!hoop && x % 3) p.px(3 + x, cy - R + 2 + lift, 'azul', 0);
    }
  }
  // The label going round: «RETORNABLE», a white band with a red stripe; out of sight a quarter of the time.
  if (!rock || roll === 0) {
    const y0 = [cy - 4, cy + 2, 99, cy - 10][roll]!;
    for (let y = y0; y < y0 + 7; y++) {
      if (y < cy - R + 1 || y > cy + R - 2) continue;
      for (let x = 11; x < 18; x++) p.px(3 + x, y, y === y0 + 1 || y === y0 + 5 ? 'rojo' : 'abs', y === y0 + 1 || y === y0 + 5 ? 2 : y > cy + 3 ? 3 : 1);
    }
  }
  // The neck and its blue stopper, off.
  const nl = rock ? Math.round(1.4 * rock) : 0;
  p.rect(29, cy - 4 + nl, 4, 8, 'azul', 2);
  p.rect(29, cy - 4 + nl, 4, 1, 'azul', 0);
  p.rect(29, cy + 3 + nl, 4, 1, 'azul', 4);
  p.rect(33, cy - 5 + nl, 3, 10, 'azul', 3);
  p.rect(33, cy - 5 + nl, 3, 2, 'azul', 1);
  p.rect(35, cy - 3 + nl, 1, 6, 'pantalla', 5);
  // The glint sliding along the top.
  for (let i = 0; i < 5; i++) p.raw(8 + i + (roll % 2) * 9, cy - 8 + (rock ? Math.round(-1.2 * rock) : 0), SHINE);
  return p.outline();
}

export const makeGarrafaVaciaFrames = (): Canvas[] => [0, 1, 2, 3].map((r) => makeGarrafaVacia(r)).concat([makeGarrafaVacia(0, 1), makeGarrafaVacia(0, -1), makeGarrafaVacia(0, 0.4)]);

/** Size of each piece of its debris. */
export const FUENTE_BIT = 12;

/** What flies off it (`despiece-fuente-agua`): the two taps, a paper cone, the drip tray, the note and a shard of bottle. */
export function makeFuenteBits(): Canvas[] {
  const tap = (m: Material) => (p: Paint): void => {
    p.rect(2, 3, 8, 4, m, 2);
    p.rect(2, 3, 8, 1, m, 1);
    p.rect(9, 4, 1, 3, m, 4);
    p.rect(4, 7, 3, 4, 'acero', 1);
    p.rect(6, 7, 1, 4, 'acero', 4);
  };
  const bits: Array<(p: Paint) => void> = [
    tap('azul'),
    tap('rojo'),
    (p) => cone(p, 5.5, 2),
    (p) => {
      p.rect(1, 4, 10, 5, 'acero', 2);
      p.rect(1, 4, 10, 1, 'acero', 0);
      for (let x = 2; x < 10; x += 2) p.rect(x, 5, 1, 3, 'pantalla', 5);
    },
    (p) => {
      p.rect(2, 2, 8, 8, 'amarillo', 1);
      p.rect(2, 2, 8, 1, 'amarillo', 0);
      p.rect(8, 9, 2, 1, 'amarillo', 3);
      p.rect(3, 5, 2, 1, 'goma', 4);
      p.rect(6, 5, 3, 1, 'goma', 4);
      p.rect(3, 7, 5, 1, 'goma', 4);
    },
    (p) => {
      for (let y = 0; y < 9; y++) p.rect(2 + (y >> 2), 1 + y, 8 - y + (y >> 2), 1, 'azul', y < 2 ? 1 : 2);
      p.raw(3, 2, SHINE);
      p.raw(4, 2, SHINE);
    },
  ];
  return bits.map((draw) => {
    const p = new Paint(FUENTE_BIT, FUENTE_BIT);
    draw(p);
    return p.outline();
  });
}
