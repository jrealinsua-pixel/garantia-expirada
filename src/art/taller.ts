// Floor 6 (the Servicio Técnico's Taller de Reacondicionado): the secret floor, where returned
// products are wiped, relabelled and sold again as new. Its colours, the odds of each floor tile,
// the paint and the litter on the floor and the entrance's light box. The tiles, the walls, the
// cages and everything along the back wall are in src/art/taller-nuevo.ts (M14c (a8g)). Used by the
// room painter (src/art/room.ts) for rooms of level 6 and up.
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { K, WHITE } from './lib.ts';
import { stencil, stencilWidth } from './warehouse.ts';
import type { RoomStyle } from './warehouse.ts';

export const C = {
  /** Floor paint: the green of the «Reacondicionado» labels, faded. */
  paint: [112, 188, 104, 140] as RGBA,
  dash: hx('#7a744a'),
  frame: hx('#8c9088'),
  frameDark: hx('#4e524c'),
  /** Fluorescent tubes: cold, a little green (the starter is going). */
  light: [226, 242, 230] as const,
  /** The walkway lines (yellow), worn. */
  walk: [196, 168, 54, 110] as RGBA,
};

export type WorkshopVariant = 'plain' | 'grease' | 'chipped' | 'drain' | 'bolts' | 'gone' | 'solder';

/** Picks the variation of a workshop tile. Drains are rare (one now and then); more grease in the forgotten rooms. */
export function pickWorkshopVariant(rng: Rng, style: RoomStyle): WorkshopVariant {
  const v = rng.next();
  const old = style === 'secret' ? 2 : 1;
  if (v < 0.006) return 'drain';
  if (v < 0.025) return 'bolts';
  if (v < 0.045) return 'gone';
  if (v < 0.07) return 'solder';
  if (v < 0.11) return 'chipped';
  if (v < 0.11 + 0.07 * old) return 'grease';
  return 'plain';
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

/** Metal swarf: little bright curls of turnings swept nowhere. */
export function swarf(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(8, Math.round(((x1 - x0) * (y1 - y0)) / 1800));
  for (let k = 0; k < n; k++) {
    const cx = rng.int(x0 + 6, x1 - 6);
    const cy = rng.int(y0 + 6, y1 - 6);
    const c: RGBA = rng.chance(0.7) ? [170, 174, 166, 110] : [196, 150, 84, 100];
    const a0 = rng.next() * Math.PI * 2;
    for (let t = 0; t < 4.5; t += 0.5) S.set(Math.round(cx + Math.cos(a0 + t) * (1 + t * 0.5)), Math.round(cy + Math.sin(a0 + t) * (1 + t * 0.4)), c);
  }
}

/** The painted pedestrian walkway: two yellow lines and, now and then, a little walking figure. */
export function walkway(S: Canvas, x: number, y: number, len: number, vertical: boolean): void {
  const gap = 18;
  for (let i = 0; i < len; i++) {
    for (const off of [0, gap]) {
      for (let k = 0; k < 2; k++) {
        const px = vertical ? x + off + k : x + i;
        const py = vertical ? y + i : y + off + k;
        // Worn where the trolleys cross.
        if ((px * 5 + py * 11) % 19 === 0) continue;
        if (S.get(px, py)[3] === 0) continue;
        S.set(px, py, C.walk);
      }
    }
  }
  // The figure: a head and a body striding, every 72 px.
  for (let i = 30; i < len - 10; i += 72) {
    const fx = vertical ? x + 8 : x + i;
    const fy = vertical ? y + i : y + 6;
    const fig = ['.#.', '###', '.#.', '#.#'];
    fig.forEach((row, j) => [...row].forEach((p, k) => p === '#' && S.set(fx + k, fy + j, C.walk)));
  }
}

/** A coil spring off something that will never close again. */
export function spring(S: Canvas, x: number, y: number): void {
  const c: RGBA = [150, 154, 146, 150];
  for (let i = 0; i < 6; i += 2) {
    S.set(x + i, y, c);
    S.set(x + i + 1, y + 1, c);
  }
}

/** A washer: a tiny ring. */
export function washer(S: Canvas, x: number, y: number): void {
  const c: RGBA = [160, 162, 154, 140];
  S.set(x + 1, y, c);
  S.set(x, y + 1, c);
  S.set(x + 2, y + 1, c);
  S.set(x + 1, y + 2, c);
}

/** A green «Reacondicionado» sticker that came off its product: a small green rectangle with a tick. */
export function lostSticker(S: Canvas, x: number, y: number): void {
  S.rect(x, y, 5, 3, [88, 180, 90, 130]);
  S.set(x + 1, y + 1, [244, 241, 232, 150]);
  S.set(x + 2, y + 2, [244, 241, 232, 150]);
}

// ---------------------------------------------------------------------------------------------
// Walls and ceiling.

/** The entrance's light box: «Servicio Técnico Oficial» in white on green, and the line under it. */
export const ENTRANCE = 'SERVICIO TÉCNICO OFICIAL';
export const ENTRANCE_SMALL = 'SOLO CON CITA PREVIA';

export function entranceSignWidth(): number {
  return stencilWidth(ENTRANCE) + 14;
}

export function entranceSign(S: Canvas, cx: number, y: number): void {
  const w = entranceSignWidth();
  const x = cx - Math.floor(w / 2);
  S.rect(x - 1, y - 1, w + 2, 16, K);
  // The border: green and white stripes, like the lift that brought you up.
  for (let i = 0; i < w; i++) {
    const c = Math.floor(i / 3) % 2 === 0 ? hx('#58b45a') : hx('#f4f1e8');
    S.set(x + i, y, c);
    S.set(x + i, y + 13, c);
  }
  for (let j = 0; j < 14; j++) {
    const c = Math.floor(j / 3) % 2 === 0 ? hx('#58b45a') : hx('#f4f1e8');
    S.set(x, y + j, c);
    S.set(x + w - 1, y + j, c);
  }
  S.rect(x + 1, y + 1, w - 2, 12, hx('#2f6b3a'));
  S.rect(x + 1, y + 1, w - 2, 1, hx('#4b9a4e'));
  stencil(S, x + 7, y + 6, ENTRANCE, hx('#163a1e'));
  stencil(S, x + 7, y + 5, ENTRANCE, WHITE);
  // The strip under it, on white plastic: what everybody reads too late.
  const sw = stencilWidth(ENTRANCE_SMALL) + 8;
  const sx = cx - Math.floor(sw / 2);
  S.rect(sx - 1, y + 14, sw + 2, 9, K);
  S.rect(sx, y + 14, sw, 7, hx('#e2dccc'));
  S.rect(sx, y + 20, sw, 1, hx('#8a8878'));
  stencil(S, sx + 4, y + 15, ENTRANCE_SMALL, hx('#2f6b3a'));
}
