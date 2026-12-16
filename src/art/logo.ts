// M14c (a11c): «Garantía Expirada» as a shop sign: enamelled letters four times the font's size,
// with a red side and an ink outline; the screw of the last one gave way the day after the
// warranty ran out, and it hangs from the other.
import { Canvas, type RGBA } from './canvas.ts';
import { epx, fontText, FONT_H, GLYPHS, glyphMask, smooth, type Mask } from './font.ts';
import { bayer, INK, MATERIALS, SHINE } from './paleta.ts';

const Y = MATERIALS.amarillo;
const R = MATERIALS.rojo;
const K = 4;
/** Depth of the letters' red side, px down and to the right. */
const DEPTH = 3;
/** More air between letters than the font has, for their sides. */
const GAP = 4;
/** Room round the letters for the side, the outline and the one that hangs. */
const PAD = 8;

/** One px wider to the right: the slanted strokes come out thin from the smoothing. */
const thicker = (m: Mask): Mask => m.map((row) => row.map((p, i) => p || (row[i - 1] ?? false)));

/** Paints `text` as the sign. The letters' top left is at (PAD, PAD) of the canvas. */
export function makeLogo(text: string): Canvas {
  const chars = [...fontText(text)];
  const letters: { m: Mask; x: number }[] = [];
  const count = chars.filter((c) => GLYPHS.has(c)).length;
  let x = PAD;
  for (const ch of chars) {
    const g = GLYPHS.get(ch);
    if (!g) {
      x += 3 * K;
      continue;
    }
    // With a px of air round it, so the smoothing sees the edges; the last one needs room to hang.
    if (letters.length === count - 1) x += 3;
    letters.push({ m: thicker(epx(smooth(glyphMask(g, 1)))), x: x - K });
    x += (g.w + 1) * K + GAP;
  }
  const W = x - K - GAP + PAD + DEPTH;
  const H = FONT_H * K + PAD * 2 + DEPTH;
  const ink: Mask = Array.from({ length: H }, () => new Array<boolean>(W).fill(false));
  /** For the shading: how far down the letter each pixel is (0–1). */
  const down: number[][] = Array.from({ length: H }, () => new Array<number>(W).fill(0));
  const tilt = 0.3;
  letters.forEach(({ m, x: lx }, i) => {
    const last = i === letters.length - 1;
    const lw = m[0]!.length;
    // The last letter turns about its top left screw.
    const [px, py] = [K + 2, K * 3 + 2];
    for (let y = 0; y < H; y++) {
      for (let cx = lx - 12; cx < lx + lw + 12; cx++) {
        let sx = cx - lx;
        let sy = y - (PAD - K);
        if (last) {
          const [dx, dy] = [sx - px, sy - py];
          sx = Math.round(px + dx * Math.cos(tilt) + dy * Math.sin(tilt));
          sy = Math.round(py - dx * Math.sin(tilt) + dy * Math.cos(tilt));
        }
        if (!m[sy]?.[sx] || cx < 0 || cx >= W) continue;
        ink[y]![cx] = true;
        down[y]![cx] = Math.max(0, (sy - K * 3) / (K * 5));
      }
    }
  });
  const cv = new Canvas(W, H);
  const at = (px: number, py: number): boolean => ink[py]?.[px] ?? false;
  // Outline first (letter and side together), then the side, then the face.
  const solid = (px: number, py: number): boolean => {
    for (let d = 0; d <= DEPTH; d++) if (at(px - d, py - d)) return true;
    return false;
  };
  for (let y = 0; y < H; y++) {
    for (let px = 0; px < W; px++) {
      if (at(px, y)) {
        const top = !at(px, y - 1);
        const foot = !at(px, y + 1);
        const left = !at(px - 1, y);
        const t = 0.6 + down[y]![px]! * 2 + (bayer(px, y) - 0.5) * 0.5;
        let c: RGBA = Y[Math.max(0, Math.min(3, Math.round(t)))]!;
        if (top || left) c = Y[0]!;
        else if (foot || !at(px + 1, y)) c = Y[Math.min(4, Math.round(t) + 1)]!;
        cv.put(px, y, c);
        if (top && left) cv.put(px, y, SHINE);
      } else if (solid(px, y)) {
        // The red side: lit where it faces right, dark underneath.
        let d = 1;
        while (!at(px - d, y - d)) d++;
        cv.put(px, y, R[d < DEPTH ? (at(px - 1, y) || at(px - 2, y) ? 2 : 3) : 4]!);
      } else if (solid(px - 1, y) || solid(px + 1, y) || solid(px, y - 1) || solid(px, y + 1) || solid(px - 1, y - 1) || solid(px, y - 2)) cv.put(px, y, INK);
    }
  }
  return cv;
}
