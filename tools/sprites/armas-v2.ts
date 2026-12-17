// M14 (v2): what the new weapons leave behind them: the cloud of the Táper Olvidado on the floor and
// the receipt that hangs from whoever is paying the Datáfono in instalments.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { INK, MATERIALS as M } from '../../src/art/paleta.ts';

/** The cloud: as wide as its radius both ways, flattened on the floor, with the stench rising. */
export const STINK_W = 60;
export const STINK_H = 58;
export const STINK_FRAMES = 4;

const at = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], a];

/** Four frames of the cloud, boiling in place: the game plays them in a loop and thins them at the end. */
export function makeStink(): Canvas[] {
  const cx = STINK_W / 2 - 0.5;
  const cy = 41;
  // Puffs round the edge and in the middle: position (share of the radius), size, and its own beat.
  const puffs: ReadonlyArray<readonly [number, number, number, number]> = [
    [-0.78, -0.1, 7, 0], [-0.5, -0.5, 8, 1], [-0.1, -0.62, 8.5, 2], [0.35, -0.5, 8, 3], [0.74, -0.12, 7.5, 1],
    [-0.35, 0.05, 9.5, 2], [0.2, 0, 10, 0], [-0.6, 0.45, 7, 3], [-0.1, 0.55, 8, 1], [0.45, 0.45, 7.5, 2],
  ];
  return Array.from({ length: STINK_FRAMES }, (_, f) => {
    const cv = new Canvas(STINK_W, STINK_H);
    // The puddle of sauce it spreads from.
    for (let y = 0; y < STINK_H; y++) {
      for (let x = 0; x < STINK_W; x++) {
        const d = Math.hypot((x - cx) / 25, (y - cy) / 14);
        if (d <= 1) cv.put(x, y, at(d > 0.9 ? M.verde[4]! : M.verde[3]!, 170));
      }
    }
    for (const [px, py, r0, beat] of puffs) {
      const swell = Math.sin(((f + beat) / STINK_FRAMES) * Math.PI * 2);
      const r = r0 + swell * 0.9;
      const x0 = cx + px * 23;
      const y0 = cy + py * 14 - 3 - swell;
      for (let y = Math.floor(y0 - r); y <= y0 + r; y++) {
        for (let x = Math.floor(x0 - r); x <= x0 + r; x++) {
          const d = Math.hypot(x - x0, (y - y0) * 1.15) / r;
          if (d > 1 || x < 0 || y < 0 || x >= STINK_W || y >= STINK_H) continue;
          // Lit from above.
          const k = (y - y0) / r;
          // The ones behind are darker; the edge between light and body is dithered, so that it reads as smoke.
          const lit = k < -0.35 || (k < 0 && (x + y) % 2 === 0);
          cv.put(x, y, at(lit ? (py < 0 ? M.verde[2]! : M.verde[1]!) : py < 0 && k > 0.3 ? M.verde[3]! : M.verde[2]!, py < 0 ? 150 : 185));
        }
      }
    }
    // Three whiffs that rise in an S, as in any comic.
    for (const [wx, top, beat] of [[16, 10, 0], [30, 2, 2], [44, 11, 1]] as const) {
      for (let y = top; y < top + 15; y++) {
        const sway = Math.round(Math.sin((y / 15) * Math.PI * 2 + ((f + beat) / STINK_FRAMES) * Math.PI * 2) * 2);
        const thin = y < top + 4 || y > top + 11;
        cv.put(wx + sway, y, at(M.verde[0]!, thin ? 130 : 220));
        if (!thin) cv.put(wx + sway + 1, y, at(M.verde[2]!, 200));
      }
    }
    // Two bubbles that come up and burst by turns.
    for (const [bx, by, b] of [[18, 38, 0], [38, 43, 2]] as const) {
      const n = (f + b) % STINK_FRAMES;
      if (n === 3) continue;
      const r = n + 1;
      for (let a = 0; a < 24; a++) cv.put(Math.round(bx + Math.cos((a / 24) * Math.PI * 2) * r), Math.round(by - n + Math.sin((a / 24) * Math.PI * 2) * r), at(M.verde[0]!, 235));
    }
    return cv;
  });
}

export const DUE_W = 9;
export const DUE_H = 15;
/** One frame for each number of instalments still to pay (1 to 4). */
export const DUE_FRAMES = 4;

/** The receipt stuck on whoever owes: the longer, the more there is to pay; torn off at the bottom. */
export function makeDue(): Canvas[] {
  return Array.from({ length: DUE_FRAMES }, (_, f) => {
    const cv = new Canvas(DUE_W, DUE_H);
    const h = 4 + (f + 1) * 2 + 1;
    for (let y = 0; y <= h + 1; y++) {
      for (let x = 0; x < DUE_W; x++) {
        const edge = x === 0 || x === DUE_W - 1 || y === 0;
        const torn = h + (x % 2);
        if (y > torn || (edge && y === 0 && (x === 0 || x === DUE_W - 1))) continue;
        cv.put(x, y, edge || y === torn ? INK : M.esmalte[x === DUE_W - 2 ? 2 : 0]!);
      }
    }
    // The shop's name in red on top, and a line (with its figure) for each instalment.
    for (let x = 2; x <= 6; x++) if (x !== 4) cv.put(x, 2, M.rojo[2]!);
    for (let i = 0; i <= f; i++) {
      for (const x of [2, 3]) cv.put(x, 4 + i * 2, M.goma[2]!);
      for (const x of [5, 6]) cv.put(x, 4 + i * 2, M.amarillo[3]!);
    }
    return cv;
  });
}
