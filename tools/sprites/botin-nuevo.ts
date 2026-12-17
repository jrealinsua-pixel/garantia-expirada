// M14c (a9b): what you walk up to on purpose, in the new style (docs/ESTILO_ARTE.md, «Los trastos
// que se usan»): the two returns safes, the shop's display stand, the sale mannequin of the test
// room, the story documents and the scratch cards.
import { Canvas } from '../../src/art/canvas.ts';
import { SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { pixels } from './armas-nuevo.ts';
import { block } from './props-nuevo.ts';

export const CHEST_W = 26;
export const CHEST_H = 31;
export const STAND_W = 26;
export const STAND_H = 18;

type Key = Record<string, readonly [Material, number]>;
const KEY: Key = {
  A: ['acero', 0], B: ['acero', 1], C: ['acero', 2], D: ['acero', 3], E: ['acero', 4], F: ['acero', 5], G: ['acero', 6],
  d: ['goma', 3], e: ['goma', 4], k: ['goma', 5],
  w: ['abs', 0], v: ['abs', 1], u: ['abs', 2], t: ['abs', 3],
  y: ['amarillo', 1], Y: ['amarillo', 2], z: ['amarillo', 3], x: ['amarillo', 0],
  r: ['rojo', 1], R: ['rojo', 2], q: ['rojo', 3], Q: ['rojo', 4],
  g: ['verde', 0], h: ['verde', 1], H: ['verde', 3],
  l: ['laton', 0], m: ['laton', 1], n: ['laton', 2], o: ['laton', 3],
  i: ['azul', 1], I: ['azul', 2], J: ['azul', 3], K: ['azul', 4],
};
const art = (p: Paint, x: number, y: number, rows: readonly string[], more: Key = {}): void => pixels(p, x, y, rows, { ...KEY, ...more });

/**
 * Caja Fuerte de Devoluciones, 2 frames: shut (the dial, the slot for the ticket with a red light
 * and the label in small print) and open (the lid up, what it keeps glowing gold, the light green).
 * `premium`, the rare one (nota del humano del 2026-10-30): violet lacquer, gold fittings and a
 * crown it gave itself. Violet and not wine red as before: red is what blows up.
 */
export function makeChestSheet(premium = false): Canvas {
  const body: Material = premium ? 'violeta' : 'acero';
  const trim: Material = premium ? 'laton' : 'acero';
  const f = 3;
  const sheet = new Canvas(CHEST_W * 2, CHEST_H);
  for (const open of [false, true]) {
    const p = new Paint(CHEST_W, CHEST_H);
    if (open) {
      // The lid, standing up at the back: its inside, with the notice nobody read in time.
      p.rect(2, 2, 22, 10, body, f + 1);
      p.rect(2, 2, 22, 1, body, 1);
      p.rect(2, 3, 1, 9, body, 2);
      p.rect(23, 3, 1, 9, body, f + 2);
      p.rect(4, 4, 18, 7, body, f + 2);
      art(p, 8, 5, ['wwwwwwwwwu', 'wDDDDwDDwu', 'wwwwwwwwwu', 'uuuuuuuuuu'], {});
    }
    block(p, 1, 11, 24, 7, 12, body, f, f - 1);
    if (open) {
      // Inside: dark at the rim, and the light of what is in it.
      p.rect(3, 12, 20, 5, body, 6);
      art(p, 3, 12, ['....o..nmmn..o......', '..o.nmnmllmnmno.n...', '.onmmllmxxlmllmnmno.', 'nmllxxllxxxllxxllmmn', 'mlxxxlxxxxxxxlxxxllm']);
      p.raw(12, 14, SHINE);
      p.raw(13, 15, SHINE);
    } else {
      // The lid's seam and its handle.
      p.rect(2, 12, 22, 1, body, f - 2);
      p.rect(3, 16, 20, 1, body, f + 1);
      art(p, 9, 13, premium ? ['lmmmmmmn', 'm......n'] : ['ABBBBCCD', 'D......E']);
      if (premium) art(p, 10, 8, ['l.ll.l', 'mlmmln', 'nnnnnn'], {});
    }
    // Reinforced corners, bolted.
    for (const x of [1, 22]) {
      p.rect(x, 19, 3, 11, trim, premium ? 1 : 2);
      p.rect(x + 2, 19, 1, 11, trim, premium ? 2 : 4);
      for (const y of [20, 27]) p.px(x + 1, y, trim, premium ? 3 : 5);
    }
    // The dial.
    art(p, 5, 20, premium ? ['.lmm.', 'lmnmn', 'mnQnm', 'mmnno', '.noo.'] : ['.ABB.', 'ABDBC', 'BDrDD', 'CBDDE', '.DEE.']);
    // The ticket slot, a stub sticking out, and its light.
    art(p, 11, 20, ['kkkkkkk', 'ewwwwwe', '.wyywu.']);
    art(p, 19, 20, open ? ['gh', 'hH'] : ['rR', 'Rq']);
    // «Devoluciones»: two lines of small print and the stripe.
    art(p, 11, 24, premium ? ['xyyyyyyyY', 'yzzzzyzzY', 'qqqqqqqqq'] : ['wwwwwwwwu', 'wDDDDwDDu', 'RRRRRRRRq']);
    // The strip along the foot.
    for (let x = 4; x < 22; x++) {
      if (premium) p.px(x, 28, 'laton', x % 3 === 0 ? 0 : x % 3 === 1 ? 1 : 2);
      else p.px(x, 28, (x >> 1) % 2 ? 'goma' : 'amarillo', (x >> 1) % 2 ? 5 : 2);
    }
    if (!premium) art(p, 5, 26, ['o.', 'Oo'], { o: ['oxido', 1], O: ['oxido', 2] });
    sheet.blit(p.outline(), open ? CHEST_W : 0, 0);
  }
  return sheet;
}

/** The shop's stand (one under each shelf slot): a steel plinth with a lit top and the «oferta» strip that has never come down. */
export function makeStand(): Canvas {
  const p = new Paint(STAND_W, STAND_H);
  block(p, 1, 1, 24, 7, 7, 'acero', 4, 3);
  // The glass top, and the halo of its lamp.
  p.rect(3, 2, 20, 5, 'acero', 2);
  art(p, 6, 3, ['..1111111111..', '.111111111111.', '..1111111111..'], { 1: ['acero', 1] });
  art(p, 1, 10, ['RrrrrrrrrrrrrrrrrrrrrrRq', 'RwrrwRwrrwRwrrwRwrrwRrRq', 'RRRwRRRRwRRRRwRRRRwRRRRq', 'RwRRwRwRRwRwRRwRwRRwRRqq', 'qqqqqqqqqqqqqqqqqqqqqqqQ']);
  return p.outline();
}

/**
 * Maniquí de Rebajas, 32 × 40, the target of the test room: a vinyl head with a wig that slipped, a
 * moustache drawn in biro, last season's T-shirt with a target on it and its price on a string.
 */
export function makeMannequin(): Canvas {
  const p = new Paint(32, 40);
  // Base and pole.
  art(p, 8, 35, ['..BBBBBBBBBBCC..', 'BCCCCCCCCCCCCDDE', 'DDDDDDDDDDDEEEEF']);
  p.rect(14, 29, 1, 7, 'acero', 1);
  p.rect(15, 29, 1, 7, 'acero', 2);
  p.rect(16, 29, 1, 7, 'acero', 4);
  // Torso: the T-shirt, its target.
  art(p, 7, 18, [
    '.....rrrrrrrr.....',
    '..rrrrrrrrrrRRRR..',
    '.rrrRRRRRRRRRRRqq.',
    'rrrRRwwwwwwwRRRqqq',
    'rRqRRwRRRRRwRRqqqQ',
    '.q.RRwRwwwRwRRq.Q.',
    '...RRwRwrwRwRRq...',
    '...RRwRwwwRwRRq...',
    '...RRwRRRRRwRRq...',
    '...RRwwwwwwwRqq...',
    '...RRRRRRRRRRqq...',
    '....qqqqqqqqQQ....',
  ]);
  // Hands, stuck on the wrong way round.
  for (const x of [8.5, 23.5]) p.ellipsoid(x, 25.5, 2.4, 2.4, 'vinilo', { dither: 0 });
  // Neck and head.
  p.rect(14, 16, 5, 3, 'vinilo', 4);
  p.ellipsoid(16, 9.5, 8, 8.2, 'vinilo', { dither: 0, bias: 0.24 });
  // The wig, a little to one side.
  art(p, 6, 0, [
    '.....1111111......',
    '...11222222222....',
    '..1222222222223...',
    '.12222233222233...',
    '.122223....22233..',
    '.12223.......23...',
    '.1223.............',
    '.1233.............',
    '..233.............',
    '...3..............',
  ], { 1: ['teca', 2], 2: ['teca', 3], 3: ['teca', 5] });
  // Half-shut eyes that have seen three sales come and go.
  art(p, 14, 8, ['4444.444', 'ww5..w55'], { 4: ['vinilo', 4], 5: ['goma', 5] });
  p.px(19, 11, 'vinilo', 3);
  p.px(19, 12, 'vinilo', 4);
  // The moustache in biro, and the mouth.
  art(p, 14, 13, ['J.JJ.JJ.J', '.JJ.J.JJ.'], {});
  p.rect(16, 15, 4, 1, 'vinilo', 5);
  // The price, reduced twice.
  art(p, 3, 12, ['..k', '.k.', 'www', 'wrR', 'wRr', 'uuu'], {});
  return p.outline();
}

/**
 * A story document on the floor of a secret room, 16 × 15: a manila folder with a sheet sticking
 * out, its clip and the red stamp of what nobody was supposed to read.
 */
export function makeDocument(): Canvas {
  const p = new Paint(16, 15);
  art(p, 1, 1, [
    '...wwwwwwwwv..',
    '...wDDDDwwBu..',
    '1111wwwwwwBu..',
    '12222DDDDwDBu.',
    '1222222222222.',
    '11111111111112',
    '12222222222223',
    '12RRRRRR222223',
    '12RwRwwR222223',
    '12RRRRRR222223',
    '12222222222233',
    '23333333333334',
  ], { 1: ['carton', 0], 2: ['carton', 1], 3: ['carton', 2], 4: ['carton', 3] });
  return p.outline();
}

/** A scratch card of the Sorteo de Fidelización, 13 × 15: the star, three silver panels (one scratched, almost) and the red line of small print. */
export function makeScratch(): Canvas {
  const p = new Paint(13, 15);
  art(p, 1, 1, [
    'iiiiixiiiiI',
    'IIIIxyxIIIJ',
    'IIxyyyyYIIJ',
    'IIIIyYyIIJJ',
    'JJJJJJJJJJK',
    'wwwwwwwwwwv',
    'wABvyyvABwu',
    'wBCvyYvBCwu',
    'wCDvYBvCDwu',
    'wwwwwwwwwwu',
    'wRRRRRRRRwu',
    'wwRRRRRRwwu',
    'vuuuuuuuuut',
  ]);
  return p.outline();
}
