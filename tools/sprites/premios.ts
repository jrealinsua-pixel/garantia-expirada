// M14 (l4b): the two prize weapons, only ever the reward of an achievement: the Soldador de Estaño
// (the true ending, the Servicio Técnico's own tool) and the Mando Universal (winning with all five
// products). Their shots; the weapons themselves are in armas-nuevo.ts.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW2, STEEL, WHITE } from '../../src/art/lib.ts';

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
