// M14c (a8g): floor 6 (the Taller de Reacondicionado) in the new style (docs/ESTILO_ARTE.md): the
// octagonal tiles with their small green inserts (`baldosa`) and their variations, the corrugated sheet of the
// side and front walls (`nave`), the painted steel kerb, the compressed-air line, the safety
// posters, the roof truss with its crane rail, and the workshop along the back wall: benches with
// something open on them, bins of parts, the «antes / después» stand, and the machines that make a
// returned product new (or look it). Inside the room, the wire cages full of spare parts. Used by
// src/art/room.ts for level 6 and up; the paint on the floor, the litter and the entrance's light
// box stay in src/art/taller.ts.
//
// Same rules as the other floors: the floor dark and flat, the back wall in the middle and low tones.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Ramp6 } from './paleta.ts';
import type { WorkshopVariant } from './taller.ts';
import { stencil, stencilWidth } from './warehouse.ts';
import type { UnitSides } from './almacen-estanterias.ts';

const T = 24;
const B = MATERIALS.baldosa;
const V = MATERIALS.nave;
const AC = MATERIALS.acero;
const CR = MATERIALS.crema;
const AZ = MATERIALS.azul;
const MO = MATERIALS.mostaza;
const GR = MATERIALS.granate;
const VE = MATERIALS.verde;
const GO = MATERIALS.goma;
const LA = MATERIALS.laton;
const MQ = MATERIALS.maquinaria;
const OX = MATERIALS.oxido;
const DEEP = V[6]!;
type Tone = (c: RGBA) => RGBA;
const dimmer = (dim: number): Tone => (c) => mix(c, DEEP, dim);

/** Fill an ellipse; `paint` gets the pixel and how far out it is (0 the centre, 1 the rim). */
function oval(cx: number, cy: number, rx: number, ry: number, paint: (x: number, y: number, d: number) => void): void {
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    for (let i = -Math.ceil(rx); i <= rx; i++) {
      const d = (i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2;
      if (d <= 1) paint(cx + i, cy + j, d);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The floor.

/** The tone of the tile at (c, r): three batches, told apart by where it lies (the two shades of one alternate). */
export function quarry(c: number, r: number): RGBA {
  const n = (((c * 7 + r * 5 + c * r * 3) % 11) + 11) % 11;
  return n === 5 ? mix(B[3]!, B[2]!, 0.28) : (c + r) % 2 === 0 ? mix(B[3]!, B[4]!, 0.3) : B[3]!;
}

/** How much of each corner of a tile the little square inserts take (along each edge, in px). */
export const CUT = 5;

/**
 * A cell of floor: an octagonal tile, flat, the joint on its top and left (shared with the next
 * ones), a lit edge inside it, and at the corners a quarter of the four small dark green inserts.
 * (Laid in running bond, 24 × 12, they were tried first: seen from above, a brick wall lying down.)
 */
export function tiles(S: Canvas, x: number, y: number): void {
  const c = Math.floor(x / T);
  const r = Math.floor(y / T);
  const base = quarry(c, r);
  S.rect(x, y, T, T, base);
  const lit = mix(base, B[2]!, 0.5);
  for (let i = 0; i < T; i++) {
    S.put(x + i, y + 1, lit);
    S.put(x + 1, y + i, lit);
    S.put(x + i, y, B[5]!);
    S.put(x, y + i, B[5]!);
  }
  for (let j = 0; j <= CUT; j++) {
    for (let i = 0; i <= CUT - j; i++) {
      const rim = i + j === CUT;
      // The four corners, each a quarter of its insert: the joint round it, the light on its top left.
      S.put(x + i, y + j, rim ? B[5]! : V[4]!);
      if (i > 0) S.put(x + T - i, y + j, rim ? B[5]! : V[4]!);
      if (j > 0) S.put(x + i, y + T - j, rim ? B[5]! : V[4]!);
      if (i > 0 && j > 0) S.put(x + T - i, y + T - j, rim ? B[5]! : i + j === CUT - 1 ? V[3]! : V[4]!);
    }
  }
  // What is left of the glaze, on one tile of every few.
  if ((c * 3 + r) % 5 === 0) {
    S.rect(x + 8, y + 4, 5, 1, B[2]!);
    S.rect(x + 6, y + 5, 2, 1, B[2]!);
  }
}

export function paintTiles(S: Canvas, rng: Rng, x: number, y: number, v: WorkshopVariant): void {
  switch (v) {
    case 'grease': {
      // Grease trodden into the glaze: two flat blots run together, and the sweep of the rag that
      // only spread it. No sheen and no tail: with them it looked like a cannonball.
      const cx = x + rng.int(9, 11);
      const cy = y + rng.int(9, 14);
      const flip = rng.chance(0.5) ? -1 : 1;
      const spots = new Map<string, number>();
      const blot = (bx: number, by: number, rx: number, ry: number, a: number): void => oval(bx, by, rx, ry, (px, py) => spots.set(`${px},${py}`, Math.max(a, spots.get(`${px},${py}`) ?? 0)));
      blot(cx, cy, 6, 3, 0.45);
      blot(cx + 4, cy + 3 * flip, 4, 2, 0.45);
      blot(cx - 1, cy, 3, 1, 0.75);
      for (const [k, a] of spots) {
        const [px, py] = k.split(',').map(Number) as [number, number];
        S.put(px, py, mix(S.get(px, py), B[6]!, a));
      }
      for (let i = 0; i < 12; i++) S.put(x + 6 + i, cy + flip * (-5 + Math.round(((i - 6) / 6) ** 2 * 2)), mix(B[3]!, B[6]!, 0.25));
      break;
    }
    case 'chipped': {
      // Cracked from side to side, and a flake gone on the way: the clay under the glaze. One line only: with cracks going out from a blow in the middle, it was a spider.
      const down = rng.chance(0.5);
      let py = y + (down ? 8 : 15);
      for (let i = 1; i < T; i++) {
        S.put(x + i, py, B[6]!);
        S.put(x + i, py + 1, mix(B[3]!, B[2]!, 0.5));
        if (i % 5 === 4 || rng.chance(0.12)) py += down ? 1 : -1;
      }
      // The flake that came off on the way.
      const fx = x + rng.int(7, 13);
      const fy = y + (down ? 10 : 13);
      S.rect(fx, fy, 4, 2, mix(B[4]!, OX[3]!, 0.25));
      S.rect(fx + 1, fy + 2, 2, 1, mix(B[4]!, OX[3]!, 0.25));
      break;
    }
    case 'drain': {
      // A square steel drain, set across the joints, and the dirt that gathers round it.
      S.rect(x + 4, y + 4, 17, 17, mix(B[4]!, B[5]!, 0.5));
      S.rect(x + 5, y + 5, 15, 15, AC[5]!);
      S.rect(x + 5, y + 5, 15, 1, AC[3]!);
      S.rect(x + 5, y + 5, 1, 15, AC[3]!);
      S.rect(x + 7, y + 7, 11, 11, INK);
      for (let j = 8; j < 18; j += 3) {
        S.rect(x + 7, y + j, 11, 1, AC[4]!);
        S.rect(x + 7, y + j + 1, 11, 1, AC[6]!);
      }
      S.rect(x + 12, y + 7, 1, 11, AC[4]!);
      break;
    }
    case 'bolts': {
      // Where a machine stood until somebody sold it: its clean footprint and the four studs.
      S.rect(x + 3, y + 4, 18, 16, mix(B[3]!, B[2]!, 0.4));
      S.rect(x + 3, y + 4, 18, 1, B[4]!);
      S.rect(x + 3, y + 4, 1, 16, B[4]!);
      for (const [i, j] of [[5, 6], [17, 6], [5, 16], [17, 16]] as const) {
        S.rect(x + i, y + j, 3, 3, B[6]!);
        S.rect(x + i, y + j, 2, 2, AC[4]!);
        S.put(x + i, y + j, AC[2]!);
      }
      break;
    }
    case 'gone': {
      // The tile is missing: its octagon of mortar, combed, with a thin step of shadow (darker, it was a pit to fall into).
      for (let j = 1; j < T; j++) {
        const inset = Math.max(0, CUT + 1 - j, j - (T - CUT - 1) + (j > T - CUT - 1 ? 0 : -1));
        const x0 = x + Math.max(1, inset);
        const w = T - Math.max(1, inset) - Math.max(0, inset - 1);
        S.rect(x0, y + j, w, 1, j % 4 === 3 ? mix(B[4]!, B[5]!, 0.6) : B[4]!);
        if (j === 1) S.rect(x0, y + j, w, 1, B[6]!);
        else S.put(x0, y + j, B[5]!);
      }
      // The piece that stayed stuck.
      for (let j = 0; j < 5; j++) S.rect(x + 17 - j, y + 14 + j, j + 2, 1, j === 0 ? B[2]! : B[3]!);
      break;
    }
    case 'solder': {
      // Drops of solder, gone cold where they fell, each with its little burn.
      for (let n = rng.int(4, 5), k = 0; k < n; k++) {
        const sx = x + 3 + k * 4 + rng.int(0, 1);
        const sy = y + rng.int(4, T - 6);
        S.rect(sx, sy, 3, 3, B[5]!);
        S.rect(sx, sy, 2, 2, AC[4]!);
        S.put(sx, sy, AC[2]!);
      }
      break;
    }
    default:
  }
}

/** A pool of oil with its sheen, and the drips of whoever carried the thing away. */
export function oilPool(S: Canvas, rng: Rng, cx: number, cy: number): void {
  const rx = rng.int(5, 9);
  const ry = Math.max(2, Math.round(rx / 2.4));
  oval(cx, cy, rx, ry, (px, py, d) => S.put(px, py, mix(S.get(px, py), B[6]!, d > 0.65 ? 0.45 : 0.8)));
  S.rect(cx - Math.round(rx / 2), cy - 1, 3, 1, mix(B[2]!, MATERIALS.violeta[3]!, 0.25));
  const dx = rng.pick([-1, 1]);
  let x = cx + dx * (rx + 2);
  for (let i = rng.int(2, 4); i > 0; i--) {
    for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) S.put(x + ox, cy + oy, mix(S.get(x + ox, cy + oy), B[6]!, 0.55));
    x += dx * rng.int(4, 7);
  }
}

// ---------------------------------------------------------------------------------------------
// Side and front walls.

/** The top of the side and front walls: corrugated sheet, its overlap every two tiles with the screws, a patch or some rust. */
export function wallTop(S: Canvas, rng: Rng, x: number, y: number): void {
  for (let i = 0; i < T; i++) S.rect(x + i, y, 1, T, [V[3]!, V[4]!, V[4]!, V[4]!, V[4]!, V[5]!, V[6]!, V[6]!][i % 8]!);
  if (Math.floor(y / T) % 2 === 0) {
    S.rect(x, y, T, 1, V[6]!);
    S.rect(x, y + 1, T, 1, V[3]!);
    for (let i = 2; i < T; i += 8) S.rect(x + i, y + 3, 2, 1, AC[4]!);
  }
  const k = rng.next();
  if (k < 0.035) {
    // Patched with a piece of another shed.
    S.rect(x + 5, y + 7, 14, 12, INK);
    S.rect(x + 5, y + 7, 13, 11, V[4]!);
    S.rect(x + 5, y + 7, 13, 1, V[2]!);
    for (const [i, j] of [[6, 9], [16, 9], [6, 16], [16, 16]] as const) S.put(x + i, y + j, AC[3]!);
  } else if (k < 0.16) {
    // Rust running down from a screw.
    const i = rng.int(0, 2) * 8 + 2;
    S.rect(x + i, y + 4, 2, rng.int(6, 11), mix(V[4]!, OX[2]!, 0.4));
    S.rect(x + i, y + 4, 2, 2, mix(V[4]!, OX[1]!, 0.5));
  }
}

/** The kerb (5 px): a steel angle painted green, chipped to the metal, with its foot on the tiles. */
export function skirting(S: Canvas, x: number, y: number, w: number, h: number, vertical: boolean, flip = false): void {
  const tone: readonly RGBA[] = [V[0]!, V[1]!, V[2]!, V[4]!, B[6]!];
  const len = vertical ? h : w;
  for (let i = 0; i < len; i++) {
    const chip = i % 61 > 52 || i % 37 > 34;
    for (let k = 0; k < 5; k++) {
      const c = i % 72 === 71 && k < 4 ? V[5]! : chip && k < 3 ? AC[k + 1]! : tone[k]!;
      if (vertical) S.put(x + (flip ? 4 - k : k), y + i, c);
      else S.put(x + i, y + k, c);
    }
  }
}

/** The corner piece of the kerb (5 × 5), bolted. */
export function cornerPiece(S: Canvas, x: number, y: number): void {
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) S.put(x + i, y + j, j === 0 || i === 0 ? AC[1]! : j === 4 || i === 4 ? AC[5]! : AC[3]!);
  S.put(x + 2, y + 2, INK);
}

/** The compressed-air line down a side wall: the blue pipe and its clamps, a coupler with its coiled hose, a gauge in the red. */
export function airLine(S: Canvas, x: number, y0: number, y1: number, skip: (y: number) => boolean): void {
  for (let y = y0; y < y1; y++) {
    if (skip(y)) continue;
    for (let k = 0; k < 4; k++) S.put(x + k, y, [AZ[2]!, AZ[3]!, AZ[4]!, INK][k]!);
  }
  for (let y = y0 + 8, n = 0; y < y1 - 18; y += 40, n++) {
    if (skip(y) || skip(y + 17) || skip(y + 8)) continue;
    S.rect(x - 1, y, 6, 3, AC[4]!);
    S.rect(x - 1, y, 6, 1, AC[2]!);
    if (n % 3 === 1) {
      // The gauge: well past the mark since the first day.
      oval(x + 2, y + 10, 4, 4, (px, py, d) => S.put(px, py, d > 0.75 ? INK : CR[2]!));
      S.rect(x + 4, y + 11, 2, 1, GR[2]!);
      S.put(x + 2, y + 10, INK);
      S.put(x + 3, y + 9, INK);
    } else {
      S.rect(x + 4, y + 6, 4, 2, LA[1]!);
      S.rect(x + 4, y + 7, 4, 1, LA[2]!);
      for (let j = 0; j < 4; j++) {
        S.rect(x + 5, y + 8 + j * 2, 4, 1, MO[2]!);
        S.rect(x + 5, y + 9 + j * 2, 4, 1, MO[4]!);
      }
      S.rect(x + 7, y + 16, 2, 2, AC[3]!);
    }
  }
}

/** A safety poster (12 × 15): the blue circle of what is compulsory (here, earplugs: so you do not hear the customers). */
export function safetyPoster(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x - 1, y - 1, 12, 15, INK);
  S.rect(x, y, 10, 13, CR[2]!);
  S.rect(x, y + 12, 10, 1, CR[4]!);
  const forbidden = rng.chance(0.5);
  oval(x + 5, y + 4, 4, 4, (px, py, d) => S.put(px, py, forbidden ? (d > 0.6 ? GR[2]! : CR[1]!) : AZ[3]!));
  if (forbidden) {
    // No spanners: repairing is forbidden.
    for (let i = -2; i <= 2; i++) S.put(x + 5 + i, y + 4 + i, INK);
    for (let i = -2; i <= 2; i++) S.put(x + 5 + i, y + 4 - i, GR[2]!);
  } else {
    S.rect(x + 4, y + 2, 3, 4, CR[1]!);
    S.rect(x + 3, y + 3, 1, 3, MO[1]!);
    S.rect(x + 7, y + 3, 1, 3, MO[1]!);
  }
  S.rect(x + 1, y + 9, 8, 1, AC[4]!);
  S.rect(x + 1, y + 11, 5, 1, AC[4]!);
}

// ---------------------------------------------------------------------------------------------
// The roof and the back wall.

/** The roof (rows 0–9): a lattice truss and, under it, the yellow rail of the crane, with its load limit. */
export function truss(S: Canvas, w: number): void {
  for (let x = 0; x < w; x++) {
    S.put(x, 0, V[4]!);
    S.put(x, 1, AC[4]!);
    for (let y = 2; y < 6; y++) S.put(x, y, INK);
    // The braces, one lit and one in shade.
    const k = x % 12;
    const y = k < 6 ? 2 + Math.floor((k * 4) / 6) : 5 - Math.floor(((k - 6) * 4) / 6);
    S.put(x, y, k < 6 ? AC[4]! : AC[5]!);
    S.put(x, 6, MO[3]!);
    S.put(x, 7, MO[4]!);
    S.put(x, 8, MO[5]!);
    S.put(x, 9, V[6]!);
  }
  for (let x = 30; x < w - 20; x += 120) {
    S.rect(x, 0, 5, 6, AC[5]!);
    S.rect(x, 0, 5, 1, AC[3]!);
    S.put(x + 1, 3, AC[2]!);
    S.put(x + 3, 3, AC[2]!);
  }
}

/** A fluorescent batten (44 px) on two chains; the last third of the tube, on its way out. */
export function lamp(S: Canvas, x: number, y: number): void {
  for (const cx of [x + 5, x + 38]) for (let j = 6; j < y; j++) S.put(cx, j, j % 2 ? AC[1]! : AC[4]!);
  S.rect(x, y, 44, 2, AC[3]!);
  S.rect(x, y, 44, 1, AC[1]!);
  S.rect(x, y + 1, 1, 4, AC[4]!);
  S.rect(x + 43, y + 1, 1, 4, AC[4]!);
  S.rect(x + 1, y + 2, 42, 3, SHINE);
  S.rect(x + 1, y + 4, 42, 1, VE[0]!);
  S.rect(x + 32, y + 2, 11, 3, mix(VE[0]!, AC[3]!, 0.45));
  S.rect(x + 38, y + 2, 5, 3, AC[4]!);
  S.rect(x + 1, y + 5, 36, 1, mix(VE[0]!, V[4]!, 0.65));
}

/** The bare back wall (rows 10–46) from x0 to x1: sheet metal, the girders, and the dado of white tiles that nobody calls white. */
export function wallPaint(S: Canvas, x0: number, x1: number): void {
  for (let x = x0; x < x1; x++) {
    const k = x % 8;
    for (let y = 10; y < 33; y++) S.put(x, y, y === 10 ? V[6]! : k === 0 ? mix(V[3]!, V[2]!, 0.4) : k > 5 ? V[5]! : V[4]!);
    for (let y = 33; y < 47; y++) {
      const row = y - 34;
      const joint = y === 33 || row % 6 === 5 || (x + (Math.floor(row / 6) % 2) * 5) % 10 === 0;
      S.put(x, y, y === 33 ? V[2]! : y === 46 ? B[6]! : joint ? B[5]! : row % 6 === 0 ? B[2]! : B[3]!);
    }
  }
  // Every 96 px, the steel column that holds the roof.
  for (let x = Math.ceil(x0 / 96) * 96 + 48; x < x1 - 8; x += 96) {
    for (let k = 0; k < 7; k++) for (let y = 10; y < 47; y++) S.put(x + k, y, [AC[4]!, V[2]!, V[4]!, V[4]!, V[5]!, V[2]!, V[6]!][k]!);
  }
}

// ---- What stands along the back wall. Everything is drawn from the floor up (`f`, its last row + 1).

interface Piece {
  name: string;
  w: number;
  h: number;
  draw(S: Canvas, rng: Rng, x: number, f: number, c: Tone): void;
}

/** A box with its lit top and left edges and its shaded right and bottom. */
function slab(S: Canvas, x: number, y: number, w: number, h: number, R: Ramp6, c: Tone, t = 3): void {
  S.rect(x, y, w, h, c(R[t]!));
  S.rect(x, y, w, 1, c(R[t - 1]!));
  S.rect(x, y, 1, h, c(R[t - 1]!));
  S.rect(x + w - 1, y, 1, h, c(R[t + 1]!));
  S.rect(x, y + h - 1, w, 1, c(R[t + 1]!));
}

/** The toaster of the stand, the same one twice (13 × 9). */
function standToaster(S: Canvas, x: number, y: number, c: Tone): void {
  S.rect(x + 2, y, 9, 1, c(AC[1]!));
  S.rect(x + 1, y + 1, 11, 1, c(AC[2]!));
  S.rect(x + 3, y, 3, 1, INK);
  S.rect(x + 7, y, 3, 1, INK);
  S.rect(x, y + 2, 13, 6, c(AC[3]!));
  S.rect(x, y + 2, 2, 6, c(AC[2]!));
  S.rect(x + 11, y + 2, 2, 6, c(AC[4]!));
  S.rect(x + 12, y + 3, 2, 2, c(GR[3]!));
  // The dent and the burn, in the same place on both.
  S.rect(x + 8, y + 5, 2, 2, c(AC[5]!));
  S.rect(x + 4, y + 2, 4, 1, c(MATERIALS.quemada[2]!));
  S.rect(x, y + 7, 13, 1, c(AC[5]!));
  S.put(x + 1, y + 8, INK);
  S.put(x + 11, y + 8, INK);
}

export const TALL: readonly Piece[] = [
  {
    // The tool trolley, one drawer that no longer shuts.
    name: 'carro', w: 18, h: 22,
    draw(S, rng, x, f, c) {
      S.rect(x - 1, f - 21, 20, 20, INK);
      slab(S, x, f - 20, 18, 17, GR, c);
      S.rect(x - 1, f - 21, 20, 1, c(GO[2]!));
      const open = rng.int(1, 2);
      for (let n = 0; n < 4; n++) {
        const y = f - 18 + n * 4;
        S.rect(x + 1, y + 3, 16, 1, c(GR[5]!));
        S.rect(x + 5, y + 1, 8, 1, c(AC[2]!));
        if (n === open) {
          S.rect(x + 1, y - 1, 16, 2, INK);
          S.rect(x + 4, y - 2, 2, 3, c(AC[1]!));
          S.rect(x + 10, y - 3, 2, 4, c(MO[2]!));
          S.rect(x, y + 1, 18, 3, c(GR[2]!));
          S.rect(x, y + 3, 18, 1, c(GR[4]!));
          S.rect(x + 5, y + 2, 8, 1, c(AC[1]!));
        }
      }
      for (const wx of [x + 2, x + 13]) S.rect(wx, f - 3, 3, 3, c(GO[3]!));
      // A spanner left on top.
      S.rect(x + 3, f - 22, 8, 1, c(AC[2]!));
      S.rect(x + 2, f - 23, 2, 1, c(AC[2]!));
    },
  },
  {
    // Two gas bottles chained to the wall: one argon, one «aire».
    name: 'bombonas', w: 19, h: 28,
    draw(S, _rng, x, f, c) {
      for (const [ox, h, R] of [[0, 25, MATERIALS.turquesa], [10, 22, MO]] as const) {
        S.rect(x + ox - 1, f - h + 2, 11, h - 2, INK);
        for (let i = 0; i < 9; i++) {
          const t = [3, 2, 2, 3, 3, 4, 4, 5, 5][i]!;
          const top = i === 0 || i === 8 ? 3 : i === 1 || i === 7 ? 1 : 0;
          S.rect(x + ox + i, f - h + 2 + top, 1, h - 3 - top, c(R[t]!));
        }
        S.rect(x + ox + 3, f - h, 3, 2, c(LA[1]!));
        S.rect(x + ox + 2, f - h - 1, 5, 1, c(AC[2]!));
        S.rect(x + ox + 2, f - 12, 5, 4, c(CR[2]!));
        S.rect(x + ox + 3, f - 11, 3, 1, c(GR[3]!));
      }
      for (let i = -1; i < 21; i++) S.put(x + i, f - 15 + (i % 2), c(AC[i % 2 ? 4 : 1]!));
    },
  },
  {
    // The compressor: the tank lying down, the motor and the belt on top, the pressure left to luck.
    name: 'compresor', w: 28, h: 21,
    draw(S, _rng, x, f, c) {
      S.rect(x + 1, f - 14, 26, 11, INK);
      for (let j = 0; j < 10; j++) {
        const inset = j === 0 || j === 9 ? 2 : j === 1 || j === 8 ? 1 : 0;
        S.rect(x + inset, f - 13 + j, 28 - inset * 2, 1, c(MQ[[3, 2, 1, 2, 3, 3, 4, 4, 5, 5][j]!]!));
      }
      S.rect(x + 8, f - 12, 1, 8, c(MQ[4]!));
      S.rect(x + 20, f - 12, 1, 8, c(MQ[4]!));
      S.rect(x + 10, f - 9, 9, 4, c(CR[2]!));
      S.rect(x + 11, f - 8, 5, 1, c(GR[2]!));
      slab(S, x + 3, f - 20, 10, 7, AZ, c, 4);
      for (let i = 0; i < 4; i++) S.rect(x + 5 + i * 2, f - 18, 1, 4, c(AZ[6]!));
      oval(x + 20, f - 17, 4, 4, (px, py, d) => S.put(px, py, d > 0.7 ? INK : d > 0.35 ? c(GO[2]!) : c(AC[2]!)));
      S.rect(x + 13, f - 19, 4, 1, INK);
      S.rect(x + 13, f - 15, 4, 1, INK);
      for (const wx of [x + 4, x + 21]) S.rect(wx, f - 3, 3, 3, c(AC[4]!));
    },
  },
  {
    // The bench grinder on its column: takes off serial numbers, rust and fingertips.
    name: 'esmeril', w: 18, h: 25,
    draw(S, _rng, x, f, c) {
      S.rect(x + 6, f - 16, 6, 14, INK);
      slab(S, x + 7, f - 16, 4, 14, MQ, c);
      S.rect(x + 4, f - 3, 10, 3, c(MQ[4]!));
      S.rect(x + 4, f - 3, 10, 1, c(MQ[2]!));
      slab(S, x + 5, f - 22, 8, 6, MQ, c, 2);
      for (const wx of [x + 2, x + 15]) {
        oval(wx, f - 19, 3, 5, (px, py, d) => S.put(px, py, d > 0.75 ? INK : d > 0.3 ? c(AC[3]!) : c(AC[1]!)));
        S.rect(wx - 2, f - 24, 5, 1, c(MO[2]!));
      }
      S.rect(x + 8, f - 20, 2, 2, c(MATERIALS.rojo[2]!));
    },
  },
  {
    // Reconditioned: the washing machine in shrink-wrap, with its green label and its leak.
    name: 'lavadora', w: 21, h: 25,
    draw(S, _rng, x, f, c) {
      S.rect(x - 1, f - 25, 23, 25, INK);
      slab(S, x, f - 24, 21, 23, MATERIALS.abs, c, 3);
      S.rect(x + 1, f - 23, 19, 4, c(MATERIALS.abs[4]!));
      S.rect(x + 3, f - 22, 2, 2, c(AC[1]!));
      S.rect(x + 8, f - 22, 9, 2, INK);
      oval(x + 10, f - 10, 6, 6, (px, py, d) => S.put(px, py, d > 0.75 ? c(AC[4]!) : d > 0.5 ? c(AC[1]!) : py > f - 9 ? c(MATERIALS.cian[4]!) : c(AZ[6]!)));
      // A sock still inside: it belonged to the previous owner.
      S.rect(x + 8, f - 9, 5, 2, c(MATERIALS.rosa[2]!));
      S.rect(x + 12, f - 11, 2, 3, c(MATERIALS.rosa[2]!));
      // The film's reflections, and the label.
      for (let j = 0; j < 20; j++) for (const o of [0, 1, 6]) {
        const px = x + 19 - j + o - 3;
        if (px > x && px < x + 20) S.put(px, f - 22 + j, mix(S.get(px, f - 22 + j), CR[0]!, 0.22));
      }
      S.rect(x + 1, f - 19, 9, 5, c(VE[3]!));
      S.rect(x + 1, f - 19, 9, 1, c(VE[2]!));
      S.rect(x + 2, f - 17, 4, 1, c(CR[1]!));
      S.put(x + 7, f - 16, c(CR[1]!));
      S.put(x + 8, f - 17, c(CR[1]!));
      S.rect(x + 3, f - 1, 15, 1, c(MATERIALS.cian[3]!));
    },
  },
  {
    // A drum of solvent: serial numbers come off first.
    name: 'disolvente', w: 15, h: 19,
    draw(S, _rng, x, f, c) {
      S.rect(x - 1, f - 18, 17, 18, INK);
      for (let i = 0; i < 15; i++) S.rect(x + i, f - 17, 1, 16, c(OX[[1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3][i]!]!));
      S.rect(x, f - 18, 15, 2, c(OX[0]!));
      S.rect(x + 2, f - 18, 11, 1, c(OX[2]!));
      for (const j of [12, 6]) {
        S.rect(x, f - j, 15, 1, c(OX[3]!));
        S.rect(x, f - j + 1, 7, 1, c(OX[0]!));
      }
      // The diamond with the flame.
      for (let j = -4; j <= 4; j++) S.rect(x + 7 - (4 - Math.abs(j)), f - 9 + j, 9 - Math.abs(j) * 2, 1, c(MO[1]!));
      S.rect(x + 7, f - 11, 1, 4, INK);
      S.rect(x + 6, f - 9, 3, 2, INK);
    },
  },
];

/** Low pieces: under the signs, so never taller than the dado. */
export const LOW: readonly Piece[] = [
  {
    name: 'caja-herramientas', w: 17, h: 11,
    draw(S, _rng, x, f, c) {
      S.rect(x + 5, f - 11, 7, 1, c(AC[2]!));
      S.rect(x + 4, f - 10, 1, 2, c(AC[3]!));
      S.rect(x + 12, f - 10, 1, 2, c(AC[4]!));
      S.rect(x - 1, f - 9, 19, 9, INK);
      slab(S, x, f - 8, 17, 7, GR, c);
      S.rect(x, f - 5, 17, 1, c(GR[5]!));
      S.rect(x + 4, f - 6, 2, 3, c(LA[1]!));
      S.rect(x + 11, f - 6, 2, 3, c(LA[1]!));
    },
  },
  {
    // A coil of copper, worth more than anything else in the room.
    name: 'bobina', w: 14, h: 11,
    draw(S, _rng, x, f, c) {
      S.rect(x - 1, f - 11, 16, 11, INK);
      for (let j = 0; j < 8; j++) S.rect(x + 2, f - 9 + j, 10, 1, c(j % 2 ? MATERIALS.tostada[4]! : MATERIALS.tostada[j < 4 ? 2 : 3]!));
      for (const wx of [x, x + 11]) slab(S, wx, f - 10, 3, 9, MATERIALS.haya, c);
    },
  },
  {
    // A box of cables that came off something that still worked.
    name: 'cables', w: 18, h: 11,
    draw(S, _rng, x, f, c) {
      S.rect(x - 1, f - 8, 20, 8, INK);
      for (let i = 0; i < 16; i++) {
        S.put(x + 1 + i, f - 9 + Math.round(Math.sin(i * 0.9) * 1.6), c(GO[1]!));
        S.put(x + 1 + i, f - 8 + Math.round(Math.cos(i * 0.7) * 1.6), c(MATERIALS.rojo[3]!));
      }
      slab(S, x, f - 7, 18, 6, MATERIALS.carton, c);
      S.rect(x + 6, f - 5, 6, 2, c(CR[2]!));
      // The plug hanging over the side.
      S.rect(x + 14, f - 8, 1, 4, c(GO[1]!));
      S.rect(x + 13, f - 4, 3, 2, c(GO[0]!));
    },
  },
  {
    // The motor somebody took out «to have a look at it».
    name: 'motor', w: 18, h: 11,
    draw(S, _rng, x, f, c) {
      S.rect(x, f - 11, 14, 11, INK);
      for (let i = 0; i < 12; i++) S.rect(x + 1 + i, f - 10, 1, 9, c(i % 3 === 0 ? MQ[1]! : i % 3 === 1 ? MQ[3]! : MQ[5]!));
      S.rect(x + 1, f - 4, 12, 3, c(MQ[4]!));
      S.rect(x + 13, f - 8, 4, 4, c(AC[3]!));
      S.rect(x + 13, f - 8, 4, 1, c(AC[1]!));
      S.rect(x + 17, f - 7, 1, 2, c(AC[4]!));
      S.rect(x + 4, f - 8, 5, 3, c(CR[2]!));
    },
  },
];

/** The stand of the trade (58 × 30): «ANTES» and «DESPUÉS», the same toaster twice; the second, with a sticker. */
export function beforeAfter(S: Canvas, x: number, c: Tone): void {
  S.rect(x - 1, 16, 60, 24, INK);
  slab(S, x, 17, 58, 21, CR, c, 4);
  S.rect(x + 1, 18, 28, 12, c(CR[3]!));
  S.rect(x + 29, 18, 28, 12, c(mix(VE[3]!, CR[2]!, 0.3)));
  S.rect(x + 28, 18, 1, 19, c(CR[5]!));
  standToaster(S, x + 8, 20, c);
  standToaster(S, x + 36, 20, c);
  // The sticker: the whole process.
  S.rect(x + 37, 24, 5, 3, c(VE[2]!));
  S.rect(x + 38, 25, 2, 1, c(CR[0]!));
  for (const [ox, text, bg] of [[14, 'ANTES', GR[4]!], [43, 'DESPUÉS', VE[4]!]] as const) {
    S.rect(x + ox - 13, 30, 28, 7, c(bg));
    stencil(S, x + ox - (stencilWidth(text) >> 1), 31, text, c(CR[1]!));
  }
  // Its feet.
  for (const lx of [x + 5, x + 50]) {
    S.rect(lx, 39, 3, 7, c(AC[4]!));
    S.rect(lx, 39, 1, 7, c(AC[2]!));
    S.rect(lx - 2, 46, 7, 1, c(AC[5]!));
  }
}

/** A workbench (50 px): the vice, a product open on it, the swing lamp, and the shelf below with what is left of the others. */
export function workbench(S: Canvas, rng: Rng, x: number, tall: boolean, c: Tone): void {
  const HA = MATERIALS.haya;
  S.rect(x - 1, 34, 52, 13, INK);
  S.rect(x, 35, 50, 3, c(HA[3]!));
  S.rect(x, 35, 50, 1, c(HA[2]!));
  S.rect(x, 37, 50, 1, c(HA[4]!));
  for (const lx of [x + 1, x + 46]) {
    S.rect(lx, 38, 3, 9, c(MQ[3]!));
    S.rect(lx + 2, 38, 1, 9, c(MQ[5]!));
  }
  S.rect(x + 4, 43, 42, 1, c(MQ[3]!));
  S.rect(x + 4, 44, 42, 1, c(MQ[5]!));
  // On the shelf below: guts, sorted by nobody.
  for (let px = x + 6; px < x + 40; ) {
    const w = rng.int(4, 8);
    const h = rng.int(2, 4);
    const R = rng.pick([MATERIALS.oxido, AC, MATERIALS.carton, AZ, GR]);
    S.rect(px, 43 - h, w, h, c(R[3]!));
    S.rect(px, 43 - h, w, 1, c(R[2]!));
    px += w + rng.int(1, 3);
  }
  if (!tall) return;
  // The vice, holding the plug of something.
  S.rect(x + 3, 30, 8, 5, INK);
  S.rect(x + 4, 31, 3, 4, c(AZ[4]!));
  S.rect(x + 8, 31, 3, 4, c(AZ[3]!));
  S.rect(x + 2, 33, 10, 1, c(AC[2]!));
  // The swing lamp, with its cone of light on the patient.
  for (let j = 0; j < 12; j++) S.put(x + 44 - Math.max(0, j - 6), 34 - j, c(AC[2]!));
  for (let i = 0; i < 9; i++) S.put(x + 38 - i, 22 - (i >> 2), c(AC[2]!));
  for (let j = 0; j < 4; j++) S.rect(x + 27 - j, 20 + j, 4 + j * 2, 1, c(GR[j === 0 ? 2 : 3]!));
  S.rect(x + 24, 24, 10, 1, SHINE);
  for (let j = 0; j < 6; j++) for (let i = -j; i < 10 + j; i++) S.put(x + 24 + i, 25 + j, mix(S.get(x + 24 + i, 25 + j), MO[0]!, 0.16));
  const k = rng.int(0, 2);
  if (k === 0) {
    // A toaster with its springs out.
    S.rect(x + 21, 28, 15, 7, INK);
    slab(S, x + 22, 29, 13, 6, AC, c);
    S.rect(x + 23, 28, 11, 2, INK);
    for (let j = 0; j < 4; j++) S.rect(x + 25 + (j % 2), 24 + j, 2, 1, c(AC[0]!));
    for (let j = 0; j < 3; j++) S.rect(x + 31 - (j % 2), 25 + j, 2, 1, c(AC[0]!));
  } else if (k === 1) {
    // A microwave without its shell: the board and the transformer.
    S.rect(x + 18, 26, 21, 9, INK);
    S.rect(x + 19, 27, 9, 7, c(VE[4]!));
    for (const [i, j] of [[20, 28], [23, 30], [26, 28], [21, 32]] as const) S.rect(x + i, j, 2, 1, c(LA[0]!));
    slab(S, x + 29, 28, 9, 7, AC, c, 4);
    S.rect(x + 31, 30, 5, 3, c(MATERIALS.tostada[3]!));
  } else {
    // A phone under the heat gun: it only came in for a battery.
    S.rect(x + 22, 31, 13, 4, INK);
    S.rect(x + 23, 32, 11, 2, c(AZ[1]!));
    S.rect(x + 23, 34, 11, 1, c(AC[4]!));
    S.rect(x + 37, 28, 5, 3, c(MO[2]!));
    S.rect(x + 40, 31, 2, 4, c(MO[3]!));
    S.rect(x + 35, 29, 2, 1, c(AC[1]!));
  }
}

/** The wall of bins (42 × 32): four rails by colour, one bin gone, one overflowing with the same screw. */
export function binWall(S: Canvas, rng: Rng, x: number, c: Tone): void {
  S.rect(x - 1, 15, 44, 32, INK);
  S.rect(x, 16, 42, 31, c(AC[5]!));
  S.rect(x, 16, 1, 31, c(AC[3]!));
  S.rect(x + 41, 16, 1, 31, c(AC[6]!));
  const rows = rng.shuffle([AZ, GR, MO, MQ]);
  const gone = rng.int(0, 19);
  const full = rng.int(0, 19);
  rows.forEach((R, r) => {
    const y = 16 + r * 8;
    for (let n = 0; n < 5; n++) {
      const bx = x + 1 + n * 8;
      const i = r * 5 + n;
      S.rect(bx, y, 8, 7, INK);
      if (i === gone) continue;
      // The dark mouth, the lip coming forward, the card.
      const m = rng.pick([AC[2]!, LA[1]!, OX[1]!, GO[1]!]);
      S.rect(bx + 1, y + (i === full ? 0 : 1), 5, 2, c(m));
      S.rect(bx + 2, y + 1, 2, 1, c(mix(m, INK, 0.5)));
      S.rect(bx, y + 3, 7, 4, c(R[3]!));
      S.rect(bx, y + 3, 7, 1, c(R[2]!));
      S.rect(bx + 6, y + 4, 1, 3, c(R[4]!));
      S.rect(bx + 2, y + 5, 3, 1, c(CR[2]!));
    }
    if (r < 3) S.rect(x + 1, y + 7, 40, 1, c(AC[4]!));
  });
}

/**
 * The workshop along the back wall, over `wallPaint`: what hangs on it (`taken`: the sign, the
 * pegboard, the board, the clock) is already up, so only low things go under that, and nothing in
 * front of the north door. Returns the names of what was placed.
 */
export function workshop(
  S: Canvas, rng: Rng, x0: number, x1: number, lamps: readonly number[], door: readonly [number, number] | null, taken: ReadonlyArray<readonly [number, number]>,
): string[] {
  const placed: string[] = [];
  const toneAt = (x: number): Tone => {
    const d = Math.min(999, ...lamps.map((l) => Math.abs(l - x)));
    return dimmer(d < 40 ? 0.1 : d < 80 ? 0.22 : 0.34);
  };
  const sections: Array<readonly [number, number]> = door ? [[x0 + 3, door[0] - 5], [door[1] + 5, x1 - 3]] : [[x0 + 3, x1 - 3]];
  let tall: Piece[] = [];
  let low: Piece[] = [];
  let big: string[] = [];
  for (const [a, b] of sections) {
    let x = a + rng.int(0, 5);
    while (b - x >= 14) {
      // How far it can go before meeting something hung on the wall.
      const under = taken.some(([p, q]) => x < q + 3 && x > p - 3);
      const next = Math.min(b, ...taken.filter(([p]) => p - 3 >= x).map(([p]) => p - 3));
      const room = under ? 0 : next - x;
      if (room >= 46 && rng.chance(0.75)) {
        if (big.length === 0) big = rng.shuffle(['banco', 'gavetas', 'antes-despues']);
        const i = big.findIndex((n) => (n === 'gavetas' ? 46 : n === 'banco' ? 54 : 62) <= room);
        if (i >= 0) {
          const [name] = big.splice(i, 1);
          if (name === 'banco') workbench(S, rng, x + 1, true, toneAt(x + 25));
          else if (name === 'gavetas') binWall(S, rng, x + 1, toneAt(x + 21));
          else beforeAfter(S, x + 1, toneAt(x + 29));
          placed.push(name!);
          x += (name === 'gavetas' ? 44 : name === 'banco' ? 52 : 60) + rng.int(4, 8);
          continue;
        }
      }
      if (room >= 17) {
        if (tall.length === 0) tall = rng.shuffle([...TALL]);
        const i = tall.findIndex((t) => t.w + 2 <= room);
        if (i >= 0) {
          const [t] = tall.splice(i, 1);
          t!.draw(S, rng, x + 1, 47, toneAt(x + 8));
          placed.push(t!.name);
          x += t!.w + rng.int(4, 9);
          continue;
        }
      }
      // Under a sign: a bare bench if there is room, or something small on the floor.
      if (b - x >= 54 && under && rng.chance(0.4)) {
        workbench(S, rng, x + 1, false, toneAt(x + 25));
        placed.push('banco');
        x += 52 + rng.int(4, 8);
        continue;
      }
      if (low.length === 0) low = rng.shuffle([...LOW]);
      const t = low.pop()!;
      if (b - x < t.w + 2) break;
      t.draw(S, rng, x + 1, 47, toneAt(x + 8));
      placed.push(t.name);
      x += t.w + rng.int(5, 14);
    }
  }
  return placed;
}

// ---- What hangs on the back wall.

/** Tools on their hooks. a/A/S: steel; r/R: red grip; y/Y: yellow; h/H: wood. */
const TOOLS: ReadonlyArray<readonly string[]> = [
  ['aaaAA', 'aaaAS', '..h..', '..h..', '..h..', '..h..', '..H..', '..H..', '..H..'],
  ['a..A.', 'aa.AA', '.aAA.', '..A..', '..A..', '..A..', '.aAA.', 'aa.AA', 'a..A.'],
  ['.yyY.', '.yyY.', '.yyY.', '.yYY.', '..a..', '..a..', '..a..', '..A..', '..A..'],
  ['.a.A.', '.aaA.', '.aaA.', '..S..', '.r.R.', '.r.R.', '.r.R.', '.r.R.', 'r...R'],
  ['hhHH.', 'h.hH.', 'hhHHa', '.aaaa', '.aaaS', '..aaS', '..aaS', '...aS', '...aS'],
];
const TOOL_INK: Readonly<Record<string, RGBA>> = {
  a: AC[1]!, A: AC[2]!, S: AC[4]!, r: GR[1]!, R: GR[2]!, y: MO[1]!, Y: MO[2]!, h: MATERIALS.haya[2]!, H: MATERIALS.haya[3]!,
};

/** The tool board (w × 15): what is there, the painted outline of what is not, and the note of who took it. */
export function pegboard(S: Canvas, rng: Rng, x: number, y: number, w: number): void {
  const C = MATERIALS.carton;
  S.rect(x - 1, y - 1, w + 2, 17, INK);
  S.rect(x, y, w, 15, C[4]!);
  S.rect(x, y, w, 1, C[2]!);
  S.rect(x, y + 14, w, 1, C[5]!);
  for (let j = y + 2; j < y + 14; j += 4) for (let i = x + 2; i < x + w - 1; i += 4) S.put(i, j, C[5]!);
  const n = Math.floor((w - 4) / 8);
  const order = rng.shuffle(TOOLS.map((_, i) => i));
  let note = true;
  for (let k = 0; k < n; k++) {
    const art = TOOLS[order[k % order.length]!]!;
    const tx = x + 3 + k * 8;
    const ty = y + 4;
    const missing = k === 1 || (k > 1 && rng.chance(0.4));
    const at = (i: number, j: number): string => art[j]?.[i] ?? '.';
    for (let j = 0; j < art.length; j++) {
      for (let i = 0; i < 5; i++) {
        const ch = at(i, j);
        if (ch === '.') continue;
        // A missing tool is its shape in white paint, flat.
        S.put(tx + i, ty + j, missing ? mix(C[4]!, CR[1]!, 0.42) : TOOL_INK[ch]!);
      }
    }
    S.rect(tx + 2, ty - 2, 1, 2, AC[3]!);
    if (missing && note) {
      S.rect(tx, ty + 2, 5, 5, MO[0]!);
      S.rect(tx + 1, ty + 3, 3, 1, AC[4]!);
      S.rect(tx + 1, ty + 5, 2, 1, AC[4]!);
      note = false;
    }
  }
}

/** «Días sin incidencias: 0» (24 × 17): the zero, in red, never changed; the ghost of the one it was going to be. */
export function incidentBoard(S: Canvas, x: number, y: number): void {
  S.rect(x - 1, y - 1, 26, 19, INK);
  S.rect(x, y, 24, 17, CR[2]!);
  S.rect(x, y + 16, 24, 1, CR[4]!);
  S.rect(x, y, 24, 5, VE[4]!);
  S.rect(x, y, 24, 1, VE[3]!);
  S.rect(x + 3, y + 2, 12, 1, CR[1]!);
  S.rect(x + 17, y + 2, 4, 1, CR[1]!);
  for (const [j, w] of [[7, 9], [9, 7], [11, 8]] as const) S.rect(x + 2, y + j, w, 1, AC[4]!);
  S.rect(x + 13, y + 6, 9, 10, INK);
  S.rect(x + 14, y + 7, 7, 8, mix(INK, AC[6]!, 0.5));
  for (const [i, j] of [[16, 8], [17, 8], [18, 8], [16, 13], [17, 13], [18, 13]] as const) S.put(x + i, y + j, MATERIALS.rojo[1]!);
  for (let j = 9; j < 13; j++) {
    S.put(x + 15, y + j, MATERIALS.rojo[1]!);
    S.put(x + 19, y + j, MATERIALS.rojo[2]!);
  }
}

// ---------------------------------------------------------------------------------------------
// Inside the room.

/** Spare parts seen from above through the lid's mesh, in the 18 × 18 px at (x, y). */
function partsAbove(S: Canvas, rng: Rng, x: number, y: number): void {
  const k = rng.int(0, 3);
  if (k === 0) {
    // A drum on its side.
    oval(x + 9, y + 9, 8, 8, (px, py, d) => S.put(px, py, d > 0.8 ? AC[5]! : d > 0.6 ? AC[3]! : d > 0.15 ? AC[6]! : AC[4]!));
  } else if (k === 1) {
    for (const [ox, oy, R] of [[0, 1, VE], [9, 8, AZ]] as const) {
      S.rect(x + ox, y + oy, 9, 9, R[5]!);
      S.rect(x + ox, y + oy, 9, 1, R[4]!);
      S.rect(x + ox + 2, y + oy + 3, 3, 3, LA[2]!);
    }
  } else if (k === 2) {
    // Motors, side by side.
    for (const oy of [1, 10]) {
      S.rect(x + 1, y + oy, 14, 7, MQ[5]!);
      S.rect(x + 1, y + oy + 1, 14, 2, MQ[4]!);
      S.rect(x + 15, y + oy + 2, 3, 3, AC[4]!);
    }
  } else {
    // Cable, rolled up badly.
    oval(x + 9, y + 9, 8, 7, (px, py, d) => d > 0.25 && S.put(px, py, d > 0.75 ? GO[4]! : d > 0.5 ? GO[2]! : GO[4]!));
  }
}

/**
 * One tile of a parts cage (interior wall): the steel frame and the mesh lid with the parts under
 * it, and over floor, 15 px of wire front with what is kept (and not for sale) behind.
 */
export function cageUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 9 : T;
  S.rect(x, y, T, topH, V[6]!);
  if (!o.front) partsAbove(S, rng, x + 3, y + 3);
  else for (let i = 2; i < T - 4; i += 7) S.rect(x + i, y + 4, 5, 3, rng.pick([AC[5]!, MQ[4]!, GO[3]!, GR[4]!]));
  // The lid's wire, every 6 px, so that what is under it reads.
  for (let i = 0; i < T; i++) for (let j = 0; j < topH; j++) if (i % 6 === 3 || (y + j) % 6 === 3) S.put(x + i, y + j, mix(S.get(x + i, y + j), V[2]!, 0.55));
  if (o.up) {
    S.rect(x, y + 1, T, 1, V[0]!);
    S.rect(x, y + 2, T, 1, V[2]!);
  }
  if (o.left) S.rect(x + 1, y + 1, 2, topH - 1, V[1]!);
  if (o.right) S.rect(x + T - 3, y + 1, 2, topH - 1, V[3]!);
  if (o.front) {
    const fy = y + topH;
    S.rect(x, fy - 2, T, 1, V[0]!);
    S.rect(x, fy - 1, T, 1, V[2]!);
    S.rect(x, fy, T, T - topH, mix(V[6]!, INK, 0.5));
    S.rect(x, fy + 7, T, 1, V[4]!);
    // Two shelves of parts.
    for (const [base, room] of [[fy + 7, 5], [y + T - 3, 4]] as const) {
      for (let px = x + 2; px < x + T - 4; ) {
        const w = rng.int(4, 7);
        const h = rng.int(3, room);
        if (px + w > x + T - 1) break;
        const k = rng.int(0, 3);
        const by = base - h;
        const back = dimmer(0.4);
        if (k === 0) {
          // A coil of copper.
          for (let i = 0; i < w; i++) S.rect(px + i, by, 1, h, back(MATERIALS.tostada[i % 2 ? 4 : 3]!));
        } else {
          const R = k === 1 ? MQ : k === 2 ? AC : rng.pick([AZ, GR, MO, VE]);
          S.rect(px, by, w, h, back(R[4]!));
          S.rect(px, by, w, 1, back(R[2]!));
          S.rect(px + w - 1, by + 1, 1, h - 1, back(R[5]!));
        }
        px += w + rng.int(1, 2);
      }
    }
    // The wire in front.
    for (let i = 0; i < T; i += 4) for (let j = fy + 1; j < y + T - 3; j++) S.put(x + i + 1, j, mix(S.get(x + i + 1, j), V[1]!, 0.5));
    S.rect(x, y + T - 3, T, 1, V[1]!);
    S.rect(x, y + T - 2, T, 1, V[4]!);
    S.rect(x, y + T - 1, T, 1, INK);
    if (o.left) S.rect(x + 1, fy, 2, T - topH - 1, V[1]!);
    if (o.right) S.rect(x + T - 3, fy, 2, T - topH - 1, V[3]!);
    // By its place in the row: the green label, the padlock, the «no original» card.
    const n = (Math.floor(x / T) * 2 + Math.floor(y / T)) % 5;
    if (n === 1) {
      S.rect(x + 6, fy + 2, 13, 8, INK);
      S.rect(x + 7, fy + 3, 11, 6, VE[3]!);
      S.rect(x + 7, fy + 3, 11, 1, VE[2]!);
      S.rect(x + 8, fy + 5, 4, 1, CR[1]!);
      S.rect(x + 8, fy + 7, 3, 1, CR[1]!);
      for (const [i, j] of [[13, 6], [14, 7], [15, 6], [16, 5]] as const) S.rect(x + i, fy + j, 1, 1, CR[0]!);
    } else if (n === 3) {
      S.rect(x + 10, fy + 2, 5, 1, AC[1]!);
      S.rect(x + 10, fy + 2, 1, 3, AC[1]!);
      S.rect(x + 14, fy + 2, 1, 3, AC[3]!);
      S.rect(x + 8, fy + 4, 9, 7, INK);
      S.rect(x + 9, fy + 5, 7, 5, LA[1]!);
      S.rect(x + 9, fy + 9, 7, 1, LA[2]!);
      S.rect(x + 12, fy + 6, 1, 2, INK);
    }
  }
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}

// ---------------------------------------------------------------------------------------------
// The conveyor belts' frame (the renderer runs the belt itself).

/** The steel frame round a belt: the lit rail above, the one in shade below with its feet, the tail drum, and the drop at the end if there are no rollers. */
export function beltFrame(S: Canvas, b: { x: number; y: number; w: number; h: number; dirX: number; bite: number }): void {
  S.rect(b.x, b.y - 3, b.w, 3, V[2]!);
  S.rect(b.x, b.y - 3, b.w, 1, V[0]!);
  S.rect(b.x, b.y - 1, b.w, 1, V[5]!);
  const by = b.y + b.h;
  S.rect(b.x, by, b.w, 1, V[1]!);
  S.rect(b.x, by + 1, b.w, 2, V[3]!);
  S.rect(b.x, by + 2, b.w, 1, V[5]!);
  S.rect(b.x, by + 3, b.w, 2, mix(B[5]!, B[6]!, 0.5));
  for (let x = b.x + 5; x < b.x + b.w - 2; x += T) {
    S.rect(x, b.y - 2, 2, 1, AC[1]!);
    S.rect(x, by + 1, 2, 1, AC[2]!);
    S.rect(x + 10, by + 3, 4, 2, AC[5]!);
  }
  const tx = b.dirX > 0 ? b.x - 5 : b.x + b.w;
  S.rect(tx, b.y - 4, 5, b.h + 8, INK);
  for (let k = 0; k < 4; k++) S.rect(tx + (b.dirX > 0 ? k + 1 : k), b.y - 3, 1, b.h + 6, (b.dirX > 0 ? [AC[5]!, AC[4]!, AC[2]!, AC[4]!] : [AC[4]!, AC[2]!, AC[4]!, AC[5]!])[k]!);
  if (b.bite === 0) {
    const ex = b.dirX > 0 ? b.x + b.w : b.x - 4;
    S.rect(ex, b.y - 3, 4, b.h + 6, V[5]!);
    for (let y = b.y - 3; y < b.y + b.h + 3; y++) if (((y - b.y + 8) >> 2) % 2 === 0) S.rect(ex, y, 4, 1, MO[3]!);
  }
}
