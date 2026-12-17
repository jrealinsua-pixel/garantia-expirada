// M14c (a8b): floor 1's shelving in the new style (docs/ESTILO_ARTE.md): the back wall (the
// ceiling's pipe and sprinklers, the fluorescent lamps, the pallet rack full of returns) and the
// free-standing units inside the room. Everything on a shelf is something somebody sent back:
// taped-up cardboard, product boxes with their picture, appliances that came without a box, and
// now and then a box that looks back. Used by src/art/room.ts for level 1.
//
// It is scenery, behind the fight: the goods use the middle and low tones of their ramps, and
// go one step darker the further they are from a lamp, so bullets and pickups stay brighter.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Material, type Ramp6 } from './paleta.ts';

const T = 24;
const M = MATERIALS.muro;
const AC = MATERIALS.acero;
const F = MATERIALS.suelo;
const CT = MATERIALS.carton;

/** What the goods fade to away from the lamps: the wall's deepest violet, not black. */
const DIM = mix(M[6]!, INK, 0.4);
/** The dark inside a rack, between the goods. */
export const RACK_BACK = mix(M[6]!, INK, 0.45);
const RACK_JOINT = mix(M[6]!, INK, 0.85);

/** Top edge of each plank of the back rack, and the tallest thing that fits on it. */
export const PLANKS: ReadonlyArray<{ y: number; room: number }> = [{ y: 26, room: 13 }, { y: 40, room: 10 }];

/** The back wall's height (the last row is the dark line where it meets the floor). */
const BAND = 47;

/** An appliance returned without its box. Digits: tones of its own ramp; letters, see LETTERS. */
interface Loose {
  name: string;
  ramps: readonly Material[];
  art: readonly string[];
}

const LETTERS: Readonly<Record<string, RGBA>> = {
  g: MATERIALS.goma[2]!,
  G: MATERIALS.goma[4]!,
  k: INK,
  t: MATERIALS.tostada[2]!,
  y: MATERIALS.amarillo[2]!,
  r: MATERIALS.rojo[3]!,
  c: MATERIALS.cian[3]!,
  a: AC[2]!,
  A: AC[4]!,
  v: MATERIALS.vidrio[2]!,
  V: MATERIALS.vidrio[4]!,
  u: MATERIALS.vidrio[5]!,
};

export const LOOSE: readonly Loose[] = [
  {
    name: 'tostadora',
    ramps: ['acero', 'crema', 'ororosa'],
    art: [
      '..tt..tt....',
      '.1111111112.',
      '122222222234',
      '122222222G34',
      '12yy22222234',
      '12yy22222r34',
      '233333333345',
      '.GG......GG.',
    ],
  },
  {
    name: 'hervidor',
    ramps: ['turquesa', 'granate', 'crema', 'acero'],
    art: [
      '....gg.....',
      '...1223gg..',
      '..122233.g.',
      '11222233.g.',
      '.1222234.g.',
      '..122234.G.',
      '..122233GG.',
      '..122234...',
      '.12222345..',
      '.gGGGGGGG..',
    ],
  },
  {
    name: 'plancha',
    ramps: ['azul', 'turquesa', 'violeta'],
    art: [
      '....ggggg...',
      '...g.....G..',
      '..122222233.',
      '.1222222234.',
      '122222223345',
      '123333333345',
      'aaaaaaaaaaAA',
    ],
  },
  {
    name: 'ventilador',
    ramps: ['menta', 'acero', 'crema'],
    art: [
      '..11111..',
      '.12G2G23.',
      '1G22a22G3',
      '122aka223',
      '1G22a22G3',
      '.12G2G23.',
      '..33333..',
      '....4....',
      '....4....',
      '..12234..',
      '.1222345.',
    ],
  },
  {
    name: 'radio',
    ramps: ['granate', 'hojalata', 'mostaza'],
    art: [
      '.........a...',
      '........a....',
      '1111111111112',
      '12gg222222234',
      '1gkkg22cc2234',
      '1gkkg22222234',
      '12gg22y2y2234',
      '2333333333345',
    ],
  },
  {
    name: 'batidora',
    ramps: ['violeta', 'menta', 'granate'],
    art: [
      '..ggG..',
      '.vvvvV.',
      '.vu.uVv',
      '.vu.uVV',
      '.vuuuVv',
      '.vVVVV.',
      '..vVV..',
      '.12233.',
      '1222334',
      '122y334',
      '2333345',
    ],
  },
  {
    name: 'monitor',
    ramps: ['beige', 'abs'],
    art: [
      '111111111112',
      '122222222234',
      '12GGGGGGG234',
      '12GccGGGG234',
      '12GGGGGGG234',
      '12GGGccGG234',
      '122222222r34',
      '233333333345',
      '...23345....',
    ],
  },
];

/** The picture printed on a product box (5 × 5, '#' printed). */
const PICTURES: readonly (readonly string[])[] = [
  ['..#..', '.##..', '#####', '..##.', '..#..'],
  ['.#.#.', '#####', '#####', '#####', '.#.#.'],
  ['.###.', '#.#.#', '##.##', '#.#.#', '.###.'],
  ['#####', '#...#', '#...#', '#####', '..#..'],
  ['..#..', '..#..', '.###.', '#####', '..#..'],
];

/** The colours of the product boxes: none is the enemy bullets' red or cyan at full strength. */
const BRANDS: readonly Material[] = ['azul', 'granate', 'verde', 'mostaza', 'turquesa', 'violeta', 'cartulina', 'abs'];

const faded = (c: RGBA, dim: number): RGBA => (dim > 0 ? mix(c, DIM, dim) : c);

/** A cardboard box: lit top edge, shadowed right side and foot, packing tape, maybe a label. */
function carton(S: Canvas, rng: Rng, x: number, y: number, w: number, h: number, dim: number): void {
  const c = (i: number): RGBA => faded(CT[i]!, dim);
  solid(S, x, y, w, h, CT, 2, dim);
  if (w >= 7) {
    // Tape over the top and down the front, torn at its end.
    const tx = x + Math.floor(w / 2) - 1;
    for (let j = 0; j < Math.min(3, h - 2); j++) {
      S.put(tx, y + j, c(j === 0 ? 0 : 1));
      if (j < 2) S.put(tx + 1, y + j, c(j === 0 ? 0 : 1));
    }
  }
  if (w >= 8 && h >= 7) {
    const kind = h >= 9 ? rng.int(0, 2) : rng.pick([0, 2]);
    const ly = y + h - 4;
    if (kind === 0) {
      // Shipping label, with its bar code.
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) S.put(x + 1 + i, ly + j, faded(MATERIALS.crema[2]!, dim));
      for (let i = 0; i < 3; i++) S.put(x + 1 + i, ly + 1, c(4));
      S.put(x + 4, ly, c(4));
    } else if (kind === 1) {
      // «This side up», ignored: the arrow points down.
      for (let i = 0; i < 5; i++) S.put(x + 1 + i, ly, c(4));
      for (let i = 1; i < 4; i++) S.put(x + 1 + i, ly + 1, c(4));
      S.put(x + 3, ly + 2, c(4));
      S.put(x + 3, ly - 1, c(4));
      S.put(x + 3, ly - 2, c(4));
    } else {
      // The red «returned» stamp, crooked.
      for (let i = 0; i < 4; i++) S.put(x + 1 + i, ly + 1 - (i >> 1), faded(MATERIALS.granate[2]!, dim));
    }
  }
}

/** The body shared by every box: flat face of tone `t`, a lit top and left edge, the right side and foot in shadow. */
function solid(S: Canvas, x: number, y: number, w: number, h: number, R: Ramp6, t: number, dim: number): void {
  const c = (i: number): RGBA => faded(R[Math.min(R.length - 1, i)]!, dim);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let k = t;
      if (i >= w - (w > 6 ? 2 : 1)) k = t + 1;
      else if (j === 0) k = t - 1;
      else if (j === h - 1) k = t + 1;
      if (j === h - 1 && i === w - 1) k = t + 2;
      S.put(x + i, y + j, c(k));
    }
  }
}

/** A product box: its brand's colour, a pale band with the picture of what was inside, maybe the clearance sticker. */
function product(S: Canvas, rng: Rng, x: number, y: number, w: number, h: number, dim: number): void {
  const R: Ramp6 = MATERIALS[rng.pick(BRANDS)];
  solid(S, x, y, w, h, R, 3, dim);
  if (w >= 9 && h >= 8) {
    const pic = rng.pick(PICTURES);
    const px = x + 1 + ((w - 8) >> 1);
    const py = y + 1 + ((h - 6) >> 1);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (pic[j]![i] === '#') S.put(px + i, py + j, faded(R[1]!, dim + 0.08));
  } else if (h >= 5) {
    for (let i = 1; i < w - 2; i++) S.put(x + i, y + (h >> 1), faded(R[1]!, dim + 0.12));
  }
  if (w >= 8 && rng.chance(0.3)) {
    // −70 %: nobody wanted it at that price either.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) S.put(x + w - 4 + i, y + 1 + j, faded(MATERIALS.amarillo[i + j > 3 ? 3 : 2]!, dim));
    S.put(x + w - 3, y + 2, faded(MATERIALS.granate[3]!, dim));
  }
}

/** A box with its flaps open and somebody inside, looking at the fight. */
function peeker(S: Canvas, x: number, y: number, dim: number): void {
  const w = 11;
  const h = 8;
  solid(S, x, y + 1, w, h - 1, CT, 2, dim);
  for (let i = 2; i < w - 2; i++) for (let j = 1; j < 5; j++) S.put(x + i, y + j, INK);
  // The flaps, folded out to both sides.
  for (let i = 0; i < 2; i++) {
    S.put(x - 1 + i, y + i, faded(CT[1]!, dim));
    S.put(x + w - i, y + i, faded(CT[3]!, dim));
  }
  for (const ex of [x + 3, x + 6]) {
    S.put(ex, y + 2, MATERIALS.crema[2]!);
    S.put(ex + 1, y + 2, MATERIALS.crema[2]!);
    S.put(ex, y + 3, MATERIALS.crema[1]!);
    S.put(ex + 1, y + 3, INK);
  }
}

export function loose(S: Canvas, it: Loose, R: Ramp6, x: number, y: number, dim: number): void {
  it.art.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]!;
      if (ch === '.') continue;
      const c = ch >= '0' && ch <= '9' ? R[Math.min(R.length - 1, Number(ch))]! : LETTERS[ch]!;
      S.put(x + i, y + j, faded(c, dim));
    }
  });
}

/** Fill a plank (its top edge at `y`) with returns from x0 to x1, nothing taller than `room`. */
function stock(S: Canvas, rng: Rng, x0: number, x1: number, y: number, room: number, dimAt: (x: number) => number, oddities: { peek: number }): void {
  let x = x0 + rng.int(0, 2);
  let last = '';
  while (x < x1 - 4) {
    const left = x1 - x;
    const k = rng.next();
    if (k < 0.07) {
      // A gap: something did get sold. Once.
      x += rng.int(4, 8);
      continue;
    }
    if (k < 0.3) {
      const it = rng.pick(LOOSE);
      const w = it.art[0]!.length;
      if (it.name !== last && it.art.length <= room && w <= left) {
        loose(S, it, MATERIALS[rng.pick(it.ramps)], x, y - it.art.length, dimAt(x + w / 2));
        last = it.name;
        x += w + rng.int(1, 2);
        continue;
      }
    }
    if (oddities.peek > 0 && k > 0.94 && room >= 9 && left >= 13) {
      peeker(S, x + 1, y - 8, dimAt(x + 6));
      oddities.peek--;
      x += 14;
      continue;
    }
    const w = Math.min(left, rng.int(room > 7 ? 7 : 4, room > 7 ? 14 : 8));
    const h = rng.int(Math.max(3, Math.round(room * 0.5)), Math.max(4, room - 1));
    const dim = dimAt(x + w / 2);
    if (rng.chance(0.55)) carton(S, rng, x, y - h, w, h, dim);
    else product(S, rng, x, y - h, w, h, dim);
    // A smaller one on top, where there is room.
    const over = room - h;
    if (over >= 3 && w >= 8 && rng.chance(0.6)) {
      const w2 = rng.int(4, w - 2);
      carton(S, rng, x + rng.int(0, w - w2), y - h - Math.min(over, 4), w2, Math.min(over, 4), dim);
    }
    x += w + rng.int(0, 2);
  }
}

/** A steel beam (3 px): lit lip, face, shadowed underside, with the price tags of what is above it. */
function beam(S: Canvas, rng: Rng, x0: number, x1: number, y: number, tags: boolean): void {
  for (let x = x0; x < x1; x++) {
    S.put(x, y, F[0]!);
    S.put(x, y + 1, F[2]!);
    S.put(x, y + 2, F[5]!);
  }
  if (!tags) return;
  for (let x = x0 + rng.int(6, 14); x < x1 - 6; x += rng.int(15, 30)) {
    const paper = rng.chance(0.25) ? MATERIALS.mostaza : MATERIALS.crema;
    for (let i = 0; i < 4; i++) {
      S.put(x + i, y + 1, paper[2]!);
      S.put(x + i, y + 2, paper[3]!);
    }
    S.put(x + 1, y + 1, paper[5]!);
  }
}

/** A perforated steel upright (4 px). */
function upright(S: Canvas, x: number, y0: number, y1: number): void {
  for (let y = y0; y < y1; y++) {
    S.put(x, y, F[0]!);
    S.put(x + 1, y, F[2]!);
    S.put(x + 2, y, F[3]!);
    S.put(x + 3, y, F[6]!);
    if ((y - y0) % 4 === 2) S.put(x + 1, y, F[6]!);
  }
}

/** The ceiling over the back wall: a round steel pipe with its couplings. */
export function ceilingPipe(S: Canvas, w: number): void {
  for (let x = 0; x < w; x++) {
    S.put(x, 0, M[6]!);
    S.put(x, 1, M[6]!);
    [AC[3]!, AC[4]!, AC[4]!, AC[5]!, AC[6]!].forEach((c, j) => S.put(x, 2 + j, c));
    S.put(x, 7, RACK_JOINT);
  }
  for (let x = 30; x < w - 6; x += 90) {
    // Coupling: one pixel fatter than the pipe, with two bolts.
    for (let i = 0; i < 6; i++) [AC[2]!, AC[3]!, AC[4]!, AC[4]!, AC[5]!, AC[6]!, AC[6]!].forEach((c, j) => S.put(x + i, 1 + j, i === 5 ? AC[6]! : c));
    S.put(x + 1, 3, AC[1]!);
    S.put(x + 3, 3, AC[1]!);
  }
}

/** The sprinklers hanging from the pipe, in front of the rack (painted after it). */
export function sprinklers(S: Canvas, w: number): void {
  for (let x = 78; x < w - 6; x += 90) {
    // Sprinkler: has not been inspected since the fire drill.
    S.put(x, 7, AC[4]!);
    S.put(x, 8, MATERIALS.laton[1]!);
    S.put(x - 1, 9, MATERIALS.laton[2]!);
    S.put(x, 9, MATERIALS.laton[2]!);
    S.put(x + 1, 9, MATERIALS.laton[3]!);
  }
}

/** A fluorescent lamp (44 × 4) hanging from the pipe by two wires: steel housing, the lit tube, its end caps. */
export function tubeLamp(S: Canvas, x: number, y: number): void {
  for (const i of [6, 37]) S.put(x + i, y - 1, AC[2]!);
  const tube = mix(SHINE, MATERIALS.amarillo[0]!, 0.7);
  for (let i = 0; i < 44; i++) {
    const cap = i < 2 || i > 41;
    S.put(x + i, y, AC[2]!);
    S.put(x + i, y + 1, cap ? AC[4]! : AC[3]!);
    S.put(x + i, y + 2, cap ? AC[4]! : SHINE);
    S.put(x + i, y + 3, cap ? AC[5]! : tube);
  }
}

/**
 * The pallet rack along the back wall, from x0 to x1 (rows 8–46): the dark blockwork behind,
 * the goods on two planks, the beams with their tags, the uprights, and under the last beam the
 * rack's feet. `lamps`: the centres of the lamps above, the goods fade away from them. No upright
 * where the north door goes (`door`, from x to x), or its tip would show over the frame.
 */
export function backRack(S: Canvas, rng: Rng, x0: number, x1: number, lamps: readonly number[], door: readonly [number, number] | null = null): void {
  for (let y = 8; y < BAND; y++) {
    for (let x = x0; x < x1; x++) {
      const course = Math.floor(y / 8);
      S.put(x, y, y % 8 === 0 || (x + (course % 2) * 12) % 24 === 0 ? RACK_JOINT : RACK_BACK);
    }
  }
  const dimAt = (x: number): number => {
    const d = Math.min(999, ...lamps.map((l) => Math.abs(l - x)));
    return d < 34 ? 0 : d < 70 ? 0.14 : 0.26;
  };
  const oddities = { peek: 1 };
  const bays = Math.max(1, Math.round((x1 - x0) / 72));
  const at = (i: number): number => Math.round(x0 + ((x1 - x0 - 4) * i) / bays);
  for (const { y, room } of PLANKS) {
    for (let i = 0; i < bays; i++) stock(S, rng, at(i) + 4, at(i + 1), y, room, dimAt, oddities);
    beam(S, rng, x0, x1, y, true);
    // The beam's shadow on what stands under it.
    if (y + 3 < 40) for (let x = x0; x < x1; x++) S.put(x, y + 3, mix(S.get(x, y + 3), DIM, 0.6));
  }
  for (let i = 0; i <= bays; i++) {
    if (door && at(i) + 4 > door[0] - 2 && at(i) < door[1] + 2) continue;
    upright(S, at(i), 10, BAND);
    // Its foot, bolted to the floor.
    for (let k = -1; k < 5; k++) S.put(at(i) + k, BAND - 1, k < 2 ? AC[3]! : AC[5]!);
  }
}

/** Which sides of a free-standing unit's tile are open floor (`front`: below it, the side with the shelves). */
export interface UnitSides {
  front: boolean;
  up: boolean;
  left: boolean;
  right: boolean;
}

/**
 * One tile of a free-standing unit (an interior wall): the sheet-steel top seen from above,
 * bevelled on its open edges, with a box left up there now and then; and on the tiles with floor
 * below, 17 px of front: the uprights at its ends, two planks of small goods and the base.
 */
export function shelfUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 7 : T;
  const top = mix(AC[4]!, F[2]!, 0.45);
  const lit = mix(AC[3]!, F[1]!, 0.4);
  const low = mix(AC[5]!, F[3]!, 0.3);
  S.rect(x, y, T, topH, top);
  // The sheets' seam every tile, and the bevel where the top ends.
  if (!o.left) for (let j = 0; j < topH; j++) S.put(x, y + j, low);
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y + 1, lit);
  if (o.left) for (let j = 1; j < topH; j++) S.put(x + 1, y + j, lit);
  if (o.right) for (let j = 2; j < topH; j++) S.put(x + T - 2, y + j, low);
  if (o.front) {
    for (let i = 0; i < T; i++) S.put(x + i, y + topH - 1, lit);
  }
  if (!o.front && rng.chance(0.75)) topBox(S, rng, x + rng.int(3, 7), y + rng.int(3, 5));
  if (o.front) {
    const fy = y + topH;
    const x0 = x + (o.left ? 3 : 0);
    const x1 = x + T - (o.right ? 3 : 0);
    for (let j = fy; j < y + T; j++) for (let i = x; i < x + T; i++) S.put(i, j, RACK_BACK);
    const none = { peek: 0 };
    for (const [plank, room] of [[fy + 8, 7], [fy + 15, 5]] as const) {
      stock(S, rng, x0, x1, plank, room, () => 0.06, none);
      for (let i = x; i < x + T; i++) {
        S.put(i, plank, F[0]!);
        if (plank + 1 < y + T) S.put(i, plank + 1, F[4]!);
      }
    }
    // The shadow the top throws on the first row of goods.
    for (let i = x; i < x + T; i++) S.put(i, fy, INK);
    for (let j = fy; j < y + T; j++) {
      if (o.left) {
        S.put(x + 1, j, F[0]!);
        S.put(x + 2, j, F[3]!);
      }
      if (o.right) {
        S.put(x + T - 3, j, F[1]!);
        S.put(x + T - 2, j, F[4]!);
      }
    }
    for (let i = x; i < x + T; i++) S.put(i, y + T - 1, INK);
  }
  // Ink round the open sides: a solid thing, not a pattern on the floor.
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}

/** A cardboard box on top of a unit, seen from above: its lid with the tape across, a sliver of front, its shadow. */
function topBox(S: Canvas, rng: Rng, x: number, y: number): void {
  const w = rng.int(11, 14);
  const d = rng.int(7, 9);
  for (let j = 2; j < d + 5; j++) for (let i = 2; i < w + 2; i++) S.put(x + i, y + j, mix(AC[5]!, F[4]!, 0.5));
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) S.put(x + i, y + j, CT[j === 0 || i === 0 ? 1 : i === w - 1 ? 3 : 2]!);
    S.put(x + (w >> 1), y + j, CT[1]!);
    S.put(x + (w >> 1) + 1, y + j, CT[1]!);
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < w; i++) S.put(x + i, y + d + j, CT[j === 0 ? 4 : i === w - 1 || j === 3 ? 4 : 3]!);
}
