// Floor 5's weapons (M11 6c): the Megáfono de Reclamaciones and its sound waves.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW, WHITE, YEL } from '../../src/art/lib.ts';

/**
 * A sound wave (player bullet of the megaphone, flies to the right; the game turns it): a bright
 * front arc and a fainter one behind it. Drawn for a bullet radius of 4.
 */
export function makeSoundWave(): Canvas {
  const cv = new Canvas(7, 13);
  const cx = -2.5;
  const cy = 6;
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 7; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      let c: RGBA | null = null;
      if (Math.abs(d - 7.4) < 0.85) c = Math.abs(y - cy) < 4 ? WHITE : YEL[0]!;
      else if (Math.abs(d - 8.6) < 0.5 && Math.abs(y - cy) < 5) c = YEL[1]!;
      else if (Math.abs(d - 4.6) < 0.55 && Math.abs(y - cy) < 4) c = GLOW;
      if (c) cv.set(x, y, c);
    }
  }
  return cv;
}
