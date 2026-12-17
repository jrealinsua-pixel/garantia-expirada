// Floor 3 (Juguetería) tile set: the toy department, one floor above Informática. Interlocking
// EVA foam mats in faded primary colours (some missing, showing the concrete), a toy road rug
// across the aisles, tall shelves of boxed toys with plastic windows and prices crossed out again
// and again, cloud wallpaper peeling off the back wall, a bunting garland instead of a cable tray.
// Dominant colour: warm (faded reds and mustards). Used by the room painter (src/art/room.ts)
// when it paints a room of level 3; drawn with the room's seeded RNG.
//
// Same rule as the floors below: floor decoration stays low-contrast and about as dark as theirs,
// so it never competes with the bullets (red and cyan with a white core, the player's orange).
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { K, WHITE } from './lib.ts';
import { shade, stencil, type RoomStyle } from './warehouse.ts';

/** Faded EVA foam colours: red, mustard, blue, green, pink. Weighted so the floor reads warm. */
export const EVA: ReadonlyArray<{ c: RGBA; w: number }> = [
  { c: hx('#5f4142'), w: 30 },
  { c: hx('#574d36'), w: 26 },
  { c: hx('#3a4659'), w: 17 },
  { c: hx('#3f4b3e'), w: 14 },
  { c: hx('#5a4352'), w: 13 },
];

export const C = {
  concrete: hx('#3d3c40'),
  wall: hx('#291d2b'),
  seam: hx('#1e1520'),
  paint: [236, 156, 186, 110] as RGBA,
  dash: hx('#7d4a64'),
  frame: hx('#8a6a8c'),
  frameDark: hx('#523e56'),
  /** Warm, slightly pink shop light. */
  light: [255, 214, 196] as const,
  sky: hx('#2f3a58'),
  cloud: hx('#46506e'),
  cloudHi: hx('#58627f'),
  plaster: hx('#4c4238'),
};

/** The colour of a mat, different from the mats to its left and above (passed in). */
export function pickMat(rng: Rng, avoid: ReadonlyArray<RGBA | undefined>): RGBA {
  for (let i = 0; i < 8; i++) {
    let v = rng.next() * 100;
    let pick = EVA[0]!.c;
    for (const e of EVA) {
      if (v < e.w) {
        pick = e.c;
        break;
      }
      v -= e.w;
    }
    if (!avoid.includes(pick)) return pick;
  }
  return EVA.find((e) => !avoid.includes(e.c))!.c;
}

export type MatVariant = 'plain' | 'missing' | 'letter' | 'chewed' | 'faded' | 'sticker';

/** Picks the variation of a mat. Missing mats are rare (and commoner in the forgotten rooms). */
export function pickMatVariant(rng: Rng, style: RoomStyle): MatVariant {
  const v = rng.next();
  const old = style === 'secret' ? 2 : 1;
  if (v < 0.025 * old) return 'missing';
  if (v < 0.07 * old) return 'chewed';
  if (v < 0.11) return 'faded';
  if (v < 0.16) return 'letter';
  if (v < 0.18) return 'sticker';
  return 'plain';
}

/** A tiny 3×5 font scaled ×2, for the letters cut out of the alphabet mats. */
export function bigLetter(S: Canvas, x: number, y: number, ch: string, c: RGBA): void {
  const tmp = new Canvas(8, 9);
  stencil(tmp, 0, 2, ch, [255, 255, 255, 255]);
  for (let j = 0; j < tmp.h; j++) {
    for (let i = 0; i < tmp.w; i++) {
      if (tmp.get(i, j)[3] === 0) continue;
      S.rect(x + i * 2, y + j * 2, 2, 2, c);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

const CRAYONS = ['#c4473f', '#3f74bd', '#4b9a4e', '#d9a52a', '#8a4fa8'];

/** A crayon scribble: a waxy zigzag somebody left on the mats. */
export function crayonScribble(S: Canvas, rng: Rng, cx: number, cy: number): void {
  const c = hx(rng.pick(CRAYONS));
  const col: RGBA = [c[0], c[1], c[2], 78];
  let x = cx - rng.int(6, 10);
  let y = cy;
  const n = rng.int(14, 24);
  let up = rng.chance(0.5);
  for (let i = 0; i < n; i++) {
    S.set(x, y, col);
    S.set(x, y + 1, col);
    x += 1;
    y += up ? -1 : 1;
    if (rng.chance(0.3) || Math.abs(y - cy) > 4) up = !up;
  }
}

/** Glitter: it never comes off. Pastel specks scattered in a patch. */
export function glitter(S: Canvas, rng: Rng, cx: number, cy: number, r: number): void {
  const cols: RGBA[] = [[246, 196, 220, 0], [190, 220, 246, 0], [246, 232, 160, 0], [210, 246, 210, 0]];
  for (let k = 0; k < r * 2; k++) {
    const a = rng.next() * Math.PI * 2;
    const d = Math.sqrt(rng.next()) * r;
    const c = rng.pick(cols);
    S.set(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6), [c[0], c[1], c[2], rng.int(50, 95)]);
  }
}

/**
 * A loose building brick (you step on it once), flat and faded into the mat: half the size of the
 * pieces a Cubo de Piezas throws and without their outline and shadow, so it never passes for one.
 */
export function brick(S: Canvas, rng: Rng, x: number, y: number): void {
  const c = hx(rng.pick(['#9a3a36', '#3f66a6', '#c2a23a', '#3f7a42', '#d3d8e4']));
  const a: RGBA = [c[0], c[1], c[2], 120];
  S.rect(x, y, 4, 3, a);
  S.set(x + 1, y, shade(a, 30));
  S.set(x + 3, y, shade(a, 30));
  S.rect(x, y + 2, 4, 1, shade(a, -40));
}

/** A marble that rolled under everything. */
export function marble(S: Canvas, rng: Rng, x: number, y: number): void {
  const c = hx(rng.pick(['#5f93d4', '#58b45a', '#e88fa4', '#69dbd8']));
  S.rect(x, y, 2, 2, [c[0], c[1], c[2], 170]);
  S.set(x, y, [255, 255, 255, 150]);
}

/** The toy road rug across the room: tarmac grey, kerbs, a dashed centre line, a zebra crossing. */
export function roadRug(S: Canvas, rng: Rng, x: number, y: number, len: number, vertical: boolean): void {
  const W = 14;
  const road: RGBA = [44, 44, 52, 150];
  const kerb: RGBA = [150, 150, 160, 90];
  const line: RGBA = [226, 214, 170, 95];
  const zebra = rng.int(30, Math.max(31, len - 40));
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < W; k++) {
      let c = k === 0 || k === W - 1 ? kerb : road;
      if ((k === 6 || k === 7) && Math.floor(i / 5) % 2 === 0) c = line;
      if (i >= zebra && i < zebra + 9 && k > 1 && k < W - 2 && (k >> 1) % 2 === 0) c = line;
      if (vertical) S.set(x + k, y + i, c);
      else S.set(x + i, y + k, c);
    }
  }
}

/** Confetti for the shop window of the boss: paper bits of every colour, more at the back. */
export function confetti(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.round(((x1 - x0) * (y1 - y0)) / 140);
  const cols = ['#e88fa4', '#f6c431', '#5f93d4', '#58b45a', '#f4f1e8', '#d9782a'];
  for (let i = 0; i < n; i++) {
    const x = rng.int(x0, x1 - 2);
    const y = y0 + Math.floor((y1 - y0) * rng.next() ** 1.4);
    const c = hx(rng.pick(cols));
    const a: RGBA = [c[0], c[1], c[2], rng.int(55, 100)];
    if (rng.chance(0.5)) S.rect(x, y, 2, 1, a);
    else S.rect(x, y, 1, 2, a);
  }
}

// ---------------------------------------------------------------------------------------------
// Walls and ceiling.

/** «Antes 59 · antes 49 · ahora 49»: a price board with every price crossed out. */
export function priceBoard(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x - 1, y - 1, 24, 13, K);
  S.rect(x, y, 22, 11, hx('#e9e3d2'));
  S.rect(x, y, 22, 1, WHITE);
  const a = rng.int(5, 9);
  const b = rng.int(1, a - 1);
  stencil(S, x + 2, y + 3, `${a}9`, hx('#3a3550'));
  S.rect(x + 1, y + 4, 9, 1, hx('#e0453b'));
  stencil(S, x + 12, y + 3, `${b}9`, hx('#3a3550'));
  S.rect(x + 11, y + 4, 9, 1, hx('#e0453b'));
  S.rect(x + 3, y + 8, 16, 1, hx('#c2a23a'));
}
