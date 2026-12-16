// M14 (l4b): the two prize weapons, only ever the reward of an achievement: the Soldador de Estaño
// (the true ending, the Servicio Técnico's own tool) and the Mando Universal (winning with all five
// products). Their shots; the weapons themselves are in armas-nuevo.ts.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW, GLOW2, RED, STEEL, WHITE } from '../../src/art/lib.ts';

/**
 * A drop of molten tin in flight (radius 2; round, so it does not turn): silver with a bright
 * highlight, inside the warm rim every player bullet has.
 */
export function makeTinDrop(): Canvas {
  const cv = new Canvas(5, 5);
  const pat = ['.111.', '13321', '13221', '12241', '.111.'];
  const cols: Record<string, RGBA> = { '1': GLOW, '2': STEEL[1]!, '3': WHITE, '4': STEEL[3]! };
  pat.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(i, j, cols[ch]!)));
  return cv;
}

/**
 * An infrared pulse in flight (radius 2, flies to the right; the game turns it): a short red
 * streak, hot in the middle, with the warm rim of the player's bullets.
 */
export function makeInfraredPulse(): Canvas {
  const cv = new Canvas(7, 5);
  const pat = ['.1111.', '122331', '1233w1', '122331', '.1111.'];
  const cols: Record<string, RGBA> = { '1': GLOW2, '2': RED[2]!, '3': RED[0]!, w: WHITE };
  pat.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(i, j, cols[ch]!)));
  return cv;
}

/**
 * The puddle a drop of tin leaves where it lands (2 frames of 12 x 10, like the plasticine blob):
 * molten silver with a white glint and an orange-hot rim, the glint moving between frames so it
 * shimmers. The game shrinks it away when it cools.
 */
export function makeTinPuddle(): Canvas {
  const shapes = [
    ['............', '....0000....', '..00111100..', '.0122332210.', '.0123442210.', '012233322210', '.0122222210.', '.0012222100.', '..00000000..', '............'],
    ['............', '............', '..00000000..', '.0112223110.', '012223442210', '012222332210', '.0122222210.', '..01111110..', '...000000...', '............'],
  ];
  const cols: Record<string, RGBA> = { '0': GLOW2, '1': STEEL[3]!, '2': STEEL[2]!, '3': STEEL[0]!, '4': WHITE };
  const cv = new Canvas(12 * shapes.length, 10);
  shapes.forEach((pat, f) => pat.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(f * 12 + i, j, cols[ch]!))));
  return cv;
}
