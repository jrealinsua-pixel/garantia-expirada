// M14 (p1): the visitors that wait at a floor's entrance (src/data/visitors.ts), in the style of M14c.
// Each has a silhouette of its own (a pillar box, a parcel with a bow, a clock on legs) and two frames:
// at rest and with the mouth open (it also blinks in that one). They stand on their bottom-centre.
import type { Canvas } from '../../src/art/canvas.ts';
import { INK, SHINE } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { box34 } from './planta3-nuevo.ts';
import { rows } from './mostrador-nuevo.ts';

export const BUZON_W = 30;
export const BUZON_H = 46;

/**
 * El Buzón de Sugerencias: post-box yellow gone to mustard, on a post bolted to a plate. The flap is
 * a heavy brow, the slot the mouth, with a sweet wrapper sticking out; below, the padlock nobody
 * has the key to and a pen on a chain, without the pen.
 */
export function makeBuzon(): Canvas[] {
  return [0, 1].map((talk) => {
    const p = new Paint(BUZON_W, BUZON_H);
    // The post and its plate.
    p.rect(13, 34, 5, 9, 'acero', 4);
    p.rect(13, 34, 2, 9, 'acero', 2);
    p.rect(8, 42, 15, 3, 'acero', 3);
    p.rect(8, 42, 15, 1, 'acero', 1);
    for (const x of [9, 21]) p.px(x, 43, 'acero', 5);
    // The body: a box with a rounded roof.
    const { fx } = box34(p, 3, 10, 18, 25, 4, 'mostaza', { top: [0, 1], side: [5, 4], front: [1, 2, 3] });
    const w = 18;
    for (let i = 0; i < 3; i++) p.rect(fx + i, 6 - i, w - 2 * i, 1, 'mostaza', i === 2 ? 0 : 1);
    p.rect(fx, 7, w, 4, 'mostaza', 1);
    // The sign: an envelope with a smile, half scratched off.
    p.rect(fx + 2, 10, 14, 9, 'mostaza', 3);
    // Eyes: big, tired, looking up at whoever might have a letter.
    for (const ex of [fx + 2, fx + 10]) {
      p.rect(ex, 11, 6, 6, 'crema', 0);
      p.rect(ex, 16, 6, 1, 'crema', 2);
      if (talk) {
        p.rect(ex, 11, 6, 4, 'mostaza', 2);
        p.rect(ex, 15, 6, 1, 'mostaza', 5);
      } else {
        p.rect(ex, 11, 6, 2, 'mostaza', 2);
        p.rect(ex, 12, 6, 1, 'mostaza', 4);
        p.rect(ex + 2, 13, 3, 3, 'pantalla', 5);
        p.raw(ex + 2, 13, SHINE);
      }
      p.rect(ex + 1, 18, 4, 1, 'mostaza', 4);
    }
    // The slot: the mouth, with its lip; open, the dark inside and a letter's corner.
    const m = talk ? 5 : 2;
    p.rect(fx + 2, 21, 14, m + 2, 'acero', 2);
    p.rect(fx + 2, 21, 14, 1, 'acero', 0);
    for (let y = 22; y < 22 + m; y++) for (let x = fx + 3; x < fx + 15; x++) p.raw(x, y, INK);
    if (talk) {
      p.rect(fx + 5, 24, 6, 3, 'crema', 1);
      p.px(fx + 7, 25, 'crema', 3);
      p.px(fx + 8, 25, 'crema', 3);
    } else {
      // The sweet wrapper.
      rows(p, fx + 10, 22, ['aba', 'bab', '.a.'], { a: ['fucsia', 2], b: ['fucsia', 0] });
    }
    // The little door, its padlock and the chewing gum.
    p.rect(fx + 3, 30, 12, 4, 'mostaza', 2);
    p.rect(fx + 3, 30, 12, 1, 'mostaza', 4);
    p.rect(fx + 8, 30, 3, 4, 'acero', 3);
    p.rect(fx + 8, 30, 3, 1, 'acero', 1);
    p.px(fx + 9, 32, 'acero', 6);
    p.px(fx + 1, 28, 'rosa', 1);
    p.px(fx + 2, 28, 'rosa', 2);
    // Rust where the rain got in, on the side the light does not reach.
    for (const [x, y] of [[4, 31], [5, 32], [5, 33], [fx + 16, 33], [fx + 17, 32]] as const) p.px(x, y, 'oxido', 1);
    // The chain of the pen.
    for (let i = 0; i < 11; i++) p.px(26 + (i % 4 > 1 ? 1 : 0), 17 + i, 'acero', i % 2 ? 1 : 4);
    return p.outline();
  });
}

export const REGALO_W = 40;
export const REGALO_H = 40;

/**
 * El Regalo sin Ticket: a parcel with stars on paper that has been folded back along the same creases
 * six times, sticky tape on the corners, and a bow far too big that droops like ears.
 */
export function makeRegalo(): Canvas[] {
  return [0, 1].map((talk) => {
    const p = new Paint(REGALO_W, REGALO_H);
    const y = 15 + talk;
    const { fx } = box34(p, 4, y, 24, 22 - talk, 5, 'violeta', { top: [1, 2], side: [5, 4], front: [2, 3, 4] });
    // The pattern: little stars, faded.
    for (const [i, j] of [[2, 3], [19, 4], [4, 17], [20, 16], [15, 2], [1, 11]] as const) {
      p.px(fx + i, y + j, 'violeta', 0);
      p.px(fx + i + 1, y + j, 'violeta', 1);
      p.px(fx + i, y + j + 1, 'violeta', 1);
    }
    // Old creases, and the tape of each time it was wrapped again.
    for (let i = 0; i < 8; i++) p.px(fx + 15 + i, y + 19 - (i >> 1), 'violeta', 5);
    p.rect(fx + 17, y + 13, 6, 3, 'crema', 2);
    p.rect(fx + 17, y + 13, 6, 1, 'crema', 1);
    p.rect(5, y + 8, 3, 5, 'crema', 3);
    // The ribbon down the middle and across the lid.
    p.rect(fx + 10, y, 4, 21 - talk, 'turquesa', 2);
    p.rect(fx + 10, y, 1, 21 - talk, 'turquesa', 1);
    p.rect(fx + 13, y, 1, 21 - talk, 'turquesa', 4);
    // Eyes either side of it: hopeful, wet.
    for (const ex of [fx + 3, fx + 15]) {
      if (talk) {
        p.rect(ex, y + 8, 6, 1, 'violeta', 6);
        p.px(ex, y + 7, 'violeta', 6);
        p.px(ex + 5, y + 7, 'violeta', 6);
      } else {
        p.rect(ex, y + 5, 6, 6, 'crema', 0);
        p.rect(ex + 1, y + 6, 4, 5, 'pantalla', 4);
        p.rect(ex + 1, y + 9, 4, 2, 'pantalla', 2);
        p.raw(ex + 1, y + 6, SHINE);
        p.raw(ex + 2, y + 6, SHINE);
      }
      // Sorry eyebrows.
      const up = ex < fx + 10;
      for (let i = 0; i < 5; i++) p.px(ex + i, y + 3 - (up ? i >> 1 : (4 - i) >> 1), 'violeta', 6);
    }
    // The mouth, over the ribbon.
    if (talk) {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (!(j === 3 && (i === 0 || i === 5))) p.raw(fx + 9 + i, y + 13 + j, INK);
      p.rect(fx + 10, y + 16, 4, 1, 'rosa', 2);
    } else {
      for (let i = 0; i < 6; i++) p.raw(fx + 9 + i, y + 14 + (i === 0 || i === 5 ? 1 : 0), INK);
    }
    // The bow: two loops hanging like a dog's ears, the knot, the tails.
    const b = y - 6;
    p.ellipsoid(fx + 4, b, 7.2, 4.6, 'turquesa', { dither: 0.2 });
    p.ellipsoid(fx + 20, b + 1, 7.2, 4.6, 'turquesa', { dither: 0.2, bias: -0.08 });
    for (const x of [fx + 3, fx + 20]) {
      p.rect(x - 3, b, 6, 2, 'turquesa', 5);
      p.rect(x - 2, b + 2, 4, 1, 'turquesa', 4);
      p.rect(x - 2, b - 1, 4, 1, 'turquesa', 4);
    }
    p.ellipsoid(fx + 12, b + 0.5, 3.4, 3.6, 'turquesa', { dither: 0 });
    p.rect(fx + 12, b + 2, 2, 1, 'turquesa', 4);
    for (let i = 0; i < 5; i++) {
      p.px(fx + 8 - (i >> 1), b + 4 + i, 'turquesa', 3);
      p.px(fx + 9 - (i >> 1), b + 4 + i, 'turquesa', 1);
    }
    // The label: «De: / Para:», crossed out again and again.
    const lx = 33;
    const ly = y + 4;
    p.px(lx - 1, ly - 1, 'laton', 1);
    p.rect(lx, ly, 5, 8, 'crema', 1);
    p.rect(lx, ly, 5, 1, 'crema', 0);
    for (const j of [2, 4, 6]) p.rect(lx + 1, ly + j, 3, 1, 'granate', j === 4 ? 3 : 2);
    return p.outline();
  });
}

export const FICHADOR_W = 28;
export const FICHADOR_H = 52;

/**
 * El Reloj de Fichar: a wall time clock on the two legs of a stand. The dial is one enormous eye
 * with the hands for an eyebrow, the card slot a tight mouth with somebody's card for a tongue.
 */
export function makeFichador(): Canvas[] {
  return [0, 1].map((talk) => {
    const p = new Paint(FICHADOR_W, FICHADOR_H);
    // The stand: two thin legs and the feet.
    for (const x of [8, 18]) {
      p.rect(x, 38, 2, 11, 'acero', 3);
      p.px(x, 40, 'acero', 1);
      p.rect(x - 2, 48, 6, 2, 'goma', 2);
      p.rect(x - 2, 49, 6, 1, 'goma', 4);
    }
    p.rect(8, 43, 12, 1, 'acero', 4);
    // The body, and the bell on top: it rings when you are late, so it rings.
    p.ellipsoid(14.5, 4.5, 4, 3, 'laton', { dither: 0 });
    p.rect(13, 1, 2, 1, 'laton', 2);
    const { fx } = box34(p, 2, 7, 17, 32, 4, 'hojalata', { top: [1, 2], side: [5, 4], front: [2, 3, 4] });
    const w = 17;
    p.rect(fx, 7, w, 1, 'hojalata', 1);
    // The dial: rim, face, the hour marks, the eye.
    const cx = fx + 8.5;
    p.ellipsoid(cx, 17, 8, 8, 'hojalata', { dither: 0, bias: -0.3 });
    for (let y = 9; y < 26; y++) {
      for (let x = fx; x < fx + w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 17);
        if (d < 6.8) p.px(x, y, 'crema', d > 5.8 ? 2 : 0);
      }
    }
    for (const [x, y] of [[0, -5], [5, 0], [0, 5], [-5, 0]] as const) p.px(cx - 0.5 + x, 16.5 + y, 'hojalata', 5);
    if (talk) {
      // The lid half down, and the hands over it, five minutes later.
      p.rect(fx + 5, 16, 7, 3, 'pantalla', 5);
      p.raw(fx + 6, 17, SHINE);
      p.rect(fx + 3, 14, 11, 2, 'hojalata', 4);
      p.rect(fx + 3, 15, 11, 1, 'hojalata', 5);
    } else {
      p.rect(fx + 6, 14, 5, 6, 'pantalla', 5);
      p.rect(fx + 7, 13, 3, 8, 'pantalla', 5);
      p.rect(fx + 8, 18, 2, 2, 'pantalla', 3);
      p.raw(fx + 7, 14, SHINE);
      p.raw(fx + 8, 14, SHINE);
      // The hands: at ten past ten they would look kind; they are at ten to two, frowning.
      for (let i = 0; i < 4; i++) p.px(fx + 3 + i, 11 + (i >> 1), 'granate', 3);
      for (let i = 0; i < 4; i++) p.px(fx + 13 - i, 11 + (i >> 1), 'granate', 3);
    }
    // The slot and the card that comes out of it.
    p.rect(fx + 2, 27, 13, talk ? 5 : 3, 'goma', 4);
    p.rect(fx + 2, 27, 13, 1, 'goma', 1);
    for (let x = fx + 3; x < fx + 14; x++) for (let y = 28; y < (talk ? 31 : 29); y++) p.raw(x, y, INK);
    const card = talk ? 31 : 29;
    p.rect(fx + 5, card, 7, 7, 'crema', 1);
    p.rect(fx + 5, card, 7, 1, 'crema', 3);
    for (const j of [2, 4]) for (const i of [1, 3, 5]) p.px(fx + 5 + i, card + j, j === 4 && i === 5 ? 'granate' : 'azul', 3);
    // The maker's plate and a light that is always on.
    p.rect(fx + 14, 34, 2, 2, 'verde', 1);
    p.rect(fx + 1, 35, 3, 1, 'laton', 1);
    return p.outline();
  });
}

export const MOCHILA_W = 36;
export const MOCHILA_H = 48;

/**
 * La Mochila de Reparto: a delivery rider's thermal bag, a lime-green cube with reflective bands,
 * walking on its own in somebody else's trainers. The helmet sits crooked on the lid, the zip is the
 * mouth and the straps hang like arms with nothing to do.
 */
export function makeMochila(): Canvas[] {
  return [0, 1].map((talk) => {
    const p = new Paint(MOCHILA_W, MOCHILA_H);
    // Legs and trainers.
    for (const x of [12, 21]) {
      p.rect(x, 38, 3, 6, 'goma', 3);
      p.rect(x, 38, 1, 6, 'goma', 1);
      p.rect(x - 1, 43, 6, 3, 'rojo', 2);
      p.rect(x - 1, 43, 4, 1, 'rojo', 1);
      p.rect(x - 1, 45, 6, 1, 'crema', 1);
    }
    const y = 15 + talk;
    const h = 24 - talk;
    const { fx } = box34(p, 3, y, 22, h, 5, 'verde', { top: [1, 2], side: [4, 4], front: [1, 2, 3] });
    const w = 22;
    // The flap over the front, with its seam; the zip runs under it.
    p.rect(fx, y + 2, w, 1, 'verde', 3);
    // Reflective bands: one across, one down the side.
    p.rect(fx, y + h - 6, w, 3, 'acero', 1);
    p.rect(fx, y + h - 6, w, 1, 'acero', 0);
    p.rect(fx, y + h - 3, w, 1, 'verde', 4);
    for (let i = 0; i < 5; i++) p.rect(3 + i, y - 4 + i + h - 8, 1, 3, 'acero', 3);
    // Eyes: half shut, with bags under them.
    for (const ex of [fx + 3, fx + 13]) {
      p.rect(ex, y + 5, 6, 6, 'crema', 0);
      if (talk) {
        p.rect(ex, y + 5, 6, 5, 'verde', 2);
        p.rect(ex, y + 9, 6, 1, 'verde', 5);
      } else {
        p.rect(ex, y + 5, 6, 3, 'verde', 3);
        p.rect(ex, y + 7, 6, 1, 'verde', 5);
        p.rect(ex + 2, y + 8, 3, 3, 'pantalla', 5);
        p.raw(ex + 2, y + 8, SHINE);
      }
      p.rect(ex + 1, y + 12, 4, 1, 'verde', 4);
    }
    // The zip: shut, a line of teeth; open, a mouth with the foil lining inside.
    const m = talk ? 4 : 1;
    for (let j = 0; j < m; j++) for (let i = 0; i < 12; i++) p.raw(fx + 5 + i, y + 14 + j, INK);
    for (let i = 0; i < 12; i += 2) {
      p.px(fx + 5 + i, y + 13, 'laton', 1);
      p.px(fx + 6 + i, y + 14 + m, 'laton', 2);
    }
    if (talk) p.rect(fx + 8, y + 16, 6, 2, 'acero', 2);
    p.rect(fx + 17, y + 14, 2, 3, 'laton', 1);
    // A sticker of a star rating: one and a half.
    p.rect(fx + 1, y + h - 5, 1, 1, 'amarillo', 2);
    // The straps, hanging: one each side, with the buckle undone.
    for (let i = 0; i < 13; i++) {
      const sway = i > 8 ? 1 : 0;
      p.rect(fx + w + sway, y + 6 + i, 2, 1, 'goma', i < 2 ? 1 : 3);
      p.rect(1 - (i > 8 ? 1 : 0) + 1, y + 5 + i, 2, 1, 'goma', 4);
    }
    p.rect(fx + w, y + 19, 4, 2, 'acero', 2);
    // The helmet, a size too small, tipped to one side; its vents and the strap.
    const hy = y - 4;
    const helmet = new Paint(MOCHILA_W, MOCHILA_H);
    helmet.ellipsoid(fx + 9, hy + 1, 9, 8, 'crema', { dither: 0.15 });
    for (let yy = hy; yy < MOCHILA_H; yy++) for (let x = 0; x < MOCHILA_W; x++) helmet.erase(x, yy);
    p.stamp(helmet, 0, 0);
    p.rect(fx, hy, 18, 2, 'goma', 2);
    p.rect(fx, hy, 18, 1, 'goma', 1);
    for (const i of [4, 8, 12]) p.rect(fx + i, hy - 5, 2, 3, 'goma', 4);
    p.rect(fx + 18, hy, 3, 1, 'goma', 2);
    return p.outline();
  });
}

export const PEDIDO_W = 20;
export const PEDIDO_H = 18;

/** The Mochila's order, carried on the head: a brown paper bag with its ticket stapled on; as new, dented and crushed. */
export function makePedido(): Canvas[] {
  return [0, 1, 2].map((dents) => {
    const p = new Paint(PEDIDO_W, PEDIDO_H);
    const top = 3 + dents * 2;
    const h = 17 - top;
    for (let y = top; y < 17; y++) {
      const bulge = dents ? Math.round(Math.sin(((y - top) / h) * Math.PI) * dents) : 0;
      const lean = dents === 2 && y < top + 4 ? 1 : 0;
      for (let x = 4 - bulge + lean; x < 16 + bulge + lean; x++) p.px(x, y, 'carton', x < 7 - bulge ? 1 : x > 13 ? 3 : 2);
    }
    // The folded top, and the creases it has gathered.
    p.rect(4 + (dents === 2 ? 1 : 0), top, 12, 2, 'carton', 1);
    p.rect(4 + (dents === 2 ? 1 : 0), top + 2, 12, 1, 'carton', 4);
    for (let i = 0; i < dents * 4; i++) p.px(5 + ((i * 5) % 11), top + 4 + ((i * 3) % Math.max(1, h - 5)), 'carton', 4);
    // The ticket.
    p.rect(7, top + 1, 5, 6, 'crema', 0);
    for (const j of [2, 4]) p.rect(8, top + 1 + j, 3, 1, 'crema', 3);
    // Something is dripping.
    if (dents) p.rect(12, 14, 3, 2, 'oxido', 1);
    if (dents === 2) p.rect(6, 13, 3, 3, 'oxido', 2);
    return p.outline();
  });
}

export const CAJERO_W = 36;
export const CAJERO_H = 52;

/**
 * El Cajero Automático: a cash machine pulled out of the front of a branch, the bricks it was set in still
 * round its feet. The green screen is the face, under a hood like a raised eyebrow; the keypad, worn out at
 * the one, and the cash slot, a mouth with a note it will not let go of.
 */
export function makeCajero(): Canvas[] {
  return [0, 1].map((talk) => {
    const p = new Paint(CAJERO_W, CAJERO_H);
    // What came away with it: a few bricks and the pavement's bolts.
    for (const [x, y, w] of [[3, 46, 9], [13, 47, 8], [22, 46, 10], [6, 43, 5]] as const) {
      p.rect(x, y, w, 4, 'oxido', 1);
      p.rect(x, y, w, 1, 'oxido', 0);
      p.rect(x, y + 3, w, 1, 'oxido', 3);
    }
    const { fx } = box34(p, 2, 9, 25, 36, 5, 'azul', { top: [1, 2], side: [5, 4], front: [2, 3, 4] });
    const w = 25;
    // The bank's sign on top, lit, its name scraped off.
    p.rect(fx, 4, w, 7, 'azul', 4);
    p.rect(fx, 4, w, 1, 'azul', 2);
    p.rect(fx + 2, 6, 15, 3, 'crema', 0);
    for (const i of [3, 5, 8, 11, 14]) p.rect(fx + i, 7, i % 2 ? 1 : 2, 1, 'azul', 3);
    p.rect(fx + 19, 6, 4, 3, 'amarillo', 1);
    p.rect(fx + 20, 7, 2, 1, 'amarillo', 3);
    // The screen, in its frame, and the hood over it.
    p.rect(fx + 2, 12, 21, 14, 'azul', 5);
    p.rect(fx + 3, 13, 19, 12, 'pantalla', 5);
    p.rect(fx + 3, 24, 19, 1, 'pantalla', 4);
    for (const ex of [fx + 5, fx + 14]) {
      if (talk) {
        p.rect(ex, 18, 6, 2, 'verde', 1);
        p.px(ex, 17, 'verde', 2);
        p.px(ex + 5, 17, 'verde', 2);
      } else {
        p.rect(ex, 15, 6, 6, 'verde', 1);
        p.rect(ex, 15, 6, 1, 'verde', 0);
        // Half shut, looking sideways at whoever is behind in the queue.
        p.rect(ex, 15, 6, 2, 'verde', 3);
        p.rect(ex, 16, 6, 1, 'verde', 4);
        p.rect(ex + 1, 17, 3, 3, 'pantalla', 5);
        p.raw(ex + 1, 17, SHINE);
      }
    }
    p.rect(fx + 5, 22, 8 + talk * 4, 1, 'verde', 3);
    p.rect(fx + 1, 10, 23, 2, 'azul', 1);
    p.rect(fx + 1, 12, 23, 1, 'azul', 5);
    // The card slot, blinking, with somebody's card swallowed up to the corner.
    p.rect(fx + 16, 28, 7, 3, 'acero', 2);
    p.rect(fx + 17, 29, 5, 1, 'goma', 5);
    p.rect(fx + 18, 30, 3, 2, 'rojo', 2);
    p.px(fx + 23, 27, talk ? 'verde' : 'rojo', 1);
    // The keypad: the one, rubbed out.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      p.rect(fx + 2 + i * 3, 28 + j * 3, 2, 2, i === 3 ? (['rojo', 'amarillo', 'verde'] as const)[j]! : 'crema', i === 3 ? 2 : i + j === 0 ? 3 : 1);
    }
    // The cash slot and the note it is holding on to.
    const m = talk ? 4 : 2;
    p.rect(fx + 3, 38, 19, m + 2, 'acero', 2);
    p.rect(fx + 3, 38, 19, 1, 'acero', 0);
    for (let y = 39; y < 39 + m; y++) for (let x = fx + 4; x < fx + 21; x++) p.raw(x, y, INK);
    p.rect(fx + 8, 39 + (talk ? 2 : 1), 10, 3, 'menta', 1);
    p.rect(fx + 8, 41 + (talk ? 2 : 1), 10, 1, 'menta', 3);
    p.rect(fx + 12, 39 + (talk ? 2 : 1), 2, 2, 'menta', 4);
    // A sticker from some locksmith, as on all of them.
    p.rect(fx + 17, 33, 6, 3, 'amarillo', 1);
    p.rect(fx + 18, 34, 4, 1, 'rojo', 3);
    return p.outline();
  });
}
