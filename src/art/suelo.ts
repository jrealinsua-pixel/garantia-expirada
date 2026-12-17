// M14c (a9d): the small things on every floor in the new style: the litter (receipts, screws, keys,
// bricks, drawing pins…), what is painted on the floor (words, arrows, bays, safety lines) and what lies
// on it (doormats, carpets, cables, frost, cobwebs). Used by the room painter (src/art/room.ts).
//
// Same rule as always: low contrast and no bullet colours. Litter has no outline, only the shadow it
// throws, and sinks further into the ink than the junk in the corners (DECOR_DIM). Paint wears off in
// clumps (`worn`), never in a regular pattern: a missing pixel every five made the words unreadable.
import { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { LETTERS } from './decor.ts';
import { INK, MATERIALS, mix } from './paleta.ts';
import { shade, stencil, stencilWidth } from './warehouse.ts';

const M = MATERIALS;

/** How far litter sinks towards the ink. */
export const LITTER_DIM = 0.36;

// ---------------------------------------------------------------------------------------------
// Litter

export interface Litter {
  name: string;
  /** Its drawings, rows of decor.ts letters; one is picked, and it may lie the other way round. */
  art: ReadonlyArray<readonly string[]>;
}

/** On every floor: nobody in this building keeps a receipt. */
export const RECEIPT: Litter = {
  name: 'recibo',
  art: [
    ['wwwwwww', 'weewewW', 'wwwwwWW'],
    ['.wwww', '.weww', 'wwww.', 'weeW.', 'WWW..'],
    ['.ww..', 'wWwew', 'wwwWw', '.eWW.'],
  ],
};

export const LITTER: readonly (readonly Litter[])[] = [
  [
    { name: 'tornillo', art: [['a......', 'AaSaSaA', 'D......'], ['aa....', 'ASa...', '..Sa..', '...Sa.', '....SA']] },
    { name: 'tuerca', art: [['.aaA.', 'aD.DA', 'A...S', '.ASS.']] },
    { name: 'etiqueta', art: [['.yyyyyy', 'yDyRRyY', '.YYYYYY']] },
    { name: 'fleje', art: [['..bbbb..', '.B....b.', 'B......b', '.B....b.', '..BBb...', '.....BB.']] },
    { name: 'grapas', art: [['aaaaaa', 'S....S', '......', '.aaaaa', '.S...S']] },
  ],
  [
    { name: 'tecla', art: [['.ggggg.', 'ggwgggG', 'gwgwggG', 'ggggggG', 'GGGGGGG'], ['.WwwwW.', 'WwwkwwW', 'WwkwwwW', 'WwwwwwW', 'eeeeeee']] },
    { name: 'memoria', art: [['bbbbbaa', 'bwwbbaS', 'BBBBBSS'], ['rrrrraa', 'rwwrraS', 'QQQQQSS']] },
    { name: 'tarjeta', art: [['gggg.', 'gwwgg', 'ggggg', 'glglg', 'GLGLG']] },
    { name: 'brida', art: [['wW......', 'wwwwwwww', 'eW.....W']] },
    { name: 'chip', art: [['.l.l.l.', 'GGGGGGG', 'GgGGGGG', 'GGGGGGG', '.L.L.L.']] },
  ],
  [
    { name: 'pieza-suelta', art: [['rRrRrR', 'rrrrrR', 'QQQQQQ'], ['bBbB', 'bbbB', 'bBbB', 'NNNN'], ['vVvVvVvV', 'vvvvvvvV', 'VVVVVVVV']] },
    { name: 'puzle', art: [['..bb...', 'bbbbb..', 'bbvbbbb', 'bvvvbbb', 'BBBBB..'], ['..yy..', 'yyyyyy', 'yyyyyy', 'yy..yy', 'YY..YY']] },
    { name: 'cera', art: [['rrrrrrrp', 'wwrrwwrR', 'QQQQQQQ.'], ['vvvvvvv.', 'wwvvwwvv', 'VVVVVVV.']] },
    { name: 'canica', art: [['.vv.', 'vwvV', 'vvVV', '.VV.'], ['.bb.', 'bwbB', 'bbBB', '.BB.']] },
    { name: 'pila', art: [['llgggggg.', 'llggggggA', 'LLGGGGGG.']] },
  ],
  [
    { name: 'post-it', art: [['yyyyyy', 'yGGGyy', 'yyyyyy', 'yGGyyY', 'yyyYY.'], ['pppppp', 'pGGGGp', 'pppppp', 'pGGppP', 'pppPP.']] },
    { name: 'clip', art: [['.aaaaaa.', 'a.....AA', 'a.aaaA.A', 'aA....A.', '.AAAAA..']] },
    { name: 'chincheta', art: [['.rrr..', 'rrrrR.', 'rrrRQa', '.RQQ.A'], ['.bbb..', 'bbbbB.', 'bbbBNa', '.BNN.A']] },
    { name: 'goma-elastica', art: [['..hhhh..', '.H....h.', 'H......h', '.H...hh.', '..HHH...']] },
    { name: 'capucha', art: [['NBbbbbb', 'NBBBBBb', '.N.....']] },
  ],
  [
    { name: 'turno', art: [['wwwww', 'wGGGw', 'wGGGw', 'wwwww', 'wWWww', 'wwwwW'], ['ppppp.', 'pGGGpp', 'ppppPp', 'pPPppP', '.ppppP']] },
    { name: 'cono', art: [['wwwwwww', 'WwwwwwW', '.WwwwW.', '..eWe..']] },
    { name: 'moneda', art: [['.lll.', 'lLllL', 'lllLL', '.LLL.']] },
    { name: 'folleto', art: [['wwwbbbb', 'wewbwwb', 'wwwbbbb', 'wewbbbB', 'WWWBBBB']] },
    { name: 'boli', art: [['S.S.S....', '.S.S.bbbb', '......NNNa']] },
  ],
  [
    { name: 'tornillo', art: [['a......', 'AaSaSaA', 'D......'], ['aa....', 'ASa...', '..Sa..', '...Sa.', '....SA']] },
    { name: 'muelle', art: [['.a.a.a.a', 'aSaSaSaS', 'S.S.S.S.'], ['aa....', 'SSa...', '.SSa..', '..SSa.', '...SSA']] },
    { name: 'arandela', art: [['.aaa.', 'a...A', 'A...S', '.SSS.']] },
    { name: 'pegatina', art: [['vvvvvvv', 'vvvvwvv', 'vwvwvvV', 'vvwvvVV', 'VVVVVV.']] },
    { name: 'condensador', art: [['bbbbbBaa.', 'bwwbbBS..', 'BBBBBNaaa']] },
    { name: 'resistencia', art: [['..hyhrh..', 'aahyhrhaa', '..HYHQH..']] },
  ],
];

/** One piece of litter as a canvas, sunk into the ink. */
export function litterPiece(rng: Rng, l: Litter): Canvas {
  const art = rng.pick(l.art);
  const w = Math.max(...art.map((r) => r.length));
  const flip = rng.chance(0.5);
  const cv = new Canvas(w, art.length);
  art.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const c = LETTERS[ch];
      if (c) cv.put(flip ? w - 1 - x : x, y, mix(c, INK, LITTER_DIM));
    }),
  );
  return cv;
}

/** Puts it on the floor with the thin shadow of something that lies flat. */
export function putLitter(S: Canvas, p: Canvas, x: number, y: number): void {
  for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (p.get(i, j)[3] > 0 && !(j + 1 < p.h && p.get(i, j + 1)[3] > 0)) S.set(x + i, y + j + 1, [INK[0], INK[1], INK[2], 95]);
  S.blit(p, x, y);
}

/** A network cable somebody coiled, once; its plug still on. */
const CABLE: readonly string[] = [
  '...ggggggg......',
  '.gggGGGGGggg....',
  'ggG..ggg..Ggg...',
  'gG.gggGggg.Gg...',
  'GgG..GGG..gGG...',
  '.GGggggggggG....',
  '...GGGGGGGGggwwa',
  '............GWWA',
];
export const CABLE_W = 16;
export const CABLE_H = CABLE.length;
export const cable = (rng: Rng): Canvas => litterPiece(rng, { name: 'cable', art: [CABLE] });

// ---------------------------------------------------------------------------------------------
// Paint

/** Wear at a pixel (0–1): smooth noise in clumps of about 4 px, the same every time for a place. */
export function worn(x: number, y: number): number {
  const at = (i: number, j: number): number => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const [u, v] = [x / 4, y / 4];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const s = (t: number): number => t * t * (3 - 2 * t);
  const [a, b] = [s(u - i), s(v - j)];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

/** A pixel of floor paint: whole, half gone or gone, by the wear of the place. `keep`: never quite gone (letters). */
function paint(S: Canvas, x: number, y: number, c: RGBA, keep = false): void {
  if (x < 0 || y < 0 || x >= S.w || y >= S.h || S.get(x, y)[3] === 0) return;
  const w = worn(x, y);
  const k = w < 0.62 ? 1 : w < 0.74 || keep ? 0.5 : 0;
  if (k) S.set(x, y, [c[0], c[1], c[2], Math.round(c[3] * k)]);
}

/** A word sprayed through a stencil. */
export function floorWord(S: Canvas, x: number, y: number, text: string, c: RGBA): void {
  const tw = stencilWidth(text);
  const g = new Canvas(tw, 9);
  stencil(g, 0, 2, text, [c[0], c[1], c[2], 255]);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < tw; i++) if (g.get(i, j)[3] > 0) paint(S, x + i, y + j - 2, c, true);
}

/** Three chevrons at a door, the one at the tip the brightest; (x, y) is the tip. */
export function chevrons(S: Canvas, x: number, y: number, dir: string, c: RGBA): void {
  const put = (u: number, v: number, a: number): void => {
    const [px, py] = dir === 'N' ? [x + u, y + v] : dir === 'S' ? [x + u, y - v] : dir === 'W' ? [x + v, y + u] : [x - v, y + u];
    paint(S, px, py, [c[0], c[1], c[2], Math.round(c[3] * a)], true);
  };
  for (let k = 0; k < 3; k++) {
    for (let i = -5; i <= 5; i++) for (let t = 0; t < 3; t++) put(i, k * 6 + Math.abs(i) + t, [1.15, 0.85, 0.55][k]!);
  }
}

/** A painted bay: solid corners, broken sides, wide hatching and its name on a clean strip. */
export function bay(S: Canvas, x: number, y: number, w: number, h: number, label: string, c: RGBA): void {
  const faint: RGBA = [c[0], c[1], c[2], Math.round(c[3] * 0.3)];
  const tw = stencilWidth(label);
  const lx = x + Math.floor((w - tw) / 2);
  const ly = y + Math.floor(h / 2) - 3;
  const label_ = (px: number, py: number): boolean => px >= lx - 4 && px < lx + tw + 4 && py >= ly - 4 && py < ly + 9;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [px, py] = [x + i, y + j];
      const rim = Math.min(i, w - 1 - i, j, h - 1 - j);
      if (rim < 2) {
        const along = j < 2 || j >= h - 2 ? i : j;
        const len = j < 2 || j >= h - 2 ? w : h;
        const corner = along < 9 || along >= len - 9;
        if (corner || Math.floor(along / 5) % 2 === 0) paint(S, px, py, c);
      } else if (rim > 3 && !label_(px, py) && (px + py) % 12 < 4) paint(S, px, py, faint);
    }
  }
  floorWord(S, lx, ly, label, [c[0], c[1], c[2], Math.min(255, Math.round(c[3] * 1.25))]);
}

/** The safety line round the room, 2 px wide, in strokes; `r` is its rectangle. */
export function safetyLine(S: Canvas, r: { x0: number; y0: number; x1: number; y1: number }, c: RGBA): void {
  const stroke = (a: number): boolean => a % 24 < 15;
  for (let x = r.x0; x < r.x1; x++) {
    if (!stroke(x)) continue;
    for (const y of [r.y0, r.y0 + 1, r.y1 - 1, r.y1]) paint(S, x, y, c);
  }
  for (let y = r.y0; y <= r.y1; y++) {
    if (!stroke(y)) continue;
    for (const x of [r.x0, r.x0 + 1, r.x1 - 2, r.x1 - 1]) paint(S, x, y, c);
  }
}

/** A solid painted stretch (the yellow line of Atención al Cliente, the workshop's walkway). */
export function stripe(S: Canvas, x: number, y: number, w: number, h: number, c: RGBA): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) paint(S, i, j, c);
}

/** The tracks of the forklift: two bands of tread in herringbone, `len` px long. */
export function tyreTracks(S: Canvas, x: number, y: number, len: number, vertical: boolean): void {
  for (let i = 0; i < len; i++) {
    for (const off of [0, 11]) {
      for (let k = 0; k < 5; k++) {
        if ((i + Math.abs(k - 2)) % 5 >= 3) continue;
        const [px, py] = vertical ? [x + off + k, y + i] : [x + i, y + off + k];
        // Fainter in stretches: the rubber does not print evenly.
        const a = 52 - Math.round(worn(px >> 2, py >> 2) * 40);
        S.set(px, py, [INK[0], INK[1], INK[2], a]);
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// What lies on the floor

/** A doormat, 13 px deep: coir in a rubber frame, trodden pale in the middle, one corner turned up. */
export function doormat(S: Canvas, x: number, y: number, w: number, text: string, base: RGBA, ink: RGBA, dark: RGBA): void {
  S.rect(x + 1, y + 13, w, 1, [INK[0], INK[1], INK[2], 110]);
  S.rect(x, y, w, 13, dark);
  S.rect(x, y, w, 1, shade(dark, 14));
  for (let j = 1; j < 12; j++) {
    for (let i = 1; i < w - 1; i++) {
      const trodden = ((i - w / 2) / (w * 0.42)) ** 2 + ((j - 6) / 7) ** 2 < 1 ? 6 : 0;
      S.put(x + i, y + j, shade(base, ((i + j * 2) % 4 === 0 ? -12 : (i * 3 + j) % 5 === 0 ? 8 : 0) + trodden));
    }
  }
  const tw = stencilWidth(text);
  const tx = x + Math.floor((w - tw) / 2);
  stencil(S, tx, y + 5, text, shade(dark, 4));
  stencil(S, tx, y + 4, text, ink);
  // The corner everybody trips over.
  for (const [i, j] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [1, 3]] as const) S.put(x + w - 1 - i, y + j, shade(dark, i + j === 4 ? 34 : 22));
}

/** A carpet: a border of two bands with a diamond every few px, the pile in rows, a fringe at both ends. */
export function carpet(S: Canvas, x: number, y: number, w: number, h: number, base: RGBA, trim: RGBA): void {
  const dim = mix(trim, base, 0.45);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const rim = Math.min(i, w - 1 - i, j, h - 1 - j);
      let c: RGBA = shade(base, (j % 2 ? -3 : 0) + ((i * 5 + j * 3) % 11 === 0 ? 7 : 0));
      if (rim === 0) c = shade(base, -18);
      else if (rim === 2) c = trim;
      else if (rim === 6) c = dim;
      else if (rim > 2 && rim < 6) {
        // The diamonds run along the border, between the two bands.
        const along = Math.min(i, w - 1 - i) < Math.min(j, h - 1 - j) ? j : i;
        c = Math.abs((along % 6) - 3) + Math.abs(rim - 4) === 1 ? shade(base, 26) : shade(base, -8);
      } else if (rim > 6 && (i - (w >> 1) + 600) % 12 === 0 && (j + 2) % 12 === 0) c = dim;
      else if (rim > 6 && Math.abs(((i - (w >> 1) + 606) % 12) - 6) + Math.abs(((j + 8) % 12) - 6) === 5) c = shade(base, 12);
      S.set(x + i, y + j, c);
    }
  }
  // The fringe, and the shadow under the near edge and the right one.
  for (let i = 1; i < w - 1; i += 2) {
    S.set(x + i, y - 1, dim);
    S.set(x + i, y + h, dim);
  }
  S.rect(x + 1, y + h + 1, w, 1, [INK[0], INK[1], INK[2], 90]);
  S.rect(x + w, y + 1, 1, h, [INK[0], INK[1], INK[2], 90]);
}

/** Frost creeping over the floor: a thin crust in clumps, brighter at its edge, with needles. */
export function frost(S: Canvas, rng: Rng, cx: number, cy: number, r: number): void {
  const seed = rng.int(0, 999);
  const solid = (i: number, j: number): boolean => {
    const d = Math.sqrt((i / r) ** 2 + (j / (r * 0.6)) ** 2);
    return d < 0.45 + worn(i * 0.7 + seed, j * 0.9 + seed) * 0.6;
  };
  const [a, b] = [M.cian[1]!, M.cian[0]!];
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      if (!solid(i, j)) continue;
      const edge = !solid(i - 1, j) || !solid(i, j - 1);
      S.set(cx + i, cy + j, edge ? [b[0], b[1], b[2], 70] : [a[0], a[1], a[2], (i + j * 2) % 5 === 0 ? 44 : 26]);
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = cx + rng.int(-r >> 1, r >> 1);
    const y = cy + rng.int(-r >> 2, r >> 2);
    for (const [i, j, t] of [[0, 0, 130], [1, 0, 70], [-1, 0, 70], [0, 1, 70], [0, -1, 70], [2, 0, 34], [-2, 0, 34], [0, 2, 34], [0, -2, 34]] as const) S.set(x + i, y + j, [b[0], b[1], b[2], t]);
  }
}

/** A cobweb in a corner, sagging between its threads; `sx`/`sy` give which way it opens (+1 or −1). */
export function cobweb(S: Canvas, x: number, y: number, sx: number, sy: number): void {
  const done = new Set<string>();
  const dot = (u: number, v: number, a: number): void => {
    const [i, j] = [Math.round(u), Math.round(v)];
    if (done.has(`${i},${j}`)) return;
    done.add(`${i},${j}`);
    const c = M.acero[1]!;
    S.set(x + sx * i, y + sy * j, [c[0], c[1], c[2], a]);
  };
  const N = 4;
  const R = 19;
  const ray = (k: number): number => (k / N) * (Math.PI / 2);
  for (let k = 0; k <= N; k++) for (let r = 0; r < R - (k % 2) * 3; r += 0.5) dot(Math.cos(ray(k)) * r, Math.sin(ray(k)) * r, 92);
  // The rings hang in between: pulled in halfway from one thread to the next; the last one is torn.
  for (const r of [5, 9, 13, 16]) {
    for (let k = 0; k < N; k++) {
      if (r === 16 && k === 2) continue;
      for (let t = 0; t <= 1; t += 0.05) {
        const a = ray(k) + t * (ray(k + 1) - ray(k));
        const rr = r * (1 - 0.16 * Math.sin(t * Math.PI));
        dot(Math.cos(a) * rr, Math.sin(a) * rr, 66);
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// What changes from one floor of the store to the next

export interface FloorLook {
  /** Words, arrows and bays. */
  paint: RGBA;
  /** The safety line. */
  line: RGBA;
  /** Names for a painted bay. */
  bays: readonly string[];
  litter: readonly Litter[];
  /** The doormat: its word, coir, ink and rubber. */
  mat: readonly [string, string, string, string];
  /** The shop's carpet: pile and trim. */
  carpet: readonly [string, string];
}

const over = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], a];

/** One per floor (1–6). */
export const FLOOR_LOOKS: readonly FloorLook[] = [
  {
    paint: over(M.mostaza[2]!, 118), line: over(M.mostaza[2]!, 104), litter: LITTER[0]!,
    bays: ['CARGA', 'DESCARGA', 'DESCARTES', 'MERMA'],
    mat: ['BIENVENIDO', '#5a3a2c', '#c9a26a', '#2e1e18'], carpet: ['#7a2a34', '#b08a3c'],
  },
  {
    paint: over(M.menta[2]!, 112), line: over(M.menta[3]!, 100), litter: LITTER[1]!,
    bays: ['DEMO', 'EXPOSICIÓN', 'SIN STOCK', 'AGOTADO'],
    mat: ['CONECTANDO', '#26384a', '#8fb8d8', '#141e28'], carpet: ['#2a4a7a', '#9aa2c0'],
  },
  {
    paint: over(M.rosa[2]!, 120), line: over(M.rosa[3]!, 96), litter: LITTER[2]!,
    bays: ['ZONA DE JUEGO', 'NO TOCAR', 'AGOTADO', 'DEMO'],
    mat: ['A JUGAR', '#6a3a52', '#f2c0d0', '#341c2a'], carpet: ['#6a2f5a', '#e0b23c'],
  },
  {
    paint: over(M.abs[2]!, 100), line: over(M.abs[3]!, 84), litter: LITTER[3]!,
    bays: ['PUESTO LIBRE', 'NO RESERVAR', 'REUNIÓN 5 MIN'],
    mat: ['FICHE AQUÍ', '#33343e', '#b8bcc8', '#1a1a20'], carpet: ['#2f3f5f', '#9aa0aa'],
  },
  {
    paint: over(M.mostaza[1]!, 108), line: over(M.servicio[0]!, 84), litter: LITTER[4]!,
    bays: ['ESPERE AQUÍ', 'COLA', 'NO PASAR'],
    mat: ['COJA NÚMERO', '#22303e', '#a9cbf2', '#121a24'], carpet: ['#4a2a3a', '#c9b44a'],
  },
  {
    paint: over(M.verde[2]!, 128), line: over(M.mostaza[2]!, 92), litter: LITTER[5]!,
    bays: ['EN REPARACIÓN', 'SIN PIEZA', 'DIAGNÓSTICO'],
    mat: ['TRAIGA CITA', '#2a2c24', '#9ad08e', '#14150f'], carpet: ['#2a3a2c', '#8c9088'],
  },
];
