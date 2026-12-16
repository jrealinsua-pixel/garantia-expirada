// Floor 5's weapons (M11 6c1): the Etiquetadora de Precios, its labels in flight and stuck on.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW, K, RED, WHITE, YEL } from '../../src/art/lib.ts';

/**
 * A price label in flight (player bullet of the labeller, flies to the right; the game turns it):
 * white with the warm rim of every player bullet and the price in red. Drawn for radius 2.
 */
export function makeLabelShot(): Canvas {
  const cv = new Canvas(7, 5);
  const pat = ['.1111.', '133331', '13r2r1', '133331', '.1111.'];
  const cols: Record<string, RGBA> = { '1': GLOW, '2': YEL[0]!, '3': WHITE, r: RED[1]! };
  pat.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(i, j, cols[ch]!)));
  return cv;
}

/** Frames of the stuck labels (`etiqueta-pegada`): three, each a little crooked another way. */
export const STUCK_LABEL_FRAMES = 3;

/**
 * Labels stuck on an enemy (3 frames of 7 x 6): a small pale yellow offer label with a dark
 * outline (so it reads on any body, white bodies too) and the price in red on a white strip, at
 * three different tilts.
 */
export function makeStuckLabels(): Canvas {
  const cv = new Canvas(7 * STUCK_LABEL_FRAMES, 6);
  const pats = [
    ['1111..', '13331.', '1r2r1.', '13331.', '11111.', '......'],
    ['.1111.', '133331', '1r2r31', '133331', '.11111', '......'],
    ['..111.', '.13331', '13r2r1', '133331', '11111.', '......'],
  ];
  const cols: Record<string, RGBA> = { '1': K, '2': WHITE, '3': YEL[0]!, r: RED[2]! };
  pats.forEach((pat, f) => pat.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(f * 7 + i, j, cols[ch]!))));
  return cv;
}
