// M14c (a9c): the machines of the store in the new style: the self-checkout that runs the shop (and the
// Oficina de Financiación) and the two lifts: the goods lift that
// comes up where a boss fell and the Servicio Técnico's, which goes the other way.
import { Canvas } from '../../src/art/canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { box34 } from './planta3-nuevo.ts';

const M = MATERIALS;

function strip(frames: Canvas[]): Canvas {
  const out = new Canvas(frames[0]!.w * frames.length, frames[0]!.h);
  frames.forEach((f, i) => out.blit(f, i * f.w, 0));
  return out;
}

// ---------------------------------------------------------------------------------------------
// La Caja de Autocobro. Its face is the screen. The «call an assistant» lamp has never called anyone;
// the receipt reaches the floor; on the bagging shelf, a bag with «gracias por su trabajo».

export const CHECKOUT_W = 40;
export const CHECKOUT_H = 46;
/** Its three frames: idle with the smile it came with, talking, and refusing (the screen gone red). */
export const CHECKOUT_FRAMES = { idle: 0, talk: 1, refuse: 2 } as const;

function selfCheckout(k: 0 | 1 | 2): Canvas {
  const p = new Paint(CHECKOUT_W, CHECKOUT_H);
  const no = k === 2;
  // The lamp on its pole.
  p.rect(33, 7, 1, 20, 'acero', 2);
  p.rect(34, 7, 1, 20, 'acero', 4);
  p.rect(32, 3, 4, 4, no ? 'rojo' : 'granate', no ? 1 : 4);
  p.rect(32, 3, 4, 1, no ? 'rojo' : 'granate', no ? 0 : 3);
  p.rect(35, 4, 1, 3, no ? 'rojo' : 'granate', no ? 3 : 5);
  p.rect(32, 2, 4, 1, 'goma', 2);
  // The body: off-white plastic, a blue store band, a dark plinth.
  const { fx } = box34(p, 3, 25, 23, 18, 6, 'abs', { top: [0, 1], side: [4, 3], front: [0, 1, 2] });
  // The scanner glass on top, with its red line.
  p.rect(11, 20, 16, 3, 'pantalla', 4);
  p.rect(11, 20, 16, 1, 'pantalla', 2);
  p.rect(12, 21, 14, 1, 'rojo', no ? 1 : 2);
  p.rect(fx, 26, 23, 3, 'azul', 3);
  p.rect(fx, 26, 23, 1, 'azul', 2);
  p.rect(fx, 28, 23, 1, 'azul', 4);
  for (let i = 0; i < 6; i++) p.rect(3 + i, 21 + i, 1, 3, 'azul', 5);
  p.rect(fx, 41, 23, 2, 'goma', 3);
  for (let i = 0; i < 6; i++) p.rect(3 + i, 35 + i, 1, 2, 'goma', 5);
  // The card slot with its light, and the coupon slot.
  p.rect(fx + 2, 31, 8, 3, 'goma', 4);
  p.rect(fx + 3, 32, 6, 1, 'goma', 5);
  p.rect(fx + 2, 31, 8, 1, 'goma', 2);
  p.px(fx + 11, 32, no ? 'rojo' : 'verde', 1);
  p.rect(fx + 14, 31, 7, 4, 'amarillo', 2);
  p.rect(fx + 14, 31, 7, 1, 'amarillo', 1);
  p.rect(fx + 15, 33, 5, 1, 'goma', 5);
  // «−0 %» on its side, and the scuff of the trolleys.
  p.rect(4, 28, 3, 5, 'amarillo', 2);
  p.px(4, 29, 'rojo', 3);
  p.px(5, 30, 'rojo', 3);
  p.px(6, 31, 'rojo', 3);
  p.px(fx + 20, 38, 'abs', 3);
  p.px(fx + 21, 37, 'abs', 3);
  // The printer, and its receipt down to the floor and beyond.
  p.rect(fx + 2, 36, 10, 2, 'goma', 4);
  p.rect(fx + 3, 37, 8, 1, 'goma', 5);
  p.rect(fx + 4, 38, 6, 6, 'crema', 0);
  p.rect(fx + 9, 38, 1, 6, 'crema', 2);
  for (const y of [39, 41]) p.rect(fx + 5, y, 3, 1, 'goma', 0);
  p.rect(fx + 3, 43, 10, 2, 'crema', 1);
  p.rect(fx + 3, 43, 10, 1, 'crema', 0);
  p.px(fx + 13, 43, 'crema', 2);
  // The bagging shelf and the bag.
  p.rect(32, 33, 6, 1, 'acero', 1);
  p.rect(32, 34, 6, 1, 'acero', 4);
  p.rect(33, 28, 4, 5, 'crema', 0);
  p.rect(36, 28, 1, 5, 'crema', 2);
  p.px(33, 27, 'crema', 1);
  p.px(36, 27, 'crema', 2);
  p.rect(34, 30, 2, 1, 'granate', 2);
  // The screen on its neck.
  p.rect(17, 16, 6, 4, 'goma', 3);
  p.rect(17, 16, 2, 4, 'goma', 2);
  const s = box34(p, 5, 4, 22, 14, 3, 'goma', { top: [0, 1], side: [4, 3], front: [1, 2, 3] });
  const sx = s.fx + 2;
  const glass: Material = no ? 'rojo' : 'pantalla';
  p.rect(sx, 6, 18, 10, glass, no ? 4 : 5);
  p.rect(sx, 6, 18, 2, glass, no ? 4 : 4);
  const lit = (x: number, y: number, w: number, h: number, t = 1): void => p.rect(sx + x, 6 + y, w, h, no ? 'rojo' : 'verde', no ? Math.max(0, t - 1) : t);
  if (no) {
    // «Artículo inesperado»: two crosses and a flat line.
    for (const x of [3, 12]) for (const [i, j] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] as const) lit(x + i, 2 + j, 1, 1);
    lit(5, 7, 8, 1);
  } else {
    for (const x of [4, 12]) {
      lit(x, 2, 2, 3);
      lit(x, 2, 2, 1, 0);
    }
    if (k === 0) {
      lit(4, 6, 1, 1);
      lit(13, 6, 1, 1);
      lit(5, 7, 8, 1);
    } else {
      lit(6, 6, 6, 3);
      lit(7, 7, 4, 1, 4);
    }
  }
  // The glare of the ceiling, and the corner somebody punched.
  for (let i = 0; i < 4; i++) p.raw(sx + 1 + i, 10 - i, i === 1 ? SHINE : mix(M.pantalla[1]!, SHINE, 0.2));
  for (const [i, j] of [[16, 9], [15, 8], [17, 7], [16, 7]] as const) p.px(sx + i, 6 + j, 'goma', 0);
  return p.outline();
}

export const makeSelfCheckoutNuevo = (): Canvas => strip([selfCheckout(0), selfCheckout(1), selfCheckout(2)]);

// ---------------------------------------------------------------------------------------------
// The lifts. Both share the plate: chequered steel 40 px wide seen from three quarters, a hazard edge,
// its front in shade and the arrow painted on it. Frame 0, coming up (arrow off); frame 1, ready.

export const LIFT_W = 44;
export const LIFT_H = 34;
export const SERVICE_LIFT_H = 44;
const PLATE = { x: 2, w: 40, h: 20 } as const;

const DOWN = ['..##..', '..##..', '..##..', '..##..', '######', '.####.', '..##..'];
const UP = [...DOWN].reverse();

function plate(p: Paint, y0: number, edge: readonly [Material, number], alt: readonly [Material, number], arrow: readonly string[], ready: boolean): void {
  const { x: x0, w, h } = PLATE;
  // The front: the lip of the plate and the rails it runs on.
  p.rect(x0, y0 + h, w, 3, 'acero', 5);
  p.rect(x0, y0 + h, w, 1, 'acero', 3);
  for (const x of [x0 + 5, x0 + w - 8]) p.rect(x, y0 + h + 1, 3, 2, 'acero', 6);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const rim = Math.min(x, w - 1 - x, y, h - 1 - y);
      if (rim < 4) {
        const [m, t] = (x + y) % 10 < 5 ? edge : alt;
        // Lit on the top and left edges, darker on the other two.
        const lit = rim === 0 && (y === 0 || x === 0) ? -1 : rim === 3 || (rim === 0 && (y === h - 1 || x === w - 1)) ? 1 : 0;
        p.px(x0 + x, y0 + y, m, Math.max(0, t + lit));
      } else p.px(x0 + x, y0 + y, 'acero', 4);
    }
  }
  // The treads: short bars leaning one way and the other.
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 10; i++) {
      const x = x0 + 5 + i * 3 + (j % 2);
      const y = y0 + 5 + j * 3;
      const lean = (i + j) % 2;
      p.px(x + lean, y, 'acero', 2);
      p.px(x + 1 - lean, y + 1, 'acero', 3);
    }
  }
  p.rect(x0 + 4, y0 + 4, w - 8, 1, 'acero', 5);
  p.rect(x0 + 4, y0 + 4, 1, h - 8, 'acero', 5);
  p.rect(x0 + 4, y0 + h - 5, w - 8, 1, 'acero', 2);
  // Where the paint has come off.
  for (const [x, y] of [[7, 0], [8, 0], [8, 1], [26, h - 1], [27, h - 2], [w - 1, 9], [w - 2, 9], [0, 14], [1, 15]] as const) p.px(x0 + x, y0 + y, 'acero', 3);
  // The arrow on a clean plate.
  p.rect(x0 + 14, y0 + 5, 12, 10, 'acero', 5);
  arrow.forEach((r, j) =>
    [...r].forEach((c, i) => {
      if (c === '#') p.px(x0 + 17 + i, y0 + 7 + j, ready ? 'amarillo' : 'mostaza', ready ? (j < 2 ? 0 : 1) : 4);
    }),
  );
  // Bolts in the corners.
  for (const [x, y] of [[5, 5], [w - 7, 5], [5, h - 7], [w - 7, h - 7]] as const) {
    p.px(x0 + x, y0 + y, 'acero', 0);
    p.px(x0 + x + 1, y0 + y + 1, 'acero', 6);
  }
}

/** 44 × 34 a frame; the plate from y 10, so its centre is at y 20 (the origin GameScene.raiseLift uses). */
export function makeGoodsLiftNuevo(): Canvas {
  const frame = (ready: boolean): Canvas => {
    const p = new Paint(LIFT_W, LIFT_H);
    plate(p, 10, ['mostaza', 2], ['goma', 4], DOWN, ready);
    // The control post on the back left corner: pilot light, and the only button, the one that goes down.
    p.rect(6, 9, 2, 5, 'acero', 2);
    p.rect(8, 9, 1, 5, 'acero', 4);
    p.rect(3, 1, 9, 9, 'mostaza', 2);
    p.rect(3, 1, 9, 1, 'mostaza', 0);
    p.rect(3, 1, 1, 9, 'mostaza', 1);
    p.rect(11, 2, 1, 8, 'mostaza', 4);
    p.rect(4, 9, 8, 1, 'mostaza', 4);
    p.rect(5, 3, 5, 2, ready ? 'verde' : 'rojo', ready ? 1 : 2);
    p.px(5, 3, ready ? 'verde' : 'rojo', 0);
    p.rect(6, 6, 3, 2, 'goma', 4);
    p.px(7, 7, 'crema', 0);
    return p.outline();
  };
  return strip([frame(false), frame(true)]);
}

/** 44 × 44 a frame; the plate 10 px lower (its centre at y 30), with the window's sign behind it. */
export function makeServiceLiftNuevo(): Canvas {
  const frame = (ready: boolean): Canvas => {
    const p = new Paint(LIFT_W, SERVICE_LIFT_H);
    // The sign's poles; the plate covers their feet.
    for (const x of [8, 34]) {
      p.rect(x, 11, 1, 11, 'acero', 2);
      p.rect(x + 1, 11, 1, 11, 'acero', 4);
    }
    plate(p, 20, ready ? ['verde', 2] : ['maquinaria', 4], ['crema', 1], UP, ready);
    // The board: the header of every official notice, three lines of small print and one box to tick.
    p.rect(4, 1, 36, 12, 'crema', 0);
    p.rect(39, 1, 1, 12, 'crema', 2);
    p.rect(4, 12, 36, 1, 'crema', 3);
    p.rect(4, 1, 36, 4, 'granate', 2);
    p.rect(4, 1, 36, 1, 'granate', 1);
    p.rect(4, 4, 36, 1, 'granate', 4);
    for (const [x, w] of [[7, 5], [13, 3], [17, 7], [25, 4]] as const) p.rect(x, 2, w, 1, 'crema', 0);
    for (const [y, w] of [[6, 20], [8, 16], [10, 22]] as const) p.rect(7, y, w, 1, 'goma', 1);
    p.rect(32, 6, 5, 5, 'goma', 2);
    p.rect(33, 7, 3, 3, ready ? 'verde' : 'crema', ready ? 2 : 0);
    if (ready) p.px(34, 8, 'verde', 0);
    // The pilot light on the right pole.
    p.rect(32, 15, 5, 4, 'goma', 4);
    p.rect(33, 16, 3, 2, ready ? 'verde' : 'rojo', ready ? 1 : 2);
    p.px(33, 16, ready ? 'verde' : 'rojo', 0);
    const out = p.outline();
    // The outline between the board and its poles' shadow side.
    out.rect(5, 13, 35, 1, INK);
    return out;
  };
  return strip([frame(false), frame(true)]);
}
