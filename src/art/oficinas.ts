// Floor 4 (Oficinas) tile set: the offices over the shop floors, where the people who sign the
// returns work. Carpet tiles in a tired grey (laid quarter-turned, so the pile changes direction
// from one tile to the next), coffee stains and the arcs of chair wheels, a darker carpet runner
// along the corridor, cubicle partitions of blue-grey fabric with notes pinned to them, a
// plasterboard back wall with the company's values in vinyl letters coming unstuck, a suspended
// ceiling with a tile missing and cold fluorescent panels. Dominant colour: neutral grey (no
// blue, no green, no warmth). Used by the room painter (src/art/room.ts) for rooms of level 4;
// drawn with the room's seeded RNG.
//
// Same rule as the floors below: floor decoration stays low-contrast and about as dark as theirs,
// so it never competes with the bullets (red and cyan with a white core, the player's orange).
import { Rng } from '../sim/rng.ts';
import { Canvas, hx, type RGBA } from './canvas.ts';
import { K, WHITE } from './lib.ts';
import { shade, type RoomStyle } from './warehouse.ts';

export const C = {
  /** The two pile directions of the carpet tiles. */
  carpetA: hx('#3d3d42'),
  carpetB: hx('#39393e'),
  /** The odd tile somebody replaced: same brand, another batch. */
  carpetNew: hx('#424149'),
  runner: hx('#2f2d34'),
  wall: hx('#232227'),
  seam: hx('#19181d'),
  paint: [196, 192, 206, 92] as RGBA,
  dash: hx('#6a6672'),
  frame: hx('#8c8a94'),
  frameDark: hx('#55535c'),
  /** Fluorescent tubes: cold and a little green, the light of a Monday. */
  light: [222, 236, 240] as const,
  plaster: hx('#3b3a40'),
  plasterHi: hx('#45444b'),
  fabric: hx('#3d4352'),
  fabricHi: hx('#4a5162'),
  rail: hx('#7d7c86'),
  coffee: [78, 52, 34] as const,
};

export type CarpetVariant = 'plain' | 'stain' | 'worn' | 'patch' | 'gum' | 'curled';

/** Picks the variation of a carpet tile. Stains everywhere; curled corners in the forgotten rooms. */
export function pickCarpetVariant(rng: Rng, style: RoomStyle): CarpetVariant {
  const v = rng.next();
  const old = style === 'secret' ? 2 : 1;
  if (v < 0.015 * old) return 'curled';
  if (v < 0.07) return 'patch';
  if (v < 0.12) return 'stain';
  if (v < 0.16) return 'worn';
  if (v < 0.19) return 'gum';
  return 'plain';
}

// ---------------------------------------------------------------------------------------------
// Things on the floor.

/** A coffee stain: a soft ring (darker at the rim, where it dried), sometimes a splash beside it. */
export function coffeeStain(S: Canvas, rng: Rng, cx: number, cy: number, r: number, a = 84): void {
  const [cr, cg, cb] = C.coffee;
  for (let j = -r; j <= r; j++) {
    for (let i = -r - 1; i <= r + 1; i++) {
      const d = (i / (r + 1)) ** 2 + (j / r) ** 2;
      if (d > 1) continue;
      S.set(cx + i, cy + j, [cr, cg, cb, d > 0.6 ? a : Math.round(a * 0.45)]);
    }
  }
  if (rng.chance(0.5)) for (let k = 0; k < 4; k++) S.set(cx + r + rng.int(2, 5), cy + rng.int(-3, 3), [cr, cg, cb, a]);
}

/** The arcs a chair's five wheels draw in the carpet, swivelling in the same spot for years. */
export function chairArcs(S: Canvas, rng: Rng, cx: number, cy: number): void {
  const r0 = rng.int(9, 13);
  const a0 = rng.next() * Math.PI * 2;
  for (const r of [r0, r0 + 3]) {
    for (let t = 0; t < 1.6; t += 0.04) {
      const a = a0 + t;
      S.set(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.6), [210, 206, 220, 26]);
    }
  }
}

/** A sticky note that fell off somebody's screen: «llamar», «URGENTE», a phone number. */
export function postIt(S: Canvas, rng: Rng, x: number, y: number): void {
  const c = hx(rng.pick(['#c9b44a', '#c97a8a', '#7ab0c9', '#9ac97a']));
  const col: RGBA = [c[0], c[1], c[2], 150];
  S.rect(x, y, 5, 5, col);
  S.rect(x, y, 5, 1, shade(col, 18));
  S.rect(x + 1, y + 2, 3, 1, [40, 40, 50, 110]);
}

/** A paper clip, bent open (somebody was nervous). */
export function paperClip(S: Canvas, x: number, y: number): void {
  const c: RGBA = [184, 190, 204, 150];
  S.rect(x, y, 4, 1, c);
  S.set(x + 4, y + 1, c);
  S.rect(x + 1, y + 2, 3, 1, c);
}

/** The dark carpet runner along the corridor, with its bound edges (where the floor 3 had a road). */
export function runner(S: Canvas, rng: Rng, x: number, y: number, len: number, vertical: boolean): void {
  const W = 16;
  const pile: RGBA = [C.runner[0], C.runner[1], C.runner[2], 165];
  const edge: RGBA = [120, 116, 130, 70];
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < W; k++) {
      let c = k === 0 || k === W - 1 ? edge : pile;
      if (k > 1 && k < W - 2 && (i * 3 + k) % 7 === 0) c = shade(pile, 6);
      if (vertical) S.set(x + k, y + i, c);
      else S.set(x + i, y + k, c);
    }
  }
  // Worn pale where everybody walks: down the middle, in patches.
  for (let n = 0; n < Math.round(len / 40); n++) {
    const at = rng.int(0, Math.max(0, len - 18));
    for (let i = at; i < at + rng.int(10, 18); i++) {
      for (let k = 5; k < W - 5; k++) if ((i + k) % 2 === 0) vertical ? S.set(x + k, y + i, [150, 146, 160, 18]) : S.set(x + i, y + k, [150, 146, 160, 18]);
    }
  }
}

/** Shredded paper strips (the secret room is where the confidential things went to die). */
export function shreds(S: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.round(((x1 - x0) * (y1 - y0)) / 260);
  for (let i = 0; i < n; i++) {
    const x = rng.int(x0, x1 - 6);
    const y = rng.int(y0, y1 - 2);
    const a: RGBA = [222, 218, 206, rng.int(40, 80)];
    const len = rng.int(4, 8);
    for (let k = 0; k < len; k++) S.set(x + k, y + (k % 4 === 3 ? 1 : 0), a);
  }
}

// ---------------------------------------------------------------------------------------------
// Walls and ceiling.

/** The values of the company, in vinyl letters on the back wall, some of them gone. */
export const VALUES = ['PASIÓN', 'RESILIENCIA', 'FAMILIA', 'COMPROMISO', 'EXCELENCIA', 'PROACTIVIDAD'] as const;

/** «Objetivos Q3»: a small whiteboard with a bar chart going down and a red arrow. */
export function targetsBoard(S: Canvas, rng: Rng, x: number, y: number): void {
  S.rect(x - 1, y - 1, 24, 13, K);
  S.rect(x, y, 22, 11, hx('#d8dbe0'));
  S.rect(x, y, 22, 1, WHITE);
  let h = rng.int(6, 7);
  for (let i = 0; i < 4; i++) {
    S.rect(x + 3 + i * 4, y + 9 - h, 2, h, hx('#3f66a6'));
    h = Math.max(1, h - rng.int(1, 2));
  }
  for (let i = 0; i < 12; i++) S.set(x + 4 + i, y + 2 + Math.floor(i / 2), hx('#e0453b'));
  S.rect(x + 15, y + 8, 3, 1, hx('#e0453b'));
  S.rect(x + 17, y + 6, 1, 3, hx('#e0453b'));
  S.rect(x + 1, y + 10, 20, 1, hx('#9aa0aa'));
}
