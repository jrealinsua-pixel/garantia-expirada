// M14c (a8e): floor 4 (Oficinas) in the new style (docs/ESTILO_ARTE.md): the cord carpet tiles laid
// quarter-turned (`moqueta`) and their variations, the mineral ceiling tiles on top of the side and
// front walls (`pladur`), the PVC skirting with its floor boxes, the radiators and the motivational
// posters, the office along the back wall (bookcases of lever arch files, windows where somebody is
// still working, filing cabinets, the copier, the coffee machine, the water cooler, the coat nobody
// came back for, and the company's values coming unstuck), the suspended ceiling with its louvred
// panels, and the padded cupboards of the cubicles (`fieltro`). Used by src/art/room.ts for level 4;
// the decoration of the floor stays in src/art/oficinas.ts.
//
// Same rules as the other floors: the floor dark and flat, the things on the back wall in the middle
// and low tones of their ramps. This is the greyest floor on purpose: the colour is the bullets'.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Ramp6 } from './paleta.ts';
import { VALUES, type CarpetVariant } from './oficinas.ts';
import { stencil, stencilWidth } from './warehouse.ts';
import type { UnitSides } from './almacen-estanterias.ts';

const T = 24;
const M = MATERIALS.moqueta;
const P = MATERIALS.pladur;
const F = MATERIALS.fieltro;
const AC = MATERIALS.acero;
const CR = MATERIALS.crema;
const BG = MATERIALS.beige;
/** The shadow the things on the wall fade into, away from the lamps. */
const DEEP = P[6]!;
/** The fluorescent light: cold and a little green. */
const COLD: RGBA = [222, 236, 240, 255];

// ---------------------------------------------------------------------------------------------
// The floor.

/** The two pile directions: the same carpet, a hair lighter when it runs across. */
const pile = (across: boolean): RGBA => (across ? M[3]! : mix(M[3]!, M[4]!, 0.4));
/** The batch that did not match. */
const ODD = mix(M[3]!, F[4]!, 0.42);

/** A carpet tile: flat, a cord every 4 px in the direction of its pile, the seam on its top and left and its turned edge on the other two. */
export function carpet(S: Canvas, x: number, y: number, across: boolean, base: RGBA = pile(across)): void {
  const cord = mix(base, M[2]!, 0.26);
  const seam = mix(base, M[6]!, 0.55);
  const edge = mix(base, M[5]!, 0.4);
  S.rect(x, y, T, T, base);
  for (let k = 3; k < T - 1; k += 4) {
    for (let i = 1; i < T - 1; i++) {
      if (across) S.put(x + i, y + k, cord);
      else S.put(x + k, y + i, cord);
    }
  }
  for (let k = 0; k < T; k++) {
    S.put(x + T - 1, y + k, edge);
    S.put(x + k, y + T - 1, edge);
    S.put(x + k, y, seam);
    S.put(x, y + k, seam);
  }
}

/** Fill an ellipse; `paint` gets the offset and how far out it is (0 the centre, 1 the rim). */
function oval(cx: number, cy: number, rx: number, ry: number, paint: (x: number, y: number, d: number) => void): void {
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    for (let i = -Math.ceil(rx); i <= rx; i++) {
      const d = (i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2;
      if (d <= 1) paint(cx + i, cy + j, d);
    }
  }
}

export function paintCarpet(S: Canvas, rng: Rng, x: number, y: number, across: boolean, v: CarpetVariant): void {
  const base = pile(across);
  switch (v) {
    case 'stain': {
      // Coffee, scrubbed: the rim dried darker, the middle went pale, and a drip beside it.
      const brown = MATERIALS.carton[4]!;
      const cx = x + rng.int(9, 14);
      const cy = y + rng.int(9, 14);
      const r = rng.int(5, 6);
      oval(cx, cy, r, r - 1, (px, py, d) => S.put(px, py, mix(S.get(px, py), d > 0.55 ? brown : M[2]!, d > 0.55 ? 0.5 : 0.3)));
      const dx = cx + (rng.chance(0.5) ? r + 2 : -r - 3);
      if (dx > x + 1 && dx < x + T - 3) S.rect(dx, cy + 2, 2, 2, mix(base, brown, 0.5));
      break;
    }
    case 'worn': {
      // Where a chair lived: the pile flattened and shiny, with the dents of its five castors.
      const cx = x + 12;
      const cy = y + 12;
      const flat = mix(base, M[2]!, 0.42);
      oval(cx, cy, 9, 8, (px, py) => S.put(px, py, flat));
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
        const px = Math.round(cx + Math.cos(a) * 6) - 1;
        const py = Math.round(cy + Math.sin(a) * 5) - 1;
        S.rect(px, py, 2, 2, M[4]!);
      }
      break;
    }
    case 'patch': {
      // A tile from another batch: bluer, and its pile the other way.
      carpet(S, x, y, !across, ODD);
      for (let k = 1; k < T - 1; k++) {
        S.put(x + k, y + 1, mix(ODD, M[1]!, 0.22));
        S.put(x + 1, y + k, mix(ODD, M[1]!, 0.22));
      }
      break;
    }
    case 'gum': {
      // Chewing gum, trodden flat years ago, and the footprint's worth of dirt it caught.
      const gx = x + rng.int(6, T - 12);
      const gy = y + rng.int(6, T - 10);
      const gum = mix(MATERIALS.cartulina[4]!, M[1]!, 0.78);
      S.rect(gx, gy, 5, 3, gum);
      S.rect(gx + 1, gy, 2, 1, mix(gum, M[0]!, 0.4));
      S.rect(gx + 1, gy + 3, 4, 1, M[5]!);
      S.put(gx + 5, gy + 2, M[5]!);
      break;
    }
    case 'curled': {
      // The corner coming up: the glue underneath, the rolled edge and the shadow it throws.
      const right = rng.chance(0.5);
      const at = (i: number): number => (right ? x + T - 1 - i : x + i);
      const glue = mix(MATERIALS.carton[4]!, M[5]!, 0.55);
      for (let j = 0; j < 9; j++) {
        for (let i = 0; i < 9 - j; i++) {
          const d = i + j;
          S.put(at(i), y + T - 1 - j, d >= 7 ? mix(M[1]!, M[2]!, d === 8 ? 0.3 : 0.8) : d === 6 ? M[6]! : d === 5 ? M[5]! : glue);
        }
      }
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------------------------------------
// Side and front walls.

/**
 * The top of the side and front walls: the suspended ceiling goes on over them: mineral fibre tiles
 * on a metal grid, with their pinholes in short runs; some with an air grille, some with a damp stain.
 */
export function wallTop(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x, y, T, T, P[4]!);
  for (let k = 0; k < T; k++) {
    S.put(x + k, y, P[2]!);
    S.put(x, y + k, P[2]!);
    if (k === 0) continue;
    S.put(x + k, y + 1, P[6]!);
    S.put(x + 1, y + k, P[6]!);
    if (k > 1) {
      S.put(x + k, y + T - 1, P[5]!);
      S.put(x + T - 1, y + k, P[5]!);
    }
  }
  S.put(x, y, P[1]!);
  const k = rng.next();
  if (k < 0.16) {
    // The air conditioning's diffuser: square rings, one inside the other.
    for (const d of [5, 8]) {
      for (let i = d; i < T + 1 - d; i++) {
        S.put(x + i, y + d, P[6]!);
        S.put(x + d, y + i, P[6]!);
        S.put(x + i, y + T - d, P[2]!);
        S.put(x + T - d, y + i, P[2]!);
      }
    }
    S.rect(x + 11, y + 11, 3, 3, P[6]!);
    return;
  }
  if (k < 0.24) {
    const damp = mix(P[4]!, MATERIALS.carton[4]!, 0.16);
    oval(x + 12, y + 13, 7, 5, (px, py, d) => S.put(px, py, d > 0.6 ? damp : mix(P[4]!, damp, 0.5)));
  }
  // Pinholes: pairs, staggered, the same on every tile (they come out of a machine).
  for (let j = 5; j < T - 3; j += 5) {
    for (let i = 5 + ((j % 2) * 3); i < T - 4; i += 6) {
      S.put(x + i, y + j, P[5]!);
      S.put(x + i + 1, y + j, P[5]!);
    }
  }
}

/** The skirting (5 px): rounded grey PVC, its joints, and a floor box with a plug and a network port every two tiles. */
export function skirting(S: Canvas, x: number, y: number, w: number, h: number, vertical: boolean, flip = false): void {
  const lid: readonly RGBA[] = [P[0]!, P[1]!, P[2]!, P[3]!, P[6]!];
  const len = vertical ? h : w;
  const at = (i: number, k: number, c: RGBA): void => {
    if (vertical) S.put(x + (flip ? 4 - k : k), y + i, c);
    else S.put(x + i, y + k, c);
  };
  for (let i = 0; i < len; i++) for (let k = 0; k < 5; k++) at(i, k, i % 48 === 47 && k < 4 ? P[4]! : lid[k]!);
  for (let i = 20; i + 8 < len; i += 48) {
    for (let a = 0; a < 8; a++) for (let k = 0; k < 4; k++) at(i + a, k, k === 0 || a === 0 ? CR[3]! : k === 3 || a === 7 ? CR[5]! : CR[4]!);
    at(i + 2, 1, INK);
    at(i + 2, 2, INK);
    at(i + 5, 1, MATERIALS.azul[4]!);
    at(i + 5, 2, INK);
  }
}

/** The corner piece of the skirting (5 × 5). */
export function cornerPiece(S: Canvas, x: number, y: number): void {
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) S.put(x + i, y + j, j === 0 || i === 0 ? P[0]! : j === 4 || i === 4 ? P[4]! : P[1]!);
}

/** A cast-iron radiator on a side wall (8 × 22): the two pipes it hangs from, six fat columns, the valve, and one out of three a sock left to dry. */
export function radiator(S: Canvas, rng: Rng, x: number, y: number): void {
  const R = [0, 1, 2, 3, 4, 5].map((i) => mix(CR[i]!, P[Math.max(0, i - 2)]!, 0.5));
  S.rect(x - 1, y - 1, 8, 20, INK);
  for (let j = 0; j < 18; j++) {
    const m = j % 3;
    for (let i = 0; i < 6; i++) {
      const pipe = i === 1 || i === 4;
      S.put(x + i, y + j, m === 2 ? (pipe ? R[4]! : P[5]!) : R[(m === 0 ? 2 : 3) + (i === 5 ? 1 : 0) - (i === 0 && m === 0 ? 1 : 0)]!);
    }
  }
  S.rect(x + 1, y + 18, 1, 3, MATERIALS.laton[2]!);
  S.put(x, y + 19, MATERIALS.laton[1]!);
  if (rng.chance(0.33)) {
    const W = MATERIALS.hojalata;
    S.rect(x, y + 6, 6, 3, W[3]!);
    S.rect(x + 1, y + 6, 1, 3, W[1]!);
    S.rect(x + 4, y + 9, 2, 3, W[4]!);
    S.rect(x, y + 9, 6, 1, W[5]!);
  }
}

/** A framed motivational poster on a side wall (12 × 14): the summit, the rowers, or the tip of the iceberg. Nobody reads the caption. */
export function poster(S: Canvas, rng: Rng, x: number, y: number): void {
  const R = rng.pick([MATERIALS.violeta, MATERIALS.azul, MATERIALS.granate]);
  S.rect(x - 1, y - 1, 12, 14, INK);
  S.rect(x, y, 10, 12, P[5]!);
  S.rect(x, y, 10, 8, R[5]!);
  S.rect(x, y + 4, 10, 4, R[4]!);
  const k = rng.int(0, 2);
  if (k === 0) {
    const top = [1, 2, 3, 5, 6, 5, 3, 4, 3, 2];
    top.forEach((h, i) => S.rect(x + i, y + 8 - h, 1, h, i < 5 ? AC[3]! : AC[4]!));
    S.rect(x + 4, y + 2, 1, 2, CR[1]!);
  } else if (k === 1) {
    S.rect(x, y + 5, 10, 3, MATERIALS.azul[4]!);
    S.rect(x + 1, y + 5, 8, 1, CR[3]!);
    for (const i of [2, 4, 6]) {
      S.rect(x + i, y + 3, 1, 2, MATERIALS.piel[3]!);
      S.put(x + i + 1, y + 6, CR[2]!);
    }
  } else {
    S.rect(x, y + 3, 10, 5, MATERIALS.azul[5]!);
    S.rect(x + 4, y + 1, 2, 2, CR[1]!);
    S.rect(x + 3, y + 3, 4, 2, MATERIALS.cian[3]!);
    S.rect(x + 2, y + 5, 6, 2, MATERIALS.cian[4]!);
  }
  S.rect(x + 2, y + 9, 6, 1, MATERIALS.mostaza[2]!);
  S.rect(x + 3, y + 11, 4, 1, P[2]!);
}

// ---------------------------------------------------------------------------------------------
// The ceiling.

/** The suspended ceiling (rows 0–9): tiles seen edge-on, the grid, a tile missing with its wire, a damp one. */
export function ceiling(S: Canvas, rng: Rng, w: number): void {
  for (let x = 0; x < w; x++) {
    const m = x % T;
    for (let y = 0; y < 8; y++) S.put(x, y, m === 0 ? P[1]! : m === 1 ? P[5]! : y === 0 ? P[3]! : P[4]!);
    S.put(x, 8, P[1]!);
    S.put(x, 9, P[6]!);
    if (m >= 5 && m < 21 && m % 6 >= 4) {
      S.put(x, 3, P[5]!);
      S.put(x, 6, P[5]!);
    }
  }
  const last = Math.max(1, Math.floor(w / T) - 2);
  const gone = rng.int(1, last) * T;
  S.rect(gone + 1, 0, T - 1, 8, mix(P[6]!, INK, 0.6));
  // The duct up there, and the wire that fixed something once.
  S.rect(gone + 1, 1, T - 1, 2, P[5]!);
  for (let j = 3; j < 13; j++) S.put(gone + 12 + (j > 8 ? 1 : 0), j, MATERIALS.goma[2]!);
  S.put(gone + 13, 13, MATERIALS.laton[1]!);
  const damp = rng.int(1, last) * T;
  if (damp !== gone) oval(damp + 12, 4, 7, 2, (px, py, d) => S.put(px, py, mix(P[4]!, MATERIALS.carton[4]!, d > 0.5 ? 0.4 : 0.2)));
}

/** A louvred fluorescent panel (44 × 5): the steel frame, the cold light between its blades. */
export function lamp(S: Canvas, x: number, y: number): void {
  for (let i = 0; i < 44; i++) {
    const end = i === 0 || i === 43;
    const blade = i % 6 === 1;
    S.put(x + i, y, AC[end ? 4 : 2]!);
    for (let j = 1; j < 4; j++) S.put(x + i, y + j, end ? AC[4]! : blade ? AC[3]! : j === 1 ? mix(COLD, AC[2]!, 0.35) : j === 2 ? COLD : SHINE);
    if (!end) S.put(x + i, y + 4, mix(COLD, P[4]!, 0.5));
  }
}

// ---------------------------------------------------------------------------------------------
// The back wall: bays of an office, from wall to wall.

/** A thing standing on the floor of the back wall. Digits: tones of its ramp; letters, LETTERS. */
interface Thing {
  name: string;
  ramp: Ramp6;
  art: readonly string[];
}

const LETTERS: Readonly<Record<string, RGBA>> = {
  k: INK,
  w: CR[2]!,
  W: CR[3]!,
  b: MATERIALS.azul[2]!,
  B: MATERIALS.azul[3]!,
  N: MATERIALS.azul[4]!,
  r: MATERIALS.granate[2]!,
  R: MATERIALS.granate[3]!,
  g: MATERIALS.verde[3]!,
  G: MATERIALS.verde[4]!,
  y: MATERIALS.mostaza[2]!,
  Y: MATERIALS.mostaza[3]!,
  c: MATERIALS.carton[2]!,
  C: MATERIALS.carton[3]!,
  D: MATERIALS.carton[4]!,
  a: AC[2]!,
  A: AC[3]!,
  S: AC[4]!,
  t: MATERIALS.traje[3]!,
  U: MATERIALS.traje[4]!,
  V: MATERIALS.traje[5]!,
};

export const THINGS: readonly Thing[] = [
  {
    name: 'fuente',
    ramp: BG,
    art: [
      '..bbbB...', '.bbbbBB..', '.bwbbBB..', '.bwbbBN..', '.bbbbBN..', '.bbbBBN..', '..BBBN...', '122222223', '122222334', '12k22k334', '12r22b334',
      '1.......4', '2.www...4', '2.wwW...4', '222222334', '122223334', '122223334', '122223334', '122223334', '122223334', '233333344', '.kk...kk.',
    ],
  },
  {
    name: 'ficus',
    ramp: MATERIALS.granate,
    art: [
      '....gg.....', '..g.gG.gg..', '.ggG.gGGgG.', 'gGgG.gG..GG', '..GGDgGgG..', '.gG.DDGGgG.', 'gGG..D.GGgG', 'G.G.DD...GG', '....D..G...', '....DD.....', '.....D.....',
      '....DD.....', '....D......', '..1222233..', '..2333344..', '...23334...', '...23344...', '...23344...',
    ],
  },
  {
    name: 'perchero',
    ramp: MATERIALS.haya,
    art: [
      '3...4...3', '.3..4..3.', '..33433..', '....4....', '...UtU...', '..Utttt..', '.UttrtUV.', '.UttrtUV.', '.UttRtUV.', '.UttRtUV.', '.UtttUUV.', '.UtttUUV.',
      '.UtttUUV.', '.UttUUUV.', '.VVVVVVV.', '....4....', '....4....', '....4....', '....4....', '...344...', '..3.4.4..', '.3..4..4.',
    ],
  },
  {
    name: 'fotocopiadora',
    ramp: BG,
    art: [
      '.....wwwwwww......', '....wwwwwwwW......', '.1111111111111....', '12222222222223....', '1222222222222344..', '122kkkk22r2g2344..', '122222222222233aaa', '233333333333334AAA',
      'kkkkkkkkkkkkkkk...', '122222222222233...', '1222222222222334..', '12SSSSSSSSSS2334..', '1222222222222334..', '1222222222222334..', '12SSSSSSSSSS2334..', '1222222222222334..',
      '2333333333333344..', '.kk..........kk...',
    ],
  },
  {
    name: 'cafe',
    ramp: MATERIALS.granate,
    art: [
      '22222222222233', '2aaaaaaaaaa333', '2aYDYcYDYca344', '2aDcYDcYDca344', '2aYDcDYDYca344', '2aAAAAAAAAa344', '233333333ww344', '23333y333Ww344', '23333y333ww344', '23333y333Ww344',
      '233333333kk344', '233333333kk344', '23kkkkkkkkk344', '23kkSSkkkkk344', '23kkwwkkkkk344', '23kkWWkkkkk344', '23AAAAAAAAA344', '23333333333344', '33333333333344', '33333333333344',
      '33333333333344', '33333333333344', '33333333333344', '44444444444444', '.kk........kk.',
    ],
  },
  {
    name: 'trituradora',
    ramp: MATERIALS.lacado,
    art: ['..wwwwww..', '..wAwAAw..', '..wwwwww..', '1122222233', '2kkkkkk3r3', '2233333334', '.S......S.', '.Sw.w.w.S.', '.SwwWwwwS.', '.SWwwwWwS.', '.SwWwwwWS.', '.SSSSSSSS.'],
  },
  {
    name: 'silla',
    ramp: MATERIALS.fieltro,
    art: [
      '.112222...', '.1222223..', '.1222223..', '.1222233..', '.1222233..', '.1222333..',
      '..22333...', '...kk.....', '1112222233', 'k.2223334k', 'k...kk...k', '....AS....', '....AS....', '.SSSASSSS.', '.k..kk..k.',
    ],
  },
  {
    name: 'despido',
    ramp: MATERIALS.carton,
    art: ['...g..ww....', '.ggG.gwbw...', '..GgGGwBw.yy', '...D..www.yY', '111111111122', '122333332233', '122222222234', '122222222334', '122rr2222334', '122222222334', '233333333344'],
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

/** Lever arch files: blue, black, the odd red one, all labelled by year. */
const BINDERS: readonly Ramp6[] = [MATERIALS.azul, MATERIALS.azul, MATERIALS.goma, MATERIALS.traje, MATERIALS.granate, MATERIALS.hojalata, MATERIALS.mostaza];

/** A row of lever arch files from x0 to x1 on `plank`: spines with their label and finger hole, gaps, one fallen over. */
function binders(S: Canvas, rng: Rng, x0: number, x1: number, plank: number, room: number, dim: number): void {
  const c = (col: RGBA): RGBA => mix(col, DEEP, dim);
  let x = x0;
  while (x < x1 - 3) {
    const left = x1 - x;
    const k = rng.next();
    if (k < 0.1 && left >= 7) {
      // Loose paper piled flat, the way things get filed on a Friday.
      const w = Math.min(left, rng.int(7, 10));
      const n = rng.int(2, 4);
      for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) S.put(x + i + (j % 2), plank - 1 - j, c(j % 2 ? CR[4]! : CR[2]!));
      x += w + 2;
      continue;
    }
    if (k < 0.2) {
      x += rng.int(2, 5);
      continue;
    }
    // One company buys them all alike: runs of the same colour, year after year.
    const R = rng.pick(BINDERS);
    const h = room - rng.int(0, 1);
    for (let n = rng.int(2, 5); n > 0 && x + 4 <= x1; n--) {
      for (let j = 0; j < h; j++) {
        S.put(x, plank - h + j, c(R[j === 0 ? 1 : 2]!));
        S.put(x + 1, plank - h + j, c(R[j === 0 ? 2 : 3]!));
        S.put(x + 2, plank - h + j, c(R[j === 0 ? 2 : 3]!));
        S.put(x + 3, plank - h + j, c(R[5]!));
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S.put(x + i, plank - h + 2 + j, c(j === 1 && i > 0 ? AC[4]! : CR[i === 2 ? 3 : 2]!));
      if (h >= 8) {
        S.put(x + 1, plank - 3, c(INK));
        S.put(x + 1, plank - 2, c(R[1]!));
      }
      x += 4;
    }
  }
}

/** A bookcase of steel shelves, w px wide, full of files (rows 12–46). */
function bookcase(S: Canvas, rng: Rng, x: number, w: number, dim: number): void {
  S.rect(x, 12, w, 35, mix(P[6]!, INK, 0.45));
  for (const plank of [23, 34, 45]) {
    binders(S, rng, x + 2, x + w - 2, plank, 9, dim);
    for (let i = 1; i < w - 1; i++) {
      S.put(x + i, plank, P[0]!);
      S.put(x + i, plank + 1, P[3]!);
    }
  }
  for (let i = 0; i < w; i++) {
    S.put(x + i, 11, P[0]!);
    S.put(x + i, 12, P[2]!);
  }
  for (let j = 12; j < 47; j++) {
    S.put(x, j, P[1]!);
    S.put(x + 1, j, P[3]!);
    S.put(x + w - 2, j, P[2]!);
    S.put(x + w - 1, j, P[5]!);
  }
}

/** The blinds' slats: cream plastic gone grey. */
const SLAT = [mix(CR[3]!, P[2]!, 0.45), mix(CR[4]!, P[3]!, 0.45)] as const;

/** A window to the next office, where somebody is still working: the blinds half down, a head against the only lamp on. Or the street, at an hour nobody should know. */
function window(S: Canvas, rng: Rng, x: number, w: number): void {
  const y0 = 13;
  const y1 = 37;
  const street = rng.chance(0.4);
  const sky = MATERIALS.azul;
  S.rect(x, y0, w, y1 - y0, P[0]!);
  S.rect(x + 1, y0 + 1, w - 2, y1 - y0 - 2, street ? mix(sky[6] ?? sky[5]!, INK, 0.35) : mix(MATERIALS.mostaza[4]!, P[5]!, 0.55));
  const gx0 = x + 2;
  const gx1 = x + w - 2;
  if (street) {
    // Office blocks with a few windows lit: there too.
    let bx = gx0;
    while (bx < gx1) {
      const bw = Math.min(gx1 - bx, rng.int(7, 12));
      const bh = rng.int(8, 17);
      S.rect(bx, y1 - 2 - bh, bw, bh, mix(sky[5]!, INK, rng.chance(0.5) ? 0.3 : 0.5));
      for (let j = y1 - bh; j < y1 - 3; j += 3) for (let i = bx + 1; i < bx + bw - 2; i += 3) if (rng.chance(0.3)) S.rect(i, j, 2, 1, MATERIALS.mostaza[2]!);
      bx += bw;
    }
  } else {
    // The lamp's glow, the screen, and whoever it is, from behind.
    const cx = x + Math.round(w / 2) + rng.int(-5, 5);
    S.rect(gx0, y1 - 8, gx1 - gx0, 6, mix(MATERIALS.carton[5]!, INK, 0.3));
    S.rect(gx0, y0 + 1, gx1 - gx0, y1 - y0 - 9, mix(MATERIALS.mostaza[4]!, P[4]!, 0.3));
    S.rect(cx - 10, y0 + 5, 22, y1 - y0 - 13, mix(MATERIALS.mostaza[3]!, P[4]!, 0.35));
    S.rect(cx - 7, y1 - 14, 8, 6, MATERIALS.cian[3]!);
    S.rect(cx - 7, y1 - 14, 8, 1, MATERIALS.cian[2]!);
    const who = mix(MATERIALS.traje[6]!, INK, 0.4);
    S.rect(cx, y1 - 17, 6, 6, who);
    S.rect(cx + 1, y1 - 18, 4, 1, who);
    S.rect(cx + 1, y1 - 11, 4, 1, who);
    S.rect(cx - 3, y1 - 10, 12, 8, who);
    S.rect(cx - 2, y1 - 11, 10, 1, who);
  }
  // The blinds: slats with their lit edge, one end hanging lower because the cord is broken.
  const down = rng.int(6, 11);
  const slope = rng.chance(0.4) ? rng.pick([-1, 1]) : 0;
  for (let i = x + 1; i < x + w - 1; i++) {
    const end = y0 + 1 + down + Math.round(slope * ((i - x) / w - 0.5) * 6);
    for (let j = y0 + 1; j < end; j++) S.put(i, j, (j - y0) % 3 === 1 ? SLAT[0] : (j - y0) % 3 === 2 ? SLAT[1] : P[5]!);
    S.put(i, end, SLAT[0]);
  }
  // Frame and mullion.
  const mid = x + (w >> 1);
  for (let j = y0; j < y1; j++) {
    S.put(x, j, P[0]!);
    S.put(x + w - 1, j, P[4]!);
    if (w > 34) {
      S.put(mid, j, P[1]!);
      S.put(mid + 1, j, P[4]!);
    }
  }
  for (let i = x - 1; i <= x + w; i++) {
    S.put(i, y1 - 1, CR[3]!);
    S.put(i, y1, P[1]!);
    S.put(i, y1 + 1, P[5]!);
  }
}

/** A filing cabinet (13 px wide) of three drawers; one will not close. */
function filing(S: Canvas, rng: Rng, x: number, floor: number, h: number, dim: number): void {
  const R = rng.pick([AC, BG, MATERIALS.hojalata]);
  const c = (i: number): RGBA => mix(R[i]!, DEEP, dim);
  const y = floor - h;
  S.rect(x, y, 13, h, c(3));
  for (let i = 0; i < 13; i++) S.put(x + i, y, c(1));
  const each = Math.floor((h - 1) / 3);
  const open = rng.chance(0.4) ? rng.int(0, 1) : -1;
  for (let n = 0; n < 3; n++) {
    const dy = y + 1 + n * each;
    for (let i = 1; i < 12; i++) {
      S.put(x + i, dy, c(2));
      S.put(x + i, dy + each - 1, c(5));
    }
    S.rect(x + 4, dy + 2, 5, 1, c(1));
    S.rect(x + 4, dy + 3, 5, 1, c(5));
    if (n === open) {
      // Paper sticking out of the top, and the drawer a step forward.
      for (let i = 2; i < 11; i++) S.put(x + i, dy - (i % 3 === 0 ? 1 : 0), mix(CR[2]!, DEEP, dim));
      S.rect(x + 1, dy + 1, 11, each - 1, c(2));
      S.rect(x + 4, dy + 2, 5, 1, c(0));
      S.rect(x + 1, dy + each, 11, 1, INK);
    }
  }
  for (let j = y + 1; j < floor; j++) {
    S.put(x, j, c(2));
    S.put(x + 12, j, c(5));
  }
}

/** A low cabinet under a window (12 × 7). */
function lowCabinet(S: Canvas, x: number, dim: number): void {
  for (let j = 0; j < 7; j++) for (let k = 0; k < 12; k++) S.put(x + k, 40 + j, mix(AC[j === 0 ? 2 : j === 6 || k === 11 || j === 3 ? 5 : 4]!, DEEP, dim));
  for (const j of [2, 5]) S.rect(x + 4, 39 + j, 4, 1, mix(AC[2]!, DEEP, dim));
}

/** A cork board with the notices that matter (w × 12): the rota, the menu, «se vende», the note about the fridge. */
function corkBoard(S: Canvas, rng: Rng, x: number, y: number, w: number): void {
  S.rect(x, y, w, 12, MATERIALS.haya[4]!);
  S.rect(x + 1, y + 1, w - 2, 10, MATERIALS.carton[3]!);
  S.rect(x + 1, y + 1, w - 2, 1, MATERIALS.carton[4]!);
  let nx = x + 2;
  while (nx < x + w - 6) {
    const nw = rng.int(4, 7);
    if (nx + nw > x + w - 2) break;
    const ny = y + rng.int(2, 3);
    const nh = rng.int(5, 7);
    const R = rng.pick([CR, CR, CR, MATERIALS.mostaza, MATERIALS.cartulina, MATERIALS.hojalata]);
    S.rect(nx, ny, nw, nh, R[2]!);
    S.rect(nx, ny + nh - 1, nw, 1, R[3]!);
    for (let j = ny + 2; j < ny + nh - 1; j += 2) S.rect(nx + 1, j, rng.int(2, nw - 2), 1, AC[4]!);
    S.put(nx + (nw >> 1), ny, MATERIALS.granate[2]!);
    nx += nw + rng.int(1, 2);
  }
}

/**
 * The back wall from x0 to x1 (rows 10–46): plasterboard with its dado, and the office along it in
 * bays, clear of the north door. Returns the stretches of bare wall where a value of the company fits.
 */
export function backWall(S: Canvas, rng: Rng, x0: number, x1: number, lamps: readonly number[], door: readonly [number, number] | null = null): Array<[number, number]> {
  const wallC = mix(P[4]!, P[3]!, 0.5);
  for (let x = x0; x < x1; x++) {
    for (let y = 10; y < 37; y++) S.put(x, y, y === 10 ? P[6]! : y < 13 || (x - x0) % 48 === 47 ? P[5]! : wallC);
    for (let y = 37; y < 44; y++) S.put(x, y, y === 37 ? P[2]! : y === 38 ? P[5]! : P[4]!);
    S.put(x, 44, P[2]!);
    S.put(x, 45, P[3]!);
    S.put(x, 46, P[6]!);
  }
  const dimAt = (x: number): number => {
    const d = Math.min(999, ...lamps.map((l) => Math.abs(l - x)));
    return d < 40 ? 0.06 : d < 80 ? 0.18 : 0.28;
  };
  const bare: Array<[number, number]> = [];
  const spans: Array<[number, number]> = door ? [[x0 + 2, door[0] - 5], [door[1] + 5, x1 - 2]] : [[x0 + 2, x1 - 2]];
  let queue: Thing[] = [];
  for (const [a, b] of spans) {
    let x = a;
    let last = '';
    while (b - x >= 12) {
      const left = b - x;
      const kinds = (['archivo', 'ventana', 'muebles'] as const).filter((k) => k !== last && (k === 'muebles' || left >= 30));
      const kind = rng.pick(kinds.length > 0 ? kinds : (['muebles'] as const));
      last = kind;
      if (kind === 'archivo') {
        let w = rng.int(38, 62);
        if (left - w < 14) w = Math.min(left, 70);
        bookcase(S, rng, x, w, dimAt(x + w / 2));
        x += w + rng.int(3, 5);
      } else if (kind === 'ventana') {
        const w = Math.min(left - 1, rng.int(38, 52));
        window(S, rng, x + 1, w);
        // Under the sill: low cabinets, or the radiator's pipe and nothing.
if (rng.chance(0.6)) for (let i = x + 2; i + 13 <= x + w; i += 13) if (rng.chance(0.7)) lowCabinet(S, i, dimAt(i));
        x += w + rng.int(4, 6);
      } else {
        const w = Math.min(left, rng.int(58, 92));
        const end = x + w;
        bare.push([x + 1, end - 1]);
        if (w > 40 && rng.chance(0.45)) corkBoard(S, rng, x + rng.int(2, w - 34), 21, rng.int(24, 32));
        let fx = x + rng.int(0, 3);
        while (end - fx >= 8) {
          const dim = dimAt(fx + 6);
          if (rng.chance(0.35) && end - fx >= 13) {
            // A run of filing cabinets, with what somebody left on top.
            const h = rng.pick([16, 19]);
            const n = Math.min(rng.int(1, 2), Math.floor((end - fx) / 13));
            for (let k = 0; k < n; k++) filing(S, rng, fx + k * 13, 46, h, dim);
            const box = THINGS.find((t) => t.name === 'despido')!;
            if (h === 16 && rng.chance(0.4)) thing(S, box, fx, 46 - h, dim);
            fx += n * 13 + rng.int(2, 4);
            continue;
          }
          if (queue.length === 0) queue = rng.shuffle([...THINGS]);
          const at = queue.findIndex((t) => t.art[0]!.length <= end - fx);
          if (at < 0) break;
          const [t] = queue.splice(at, 1);
          thing(S, t!, fx, 47, dim);
          fx += t!.art[0]!.length + rng.int(2, 5);
        }
        x = end + rng.int(2, 4);
      }
    }
  }
  return bare;
}

/**
 * The company's values in vinyl letters (row 14) on the bare stretches of the wall that `free`
 * clears, a letter or two gone (the glue stays). Returns how many were painted.
 */
export function values(S: Canvas, rng: Rng, bare: ReadonlyArray<readonly [number, number]>, free: (x0: number, x1: number) => boolean): number {
  const words = rng.shuffle([...VALUES]);
  let n = 0;
  for (const [a, b] of bare) {
    const i = words.findIndex((w) => {
      const tw = stencilWidth(w);
      return tw + 4 <= b - a && free(Math.round((a + b - tw) / 2), Math.round((a + b + tw) / 2));
    });
    if (i < 0) continue;
    const [word] = words.splice(i, 1);
    let x = Math.round((a + b - stencilWidth(word!)) / 2);
    const gone = rng.int(1, word!.length - 1);
    [...word!].forEach((ch, k) => {
      const w = stencilWidth(ch);
      if (k === gone) {
        S.put(x, 16, P[2]!);
        S.put(x + w - 1, 18, P[2]!);
      } else {
        // The last one is hanging by a corner.
        const drop = k === word!.length - 1 ? 1 : 0;
        stencil(S, x + 1, 16 + drop, ch, P[6]!);
        stencil(S, x, 15 + drop, ch, CR[3]!);
      }
      x += w + 1;
    });
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------------------------
// Inside the room.

/** What is pinned to the fabric (n: which), in a box of at most 10 × 11 at (x, y). */
function pinned(S: Canvas, x: number, y: number, n: number): void {
  const pin = MATERIALS.granate[2]!;
  if (n === 0) {
    // Three sticky notes, each more urgent than the one under it.
    for (const [i, j, R] of [[0, 1, MATERIALS.mostaza], [4, 3, MATERIALS.cartulina], [2, 6, MATERIALS.mostaza]] as const) {
      S.rect(x + i, y + j, 5, 4, R[2]!);
      S.rect(x + i, y + j + 3, 5, 1, R[3]!);
      S.rect(x + i + 1, y + j + 1, 3, 1, R[5]!);
    }
  } else if (n === 1) {
    // A printed e-mail, underlined in red.
    S.rect(x + 1, y, 8, 10, CR[2]!);
    S.rect(x + 1, y + 9, 8, 1, CR[4]!);
    for (const j of [2, 4, 7]) S.rect(x + 2, y + j, j === 7 ? 3 : 5, 1, AC[3]!);
    S.rect(x + 2, y + 5, 6, 1, pin);
    S.put(x + 4, y, pin);
  } else if (n === 2) {
    // Last year's calendar, a day circled, long gone.
    S.rect(x, y, 10, 10, CR[2]!);
    S.rect(x, y, 10, 3, MATERIALS.granate[3]!);
    S.rect(x + 3, y + 1, 4, 1, CR[2]!);
    for (let j = 4; j < 9; j += 2) S.rect(x + 1, y + j, 8, 1, CR[4]!);
    S.rect(x + 5, y + 5, 3, 3, pin);
    S.put(x + 6, y + 6, CR[1]!);
  } else {
    // A photo of a beach: «vuelvo el lunes».
    S.rect(x, y + 1, 10, 8, CR[2]!);
    S.rect(x + 1, y + 2, 8, 3, MATERIALS.azul[4]!);
    S.rect(x + 1, y + 5, 8, 1, MATERIALS.cian[3]!);
    S.rect(x + 1, y + 6, 8, 2, MATERIALS.mostaza[3]!);
    S.rect(x + 6, y + 3, 1, 4, MATERIALS.carton[4]!);
    S.rect(x + 5, y + 2, 3, 1, MATERIALS.verde[4]!);
  }
}

/** What is left on top of a cupboard, in the 18 × 18 px at (x, y), seen from above. */
function leftOnTop(S: Canvas, rng: Rng, x: number, y: number): void {
  const low = P[2]!;
  const k = rng.int(0, 3);
  if (k === 0) {
    // An archive box: its lid, the tape, the label with the year.
    S.rect(x + 2, y + 3, 14, 12, low);
    S.rect(x + 1, y + 2, 14, 12, MATERIALS.carton[2]!);
    S.rect(x + 1, y + 2, 14, 1, MATERIALS.carton[1]!);
    S.rect(x + 1, y + 13, 14, 1, MATERIALS.carton[4]!);
    S.rect(x + 14, y + 3, 1, 11, MATERIALS.carton[3]!);
    S.rect(x + 7, y + 3, 2, 10, MATERIALS.carton[3]!);
    S.rect(x + 3, y + 8, 4, 3, CR[2]!);
    S.rect(x + 4, y + 9, 2, 1, AC[4]!);
  } else if (k === 1) {
    // Two piles of paper: what came in, what will not go out.
    for (const [i, j] of [[1, 2], [9, 5]] as const) {
      S.rect(x + i + 1, y + j + 1, 8, 11, low);
      S.rect(x + i, y + j, 8, 10, CR[2]!);
      S.rect(x + i, y + j + 10, 8, 1, CR[4]!);
      S.rect(x + i + 7, y + j, 1, 10, CR[3]!);
      for (let l = 2; l < 8; l += 2) S.rect(x + i + 1, y + j + l, rng.int(3, 5), 1, AC[3]!);
    }
  } else if (k === 2) {
    // A plant from above, dry on one side, in its pot.
    oval(x + 9, y + 10, 5, 5, (px, py) => S.put(px, py, low));
    oval(x + 8, y + 8, 4, 4, (px, py, d) => S.put(px, py, d > 0.6 ? MATERIALS.granate[3]! : MATERIALS.carton[5]!));
    for (const [dx, dy, dry] of [[-1, -1, 0], [1, -1, 0], [1, 1, 1], [-1, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 0]] as const) {
      const R = dry ? MATERIALS.mostaza : MATERIALS.verde;
      for (let l = 1; l < 7; l++) S.rect(x + 8 + Math.round(dx * l * (dy ? 0.8 : 1)), y + 8 + Math.round(dy * l * (dx ? 0.8 : 1)), l > 1 && l < 5 ? 2 : 1, 1, R[l < 3 ? 4 : 3]!);
    }
  } else {
    // A mug that never went back to the kitchen, its ring, and a ruler.
    oval(x + 6, y + 8, 5, 5, (px, py, d) => d > 0.6 && S.put(px, py, mix(P[1]!, MATERIALS.carton[3]!, 0.55)));
    oval(x + 9, y + 6, 3, 3, (px, py, d) => S.put(px, py, d > 0.5 ? CR[2]! : MATERIALS.carton[4]!));
    S.rect(x + 13, y + 5, 2, 2, CR[3]!);
    S.rect(x + 1, y + 15, 14, 2, MATERIALS.mostaza[3]!);
    for (let i = 2; i < 14; i += 2) S.put(x + i, y + 15, MATERIALS.mostaza[5]!);
  }
}

/**
 * One tile of a row of cubicle cupboards (interior wall): the laminate top with its aluminium edge
 * and what was left on it, and over floor, 17 px of padded front (`fieltro`) with things pinned on.
 */
export function cubicleUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 7 : T;
  S.rect(x, y, T, topH, P[1]!);
  if (!o.left) for (let j = 0; j < topH; j++) S.put(x, y + j, P[2]!);
  if (!o.up && !o.front) for (let i = 0; i < T; i++) S.put(x + i, y, P[2]!);
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y + 1, AC[1]!);
  if (o.left) for (let j = 1; j < topH; j++) S.put(x + 1, y + j, AC[1]!);
  if (o.right) for (let j = 2; j < topH; j++) S.put(x + T - 2, y + j, AC[4]!);
  if (!o.front) {
    if (rng.chance(0.75)) leftOnTop(S, rng, x + 3, y + 3);
  } else {
    const fy = y + topH;
    for (let i = 0; i < T; i++) {
      S.put(x + i, fy - 2, AC[1]!);
      S.put(x + i, fy - 1, AC[3]!);
      S.put(x + i, fy, INK);
    }
    // The padding: a panel per tile, stitched at the joint, lit on top.
    S.rect(x, fy + 1, T, T - topH - 1, F[3]!);
    for (let i = 0; i < T; i++) {
      S.put(x + i, fy + 1, F[5]!);
      S.put(x + i, fy + 2, F[2]!);
      S.put(x + i, y + T - 4, F[4]!);
      S.put(x + i, y + T - 3, AC[3]!);
      S.put(x + i, y + T - 2, AC[5]!);
      S.put(x + i, y + T - 1, INK);
    }
    for (let j = fy + 2; j < y + T - 3; j++) {
      S.put(x, j, F[2]!);
      S.put(x + T - 1, j, F[5]!);
    }
    // By its place in the row, so that two neighbours never have the same thing.
    const n = (Math.floor(x / T) * 5 + Math.floor(y / T) * 2) % 6;
    if (n < 4) pinned(S, x + rng.int(4, 9), fy + 2, n);
  }
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}
