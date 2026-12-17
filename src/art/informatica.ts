// Floor 2 (Informática) tile set: the computer department, one floor above the warehouse. Raised
// access floor (anti-static panels on pedestals, with the cables living underneath), server racks
// instead of shelving, a wall of monitors that nobody switched off, LED panels instead of
// fluorescent tubes. Dominant colour: a cold screen green-teal. Used by the room painter
// (src/art/room.ts) when it paints a room of level 2; drawn with the room's seeded RNG.
//
// Same rule as the warehouse: floor decoration stays low-contrast so it never competes with
// the bullets (red and cyan with a white core, the player's in orange and yellow).
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { K } from './lib.ts';
import { shade, stencil, type RoomStyle } from './warehouse.ts';

/** Colours of the floor. The panels are a dark green-grey; the grout is the gap between them. */
export const C = {
  floorA: hx('#304541'),
  floorB: hx('#2c403d'),
  gap: hx('#1c2a28'),
  bevel: hx('#405a54'),
  wall: hx('#1b2524'),
  seam: hx('#141c1b'),
  paint: [118, 196, 160, 95] as RGBA,
  dash: hx('#3f7a62'),
  frame: hx('#5e7a74'),
  frameDark: hx('#3a4b48'),
  light: [178, 240, 214] as const,
};

export type PanelVariant = 'plain' | 'perforated' | 'lifted' | 'grommet' | 'worn' | 'sticker';

/** Picks the variation of a floor panel. Perforated (cooling) panels are rare. */
export function pickPanel(rng: Rng, style: RoomStyle): PanelVariant {
  const v = rng.next();
  const old = style === 'secret' ? 2 : 1;
  if (v < 0.04 * old) return 'lifted';
  if (v < 0.09 * old) return 'worn';
  if (v < 0.13) return 'grommet';
  if (v < 0.15) return 'sticker';
  if (v < 0.17) return 'perforated';
  return 'plain';
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

/** A ring left by a coffee cup (several, where people waited for the update). */
export function coffeeRing(S: Canvas, cx: number, cy: number, r: number): void {
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    if (a % 9 === 4) continue;
    S.set(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r * 0.7), [92, 58, 34, 120]);
  }
}

/** A toner smudge: a dark blot with grains around it. */
export function tonerSmudge(S: Canvas, rng: Rng, cx: number, cy: number): void {
  const rx = rng.int(7, 14);
  const ry = Math.max(3, Math.round(rx / 2.4));
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rng.next() * 0.3 - 0.15) S.set(x, y, [10, 12, 14, 70]);
    }
  }
  for (let k = 0; k < 14; k++) S.set(cx + rng.int(-rx - 4, rx + 4), cy + rng.int(-ry - 3, ry + 3), [10, 12, 14, 90]);
}

/** A rubber cable cover across the room (where the forklift tracks were downstairs). */
export function cableCover(S: Canvas, x: number, y: number, len: number, vertical: boolean): void {
  const body: RGBA = [14, 18, 20, 120];
  const rib: RGBA = [70, 86, 84, 90];
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < 6; k++) {
      const c = k === 0 ? rib : i % 3 === 0 && k > 1 && k < 5 ? rib : body;
      if (vertical) S.set(x + k, y + i, c);
      else S.set(x + i, y + k, c);
    }
  }
}

/** A key that came off a keyboard. */
export function keycap(S: Canvas, rng: Rng, x: number, y: number): void {
  const c = rng.chance(0.7) ? hx('#3a4048') : hx('#b7bed0');
  S.rect(x, y, 3, 3, c);
  S.rect(x, y, 3, 1, shade(c, 25));
  S.set(x + 1, y + 1, shade(c, rng.chance(0.5) ? 40 : -30));
}

/** A memory card / USB stick somebody lost (with all their photos). */
export function usbStick(S: Canvas, rng: Rng, x: number, y: number): void {
  const c = hx(rng.pick(['#3f74bd', '#c23d38', '#2a2f36']));
  S.rect(x, y, 4, 2, c);
  S.rect(x + 4, y, 2, 2, hx('#9aa2c0'));
}

/** Electrical interference (the boss room): dead pixels and green snow, stronger near the back wall. */
export function staticSnow(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.round(((x1 - x0) * (y1 - y0)) / 90);
  for (let i = 0; i < n; i++) {
    const x = rng.int(x0, x1 - 1);
    const y = y0 + Math.floor((y1 - y0) * rng.next() ** 1.8);
    const g = rng.chance(0.7);
    S.set(x, y, g ? [88, 180, 90, rng.int(30, 70)] : [244, 241, 232, rng.int(20, 45)]);
    if (rng.chance(0.15)) S.set(x + 1, y, g ? [88, 180, 90, 40] : [244, 241, 232, 30]);
  }
}

// ---------------------------------------------------------------------------------------------
// Walls and ceiling.

/** «Actualizando 99 %»: a wall display with a progress bar that will never finish. */
export function progressDisplay(S: Canvas, x: number, y: number): void {
  S.rect(x - 1, y - 1, 24, 13, K);
  S.rect(x, y, 22, 11, hx('#141c1b'));
  S.rect(x, y, 22, 1, hx('#2c3836'));
  stencil(S, x + 3, y + 3, '99%', hx('#58b45a'));
  S.rect(x + 2, y + 8, 18, 1, hx('#2c3836'));
  S.rect(x + 2, y + 8, 17, 1, hx('#58b45a'));
}

