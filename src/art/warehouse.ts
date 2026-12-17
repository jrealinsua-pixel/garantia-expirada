// Floor 1 (the warehouse) tile set: variations of the floor plate and the decoration that makes
// every room look lived-in (badly). Used by the room painter (src/art/room.ts); everything is
// drawn with the room's seeded RNG so a room always looks the same.
//
// Rule of thumb: floor decoration stays low-contrast (dark or faded, alpha well under the
// bullets') so it never competes with what the player has to read.
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { GLYPHS, fontText } from './font.ts';
import { K, WHITE } from './lib.ts';

export const T = 24;

export type RoomStyle = 'start' | 'combat' | 'treasure' | 'shop' | 'secret' | 'boss' | 'test' | 'rare';

export const shade = (c: RGBA, d: number): RGBA => [
  Math.max(0, Math.min(255, c[0] + d)),
  Math.max(0, Math.min(255, c[1] + d)),
  Math.max(0, Math.min(255, c[2] + Math.round(d * 1.15))),
  c[3],
];


/** Plain text in «Letra Pequeña» (no outline), body rows only: 5 px tall. Returns its width. */
export function stencil(S: Canvas, x: number, y: number, text: string, c: RGBA, skip?: (i: number) => boolean): number {
  let cx = x;
  let n = 0;
  for (const ch of fontText(text)) {
    if (ch === ' ') {
      cx += 3;
      continue;
    }
    const g = GLYPHS.get(ch);
    if (!g) continue;
    g.rows.forEach((row, ry) => {
      [...row].forEach((p, rx) => {
        // Accent rows sit above the body (rows 0-1): keep them, 2 px higher.
        if (p === '#' && !(skip && skip(n++))) S.set(cx + rx, y + ry - 2, c);
      });
    });
    cx += g.w + 1;
  }
  return cx - x - 1;
}

export function stencilWidth(text: string): number {
  let w = 0;
  for (const ch of fontText(text)) w += ch === ' ' ? 3 : (GLYPHS.get(ch)?.w ?? 3) + 1;
  return Math.max(0, w - 1);
}

// ---------------------------------------------------------------------------------------------
// Floor plate variations (one 24 × 24 tile each). The plain plate is drawn by the painter.

export type TileVariant = 'plain' | 'cracked' | 'worn' | 'patched' | 'grate' | 'checker';

/** Picks the variation of a floor tile. Grates are rare and never two side by side. */
export function pickVariant(rng: Rng, style: RoomStyle): TileVariant {
  const v = rng.next();
  const old = style === 'secret' ? 2 : 1;
  if (v < 0.06 * old) return 'cracked';
  if (v < 0.11 * old) return 'worn';
  if (v < 0.13) return 'patched';
  if (v < 0.137) return 'grate';
  return 'plain';
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

// ---------------------------------------------------------------------------------------------
// Things on the back wall (over the shelves), the side walls and the front wall.

/** «Su turno»: a ticket-queue display, always a number nobody has. */
export function turnDisplay(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x - 1, y - 1, 24, 13, K);
  S.rect(x, y, 22, 11, hx('#1b1d2e'));
  S.rect(x, y, 22, 1, hx('#3a4058'));
  stencil(S, x + 3, y + 4, String(rng.int(0, 999)).padStart(3, '0'), hx('#e0453b'));
  S.set(x + 18, y + 3, hx('#e0453b'));
}

/** A wall clock stopped at twelve. */
export function clock(S: Canvas, cx: number, cy: number): void {
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      const d = x * x + y * y;
      if (d <= 25) S.set(cx + x, cy + y, d > 16 ? K : d > 9 && x + y < 0 ? WHITE : hx('#e2e7f0'));
    }
  }
  S.rect(cx, cy - 3, 1, 4, K);
  S.set(cx + 1, cy - 3, K);
  S.set(cx, cy, hx('#e0453b'));
}

/** A sign plate with a word, bolted to the shelving. */
export function signPlate(S: Canvas, cx: number, y: number, text: string, bg: RGBA, fg: RGBA): void {
  const tw = stencilWidth(text);
  const w = tw + 8;
  const x = cx - Math.floor(w / 2);
  S.rect(x - 1, y - 1, w + 2, 11, K);
  S.rect(x, y, w, 9, bg);
  S.rect(x, y, w, 1, shade(bg, 30));
  S.rect(x, y + 8, w, 1, shade(bg, -35));
  S.set(x + 1, y + 4, shade(bg, -50));
  S.set(x + w - 2, y + 4, shade(bg, -50));
  stencil(S, x + 4, y + 3, text, fg);
}

/** A string of price tags hanging along the shelf (shop). */
export function priceTags(S: Canvas, rng: Rng, x0: number, x1: number, y: number): void {
  for (let x = x0; x < x1; x++) S.set(x, y + Math.round(Math.sin((x - x0) / 9) * 1.5), hx('#2b3048'));
  for (let x = x0 + 6; x < x1 - 4; x += rng.int(10, 15)) {
    const ty = y + Math.round(Math.sin((x - x0) / 9) * 1.5) + 1;
    const c = rng.pick([hx('#f6c431'), hx('#e0453b'), hx('#f4f1e8')]);
    S.rect(x, ty, 4, 5, c);
    S.rect(x + 3, ty, 1, 5, shade(c, -40));
    S.set(x + 1, ty + 1, K);
  }
}

/** A red fire extinguisher hung on a side wall (top view of the wall, three-quarter body). */
export function extinguisher(S: Canvas, x: number, y: number): void {
  S.rect(x, y + 2, 5, 9, hx('#a42f37'));
  S.rect(x + 1, y + 2, 3, 9, hx('#e0453b'));
  S.rect(x + 1, y + 3, 1, 6, hx('#ff8a70'));
  S.rect(x + 1, y, 3, 2, K);
  S.rect(x + 1, y + 6, 3, 2, WHITE);
  S.rect(x - 1, y + 1, 1, 10, K);
  S.rect(x + 5, y + 1, 1, 10, K);
  S.rect(x, y + 11, 5, 1, K);
}

/** An electrical box on a wall: grey with a yellow warning triangle. */
export function junctionBox(S: Canvas, x: number, y: number): void {
  S.rect(x - 1, y - 1, 10, 10, K);
  S.rect(x, y, 8, 8, hx('#5a627c'));
  S.rect(x, y, 8, 1, hx('#858ea8'));
  S.set(x + 4, y + 2, hx('#f6c431'));
  S.rect(x + 3, y + 3, 3, 1, hx('#f6c431'));
  S.rect(x + 2, y + 4, 5, 1, hx('#f6c431'));
  S.set(x + 4, y + 3, K);
}
