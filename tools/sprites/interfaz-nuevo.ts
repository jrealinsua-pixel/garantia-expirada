// M14c (a11a): the HUD's icons in the new style (docs/ESTILO_ARTE.md, «La interfaz»), and the
// same things lying on the floor: hearts, warranties, special hearts, coupons and tickets. The
// hearts are spare parts of red plastic in a steel socket; an empty one is the socket.
import { Canvas } from '../../src/art/canvas.ts';
import { SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { pixels } from './armas-nuevo.ts';

type Key = Parameters<typeof pixels>[4];

/** Size of a heart of the HUD (outline included); neighbours share their outline column. */
export const HEART_W = 11;
export const HEART_H = 10;

const tones = (m: Material): Key => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((t) => [String(t), [m, t] as const]));

/** Frames side by side, each painted on a Paint of `w` × `h` and outlined. */
function sheet(w: number, h: number, frames: number, draw: (p: Paint, k: number) => void): Canvas {
  const out = new Canvas(w * frames, h);
  for (let k = 0; k < frames; k++) {
    const p = new Paint(w, h);
    draw(p, k);
    out.blit(p.outline(), k * w, 0);
  }
  return out;
}

/** The heart's volume: light on the left lobe, shade down the right side. */
const HEART = [
  '.11...22.',
  '1*12.1223',
  '1*1222223',
  '112222233',
  '.1222233.',
  '..22334..',
  '...334...',
  '....4....',
];
/** The empty socket: the light comes in from the top left, so there it is in shadow. */
const SOCKET = [
  '.ee...ee.',
  'effe.effd',
  'effffffed',
  'effffffed',
  '.effffed.',
  '..effed..',
  '...edd...',
  '....d....',
];
const SOCKET_KEY: Key = { d: ['acero', 4], e: ['goma', 3], f: ['goma', 4] };

const leftHalf = (rows: readonly string[], to: number): string[] => rows.map((r) => [...r].map((c, i) => (i < to ? c : '.')).join(''));

/** Hearts of the HUD: whole, half (cracked: the right side shows the socket) and empty. */
export function makeHearts(): Canvas {
  return sheet(HEART_W, HEART_H, 3, (p, k) => {
    if (k > 0) pixels(p, 1, 1, SOCKET, SOCKET_KEY);
    if (k === 0) pixels(p, 1, 1, HEART, tones('rojo'));
    if (k === 1) {
      // The break is a zigzag, with the dark of the plastic along it.
      const edge = [4, 4, 5, 4, 5, 5, 4, 4];
      pixels(p, 1, 1, HEART.map((r, j) => [...r].map((c, i) => (i >= edge[j]! ? '.' : i === edge[j]! - 1 && c !== '.' ? '4' : c)).join('')), tones('rojo'));
    }
  });
}

const PAPER: Key = { '1': ['crema', 0], '2': ['crema', 1], '3': ['crema', 2], '4': ['crema', 3], s: ['azul', 3], S: ['azul', 2], r: ['rojo', 2], l: ['crema', 4] };
/** A heart cut out of a warranty slip: cream paper, a folded corner, a blue tick («válida») and small print. */
const SLIP = [
  '.11...24.',
  '1111.1344',
  '111111s33',
  '1s111S223',
  '.1s1S123.',
  '..1s123..',
  '...123...',
  '....3....',
];

/** Garantías Provisionales in the HUD: whole, and torn in half. */
export function makeShieldHearts(): Canvas {
  return sheet(HEART_W, HEART_H, 2, (p, k) => {
    const torn = [4, 5, 4, 5, 4, 5, 4, 5];
    pixels(p, 1, 1, k === 0 ? SLIP : SLIP.map((r, j) => leftHalf([r], torn[j]!)[0]!), PAPER);
  });
}

/** The racing stripe of the Modo Turbo, across a heart whose drawing starts at (x0, y0). */
function stripe(p: Paint, x0: number, y0: number, bright: boolean): void {
  for (let i = 0; i < 9; i++) {
    // Slanted, so it looks in a hurry even standing still.
    for (const [dy, t] of [[0, bright ? 0 : 1], [1, 2]] as const) {
      const y = y0 + 3 - Math.floor(i / 4) + 1 + dy;
      if (p.filled(x0 + i, y)) p.px(x0 + i, y, 'amarillo', i > 6 ? t + 1 : t);
    }
  }
}

export function makeTurboHud(): Canvas {
  return sheet(HEART_W, HEART_H, 2, (p, k) => {
    pixels(p, 1, 1, HEART, tones('rojo'));
    stripe(p, 1, 1, k === 0);
  });
}

/** High voltage: one pixel wide and brown, so the heart stays whole (dark and wide it looked broken). */
const BOLT = [[6, 1], [5, 2], [4, 3], [5, 3], [6, 3], [5, 4], [4, 5]] as const;

export function makeSurgeHud(): Canvas {
  return sheet(HEART_W, HEART_H, 2, (p, k) => {
    pixels(p, 1, 1, k === 0 ? HEART : leftHalf(HEART, 5), tones('amarillo'));
    for (const [x, y] of BOLT) if (p.filled(x + 1, y + 1)) p.px(x + 1, y + 1, 'quemada', 3);
  });
}

// --- On the floor -------------------------------------------------------------------------------

const FLOOR_W = 13;
const FLOOR_H = 12;

/** A spare heart on the floor: the HUD's, with its «original part» tag on a string. 2 frames. */
export function makeSpareHeart(): Canvas {
  return sheet(FLOOR_W, FLOOR_H, 2, (p, k) => {
    pixels(p, 1, 2, HEART, tones('rojo'));
    if (k === 1) for (const [x, y] of [[3, 3], [3, 4], [2, 5]] as const) p.raw(x, y, SHINE);
    pixels(p, 8, 1, ['t...', '.t..', '.123', '.1r3', '.223'], { ...PAPER, t: ['haya', 2] });
  });
}

/** A Garantía Provisional on the floor: the slip, its stamp and the red validity strip. 2 frames. */
export function makeShieldPickup(): Canvas {
  return sheet(FLOOR_W, FLOOR_H, 2, (p, k) => {
    pixels(p, 2, 2, SLIP, PAPER);
    p.px(6, 7, 'rojo', 2);
    p.px(7, 7, 'rojo', 2);
    p.px(8, 7, 'rojo', 3);
    if (k === 1) for (const [x, y] of [[3, 3], [4, 3], [2, 4]] as const) p.raw(x, y, SHINE);
  });
}

/** The Corazón Modo Turbo on the floor, with the exhaust flame behind. 2 frames. */
export function makeTurboHeart(): Canvas {
  return sheet(FLOOR_W, FLOOR_H, 2, (p, k) => {
    pixels(p, 3, 1, HEART, tones('rojo'));
    stripe(p, 3, 1, k === 0);
    pixels(p, 1, 4, k === 0 ? ['.y', 'ow', '.y'] : ['oy', 'yw', 'oy'], { o: ['rojo', 1], y: ['amarillo', 1], w: ['amarillo', 0] });
  });
}

/** The Corazón de Sobretensión on the floor; in the second frame, sparks jump off it. */
export function makeSurgeHeart(): Canvas {
  return sheet(FLOOR_W, FLOOR_H, 2, (p, k) => {
    pixels(p, 2, 2, HEART, tones('amarillo'));
    for (const [x, y] of BOLT) p.px(x + 2, y + 2, 'quemada', 3);
    if (k === 1) {
      for (const [x, y, t] of [[1, 1, 1], [11, 1, 0], [11, 9, 1], [1, 9, 2], [2, 10, 1]] as const) p.px(x, y, 'cian', t);
      p.raw(3, 4, SHINE);
    }
  });
}

/** A discount coupon, 12 × 9: yellow card with a stub, its perforation and a red «%». 2 frames. */
export function makeCoupon(): Canvas {
  return sheet(12, 9, 2, (p, k) => {
    pixels(p, 1, 1, [
      '001o111112',
      '1121r11r12',
      '1121111r12',
      '.12o11r12.',
      '.1211r112.',
      '1121r11r22',
      '2233222223',
    ].map((r) => r.replace('o', '3')), { ...tones('amarillo'), r: ['rojo', 3] });
    if (k === 1) for (const [x, y] of [[1, 1], [2, 1], [5, 1], [5, 2], [4, 3]] as const) p.raw(x, y, SHINE);
  });
}

/** A purchase ticket, 9 × 11: curled till paper with its lines, the total in red and a torn foot. */
export function makeTicket(): Canvas {
  return sheet(9, 11, 2, (p, k) => {
    pixels(p, 1, 1, [
      '1111123',
      '1llll23',
      '1111123',
      '1lll123',
      '1111123',
      '1ll1123',
      '1111123',
      '1rrrr23',
      '1.12.2.',
    ], PAPER);
    if (k === 1) for (const [x, y] of [[6, 1], [7, 1], [7, 2], [7, 3]] as const) p.raw(x, y, SHINE);
  });
}

/** Ammo pip, 4 × 6: a little fuse, live (glowing wire between brass caps) and blown. */
export function makeAmmoPip(): Canvas {
  return sheet(4, 6, 2, (p, k) => {
    if (k === 0) pixels(p, 1, 1, ['01', '0y', '1y', '23'], { ...tones('amarillo'), y: ['amarillo', 1] });
    else pixels(p, 1, 1, ['ab', 'cc', 'cc', 'bb'], { a: ['acero', 4], b: ['acero', 5], c: ['goma', 4] });
  });
}

/** The active item's slot, 20 × 20: a steel bezel with a screw in each corner round a dark well. */
export function makeSlot(): Canvas {
  return sheet(20, 20, 1, (p) => {
    for (let y = 1; y < 19; y++) {
      for (let x = 1; x < 19; x++) {
        const d = Math.min(x - 1, y - 1, 18 - x, 18 - y);
        const lit = x + y < 19;
        if (d === 0) p.px(x, y, 'acero', lit ? 2 : 4);
        else if (d === 1) p.px(x, y, 'acero', lit ? 5 : 3);
        else p.px(x, y, 'pantalla', y < 5 && d === 2 ? 5 : 4);
      }
    }
    for (const [x, y] of [[1, 1], [17, 1], [1, 17], [17, 17]] as const) {
      p.px(x, y, 'acero', 1);
      p.px(x + 1, y, 'acero', 3);
      p.px(x, y + 1, 'acero', 3);
      p.px(x + 1, y + 1, 'acero', 5);
    }
  });
}
