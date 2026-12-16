// M14c (a8c): floor 2 (Informática) in the new style (docs/ESTILO_ARTE.md): the raised access
// floor (`tecnico`: laminate panels with their black edging, on pedestals, the cables living
// underneath) and its variations, the metal partition tops of the side and front walls
// (`armario`), the skirting trunking with its sockets, the cable tray and the LED panels, the
// wall of screens nobody switched off, and the server racks (the ones inside the room and the
// ones standing among the screens). Used by src/art/room.ts for level 2; the old tile set
// (src/art/informatica.ts) keeps the decoration on top.
//
// Same rules as the warehouse (src/art/almacen-nuevo.ts): the floor dark and quiet, flat faces,
// detail on the edges; what is on the back wall is scenery and stays under the bullets' brightness.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, bayer, mix, type Ramp6 } from './paleta.ts';
import type { PanelVariant } from './informatica.ts';
import type { UnitSides } from './almacen-estanterias.ts';

const T = 24;
const P = MATERIALS.tecnico;
const A = MATERIALS.armario;
const AC = MATERIALS.acero;
const AB = MATERIALS.abs;
const BG = MATERIALS.beige;
const GO = MATERIALS.goma;
const VE = MATERIALS.verde;
const AM = MATERIALS.amarillo;
const p = (i: number): RGBA => P[i]!;
/** Old white plastic of sockets and ducts: the lilac of `abs` greyed by the room's green light. */
const PL: Ramp6 = [0, 1, 2, 3, 4, 5, 6].map((i) => mix(AB[i]!, A[Math.max(0, i - 2)]!, 0.55));

/** The plenum under the floor. */
const PIT = mix(P[6]!, INK, 0.55);
/** Cables: the low tones of their plastics, mostly grey, some of everything. */
const CABLES: readonly Ramp6[] = [GO, GO, AC, MATERIALS.azul, MATERIALS.granate, MATERIALS.mostaza, VE, MATERIALS.violeta];

const face = (alt: boolean): RGBA => (alt ? mix(P[3]!, P[4]!, 0.42) : P[3]!);

/**
 * A raised-floor panel: the dark gap on its top and left, the lit bevel inside it, the black
 * edging strip along the bottom and right, the cap of the pedestal where four panels meet, and a
 * few flecks of the laminate (short dashes, never loose pixels).
 */
export function panel(S: Canvas, rng: Rng, x: number, y: number, alt: boolean): void {
  S.rect(x, y, T, T, face(alt));
  for (let k = 0; k < T; k++) {
    S.put(x + k, y, p(6));
    S.put(x, y + k, p(6));
    if (k === 0) continue;
    S.put(x + k, y + 1, p(alt ? 2 : 1));
    S.put(x + 1, y + k, p(alt ? 2 : 1));
    S.put(x + k, y + T - 1, p(5));
    S.put(x + T - 1, y + k, p(5));
  }
  S.put(x + 1, y + 1, p(0));
  // The panel's corners are cut: the pedestal's cap shows in the notch.
  for (const [cx, cy] of [[x + 1, y + 1], [x + T - 1, y + 1], [x + 1, y + T - 1], [x + T - 1, y + T - 1]] as const) S.put(cx, cy, AC[5]!);
  for (const [cx, cy] of [[x + 2, y + 2], [x + T - 2, y + 2], [x + 2, y + T - 2]] as const) S.put(cx, cy, p(5));
  S.put(x + T - 2, y + T - 2, p(6));
  for (let i = 0; i < 4; i++) {
    const fx = x + rng.int(4, T - 7);
    const fy = y + rng.int(4, T - 5);
    const c = mix(face(alt), rng.chance(0.5) ? p(2) : p(4), 0.5);
    for (let k = 0; k < rng.int(2, 3); k++) S.put(fx + k, fy, c);
  }
}

export function paintPanel(S: Canvas, rng: Rng, x: number, y: number, alt: boolean, v: PanelVariant): void {
  switch (v) {
    case 'perforated': {
      // Cooling panel: a steel frame and rows of round holes, each with its lit lower lip.
      for (let j = 4; j < T - 4; j++) for (let i = 4; i < T - 4; i++) S.put(x + i, y + j, mix(face(alt), AC[4]!, 0.3));
      for (let j = 5; j < T - 5; j += 4) {
        for (let i = 5; i < T - 5; i += 4) {
          S.rect(x + i, y + j, 2, 2, PIT);
          S.put(x + i, y + j + 2, p(1));
          S.put(x + i + 1, y + j + 2, p(1));
        }
      }
      break;
    }
    case 'lifted': {
      // Somebody lifted it to look for a cable and put it back any old way: pushed down and to
      // the right, with the plenum and its cables showing along the top.
      S.rect(x + 1, y + 1, T - 1, 6, PIT);
      S.rect(x + 1, y + 7, 3, T - 8, PIT);
      let cy = y + 2;
      for (const R of rng.shuffle([...CABLES]).slice(0, 2)) {
        for (let i = 1; i < T; i++) {
          const d = Math.round(Math.sin((i + cy) / 4) * 0.7);
          S.put(x + i, cy + d, mix(R[3]!, PIT, 0.35));
          S.put(x + i, cy + d + 1, mix(R[4] ?? R[3]!, PIT, 0.45));
        }
        cy += 3;
      }
      for (let i = 4; i < T; i++) {
        S.put(x + i, y + 7, p(1));
        S.put(x + i, y + 8, p(2));
      }
      for (let j = 8; j < T - 1; j++) S.put(x + 4, y + j, p(1));
      break;
    }
    case 'grommet': {
      // A cable port with its brush, and a cable that comes out, curls and is plugged into nothing.
      const gx = x + rng.int(5, T - 15);
      const gy = y + rng.int(5, 8);
      const calm = (c: RGBA): RGBA => mix(c, p(4), 0.45);
      S.rect(gx, gy, 9, 5, calm(GO[4]!));
      for (let i = 0; i < 9; i++) {
        S.put(gx + i, gy, calm(GO[2]!));
        S.put(gx + i, gy + 4, calm(GO[5]!));
        if (i > 0 && i < 8) {
          S.put(gx + i, gy + 2, INK);
          if (i % 2) S.put(gx + i, gy + 1, calm(GO[3]!));
          else S.put(gx + i, gy + 3, calm(GO[3]!));
        }
      }
      const R = rng.pick(CABLES);
      let cx = gx + 4;
      let cy = gy + 3;
      const side = rng.chance(0.5) ? 1 : -1;
      const len = rng.int(5, 8);
      for (let i = 0; i < len && cy < y + T - 5; i++) {
        S.put(cx, cy, calm(R[2]!));
        S.put(cx + 1, cy, calm(R[4] ?? R[3]!));
        if (i % 3 === 1) cx += side;
        cy++;
      }
      // Its plug.
      S.rect(cx, cy, 2, 2, calm(AB[3]!));
      S.put(cx, cy + 2, calm(AC[2]!));
      break;
    }
    case 'worn': {
      // Rubbed pale where the office chairs roll: a soft oval and two caster tracks.
      const lit = mix(face(alt), p(2), 0.45);
      for (let j = 4; j < T - 4; j++) {
        for (let i = 4; i < T - 4; i++) {
          const d = ((i - 12) / 8) ** 2 + ((j - 12) / 6) ** 2;
          if (d < 0.6 || (d < 0.85 && bayer(x + i, y + j) < (0.85 - d) / 0.25)) S.put(x + i, y + j, lit);
        }
      }
      const sy = y + rng.int(8, 11);
      for (let k = 0; k < 12; k++) {
        const d = Math.round(((k - 6) / 6) ** 2 * 3);
        S.put(x + 6 + k, sy + d, p(4));
        if (k > 1 && k < 11) S.put(x + 6 + k, sy + d + 4, p(4));
      }
      break;
    }
    case 'sticker': {
      // The inventory sticker with its bar code, one corner peeling off.
      const sx = x + rng.int(5, T - 15);
      const sy = y + rng.int(5, T - 12);
      const paper = mix(BG[3]!, face(alt), 0.6);
      S.rect(sx, sy, 10, 6, paper);
      for (let i = 1; i < 9; i++) if (i % 3 !== 2) for (let j = 1; j < 4; j++) S.put(sx + i, sy + j, p(5));
      for (let i = 0; i < 10; i++) S.put(sx + i, sy + 6, p(5));
      S.put(sx + 9, sy, face(alt));
      S.put(sx + 8, sy, mix(BG[2]!, face(alt), 0.45));
      S.put(sx + 9, sy + 1, mix(BG[2]!, face(alt), 0.45));
      break;
    }
    default:
  }
}

/**
 * The top of the side and front walls: sheet-metal partition panels, 24 × 24, bevelled, with a
 * row of cooling slots on some. Darker than the floor, like downstairs.
 */
export function wallTop(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x, y, T, T, A[4]!);
  for (let k = 0; k < T; k++) {
    S.put(x + k, y, A[6]!);
    S.put(x, y + k, A[6]!);
    if (k === 0) continue;
    S.put(x + k, y + 1, A[3]!);
    S.put(x + 1, y + k, A[3]!);
    S.put(x + k, y + T - 1, A[5]!);
    S.put(x + T - 1, y + k, A[5]!);
  }
  if (rng.chance(0.3)) {
    for (let j = 7; j < 18; j += 3) {
      for (let i = 6; i < 18; i++) {
        S.put(x + i, y + j, A[6]!);
        S.put(x + i, y + j + 1, A[3]!);
      }
    }
  }
  for (const [ox, oy] of [[3, 3], [T - 4, 3], [3, T - 4], [T - 4, T - 4]] as const) {
    S.put(x + ox, y + oy, A[2]!);
    S.put(x + ox + 1, y + oy + 1, A[6]!);
  }
}

/** The skirting trunking along the walls' inner edge (5 px): grey plastic, round-edged, a double socket every two tiles. */
export function skirting(S: Canvas, x: number, y: number, w: number, h: number, vertical: boolean, flip = false): void {
  const lid: readonly RGBA[] = [A[1]!, A[2]!, A[2]!, A[3]!, A[6]!];
  const len = vertical ? h : w;
  const at = (i: number, k: number, c: RGBA): void => {
    if (vertical) S.put(x + (flip ? 4 - k : k), y + i, c);
    else S.put(x + i, y + k, c);
  };
  for (let i = 0; i < len; i++) for (let k = 0; k < 5; k++) at(i, k, lid[k]!);
  // The joints of the lid, and the sockets (one of each pair has the network port nobody labelled).
  for (let i = 23; i < len; i += 48) for (let k = 0; k < 4; k++) at(i, k, A[4]!);
  for (let i = 18; i + 8 < len; i += 48) {
    for (let n = 0; n < 2; n++) {
      const o = i + n * 5;
      for (let a = 0; a < 4; a++) for (let k = 0; k < 4; k++) at(o + a, k, k === 0 ? PL[2]! : k === 3 || a === 3 ? PL[4]! : PL[3]!);
      if (n === 0) {
        at(o, 2, INK);
        at(o + 2, 2, INK);
      } else {
        at(o + 1, 1, INK);
        at(o + 2, 1, INK);
        at(o + 1, 2, MATERIALS.azul[4]!);
        at(o + 2, 2, MATERIALS.azul[4]!);
      }
    }
  }
}

/** The rounded corner piece of the trunking (5 × 5). */
export function cornerPiece(S: Canvas, x: number, y: number): void {
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) S.put(x + i, y + j, j === 0 || i === 0 ? A[1]! : j === 4 || i === 4 ? A[5]! : A[2]!);
  S.put(x + 1, y + 1, A[0]!);
}

/** The white cable duct down the side walls (4 px), clipped every tile and a half, with its sockets. */
export function duct(S: Canvas, x: number, y0: number, y1: number, skip: (y: number) => boolean): void {
  for (let y = y0; y < y1; y++) {
    if (skip(y)) continue;
    [PL[3]!, PL[4]!, PL[4]!, PL[6]!, A[6]!].forEach((c, i) => S.put(x + i, y, c));
    if (y % 36 === 0) for (let i = 0; i < 4; i++) S.put(x + i, y, PL[6]!);
  }
  for (let y = y0 + 16; y < y1 - 8; y += 60) {
    if (skip(y) || skip(y + 8)) continue;
    for (let j = 0; j < 8; j++) for (let i = -2; i < 6; i++) S.put(x + i, y + j, j === 0 || i === -2 ? PL[2]! : j === 7 || i === 5 ? PL[5]! : PL[3]!);
    S.put(x, y + 3, INK);
    S.put(x + 3, y + 3, INK);
    S.put(x + 1, y + 5, AC[5]!);
    S.put(x + 2, y + 5, AC[5]!);
  }
}

/** A network switch on the wall: steel box, a row of ports with their LEDs, a cable hanging out of it. */
export function wallSwitch(S: Canvas, rng: Rng, x: number, y: number): void {
  for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) S.put(x + i, y + j, j === 0 || i === 0 ? A[0]! : j === 8 || i === 12 ? A[6]! : A[2]!);
  for (let i = 0; i < 4; i++) {
    S.put(x + 2 + i * 2, y + 2, rng.chance(0.75) ? VE[1]! : AM[2]!);
    S.put(x + 2 + i * 2, y + 4, INK);
    S.put(x + 2 + i * 2, y + 5, INK);
  }
  const R = rng.pick([MATERIALS.azul, MATERIALS.mostaza]);
  const n = rng.int(4, 7);
  for (let j = 0; j < n; j++) {
    const d = j > n / 2 ? 1 : 0;
    S.put(x + 8 + d, y + 6 + j, R[3]!);
    S.put(x + 9 + d, y + 6 + j, R[5]!);
  }
}

// ---------------------------------------------------------------------------------------------
// The back wall.

/** The ceiling tray: a steel ladder with the bundle of cables lying in it. */
export function cableTray(S: Canvas, w: number): void {
  const bundle = [mix(MATERIALS.azul[5]!, A[4]!, 0.3), GO[3]!, mix(MATERIALS.mostaza[4]!, A[5]!, 0.45)];
  for (let x = 0; x < w; x++) {
    S.put(x, 0, A[6]!);
    S.put(x, 1, AC[3]!);
    for (let k = 0; k < 3; k++) S.put(x, 2 + k, (x + k * 5) % 23 < 2 ? GO[4]! : bundle[k]!);
    S.put(x, 5, AC[4]!);
    S.put(x, 6, AC[6]!);
    S.put(x, 7, mix(A[6]!, INK, 0.6));
    if (x % 12 < 2) for (let k = 1; k < 6; k++) S.put(x, k, x % 12 === 0 ? AC[3]! : AC[5]!);
  }
}

/** Loops of cable drooping out of the tray, in front of the wall (painted after it). */
export function cableLoops(S: Canvas, rng: Rng, w: number): void {
  for (let x = 20; x < w - 30; x += rng.int(44, 84)) {
    const R = rng.pick(CABLES);
    const span = rng.int(12, 22);
    const sag = rng.int(3, 4);
    for (let i = 0; i <= span; i++) {
      const y = 6 + Math.round(Math.sin((i / span) * Math.PI) * sag);
      S.put(x + i, y, R[3]!);
      if (y > 7) S.put(x + i, y + 1, mix(A[6]!, INK, 0.6));
    }
  }
}

/** A flat LED panel (44 × 4) under the tray: thin aluminium frame, an even, cold, joyless light. */
export function ledPanel(S: Canvas, x: number, y: number): void {
  const cold = mix(SHINE, MATERIALS.vidrio[1]!, 0.6);
  for (let i = 0; i < 44; i++) {
    const end = i === 0 || i === 43;
    S.put(x + i, y, AC[2]!);
    S.put(x + i, y + 1, end ? AC[3]! : MATERIALS.vidrio[2]!);
    S.put(x + i, y + 2, end ? AC[4]! : cold);
    S.put(x + i, y + 3, end ? AC[5]! : MATERIALS.vidrio[1]!);
  }
}

/** What a screen shows. */
export const SCREENS = ['blue', 'bars', 'off', 'text', 'nosignal', 'update', 'sad', 'cookies', 'sale'] as const;
export type Screen = (typeof SCREENS)[number];

/** The picture on a screen of w × h at (x, y). Toned down: these are lit, but they are the back wall. */
export function screen(S: Canvas, rng: Rng, x: number, y: number, w: number, h: number, kind: Screen): void {
  const AZ = MATERIALS.azul;
  const fill = (c: RGBA): void => S.rect(x, y, w, h, c);
  const dot = (i: number, j: number, c: RGBA): void => {
    if (i >= x && i < x + w && j >= y && j < y + h) S.put(i, j, c);
  };
  const lines = (c: RGBA, from = 1): void => {
    for (let j = from; j < h; j += 2) {
      const n = rng.int(2, Math.max(2, w - 2));
      for (let i = 1; i <= n && i < w; i++) S.put(x + i, y + j, c);
    }
  };
  if (kind === 'blue') {
    fill(AZ[4]!);
    lines(AZ[2]!);
  } else if (kind === 'bars') {
    const cols = [AB[2]!, MATERIALS.mostaza[2]!, MATERIALS.turquesa[3]!, VE[3]!, MATERIALS.fucsia[4]!, MATERIALS.granate[3]!, AZ[4]!];
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) S.put(x + i, y + j, j === h - 1 ? INK : cols[Math.floor((i / w) * cols.length)]!);
  } else if (kind === 'text') {
    fill(mix(VE[5]!, INK, 0.55));
    lines(VE[2]!);
  } else if (kind === 'nosignal') {
    fill(MATERIALS.pantalla[5]!);
    const cx = x + (w >> 1) - 2;
    const cy = y + (h >> 1);
    for (let i = 0; i < 4; i++) dot(cx + i, cy, AC[3]!);
  } else if (kind === 'update') {
    // «Actualizando»: the bar, one pixel short of the end, for ever.
    fill(MATERIALS.pantalla[4]!);
    const by = y + (h >> 1);
    for (let i = 1; i < w - 1; i++) S.put(x + i, by, i < w - 2 ? MATERIALS.turquesa[2]! : MATERIALS.pantalla[2]!);
  } else if (kind === 'sad') {
    // It had a problem and it is sorry. It is not sorry.
    fill(AZ[3]!);
    const cx = x + (w >> 1) - 2;
    const cy = y + (h >> 1) - 2;
    dot(cx, cy, AZ[0]!);
    dot(cx + 3, cy, AZ[0]!);
    for (const [i, j] of [[0, 3], [1, 2], [2, 2], [3, 3]] as const) dot(cx + i, cy + j, AZ[0]!);
  } else if (kind === 'cookies') {
    // A page you cannot read for the banner: «accept all» in green, «reject» you have to look for.
    fill(AB[3]!);
    for (let i = 1; i < w - 1; i++) S.put(x + i, y + 1, AB[4]!);
    for (let j = Math.max(2, h - 4); j < h; j++) for (let i = 0; i < w; i++) S.put(x + i, y + j, AB[6]!);
    for (let i = 1; i < Math.min(5, w - 1); i++) S.put(x + i, y + h - 2, VE[2]!);
    S.put(x + w - 2, y + h - 2, AB[5]!);
  } else if (kind === 'sale') {
    // Today only, like every day.
    fill(MATERIALS.granate[4]!);
    const cx = x + (w >> 1) - 3;
    const cy = y + (h >> 1) - 2;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [4, 0], [3, 1], [2, 2], [1, 3], [0, 4], [3, 3], [4, 3], [3, 4], [4, 4]] as const) dot(cx + i + 1, cy + j, AM[1]!);
  } else {
    fill(MATERIALS.pantalla[4]!);
    for (let k = 0; k < 3; k++) dot(x + 2 + k, y + 3 - k, MATERIALS.pantalla[2]!);
  }
  // The glass: one glint, top left.
  S.put(x, y, mix(S.get(x, y), SHINE, 0.45));
  S.put(x + 1, y, mix(S.get(x + 1, y), SHINE, 0.25));
}

/** A slim monitor on its stand, standing on `plank`. */
function flatMonitor(S: Canvas, rng: Rng, x: number, plank: number, w: number, h: number): void {
  const y = plank - h;
  const b = h - 2;
  for (let j = 0; j < b; j++) for (let i = 0; i < w; i++) S.put(x + i, y + j, j === 0 || i === 0 ? GO[2]! : j === b - 1 || i === w - 1 ? GO[4]! : GO[3]!);
  screen(S, rng, x + 1, y + 1, w - 2, b - 3, rng.pick(SCREENS));
  S.put(x + w - 2, y + b - 2, rng.chance(0.8) ? VE[1]! : AM[2]!);
  const c = x + (w >> 1);
  S.rect(c - 1, plank - 2, 3, 1, GO[3]!);
  for (let i = -3; i < 4; i++) S.put(c + i, plank - 1, i < 0 ? GO[1]! : GO[3]!);
}

/** A beige tube monitor, deep and proud of it. */
function tubeMonitor(S: Canvas, rng: Rng, x: number, plank: number, w: number, h: number): void {
  const y = plank - h;
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w; i++) S.put(x + i, y + j, j === 0 || i === 0 ? BG[1]! : i >= w - 2 ? BG[4]! : j === h - 2 ? BG[4]! : BG[2]!);
  }
  for (let i = 2; i < w - 2; i++) S.put(x + i, plank - 1, BG[5]!);
  screen(S, rng, x + 2, y + 2, w - 5, h - 6, rng.pick(SCREENS));
  S.put(x + w - 4, plank - 3, VE[1]!);
  S.put(x + 2, plank - 3, BG[4]!);
  S.put(x + 3, plank - 3, BG[4]!);
}

/** An open laptop: the screen leaning back, the keyboard towards us. */
function laptop(S: Canvas, rng: Rng, x: number, plank: number, w: number, h: number): void {
  const y = plank - h;
  for (let j = 0; j < h - 2; j++) for (let i = 1; i < w - 1; i++) S.put(x + i, y + j, j === 0 || i === 1 ? AC[2]! : AC[4]!);
  screen(S, rng, x + 2, y + 1, w - 4, h - 3, rng.pick(SCREENS));
  for (let i = 0; i < w; i++) {
    S.put(x + i, plank - 2, i % 2 && i < w - 1 ? AC[5]! : AC[2]!);
    S.put(x + i, plank - 1, AC[3]!);
  }
}

/** A tower PC: the drive, the button, the vents, a sticker boasting about what is inside. */
function tower(S: Canvas, rng: Rng, x: number, plank: number, h: number): void {
  const R: Ramp6 = rng.chance(0.6) ? BG : GO;
  const y = plank - h;
  const w = 8;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.put(x + i, y + j, j === 0 || i === 0 ? R[1]! : i >= w - 2 ? R[4]! : R[2]!);
  for (let i = 1; i < 5; i++) {
    S.put(x + i, y + 2, R[4]!);
    if (h > 8) S.put(x + i, y + 4, R[4]!);
  }
  S.put(x + 2, y + (h > 8 ? 6 : 4), VE[1]!);
  S.put(x + 4, y + (h > 8 ? 6 : 4), R[4]!);
  S.put(x + 1, plank - 2, MATERIALS.azul[3]!);
  S.put(x + 2, plank - 2, MATERIALS.azul[2]!);
}

/** A boxed gadget: glossy black or white, a thin line of design and a price that says «from». */
function gadgetBox(S: Canvas, rng: Rng, x: number, plank: number, w: number, h: number): void {
  const R: Ramp6 = rng.pick([AB, GO, MATERIALS.azul, MATERIALS.turquesa, MATERIALS.violeta]);
  const t = R === AB ? 2 : 3;
  const y = plank - h;
  const c = (i: number): RGBA => R[Math.min(R.length - 1, i)]!;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.put(x + i, y + j, j === 0 ? c(t - 1) : i >= w - 2 || j === h - 1 ? c(t + 1) : c(t));
  // A phone-shaped picture, or the one thin line.
  if (h >= 7 && rng.chance(0.6)) {
    const px = x + (w >> 1) - 2;
    for (let j = 2; j < h - 2; j++) for (let i = 0; i < 3; i++) S.put(px + i, y + j, i === 0 ? c(t - 2) : INK);
  } else for (let i = 2; i < w - 3; i++) S.put(x + i, y + (h >> 1), c(t - 2));
}

/** A desk printer, with the sheet it has been about to print since March. */
function printer(S: Canvas, x: number, plank: number): void {
  const y = plank - 8;
  for (let j = -1; j < 2; j++) for (let i = 3; i < 9; i++) S.put(x + i, y + j, AB[j < 0 ? 1 : 2]!);
  for (let j = 2; j < 8; j++) for (let i = 0; i < 13; i++) S.put(x + i, y + j, j === 2 || i === 0 ? BG[1]! : i >= 11 || j === 7 ? BG[4]! : BG[2]!);
  for (let i = 2; i < 10; i++) S.put(x + i, y + 5, INK);
  S.put(x + 9, y + 3, MATERIALS.granate[1]!);
}

/** The steel of a shelf: lit lip, face, and the green LED strip under it that somebody thought was modern. */
function shelf(S: Canvas, x0: number, x1: number, y: number): void {
  for (let x = x0; x < x1; x++) {
    S.put(x, y, A[0]!);
    S.put(x, y + 1, A[2]!);
    S.put(x, y + 2, mix(VE[3]!, A[5]!, 0.45));
  }
}

/** Server units (3 px each) from y0 to y1: the face, its LEDs, its grille or its drives. */
function servers(S: Canvas, rng: Rng, x: number, w: number, y0: number, y1: number): void {
  for (let y = y0; y + 3 <= y1; y += 4) {
    const base = rng.int(2, 4);
    for (let i = 0; i < w; i++) {
      S.put(x + i, y, A[base - 1]!);
      S.put(x + i, y + 1, A[base]!);
      S.put(x + i, y + 2, A[base + 1]!);
    }
    // LEDs: green, green, green, and the one nobody wants to look at.
    S.put(x + 1, y + 1, rng.chance(0.82) ? VE[1]! : rng.chance(0.6) ? AM[2]! : MATERIALS.granate[1]!);
    if (rng.chance(0.6)) S.put(x + 3, y + 1, VE[2]!);
    if (rng.chance(0.5)) {
      for (let i = 6; i < w - 1; i += 2) S.put(x + i, y + 1, A[6]!);
    } else {
      for (let i = 5; i + 4 < w; i += 5) {
        for (let k = 0; k < 4; k++) S.put(x + i + k, y + 1, A[base - 1]!);
        S.put(x + i + 3, y + 1, A[6]!);
      }
    }
  }
}

/** A server cabinet among the screens, 22 px wide, floor to tray. */
function cabinet(S: Canvas, rng: Rng, x: number, y0: number, y1: number): void {
  const w = 22;
  for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) S.put(x + i, y, i === 0 || y === y0 ? A[1]! : i === w - 1 ? A[6]! : i === 1 ? A[3]! : i === w - 2 ? A[5]! : INK);
  servers(S, rng, x + 3, w - 6, y0 + 2, y1 - 2);
  // A few patch cables over the front.
  for (let k = 0; k < 2; k++) {
    const R = rng.pick(CABLES);
    const cx = x + rng.int(8, w - 6);
    const top = y0 + rng.int(4, 12);
    const len = rng.int(8, 16);
    for (let j = 0; j < len; j++) S.put(cx + (j > 2 && j < len - 3 ? 1 : 0), top + j, R[3]!);
  }
}

/**
 * The back wall from x0 to x1 (rows 8–46): dark acoustic panelling, two shelves of things with
 * the screen on, and a server cabinet now and then, kept clear of the north door (`door`).
 */
export function backWall(S: Canvas, rng: Rng, x0: number, x1: number, door: readonly [number, number] | null = null): void {
  const back = mix(A[6]!, INK, 0.4);
  const rib = mix(A[6]!, INK, 0.75);
  for (let y = 8; y < 47; y++) for (let x = x0; x < x1; x++) S.put(x, y, x % 8 === 0 ? rib : back);
  shelf(S, x0, x1, 26);
  shelf(S, x0, x1, 40);
  // Cabinets: one every 150 px or so.
  const cabs: number[] = [];
  const n = Math.max(1, Math.round((x1 - x0) / 170));
  for (let i = 0; i < n; i++) {
    const cx = x0 + Math.round(((i + rng.next() * 0.7 + 0.1) * (x1 - x0 - 22)) / n);
    if (door && cx + 24 > door[0] - 4 && cx - 2 < door[1] + 4) continue;
    cabs.push(cx);
  }
  for (const [plank, hmax] of [[26, 13], [40, 10]] as const) {
    let x = x0 + rng.int(2, 4);
    while (x < x1 - 9) {
      const cab = cabs.find((c) => x + 1 > c - 2 && x < c + 24);
      if (cab !== undefined) {
        x = cab + 24;
        continue;
      }
      const next = Math.min(x1, ...cabs.filter((c) => c >= x));
      const room = next - x - 1;
      const k = rng.next();
      let w = 0;
      if (k < 0.34 && room >= 12) {
        w = Math.min(room, rng.int(12, 17));
        flatMonitor(S, rng, x, plank, w, rng.int(hmax - 1, hmax));
      } else if (k < 0.52 && room >= 13) {
        w = 13;
        tubeMonitor(S, rng, x, plank, w, hmax);
      } else if (k < 0.68 && room >= 12) {
        w = rng.int(11, 12);
        laptop(S, rng, x, plank, w, rng.int(8, 9));
      } else if (k < 0.78 && room >= 8) {
        w = 8;
        tower(S, rng, x, plank, rng.int(hmax - 2, hmax));
      } else if (k < 0.85 && room >= 13) {
        w = 13;
        printer(S, x, plank);
      } else if (room >= 7) {
        w = Math.min(room, rng.int(7, 10));
        gadgetBox(S, rng, x, plank, w, rng.int(5, hmax - 2));
      } else w = Math.max(1, room);
      x += w + rng.int(1, 3);
    }
  }
  for (const c of cabs) cabinet(S, rng, c, 9, 46);
  // Where the panelling meets the floor.
  for (let x = x0; x < x1; x++) S.put(x, 46, A[5]!);
}

/**
 * One tile of a free-standing row of server racks (interior wall): the steel top with its fans
 * seen from above, and on the tiles with floor below, 17 px of front full of servers.
 */
export function rackUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 7 : T;
  const top = A[2]!;
  S.rect(x, y, T, topH, top);
  if (!o.left) for (let j = 0; j < topH; j++) S.put(x, y + j, A[4]!);
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y + 1, A[1]!);
  if (o.left) for (let j = 1; j < topH; j++) S.put(x + 1, y + j, A[1]!);
  if (o.right) for (let j = 2; j < topH; j++) S.put(x + T - 2, y + j, A[3]!);
  if (!o.front) {
    if (o.up || rng.chance(0.3)) {
      // The exhaust fan: a round grille, four blades, the hub.
      const cx = x + 12;
      const cy = y + 12;
      for (let j = -7; j <= 7; j++) {
        for (let i = -7; i <= 7; i++) {
          const d = i * i + j * j;
          if (d > 52) continue;
          let c = A[5]!;
          if (d > 36) c = i + j < 0 ? A[4]! : A[1]!;
          else if (d < 4) c = A[2]!;
          else if (i * j > 0 ? Math.abs(i) >= Math.abs(j) : Math.abs(j) > Math.abs(i)) c = A[3]!;
          S.put(cx + i, cy + j, c);
        }
      }
    } else {
      // A plain lid with its cooling slots.
      for (let j = 6; j < 19; j += 4) {
        for (let i = 6; i < 18; i++) {
          S.put(x + i, y + j, A[5]!);
          S.put(x + i, y + j + 1, A[1]!);
        }
      }
    }
    // The joint with the next cabinet of the row.
    if (!o.up) for (let i = 1; i < T - 1; i++) S.put(x + i, y, A[4]!);
  } else {
    for (let i = 5; i < T - 4; i += 2) {
      S.put(x + i, y + 3, A[5]!);
      S.put(x + i, y + 4, A[5]!);
    }
    for (let i = 0; i < T; i++) S.put(x + i, y + topH - 1, A[0]!);
    const fy = y + topH;
    S.rect(x, fy, T, T - topH, INK);
    servers(S, rng, x + 3, T - 5, fy + 1, y + T - 1);
    for (let j = fy; j < y + T - 1; j++) {
      S.put(x + 1, j, A[2]!);
      S.put(x + T - 1, j, A[4]!);
    }
    if (rng.chance(0.5)) {
      const R = rng.pick(CABLES);
      const cx = x + rng.int(9, T - 6);
      for (let j = 2; j < 14; j++) S.put(cx + (j > 4 && j < 11 ? 1 : 0), fy + j, R[3]!);
    }
    for (let i = x; i < x + T; i++) S.put(i, y + T - 1, INK);
  }
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}
