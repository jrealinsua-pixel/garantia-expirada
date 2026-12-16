// «Letra Pequeña»: the game's own pixel font (uppercase only for now). 5 px caps, 2 rows above
// for accents and 1 below for descenders. Glyphs are drawn white with a 1 px dark outline so
// they read over any floor and can be tinted.
import { Canvas, type RGBA } from './canvas.ts';
import { K, WHITE } from './lib.ts';

const BODY: Record<string, string> = {
  A: '.#./#.#/###/#.#/#.#',
  B: '##./#.#/##./#.#/##.',
  C: '.##/#../#../#../.##',
  D: '##./#.#/#.#/#.#/##.',
  E: '###/#../##./#../###',
  F: '###/#../##./#../#..',
  G: '.##/#../#.#/#.#/.##',
  H: '#.#/#.#/###/#.#/#.#',
  I: '###/.#./.#./.#./###',
  J: '..#/..#/..#/#.#/.#.',
  K: '#.#/#.#/##./#.#/#.#',
  L: '#../#../#../#../###',
  M: '#...#/##.##/#.#.#/#...#/#...#',
  N: '#..#/##.#/#.##/#..#/#..#',
  O: '.#./#.#/#.#/#.#/.#.',
  P: '##./#.#/##./#../#..',
  Q: '.#./#.#/#.#/#.#/.#.',
  R: '##./#.#/##./#.#/#.#',
  S: '.##/#../.#./..#/##.',
  T: '###/.#./.#./.#./.#.',
  U: '#.#/#.#/#.#/#.#/###',
  V: '#.#/#.#/#.#/#.#/.#.',
  W: '#...#/#...#/#.#.#/##.##/#...#',
  X: '#.#/#.#/.#./#.#/#.#',
  Y: '#.#/#.#/.#./.#./.#.',
  Z: '###/..#/.#./#../###',
  '0': '###/#.#/#.#/#.#/###',
  '1': '.#./##./.#./.#./###',
  '2': '##./..#/.#./#../###',
  '3': '##./..#/.#./..#/##.',
  '4': '#.#/#.#/###/..#/..#',
  '5': '###/#../##./..#/##.',
  '6': '.##/#../###/#.#/###',
  '7': '###/..#/.#./.#./.#.',
  '8': '###/#.#/###/#.#/###',
  '9': '###/#.#/###/..#/##.',
  '.': '././././#',
  ':': './#/./#/.',
  '·': '././#/./.',
  '!': '#/#/#/./#',
  '¡': '#/./#/#/#',
  '?': '##./..#/.#./.../.#.',
  '¿': '.#./.../.#./#../.##',
  '-': '.../.../###/.../...',
  '+': '.../.#./###/.#./...',
  '=': '.../###/.../###/...',
  '×': '.../#.#/.#./#.#/...',
  '%': '#.#/..#/.#./#../#.#',
  '/': '..#/..#/.#./#../#..',
  '(': '.#/#./#./#./.#',
  ')': '#./.#/.#/.#/#.',
  "'": '#/#/././.',
  '"': '#.#/#.#/.../.../...',
  '«': '..../.#.#/#.#./.#.#/....',
  '»': '..../#.#./.#.#/#.#./....',
  '€': '.###/#.../###./#.../.###',
};

// Two rows above the body.
const ACCENT: Record<string, [string, string]> = {
  Á: ['A', '..#/.#.'],
  É: ['E', '..#/.#.'],
  Í: ['I', '..#/.#.'],
  Ó: ['O', '..#/.#.'],
  Ú: ['U', '..#/.#.'],
  Ü: ['U', '#.#/...'],
  Ñ: ['N', '.#.#/#.#.'],
};

export const FONT_H = 8;
export const FONT_LINE = 10;
const SPACE = 2;

export interface Glyph {
  w: number;
  /** 8 rows: 2 accent rows, 5 body rows, 1 descender row. */
  rows: string[];
}

function glyph(ch: string): Glyph | null {
  let top = ['', ''];
  let body = BODY[ch];
  const acc = ACCENT[ch];
  if (acc) {
    body = BODY[acc[0]];
    top = acc[1].split('/');
  }
  let bottom = '';
  if (ch === ',' || ch === ';') {
    body = ch === ',' ? '././././#' : './#/././#';
    bottom = '#';
  }
  // Its tail hangs below the line: inside the letter it was an O.
  if (ch === 'Q') bottom = '.##';
  if (!body) return null;
  const b = body.split('/');
  const w = Math.max(...b.map((r) => r.length), ...top.map((r) => r.length));
  const pad = (r: string): string => r.padEnd(w, '.');
  return { w, rows: [pad(top[0]!), pad(top[1]!), ...b.map(pad), pad(bottom)] };
}

export const GLYPHS: Map<string, Glyph> = new Map();
for (const ch of [...Object.keys(BODY), ...Object.keys(ACCENT), ',', ';']) {
  const g = glyph(ch);
  if (g) GLYPHS.set(ch, g);
}

export const FONT_CHARS = [...GLYPHS.keys()];

/** Normalises text for this uppercase-only font. */
export function fontText(s: string): string {
  return s.toLocaleUpperCase('es-ES');
}

export function textWidth(s: string): number {
  let w = 0;
  for (const ch of fontText(s)) w += ch === ' ' ? SPACE + 1 : (GLYPHS.get(ch)?.w ?? 3) + 1;
  return Math.max(0, w - 1);
}

/**
 * Atlas with one cell per glyph (outlined), laid out in a single row.
 * Each cell is (w + 2) x (FONT_H + 2); `cells` gives the x of each cell.
 */
export function buildFontAtlas(fill: RGBA = WHITE, line: RGBA = K): { canvas: Canvas; cells: Map<string, { x: number; w: number }> } {
  const cells = new Map<string, { x: number; w: number }>();
  let total = 0;
  for (const [ch, g] of GLYPHS) {
    cells.set(ch, { x: total, w: g.w + 2 });
    total += g.w + 2;
  }
  const cv = new Canvas(total, FONT_H + 2);
  for (const [ch, g] of GLYPHS) {
    const cx = cells.get(ch)!.x;
    g.rows.forEach((row, y) => [...row].forEach((p, x) => p === '#' && cv.set(cx + 1 + x, 1 + y, fill)));
  }
  // Outline inside each cell only.
  const out = cv.clone();
  for (const [ch, g] of GLYPHS) {
    const cx = cells.get(ch)!.x;
    for (let y = 0; y < FONT_H + 2; y++) {
      for (let x = cx; x < cx + g.w + 2; x++) {
        if (cv.get(x, y)[3] > 0) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx!;
          const ny = y + dy!;
          return nx >= cx && nx < cx + g.w + 2 && ny >= 0 && ny < FONT_H + 2 && cv.get(nx, ny)[3] > 0;
        });
        if (near) out.put(x, y, line);
      }
    }
  }
  return { canvas: out, cells };
}

/**
 * Word wrap for this font: `s` in lines no wider than `maxW` px when drawn `scale` times its
 * size (a single word wider than that gets a line to itself). `\n` always breaks.
 */
export function wrapLines(s: string, maxW: number, scale = 1): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(' ').filter((w) => w !== '')) {
      const next = line ? `${line} ${word}` : word;
      if (line && textWidth(next) * scale > maxW) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** A drawing in black and white: `true` where there is ink. */
export type Mask = boolean[][];

/**
 * Twice the size without the stairs (the EPX rule): a corner pixel takes its two neighbours'
 * colour when they agree, so diagonals come out slanted and letters round, all on the grid.
 */
export function epx(m: Mask): Mask {
  const h = m.length;
  const w = m[0]?.length ?? 0;
  const at = (x: number, y: number): boolean => m[y]?.[x] ?? false;
  const out: Mask = Array.from({ length: h * 2 }, () => new Array<boolean>(w * 2).fill(false));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      const [a, b, c, d] = [at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
      out[y * 2]![x * 2] = c === a && c !== d && a !== b ? a : p;
      out[y * 2]![x * 2 + 1] = a === b && a !== c && b !== d ? b : p;
      out[y * 2 + 1]![x * 2] = d === c && d !== b && c !== a ? c : p;
      out[y * 2 + 1]![x * 2 + 1] = b === d && b !== a && d !== c ? d : p;
    }
  }
  return out;
}

/**
 * Twice the size, joining the diagonals but keeping every square corner: without those, a D was
 * an O and a U was a V.
 */
export const smooth = (m: Mask): Mask => {
  const full = twice(m);
  return epx(m).map((r, y) => r.map((p, x) => p || full[y]![x]!));
};

/** Twice the size, square by square. */
const twice = (m: Mask): Mask => m.flatMap((r) => [0, 1].map(() => r.flatMap((p) => [p, p])));

/** The ink of one glyph, with `pad` empty px round it. */
export function glyphMask(g: Glyph, pad = 0): Mask {
  const blank = (n: number): boolean[] => new Array<boolean>(n).fill(false);
  const rows = g.rows.map((r) => [...blank(pad), ...[...r].map((p) => p === '#'), ...blank(pad)]);
  return [...Array.from({ length: pad }, () => blank(g.w + pad * 2)), ...rows, ...Array.from({ length: pad }, () => blank(g.w + pad * 2))];
}

/**
 * The big face («Texto grande», the titles): the same letters at exactly twice the size, so every
 * layout measured with `textWidth(...) * 2` still holds, but smoothed (`smooth`), with the lower
 * half a tone darker and a fine outline that is thicker underneath. White, to be tinted.
 */
export function buildBigFontAtlas(line: RGBA = K): { canvas: Canvas; cells: Map<string, { x: number; w: number }> } {
  const cells = new Map<string, { x: number; w: number }>();
  let total = 0;
  for (const [ch, g] of GLYPHS) {
    cells.set(ch, { x: total, w: (g.w + 2) * 2 });
    total += (g.w + 2) * 2;
  }
  const H = (FONT_H + 2) * 2;
  const cv = new Canvas(total, H);
  const low: RGBA = [228, 222, 234, 255];
  for (const [ch, g] of GLYPHS) {
    // A plus sign, smoothed, is a diamond: that one just grows.
    const m = ch === '+' ? twice(glyphMask(g, 1)) : smooth(glyphMask(g, 1));
    const { x: cx, w } = cells.get(ch)!;
    const at = (x: number, y: number): boolean => m[y]?.[x] ?? false;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < w; x++) {
        // The caps go from row 6 to row 15: the light stops a bit over the middle.
        if (at(x, y)) cv.put(cx + x, y, y >= 11 ? low : WHITE);
        else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x, y - 2) || at(x - 1, y - 1) || at(x + 1, y - 1)) cv.put(cx + x, y, line);
      }
    }
  }
  return { canvas: cv, cells };
}
