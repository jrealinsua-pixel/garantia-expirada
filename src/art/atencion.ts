// Floor 5 (Atención al Cliente) tile set: the customer service floor, the last of the normal
// ones, where every call in the building ends up and nothing gets solved. Institutional blue
// linoleum laid in sheets (marbled, welded seams, polisher swirls, heel marks), a yellow line
// painted on the floor («Siga la línea») that leads nowhere, service counters with a perspex
// screen full of holes as interior walls, a two-tone wall with a row of bolted waiting chairs, the
// slogan «Su satisfacción es nuestra prioridad» with a one-star rating, clocks that each tell a
// different time, a queue screen that always shows the same number and a ceiling of acoustic
// tiles with cold panels. Dominant colour: a petrol blue, greener and paler than the warehouse's
// indigo. Used by the room painter (src/art/room.ts) for rooms of level 5 and up; drawn with the
// room's seeded RNG.
//
// Same rule as the floors below: floor decoration stays low-contrast and about as dark as theirs,
// so it never competes with the bullets (red and cyan with a white core, the player's orange).
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { K, WHITE } from './lib.ts';
import { shade, stencil, stencilWidth } from './warehouse.ts';
import type { RoomStyle } from './warehouse.ts';

export const C = {
  /** The linoleum: two dye lots that alternate sheet by sheet (nobody ordered enough of one). */
  linoA: hx('#2d4a5e'),
  linoB: hx('#2a465a'),
  /** The patch cut in after a leak: same brand, the wrong blue. */
  linoPatch: hx('#30506a'),
  /** The weld rod between two sheets. */
  weld: hx('#22384a'),
  wall: hx('#1b2531'),
  seam: hx('#131a24'),
  paint: [226, 200, 92, 96] as RGBA,
  dash: hx('#5a7a8a'),
  frame: hx('#7d94a4'),
  frameDark: hx('#4a5e6c'),
  /** The panels: cold, a little blue, the light of a waiting room at nine in the morning. */
  light: [214, 232, 255] as const,
  /** The upper wall (paint called «Azul Servicio») and the darker dado. */
  wallHi: hx('#34485a'),
  dado: hx('#23344a'),
  /** The yellow line on the floor. */
  line: [214, 176, 48, 118] as RGBA,
  counter: hx('#5e7486'),
  counterHi: hx('#7890a2'),
  counterFront: hx('#2f4458'),
  perspex: [206, 232, 240, 96] as RGBA,
};

export type LinoVariant = 'plain' | 'scuff' | 'burn' | 'bubble' | 'mended' | 'feet';

/** Picks the variation of a linoleum tile. Burns in the forgotten rooms (from before the ban). */
export function pickLinoVariant(rng: Rng, style: RoomStyle): LinoVariant {
  const v = rng.next();
  const old = style === 'secret' ? 3 : 1;
  if (v < 0.012 * old) return 'burn';
  if (v < 0.035) return 'mended';
  if (v < 0.06) return 'bubble';
  if (v < 0.08) return 'feet';
  if (v < 0.15) return 'scuff';
  return 'plain';
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

/** The floor polisher's swirls: faint pale arcs that catch the light. */
export function polisherSwirl(S: Canvas, rng: Rng, cx: number, cy: number): void {
  const r0 = rng.int(10, 16);
  for (let k = 0; k < 3; k++) {
    const r = r0 + k * 2;
    const a0 = rng.next() * Math.PI * 2;
    for (let t = 0; t < 2.2; t += 0.035) {
      const a = a0 + t;
      S.set(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.62), [220, 236, 248, 18]);
    }
  }
}

/** A long black streak where a trolley or a shoe slid. */
export function heelStreak(S: Canvas, rng: Rng, x: number, y: number): void {
  const len = rng.int(6, 12);
  const dy = rng.pick([-1, 0, 1]);
  for (let i = 0; i < len; i++) S.set(x + i, y + Math.round((i * dy) / 4), [14, 16, 24, 90 - i * 4]);
}

/**
 * «Siga la línea»: a painted yellow line that comes in from one wall, turns a corner or two and
 * stops in the middle of the floor. Points are the corners of the path (axis-aligned); 4 px wide.
 */
export function followLine(S: Canvas, pts: ReadonlyArray<{ x: number; y: number }>): void {
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k]!;
    const b = pts[k + 1]!;
    const x0 = Math.min(a.x, b.x);
    const y0 = Math.min(a.y, b.y);
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    for (let y = y0; y <= y1 + 3; y++) {
      for (let x = x0; x <= x1 + 3; x++) {
        // Worn where people actually walk: a pixel gone here and there.
        if ((x * 7 + y * 13) % 23 === 0) continue;
        if (S.get(x, y)[3] === 0) continue;
        S.set(x, y, C.line);
      }
    }
  }
  // Where it ends: nothing. A worn arrowhead that points at more floor.
  const a = pts[pts.length - 2]!;
  const b = pts[pts.length - 1]!;
  const dx = Math.sign(b.x - a.x);
  const dy = Math.sign(b.y - a.y);
  const cx = b.x + 1.5;
  const cy = b.y + 1.5;
  for (let i = 0; i < 5; i++) {
    const half = 4 - i;
    for (let j = -half; j <= half; j++) S.set(Math.round(cx + dx * (3 + i) - dy * j), Math.round(cy + dy * (3 + i) + dx * j), C.line);
  }
}

/** A queue ticket somebody threw away when the number was called and they were in the toilet. */
export function queueTicket(S: Canvas, rng: Rng, x: number, y: number): void {
  const paper: RGBA = rng.chance(0.7) ? [224, 220, 206, 150] : [230, 170, 186, 140];
  S.rect(x, y, 4, 5, paper);
  S.rect(x + 1, y + 1, 2, 1, [40, 44, 60, 120]);
  S.set(x + 1, y + 3, [40, 44, 60, 90]);
}

/** A paper cone from the water dispenser, squashed flat. */
export function paperCup(S: Canvas, x: number, y: number): void {
  const c: RGBA = [226, 232, 240, 140];
  S.rect(x, y, 5, 1, c);
  S.rect(x + 1, y + 1, 3, 1, c);
  S.set(x + 2, y + 2, c);
  S.set(x, y, [255, 255, 255, 160]);
}

/** Loops of magnetic tape pulled out of a cassette (the recordings «for quality purposes»). */
export function tapeRibbons(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(3, Math.round(((x1 - x0) * (y1 - y0)) / 9000));
  for (let k = 0; k < n; k++) {
    let x = rng.int(x0 + 10, x1 - 40);
    let y = rng.int(y0 + 10, y1 - 20);
    const c: RGBA = [64, 40, 28, rng.int(110, 150)];
    let a = rng.next() * Math.PI * 2;
    for (let i = 0; i < rng.int(40, 70); i++) {
      a += Math.sin(i * 0.45) * 0.4;
      x += Math.cos(a);
      y += Math.sin(a) * 0.6;
      if (x < x0 || x >= x1 || y < y0 || y >= y1) break;
      S.set(Math.round(x), Math.round(y), c);
    }
  }
}

/** Curly telephone cords running across the switchboard's floor, from the back wall. */
export function phoneCords(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(4, Math.round((x1 - x0) / 70));
  for (let k = 0; k < n; k++) {
    let x = rng.int(x0 + 10, x1 - 10);
    let y = y0;
    const c: RGBA = rng.pick([[20, 22, 30, 150], [120, 40, 40, 120], [200, 196, 180, 90]] as RGBA[]);
    const drift = (rng.next() - 0.5) * 0.8;
    const len = rng.int(40, Math.max(41, Math.round((y1 - y0) * 0.8)));
    for (let i = 0; i < len; i++) {
      // The coil: a little loop every 3 px.
      const wob = Math.sin(i * 2.1) * 1.5;
      S.set(Math.round(x + wob), Math.round(y), c);
      x += drift + Math.sin(i * 0.05 + k) * 0.25;
      y += 1;
      if (y >= y1 || x < x0 || x >= x1) break;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Walls and ceiling.

/** Notices taped to the wall: an A4 with a header, small print, a corner curling. */
export function notices(S: Canvas, rng: Rng, w: number, busy: (x: number) => boolean): void {
  let x = rng.int(30, 60);
  for (; x < w - 40; x += rng.int(40, 80)) {
    if (busy(x + 4)) continue;
    const y = rng.int(13, 20);
    S.rect(x, y, 8, 10, hx('#d8dee6'));
    S.rect(x, y, 8, 2, hx(rng.pick(['#a42f37', '#2f4a6a', '#3a3d4a'])));
    for (let j = y + 4; j < y + 9; j += 2) S.rect(x + 1, j, rng.int(4, 6), 1, hx('#8a94a4'));
    S.set(x + 7, y + 9, C.wallHi);
    S.set(x, y, [210, 210, 200, 200]);
  }
}

/** «Su satisfacción es nuestra prioridad», in vinyl, with its rating: one star of five. Returns its width. */
export const SLOGAN = 'SU SATISFACCIÓN ES NUESTRA PRIORIDAD';

export function sloganWidth(): number {
  return stencilWidth(SLOGAN);
}

export function slogan(S: Canvas, cx: number, y: number): void {
  const tw = stencilWidth(SLOGAN);
  const x = cx - Math.floor(tw / 2);
  stencil(S, x, y + 1, SLOGAN, shade(C.wallHi, -12));
  stencil(S, x, y, SLOGAN, hx('#d8dee6'));
  // The stars under it: one filled, four empty outlines.
  for (let i = 0; i < 5; i++) star(S, cx - 26 + i * 11, y + 9, i === 0);
}

function star(S: Canvas, x: number, y: number, full: boolean): void {
  // Filled, or only its outline (the four stars nobody gave).
  const rows = full ? ['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#'] : ['...#...', '..#.#..', '##...##', '.#...#.', '.#.#.#.', '#.....#'];
  rows.forEach((row, j) => {
    [...row].forEach((p, i) => {
      if (p === '#') S.set(x + i, y + j, full ? (j < 2 ? hx('#fff1a8') : hx('#f6c431')) : hx('#7a8a96'));
    });
  });
}

/** A wall clock that tells its own time (no two in the building agree). */
export function clockAt(S: Canvas, cx: number, cy: number, hour: number, minute: number): void {
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      const d = x * x + y * y;
      if (d <= 25) S.set(cx + x, cy + y, d > 16 ? K : d > 9 && x + y < 0 ? WHITE : hx('#e2e7f0'));
    }
  }
  const hand = (a: number, len: number): void => {
    for (let r = 0; r <= len; r += 0.5) S.set(cx + Math.round(Math.sin(a) * r), cy - Math.round(Math.cos(a) * r), K);
  };
  hand(((hour % 12) + minute / 60) * (Math.PI / 6), 2.2);
  hand(minute * (Math.PI / 30), 3.6);
  S.set(cx, cy, hx('#e0453b'));
}

/** The queue screen: always the same number, at a window that does not exist. */
export function queueScreen(S: Canvas, x: number, y: number): void {
  S.rect(x - 1, y - 1, 26, 13, K);
  S.rect(x, y, 24, 11, hx('#101820'));
  S.rect(x, y, 24, 1, hx('#2a3a4a'));
  stencil(S, x + 2, y + 4, 'A047', hx('#f6c431'));
  S.rect(x + 19, y + 3, 1, 6, hx('#2a3a4a'));
  stencil(S, x + 21, y + 4, '0', hx('#e0453b'));
}
