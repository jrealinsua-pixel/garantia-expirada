// The true ending (M12 (5)), in the new style (M14c (a14), docs/ESTILO_ARTE.md «El final verdadero»):
// what the Servicio Técnico does with the product once the Trituradora has fallen. The refurbished
// box (its back, its front open and closed, with a cellophane window so whichever product is inside
// shows through), the green «Reacondicionado» sticker, the nitrile glove that swaps the heating
// element, the spray bar of the wash, and the warehouse shelf of floor 1 where it ends up, among
// others like it, at the price of a new one.
import { Canvas, hx, type RGBA } from '../../src/art/canvas.ts';
import { LOOSE, loose } from '../../src/art/almacen-estanterias.ts';
import { INK, MATERIALS, SHINE, type Material, type Ramp6 } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { pixels } from './armas-nuevo.ts';

/** The box, a size up from the shop's (the toaster, 40x41, fits inside). */
export const BOX_W = 60;
export const BOX_H = 60;
/** Where the product's sprite goes inside the box (its top-left, in box pixels). */
export const BOX_SLOT = { x: 14, y: 12 } as const;
/** Frames of the box sheet, in order. */
export const BOX_FRAMES = ['fondo', 'abierta', 'cerrada', 'fondo-cerrada'] as const;

type Key = Record<string, readonly [Material, number]>;
const KEY: Key = {
  w: ['abs', 0], v: ['abs', 1], u: ['abs', 2], t: ['abs', 3], s: ['abs', 4],
  K: ['carton', 5], k: ['carton', 4], c: ['carton', 3],
  r: ['granate', 1], R: ['granate', 2], q: ['granate', 3],
  g: ['verde', 1], h: ['verde', 2], H: ['verde', 3], G: ['verde', 4],
  y: ['amarillo', 1], Y: ['amarillo', 2], z: ['amarillo', 3],
  a: ['goma', 2], b: ['goma', 4],
  l: ['laton', 1], L: ['laton', 2],
};
const art = (p: Paint, x: number, y: number, rows: readonly string[]): void => pixels(p, x, y, rows, KEY);

// Box geometry: front face on the right, the side face on the left, the top a parallelogram.
const BX = 2;
const BY = 10;
const BW = 54;
const BH = 48;
const SW = 12;
const TH = 8;
/** The left edge of the front face, and the rows where it starts and ends. */
const FX = BX + SW;
const FY = BY + TH;
const FOOT = BY + BH;

/** The cellophane window on the front face (box pixels). */
const WIN = { x: FX + 6, y: FY + 4, w: 28, h: 24 } as const;

/** How far the top face leans in at row `j`. */
const lean = (j: number): number => Math.floor((TH - j) / 2);

/** The cellophane: mostly see-through, a faint cold tint, the glint of the workshop's tube and a crease. */
function cellophane(cv: Canvas): void {
  const tint = (x: number, y: number, a: number): void => {
    if (x >= WIN.x && x < WIN.x + WIN.w && y >= WIN.y && y < WIN.y + WIN.h) cv.put(x, y, [SHINE[0], SHINE[1], SHINE[2], a]);
  };
  for (let y = WIN.y; y < WIN.y + WIN.h; y++) for (let x = WIN.x; x < WIN.x + WIN.w; x++) cv.put(x, y, hx('#b6dcea', 30));
  for (let i = 0; i < 10; i++) {
    for (let k = 0; k < 3; k++) tint(WIN.x + 2 + i + k, WIN.y + 11 - i, 130 - k * 24);
    if (i < 7) tint(WIN.x + 18 + i, WIN.y + WIN.h - 2 - i, 110);
  }
  // Along the top and the left, the shadow of the cardboard's thickness.
  for (let x = WIN.x; x < WIN.x + WIN.w; x++) cv.put(x, WIN.y, hx('#35202e', 150));
  for (let y = WIN.y + 1; y < WIN.y + WIN.h; y++) cv.put(WIN.x, y, hx('#35202e', 110));
}

/** What is behind the product: the inside of the box and (open) its back flap standing up. */
function makeBack(flap: boolean): Canvas {
  const p = new Paint(BOX_W, BOX_H);
  if (flap) {
    for (let j = 0; j < 9; j++) p.rect(BX + 4 + Math.floor(j / 3), BY - 8 + j, BW - 8, 1, 'carton', j === 0 ? 0 : j < 7 ? 1 : 2);
    // The fold, and the strip of glue that did not quite hold.
    p.rect(BX + 14, BY - 5, 20, 1, 'carton', 2);
  }
  // The inside: lit a little from the opening, darker the deeper it goes, with its corrugation.
  for (let y = BY + 1; y < BY + BH - 5; y++) {
    const d = y < BY + 3 ? 2 : y < BY + 12 ? 3 : y < BY + BH - 14 ? 4 : 5;
    p.rect(BX + 4, y, BW - 6, 1, 'carton', d);
  }
  for (let x = BX + 8; x < BX + BW - 4; x += 4) p.rect(x, BY + 4, 1, BH - 18, 'carton', 4);
  for (let x = BX + 5; x < BX + BW - 3; x += 2) p.px(x, BY + 1, 'carton', 0);
  return p.outline();
}

/** The front: side, front and (closed) top, with the window cut out; open, the flaps lie out to the sides. */
function makeFront(closed: boolean): Canvas {
  const p = new Paint(BOX_W, BOX_H);
  // The side, in the shade: lighter towards the edge that catches the light.
  for (let y = BY + 2; y < FOOT; y++) {
    for (let x = BX; x < FX; x++) {
      if (y < FY && x < BX + lean(y - BY)) continue;
      p.px(x, y, 'carton', y === FOOT - 1 || x === FX - 1 ? 4 : x === BX ? 2 : 3);
    }
  }
  // The front: the lip on top, the edge on the left, the right and the foot a tone down.
  for (let y = FY; y < FOOT; y++) {
    for (let x = FX; x < BX + BW; x++) {
      const t = y === FY || x === FX ? 0 : x >= BX + BW - 2 || y >= FOOT - 2 ? 2 : 1;
      p.px(x, y, 'carton', t);
    }
  }
  // The brand stripe along the bottom, Rojo Oferta, as on every Megamarket box.
  p.rect(FX, FOOT - 10, BW - SW, 5, 'granate', 2);
  p.rect(FX, FOOT - 10, BW - SW, 1, 'granate', 1);
  p.rect(FX, FOOT - 6, BW - SW, 1, 'granate', 3);
  p.rect(FX, FOOT - 5, BW - SW, 1, 'abs', 1);
  // The «features», printed on it, unreadable on purpose; and their asterisk.
  for (let i = 0; i < 4; i++) p.rect(FX + 4 + i * 8, FOOT - 8, i % 2 ? 4 : 6, 1, 'abs', 1);
  art(p, FX + 36, FOOT - 9, ['w.w', '.w.', 'w.w']);
  // The window's printed frame: in shade above, lit below.
  for (let x = WIN.x - 1; x <= WIN.x + WIN.w; x++) {
    p.px(x, WIN.y - 1, 'carton', 3);
    p.px(x, WIN.y + WIN.h, 'carton', 0);
  }
  for (let y = WIN.y - 1; y < WIN.y + WIN.h; y++) {
    p.px(WIN.x - 1, y, 'carton', 3);
    p.px(WIN.x + WIN.w, y, 'carton', 0);
  }
  // On the side: this way up (pointing down, like every box in the building), the glass already
  // broken, and the label of the last return, its barcode crossed out.
  art(p, BX + 2, FY + 3, ['.K...K.', '.K...K.', '.K...K.', 'KKK.KKK', '.K...K.']);
  art(p, BX + 3, FY + 13, ['KK.KK', 'K.K.K', 'KK..K', '.KKK.', '..K..', '..K..', '.KKK.']);
  art(p, BX + 2, FY + 26, ['wwwwwwwv', 'wKwKKwKv', 'rKwKKwKv', 'wrrKKwKv', 'wKwrrwKv', 'wKwKKrrv', 'uuuuuuuu']);
  // The top.
  for (let j = 0; j < TH; j++) {
    for (let x = BX + lean(j); x < BX + BW; x++) {
      if (j === 0 || closed || x < BX + lean(j) + 2 || x >= BX + BW - 2) p.px(x, BY + j, 'carton', j === 0 ? 0 : 1);
      else p.erase(x, BY + j);
    }
  }
  if (closed) {
    // The two flaps meet in the middle: the seam, its lit lip, and the tape over it and down the front.
    const mid = BY + Math.floor(TH / 2);
    for (let x = BX + 3; x < BX + BW - 1; x++) {
      p.px(x, mid, 'carton', 3);
      p.px(x, mid + 1, 'carton', 0);
    }
    for (let j = 0; j < TH; j++) {
      for (let i = 0; i < 8; i++) p.px(FX + 11 + lean(j) + i, BY + j, 'haya', i === 0 ? 0 : i === 5 ? 0 : 1);
    }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) if (j < 3 || i % 2 === 0) p.px(FX + 11 + i, FY + j, 'haya', i === 0 || i === 5 ? 1 : 2);
  } else {
    // The front flap folded down over the front, and the side one out to the left.
    p.rect(FX + 1, FY - 1, BW - SW - 2, 1, 'carton', 0);
    p.rect(FX + 1, FY, BW - SW - 2, 2, 'carton', 2);
    p.rect(FX + 1, FY + 2, BW - SW - 2, 1, 'carton', 3);
    for (let j = 0; j < 7; j++) p.rect(BX - Math.min(1, j), BY + 1 + j, 3, 1, 'carton', j < 2 ? 1 : 2);
  }
  for (let y = WIN.y; y < WIN.y + WIN.h; y++) for (let x = WIN.x; x < WIN.x + WIN.w; x++) p.erase(x, y);
  const out = p.outline();
  cellophane(out);
  return out;
}

/** The refurbished box: back, front open, front closed, and the back once closed (no flap). 60x60 each. */
export function makeEndingBox(): Canvas[] {
  return [makeBack(true), makeFront(false), makeFront(true), makeBack(false)];
}

/** The green sticker slapped on the closed box: the Servicio Técnico's tick, its «text», and a corner already peeling. 26x14. */
export function makeEndingSticker(): Canvas {
  const p = new Paint(26, 14);
  p.rect(1, 1, 24, 12, 'verde', 2);
  p.rect(1, 1, 24, 1, 'verde', 1);
  p.rect(1, 1, 1, 12, 'verde', 1);
  p.rect(1, 12, 24, 1, 'verde', 3);
  p.rect(24, 1, 1, 12, 'verde', 3);
  art(p, 3, 3, [
    '..wwww..',
    '.wwwwwH.',
    'wwwwwHHu',
    'wHwwHHwu',
    'wHHHHwwu',
    'wwHHwwwu',
    '.wwwwuu.',
    '..uuuu..',
  ]);
  art(p, 12, 3, ['wwwwwwwwww', 'wwwwwwwwwv', '..........', 'wwvwwwvw..', '..........', 'vwwvwv....', '..........', 'g.gg.g.gg.']);
  // The corner that peels, with its white back.
  p.erase(24, 1);
  art(p, 21, 1, ['uvw.', '.uvw', '..ut']);
  return p.outline();
}

/**
 * The glove that swaps the heating element: a big nitrile hand coming in from the right, fingers
 * pinched round the element. Frame 0 holds the old one (burnt black, a crumb of toast still on it),
 * frame 1 the replacement (thinner, shinier, «of equal or lesser quality»). 34x24.
 */
export function makeEndingGlove(): Canvas[] {
  return [0, 1].map((f) => {
    const p = new Paint(34, 24);
    // The element hangs below the pinch: a coil wound on a mica card.
    const card: Material = f === 0 ? 'quemada' : 'crema';
    for (let y = 8; y < 23; y++) for (let x = 3; x < 9; x++) p.px(x, y, card, 1 + (x === 3 ? -1 : 0) + (x === 8 ? 1 : 0) + (y === 22 ? 1 : 0));
    for (let y = 9; y < 22; y++) {
      if (y % 3 === 2) continue;
      for (let x = 3; x < 9; x++) p.px(x, y, f === 0 ? 'quemada' : 'amarillo', f === 0 ? (y % 3 === 0 ? 3 : 4) : y % 3 === 0 ? 1 : 3);
    }
    if (f === 0) {
      // Burnt through in the middle, with a crumb of somebody's breakfast.
      p.erase(5, 16);
      p.erase(6, 15);
      p.px(8, 18, 'tostada', 2);
      p.px(9, 18, 'tostada', 3);
      p.px(8, 19, 'tostada', 3);
    } else {
      // Shiny new, its price sticker still on.
      p.raw(4, 12, SHINE);
      p.raw(7, 18, SHINE);
      p.rect(3, 19, 4, 3, 'granate', 2);
      p.rect(4, 20, 2, 1, 'abs', 0);
    }
    // The arm: the white coat, its cuff, and the glove's rolled rim.
    for (let y = 4; y < 15; y++) for (let x = 25; x < 34; x++) p.px(x, y, 'abs', (y < 6 ? 0 : y < 10 ? 1 : y < 13 ? 2 : 3) + (x === 25 ? 1 : 0));
    for (const x of [28, 31]) p.rect(x, 8, 1, 4, 'abs', 3);
    p.cylinderH(21, 2, 4, 14, 'azul');
    p.rect(24, 3, 1, 12, 'azul', 4);
    // The hand: the back of it, the thumb over the card's top edge, three curled fingers in front.
    p.ellipsoid(16, 9, 7, 6.5, 'azul', { dither: 0, bias: 0.06 });
    p.ellipsoid(9, 4.5, 4.5, 2.6, 'azul', { dither: 0, bias: 0.1 });
    for (const fy of [8.5, 12, 15]) {
      p.ellipsoid(10, fy, fy === 15 ? 3.6 : 4.4, 1.9, 'azul', { dither: 0, bias: 0.06 });
    }
    for (const [x, y, w] of [[7, 7, 7], [6, 10, 8], [7, 13, 7]] as const) p.rect(x, y, w, 1, 'azul', 5);
    // The creases of nitrile a size too big.
    for (const [x, y] of [[18, 5], [19, 6], [20, 7], [17, 13], [18, 12], [20, 11]] as const) p.px(x, y, 'azul', 4);
    p.raw(13, 5, SHINE);
    p.raw(14, 5, SHINE);
    return p.outline();
  });
}

/** The spray bar of the wash: a steel pipe with five nozzles (at 12 + 16n: FinalScene's water comes out of them) and its hose. 96x12. */
export function makeEndingSprayBar(): Canvas {
  const p = new Paint(96, 12);
  p.cylinderH(84, 2, 12, 4, 'granate');
  for (let x = 86; x < 96; x += 3) p.rect(x, 2, 1, 4, 'granate', 4);
  p.cylinderH(4, 1, 78, 6, 'acero');
  // Clamps, the coupling, and the sticker that says it passed.
  for (const x of [3, 41, 80]) {
    p.rect(x, 1, 4, 6, 'acero', 3);
    p.rect(x, 1, 4, 1, 'acero', 1);
    p.rect(x, 6, 4, 1, 'acero', 5);
    p.px(x + 1, 3, 'acero', 0);
    p.px(x + 2, 4, 'acero', 5);
  }
  for (let i = 0; i < 5; i++) art(p, 10 + i * 16, 7, ['ylLL', '.lL.', '.bb.']);
  art(p, 69, 2, ['hhhhH', 'hwhwH', 'HHwHG']);
  // Lime, from all the ones before.
  for (const [x, y] of [[20, 6], [21, 6], [37, 6], [53, 6], [54, 6], [66, 6]] as const) p.px(x, y, 'crema', 2);
  return p.outline();
}

/**
 * Another product on the shelf, refurbished too: its box with the same stripe in another colour, and
 * whoever it is looking out of the window, with the green dot.
 */
function otherBox(p: Paint, x: number, y: number, w: number, h: number, band: Material, n: number): void {
  const sw = Math.max(5, Math.floor(w / 4));
  for (let j = 0; j < 5; j++) for (let i = Math.floor((5 - j) / 2); i < w; i++) p.px(x + i, y + j, 'carton', j === 0 ? 0 : 1);
  p.rect(x + sw + 3, y, 5, 5, 'haya', 1);
  for (let j = 3; j < h; j++) for (let i = 0; i < sw; i++) if (j > 4 || i >= Math.floor((5 - j) / 2)) p.px(x + i, y + j, 'carton', i === sw - 1 || j === h - 1 ? 4 : 3);
  for (let j = 5; j < h; j++) for (let i = sw; i < w; i++) p.px(x + i, y + j, 'carton', j === 5 || i === sw ? 0 : i >= w - 2 || j === h - 1 ? 2 : 1);
  p.rect(x + sw, y + h - 6, w - sw, 3, band, 2);
  p.rect(x + sw, y + h - 6, w - sw, 1, band, 1);
  art(p, x + 1, y + 9, sw > 6 ? ['.K.K', '.K.K', 'KKKKK'] : ['.K.', '.K.', 'KKK']);
  // The window, and the product standing on its floor.
  const wx = x + sw + 2;
  const ww = w - sw - 5;
  const wy = y + 8;
  const wh = h - 17;
  p.rect(wx - 1, wy - 1, ww + 2, wh + 2, 'carton', 3);
  p.rect(wx, wy, ww, wh, 'carton', 4);
  p.rect(wx, wy + wh - 2, ww, 2, 'carton', 5);
  const fits = LOOSE.filter((it) => it.art[0]!.length <= ww && it.art.length <= wh - 1);
  const it = fits[(n * 3) % Math.max(1, fits.length)];
  if (it) loose(p.cv, it, MATERIALS[it.ramps[n % it.ramps.length]!] as Ramp6, wx + Math.floor((ww - it.art[0]!.length) / 2), wy + wh - 1 - it.art.length, 0);
  for (let i = 0; i < 4; i++) p.raw(wx + 1 + i, wy + 4 - i, MATERIALS.vidrio[2]!);
  // The sticker.
  art(p, x + w - 9, y + h - 9, ['hhhhhhH', 'hwwhwwH', 'HHHHHHG']);
}

export const SHELF_W = 236;
export const SHELF_H = 132;
/** Where the toaster's box stands on the shelf: the gap on the middle beam (its bottom-centre). */
export const SHELF_SLOT = { x: 118, y: 108 } as const;

/**
 * The shelf of floor 1 where the box ends up: two bays of pallet racking, other refurbished boxes
 * on both beams, a gap in the middle of the bottom one for the toaster's, and the red «Reacondicionados»
 * header card (written over by the scene). 236x132.
 */
export function makeEndingShelf(): Canvas {
  const p = new Paint(SHELF_W, SHELF_H);
  const beams = [52, 108];
  // Punched steel uprights, like the ones along the back wall of the warehouse, on their feet.
  for (const x of [4, 116, 226]) {
    for (let y = 6; y < SHELF_H - 2; y++) for (let i = 0; i < 6; i++) p.px(x + i, y, 'azul', [3, 3, 4, 4, 5, 5][i]!);
    for (let y = 11; y < SHELF_H - 6; y += 6) {
      p.rect(x + 2, y, 2, 2, 'azul', 6);
      p.px(x + 2, y + 2, 'azul', 3);
    }
    p.rect(x - 2, SHELF_H - 4, 10, 2, 'acero', 3);
    p.px(x - 1, SHELF_H - 4, 'acero', 1);
  }
  // The other products, before the beams (they stand on them).
  const bands: readonly Material[] = ['azul', 'violeta', 'mostaza', 'turquesa', 'fucsia'];
  let n = 0;
  const tags: Array<{ x: number; y: number }> = [];
  for (const by of beams) {
    let x = 12;
    while (x < 222) {
      const w = 26 + ((n * 7) % 9);
      const h = 31 + ((n * 5) % 9);
      // The gap for the product's box in the middle of the bottom beam.
      if (by === beams[1] && x + w > SHELF_SLOT.x - 34 && x < SHELF_SLOT.x + 34) {
        x = SHELF_SLOT.x + 34;
        continue;
      }
      if (x + w > 224) break;
      if (x < 123 && x + w > 114) {
        x = 124;
        continue;
      }
      otherBox(p, x, by - h, w, h, bands[n % bands.length]!, n);
      tags.push({ x: x + Math.floor(w / 2) - 4, y: by + 1 });
      x += w + 2;
      n++;
    }
  }
  // The beams, in the warehouse's mustard, with a hook at every upright and everyone's price.
  for (const by of beams) {
    for (let j = 0; j < 6; j++) p.rect(2, by + j, SHELF_W - 4, 1, 'mostaza', [1, 2, 2, 3, 3, 5][j]!);
    for (const x of [4, 116, 226]) art(p, x + 1, by + 1, ['bbbb', 'b..b', 'bbbb']);
  }
  for (const t of tags) art(p, t.x, t.y, ['wwwwwwwv', 'wRRwRRwv', 'uuuuuuuu']);
  // The header card on top, Rojo Oferta, hung from the uprights (the scene writes on it).
  p.rect(74, 0, 88, 12, 'granate', 2);
  p.rect(74, 0, 88, 1, 'granate', 1);
  p.rect(74, 10, 88, 2, 'granate', 4);
  for (const x of [76, 158]) p.px(x, 2, 'acero', 1);
  const out = p.outline();
  // Where the feet stand.
  const floor: RGBA = [INK[0], INK[1], INK[2], 130];
  for (const x of [4, 116, 226]) out.rect(x - 2, SHELF_H - 1, 11, 1, floor);
  return out;
}
