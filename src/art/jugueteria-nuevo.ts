// M14c (a8d): floor 3 (Juguetería) in the new style (docs/ESTILO_ARTE.md): the jigsaw foam mats
// with their thickness (lit lip, shadowed side, a deep groove round every tab) and their
// variations, the quilted soft-play padding of the side and front walls (`ciruela`), the foam
// border along them, the height chart, the cloud wallpaper peeling off the back wall, the two
// shelves of toys nobody has bought (boxed, with the price crossed out, or loose and waiting),
// the bunting and the lamps, and the free-standing toy shelves. Used by src/art/room.ts for
// level 3; the colours of the mats and the decoration on top stay in src/art/jugueteria.ts.
//
// Every toy here is ours: no character from anywhere. Same rules as the other floors: the floor
// dark and flat, the goods in the middle and low tones of their ramps.
import type { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, SHINE, bayer, mix, type Material, type Ramp6 } from './paleta.ts';
import { EVA, bigLetter, type MatVariant } from './jugueteria.ts';
import { stencilWidth } from './warehouse.ts';
import type { UnitSides } from './almacen-estanterias.ts';

const T = 24;
const C = MATERIALS.ciruela;
const AC = MATERIALS.acero;
const CR = MATERIALS.crema;
const M = MATERIALS.muro;
const WARM = MATERIALS.tostada[0]!;
const DEEP = C[6]!;
/** The foam's deepest shadow: reddish brown, not the walls' plum, so that the floor stays the warm one of the store. */
export const FOAM_DEEP = mix(MATERIALS.tostada[5]!, INK, 0.5);

/** The tones of a mat, from its colour: lit lip, face, low (the shadowed edge), groove. */
export function foam(base: RGBA): { lit: RGBA; face: RGBA; soft: RGBA; low: RGBA; groove: RGBA } {
  return { lit: mix(base, WARM, 0.17), face: base, soft: mix(base, WARM, 0.06), low: mix(base, FOAM_DEEP, 0.32), groove: mix(base, FOAM_DEEP, 0.72) };
}

/** A foam mat: flat face, the groove on its top and left, a lit lip inside it, the shadowed edge at the bottom and right. */
export function mat(S: Canvas, rng: Rng, x: number, y: number, base: RGBA): void {
  const f = foam(base);
  S.rect(x, y, T, T, f.face);
  for (let k = 0; k < T; k++) {
    S.put(x + k, y, f.groove);
    S.put(x, y + k, f.groove);
    if (k === 0) continue;
    S.put(x + k, y + 1, f.lit);
    S.put(x + 1, y + k, f.lit);
    S.put(x + k, y + T - 1, f.low);
    S.put(x + T - 1, y + k, f.low);
  }
  // The dents of somebody's knees, now and then.
  if (rng.chance(0.25)) {
    const dx = x + rng.int(6, 14);
    const dy = y + rng.int(6, 15);
    for (let i = 0; i < 4; i++) S.put(dx + i, dy, f.low);
    for (let i = 0; i < 4; i++) S.put(dx + i, dy + 2, f.soft);
    S.rect(dx, dy + 1, 4, 1, mix(f.face, f.low, 0.5));
  }
}

/** Where a mat is missing: the concrete, the thickness of the neighbours' foam, and the beads of glue it left. */
export function missingMat(S: Canvas, rng: Rng, x: number, y: number): void {
  // Warmer than the warehouse's concrete: years of carpet glue and juice.
  const slab = (i: number): RGBA => mix(M[i]!, MATERIALS.carton[5]!, 0.4);
  S.rect(x, y, T, T, slab(3));
  for (let k = 0; k < T; k++) {
    for (let d = 0; d < 3; d++) {
      const c = d === 0 ? DEEP : d === 1 ? slab(6) : slab(5);
      if (k >= d) {
        S.put(x + k, y + d, c);
        S.put(x + d, y + k, c);
      }
    }
  }
  const glue = mix(MATERIALS.mostaza[3]!, slab(3), 0.55);
  // Three wavy beads of glue, broken where the mat took some with it.
  for (let b = 0; b < 3; b++) {
    const gy = y + 7 + b * 5;
    for (let i = 5; i < T - 3; i++) {
      if (rng.chance(0.22)) continue;
      const wy = gy + Math.round(Math.sin((i + b * 3) / 2.2));
      S.put(x + i, wy, glue);
      if (i % 3 !== 0) S.put(x + i, wy + 1, slab(5));
    }
  }
}

/**
 * The jigsaw tab between two mats: a knob of `from` pushed into the next one, round-headed, with
 * a lit lip on top and the groove all round. (x, y) is the point on the shared edge; dx/dy the
 * direction it pushes in.
 */
export function matTab(S: Canvas, x: number, y: number, dx: number, dy: number, from: RGBA): void {
  const f = foam(from);
  // (u along the edge, v into the neighbour): a neck of 2 and a round head of 6 × 4.
  const shape = new Set<string>();
  const add = (u: number, v: number): void => void shape.add(`${u},${v}`);
  for (const u of [-1, 0]) for (const v of [-1, 0, 1]) add(u, v);
  for (let v = 1; v <= 4; v++) for (let u = v === 1 || v === 4 ? -2 : -3; u <= (v === 1 || v === 4 ? 1 : 2); u++) add(u, v);
  const at = (u: number, v: number): [number, number] => (dx !== 0 ? [x + (dx > 0 ? v : -1 - v), y + u] : [x + u, y + (dy > 0 ? v : -1 - v)]);
  const cells = [...shape].map((k) => k.split(',').map(Number) as [number, number]);
  const mine = new Set(cells.map(([u, v]) => at(u, v).join()));
  // The groove first (every neighbour pixel that is not the tab), then the tab.
  for (const [u, v] of cells) {
    if (v < 1) continue;
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const p = at(u + du, v + dv);
      if (!mine.has(p.join()) && v + dv >= 0) S.put(p[0], p[1], mix(S.get(p[0], p[1]), FOAM_DEEP, 0.65));
    }
  }
  for (const [u, v] of cells) {
    const [px, py] = at(u, v);
    const up = !mine.has(`${px},${py - 1}`);
    const down = !mine.has(`${px},${py + 1}`);
    S.put(px, py, v >= 1 && up ? f.lit : v >= 1 && down ? f.low : f.face);
  }
}

export function paintMat(S: Canvas, rng: Rng, x: number, y: number, base: RGBA, v: MatVariant): void {
  const f = foam(base);
  switch (v) {
    case 'letter': {
      // Alphabet mat: the letter is a loose piece, so it has a groove above it and a lit lip below.
      const ch = rng.pick([...'ABCDEFGHIJKLMNOPRSTUVZ0123456789']);
      const lx = x + Math.floor((T - stencilWidth(ch) * 2) / 2);
      const ly = y + 4;
      bigLetter(S, lx + 1, ly + 1, ch, f.lit);
      bigLetter(S, lx - 1, ly - 1, ch, f.groove);
      bigLetter(S, lx, ly, ch, f.low);
      break;
    }
    case 'chewed': {
      // Somebody small tested it with their teeth: a scalloped bite out of one side.
      const right = rng.chance(0.5);
      const cy = y + rng.int(8, 15);
      const r = rng.int(4, 5);
      for (const [ox, oy, q] of [[0, 0, r], [0, -r, r - 2], [0, r, r - 2]] as const) {
        for (let j = -q; j <= q; j++) {
          for (let i = 0; i <= q; i++) {
            const d = i * i + j * j;
            if (d > q * q + 1) continue;
            const px = right ? x + T - 1 - i - ox : x + 1 + i + ox;
            const py = cy + oy + j;
            if (py <= y + 1 || py >= y + T - 1) continue;
            S.put(px, py, d > (q - 1) * (q - 1) ? f.groove : M[4]!);
          }
        }
      }
      break;
    }
    case 'faded': {
      // Bleached by years of shop-window sun, except where something stood and kept its colour.
      const pale = mix(base, CR[2]!, 0.09);
      const bx = x + rng.int(5, 9);
      const by = y + rng.int(5, 9);
      const w = rng.int(8, 11);
      const own = f.face.join();
      for (let j = 2; j < T - 1; j++) {
        for (let i = 2; i < T - 1; i++) {
          const kept = x + i >= bx && x + i < bx + w && y + j >= by && y + j < by + w;
          if (!kept && S.get(x + i, y + j).join() === own) S.put(x + i, y + j, pale);
        }
      }
      break;
    }
    case 'sticker': {
      // A reward star («¡Muy bien!»), one point peeling off.
      const sx = x + rng.int(6, T - 14);
      const sy = y + rng.int(6, T - 13);
      const gold = mix(MATERIALS.mostaza[2]!, base, 0.35);
      const dark = mix(MATERIALS.mostaza[4]!, base, 0.3);
      ['...#...', '..##o..', '#####oo', '.####o.', '..##oo.', '.##.oo.', '.#...o.'].forEach((row, j) => {
        for (let i = 0; i < 7; i++) if (row[i] !== '.') S.put(sx + i, sy + j, row[i] === '#' ? gold : dark);
      });
      S.put(sx + 5, sy + 6, mix(CR[1]!, base, 0.3));
      break;
    }
    default:
  }
}

/** The top of the side and front walls: quilted soft-play padding, diamonds of 24 px with a button where they meet. */
export function wallTop(S: Canvas, x: number, y: number): void {
  for (let j = y; j < y + T; j++) {
    for (let i = x; i < x + T; i++) {
      const u = (i + j) % T;
      const v = (((i - j) % T) + T) % T;
      let t = 4;
      if (u === 0 || v === 0) t = 6;
      else if (u <= 2 && v > 1) t = 3;
      else if (u >= T - 3 || v >= T - 2) t = 5;
      S.put(i, j, C[t]!);
    }
  }
  for (const [i, j] of [[x, y], [x + 12, y + 12]] as const) {
    S.put(i, j, C[1]!);
    S.put(i + 1, j, C[2]!);
    S.put(i, j + 1, C[2]!);
    S.put(i + 1, j + 1, C[5]!);
  }
}

/** The border pieces of the mats along the walls (5 px): a colour every 12 px, rounded, the teeth against the wall. */
export function skirting(S: Canvas, x: number, y: number, w: number, h: number, vertical: boolean, flip = false): void {
  const len = vertical ? h : w;
  for (let i = 0; i < len; i++) {
    const f = foam(EVA[Math.floor(i / 12) % EVA.length]!.c);
    const e = i % 12;
    for (let k = 0; k < 5; k++) {
      let c = k === 0 ? f.lit : k < 3 ? mix(f.face, f.lit, 0.4) : k === 3 ? f.face : e % 4 < 2 ? f.low : DEEP;
      if (e === 11) c = f.groove;
      if (vertical) S.put(x + (flip ? 4 - k : k), y + i, c);
      else S.put(x + i, y + k, c);
    }
  }
}

/** The corner cap of the border: a foam ball (5 × 5). */
export function cornerBall(S: Canvas, x: number, y: number): void {
  const R = MATERIALS.mostaza;
  ['.222.', '21233', '22333', '23334', '.344.'].forEach((row, j) => {
    for (let i = 0; i < 5; i++) S.put(x + i, y + j, row[i] === '.' ? DEEP : mix(R[Number(row[i])]!, C[4]!, 0.3));
  });
}

/** The height chart on a side wall (5 px), a colour per tile: «Si mides más que esto, ya no es tu planta». */
export function heightChart(S: Canvas, x: number, y0: number, y1: number, skip: (y: number) => boolean): void {
  const R: readonly Ramp6[] = [MATERIALS.granate, MATERIALS.mostaza, MATERIALS.verde, MATERIALS.azul];
  for (let y = y0; y < y1; y++) {
    if (skip(y)) continue;
    const r = R[Math.floor((y - y0) / 24) % R.length]!;
    const tone = (i: number): RGBA => mix(r[i]!, C[4]!, 0.3);
    S.put(x, y, tone(2));
    for (let i = 1; i < 4; i++) S.put(x + i, y, tone(3));
    S.put(x + 4, y, tone(4));
    S.put(x + 5, y, C[6]!);
    const m = (y - y0) % 24;
    if (m % 4 === 0) for (let i = 0; i < (m === 0 ? 4 : m === 12 ? 3 : 2); i++) S.put(x + i, y, CR[2]!);
  }
}

/** A child's drawing taped to the wall (12 × 11): the sun, the grass, and the family: two people and a toaster. */
export function kidDrawing(S: Canvas, rng: Rng, x: number, y: number): void {
  for (let j = 0; j < 11; j++) for (let i = 0; i < 12; i++) S.put(x + i, y + j, i === 11 || j === 10 ? CR[4]! : j === 0 ? CR[1]! : CR[2]!);
  const sun = MATERIALS.amarillo[2]!;
  for (const [i, j] of [[1, 1], [2, 1], [1, 2], [4, 1], [1, 4], [3, 3]] as const) S.put(x + i, y + j, sun);
  for (let i = 0; i < 11; i++) S.put(x + i, y + 9, MATERIALS.verde[3]!);
  const tall = rng.pick([MATERIALS.azul[3]!, MATERIALS.violeta[3]!, MATERIALS.granate[3]!]);
  for (let j = 4; j < 9; j++) S.put(x + 4, y + j, tall);
  S.put(x + 3, y + 6, tall);
  S.put(x + 5, y + 6, tall);
  for (let j = 6; j < 9; j++) S.put(x + 7, y + j, MATERIALS.granate[2]!);
  S.rect(x + 8, y + 7, 2, 2, AC[4]!);
  S.put(x + 5, y, MATERIALS.granate[2]!);
}

// ---------------------------------------------------------------------------------------------
// The back wall.

/** Tones of the wallpaper: a dusty sky and its clouds. */
const SKY = [mix(MATERIALS.azul[6]!, MATERIALS.suelo[3]!, 0.6), mix(MATERIALS.azul[6]!, C[5]!, 0.45), mix(MATERIALS.suelo[1]!, C[2]!, 0.35), mix(MATERIALS.suelo[2]!, C[3]!, 0.4)] as const;

/** The cloud wallpaper (rows 0–46), in strips, peeling: the paper curls off and the plaster shows. */
export function wallpaper(S: Canvas, rng: Rng, x0: number, x1: number): void {
  for (let y = 0; y < 47; y++) for (let x = x0; x < x1; x++) S.put(x, y, (x - x0) % 32 === 0 ? SKY[1] : SKY[0]);
  for (let cx = x0 + rng.int(6, 20); cx < x1 - 12; cx += rng.int(26, 44)) {
    const cy = rng.pick([17, 21, 34, 37]);
    const puffs = [[-6, 0, 3], [-1, -2, 4], [5, 0, 3]] as const;
    for (const [tone, dy] of [[3, 0], [2, -1]] as const) {
      for (const [px, py, r] of puffs) {
        const rr = r - (tone === 2 ? 1 : 0);
        for (let j = -rr; j <= rr; j++) {
          for (let i = -rr; i <= rr; i++) {
            const X = cx + px + i;
            const Y = cy + py + j + dy;
            if (i * i + j * j <= rr * rr + 1 && Y <= cy + 1 && X >= x0 && X < x1) S.put(X, Y, SKY[tone]);
          }
        }
      }
    }
  }
  const plaster = MATERIALS.carton[5]!;
  for (let px = x0 + rng.int(30, 90); px < x1 - 20; px += rng.int(110, 190)) {
    const ph = rng.int(14, 30);
    for (let y = 0; y < ph; y++) for (let i = 0; i < 12; i++) S.put(px + i, y, i === 0 ? mix(plaster, INK, 0.5) : (i * 7 + y * 3) % 17 === 0 ? MATERIALS.carton[4]! : plaster);
    // The curl: the back of the paper, rolled, and its shadow.
    for (let i = 0; i < 12; i++) {
      S.put(px + i, ph, CR[4]!);
      S.put(px + i, ph + 1, CR[5]!);
      S.put(px + i, ph + 2, SKY[1]);
    }
  }
}

/** A loose toy. Digits: tones of its own ramp; letters, see LETTERS. */
interface Toy {
  name: string;
  ramps: readonly Material[];
  art: readonly string[];
}

const LETTERS: Readonly<Record<string, RGBA>> = {
  r: MATERIALS.granate[2]!,
  R: MATERIALS.granate[4]!,
  b: MATERIALS.azul[3]!,
  B: MATERIALS.azul[4]!,
  y: MATERIALS.mostaza[2]!,
  Y: MATERIALS.mostaza[3]!,
  w: CR[2]!,
  W: CR[4]!,
  o: MATERIALS.tostada[2]!,
  c: MATERIALS.cian[3]!,
  a: AC[3]!,
  G: MATERIALS.goma[3]!,
  k: INK,
};

export const TOYS: readonly Toy[] = [
  {
    name: 'oso',
    ramps: ['haya', 'carton', 'cartulina'],
    art: ['.12....23..', '1222222233.', '.12222223..', '.12k22k23..', '.122kk223..', '..222333...', '.12222233..', '1212rr2323.', '2.122233.3.', '..122233...', '.112..233..'],
  },
  {
    name: 'pato',
    ramps: ['mostaza'],
    art: ['..111.....', '.12k22....', 'ooo222....', '..1222...2', '.122222223', '1222233223', '.122222333', '..333334..'],
  },
  {
    name: 'pelota',
    ramps: ['granate'],
    art: ['..rrww..', '.rrrwwb.', 'rrrwwwbb', 'rrrwwbbB', 'yyywwbbB', 'yyyywbBB', '.yyyYbB.', '..YYBB..'],
  },
  {
    name: 'robot',
    ramps: ['hojalata', 'acero', 'violeta'],
    art: ['....r....', '....a....', '.1111112.', '.1cc2cc3.', '.1222223.', '..23334..', '111111123', '2.1yy23.3', '2.12223.3', '..23334..', '.122.233.'],
  },
  {
    name: 'camion',
    ramps: ['granate', 'turquesa', 'verde'],
    art: ['.......1111...', 'yyyyyy.1cc2...', 'YYYYYY11cc223.', 'aaaaaa12222234', '22222222222234', '33333333333334', '.kGGk....kGGk.', '..kk......kk..'],
  },
  {
    name: 'cohete',
    ramps: ['abs', 'crema'],
    art: ['...r...', '..rrR..', '..122..', '.12223.', '.1cc23.', '.1cc23.', '.12223.', '.12223.', 'r12223R', 'rr233RR', 'r..y..R', '...Y...'],
  },
  {
    name: 'cubos',
    ramps: ['azul'],
    art: ['..rrrR...', '..rwrR...', '..rrrR...', '..RRRR...', 'bbbB.yyyY', 'bwbB.ywyY', 'bbbB.yyyY', 'BBBB.YYYY'],
  },
  {
    name: 'muelle',
    ramps: ['violeta', 'turquesa', 'granate'],
    art: ['..rrr....', '.rwwwr...', '..kwk....', '..wrw....', '...w.....', '..a.a....', '...a.a...', '..a.a....', '111111123', '1yy2yy233', '122y22233', '233333334'],
  },
  {
    name: 'casita',
    ramps: ['cartulina', 'turquesa', 'granate'],
    art: [
      '......1......', '.....122.....', '....12223....', '...1222223...', '..122222223..', '.12222222233.', '.wwwwwwwwwwW.',
      '.wccwwwwccwW.', '.wccwwwwccwW.', '.wwwwrrwwwwW.', '.wwwwrrwwwwW.', '.WWWWRRWWWWW.',
    ],
  },
  {
    name: 'dinosaurio',
    ramps: ['verde', 'turquesa', 'violeta'],
    art: ['.......1111.', '.......1k223', '.......12222', '1......1223.', '12....1223..', '.12..12223..', '..22222223..', '...2222233..', '...22.233...', '...33.334...'],
  },
];

function toy(S: Canvas, t: Toy, R: Ramp6, x: number, y: number, dim: number): void {
  // White plastics go a tone down, or they would be the brightest thing on the wall.
  const pale = R === MATERIALS.abs || R === CR ? 1 : 0;
  t.art.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]!;
      if (ch === '.') continue;
      S.put(x + i, y + j, mix(ch >= '0' && ch <= '9' ? R[Math.min(R.length - 1, Number(ch) + pale)]! : LETTERS[ch]!, DEEP, dim));
    }
  });
}

const BRANDS: readonly Material[] = ['granate', 'azul', 'mostaza', 'verde', 'cartulina', 'violeta', 'turquesa'];

/** A boxed toy: the cardboard, its plastic window with somebody inside, the price crossed out (and the next one too). */
export function toyBox(S: Canvas, rng: Rng, x: number, plank: number, w: number, h: number, dim: number): void {
  const R: Ramp6 = MATERIALS[rng.pick(BRANDS)];
  const c = (col: RGBA): RGBA => mix(col, DEEP, dim);
  const y = plank - h;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) S.put(x + i, y + j, c(R[j === 0 ? 2 : i >= w - (w > 7 ? 2 : 1) ? 4 : j === h - 1 ? 4 : 3]!));
  }
  if (w >= 6 && h >= 6) {
    const ww = w - (w > 7 ? 4 : 3);
    const wh = h - 4;
    S.rect(x + 1, y + 2, ww, wh, c(MATERIALS.pantalla[4]!));
    // Who is inside: a head and shoulders, waiting.
    const hx0 = x + 1 + (ww >> 1) - 1;
    const skin = rng.pick([MATERIALS.vinilo, MATERIALS.hojalata, MATERIALS.haya, MATERIALS.cartulina] as const);
    const coat = MATERIALS[rng.pick(BRANDS)];
    const hy = y + 3;
    for (let j = 0; j < Math.min(3, wh - 1); j++) {
      const wide = j === 2;
      for (let i = wide ? -1 : 0; i < (wide ? 3 : 2); i++) if (hx0 + i > x && hx0 + i <= x + ww) S.put(hx0 + i, hy + j, c(wide ? coat[3]! : skin[i === 1 ? 3 : 2]!));
    }
    for (let j = 3; j < wh - 1; j++) for (let i = -1; i < 3; i++) if (hx0 + i > x && hx0 + i <= x + ww) S.put(hx0 + i, hy + j, c(coat[4]!));
    S.put(x + 1, y + 2, c(MATERIALS.pantalla[0]!));
    S.put(x + 2, y + 2, c(MATERIALS.pantalla[1]!));
  } else for (let i = 1; i < w - 2; i++) S.put(x + i, y + (h >> 1), c(R[1]!));
  if (w >= 7 && rng.chance(0.35)) {
    const px = x + rng.int(0, w - 6);
    for (let i = 0; i < 5; i++) {
      S.put(px + i, plank - 3, c(CR[1]!));
      S.put(px + i, plank - 2, c(i % 2 ? CR[4]! : CR[2]!));
    }
    for (let i = 0; i < 5; i++) S.put(px + i, plank - (i < 3 ? 2 : 3), c(MATERIALS.granate[2]!));
  }
}

/** Fill a plank with toys from x0 to x1, nothing taller than `room`. */
function stock(S: Canvas, rng: Rng, x0: number, x1: number, plank: number, room: number, dimAt: (x: number) => number): void {
  let x = x0 + rng.int(0, 2);
  let last = '';
  while (x < x1 - 4) {
    const left = x1 - x;
    const k = rng.next();
    if (k < 0.08) {
      x += rng.int(3, 7);
      continue;
    }
    if (k < 0.45) {
      const t = rng.pick(TOYS);
      const w = t.art[0]!.length;
      if (t.name !== last && t.art.length <= room && w <= left) {
        toy(S, t, MATERIALS[rng.pick(t.ramps)], x, plank - t.art.length, dimAt(x + w / 2));
        last = t.name;
        x += w + rng.int(1, 2);
        continue;
      }
    }
    const w = Math.min(left, rng.int(room > 8 ? 8 : 5, room > 8 ? 13 : 8));
    toyBox(S, rng, x, plank, w, rng.int(Math.max(4, Math.round(room * 0.65)), room), dimAt(x + w / 2));
    x += w + rng.int(0, 2);
  }
}

/** A shelf of painted wood: lit edge, face, shadow under it, with a scalloped price rail. */
function shelf(S: Canvas, x0: number, x1: number, y: number): void {
  for (let x = x0; x < x1; x++) {
    S.put(x, y, C[0]!);
    S.put(x, y + 1, C[1]!);
    S.put(x, y + 2, (x - x0) % 6 < 4 ? C[2]! : C[4]!);
  }
}

/** The back wall's two shelves of toys (over the wallpaper) and its skirting board, from x0 to x1. */
export function toyWall(S: Canvas, rng: Rng, x0: number, x1: number, lamps: readonly number[]): void {
  const dimAt = (x: number): number => {
    const d = Math.min(999, ...lamps.map((l) => Math.abs(l - x)));
    return d < 34 ? 0.04 : d < 70 ? 0.16 : 0.26;
  };
  for (const [y, room] of [[26, 13], [40, 10]] as const) {
    // What stands on the shelf throws its shadow on the paper.
    for (let x = x0; x < x1; x++) for (let j = y - 4; j < y; j++) S.put(x, j, mix(S.get(x, j), DEEP, 0.35));
    stock(S, rng, x0 + 1, x1 - 1, y, room, dimAt);
    shelf(S, x0, x1, y);
  }
  for (let x = x0; x < x1; x++) {
    S.put(x, 43, SKY[1]);
    S.put(x, 44, C[2]!);
    S.put(x, 45, C[3]!);
    S.put(x, 46, C[5]!);
  }
  // Brackets.
  const n = Math.max(1, Math.round((x1 - x0) / 80));
  for (let i = 0; i <= n; i++) {
    const bx = Math.round(x0 + ((x1 - x0 - 3) * i) / n);
    for (const y of [29, 43]) for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - j; k++) S.put(bx + k, y + j, C[k === 0 ? 1 : 3]!);
  }
}

/** The bunting across the ceiling, in front of everything on the wall: a cord and its faded flags, some gone. */
export function bunting(S: Canvas, rng: Rng, w: number): void {
  for (let x = 0; x < w; x++) S.put(x, 0, C[6]!);
  const flags: readonly Ramp6[] = [MATERIALS.granate, MATERIALS.azul, MATERIALS.mostaza, MATERIALS.verde, MATERIALS.cartulina];
  const span = 64;
  const yAt = (x: number): number => 1 + Math.round(Math.sin(((x % span) / span) * Math.PI) * 4);
  for (let x = 0; x < w; x++) S.put(x, yAt(x), CR[4]!);
  let k = rng.int(0, 4);
  for (let fx = 3; fx < w - 8; fx += 9) {
    k++;
    if (rng.chance(0.12)) continue;
    const R = flags[k % flags.length]!;
    const t = R === MATERIALS.mostaza ? 2 : 3;
    const fy = yAt(fx + 3) + 1;
    for (let j = 0; j < 5; j++) {
      const a = j >> 1;
      for (let i = a; i < 7 - a - (j % 2 ? 1 : 0); i++) S.put(fx + i, fy + j, j === 0 ? R[t - 1]! : i >= 5 - a ? R[t + 1]! : R[t]!);
    }
  }
}

/** A lamp (44 × 4): a pink painted housing with rounded ends and the warm tube. */
export function lamp(S: Canvas, x: number, y: number): void {
  const R = MATERIALS.ororosa;
  for (let i = 0; i < 44; i++) {
    const end = i < 2 || i > 41;
    if (i > 0 && i < 43) S.put(x + i, y, R[2]!);
    S.put(x + i, y + 1, end ? R[5]! : R[4]!);
    S.put(x + i, y + 2, end ? R[5]! : SHINE);
    if (!end) S.put(x + i, y + 3, mix(SHINE, R[0]!, 0.6));
  }
}

/** One tile of a free-standing toy shelf: the painted top (with toys left on it) and, over floor, two planks of small toys. */
export function toyShelfUnit(S: Canvas, rng: Rng, x: number, y: number, o: UnitSides): void {
  const topH = o.front ? 7 : T;
  S.rect(x, y, T, topH, C[2]!);
  if (!o.left) for (let j = 0; j < topH; j++) S.put(x, y + j, C[3]!);
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y + 1, C[1]!);
  if (o.left) for (let j = 1; j < topH; j++) S.put(x + 1, y + j, C[1]!);
  if (o.right) for (let j = 2; j < topH; j++) S.put(x + T - 2, y + j, C[3]!);
  if (o.front) {
    for (let i = 0; i < T; i++) S.put(x + i, y + topH - 1, C[0]!);
    const fy = y + topH;
    S.rect(x, fy, T, T - topH, mix(C[6]!, INK, 0.4));
    const x0 = x + (o.left ? 3 : 0);
    const x1 = x + T - (o.right ? 3 : 0);
    for (const [plank, room] of [[fy + 8, 7], [fy + 15, 6]] as const) {
      let bx = x0;
      while (bx < x1 - 3) {
        const w = Math.min(x1 - bx, rng.int(5, 8));
        toyBox(S, rng, bx, plank, w, rng.int(4, room), 0.2);
        bx += w + rng.int(0, 1);
      }
      for (let i = x; i < x + T; i++) {
        S.put(i, plank, C[0]!);
        if (plank + 1 < y + T) S.put(i, plank + 1, C[3]!);
      }
    }
    for (let i = x; i < x + T; i++) S.put(i, fy, INK);
    for (let j = fy; j < y + T; j++) {
      if (o.left) {
        S.put(x + 1, j, C[0]!);
        S.put(x + 2, j, C[2]!);
      }
      if (o.right) {
        S.put(x + T - 3, j, C[1]!);
        S.put(x + T - 2, j, C[3]!);
      }
    }
    for (let i = x; i < x + T; i++) S.put(i, y + T - 1, INK);
  } else if (rng.chance(0.7)) {
    // Left on top: a toy lying on its shadow.
    const t = rng.pick(TOYS.filter((q) => q.art.length <= 10));
    const w = t.art[0]!.length;
    const tx = x + 3 + rng.int(0, Math.max(0, 17 - w));
    const ty = y + 5 + rng.int(0, 4);
    for (let i = 1; i < w; i++) for (let j = 0; j < 2; j++) S.put(tx + i, ty + t.art.length - 1 + j, bayer(i, j) < 2 ? C[3]! : C[2]!);
    toy(S, t, MATERIALS[rng.pick(t.ramps)], tx, ty, 0.24);
  }
  for (let j = 0; j < T; j++) {
    if (o.left) S.put(x, y + j, INK);
    if (o.right) S.put(x + T - 1, y + j, INK);
  }
  if (o.up) for (let i = 0; i < T; i++) S.put(x + i, y, INK);
}
