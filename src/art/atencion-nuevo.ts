// M14c (a8f): floor 5 (Atención al Cliente) in the new style (docs/ESTILO_ARTE.md): the institutional
// linoleum in sheets (`linoleo`) and its variations, the glazed tiles of the side and front walls
// (`servicio`), the coved skirting, the leaflet racks and the complaints notice, the slatted metal
// ceiling and its panels, and the waiting room along the back wall: service windows with the blind
// down, bolted chairs, the number machine, the suggestion box that shreds. Inside the room, the
// service counters with their perspex. Used by src/art/room.ts for level 5; the decoration of the
// floor, the slogan, the clocks and the queue screen stay in src/art/atencion.ts.
//
// Same rules as the other floors: the floor dark and flat, the back wall in the middle and low tones.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Ramp6 } from './paleta.ts';
import type { LinoVariant } from './atencion.ts';
import { stencil, stencilWidth } from './warehouse.ts';
import type { UnitSides } from './almacen-estanterias.ts';

const T = 24;
const L = MATERIALS.linoleo;
const V = MATERIALS.servicio;
const AC = MATERIALS.acero;
const CR = MATERIALS.crema;
const AZ = MATERIALS.azul;
const MO = MATERIALS.mostaza;
const GR = MATERIALS.granate;
const DEEP = V[6]!;

// ---------------------------------------------------------------------------------------------
// The floor.

/** The two dye lots, sheet by sheet (nobody ordered enough of one). */
export const lino = (alt: boolean): RGBA => (alt ? mix(L[3]!, L[4]!, 0.35) : L[3]!);

/**
 * A tile's worth of linoleum: flat, a few veins of the marbling along the roll (short strokes, never
 * loose pixels) and, where a sheet starts, the weld: its groove and the rod with the light on it.
 */
export function linoleum(S: Canvas, rng: Rng, x: number, y: number, alt: boolean, seam: boolean): void {
  const base = lino(alt);
  S.rect(x, y, T, T, base);
  for (let k = 0; k < 4; k++) {
    const vx = x + rng.int(3, T - 3);
    const vy = y + rng.int(0, T - 6);
    const c = mix(base, rng.chance(0.4) ? L[2]! : L[4]!, 0.26);
    const len = rng.int(3, 6);
    const bend = rng.pick([-1, 0, 1]);
    for (let i = 0; i < len; i++) S.put(vx + (i >= len - 2 ? bend : 0), vy + i, c);
  }
  if (seam) {
    S.rect(x, y, 1, T, L[5]!);
    S.rect(x + 1, y, 1, T, mix(base, L[2]!, 0.7));
  }
}

/** Fill an ellipse; `paint` gets the pixel and how far out it is (0 the centre, 1 the rim). */
function oval(cx: number, cy: number, rx: number, ry: number, paint: (x: number, y: number, d: number) => void): void {
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    for (let i = -Math.ceil(rx); i <= rx; i++) {
      const d = (i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2;
      if (d <= 1) paint(cx + i, cy + j, d);
    }
  }
}

export function paintLino(S: Canvas, rng: Rng, x: number, y: number, alt: boolean, v: LinoVariant): void {
  const base = lino(alt);
  switch (v) {
    case 'scuff': {
      // Black heel marks: two or three commas, where somebody turned round to leave and stayed.
      const c = mix(base, L[6]!, 0.6);
      for (let n = rng.int(2, 3), i = 0; i < n; i++) {
        const sx = x + rng.int(4, T - 12);
        const sy = y + 4 + i * 6;
        const len = rng.int(5, 8);
        for (let k = 0; k < len; k++) {
          S.put(sx + k, sy + (k < 2 ? 1 : 0), c);
          if (k > 0 && k < len - 2) S.put(sx + k, sy + 1, mix(base, c, 0.5));
        }
      }
      break;
    }
    case 'burn': {
      // Cigarettes from before the ban: a hole each, with its scorched ring.
      for (let n = rng.int(2, 3); n > 0; n--) {
        const cx = x + rng.int(5, T - 6);
        const cy = y + rng.int(5, T - 6);
        oval(cx, cy, 2, 2, (px, py, d) => S.put(px, py, d > 0.5 ? mix(base, MATERIALS.tostada[4]!, 0.6) : MATERIALS.quemada[4]!));
      }
      break;
    }
    case 'bubble': {
      // Lifted by the damp: a low swelling, only its lit edge and its shaded one (a whole dome
      // looked like a ball to trip over).
      oval(x + 12, y + 12, 9, 6, (px, py, d) => {
        const down = px - x - 12 + (py - y - 12) * 1.5;
        if (d > 0.7) S.put(px, py, mix(base, down > 0 ? L[5]! : L[2]!, down > 0 ? 0.45 : 0.5));
        else if (d < 0.2) S.put(px - 2, py - 1, mix(base, L[2]!, 0.28));
      });
      break;
    }
    case 'mended': {
      // A rectangle cut out and replaced with the wrong blue, taped along one side.
      const w = rng.int(13, 17);
      const h = rng.int(11, 15);
      const px = x + rng.int(3, T - w - 2);
      const py = y + rng.int(3, T - h - 2);
      S.rect(px, py, w, h, L[5]!);
      S.rect(px + 1, py + 1, w - 1, h - 1, mix(L[3]!, AZ[4]!, 0.16));
      S.rect(px + 1, py + 1, w - 1, 1, mix(L[2]!, L[3]!, 0.5));
      const tape = mix(base, AC[3]!, 0.25);
      S.rect(px + 2, py + h - 2, w - 3, 3, tape);
      S.rect(px + 2, py + h - 2, w - 3, 1, mix(tape, AC[1]!, 0.25));
      break;
    }
    case 'feet': {
      // «Espere aquí»: two footprints, sole and heel, one heel scratched off.
      const c = mix(base, MO[2]!, 0.42);
      for (const ox of [5, 13]) {
        S.rect(x + ox + 1, y + 3, 4, 1, c);
        S.rect(x + ox, y + 4, 6, 6, c);
        S.rect(x + ox + 1, y + 10, 4, 2, c);
        if (ox === 5) S.rect(x + ox + 1, y + 14, 4, 5, c);
        else S.rect(x + ox + 1, y + 14, 2, 2, mix(base, c, 0.6));
        // The tread.
        S.rect(x + ox + 1, y + 6, 4, 1, mix(base, c, 0.4));
        S.rect(x + ox + 1, y + 8, 4, 1, mix(base, c, 0.4));
      }
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------------------------------------
// Side and front walls.

/** The top of the side and front walls: glazed tiles of 12 px, the sort that can be hosed down, one gone here and there. */
export function wallTop(S: Canvas, rng: Rng, x: number, y: number): void {
  const gone = rng.chance(0.08) ? rng.int(0, 3) : -1;
  for (let n = 0; n < 4; n++) {
    const tx = x + (n % 2) * 12;
    const ty = y + (n >> 1) * 12;
    S.rect(tx, ty, 12, 12, V[6]!);
    if (n === gone) {
      // The wall behind, and the dabs of cement.
      S.rect(tx + 1, ty + 1, 11, 11, V[5]!);
      for (const [i, j] of [[3, 3], [8, 4], [4, 8]] as const) S.rect(tx + i, ty + j, 2, 2, V[3]!);
      continue;
    }
    S.rect(tx + 1, ty + 1, 11, 11, V[4]!);
    S.rect(tx + 1, ty + 1, 11, 1, V[3]!);
    S.rect(tx + 1, ty + 1, 1, 11, V[3]!);
    S.rect(tx + 1, ty + 11, 11, 1, V[5]!);
    S.rect(tx + 11, ty + 1, 1, 11, V[5]!);
    // The glaze's glint.
    if ((tx / 12 + ty / 12) % 2 === 0) {
      S.rect(tx + 3, ty + 3, 3, 1, V[2]!);
      S.put(tx + 3, ty + 4, V[2]!);
    }
  }
}

/** The skirting (5 px): the steel cap and the linoleum turned up the wall in a curve, its joints every four tiles. */
export function skirting(S: Canvas, x: number, y: number, w: number, h: number, vertical: boolean, flip = false): void {
  const tone: readonly RGBA[] = [V[0]!, V[1]!, L[2]!, L[4]!, L[6]!];
  const len = vertical ? h : w;
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < 5; k++) {
      const c = i % 96 === 95 && k < 4 ? V[4]! : tone[k]!;
      if (vertical) S.put(x + (flip ? 4 - k : k), y + i, c);
      else S.put(x + i, y + k, c);
    }
    if (i % 24 === 12) {
      // The cap's screws.
      if (vertical) S.put(x + (flip ? 4 : 0), y + i, V[3]!);
      else S.put(x + i, y, V[3]!);
    }
  }
}

/** The corner piece of the skirting (5 × 5). */
export function cornerPiece(S: Canvas, x: number, y: number): void {
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) S.put(x + i, y + j, j === 0 || i === 0 ? V[0]! : j === 4 || i === 4 ? V[4]! : V[1]!);
}

/** A leaflet rack on a side wall (9 × 22): three steel pockets, «Sus derechos» out of stock in two of them. */
export function leafletRack(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x - 1, y - 1, 9, 22, INK);
  S.rect(x, y, 7, 20, V[4]!);
  const full = rng.int(0, 2);
  for (let n = 0; n < 3; n++) {
    const py = y + n * 7;
    if (n === full) {
      const R = rng.pick([GR, MO, MATERIALS.verde]);
      S.rect(x + 1, py, 5, 4, CR[2]!);
      S.rect(x + 1, py, 5, 2, R[3]!);
    } else S.rect(x + 1, py, 5, 3, V[6]!);
    S.rect(x, py + 3, 7, 3, AC[3]!);
    S.rect(x, py + 3, 7, 1, AC[1]!);
    S.rect(x + 6, py + 4, 1, 2, AC[4]!);
  }
}

/** «Hoja de reclamaciones a su disposición»: the framed notice, and the empty hook of the pen (12 × 14). */
export function complaintsNotice(S: Canvas, x: number, y: number): void {
  S.rect(x - 1, y - 1, 12, 14, INK);
  S.rect(x, y, 10, 12, CR[2]!);
  S.rect(x, y, 10, 3, AZ[4]!);
  S.rect(x + 2, y + 1, 6, 1, CR[1]!);
  for (const [j, w] of [[5, 7], [7, 8]] as const) S.rect(x + 1, y + j, w, 1, AC[4]!);
  S.rect(x + 1, y + 9, 4, 1, GR[3]!);
  S.rect(x, y + 11, 10, 1, CR[4]!);
  S.rect(x + 9, y + 3, 1, 8, CR[3]!);
}

// ---------------------------------------------------------------------------------------------
// The ceiling and the back wall.

/** The ceiling (rows 0–9): long metal slats, a speaker every so often (the same song), one slat come down at one end. */
export function ceiling(S: Canvas, rng: Rng, w: number): void {
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < 8; y++) S.put(x, y, y % 4 === 0 ? V[2]! : y % 4 === 3 ? V[6]! : V[4]!);
    if (x % 60 === 59) for (let y = 0; y < 8; y++) S.put(x, y, V[6]!);
    S.put(x, 8, V[1]!);
    S.put(x, 9, V[6]!);
  }
  for (let x = rng.int(30, 70); x < w - 30; x += rng.int(100, 150)) {
    oval(x, 4, 6, 3, (px, py, d) => S.put(px, py, d > 0.65 ? V[1]! : (px + py) % 2 ? V[6]! : V[3]!));
  }
  const fx = rng.int(2, Math.max(2, Math.floor(w / 60) - 2)) * 60;
  for (let i = 0; i < 40; i++) {
    const y = 4 + Math.round((i / 40) ** 2 * 7);
    S.put(fx + i, 4, V[6]!);
    S.put(fx + i, 5, V[6]!);
    S.put(fx + i, y, V[1]!);
    S.put(fx + i, y + 1, V[3]!);
  }
}

/** A flush panel of cold light (44 × 5), one half a tone tired. */
export function lamp(S: Canvas, x: number, y: number): void {
  for (let i = 0; i < 44; i++) {
    const frame = i === 0 || i === 43 || i === 21 || i === 22;
    S.put(x + i, y, AC[2]!);
    for (let j = 1; j < 5; j++) S.put(x + i, y + j, frame ? AC[3]! : j === 1 ? AZ[1]! : i > 22 ? mix(SHINE, AZ[0]!, 0.7) : SHINE);
    if (!frame) S.put(x + i, y + 5, mix(AZ[0]!, V[4]!, 0.5));
  }
}

/** The bare back wall (rows 10–46) from x0 to x1: the paint called «Azul Servicio», the chair rail and the darker dado. */
export function wallPaint(S: Canvas, x0: number, x1: number): void {
  for (let x = x0; x < x1; x++) {
    for (let y = 10; y < 33; y++) S.put(x, y, y === 10 ? V[6]! : y < 13 ? V[4]! : V[3]!);
    for (let y = 33; y < 47; y++) S.put(x, y, V[[1, 2, 6, 4, 4, 4, 4, 4, 4, 4, 4, 2, 4, 6][y - 33]!]!);
  }
}

/** Something standing along the back wall. Digits: tones of its ramp; letters, see LETTERS. */
interface Thing {
  name: string;
  ramp: Ramp6;
  art: readonly string[];
}

const LETTERS: Readonly<Record<string, RGBA>> = {
  k: INK,
  w: CR[2]!,
  W: CR[3]!,
  r: GR[2]!,
  R: GR[3]!,
  y: MO[2]!,
  Y: MO[3]!,
  g: MATERIALS.verde[3]!,
  G: MATERIALS.verde[4]!,
  b: AZ[2]!,
  B: AZ[3]!,
  N: AZ[4]!,
  a: AC[2]!,
  A: AC[3]!,
  S: AC[4]!,
  c: MATERIALS.cian[2]!,
};

export const THINGS: readonly Thing[] = [
  {
    // The machine that gives out numbers: the paper tongue, a full roll on the floor already.
    name: 'turnos',
    ramp: GR,
    art: [
      '..2222233..', '.222222333.', '.2kkkkkk33.', '.2kyykyk33.', '.2kkkkkk33.', '.222222333.', '.22wwww333.', '.22wkww333.', '.23wwww334.', '.333ww3334.', '....wW.....', '....AS.....',
      '....AS.....', '....AS.....', '....AS.....', '....AS.....', '....AS.....', '...aAAS....', '..aAAASSS..', '..kkkkkkk..',
    ],
  },
  {
    // «Sugerencias»: a box on a shredder.
    name: 'sugerencias',
    ramp: MATERIALS.haya,
    art: [
      '.....ww.....', '.....wW.....', '222kkkkkk223', '222222222234', '2wwwwwwwww34', '2wSSSwSSSw34',
      '2wwwwwwwww34', '233333333344', 'aAAAAAAAAASS', 'AkkkkkkkkkrS', 'ASSSSSSSSSSS', '.S........S.',
      '.Sw.wW.w.wS.', '.SwwWwwWwwS.', '.SWwwwWwwWS.', '.SwWwWwwWwS.', '.SSSSSSSSSS.',
    ],
  },
  {
    // A payphone with the receiver hanging.
    name: 'cabina',
    ramp: AZ,
    art: [
      '22222222222233', '2wwwwwwwwwww33', '22222222222233', '3kkkkkkkkkkk34', '3kaaaaaaaakk34',
      '3kaAAccAASkk34', '3kaAAAAAASkk34', '3kaAkAkAASkk34', '3kaAAAAAASkk34', '3kaAkAkAASkk34', '3kaAAAAAASkk34',
      '3kSSSSSSSSkk34', '3kkkkAkkkkkk34', '3kkkkAkkkkkk34', '3kkkAkkkkkkk34', '3kkkAkkkkkkk34',
      '3kkkkAkkkkkk34', '3kkkkaAkkkkk34', '3kkkkaAkkkkk34', '3kkkkkAkkkkk34', '33333333333344', '3kkkkkkkkkkk34',
      '3kkkkkkkkkkk34', '33333333333344',
    ],
  },
  {
    // The plant, plastic, with its price still on.
    name: 'planta',
    ramp: MATERIALS.hojalata,
    art: [
      '...g..gg...', '.g.gg.gG.g.', '.ggGg.gGgg.', '..gGGgGGg..', 'gg.gGGGg.gg', '.gGgGGGgGG.', '..gGGGGGG..',
      '....GGG....', '....GrG....', '.....G.....', '..1222233..', '..2333344..', '...23334...', '...23344...', '...33344...',
    ],
  },
  {
    // The vending machine: only the lettuce water is left.
    name: 'vending',
    ramp: MATERIALS.lacado,
    art: [
      '2222222222222222', '2rrrrrrrrrrrrrR3', '2rwrwwrwrwwrwrR3', '2rrrrrrrrrrrrrR3', '2kkkkkkkkkk33333',
      '2kggkkkkkkk3aa33', '2kggkkkkkkk3aa33', '2AAAAAAAAAA33333', '2kkkkkkkkkk3yy33', '2kkkkkykkkk3yy33',
      '2kkkkkykkkk33333', '2AAAAAAAAAA3kk33', '2kkkkkkkkkk3kk33', '2kkkkkkkgkk33333', '2kkkkkkkgkk33333',
      '2AAAAAAAAAA33333', '2kkkkkkkkkk33333', '2kkkkkkkkkk33333', '2222222222233333', '3kkkkkkkkkk33334',
      '3kSSSSSSSSk33334', '3333333333333334', '3333333333333334', '4444444444444444', '.kk..........kk.',
    ],
  },
  {
    name: 'fuente',
    ramp: MATERIALS.abs,
    art: [
      '..bbbB...', '.bbbbBB..', '.bwbbBB..', '.bwbbBN..', '.bbbbBN..', '.bbbBBN..', '..BBBN...', '122222223',
      '122222334', '12k22k334', '12r22b334', '1.......4', '2.......4', '2.......4', '222222334', '122223334',
      '122223334', '122223334', '122223334', '122223334', '233333344', '.kk...kk.',
    ],
  },
];

function thing(S: Canvas, t: Thing, x: number, floor: number, dim: number): void {
  const y = floor - t.art.length;
  t.art.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]!;
      if (ch === '.') continue;
      S.put(x + i, y + j, mix(ch >= '0' && ch <= '9' ? t.ramp[Math.min(t.ramp.length - 1, Number(ch) + 1)]! : LETTERS[ch]!, DEEP, dim));
    }
  });
}

/** Bolted beam seating (rows 32–46), n moulded chairs, one gone or with somebody's coat keeping the place. */
export function chairs(S: Canvas, rng: Rng, x: number, n: number, dim: number): void {
  const c = (col: RGBA): RGBA => mix(col, DEEP, dim);
  const w = n * 10;
  S.rect(x, 43, w, 1, c(AC[2]!));
  S.rect(x, 44, w, 1, c(AC[5]!));
  for (const lx of [x + 3, x + w - 5]) {
    S.rect(lx, 44, 2, 3, c(AC[4]!));
    S.rect(lx - 1, 46, 4, 1, c(AC[5]!));
  }
  const gone = rng.int(-1, n - 1);
  const kept = rng.chance(0.4) ? rng.int(0, n - 1) : -1;
  for (let i = 0; i < n; i++) {
    const cx = x + i * 10;
    if (i === gone) {
      S.rect(cx + 3, 42, 1, 1, c(AC[1]!));
      S.rect(cx + 6, 42, 1, 1, c(AC[1]!));
      continue;
    }
    // Back with rounded shoulders and its slot, then the seat coming forward.
    S.rect(cx + 1, 32, 7, 1, c(AZ[2]!));
    S.rect(cx, 33, 9, 7, c(AZ[3]!));
    S.rect(cx, 33, 1, 7, c(AZ[2]!));
    S.rect(cx + 8, 33, 1, 7, c(AZ[5]!));
    S.rect(cx + 3, 35, 3, 1, c(AZ[5]!));
    S.rect(cx, 39, 9, 1, c(AZ[5]!));
    S.rect(cx, 40, 9, 2, c(AZ[2]!));
    S.rect(cx, 42, 9, 1, c(AZ[4]!));
    if (i === kept) {
      const M = MATERIALS.carton;
      S.rect(cx + 1, 34, 7, 7, c(M[3]!));
      S.rect(cx + 2, 33, 5, 1, c(M[2]!));
      S.rect(cx + 4, 35, 1, 6, c(M[4]!));
      S.rect(cx + 1, 41, 3, 2, c(M[4]!));
    }
  }
}

/** A service window (42 × 37): its number, the perspex with the holes, the ledge; the blind down, «CERRADO», nobody, or somebody on another call. */
export function serviceWindow(S: Canvas, rng: Rng, x: number, num: number, dim: number): void {
  const c = (col: RGBA): RGBA => mix(col, DEEP, dim);
  const w = 42;
  // The number plate on top.
  S.rect(x + 15, 10, 12, 8, INK);
  S.rect(x + 16, 11, 10, 6, AZ[4]!);
  stencil(S, x + 21 - (stencilWidth(String(num)) >> 1), 12, String(num), CR[1]!);
  // Frame and what is behind.
  S.rect(x, 18, w, 19, c(AC[2]!));
  S.rect(x + 1, 19, w - 1, 18, c(AC[4]!));
  S.rect(x + 2, 20, w - 4, 16, mix(V[6]!, INK, 0.3));
  const k = rng.next();
  if (k < 0.5) {
    // The blind, all the way down (or nearly: the light is on).
    const gap = rng.chance(0.4) ? 3 : 0;
    for (let j = 20; j < 36 - gap; j++) S.rect(x + 2, j, w - 4, 1, c(j % 3 === 0 ? AC[2]! : j % 3 === 1 ? AC[3]! : AC[5]!));
    if (gap) S.rect(x + 2, 36 - gap, w - 4, gap, c(MO[2]!));
    const text = rng.pick(['CERRADO', 'VUELVO', 'PAUSA', 'SIGUIENTE']);
    const tw = stencilWidth(text);
    const tx = x + 21 - (tw >> 1);
    S.rect(tx - 2, 23, tw + 4, 9, c(CR[4]!));
    S.rect(tx - 2, 23, tw + 4, 8, c(CR[2]!));
    stencil(S, tx, 25, text, GR[3]!);
  } else {
    // The booth: a back wall, its screen, an empty chair or a back with a headset.
    S.rect(x + 2, 20, w - 4, 11, c(mix(V[3]!, MO[4]!, 0.3)));
    S.rect(x + 2, 31, w - 4, 5, c(V[5]!));
    S.rect(x + 5, 24, 11, 8, INK);
    S.rect(x + 6, 25, 9, 6, c(MATERIALS.cian[3]!));
    S.rect(x + 7, 26, 5, 1, c(MATERIALS.cian[1]!));
    S.rect(x + 7, 28, 6, 1, c(MATERIALS.cian[4]!));
    if (k < 0.75) {
      S.rect(x + 22, 24, 10, 9, c(MATERIALS.goma[3]!));
      S.rect(x + 22, 24, 10, 1, c(MATERIALS.goma[1]!));
      S.rect(x + 26, 33, 2, 3, c(MATERIALS.goma[4]!));
    } else {
      const who = mix(MATERIALS.traje[6]!, INK, 0.3);
      S.rect(x + 24, 22, 7, 7, who);
      S.rect(x + 25, 21, 5, 1, c(AC[2]!));
      S.rect(x + 23, 23, 2, 4, c(AC[2]!));
      S.rect(x + 30, 23, 2, 4, c(AC[2]!));
      S.rect(x + 20, 30, 15, 6, who);
      S.rect(x + 22, 29, 11, 1, who);
    }
    // The perspex: a reflection across it, and the holes to shout through.
    for (let j = 20; j < 36; j++) for (const o of [0, 1, 5]) S.put(x + 36 - (j - 20) + o - 4, j, mix(S.get(x + 36 - (j - 20) + o - 4, j), CR[0]!, 0.22));
    for (const [i, j] of [[0, 0], [3, 0], [-3, 0], [0, 2], [3, 2], [-3, 2]] as const) S.put(x + 19 + i, 31 + j, INK);
  }
  // The ledge, with the tray that only goes one way.
  S.rect(x - 2, 36, w + 4, 2, c(V[0]!));
  S.rect(x - 2, 38, w + 4, 1, c(V[2]!));
  S.rect(x - 2, 39, w + 4, 1, INK);
  S.rect(x + 15, 36, 12, 1, c(AC[5]!));
  for (const bx of [x + 2, x + w - 5]) for (let j = 0; j < 3; j++) S.rect(bx, 40 + j, 3 - j, 1, c(V[1]!));
}

/**
 * The waiting room along the back wall, over `wallPaint`: what hangs on it (`taken`: the sign, the
 * slogan, the screen, the clocks) is already up, so only low things go under that, and nothing in
 * front of the north door. Returns the names of what was placed.
 */
export function waitingRoom(
  S: Canvas, rng: Rng, x0: number, x1: number, lamps: readonly number[], door: readonly [number, number] | null, taken: ReadonlyArray<readonly [number, number]>,
): string[] {
  const placed: string[] = [];
  const dimAt = (x: number): number => {
    const d = Math.min(999, ...lamps.map((l) => Math.abs(l - x)));
    return d < 40 ? 0.06 : d < 80 ? 0.18 : 0.28;
  };
  const sections: Array<readonly [number, number]> = door ? [[x0 + 2, door[0] - 5], [door[1] + 5, x1 - 2]] : [[x0 + 2, x1 - 2]];
  let queue: Thing[] = [];
  let num = rng.int(1, 4);
  let lastWindow = -999;
  for (const [a, b] of sections) {
    let x = a + rng.int(0, 4);
    while (b - x >= 12) {
      // How far it can go before meeting something hung on the wall.
      const under = taken.find(([p, q]) => x < q + 3 && x > p - 3);
      const next = Math.min(b, ...taken.filter(([p]) => p - 3 >= x).map(([p]) => p - 3));
      const room = under ? 0 : next - x;
      if (room >= 48 && x - lastWindow > 60 && rng.chance(0.9)) {
        serviceWindow(S, rng, x + 3, num, dimAt(x + 24));
        placed.push('ventanilla');
        num += rng.int(1, 3);
        x += 48 + rng.int(2, 5);
        lastWindow = x;
        continue;
      }
      if (room >= 12 && rng.chance(0.65)) {
        if (queue.length === 0) queue = rng.shuffle([...THINGS]);
        const i = queue.findIndex((t) => t.art[0]!.length <= room);
        if (i >= 0) {
          const [t] = queue.splice(i, 1);
          thing(S, t!, x, 47, dimAt(x + 6));
          placed.push(t!.name);
          x += t!.art[0]!.length + rng.int(3, 7);
          continue;
        }
      }
      const n = Math.min(rng.int(3, 4), Math.floor((b - x) / 10));
      if (n < 2) break;
      chairs(S, rng, x, n, dimAt(x + n * 5));
      placed.push('sillas');
      x += n * 10 + rng.int(5, 12);
    }
  }
  return placed;
}

// ---------------------------------------------------------------------------------------------
// Inside the room.

/** What is left on a counter, seen from above, in the 18 × 18 px at (x, y). */
function leftOnTop(S: Canvas, rng: Rng, x: number, y: number): void {
  const low = V[2]!;
  const k = rng.int(0, 3);
  if (k === 0) {
    // A phone off the hook, the cord in loops.
    S.rect(x + 3, y + 4, 11, 12, low);
    S.rect(x + 2, y + 3, 11, 12, MATERIALS.goma[3]!);
    S.rect(x + 2, y + 3, 11, 1, MATERIALS.goma[1]!);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) S.rect(x + 7 + i * 2, y + 6 + j * 2, 1, 1, CR[2]!);
    S.rect(x + 8, y + 12, 3, 1, GR[2]!);
    S.rect(x + 15, y + 1, 3, 12, MATERIALS.goma[4]!);
    S.rect(x + 15, y + 1, 1, 12, MATERIALS.goma[2]!);
    for (let i = 0; i < 5; i++) S.put(x + 12 + i, y + 15 + (i % 2), MATERIALS.goma[4]!);
  } else if (k === 1) {
    // The complaint forms, in triplicate, with the stamp on top: NO.
    S.rect(x + 3, y + 3, 11, 14, low);
    S.rect(x + 2, y + 2, 11, 14, CR[2]!);
    S.rect(x + 2, y + 15, 11, 1, CR[4]!);
    S.rect(x + 12, y + 2, 1, 14, MATERIALS.cartulina[2]!);
    for (const j of [4, 6, 8]) S.rect(x + 4, y + j, j === 8 ? 4 : 7, 1, AC[3]!);
    stencil(S, x + 4, y + 10, 'NO', GR[2]!);
  } else if (k === 2) {
    // The bell, its button worn by use.
    oval(x + 9, y + 10, 6, 5, (px, py) => S.put(px, py, low));
    oval(x + 8, y + 9, 6, 5, (px, py, d) => S.put(px, py, MATERIALS.laton[d > 0.7 ? 3 : px - x < 8 && py - y < 9 ? 0 : 1]!));
    S.rect(x + 7, y + 8, 2, 2, MATERIALS.laton[2]!);
  } else {
    // The pen on its chain, without the pen.
    S.rect(x + 2, y + 4, 4, 4, AC[3]!);
    S.rect(x + 2, y + 4, 4, 1, AC[1]!);
    for (let i = 0; i < 11; i++) S.rect(x + 5 + i, y + 8 + Math.round(Math.sin(i / 1.7) * 2) + (i >> 1), 1, 1, i % 2 ? AC[1]! : AC[4]!);
  }
}

/**
 * One tile of a service counter (interior wall): the laminate top with its steel edge, the perspex
 * standing along the front, and over floor, 15 px of panelled front with the window's number.
 */
export function counterUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 9 : T;
  S.rect(x, y, T, topH, V[1]!);
  if (!o.left) for (let j = 0; j < topH; j++) S.put(x, y + j, V[2]!);
  if (!o.up && !o.front) for (let i = 0; i < T; i++) S.put(x + i, y, V[2]!);
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y + 1, V[0]!);
  if (o.left) for (let j = 1; j < topH; j++) S.put(x + 1, y + j, V[0]!);
  if (o.right) for (let j = 2; j < topH; j++) S.put(x + T - 2, y + j, V[2]!);
  if (!o.front) {
    if (rng.chance(0.7)) leftOnTop(S, rng, x + 3, y + 3);
  } else {
    const G = MATERIALS.vidrio;
    const fy = y + topH;
    // The perspex, with its lit edge, the reflections and the holes.
    for (let i = 0; i < T; i++) {
      S.put(x + i, y + 2, G[1]!);
      for (let j = 3; j < 7; j++) S.put(x + i, y + j, mix(S.get(x + i, y + j), (i + j) % 12 < 3 ? G[2]! : G[4]!, 0.55));
      S.put(x + i, y + 7, V[0]!);
      S.put(x + i, y + 8, V[2]!);
      S.put(x + i, fy, INK);
    }
    for (let i = 9; i < 16; i += 3) S.put(x + i, y + 5, INK);
    if (o.left) S.rect(x + 1, y + 2, 1, 5, AC[1]!);
    if (o.right) S.rect(x + T - 2, y + 2, 1, 5, AC[3]!);
    // The front: a panel per tile, the kick plate below.
    S.rect(x, fy + 1, T, T - topH - 1, V[3]!);
    for (let i = 0; i < T; i++) {
      S.put(x + i, fy + 1, V[5]!);
      S.put(x + i, fy + 2, V[2]!);
      S.put(x + i, y + T - 5, V[5]!);
      S.put(x + i, y + T - 4, AC[3]!);
      S.put(x + i, y + T - 3, AC[4]!);
      S.put(x + i, y + T - 2, AC[5]!);
      S.put(x + i, y + T - 1, INK);
    }
    for (let j = fy + 2; j < y + T - 5; j++) {
      S.put(x, j, V[2]!);
      S.put(x + T - 1, j, V[5]!);
    }
    // By its place in the row: the number, the «cerrada» card, the arrow to another counter.
    const n = (Math.floor(x / T) * 3 + Math.floor(y / T) * 2) % 5;
    if (n === 0 || n === 3) {
      S.rect(x + 7, fy + 2, 10, 8, INK);
      S.rect(x + 8, fy + 3, 8, 6, AZ[4]!);
      const num = String(((Math.floor(x / T) + Math.floor(y / T)) % 9) + 1);
      stencil(S, x + 12 - (stencilWidth(num) >> 1), fy + 3, num, CR[1]!);
    } else if (n === 1) {
      S.rect(x + 5, fy + 3, 14, 6, CR[2]!);
      S.rect(x + 5, fy + 8, 14, 1, CR[4]!);
      S.rect(x + 7, fy + 4, 10, 2, GR[3]!);
      S.rect(x + 7, fy + 7, 6, 1, AC[3]!);
    } else if (n === 4) {
      for (let i = 0; i < 10; i++) S.rect(x + 6 + i, fy + 5, 1, 2, MO[3]!);
      for (let j = 0; j < 4; j++) S.rect(x + 15 + j - 1, fy + 2 + j, 1, 8 - j * 2, MO[3]!);
    }
  }
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}
