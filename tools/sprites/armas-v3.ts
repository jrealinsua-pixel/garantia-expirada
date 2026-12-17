// M14 (v3): what goes with the new weapons: the washing on the Tendedero's line and the three reels of
// the Tragaperras, stopped over the toaster's head at what this pull has paid.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { INK, MATERIALS as M, SHINE } from '../../src/art/paleta.ts';
import { sheet } from './balas-nuevo.ts';

export const WASH_W = 9;
export const WASH_H = 10;
/** A shirt, a sock, underpants with hearts and a tea towel, hanging from their top edge. */
export const makeWashing = (): Canvas =>
  sheet([
    ['.ii...ii.', 'iAAiiiAAi', 'iABAAABCi', 'iiAAAABii', '.iAAABCi.', '.iAAABCi.', '.iAABBCi.', '.iBBBCCi.', '..iiiii..', '.........'],
    ['...iii...', '..iRRRi..', '..iEEFi..', '..iEEFi..', '..iRRRi..', '..iEEFi..', '.iiEEFi..', 'iREEEFi..', 'iRRFFi...', '.iiii....'],
    ['.........', 'iiiiiiiii', 'iRRRRRRSi', 'iEREEEREi', 'iEEEREEFi', 'iEREiEREi', 'iEEi.iEFi', '.ii...ii.', '.........', '.........'],
    ['iiiiiiiii', 'iEEYEYEFi', 'iEEYEYEFi', 'iYYYYYYYi', 'iEEYEYEFi', 'iEEYEYEFi', 'iYYYYYYYi', 'iEEYEYFFi', 'iEiYiYiFi', '.i.i.i.i.'],
  ], {
    i: INK, A: M.azul[1]!, B: M.azul[2]!, C: M.azul[3]!, E: M.esmalte[0]!, F: M.esmalte[2]!, R: M.rojo[1]!, S: M.rojo[2]!, Y: M.amarillo[1]!,
  });

/** The symbols of the reels, 7 x 7: the coin, the cherries, the bell and the seven. */
const SYMBOLS: Record<string, readonly string[]> = {
  moneda: ['..yyy..', '.yYYYo.', 'yYoYYYo', 'yYoYYYo', 'yYoYYYo', '.yYYYo.', '..ooo..'],
  cereza: ['....gg.', '...gg..', '..g.g..', '.g..g..', 'rr..rr.', 'rRrrRRr', '.R..RR.'],
  campana: ['...y...', '..yYo..', '.yYYYo.', '.yYYYo.', '.yYYYo.', 'yYYYYYo', '...R...'],
  siete: ['rrrrrrr', 'rRRRRRr', '....RR.', '...RR..', '..RR...', '..RR...', '..RR...'],
};
export const REEL_W = 31;
export const REEL_H = 13;
/** One frame for each prize, in the order of PRIZES, and one more with the reels still turning. */
export const PRIZES = ['nada', 'cerezas', 'campana', 'siete'] as const;

export function makeReels(): Canvas[] {
  const cols: Record<string, RGBA> = { y: M.amarillo[0]!, Y: M.amarillo[1]!, o: M.amarillo[3]!, g: M.verde[3]!, r: M.rojo[1]!, R: M.rojo[2]! };
  const stops = [['moneda', 'siete', 'cereza'], ['cereza', 'cereza', 'cereza'], ['campana', 'campana', 'campana'], ['siete', 'siete', 'siete'], null] as const;
  return stops.map((stop, f) => {
    const cv = new Canvas(REEL_W, REEL_H);
    for (let y = 0; y < REEL_H; y++) {
      for (let x = 0; x < REEL_W; x++) {
        const corner = (x === 0 || x === REEL_W - 1) && (y === 0 || y === REEL_H - 1);
        if (corner) continue;
        const rim = x === 0 || x === REEL_W - 1 || y === 0 || y === REEL_H - 1;
        const frame = x === 1 || x === REEL_W - 2 || y === 1 || y === REEL_H - 2;
        // The jackpot's frame is lit.
        cv.put(x, y, rim || x === 10 || x === 20 ? INK : frame ? (f === 3 ? M.amarillo[(x + y) % 2]! : M.rojo[y === 1 ? 1 : 3]!) : y === 2 ? M.esmalte[3]! : M.esmalte[0]!);
      }
    }
    for (let i = 0; i < 3; i++) {
      const x0 = 2 + i * 10 - (i === 2 ? 0 : 0);
      if (!stop) {
        for (let y = 3; y < REEL_H - 2; y++) for (let x = 0; x < 7; x++) if ((y * 2 + x + i * 3) % 5 < 2) cv.put(x0 + x, y, (y + i) % 3 ? M.rojo[1]! : SHINE);
        continue;
      }
      SYMBOLS[stop[i]!]!.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && cv.put(x0 + x, 3 + y, cols[ch]!)));
    }
    return cv;
  });
}
