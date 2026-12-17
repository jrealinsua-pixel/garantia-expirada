// M14c (a10c): everything else that enemies and bosses fire, in the new style, plus what some of it
// leaves on the floor. Same rule as the plain ones (balas-nuevo.ts): what hurts is red or cyan with a
// white core and a dark rim of its own colour, never ink (ink makes a bullet look smaller than it is).
// Things made of paper are white with a thick coloured edge. Frame sizes are the ones the old sheets had:
// the game scales an enemy bullet by the size of its frame, so they are part of the balance.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW2 } from '../../src/art/lib.ts';
import { GLYPHS, textWidth } from '../../src/art/font.ts';
import { INK, MATERIALS as M, SHINE, mix } from '../../src/art/paleta.ts';
import { sheet } from './balas-nuevo.ts';

type Rows = readonly string[];
type Cols = Record<string, RGBA>;

const PAPER: Cols = { '4': SHINE, g: M.acero[2]!, h: M.acero[1]!, k: M.acero[4]! };
/** 0 rim, 1–3 from dark to light, 5 the highlight; 4 the white core, g/h/k print on paper. */
export const RED: Cols = { ...PAPER, '0': M.rojo[4]!, '1': M.rojo[3]!, '2': M.rojo[2]!, '3': M.rojo[1]!, '5': M.rojo[0]! };
export const CYAN: Cols = { ...PAPER, '0': M.cian[4]!, '1': M.cian[3]!, '2': M.cian[2]!, '3': M.cian[1]!, '5': M.cian[0]! };

// --- Turning things over ------------------------------------------------------------------------

/** A grid centred in a w × h frame. */
function pad(rows: Rows, w: number, h: number): string[] {
  const rw = rows[0]!.length;
  const left = Math.floor((w - rw) / 2);
  const top = Math.floor((h - rows.length) / 2);
  const blank = '.'.repeat(w);
  return Array.from({ length: h }, (_, y) => {
    const r = rows[y - top];
    return r === undefined ? blank : '.'.repeat(left) + r + '.'.repeat(w - rw - left);
  });
}

/** The same drawing seen at an angle, `w` px wide: the rim stays, the columns inside are thinned out. */
function turned(rows: Rows, w: number): string[] {
  const n = rows[0]!.length;
  return rows.map((r) => r[0]! + Array.from({ length: w - 2 }, (_, i) => r[1 + Math.floor(((i + 0.5) * (n - 2)) / (w - 2))]!).join('') + r[n - 1]!);
}

const flipAxes = (rows: Rows): string[] => [...rows[0]!].map((_, x) => rows.map((r) => r[x]!).join(''));
/** Tipped forward instead of sideways: `h` px tall. */
const tipped = (rows: Rows, h: number): string[] => flipAxes(turned(flipAxes(rows), h));

/** A square grid, a quarter turn clockwise. */
function quarter(rows: Rows): string[] {
  const n = rows.length;
  return rows.map((_, r) => Array.from({ length: n }, (_, c) => rows[n - 1 - c]![r]!).join(''));
}

/** Two drawings an eighth of a turn apart → the eight of a whole turn. */
function wholeTurn(straight: Rows, slanted: Rows): string[][] {
  const out: string[][] = [];
  let a = [...straight];
  let b = [...slanted];
  for (let i = 0; i < 4; i++) {
    out.push(a, b);
    a = quarter(a);
    b = quarter(b);
  }
  return out;
}

/** Front, turning, edge on, the back turning: the four frames of a card in the air. */
function spin(front: Rows, edge: Rows, back: Rows, w: number, h: number): string[][] {
  const mid = Math.round(front[0]!.length * 0.6);
  return [pad(front, w, h), pad(turned(front, mid), w, h), pad(edge, w, h), pad(turned(back, mid), w, h)];
}

// --- Floor 1 ------------------------------------------------------------------------------------

/** The Nevera's loyalty card: the chip in front, the magnetic stripe behind. 4 × (10 × 8). */
export const makeLoyaltyCard = (): Canvas =>
  sheet(
    spin(
      ['.00000000.', '0533333330', '0444444440', '0444444440', '02yy222220', '02yy224420', '0111111110', '.00000000.'],
      ['.00.', '0530', '0440', '0440', '0240', '0240', '0110', '.00.'],
      ['.00000000.', '0333333330', '0kkkkkkkk0', '0222222220', '0244444420', '0244444420', '0111111110', '.00000000.'],
      10, 8,
    ),
    { ...RED, y: M.laton[0]! },
  );

/** The printer's invoice: a red edge, lines of print and the total, in red. 4 × (10 × 10). */
export const makeInvoice = (): Canvas =>
  sheet(
    spin(
      ['00000000', '03333330', '03444420', '034gg420', '03444420', '034ggg20', '03444420', '03411420', '02222220', '00000000'],
      ['.00.', '0530', '0340', '0440', '0440', '0440', '0440', '0420', '0220', '.00.'],
      ['00000000', '03333330', '03444420', '03444420', '034hh420', '03444420', '03444420', '03444420', '02222220', '00000000'],
      10, 10,
    ),
    RED,
  );

/** The snowball the Nevera lobs. 9 × 9. */
export const makeFrostBall = (): Canvas =>
  sheet([['..00000..', '.0235520.', '023554520', '035444530', '034444320', '035443220', '023322210', '.0122110.', '..00000..']], CYAN);

/**
 * What it spits in its second phase: a yogurt whose lid has swollen, a carton with a stain and a can with
 * a dent. 3 × (12 × 14): lobbed, not fired, so they are drawn as things, with the mould's green.
 */
export function makeExpiredProducts(): Canvas {
  const rows: Rows[] = [
    [
      '............', '....0000....', '..00mMMm00..', '.0mMMMmmmn0.', '0hhhhhhhhhg0', '0kggggggggk0', '.0ehhhhhgg0.',
      '.0eMhhhhgg0.', '.0r44444rs0.', '.0r4r4r4rs0.', '.0r44444rs0.', '..0ehhhgg0..', '..0hhggggk0.', '...000000...',
    ],
    [
      '.....00.....', '....0ee0....', '...0ehhg0...', '..0ehhhgg0..', '.0gggggggk0.', '.0eehhhmgg0.', '.0bbbbbbBB0.',
      '.0b4bb4bBB0.', '.0ehhhhhgg0.', '.0ehMMhhgg0.', '.0emMmmhgg0.', '.0ehmmhhgg0.', '.0hgggggkk0.', '..00000000..',
    ],
    [
      '....0000....', '..00eehg00..', '.0ehhhhggk0.', '.0gggggkkk0.', '.0rRrrrrss0.', '.0rr4444ss0.', '..0r4rr40...',
      '..0r4440....', '..0rrrrs0...', '.0rRrrrrss0.', '.0rrrrrsss0.', '.0ehhhhggk0.', '..0ggggkk0..', '...000000...',
    ],
  ];
  return sheet(rows, {
    '0': INK, e: SHINE, h: M.esmalte[1]!, g: M.esmalte[2]!, k: M.esmalte[3]!, '4': SHINE,
    r: M.rojo[2]!, R: M.rojo[1]!, s: M.rojo[3]!, b: M.azul[2]!, B: M.azul[3]!, M: M.verde[1]!, m: M.verde[2]!, n: M.verde[3]!,
  });
}

// --- The Juguetería -----------------------------------------------------------------------------

/** The wind-up robot's nut: six faces round a hole. 2 × (9 × 9), a twelfth of a turn apart. */
export const makeNut = (): Canvas =>
  sheet([
    ['..00000..', '.0533330.', '053444320', '034000420', '034000420', '024000410', '022444110', '.0211110.', '..00000..'],
    ['...000...', '.0053300.', '053443320', '034000420', '034000420', '034000410', '022443110', '.0021100.', '...000...'],
  ], RED);

/** The surprise envelope's confetti: a scrap of wrapping paper with its ribbon. 2 × (7 × 7). */
export const makeConfetti = (): Canvas =>
  sheet([
    ['.00000.', '0534320', '0334220', '0444440', '0224110', '0214110', '.00000.'],
    ['...00..', '.005340', '0533420', '0344420', '0244210', '0421100', '.000...'],
  ], RED);

/** The Muñeco's accessories: a court shoe and a handbag, each tumbling through a whole turn. 16 × (9 × 9). */
export function makeAccessory(): Canvas {
  const F = M.fucsia;
  const shoe: Rows = ['.........', '.......00', '......030', '00...0320', '0400034p0', '0344322p0', '0p22200p0', '.00000.0.', '.........'];
  const shoe45: Rows = ['...0000..', '..034330.', '...02220.', '...03200.', '..0330...', '.04400...', '0430.....', '020......', '.0.......'];
  const bag: Rows = ['...000...', '..03330..', '..0...0..', '.0000000.', '033444320', '034444320', '02244p2p0', '0p22ppp00', '.0000000.'];
  const bag45: Rows = ['.....000.', '....03330', '...00..30', '..0340030', '.034430..', '034443220', '0224422p0', '.022pp0..', '..0000...'];
  return sheet([...wholeTurn(shoe, shoe45), ...wholeTurn(bag, bag45)], { '0': F[4]!, p: F[3]!, '2': F[2]!, '3': F[1]!, '4': SHINE });
}

/** Its sale stickers: a red star of cardboard with a white «%». 8 × (9 × 9). */
export const makeSticker = (): Canvas =>
  sheet(
    wholeTurn(
      ['..0.0.0..', '.0303030.', '034433430', '.0443420.', '033343220', '.0243440.', '024222440', '.0202020.', '..0.0.0..'],
      ['...0.0...', '.0003000.', '.0334330.', '003343200', '.0424240.', '002242200', '.0224220.', '.0002000.', '...0.0...'],
    ),
    RED,
  );

// --- The Oficinas -------------------------------------------------------------------------------

/** The shredder's strip, wriggling. 4 × (9 × 9). */
export const makeShredStrip = (): Canvas =>
  sheet([
    ['.0000....', '034420...', '.034420..', '..034420.', '..034420.', '.034420..', '034420...', '034420...', '.0000....'],
    ['..0000...', '.034420..', '.034420..', '..034420.', '..034420.', '..034420.', '.034420..', '.034420..', '..0000...'],
    ['....0000.', '...034420', '..034420.', '.034420..', '.034420..', '..034420.', '...034420', '...034420', '....0000.'],
    ['...0000..', '..034420.', '..034420.', '.034420..', '.034420..', '.034420..', '..034420.', '..034420.', '...0000..'],
  ], RED);

/** The photocopier's sheet, tumbling end over end. 4 × (9 × 9). */
export function makeSheet(): Canvas {
  const front: Rows = ['00000000', '03333320', '034gg420', '03444420', '034ggg20', '03444420', '034gg420', '02222210', '00000000'];
  const back: Rows = ['00000000', '03333320', '03444420', '03444420', '03444420', '03444420', '03444420', '02222210', '00000000'];
  // Edge on, the air bends it: never a line so thin that you lose it.
  const bent: Rows = ['..0000...', '.033330..', '034444300', '.00344420', '...022220', '....0000.'];
  return sheet([pad(front, 9, 9), pad(tipped(front, 6), 9, 9), pad(bent, 9, 9), pad(tipped(back, 6), 9, 9)], RED);
}

/** The stamp's drop of ink: it stretches and squashes. 2 × (9 × 9). */
export const makeInkDrop = (): Canvas =>
  sheet([
    ['.........', '..00000..', '.0533320.', '053443220', '034443210', '033432210', '.0222110.', '..00000..', '.........'],
    ['....0....', '...030...', '..03320..', '.0344320.', '.0444320.', '.0343210.', '.0222110.', '..02110..', '...000...'],
  ], RED);

/**
 * The square its stamp leaves on the floor (40 × 26): a double frame and the word, in ink that did not
 * take everywhere, over a thin wash so the area reads on any floor. Two reds, no ruler-straight edges.
 */
export function makeInkSquare(): Canvas {
  const W = 40;
  const H = 26;
  const cv = new Canvas(W, H);
  const R = M.rojo;
  const a = (c: RGBA, v: number): RGBA => [c[0], c[1], c[2], v];
  // Where the rubber is worn: the same spots always, in blotches and not in single pixels.
  const worn = (x: number, y: number): number => Math.sin(x * 0.55 + y * 0.9) + Math.sin(x * 0.23 - y * 0.61 + 2) + Math.sin(x * 1.7 + y * 0.31) * 0.5;
  const ink = (x: number, y: number, c: RGBA): void => cv.put(x, y, worn(x, y) > 1.45 ? a(R[3]!, 130) : worn(x, y) > 1 ? R[3]! : c);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const e = Math.min(x, y, W - 1 - x, H - 1 - y);
      const corner = Math.min(x, W - 1 - x) + Math.min(y, H - 1 - y);
      if (corner < 1) continue;
      if (e < 2) ink(x, y, e === 0 ? R[2]! : R[3]!);
      // The inner frame opens either side of the word.
      else if (e === 4 && (y < 8 || y > 17)) ink(x, y, R[3]!);
      else cv.put(x, y, a(R[4]!, 120 + (worn(x, y) < -0.9 ? 30 : 0)));
    }
  }
  const word = 'DENEGADO';
  let x = Math.floor((W - textWidth(word)) / 2);
  const y = Math.floor((H - 5) / 2);
  for (const ch of word) {
    const g = GLYPHS.get(ch)!;
    g.rows.slice(2, 7).forEach((row, ry) => [...row].forEach((p, rx) => p === '#' && cv.put(x + rx, y + ry, R[1]!)));
    x += g.w + 1;
  }
  // Too much ink in one corner: a blot that ran over the inner frame.
  for (const [bx, by] of [[34, 20], [35, 20], [34, 21], [35, 21], [36, 21], [35, 22], [36, 22], [33, 21], [4, 3], [5, 3]] as const) cv.put(bx, by, R[2]!);
  cv.put(35, 21, R[1]!);
  return cv;
}

/** The Director's business card: cyan, so it is not a loyalty card. 4 × (10 × 8). */
export const makeBusinessCard = (): Canvas =>
  sheet(
    spin(
      ['0000000000', '0333333320', '0344444420', '03rr4kkk20', '03rr444420', '03444kkk20', '0222222210', '0000000000'],
      ['.00.', '0530', '0440', '0440', '0440', '0440', '0220', '.00.'],
      ['0000000000', '0333333320', '0344444420', '0344224420', '0344224420', '0344444420', '0222222210', '0000000000'],
      10, 8,
    ),
    { ...CYAN, r: M.rojo[2]! },
  );

/** His slides: a bar chart going down, inside a red frame. 4 × (9 × 9). */
export const makeSlide = (): Canvas =>
  sheet(
    spin(
      ['000000000', '033333320', '034444420', '03b444420', '03bb44420', '03bbb4420', '03bbbbr20', '022222210', '000000000'],
      ['.00.', '0530', '0340', '0440', '0440', '0440', '0420', '0210', '.00.'],
      ['000000000', '033333320', '034444420', '034444420', '0344h4420', '034444420', '034444420', '022222210', '000000000'],
      9, 9,
    ),
    { ...RED, b: M.azul[2]!, r: M.rojo[2]! },
  );

/** The cut: the arrow every chart of his ends in, sinking inside the ball. 2 × (9 × 9). */
export const makeCut = (): Canvas =>
  sheet([
    ['..00000..', '.0533320.', '053404320', '034404410', '030000010', '034000410', '022404110', '.0222110.', '..00000..'],
    ['..00000..', '.0533320.', '053444320', '034404410', '034404410', '020000010', '024000410', '.0240410.', '..00000..'],
  ], RED);

/** A dismissal letter, lobbed: the seal in front, «personal y confidencial» behind. 2 × (12 × 10). */
export const makeDismissalLetter = (): Canvas =>
  sheet([
    ['............', '000000000000', '0g44444444g0', '04g444444gh0', '044g4444g4h0', '0444g33g44h0', '044445244hh0', '04444114hhh0', '0hhhhhhhhhg0', '000000000000'],
    ['............', '000000000000', '0444444444h0', '042222222200', '0444444444h0', '0444444444h0', '04ggggg444h0', '04ggg44444h0', '0hhhhhhhhhg0', '000000000000'],
  ], { ...RED, '0': M.rojo[5]! });

// --- Atención al Cliente ------------------------------------------------------------------------

/** The dispenser's ticket, gliding: flat and bent by the air. 2 × (9 × 7). */
export const makeTicket = (): Canvas =>
  sheet([
    ['000000000', '053333320', '034444420', '034404420', '034444420', '022222210', '000000000'],
    ['.0000....', '05333000.', '034433320', '034404420', '022444420', '.00022210', '....0000.'],
  ], RED);

/** The posts' ball: chrome with the cyan of the room in it, the glint running round. 2 × (7 × 7). */
export const makeSteelBall = (): Canvas =>
  sheet([
    ['..000..', '.03420.', '0344210', '0442210', '0222130', '.01130.', '..000..'],
    ['..000..', '.03440.', '0334420', '0324410', '0122130', '.01130.', '..000..'],
  ], CYAN);

/** The assistant's speech bubble: empty as it flies, «…» while it «is typing». 2 × (11 × 9). */
export const makeBubbles = (): Canvas => {
  const bubble = (mid: string): string[] => ['.000000000.', '05333333330', '03444444420', mid, '03444444420', '02222222210', '.003200000.', '..020......', '..00.......'];
  return sheet([bubble('03444444420'), bubble('03414141420')], CYAN);
};

/** The two buttons it leaves behind: «SÍ» in cyan, «NO» in red, like real keys with a lit edge. 2 × (13 × 10). */
export function makeHelpButtons(): Canvas {
  const out = new Canvas(26, 10);
  const key = (word: Rows, C: Cols, at: number): void => {
    const rows = ['.00000000000.', '0533333333320', '0344444444420', '0344444444420', '0344444444420', '0344444444420', '0344444444420', '0222222222210', '0111111111110', '.00000000000.'];
    out.blit(sheet([rows], C), at, 0);
    const x0 = at + Math.floor((13 - word[0]!.length) / 2);
    word.forEach((r, y) => [...r].forEach((ch, x) => ch === '#' && out.put(x0 + x, 2 + y, C['1']!)));
  };
  key(['.##.#.', '#.....', '.##.#.', '...##.', '###.#.'], CYAN, 0);
  key(['#..#.###', '##.#.#.#', '#.##.#.#', '#..#.#.#', '#..#.###'], RED, 13);
  return out;
}

/** The phone's call: the handset inside a ring that beats. 2 × (13 × 13). */
export function makeCall(): Canvas {
  const handset: Rows = ['.00....', '000....', '00.....', '00.....', '.00.00.', '.000000', '...000.'];
  const cv = new Canvas(26, 13);
  for (let f = 0; f < 2; f++) {
    for (let y = 0; y < 13; y++) {
      for (let x = 0; x < 13; x++) {
        const d = Math.hypot(x - 6, y - 6);
        const low = (x + y * 1.3) / 27;
        if (d > 6.4) continue;
        const ring = d > 5.5 ? '0' : d > (f ? 4.2 : 4.7) ? (low < 0.35 ? '5' : low < 0.6 ? '3' : '2') : '4';
        cv.put(f * 13 + x, y, RED[ring]!);
      }
    }
    handset.forEach((r, y) => [...r].forEach((ch, x) => ch === '0' && cv.put(f * 13 + 3 + x, 3 + y, f ? M.rojo[3]! : M.rojo[4]!)));
  }
  return cv;
}

/** The Centralita's plug: the game points it where it flies; its stub of cord whips. 2 × (12 × 6). */
export const makePlug = (): Canvas =>
  sheet([
    ['...000000...', '00053333200.', '03304444hh40', '02224444gg40', '.000111100..', '...000000...'],
    ['0..000000...', '03053333200.', '02304444hh40', '.0224444gg40', '.000111100..', '...000000...'],
  ], RED);

/** A coil of her cord, as it twists: four views of the same loop. 4 × (10 × 10). */
export const makeCord = (): Canvas =>
  sheet([
    ['...0000...', '..053330..', '.05344330.', '034400330.', '030..0220.', '020..02200', '0220022110', '.02222110.', '..011110..', '...0000...'],
    ['....000...', '..005330..', '.05344330.', '0344003300', '0330..0220', '0220..0220', '0022002210', '.02222110.', '..011100..', '...000....'],
    ['...0000...', '..034430..', '.03440330.', '.0330.0330', '00220.0220', '02200.0220', '0122002210', '.01222210.', '..011110..', '...0000...'],
    ['...000....', '..034400..', '.03444330.', '0033004330', '0220..0330', '0220..0220', '0122002200', '.01222210.', '..001110..', '....000...'],
  ], RED);

/** The hold music: a quaver and a pair, in cyan. 2 × (9 × 10). */
export const makeNotes = (): Canvas =>
  sheet([
    ['...0000..', '...03430.', '...034430', '...030330', '...030020', '.00030.00', '053330...', '034420...', '022210...', '.0000....'],
    ['..0000000', '..0344420', '..0333320', '..0200020', '..0200020', '000200020', '034220320', '034203420', '022002210', '.00..000.'],
  ], CYAN);

// --- The Taller ---------------------------------------------------------------------------------

/** A screw, spinning: the cross of its head and the thread. 8 × (10 × 10). */
export function makeScrew(): Canvas {
  const down: Rows = ['..000000..', '.05333320.', '0534004320', '0344004410', '.02222110.', '..0hgk0...', '..0ghk0...', '..0hgk0...', '...0g0....', '....0.....'];
  const slant: Rows = ['...0000...', '..053320..', '.05404330.', '0533043320', '0334404220', '.023322200', '..0222hg0.', '...00ghgk0', '.....0gkh0', '......0000'];
  return sheet(wholeTurn(down, slant), RED);
}

/** A spring, boing: stretched and squashed. 2 × (10 × 10). */
export const makeSpring = (): Canvas =>
  sheet([
    ['.00000000.', '0534444330', '.00000220.', '.02200000.', '0334444320', '.00000220.', '.02200000.', '0334444210', '.00000000.', '..........'],
    ['..........', '..........', '.00000000.', '0534444330', '0000002200', '0334444320', '0022000000', '0334444210', '.00000000.', '..........'],
  ], RED);

/** A keyboard key, tumbling: the letter, the slant and the stem underneath. 4 × (10 × 10). */
export const makeKey = (): Canvas =>
  sheet([
    ['.00000000.', '0533333330', '0344444430', '0344114420', '0341441420', '0341111420', '0341441420', '0222222210', '0111111110', '.00000000.'],
    ['..........', '.00000000.', '0533333330', '0344444420', '0341111420', '0341441420', '0222222210', '0111111110', '.00000000.', '..........'],
    ['..........', '..........', '..000000..', '.05333320.', '0533333320', '0222222210', '.00000000.', '...0440...', '...0000...', '..........'],
    ['..........', '.00000000.', '0222222210', '0244444410', '0244004410', '0244004410', '0244444410', '0333333320', '.00000000.', '..........'],
  ], RED);

// --- The bosses that take turns -----------------------------------------------------------------

/** The Lavadora's foam: a wobbling bubble, big and slow, that can be shot. 2 × (16 × 16). */
export function makeFoam(): Canvas {
  const S = 16;
  const C = M.cian;
  const cv = new Canvas(S * 2, S);
  for (let f = 0; f < 2; f++) {
    const rx = f ? 7.9 : 7.2;
    const ry = f ? 7.1 : 7.8;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = (x + 0.5 - 8) / rx;
        const v = (y + 0.5 - 8) / ry;
        const d = Math.hypot(u, v);
        if (d > 1) continue;
        // A thin film: dark at the rim, bright just inside it on the shadow side, white in the middle.
        const side = (u + v) / Math.max(d, 0.01);
        let c: RGBA = d > 0.88 ? C[4]! : d > 0.74 ? (side > 0.6 ? C[1]! : C[2]!) : d > 0.58 ? (side > 0.9 ? M.ororosa[0]! : C[1]!) : d > 0.4 ? C[0]! : SHINE;
        if (d < 0.8 && d > 0.6 && side < -1.1) c = SHINE;
        cv.put(f * S + x, y, c);
      }
    }
    // The window reflected in it, and its echo opposite.
    for (const [x, y] of f ? [[4, 5], [5, 4], [6, 4]] : [[4, 4], [5, 4], [4, 5]]) cv.put(f * S + x!, y!, SHINE);
    cv.put(f * S + 11, 11, C[2]!);
    cv.put(f * S + 10, 12, C[2]!);
  }
  return cv;
}

/** An odd sock, flapping: white toe, heel and cuff. 2 × (12 × 12). */
export const makeSock = (): Canvas =>
  sheet([
    ['..000000....', '.04h44h40...', '.04444440...', '.05333320...', '.04444440...', '.03332220...', '.033322200..', '.0344322200.', '.04443222440', '.00333224440', '...000004h0.', '........00..'],
    ['............', '.000000.....', '04h44h40....', '0444444000..', '05333322220.', '044444222200', '033333222440', '.03443222440', '..0444322440', '...003220h0.', '.....00000..', '............'],
  ], RED);

/** The Nube's drop: cold rain. 2 × (10 × 10). */
export const makeDrop = (): Canvas =>
  sheet([
    ['....00....', '....030...', '...0320...', '..034320..', '..034420..', '.03444220.', '.03443220.', '.02332210.', '..011110..', '...0000...'],
    ['..........', '....0.....', '...030....', '..03320...', '.0344320..', '034443220.', '034443220.', '023322210.', '.0111110..', '..00000...'],
  ], CYAN);

/** Its files: a red tab, two lines of «Tu foto» and a folded corner. 4 × (12 × 12). */
export function makeFile(): Canvas {
  const front: Rows = ['00000000..', '03333330..', '0344443000', '0344443350', '0344444420', '034ggg4420', '0344444420', '034gggg420', '034gg44420', '0344444420', '0222222210', '0000000000'];
  const back: Rows = ['..00000000', '..03333330', '0003444420', '0533444420', '0344444420', '0344444420', '0344114420', '0344114420', '0344444420', '0344444420', '0222222210', '0000000000'];
  const edge: Rows = ['.00.', '0530', '0340', '0440', '0440', '0440', '0440', '0440', '0440', '0420', '0210', '.00.'];
  return sheet(spin(front, edge, back, 12, 12), RED);
}

/** The Consola's cartridge: its label, its grip and its gold contacts. 4 × (12 × 12). */
export function makeCartridge(): Canvas {
  const front: Rows = [
    '.0000000000.', '053333333320', '032222222210', '034444444410', '0344bb444410', '034bbbb4rr10',
    '0344bb44rr10', '034444444410', '022222222210', '.01yyyyyy10.', '.01y1yy1y10.', '..00000000..',
  ];
  const back: Rows = [
    '.0000000000.', '053333333320', '032222222210', '032111111210', '032122221210', '032124421210',
    '032124421210', '032111111210', '022222222210', '.01yyyyyy10.', '.01y1yy1y10.', '..00000000..',
  ];
  const end: Rows = ['.0000000000.', '053333333320', '034444444410', '022222222210', '011111111110', '.0000000000.'];
  return sheet([pad(front, 12, 12), pad(tipped(front, 8), 12, 12), pad(end, 12, 12), pad(tipped(back, 8), 12, 12)], { ...RED, y: M.laton[1]!, b: M.azul[2]!, r: M.rojo[2]! });
}

/** Its fake coupon: the notches and the «%» of a coupon, in the red of what hurts. 2 × (12 × 12). */
export const makeFakeCoupon = (): Canvas =>
  sheet([
    ['............', '............', '000000000000', '053333333320', '034443430320', '003443334300', '.0334334430.', '003343344300', '034333443420', '022222222210', '000000000000', '............'],
    ['............', '0000........', '053300000...', '034433333000', '034443433320', '003443443200', '.0334334430.', '003343344300', '022334344420', '...022233320', '.....0002210', '........0000'],
  ], RED);

/** The Fuente's gulp of water: a fat wobbling drop with air in it. 2 × (12 × 12). */
export const makeGlug = (): Canvas =>
  sheet([
    ['....0000....', '..00333300..', '.0353333320.', '.0353444320.', '035344443220', '033444443220', '033444443210', '033344433210', '.0333332210.', '.0222222110.', '..00111100..', '....0000....'],
    ['............', '...000000...', '.0033333300.', '035533444320', '035334444320', '033344444320', '033344443220', '033334432210', '022222222110', '.0011111100.', '...000000...', '............'],
  ], CYAN);

/** Its paper cone cups: the red brim, the white cone and its point, tumbling. 8 × (11 × 11). */
export function makeCup(): Canvas {
  const down: Rows = ['.000000000.', '05333333320', '02111111120', '.034444420.', '.034444420.', '..0344420..', '..0344420..', '...03420...', '...03420...', '....020....', '....000....'];
  const slant: Rows = ['.....00....', '....0330...', '...034130..', '..03444130.', '..034444130', '.0344444420', '.034444420.', '03444420...', '0344200....', '02200......', '000........'];
  return sheet(wholeTurn(down, slant), RED);
}

/** The Política's small print: white letters on red type. 6 × (7 × 7). */
export function makeLetter(): Canvas {
  const font: Rows[] = [
    ['.4.', '4.4', '444', '4.4'], ['444', '44.', '4..', '444'], ['4.4', '444', '444', '4.4'],
    ['.44', '4..', '..4', '44.'], ['444', '.4.', '.4.', '.4.'], ['44.', '4.4', '44.', '4.4'],
  ];
  return sheet(font.map((g) => ['.00000.', '0233320', ...g.map((r) => `02${r.replaceAll('.', '2')}20`), '.00000.']), RED);
}

/** Its asterisk: six fat arms, turning a sixth of a turn. 4 × (13 × 13). */
export function makeAsterisk(): Canvas {
  const S = 13;
  const frames = [0, 1, 2, 3].map((f) =>
    Array.from({ length: S }, (_, y) =>
      Array.from({ length: S }, (_, x) => {
        const dx = x - 6;
        const dy = y - 6;
        const r = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx) - (f * Math.PI) / 12;
        const off = Math.abs(a - Math.round(a / (Math.PI / 3)) * (Math.PI / 3)) * r;
        if (r > 6.3 || (off > 1.6 && r > 2)) return '.';
        if (r > 5.5 || off > 1.15) return r > 2 ? '0' : '2';
        return off < 0.55 && r < 4.2 ? '4' : dy < 0 ? '3' : '2';
      }).join('')));
  return sheet(frames, RED);
}

/** A splash it throws, in the air: a ragged gob of water. 1 × (14 × 12). */
export const makeSplash = (): Canvas =>
  sheet([
    [
      '..00.....00...', '.0330...0350..', '.03300000330..', '..003333333000', '.0353344333320', '03533444443320',
      '03334444433220', '02333444332210', '.0222333222100', '..00222211030.', '.0320000000200', '..00......00..',
    ],
  ], CYAN);

// --- On the floor -------------------------------------------------------------------------------

const FROST_W = 46;
const FROST_H = 28;
/**
 * A patch of frost (46 × 28, radius 22 flattened to 0.6): a sheet of ice thin enough to see the floor
 * through it, with a milky crust round it that grew in lobes, feathers of frost reaching in from the
 * crust, two cracks and a few crystals standing up. 2 frames: only the glints move.
 */
export function makeFrostPatch(): Canvas {
  const C = M.cian;
  const a = (c: RGBA, v: number): RGBA => [c[0], c[1], c[2], v];
  const cv = new Canvas(FROST_W * 2, FROST_H);
  const cx = FROST_W / 2;
  const cy = FROST_H / 2;
  for (let f = 0; f < 2; f++) {
    const o = f * FROST_W;
    const put = (x: number, y: number, c: RGBA): void => {
      if (x >= 0 && x < FROST_W && y >= 0 && y < FROST_H) cv.put(o + x, y, c);
    };
    for (let y = 0; y < FROST_H; y++) {
      for (let x = 0; x < FROST_W; x++) {
        const u = (x + 0.5 - cx) / 22;
        const v = (y + 0.5 - cy) / 13.2;
        const t = Math.atan2(v, u);
        const d = Math.hypot(u, v) + 0.05 * Math.cos(t * 7 + 0.6) + 0.03 * Math.cos(t * 12 + 2);
        if (d > 0.99) continue;
        // The feathers: thin spokes that come in from the crust, longer and shorter by turns.
        const spoke = Math.abs(Math.sin(t * 9 + 0.8)) < 0.16 + (d - 0.6) * 0.5;
        const reach = 0.62 + 0.12 * Math.sin(t * 5);
        const lit = v < -0.1 - u * 0.5;
        put(x, y, d > 0.93 ? a(lit ? SHINE : C[2]!, 235) : d > 0.83 ? a(lit ? C[0]! : C[1]!, 215) : d > reach && spoke ? a(C[0]!, 190) : a(C[1]!, d > 0.6 ? 125 : 95));
      }
    }
    // Two cracks, in steps, with the light on their lower lip.
    for (const pts of [[[-12, -1], [-10, -2], [-8, -2], [-6, -1], [-4, 0], [-2, 0], [0, -1], [2, -2], [4, -4]], [[-4, 1], [-3, 2], [-2, 3], [0, 4]], [[7, 4], [9, 3], [11, 3], [13, 2]]] as const) {
      for (const [x, y] of pts) {
        for (const i of [0, 1]) {
          put(cx + x + i, cy + y, a(C[3]!, 170));
          put(cx + x + i, cy + y + 1, a(SHINE, 190));
        }
      }
    }
    // Crystals standing up in threes: the white side to the light, the blue one to the shadow.
    for (const [x, y, tall] of [[-15, -2, 1], [12, -4, 1], [4, 8, 0], [-5, -7, 0], [16, 3, 0]] as const) {
      for (let j = 0; j < 3 + tall; j++) {
        put(cx + x, cy + y - j, j === 2 + tall ? SHINE : C[0]!);
        if (j < 2 + tall) put(cx + x + 1, cy + y - j, C[3]!);
      }
      put(cx + x - 1, cy + y, C[1]!);
      put(cx + x - 1, cy + y - 1, SHINE);
      put(cx + x + 2, cy + y, C[2]!);
    }
    for (const [x, y] of f ? [[-9, -5], [8, 0], [-1, 7]] : [[-14, 4], [10, -8], [0, 2]]) {
      for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(cx + x! + i!, cy + y! + j!, a(SHINE, i || j ? 190 : 255));
    }
  }
  return cv;
}

/** The drop of tin that missed: a mirror of molten metal inside its hot rim. Yours, so orange. 2 × (12 × 10). */
export const makeTinPuddle = (): Canvas =>
  sheet([
    ['............', '....oooo....', '..ooesshoo..', '.oesshhhsgo.', '.osshhggsso.', 'oeshggggshgo', 'oOgggghhhgOo', '.oOghhhggOo.', '..ooOOOOoo..', '....oooo....'],
    ['............', '...oooo.....', '.oohhssooo..', '.ohhheesshoo', 'oehhhheessho', 'osghhhhhsggo', 'ogsggghhggOo', '.oOgggggOOo.', '..ooOOOooo..', '............'],
  ], { o: GLOW2, O: M.amarillo[2]!, e: SHINE, s: M.acero[0]!, h: M.acero[1]!, g: M.acero[3]! });

/**
 * Plastilina Mezclada: the bullet that stuck, a lump of every colour that is now no colour, with thumb
 * marks and swirls of what it was. 4 × (12 × 10): 0–1 wobbling, 2–3 with glitter (Manualidades).
 */
export function makePegote(): Canvas {
  const shapes: Rows[] = [
    ['............', '....0000....', '..00abbb00..', '.0abbbbrcc0.', '.0abrrrbcc0.', '0abrbbzzcdd0', '0bbbzzzcvcd0', '.0ccccvvdd0.', '..00dddd00..', '....0000....'],
    ['............', '............', '..00000000..', '.0abbbbbcc0.', '0abbrrrbbcc0', '0abrbbzzccd0', '0bbczzzvvcd0', '.0ccccvvdd0.', '..00dddd00..', '....0000....'],
  ];
  const glitter: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [[[4, 2], [7, 4], [3, 6], [8, 7]], [[3, 4], [8, 3], [5, 7], [9, 6]]];
  const C = M.ciruela;
  const base: Cols = { '0': INK, a: mix(C[0]!, SHINE, 0.35), b: C[0]!, c: C[1]!, d: C[2]!, r: M.rojo[1]!, z: M.azul[2]!, v: M.verde[2]! };
  const one = sheet(shapes, base);
  const cv = new Canvas(48, 10);
  cv.blit(one, 0, 0);
  cv.blit(one, 24, 0);
  glitter.forEach((g, f) => g.forEach(([x, y], i) => cv.put(24 + f * 12 + x, y, i % 2 ? M.rosa[1]! : SHINE)));
  return cv;
}

/** Every sheet of this file by texture key: who draws it and the size of its frames. */
export const ENEMY_SHOT_SHEETS: Readonly<Record<string, readonly [() => Canvas, number, number]>> = {
  'bala-tarjeta': [makeLoyaltyCard, 10, 8],
  'bala-factura': [makeInvoice, 10, 10],
  'bola-escarcha': [makeFrostBall, 9, 9],
  'producto-caducado': [makeExpiredProducts, 12, 14],
  'bala-tuerca': [makeNut, 9, 9],
  'bala-confeti': [makeConfetti, 7, 7],
  // 0-7 the shoe, 8-15 the handbag.
  'bala-accesorio': [makeAccessory, 9, 9],
  'bala-pegatina': [makeSticker, 9, 9],
  'bala-tira': [makeShredStrip, 9, 9],
  'bala-folio': [makeSheet, 9, 9],
  'bala-tinta': [makeInkDrop, 9, 9],
  'tinta-denegado': [makeInkSquare, 40, 26],
  'bala-tarjeta-visita': [makeBusinessCard, 10, 8],
  'bala-diapositiva': [makeSlide, 9, 9],
  'bala-recorte': [makeCut, 9, 9],
  'carta-despido': [makeDismissalLetter, 12, 10],
  'tique-turno': [makeTicket, 9, 7],
  'bola-acero': [makeSteelBall, 7, 7],
  // 0 flying, 1 stopped, typing.
  bocadillo: [makeBubbles, 11, 9],
  // 0 «SÍ», 1 «NO».
  'boton-ayuda': [makeHelpButtons, 13, 10],
  'bala-llamada': [makeCall, 13, 13],
  'bala-clavija': [makePlug, 12, 6],
  'bala-cable': [makeCord, 10, 10],
  // 0 a quaver, 1 two beamed notes.
  'nota-espera': [makeNotes, 9, 10],
  'bala-tornillo': [makeScrew, 10, 10],
  'bala-muelle': [makeSpring, 10, 10],
  'bala-tecla': [makeKey, 10, 10],
  'bala-espuma': [makeFoam, 16, 16],
  'bala-calcetin': [makeSock, 12, 12],
  'bala-gota': [makeDrop, 10, 10],
  'bala-archivo': [makeFile, 12, 12],
  'bala-cartucho': [makeCartridge, 12, 12],
  'bala-cupon-falso': [makeFakeCoupon, 12, 12],
  'bala-burbuja': [makeGlug, 12, 12],
  'bala-vaso': [makeCup, 11, 11],
  'bala-letra': [makeLetter, 7, 7],
  'bala-asterisco': [makeAsterisk, 13, 13],
  salpicon: [makeSplash, 14, 12],
  escarcha: [makeFrostPatch, FROST_W, FROST_H],
  'charco-estano': [makeTinPuddle, 12, 10],
  'pegote-plastilina': [makePegote, 12, 10],
};
