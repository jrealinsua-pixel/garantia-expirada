// M14c (a9c): the Mostrador de Devoluciones (the hub between runs) in the new style: the counter and
// the Caja, the queue posts and their tape, the ticket machine, the filing cabinet, the Chatarrero,
// and what hangs on the back wall (the board and its faces, the phone, the «Cita previa» notice, the
// strip curtain and its sign) and the conveyor. Props stand on their bottom-centre (src/data/props.ts);
// the geometry shared with the game is in src/art/hub.ts.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLYPHS } from '../../src/art/font.ts';
import { INK, MATERIALS, SHINE, mix, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import {
  BOARD_CARDS, BOARD_H, BOARD_W, CITA_BOXES, CITA_H, CITA_STAMP, CITA_W, FACE_H, FACE_W, TAPE_Y, WALL_BOARD_Y, WALL_CITA_Y, WALL_PHONE_Y, WALL_SIGN_Y,
} from '../../src/art/hub.ts';
import { box34 } from './planta3-nuevo.ts';

const M = MATERIALS;

/** Writes `s` with «Letra Pequeña» glyphs, no outline: y is the top of the accent rows. */
export function word(cv: Canvas, x: number, y: number, s: string, c: RGBA): void {
  let cx = x;
  for (const ch of s.toLocaleUpperCase('es-ES')) {
    if (ch === ' ') {
      cx += 3;
      continue;
    }
    const g = GLYPHS.get(ch);
    if (!g) continue;
    g.rows.forEach((row, ry) => [...row].forEach((p, rx) => p === '#' && cv.put(cx + rx, y + ry, c)));
    cx += g.w + 1;
  }
}

/** Rows of letters as pixels: `key` says the material and the tone of each ('.' is nothing). */
export function rows(p: Paint, x: number, y: number, art: readonly string[], key: Readonly<Record<string, readonly [Material, number]>>): void {
  art.forEach((row, j) => [...row].forEach((ch, i) => key[ch] && p.px(x + i, y + j, key[ch]![0], key[ch]![1])));
}

/** A wheel seen from the side: tyre, rim and hub. */
function wheel(p: Paint, cx: number, cy: number): void {
  rows(p, cx - 2, cy - 2, ['.ab..', 'abccb', 'bcdcb', 'bccbe', '.bee.'], { a: ['goma', 1], b: ['goma', 3], c: ['acero', 4], d: ['acero', 1], e: ['goma', 5] });
}

function strip(frames: Canvas[]): Canvas {
  const out = new Canvas(frames[0]!.w * frames.length, frames[0]!.h);
  frames.forEach((f, i) => out.blit(f, i * f.w, 0));
  return out;
}

// ---------------------------------------------------------------------------------------------
// The counter: a laminate top with a metal lip, the store's wine band and grey panels. On it, what is
// left of the customer service: the chain of a pen somebody took, and a bell that nobody answers.

export const COUNTER_W = 24;
export const COUNTER_H = 36;
/** First row of the counter's top: what is above it is what stands on it. */
const TOP_Y = 10;

function counter(end: 'left' | 'middle' | 'right'): Paint {
  const p = new Paint(COUNTER_W, COUNTER_H);
  const x0 = end === 'left' ? 1 : 0;
  const x1 = end === 'right' ? 22 : 23;
  const w = x1 - x0 + 1;
  const y = TOP_Y;
  p.rect(x0, y, w, 7, 'crema', 2);
  p.rect(x0, y, w, 1, 'crema', 0);
  p.rect(x0, y + 1, w, 1, 'crema', 1);
  p.rect(x0, y + 6, w, 1, 'crema', 3);
  // The metal lip, rubbed shiny in the middle by forty years of elbows.
  p.rect(x0, y + 7, w, 2, 'acero', 2);
  p.rect(x0, y + 8, w, 1, 'acero', 4);
  for (let x = x0; x <= x1; x++) if ((x * 5) % 11 < 5) p.px(x, y + 7, 'acero', 1);
  // The band, and the panels under it: each with its bevel.
  p.rect(x0, y + 9, w, 3, 'granate', 2);
  p.rect(x0, y + 9, w, 1, 'granate', 4);
  p.rect(x0, y + 11, w, 1, 'granate', 3);
  p.rect(x0, y + 12, w, 10, 'acero', 4);
  for (const x of [0, 12]) {
    p.rect(Math.max(x, x0) + 1, y + 13, Math.min(x + 11, x1) - Math.max(x, x0), 8, 'acero', 3);
    p.rect(Math.max(x, x0) + 1, y + 13, Math.min(x + 11, x1) - Math.max(x, x0), 1, 'acero', 2);
    p.rect(Math.min(x + 11, x1), y + 13, 1, 9, 'acero', 5);
  }
  p.rect(x0, y + 12, w, 1, 'acero', 5);
  // The kick plate, with the scuffs of every trolley.
  p.rect(x0, y + 22, w, 3, 'goma', 4);
  p.rect(x0, y + 22, w, 1, 'goma', 2);
  for (const x of [5, 6, 15]) p.px(x, y + 23, 'goma', 2);
  for (const [i, j] of [[8, 19], [9, 19], [18, 17], [19, 18]] as const) p.px(i, y + j, 'acero', 2);
  if (end === 'left') {
    // Its side, in shade, and the chain where there was a pen.
    p.rect(1, y + 9, 2, 16, 'acero', 5);
    p.rect(1, y + 9, 2, 3, 'granate', 4);
    p.erase(1, y);
    p.rect(8, y + 2, 4, 2, 'goma', 3);
    p.rect(8, y + 2, 4, 1, 'goma', 1);
    for (const [i, j] of [[12, 3], [14, 4], [16, 4], [18, 3], [19, 5], [19, 7], [18, 9]] as const) {
      p.px(i, y + j, 'acero', 3);
      p.px(i, y + j + 1, 'acero', 5);
    }
  }
  if (end === 'middle') {
    // A coffee ring and the mark of the tape of a notice that came off.
    for (const [i, j] of [[4, 2], [5, 2], [3, 3], [6, 3], [3, 4], [5, 5], [4, 5]] as const) p.px(i, y + j, 'crema', 3);
    p.rect(14, y + 3, 5, 1, 'crema', 1);
    p.px(19, y + 4, 'crema', 3);
  }
  if (end === 'right') {
    p.rect(21, y + 9, 2, 16, 'acero', 5);
    p.rect(21, y + 9, 2, 3, 'granate', 4);
    p.erase(22, y);
    // The bell, with a strip of tape over the button: «no tocar».
    rows(p, 6, y - 3, ['...dd...', '..aabc..', '.aabbcc.', '.abbbcd.', 'eeeeeeee'], { a: ['laton', 0], b: ['laton', 1], c: ['laton', 2], d: ['laton', 3], e: ['goma', 3] });
    p.rect(8, y - 3, 4, 1, 'beige', 1);
    p.px(8, y - 2, 'beige', 1);
    p.px(12, y - 2, 'beige', 2);
  }
  return p;
}

/** A stretch's canvas: outlined, but open where it joins the next one. */
function counterCanvas(end: 'left' | 'middle' | 'right'): Canvas {
  const out = counter(end).outline();
  for (let x = 0; x < COUNTER_W; x++) if (out.get(x, COUNTER_H - 2)[3] > 0) out.put(x, COUNTER_H - 1, INK);
  return out;
}

/** Three frames: the left end, the middle and the right end. */
export const makeCounterNuevo = (): Canvas => strip([counterCanvas('left'), counterCanvas('middle'), counterCanvas('right')]);

// ---------------------------------------------------------------------------------------------
// La Caja de Devoluciones: a mint-green cash register older than the shop. Her face is the display,
// two green digits under heavy lids; her mouth, the drawer, which slams out when she talks, with a few
// coins and a button. The «closes in 5 minutes» card has been hanging there since 2009.

export const TILL_W = 44;
export const TILL_H = 58;

function returnsTill(talking: boolean): Canvas {
  const p = new Paint(TILL_W, TILL_H);
  const b = 36;
  // The crank on her right, brass with a red knob; nobody turns it.
  p.rect(34, b - 10, 2, 2, 'laton', 2);
  p.rect(36, b - 15, 1, 7, 'laton', 1);
  p.rect(37, b - 15, 1, 7, 'laton', 3);
  p.ellipsoid(37, b - 16, 2, 2, 'rojo', { dither: 0 });
  // The body.
  const { fx } = box34(p, 5, b - 19, 24, 20, 5, 'menta', { top: [0, 1], side: [5, 4], front: [2, 3, 4] });
  // The keyboard: a paler slope with three rows of round keys, two of them sunk for good.
  p.rect(fx + 2, b - 17, 20, 10, 'menta', 4);
  p.rect(fx + 2, b - 17, 20, 1, 'menta', 5);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const x = fx + 3 + c * 3;
      const y = b - 16 + r * 3;
      const sunk = (r === 1 && c === 3) || (r === 2 && c === 1);
      const m: Material = c === 5 ? 'rojo' : 'crema';
      p.rect(x, y, 2, 2, m, sunk ? 4 : 1);
      if (!sunk) p.px(x + 1, y + 1, m, 3);
    }
  }
  // Brass trim under it, and the drawer.
  p.rect(fx, b - 6, 24, 1, 'laton', 1);
  p.rect(fx, b - 5, 24, 1, 'menta', 5);
  if (!talking) {
    p.rect(fx + 2, b - 4, 20, 4, 'menta', 3);
    p.rect(fx + 2, b - 4, 20, 1, 'menta', 2);
    // Shut, it is a mouth that is not going to say anything nice.
    for (let x = fx + 5; x < fx + 19; x++) p.raw(x, b - 2 + (x < fx + 7 || x > fx + 16 ? 1 : 0), INK);
    p.px(fx + 11, b - 4, 'laton', 1);
  } else {
    p.rect(fx - 1, b - 5, 26, 10, 'menta', 3);
    p.rect(fx + 1, b - 5, 22, 5, 'goma', 5);
    for (const x of [fx + 6, fx + 12, fx + 17]) p.rect(x, b - 5, 1, 5, 'menta', 5);
    // What is left to give back: three coins and a button.
    for (const [x, m] of [[fx + 2, 'laton'], [fx + 8, 'laton'], [fx + 13, 'acero'], [fx + 19, 'rojo']] as const) {
      p.rect(x, b - 3, 3, 2, m, 1);
      p.rect(x, b - 1, 3, 1, m, 3);
    }
    p.rect(fx - 1, b, 26, 1, 'menta', 1);
    p.rect(fx - 1, b + 4, 26, 1, 'menta', 5);
    p.rect(fx + 10, b + 2, 4, 1, 'laton', 1);
  }
  // The rust of her corner, and the price sticker she still wears.
  for (const [x, y] of [[7, b - 8], [8, b - 7], [7, b - 5], [fx + 23, b - 2]] as const) p.px(x, y, 'oxido', 1);
  rows(p, 6, b - 18, ['a..', 'aa.', 'bba', '.aa'], { a: ['amarillo', 2], b: ['rojo', 3] });
  // The hood of the display: her head.
  const hy = talking ? 7 : 8;
  p.rect(17, hy + 10, 10, 3, 'menta', 5);
  const h = box34(p, 8, hy, 21, 10, 4, 'menta', { top: [0, 1], side: [5, 4], front: [1, 2, 3] });
  p.erase(h.fx + 20, hy);
  p.rect(h.fx + 2, hy + 2, 17, 6, 'pantalla', 5);
  p.rect(h.fx + 2, hy + 2, 17, 1, 'pantalla', 4);
  for (const ex of [h.fx + 5, h.fx + 13]) {
    p.rect(ex, hy + 4, 3, 3, 'verde', 1);
    p.px(ex, hy + 4, 'verde', 0);
    p.rect(ex + 1, hy + 5, 1, 1, 'verde', 4);
    // The lids: at half mast, the one on the right a little lower.
    p.rect(ex - 1, hy + 3, 5, 1, 'menta', 3);
    if (!talking && ex > h.fx + 9) p.rect(ex - 1, hy + 4, 5, 1, 'menta', 3);
  }
  // The ornament on top, and the card on its string.
  p.rect(16, hy - 5, 7, 1, 'laton', 1);
  p.rect(18, hy - 6, 3, 1, 'laton', 0);
  for (const x of [33, 38]) p.px(x, hy + 6, 'goma', 4);
  p.rect(31, hy + 7, 10, 8, 'amarillo', 1);
  p.rect(31, hy + 7, 10, 1, 'amarillo', 0);
  p.rect(31, hy + 14, 10, 1, 'amarillo', 3);
  p.rect(33, hy + 9, 6, 1, 'granate', 3);
  p.rect(33, hy + 11, 4, 1, 'granate', 3);
  p.px(38, hy + 11, 'granate', 2);
  // She stands on her stretch of counter (no outline between them but her own).
  const out = new Canvas(TILL_W, TILL_H);
  out.blit(counterCanvas('middle'), (TILL_W - COUNTER_W) / 2, TILL_H - COUNTER_H);
  out.blit(p.outline(), 2, 0);
  return out;
}

/** Two frames: bored and talking. */
export const makeReturnsTillNuevo = (): Canvas => strip([returnsTill(false), returnsTill(true)]);

// ---------------------------------------------------------------------------------------------
// The queue: posts of worn chrome on a heavy base, and the blue tape between them.

export const POST_W = 10;
export const POST_H = 25;

export function makePostNuevo(): Canvas {
  const p = new Paint(POST_W, POST_H);
  p.ellipsoid(5, 21.5, 4, 2.2, 'goma', { dither: 0, bias: 0.1 });
  p.rect(3, 19, 4, 1, 'acero', 3);
  for (const [x, t] of [[4, 1], [5, 3]] as const) p.rect(x, 5, 1, 15, 'acero', t);
  p.rect(4, 11, 1, 3, 'acero', 0);
  // The head the tape comes out of.
  p.rect(2, 2, 6, 5, 'goma', 2);
  p.rect(2, 2, 6, 1, 'granate', 1);
  p.rect(2, 3, 6, 1, 'granate', 2);
  p.rect(2, 4, 1, 3, 'goma', 1);
  p.rect(7, 4, 1, 3, 'azul', 3);
  return p.outline();
}

/** The tape, a tile of 8 × 4 (its top at TAPE_Y over the posts' feet): blue, with the weave. */
export function makeQueueTapeNuevo(): Canvas {
  const cv = new Canvas(8, 4);
  cv.rect(0, 0, 8, 1, mix(M.azul[6]!, INK, 0.45));
  cv.rect(0, 1, 8, 1, M.azul[2]!);
  cv.rect(0, 2, 8, 1, M.azul[4]!);
  cv.rect(0, 3, 8, 1, INK);
  cv.rect(1, 1, 3, 1, M.azul[1]!);
  return cv;
}

// ---------------------------------------------------------------------------------------------
// La Máquina de Turnos: it is on number 12. The ticket sticking out has more digits than it has paper.

export const TURNS_W = 20;
export const TURNS_H = 40;

const DIGITS: Readonly<Record<string, readonly string[]>> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
};

export function makeTicketMachineNuevo(): Canvas {
  const frame = (k: number): Canvas => {
    const p = new Paint(TURNS_W, TURNS_H);
    p.ellipsoid(10, 36.5, 6, 2.4, 'goma', { dither: 0, bias: 0.1 });
    for (const [x, t] of [[9, 1], [10, 2], [11, 4]] as const) p.rect(x, 20, 1, 16, 'acero', t);
    // The dispenser: a drum with a slot, and its tongue of paper.
    const d = box34(p, 3, 16, 11, 7, 2, 'crema', { top: [0, 1], side: [4, 3], front: [1, 2, 3] });
    p.rect(d.fx + 2, 18, 7, 1, 'goma', 5);
    p.rect(d.fx + 3, 19, 5, 8, 'crema', 0);
    p.rect(d.fx + 7, 19, 1, 8, 'crema', 2);
    for (const y of [20, 22, 24]) p.rect(d.fx + 4, y, 3, 1, 'granate', y === 20 ? 2 : 4);
    p.px(d.fx + 7, 26, 'crema', 3);
    p.erase(d.fx + 3, 26);
    // The display: two digits and the dot, all the dignity it has left.
    const h = box34(p, 1, 4, 15, 10, 2, 'granate', { top: [1, 2], side: [5, 4], front: [2, 3, 4] });
    p.rect(h.fx + 1, 5, 13, 8, 'pantalla', 5);
    p.rect(h.fx + 1, 5, 13, 1, 'pantalla', 4);
    ['1', '2'].forEach((n, i) => DIGITS[n]!.forEach((r, j) => [...r].forEach((c, x) => p.px(h.fx + 3 + i * 4 + x, 7 + j, c === '#' ? 'rojo' : 'granate', c === '#' ? (k ? 1 : 2) : 6))));
    p.px(h.fx + 12, 11, k ? 'rojo' : 'granate', k ? 1 : 5);
    p.px(h.fx + 12, 7, 'verde', 4);
    return p.outline();
  };
  return strip([frame(0), frame(1)]);
}

// ---------------------------------------------------------------------------------------------
// «Reclamaciones sin Resolver»: the top drawer no longer shuts, and the one below is taped.

export const CABINET_W = 28;
export const CABINET_H = 42;

export function makeFilingCabinetNuevo(): Canvas {
  const p = new Paint(CABINET_W, CABINET_H);
  const { fx } = box34(p, 2, 11, 19, 30, 5, 'acero', { top: [0, 1], side: [5, 4], front: [1, 2, 3] });
  for (const [i, y] of [13, 22, 31].entries()) {
    p.rect(fx + 1, y, 17, 8, 'acero', 2);
    p.rect(fx + 1, y, 17, 1, 'acero', 1);
    p.rect(fx + 1, y + 7, 17, 1, 'acero', 4);
    p.rect(fx + 17, y, 1, 8, 'acero', 3);
    // The label and the handle.
    p.rect(fx + 5, y + 2, 8, 3, 'crema', i === 2 ? 2 : 0);
    p.rect(fx + 6, y + 3, i === 1 ? 3 : 5, 1, 'goma', 3);
    p.rect(fx + 7, y + 5, 4, 1, 'acero', 0);
    p.rect(fx + 7, y + 6, 4, 1, 'acero', 5);
  }
  // The top drawer, stuck half open on its papers: it sits a couple of pixels further out.
  p.rect(fx, 13, 19, 1, 'goma', 5);
  rows(p, fx + 1, 9, ['..a...bb....cc..', '.aab.abb.aa.ccb.', 'aaabaabbaaabccba', 'dabbdabbadabdcbd'], { a: ['crema', 0], b: ['crema', 2], c: ['amarillo', 1], d: ['granate', 2] });
  // Tape across the second, and its seal.
  for (let i = 0; i < 17; i++) p.rect(fx + 1 + i, 27 - Math.floor(i / 4), 1, 2, 'beige', i % 5 === 4 ? 2 : 1);
  // On top: a pile of forms and the mug.
  p.rect(5, 5, 9, 3, 'crema', 1);
  p.rect(5, 5, 9, 1, 'crema', 0);
  p.rect(5, 7, 9, 1, 'crema', 3);
  p.rect(6, 4, 8, 1, 'crema', 2);
  p.rect(5, 3, 8, 1, 'crema', 0);
  rows(p, 16, 2, ['abbbc..', 'addddcc', 'abbbc.c', 'abbbccc', '.bbc...'], { a: ['rojo', 1], b: ['rojo', 2], c: ['rojo', 4], d: ['quemada', 2] });
  // A dent in the side, rust at the bottom.
  for (const [x, y, t] of [[4, 22, 5], [5, 23, 5], [5, 22, 3]] as const) p.px(x, y, 'acero', t);
  for (const [x, y, t] of [[fx, 39, 1], [fx + 1, 40, 2], [fx + 14, 40, 1], [5, 37, 1]] as const) p.px(x, y, 'oxido', t);
  return p.outline();
}

// ---------------------------------------------------------------------------------------------
// El Chatarrero: a supermarket trolley full of scrap with an old transistor radio in the child seat.
// The dial is his face: shifty eyes under heavy lids, the needle for a nose. One glove on the handle;
// the other weighs up a bulb. Frame 1: the squeaky wheel goes its own way and everything rattles.

export const DEALER_W = 50;
export const DEALER_H = 48;

export function makeScrapDealerNuevo(): Canvas {
  const frame = (k: number): Canvas => {
    const p = new Paint(DEALER_W, DEALER_H);
    const y0 = 22;
    // What is behind the wires: the dark of the basket and the scrap down there.
    for (let j = 0; j < 14; j++) p.rect(9 + (j >> 2), y0 + j, 35 - (j >> 1), 1, 'goma', 5);
    rows(p, 13, y0 + 4, [
      '.....aa.......eeeee......',
      'bbb.aaaa..cc..efffe.ddd..',
      'bgb..aa..cccc.efffe.dddd.',
      'bbbbb....cccc.eeeee..ddd.',
      'bgbgb.hhhhcc.....hhh.....',
      'bbbbb.hiihh.aaa.hhihh....',
      '.....hhhhhh.aaaa.hhh.....',
    ], { a: ['oxido', 2], b: ['acero', 4], c: ['turquesa', 4], d: ['violeta', 4], e: ['carton', 3], f: ['carton', 2], g: ['acero', 2], h: ['mostaza', 4], i: ['mostaza', 2] });
    // The scrap that does not fit: a fan, a keyboard on end, a pipe, a coil of cable, a doll's arm.
    const r = k;
    p.rect(42, 8 - r, 2, 14, 'acero', 2);
    p.rect(43, 8 - r, 1, 14, 'acero', 4);
    p.rect(40, 7 - r, 6, 2, 'acero', 1);
    const kb = 8 + r;
    p.rect(27, kb, 7, 14, 'beige', 2);
    p.rect(27, kb, 1, 14, 'beige', 1);
    p.rect(27, kb, 7, 1, 'beige', 0);
    for (let j = 0; j < 6; j++) for (const x of [29, 31]) p.px(x, kb + 2 + j * 2, 'beige', 4);
    p.ellipsoid(37.5, 16, 5.5, 5.5, 'acero', { dither: 0 });
    p.ellipsoid(37.5, 16, 4, 4, 'goma', { dither: 0, bias: -0.35 });
    const blades = k
      ? ['aa..b..', '.aa.bb.', '..acb..', '..bca..', '.bb.aa.', '..b..aa']
      : ['..aa.b.', '...aabb', '.b.ca..', '..ac.b.', 'bbaa...', '.b.aa..'];
    rows(p, 34, 13, blades, { a: ['turquesa', 1], b: ['turquesa', 3], c: ['laton', 1] });
    for (const [i, j] of [[0, 0], [1, -1], [2, -1], [3, 0], [3, 1], [2, 2], [1, 2], [0, 1], [4, 2], [5, 3]] as const) p.px(30 + i, 19 + j, 'azul', (i + j) % 2 ? 2 : 4);
    // The basket: rim, wires and the bottom rail.
    for (let x = 10; x <= 43; x += 4) for (let j = 1; j < 14; j++) p.px(x + (x < 26 ? j >> 2 : -(j >> 2)), y0 + j, 'acero', x < 26 ? 1 : 2);
    for (const j of [5, 10]) p.rect(10 + (j >> 2), y0 + j, 34 - (j >> 1), 1, 'acero', 2);
    p.rect(8, y0 - 1, 37, 2, 'acero', 1);
    p.rect(8, y0, 37, 1, 'acero', 3);
    p.rect(12, y0 + 14, 29, 2, 'acero', 2);
    p.rect(12, y0 + 15, 29, 1, 'acero', 4);
    // The store's plate on the front: «Propiedad de Megamarket».
    p.rect(25, y0 + 6, 12, 5, 'granate', 2);
    p.rect(25, y0 + 6, 12, 1, 'granate', 1);
    p.rect(27, y0 + 8, 8, 1, 'crema', 0);
    p.px(30, y0 + 8, 'granate', 2);
    // The legs and the wheels.
    for (const x of [16, 37]) p.rect(x, y0 + 16, 1, 4, 'acero', 4);
    wheel(p, 16 + (k ? -1 : 0), 43 - (k ? 1 : 0));
    wheel(p, 37, 43);
    // The handle, out to the left.
    p.rect(4, y0 - 4, 5, 1, 'acero', 2);
    p.rect(7, y0 - 3, 2, 3, 'acero', 3);
    p.rect(1, y0 - 6, 4, 3, 'rojo', 2);
    p.rect(1, y0 - 6, 4, 1, 'rojo', 1);
    // The radio: antenna, carrying handle, the grille on its side, the dial.
    const ry = 9 + k;
    for (let i = 0; i < 5; i++) p.px(23 + i, ry - 4 - i, 'acero', i === 4 ? 0 : 2);
    p.rect(9, ry - 8, 12, 2, 'goma', 1);
    p.rect(9, ry - 7, 12, 1, 'goma', 3);
    p.rect(8, ry - 7, 2, 4, 'goma', 2);
    p.rect(20, ry - 7, 2, 4, 'goma', 3);
    const { fx } = box34(p, 4, ry, 18, 14, 4, 'granate', { top: [0, 1], side: [5, 4], front: [1, 2, 3] });
    for (let j = 2; j < 11; j += 2) p.rect(5, ry + j - 1, 2, 1, 'laton', 2);
    // The dial: a lit window; the eyes look sideways, at your parts.
    p.rect(fx + 1, ry + 2, 16, 6, 'laton', 2);
    p.rect(fx + 2, ry + 2, 14, 5, 'crema', 0);
    p.rect(fx + 2, ry + 6, 14, 1, 'crema', 2);
    for (const ex of [fx + 3, fx + 10]) {
      p.rect(ex, ry + 2, 5, 2, 'granate', 3);
      p.rect(ex, ry + 3, 5, 1, 'granate', 4);
      p.rect(ex + 2, ry + 4, 2, 2, 'pantalla', 5);
      p.raw(ex + 2, ry + 4, SHINE);
      p.px(ex, ry + 6, 'crema', 3);
      p.px(ex + 1, ry + 6, 'crema', 3);
    }
    p.rect(fx + 8, ry + 3, 1, 4, 'rojo', 2);
    // The grille for a moustache, and the crooked smile under it with a gold tooth.
    for (let x = fx + 4; x < fx + 14; x += 2) p.px(x, ry + 9, 'granate', 5);
    for (let x = fx + 5; x < fx + 13; x++) p.raw(x, ry + 11 - (x > fx + 10 ? 1 : 0), INK);
    p.px(fx + 10, ry + 11, 'laton', 0);
    p.rect(fx + 15, ry + 10, 2, 2, 'laton', 1);
    p.px(fx + 16, ry + 11, 'laton', 3);
    // The gloves: fingers out, like a man who handles merchandise.
    p.ellipsoid(4, y0 - 4 + k, 2.6, 2.4, 'mostaza', { dither: 0 });
    const gy = 25 - k;
    rows(p, 43, gy - 7, ['.aa.', 'abba', 'abca', '.aa.', '.dd.'], { a: ['vidrio', 1], b: ['vidrio', 0], c: ['amarillo', 2], d: ['laton', 2] });
    p.ellipsoid(45.5, gy, 2.6, 2.6, 'mostaza', { dither: 0 });
    return p.outline();
  };
  return strip([frame(0), frame(1)]);
}

// ---------------------------------------------------------------------------------------------
// The board, «Productos en Exposición», and the five faces on its cards.

const FACE_KEY: Readonly<Record<string, readonly [Material, number]>> = {
  T: ['tostada', 1], t: ['tostada', 3], Q: ['quemada', 1], q: ['quemada', 3],
  s: ['acero', 0], S: ['acero', 2], D: ['acero', 4], K: ['goma', 5], W: ['crema', 0], Y: ['amarillo', 2], R: ['rojo', 2],
  G: ['goma', 2], c: ['vidrio', 1], C: ['vidrio', 3], e: ['verde', 1], E: ['verde', 3], v: ['violeta', 1], V: ['violeta', 3], x: ['violeta', 5],
  B: ['azul', 4], b: ['azul', 2], o: ['turquesa', 1], O: ['turquesa', 3], g: ['turquesa', 4],
  H: ['quemada', 2], h: ['quemada', 0], F: ['piel', 1], f: ['piel', 3], P: ['ororosa', 1], p: ['ororosa', 3], n: ['pantalla', 4], N: ['pantalla', 1],
};

/** Who is on each card, FACE_W × FACE_H each, in ROSTER order. */
const FACES: readonly (readonly string[])[] = [
  // La Tostadora: both slices, the frown, the −70 % sticker, the red sneakers.
  ['...TT..QQ..', '...Tt..Qq..', '.sssssssss.', 'DsssssssssS', 'DSKKSSSKKSS', 'DSWKSSSWKSS', 'DSSSSSSSSSS', 'DYYSSKKKSSS', 'DSSSSSSSSSD', '.KYKYKYKYK.', '..DD...DD..', '..RR...RR..'],
  // La Batidora de Vaso: the straw, the smoothie, the grin.
  ['...GGGGG.R.', '..GGGGGGR..', '.GcccccccC.', 'G.ccccccC..', 'G.ceeEeeC..', '.GeeeeeeE..', '..GGGGGGG..', '.vvvvvvvvv.', '.VWKVVWKVx.', '.VVVVVVVVx.', '.VKWWWWKVx.', '..xxxxxxx..'],
  // La Plancha de Vapor: the handle, the flat stare and the prow.
  ['..bbbbbb...', '..B....BB..', '..B....BB..', '..B....B...', '.oooooo....', '.oOOOOOo...', 'gOWKOWKOo..', 'gOOOOOOOOo.', 'gOOKKKKOOOo', 'WWWWWWWWWWW', '.DDDDDDDDDD', '..KK..KK...'],
  // El Becario Eterno: the fringe, the bags under his eyes, the lanyard.
  ['..hHhHhHh..', '.HHHHHHHHH.', '.HHHHHHHHH.', '.HFHHFFHHF.', '.fFFFFFFFF.', '.fFWKFFWKF.', '.fFffFFffF.', '..fFFKKFF..', '...fFFFf...', '..WWYWYWW..', '.WWWYRYWWW.', '.SWWWWWWWS.'],
  // El Móvil Reacondicionado: two bright eyes on a cracked screen.
  ['..PPPPPPPR.', '.PnnnnnnnP.', '.PnnnnnnNP.', '.PnWWnWWnp.', '.PnWnnWnnp.', '.PnnnnnnnP.', '.PnnWWnnnp.', '.PNnnnnnnp.', '.PnNNnNnnp.', '.PNnnNnNnp.', '.PPPPKPPPp.', '..ppppppp..'],
];

/** The five in colour (frames 0–4) and their silhouettes (5–9) for the ones still locked. */
export function makeBoardFacesNuevo(): Canvas {
  const sheet = new Canvas(FACE_W * 10, FACE_H);
  FACES.forEach((art, i) =>
    art.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const k = FACE_KEY[ch];
        if (!k) return;
        sheet.put(i * FACE_W + x, y, M[k[0]][k[1]]!);
        sheet.put((5 + i) * FACE_W + x, y, M.goma[5]!);
      }),
    ),
  );
  return sheet;
}

export function makeBoardNuevo(): Canvas {
  const p = new Paint(BOARD_W, BOARD_H);
  const w = BOARD_W - 2;
  const h = BOARD_H - 2;
  // The frame, varnished; the cork, with the holes of everything that was pinned there.
  p.rect(1, 1, w, h, 'teca', 2);
  p.rect(1, 1, w, 1, 'teca', 0);
  p.rect(1, 1, 1, h, 'teca', 1);
  p.rect(w, 1, 1, h, 'teca', 4);
  p.rect(1, h, w, 1, 'teca', 4);
  p.rect(3, 3, w - 4, h - 4, 'carton', 2);
  p.rect(3, 3, w - 4, 1, 'carton', 4);
  for (let i = 0; i < 46; i++) p.px(4 + ((i * 29) % (w - 6)), 12 + ((i * 13) % (h - 14)), 'carton', i % 3 ? 3 : 1);
  // The header: the only new thing on it.
  p.rect(3, 3, w - 4, 8, 'granate', 2);
  p.rect(3, 3, w - 4, 1, 'granate', 1);
  p.rect(3, 10, w - 4, 1, 'granate', 4);
  word(p.cv, 12, 3, 'En exposición', SHINE);
  // Five cards, each with its pin; one hangs a pixel lower.
  for (const [i, c] of BOARD_CARDS.entries()) {
    const x = c.x - 1;
    const y = c.y - 1;
    p.rect(x, y + 1, FACE_W + 2, FACE_H + 5, 'carton', 4);
    p.rect(x, y, FACE_W + 2, FACE_H + 5, 'crema', 0);
    p.rect(x, y + FACE_H + 4, FACE_W + 2, 1, 'crema', 2);
    for (let j = 0; j < FACE_H; j++) for (let k = 0; k < FACE_W; k++) p.px(c.x + k, c.y + j, 'vidrio', 4);
    p.rect(x + 2, y + FACE_H + 2, FACE_W - 2 - (i * 3) % 5, 1, 'goma', 2);
    p.px(x + 6, y, i === 2 ? 'azul' : 'rojo', 1);
    p.px(x + 7, y, i === 2 ? 'azul' : 'rojo', 3);
  }
  return p.outline();
}

// ---------------------------------------------------------------------------------------------
// The Servicio Técnico's phone: cream bakelite, a dial, and the receiver off the hook, swinging.

export const WALLPHONE_W = 22;
export const WALLPHONE_H = 34;

export function makeWallPhoneNuevo(): Canvas {
  const frame = (k: number): Canvas => {
    const p = new Paint(WALLPHONE_W, WALLPHONE_H);
    const { fx } = box34(p, 3, 4, 14, 15, 2, 'crema', { top: [0, 1], side: [5, 4], front: [1, 2, 3] });
    // The empty cradle: two horns.
    for (const x of [fx + 1, fx + 10]) {
      p.rect(x, 2, 3, 2, 'acero', 1);
      p.rect(x, 4, 3, 1, 'acero', 4);
    }
    // The dial: a ring of holes and the label in the middle.
    p.ellipsoid(fx + 7, 11, 5, 5, 'acero', { dither: 0, z: 30, bias: 0.12 });
    for (let i = 0; i < 8; i++) p.px(fx + 6.5 + Math.cos((i / 8) * Math.PI * 2) * 3.4, 11 + Math.sin((i / 8) * Math.PI * 2) * 3.4, 'goma', 4);
    p.rect(fx + 6, 10, 2, 2, 'granate', 2);
    p.rect(fx + 2, 17, 10, 1, 'granate', 2);
    // The cord, in curls, down to the receiver; it swings from where it hangs.
    const s = k ? 2 : -1;
    const at = (y: number): number => 10 + Math.round((s * (y - 19)) / 4);
    for (let y = 19; y < 23; y++) {
      p.px(at(y) + (y % 2), y, 'crema', 2);
      p.px(at(y) + 1 - (y % 2), y, 'crema', 5);
    }
    rows(p, at(22) - 4, 22, ['.abbc', 'abbbc', 'eebbc', '..abc', '..abc', '..abc', '..abc', 'eebbc', 'abbbc', '.bbcc'], { a: ['crema', 0], b: ['crema', 1], c: ['crema', 4], e: ['goma', 3] });
    return p.outline();
  };
  return strip([frame(0), frame(1)]);
}

// ---------------------------------------------------------------------------------------------
// The «Cita previa» notice, its ticks and its stamp. Sizes and boxes in src/art/hub.ts.

export function makeAppointmentNoticeNuevo(): Canvas {
  const p = new Paint(CITA_W, CITA_H);
  const w = CITA_W - 2;
  const h = CITA_H - 3;
  p.rect(1, 2, w, h, 'crema', 0);
  p.rect(w, 2, 1, h, 'crema', 2);
  p.rect(1, h, w, 2, 'crema', 1);
  p.rect(1, h + 1, w, 1, 'crema', 3);
  p.rect(1, 2, w, 10, 'granate', 2);
  p.rect(1, 2, w, 1, 'granate', 1);
  p.rect(1, 11, w, 1, 'granate', 4);
  word(p.cv, 4, 3, 'Cita previa', SHINE);
  for (const [i, b] of CITA_BOXES.entries()) {
    p.rect(b.x, b.y, 5, 5, 'goma', 2);
    p.rect(b.x + 1, b.y + 1, 3, 3, 'crema', 0);
    p.rect(b.x + 7, b.y + 1, 32 - i * 4, 1, 'goma', 1);
    p.rect(b.x + 7, b.y + 3, 20 + ((i * 7) % 12), 1, 'crema', 3);
  }
  // «Plazo de resolución: indefinido», and a signature in a hurry.
  p.rect(5, 33, 38, 1, 'crema', 2);
  p.rect(5, 35, 24, 1, 'crema', 2);
  for (let x = 28; x < 41; x++) p.px(x, 38 - Math.round(Math.sin(x * 1.3) * 1.2), 'azul', 4);
  for (const [x, y] of [[42, 15], [43, 14], [44, 14], [45, 15], [45, 16], [42, 16], [43, 17], [44, 17]] as const) p.px(x, y, 'carton', 1);
  const out = p.outline();
  // Yellowed tape over the top corners.
  for (const x of [0, CITA_W - 7]) {
    out.rect(x, 0, 7, 4, M.beige[1]!);
    out.rect(x, 0, 7, 1, M.beige[0]!);
    out.rect(x, 3, 7, 1, M.beige[3]!);
  }
  return out;
}

/** The tick, 7 × 7 (drawn one up from its box: it overflows it, as a pen does). */
export function makeNoticeTicksNuevo(): Canvas {
  const cv = new Canvas(7, 7);
  for (const [x, y] of [[1, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [6, 0]] as const) cv.put(x, y, M.verde[3]!);
  for (const [x, y] of [[2, 4], [3, 3], [5, 1]] as const) cv.put(x, y, M.verde[2]!);
  return cv;
}

/** The «Concedida» stamp, 40 × 11: patchy green ink, set down a little crooked. */
export function makeGrantedStampNuevo(): Canvas {
  const ink = M.verde[3]!;
  const W = 40;
  const cv = new Canvas(W, 11);
  const step = (x: number): number => (x >= W / 2 ? 1 : 0);
  for (let x = 1; x < W - 1; x++) {
    cv.put(x, step(x), ink);
    cv.put(x, 9 + step(x), ink);
  }
  for (let y = 1; y < 9; y++) {
    cv.put(0, y, ink);
    cv.put(W - 1, y + 1, ink);
  }
  const text = new Canvas(W, 8);
  word(text, 2, 0, 'Concedida', M.verde[4]!);
  for (let y = 0; y < 8; y++) for (let x = 0; x < W; x++) if (text.get(x, y)[3] > 0) cv.put(x, y + 1, (x * 5 + y * 3) % 17 === 0 ? ink : text.get(x, y));
  return cv;
}

// ---------------------------------------------------------------------------------------------
// The way into the warehouse: the conveyor, the curtain of plastic strips and its sign.

/** 48 × 24 (two floor tiles), four frames: the belt runs up, 2 px a frame. */
export function makeConveyorNuevo(): Canvas {
  const frame = (k: number): Canvas => {
    const cv = new Canvas(48, 24);
    for (let y = 0; y < 24; y++) {
      // The belt: rubber cleats every 8 px, each with its lit edge and its shadow.
      const t = (y + k * 2) % 8;
      cv.rect(7, y, 34, 1, M.goma[t === 0 ? 1 : t === 1 ? 3 : t === 2 ? 5 : 4]!);
      // Its sides: hazard paint, a steel rail, the shadow it throws on the belt.
      for (const [x0, off] of [[0, 0], [44, 4]] as const) {
        for (let x = x0; x < x0 + 4; x++) {
          const yellow = (x + y + off) % 8 < 4;
          cv.put(x, y, yellow ? M.mostaza[x === x0 ? 1 : 2]! : M.goma[x === x0 ? 3 : 4]!);
        }
      }
      cv.rect(4, y, 1, 1, M.acero[1]!);
      cv.rect(5, y, 1, 1, M.acero[3]!);
      cv.rect(6, y, 2, 1, INK);
      cv.rect(42, y, 1, 1, M.acero[2]!);
      cv.rect(43, y, 1, 1, M.acero[4]!);
      cv.rect(41, y, 1, 1, M.goma[5]!);
      if (y % 12 === 6) for (const x of [4, 42]) cv.rect(x, y, 2, 1, M.acero[5]!);
    }
    // The arrows painted on the rubber, one per cleat, worn by what has gone over it.
    const ay = (((8 - k * 2) % 8) + 8) % 8;
    for (const base of [ay - 8, ay, ay + 8, ay + 16]) {
      for (let i = 0; i < 5; i++) {
        for (const s of [-1, 1]) {
          const x = s < 0 ? 23 - i : 24 + i;
          for (const d of [0, 1]) if ((x * 3 + i * 7 + d) % 9 !== 0) cv.put(x, base + i + d, M.mostaza[d ? 3 : 2]!);
        }
      }
    }
    cv.rect(0, 23, 48, 1, INK);
    return cv;
  };
  return strip([0, 1, 2, 3].map(frame));
}

/** The opening in the back wall, 48 × 33. Frame 1: the strips parted, something has just gone in. */
export function makeStripCurtainNuevo(): Canvas {
  const frame = (k: number): Canvas => {
    const cv = new Canvas(48, 33);
    // The steel frame, like the doors'.
    cv.rect(0, 0, 48, 33, M.acero[4]!);
    cv.rect(0, 0, 1, 33, M.acero[3]!);
    cv.rect(1, 0, 1, 33, M.acero[2]!);
    cv.rect(46, 0, 2, 33, M.acero[5]!);
    cv.rect(0, 0, 48, 1, M.acero[2]!);
    for (const y of [6, 16, 26]) for (const x of [2, 45]) cv.put(x, y, M.acero[1]!);
    cv.rect(3, 3, 42, 30, INK);
    // Through it: the belt going on into the dark, and the lamp at the far end of the warehouse.
    for (let y = 14; y < 33; y++) {
      const d = (y - 14) / 18;
      const half = Math.round(5 + d * 13);
      cv.rect(24 - half, y, half * 2, 1, mix(INK, M.goma[(y + k) % 4 === 0 ? 2 : 4]!, 0.25 + d * 0.55));
      cv.put(24 - half, y, mix(INK, M.acero[3]!, 0.2 + d * 0.5));
      cv.put(23 + half, y, mix(INK, M.acero[3]!, 0.2 + d * 0.5));
    }
    cv.rect(21, 11, 6, 1, M.mostaza[2]!);
    cv.rect(20, 12, 8, 1, mix(M.mostaza[4]!, INK, 0.4));
    // The strips: see-through, scratched, greasy at the height of the boxes.
    for (let i = 0; i < 7; i++) {
      const open = k === 1 && i >= 1 && i <= 5;
      const len = open ? 12 + Math.abs(i - 3) * 5 : 29 - ((i * 5) % 3);
      for (let j = 0; j < len; j++) {
        const push = open ? Math.round(((i - 3) * j) / 9) : 0;
        for (let x = 0; x < 5; x++) {
          const px = 4 + i * 6 + x + push;
          const y = 4 + j;
          const tone = x === 0 ? 1 : x === 4 ? 5 : 3;
          const a = x === 0 ? 0.6 : x === 4 ? 0.75 : j > 17 ? 0.5 : 0.42;
          cv.put(px, y, mix(cv.get(px, y), M.cian[tone]!, a));
        }
        if (j % 9 === (i * 4) % 9 && !open) cv.put(6 + i * 6, 4 + j, mix(cv.get(6 + i * 6, 4 + j), M.cian[0]!, 0.5));
      }
      const end = 4 + len - 1;
      const pe = open ? Math.round(((i - 3) * (len - 1)) / 9) : 0;
      cv.rect(4 + i * 6 + pe, end, 5, 1, M.cian[4]!);
    }
    // The rail they hang from.
    cv.rect(3, 2, 42, 2, M.acero[3]!);
    cv.rect(3, 4, 42, 1, INK);
    for (let x = 6; x < 45; x += 6) cv.put(x, 2, M.acero[0]!);
    return cv;
  };
  return strip([frame(0), frame(1)]);
}

/** «Mercancía devuelta», 79 × 13: an enamelled plate, its four screws, a chipped corner. */
export function makeReturnedGoodsSignNuevo(): Canvas {
  const p = new Paint(79, 13);
  p.rect(1, 1, 77, 11, 'amarillo', 2);
  p.rect(1, 1, 77, 1, 'amarillo', 0);
  p.rect(1, 2, 1, 10, 'amarillo', 1);
  p.rect(1, 11, 77, 1, 'amarillo', 3);
  p.rect(77, 2, 1, 10, 'amarillo', 3);
  word(p.cv, 3, 2, 'Mercancía devuelta', INK);
  for (const [x, y] of [[75, 11], [76, 11], [76, 10], [77, 10]] as const) p.px(x, y, 'oxido', 2);
  p.erase(1, 1);
  p.erase(77, 1);
  p.erase(77, 11);
  return p.outline();
}

// ---------------------------------------------------------------------------------------------

type Sheets = Record<string, { canvas: Canvas; frameW: number; frameH: number }>;

/** Frame `i` of a sheet. */
function frameOf(s: Sheets[string], i = 0): Canvas {
  const out = new Canvas(s.frameW, s.frameH);
  for (let y = 0; y < s.frameH; y++) for (let x = 0; x < s.frameW; x++) out.p[y]![x] = s.canvas.get(i * s.frameW + x, y);
  return out;
}

/** A still of the whole Mostrador for checking by eye (capturas/sprites-mostrador.png), in depth order. */
export function previewHub(
  room: import('../../src/sim/room.ts').Room,
  sheets: Sheets,
  paint: (r: import('../../src/sim/room.ts').Room, seed: string) => { canvas: Canvas },
): Canvas {
  const cv = paint(room, 'mostrador').canvas.clone();
  const T = 24;
  const b = room.belt!;
  cv.blit(frameOf(sheets['cinta-almacen']!, 1), b.x, b.y);
  cv.blit(frameOf(sheets.cortinas!), b.x, 2 * T - 33);
  const sign = sheets['cartel-mercancia']!.canvas;
  cv.blit(sign, b.x + b.w / 2 - Math.floor(sign.w / 2), WALL_SIGN_Y);
  for (const st of room.stations) {
    if (st.kind === 'tablon') {
      cv.blit(sheets.tablon!.canvas, st.x - BOARD_W / 2, WALL_BOARD_Y);
      // Half the cast unlocked, to see both kinds of card.
      BOARD_CARDS.forEach((c, i) => cv.blit(frameOf(sheets['fichas-tablon']!, i < 3 ? i : 5 + i), st.x - BOARD_W / 2 + c.x, WALL_BOARD_Y + c.y));
    }
    if (st.kind === 'telefono') cv.blit(frameOf(sheets.telefono!), st.x - WALLPHONE_W / 2, WALL_PHONE_Y);
    if (st.kind === 'cita') {
      const x0 = st.x - CITA_W / 2;
      cv.blit(sheets['cita-previa']!.canvas, x0, WALL_CITA_Y);
      for (const c of CITA_BOXES) cv.blit(sheets['cita-marcas']!.canvas, x0 + c.x, WALL_CITA_Y + c.y - 1);
      cv.blit(sheets['cita-sello']!.canvas, x0 + CITA_STAMP.x, WALL_CITA_Y + CITA_STAMP.y);
    }
  }
  const at = (key: string, x: number, y: number, i = 0): void => {
    const f = frameOf(sheets[key]!, i);
    cv.blit(f, Math.round(x - f.w / 2), y - f.h + 1);
  };
  // The Caja after her neighbours: she is wider than her stretch.
  const props = [...room.props].sort((p, q) => p.y - q.y || Number(p.def.id === 'caja-devoluciones') - Number(q.def.id === 'caja-devoluciones'));
  const isCounter = (x: number, y: number): boolean => props.some((o) => (o.def.id === 'mostrador' || o.def.id === 'caja-devoluciones') && o.y === y && o.x === x);
  for (const pr of props) {
    const id = pr.def.id;
    if (id === 'mostrador') at('mostrador', pr.x, pr.y + 1, isCounter(pr.x - T, pr.y) ? (isCounter(pr.x + T, pr.y) ? 1 : 2) : 0);
    else if (id === 'caja-devoluciones') at('caja-devoluciones', pr.x, pr.y + 1, 0);
    else if (id === 'poste') {
      const next = props.find((o) => o.def.id === 'poste' && o.y === pr.y && o.x > pr.x && o.x - pr.x <= 4 * T);
      if (next) for (let x = pr.x + 3; x < next.x - 3; x++) for (let y = 0; y < 4; y++) cv.put(x, pr.y + 1 - TAPE_Y + y, sheets['cinta-cola']!.canvas.get((x - pr.x - 3) % 8, y));
      at('poste', pr.x, pr.y + 1);
    } else if (sheets[id]) at(id, pr.x, pr.y + 1);
  }
  // The toaster where it starts, for scale.
  at('tostadora', room.playerStart.x, room.playerStart.y + 4);
  return cv;
}
