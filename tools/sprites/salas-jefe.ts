// M14c (a9e): what stands, lies or runs in the bosses' rooms, in the new style
// (docs/ESTILO_ARTE.md, «Los trastos de las salas de jefe»): the Nube's folder, the Consola's loot
// box, the Director's long table and glass partitions, the Centralita's low counters and menu zones,
// and the Trituradora's belt, rollers, crates and «APTO» labels. Sizes and anchors do not change (the
// constants stay with each boss): the collision boxes of src/data/props.ts were made for them.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { INK, MATERIALS, SHINE, toneAt, type Material, type Ramp6 } from '../../src/art/paleta.ts';
import { Paint, lightAt, norm } from '../../src/art/pintor.ts';
import { stencil, stencilWidth } from '../../src/art/warehouse.ts';
import { pixels } from './armas-nuevo.ts';
import { LOW_COUNTER_H, LOW_COUNTER_V_H, LOW_COUNTER_V_W, LOW_COUNTER_W, ZONE_H, ZONE_W } from './centralita.ts';
import { CAJA_H, CAJA_W } from './consola.ts';
import { PARTITION_H, PARTITION_W, TABLE_H, TABLE_W } from './director.ts';
import { block } from './props-nuevo.ts';
import { BELT_TILE_W } from './trituradora.ts';

type Key = Record<string, readonly [Material, number]>;
const KEY: Key = {
  A: ['acero', 0], B: ['acero', 1], C: ['acero', 2], D: ['acero', 3], E: ['acero', 4], F: ['acero', 5],
  a: ['goma', 0], b: ['goma', 1], c: ['goma', 2], d: ['goma', 3], e: ['goma', 4], k: ['goma', 5],
  w: ['abs', 0], v: ['abs', 1], u: ['abs', 2], t: ['abs', 3],
  y: ['amarillo', 1], Y: ['amarillo', 2], z: ['amarillo', 3], x: ['amarillo', 0],
  r: ['rojo', 1], R: ['rojo', 2], q: ['rojo', 3], Q: ['rojo', 4],
  g: ['verde', 1], h: ['verde', 2], H: ['verde', 3],
  i: ['azul', 1], I: ['azul', 2], J: ['azul', 3], K: ['azul', 4],
  l: ['laton', 0], L: ['laton', 1], P: ['laton', 2],
};
const art = (p: Paint, x: number, y: number, rows: readonly string[], more: Key = {}): void => pixels(p, x, y, rows, { ...KEY, ...more });

// ---------------------------------------------------------------------------------------------
// La Nube and the Consola

/** The Nube's folder, 20 × 18: «Sin título (37)», a lever-arch file stuffed with what nobody will ever sort. */
export function makeFolder(): Canvas {
  const p = new Paint(20, 18);
  art(p, 4, 1, ['.wwwvwwww...', 'wwvwwwvwwwu.', 'wuwwvwuwwwwu']);
  block(p, 5, 4, 14, 0, 13, 'carton', 1, 0);
  // The spine, in the shade, with its ring and its little card.
  p.rect(1, 4, 5, 13, 'carton', 3);
  p.rect(1, 4, 1, 13, 'carton', 2);
  p.rect(5, 4, 1, 13, 'carton', 4);
  art(p, 2, 6, ['CD', 'k4', '..', 'ww', 'wu', 'ww'], { 4: ['carton', 4] });
  art(p, 8, 7, ['wwwwwwww', 'wDDDwDDu', 'wwwwwwwu', 'wDDwwwwu', 'uuuuuuuu']);
  // Still «in the cloud».
  art(p, 10, 13, ['.ww.', 'wwwu', 'uuuu']);
  return p.outline();
}

/** The Consola's loot box, 24 × 24: 0–1 glowing through the crack of the lid, 2–3 rattling before it opens by itself. */
export function makeLootFrames(): Canvas[] {
  return [0, 1, 2, 3].map((f) => {
    const p = new Paint(CAJA_W, CAJA_H);
    const x = 3 + (f === 2 ? -1 : f === 3 ? 1 : 0);
    const up = f >= 2 ? 2 : 0;
    // The body: violet lacquer, the dark side on the left, brass corners.
    block(p, x, 12, 18, 0, 11, 'violeta', 3, 2);
    p.rect(x, 12, 4, 11, 'violeta', 5);
    p.rect(x, 12, 1, 11, 'violeta', 4);
    for (const cx of [x + 4, x + 16]) {
      p.rect(cx, 12, 2, 11, 'laton', 1);
      p.rect(cx + 1, 12, 1, 11, 'laton', 2);
    }
    p.rect(x + 4, 21, 14, 2, 'laton', 2);
    p.rect(x + 4, 21, 14, 1, 'laton', 1);
    art(p, x + 8, 14, ['.ww.', 'w..w', '..w.', '....', '..w.'], {});
    // The light through the crack.
    p.rect(x + 1, 11 - up, 17, 1 + up, 'amarillo', f === 0 ? 1 : 0);
    if (f) p.rect(x + 5, 11 - up, 9, 1, 'amarillo', 0);
    // The lid, rounded, its brass band and the lock that takes money.
    const L = MATERIALS.violeta as Ramp6;
    for (let j = 0; j < 7; j++) {
      const inset = j === 0 ? 2 : j === 1 ? 1 : 0;
      const { light } = lightAt(norm([0, (j - 4) / 5, 0.8]));
      for (let i = inset; i < 18 - inset; i++) p.px(x + i, 4 + j - up, 'violeta', i < 4 ? 4 + (j > 4 ? 1 : 0) : toneAt(L, light, 0, 0, 0) + (i > 15 ? 1 : 0));
    }
    for (const cx of [x + 4, x + 16]) p.rect(cx, 4 - up, 2, 7, 'laton', 1);
    p.rect(x, 10 - up, 18, 1, 'laton', 2);
    art(p, x + 9, 8 - up, ['lLLP', 'LkkP', 'LLPP']);
    const out = p.outline();
    // Sparkles, not outlined.
    if (f === 1) for (const [sx, sy] of [[19, 1], [18, 2], [20, 2], [19, 3]] as const) out.put(sx, sy, MATERIALS.amarillo[0]!);
    if (f >= 2) for (const [sx, sy] of [[3, 1], [20, 2], [21, 5]] as const) out.put(sx, sy, SHINE);
    return out;
  });
}

// ---------------------------------------------------------------------------------------------
// El Director

/**
 * A glass partition of the Sala de Juntas, 72 × 24, solid to its edges: an aluminium rail, three
 * frosted panes with the band of film that stops people looking in, and the dot that stops them
 * walking in. Frame 1: the dashed outline of where it is going to be.
 */
export function makeGlassFrames(): Canvas[] {
  const W = PARTITION_W;
  const H = PARTITION_H;
  const p = new Paint(W, H);
  p.rect(0, 0, W, H, 'acero', 4);
  // The rail, seen from above.
  p.rect(0, 0, W, 6, 'acero', 2);
  p.rect(0, 0, W, 1, 'acero', 0);
  p.rect(0, 3, W, 1, 'acero', 4);
  p.rect(0, 4, W, 1, 'acero', 1);
  p.rect(0, 6, W, 1, 'acero', 6);
  for (const k of [0, 24, 48]) {
    // A pane: the light slides down it in a wide streak and a thin one.
    for (let y = 7; y < 21; y++) {
      for (let x = 2; x < 22; x++) {
        const s = x + y - (k === 24 ? 4 : 0);
        const streak = s >= 17 && s <= 20 ? 1 : s === 23 ? 1 : 0;
        p.px(k + x, y, 'vidrio', (y < 9 ? 2 : 3) - streak);
      }
    }
    p.rect(k + 2, 12, 20, 4, 'vidrio', 1);
    for (let x = 3; x < 22; x += 3) p.px(k + x, 13 + (x % 2), 'vidrio', 3);
    for (const x of [k, k + 22]) {
      p.rect(x, 7, 1, 14, 'acero', x === k ? 2 : 3);
      p.rect(x + 1, 7, 1, 14, 'acero', x === k ? 5 : 4);
    }
  }
  // At the height of a forehead, the dot; and the mark of the forehead.
  art(p, 33, 8, ['.rrr.', 'rRRRq', 'rwwwq', 'qRRRq', '.qqq.']);
  art(p, 56, 9, ['.22.', '2..2', '.22.'], { 2: ['vidrio', 2] });
  p.rect(0, 21, W, 1, 'acero', 2);
  p.rect(0, 22, W, 1, 'acero', 4);
  p.rect(0, 23, W, 1, 'acero', 6);
  const solid = p.cv;
  for (let x = 0; x < W; x++) solid.put(x, H - 1, INK);
  const ghost = new Canvas(W, H);
  const [G, D] = [MATERIALS.vidrio[0]!, MATERIALS.vidrio[2]!];
  for (let x = 0; x < W; x++) {
    if (x % 6 >= 4) continue;
    ghost.put(x, 0, G);
    ghost.put(x, H - 1, D);
  }
  for (let y = 0; y < H; y++) {
    if (y % 6 >= 4) continue;
    ghost.put(0, y, G);
    ghost.put(W - 1, y, D);
  }
  return [solid, ghost];
}

/**
 * The long table of the Sala de Juntas, 168 × 52 (capacity: one). Polished teak with the lamps
 * reflected in it; down the far side, five chairs with nobody in them, and on it one of everything.
 */
export function makeJuntaTable(): Canvas {
  const W = TABLE_W;
  const p = new Paint(W, TABLE_H);
  const T: Material = 'teca';
  // The chairs' backs: buttoned imitation leather.
  for (const c of [18, 50, 82, 114, 146]) {
    art(p, c - 7, 1, [
      '..0111111122..',
      '.111111112223.',
      '11122112211233',
      '11232112321233',
      '12222222222334',
      '12222222222334',
      '22333333333344',
    ], { 0: ['polipiel', 0], 1: ['polipiel', 1], 2: ['polipiel', 2], 3: ['polipiel', 3], 4: ['polipiel', 4] });
  }
  // The top: rounded ends, long grain, the bevel of the front edge.
  const top = 8;
  const deep = 26;
  for (let j = 0; j < deep; j++) {
    const inset = j === 0 || j === deep - 1 ? 4 : j === 1 || j === deep - 2 ? 2 : 1;
    for (let x = inset; x < W - inset; x++) {
      // Veneer: wavy strips a tone darker.
      const wave = Math.round(Math.sin(x / 17) * 1.4 + Math.sin(x / 7.3) * 0.6);
      const g = (j + wave) % 7 === 0 && (x * 7 + j * 13) % 11 < 8;
      p.px(x, top + j, T, j === 0 ? 1 : g ? 4 : 3);
    }
  }
  p.rect(3, top + deep - 1, W - 6, 1, T, 1);
  p.rect(2, top + deep, W - 4, 1, T, 4);
  // The reflection of the lamps: two soft bars.
  for (const [x, n] of [[48, 22], [112, 18]] as const) {
    p.rect(x, top + 3, n, 1, T, 1);
    p.rect(x + 2, top + 4, n - 4, 1, T, 2);
  }
  // The front: panels with their moulding, down to a plinth.
  const fy = top + deep + 1;
  p.rect(3, fy, W - 6, TABLE_H - fy - 1, T, 5);
  for (const x of [6, 60, 114]) {
    p.rect(x, fy + 2, 48, 10, T, 4);
    p.rect(x, fy + 2, 48, 1, T, 6);
    p.rect(x, fy + 2, 1, 10, T, 6);
    p.rect(x, fy + 11, 48, 1, T, 3);
    p.rect(x + 47, fy + 3, 1, 9, T, 3);
  }
  p.rect(3, TABLE_H - 3, W - 6, 2, T, 6);
  // The company's plate on the middle panel.
  art(p, 78, fy + 5, ['lLLLLLLLLLLP', 'LPLPPLPPLPLP', 'PPPPPPPPPPPP']);
  // The laptop: the chart, which he presents upside down when it suits him.
  art(p, 17, top - 1, ['bbbbbbbbbbbbbbbbbbbbbb', 'b22222222222222222222d', 'b2rr22222222222222222d', 'b222rr222222222222222d', 'b22222rrr222222222222d', 'b222222222rr222222222d',
    'b22222222222rrr222222d', 'b222222222222222rr222d', 'b22222222222222222rq2d', 'b22222222222222222222d', 'bddddddddddddddddddddd'], { 2: ['vidrio', 1] });
  art(p, 14, top + 10, ['BBBBBBBBBBBBBBBBBBBBBBBBBBBC', 'CkdkdkdkdkdkdkdkdkdkdkdkdkCD', 'CdkdkdkdkdkdkdkdkdkdkdkdkdCD', 'CCCCCCCCCCEEEEEECCCCCCCCCCCD', 'DDDDDDDDDDDDDDDDDDDDDDDDDDDE']);
  // The pile: «Plan de Reestructuración», first to fourth edition.
  for (const [i, m] of (['azul', 'granate', 'azul', 'carton'] as const).entries()) {
    const y = top + 16 - i * 3;
    p.rect(50 + (i % 2) * 2, y, 22, 3, m, 2);
    p.rect(50 + (i % 2) * 2, y, 22, 1, m, 1);
    p.rect(51 + (i % 2) * 2, y + 1, 20, 1, 'abs', 1);
    p.rect(50 + (i % 2) * 2, y + 2, 22, 1, m, 4);
  }
  p.rect(52, top + 3, 22, 4, 'carton', 1);
  art(p, 57, top + 4, ['wwwwwwwwww', 'wrrrrrrrrw']);
  // The projector's remote, and somebody's coffee ring.
  art(p, 83, top + 18, ['bbbbbbbbbb', 'bckcrckcgd', 'dddddddddd']);
  art(p, 92, top + 8, ['.55.', '5..5', '5..5', '.5..'], { 5: [T, 5] });
  // The jug and the one glass.
  art(p, 101, top + 4, ['.0000..', '.1222..', '011223.', '0122233', '0iIIJ.3', '0iIIJ33', '0iIIJ..', '1JJJK..', '.3333..'], { 0: ['vidrio', 0], 1: ['vidrio', 1], 2: ['vidrio', 2], 3: ['vidrio', 4] });
  art(p, 110, top + 9, ['0113', '0223', '0iI3', '1JJ3'], { 0: ['vidrio', 0], 1: ['vidrio', 1], 2: ['vidrio', 2], 3: ['vidrio', 4] });
  // His place: the blotter, the letter waiting for a signature, the pen that costs three salaries.
  p.rect(122, top + 5, 36, 16, 'polipiel', 3);
  p.rect(122, top + 5, 36, 1, 'polipiel', 1);
  p.rect(122, top + 20, 36, 1, 'polipiel', 5);
  art(p, 128, top + 7, ['wwwwwwwwwwwwwwwwwu', 'wwDDDDDDwwwwwwwwwu', 'wwwwwwwwwwwwwwwwwu', 'wwDDDDDDDDDDDDDwwu', 'wwDDDDDDDDDDDwwwwu', 'wwDDDDDDDDDDDDDwwu', 'wwwwwwwwwwwwwwwwwu',
    'wwwwwwwwwrrwrwrwwu', 'wwwwwwwwDDDDDDDwwu', 'uuuuuuuuuuuuuuuuuu']);
  art(p, 148, top + 9, ['......lk', '.....kk.', '....kk..', '...kk...', '..lk....', '.L......']);
  // The name plate.
  art(p, 124, top + 21, ['lLLLLLLLLLLLLLLLLLLLLLLP', 'LkkLkLkkLkkLkkkLkkLkkLLP', 'LkLLkLkLLkLLkLLLkLLkLLLP', 'PPPPPPPPPPPPPPPPPPPPPPPP']);
  return p.outline();
}

// ---------------------------------------------------------------------------------------------
// La Centralita

/** Department colours: the stripe of each plate. */
const DEPT: ReadonlyArray<readonly [Material, number]> = [['rojo', 2], ['azul', 2], ['amarillo', 2], ['abs', 3]];

/** The desk top of this floor's counters: laminate of «Azul Servicio», worn pale where hands go. */
function desk(p: Paint, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, 'servicio', 1);
  p.rect(x, y, w, 1, 'servicio', 0);
  for (let i = 0; i < (w * h) / 40; i++) p.px(x + ((i * 29 + i * i * 5) % w), y + 2 + ((i * 17) % (h - 3)), 'servicio', 2);
}

/**
 * The low counters, 72 × 30: one per department, its plate on the front and on top what is left of
 * the department. Bullets stop on them; the toaster rolls over.
 */
export function makeDeptCounters(): Canvas[] {
  return DEPT.map(([m, t], i) => {
    const W = LOW_COUNTER_W;
    const p = new Paint(W, LOW_COUNTER_H);
    desk(p, 0, 1, W, 11);
    art(p, 22, 4, ['..000000000000..', '.00000000000000.', '...0000000000...'], { 0: ['servicio', 0] });
    // The lit edge, the steel strip, the panels and the kick plate.
    p.rect(0, 12, W, 1, 'servicio', 0);
    p.rect(0, 13, W, 1, 'servicio', 4);
    p.rect(0, 14, W, 12, 'servicio', 3);
    for (const x of [0, 24, 48]) {
      p.rect(x + 1, 15, 22, 1, 'servicio', 4);
      p.rect(x + 1, 24, 22, 1, 'servicio', 2);
      p.rect(x, 14, 1, 12, 'servicio', 5);
    }
    p.rect(0, 26, W, 3, 'goma', 4);
    p.rect(0, 26, W, 1, 'goma', 2);
    art(p, 8, 22, ['22...', '..222'], { 2: ['servicio', 2] });
    // The plate: the department's colour and its number.
    p.rect(27, 15, 18, 10, 'abs', 1);
    p.rect(27, 15, 18, 1, 'abs', 0);
    p.rect(27, 24, 18, 1, 'abs', 3);
    p.rect(27, 15, 6, 10, m, t);
    p.rect(27, 15, 6, 1, m, t - 1);
    const NUM = [['.k.', 'kk.', '.k.', '.k.', 'kkk'], ['kk.', '..k', '.k.', 'k..', 'kkk'], ['kk.', '..k', '.k.', '..k', 'kk.'], ['k.k', 'k.k', 'kkk', '..k', '..k']][i]!;
    art(p, 37, 17, NUM);
    // The pen on its chain (the pen has no ink; the chain is new).
    art(p, 6, 3, ['iIIIIJk....', '.......A...', '........C..', '........A..', '.........C.']);
    if (i === 0) {
      // The bell: «Toque para ser atendido». Worn smooth.
      art(p, 49, 1, ['...dd...', '..ABBC..', '.ABBCCD.', 'ABBCCCDE', 'dddddddd', '.eeeeee.']);
    } else if (i === 1) {
      // Forms, in triplicate.
      art(p, 47, 1, ['.wwwwwwwwwwu', 'wwDDDDwDDwwu', 'uuuuuuuuuuut', '.wwwwwwwwwwu', '.uuuuuuuuuut', 'wwwwwwwwwwu.', 'uuuuuuuuuut.']);
    } else if (i === 2) {
      // A phone for repairs. It needs repairing.
      art(p, 47, 1, ['.bb......bb.', 'bccbbbbbbccd', 'cddccccccdde', '.dd.BrBB.dd.', '...CDCDCD...', '...DEEEED...']);
    } else {
      // «Cerrado», standing, and the plant that went with the last one.
      art(p, 46, 0, ['.wwwwwwwwwu', '.wrRrRrRrwu', '.wwwwwwwwwu', '.wDDDDDDwwu', '.uuuuuuuuuu', 'tttttttttttt']);
      art(p, 60, 2, ['.o.O.', 'O.o.o', '.ooO.', '.111.', '.122.'], { o: ['oxido', 1], O: ['oxido', 2], 1: ['teca', 1], 2: ['teca', 3] });
    }
    const cv = p.outline();
    // Solid to its edges (they stand side by side), closed at the ends with a line of ink.
    for (let y = 0; y < LOW_COUNTER_H; y++) {
      cv.put(0, y, INK);
      cv.put(W - 1, y, INK);
    }
    return cv;
  });
}

/** The partition between departments, 24 × 82: three tiles of desk seen from above, its front at the near end. */
export function makeDeptDivider(): Canvas {
  const W = LOW_COUNTER_V_W;
  const H = LOW_COUNTER_V_H;
  const p = new Paint(W, H);
  const len = H - 15;
  desk(p, 1, 1, W - 2, len);
  p.rect(1, 1, 1, len, 'servicio', 0);
  p.rect(W - 2, 2, 1, len - 1, 'servicio', 3);
  // Where two worktops meet, a steel strip.
  for (const y of [23, 46]) {
    p.rect(1, y, W - 2, 1, 'acero', 1);
    p.rect(1, y + 1, W - 2, 1, 'servicio', 3);
  }
  // A ticket («su turno ha pasado»), a ring, the pen, and a chain with no pen.
  art(p, 6, 8, ['wwwwwu', 'wrrwwu', 'wwwwwu', 'wkkkwu', 'wkwkwu', 'wkkkwu', 'wwwwwu', 'wDDDwu', 'uwuwuu']);
  art(p, 13, 29, ['.33.', '3..3', '3..3', '.33.'], { 3: ['servicio', 3] });
  art(p, 6, 36, ['i....', 'II...', '.IJ..', '..Jk.']);
  art(p, 8, 54, ['A...', '.C..', 'A...', '.C..', '..A.', '...C']);
  const fy = len + 1;
  p.rect(1, fy, W - 2, 1, 'servicio', 0);
  p.rect(1, fy + 1, W - 2, 1, 'servicio', 5);
  p.rect(1, fy + 2, W - 2, 8, 'servicio', 3);
  p.rect(1, fy + 2, 1, 8, 'servicio', 2);
  p.rect(W - 3, fy + 2, 2, 8, 'servicio', 4);
  p.rect(1, fy + 10, W - 2, 3, 'goma', 4);
  p.rect(1, fy + 10, W - 2, 1, 'goma', 2);
  return p.outline();
}

/**
 * The voice menu's zones on the floor, 72 × 48, see-through: 0–2 waiting (a key of a phone, pale blue
 * and dashed), 3–5 with the bullets coming (red, striped, its edge solid).
 */
export function makeZoneFrames(): Canvas[] {
  const out: Canvas[] = [];
  const W = ZONE_W;
  const H = ZONE_H;
  const a = (c: RGBA, v: number): RGBA => [c[0], c[1], c[2], v];
  for (const danger of [false, true]) {
    const R = MATERIALS[danger ? 'rojo' : 'vidrio'];
    for (const n of [1, 2, 3]) {
      const cv = new Canvas(W, H);
      const inside = (x: number, y: number, g: number): boolean => {
        // A rectangle with corners of 5 px, `g` px in from the edge.
        const r = 5;
        const dx = Math.max(g + r - x, x - (W - 1 - g - r), 0);
        const dy = Math.max(g + r - y, y - (H - 1 - g - r), 0);
        return x >= g && y >= g && x < W - g && y < H - g && dx * dx + dy * dy <= (r + 0.4) ** 2;
      };
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (!inside(x, y, 0)) continue;
          const edge = !inside(x, y, 1);
          const rim = !edge && !inside(x, y, 3);
          const along = (x + y) % 8;
          if (edge) {
            if (danger || along < 5) cv.put(x, y, a(R[1]!, 235));
            else cv.put(x, y, a(R[4]!, 60));
          } else if (rim) cv.put(x, y, a(R[danger ? 2 : 3]!, danger ? 110 : 40));
          else if (danger && (x + y) % 12 < 5) cv.put(x, y, a(R[2]!, 105));
          else cv.put(x, y, a(R[3]!, danger ? 62 : 34));
        }
      }
      // «PULSE» and the number, as big as the key of a phone for tired eyes, with a step of shade.
      const light = danger ? MATERIALS.rojo[0]! : MATERIALS.vidrio[0]!;
      stencil(cv, Math.floor((W - stencilWidth('PULSE')) / 2), 6, 'PULSE', light);
      const digit = new Canvas(8, 12);
      stencil(digit, 0, 2, String(n), light);
      const k = 4;
      const nx = Math.floor((W - stencilWidth(String(n)) * k) / 2);
      for (const [off, c] of [[1, a(INK, 150)], [0, light]] as const) {
        for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) if (digit.get(i, j)[3] > 0) {
          for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) cv.set(nx + i * k + u + off, 16 + (j - 2) * k + v + off, c);
        }
      }
      out.push(cv);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// La Trituradora

/** The belt of «Despiece», a 48 × 24 tile running right: rubber slats polished by what went over them, dark under the bullets. */
export function makeDespieceBelt(): Canvas {
  const p = new Paint(BELT_TILE_W, 24);
  for (let x = 0; x < BELT_TILE_W; x++) {
    const s = x % 6;
    p.rect(x, 0, 1, 24, 'goma', s === 5 ? 5 : s === 0 ? 3 : 4);
  }
  // Scratches along the way it runs, a smear of grease, and one bolt that has been round since Tuesday.
  for (const [x, y, n] of [[1, 4, 4], [13, 19, 3], [25, 9, 4], [31, 15, 3], [43, 3, 3], [38, 20, 4]] as const) p.rect(x, y, n, 1, 'goma', 3);
  art(p, 27, 18, ['.ee.', 'eeee', '.ee.'], { e: ['goma', 5] });
  art(p, 42, 12, ['D.', 'ED'], {});
  // One chevron per tile, its paint going.
  for (let k = 0; k < 6; k++) {
    for (const y of [6 + k, 17 - k]) {
      // Worn, but it has to tell which way the floor goes.
      p.px(8 + k, y, 'mostaza', 3);
      p.px(9 + k, y, 'mostaza', k === 2 && y < 12 ? 5 : 3);
      p.px(10 + k, y, 'mostaza', 4);
    }
  }
  return p.cv;
}

/** The intake at its end, 16 × 24, two frames: toothed rollers turning into the dark, and the striped edge that came too late. */
export function makeIntakeSheet(): Canvas {
  const sheet = new Canvas(32, 24);
  for (const f of [0, 1]) {
    const p = new Paint(16, 24);
    p.rect(0, 0, 16, 24, 'quemada', 4);
    for (let y = 0; y < 24; y += 8) {
      p.cylinderH(4, y + 1, 9, 6, 'acero');
      // The teeth go round: lit at the top of the turn, dark at the bottom.
      for (let k = 0; k < 3; k++) {
        const t = (k * 2 + f) % 6;
        for (const x of [5, 8, 11]) p.px(x + (k % 2), y + 1 + t, 'acero', t < 2 ? 5 : 6);
        p.px(3, y + 1 + t, 'acero', t < 3 ? 1 : 3);
        p.px(2, y + 1 + t, 'acero', t < 3 ? 2 : 4);
      }
      p.px(13, y + 3, 'acero', 2);
      p.px(13, y + 4, 'acero', 4);
    }
    // What got caught.
    art(p, 1, f ? 14 : 15, ['r', '.R'], {});
    for (let y = 0; y < 24; y++) {
      const on = ((y + f * 2) >> 2) % 2 === 0;
      p.px(14, y, on ? 'mostaza' : 'goma', on ? 2 : 5);
      p.px(15, y, on ? 'mostaza' : 'goma', on ? 3 : 5);
    }
    sheet.blit(p.cv, f * 16, 0);
  }
  return sheet;
}

/** «Control de calidad»: three crates of parts that came down from above, 26 × 46, tape, strap and the «APTO» of somebody who did not look. */
export function makeCrates(): Canvas {
  const p = new Paint(26, 46);
  const crate = (x: number, y: number, w: number): void => {
    block(p, x, y, w, 4, 10, 'maquinaria', 3, 1);
    for (let i = 4; i < w - 3; i += 5) {
      p.rect(x + i, y + 7, 1, 6, 'maquinaria', 4);
      p.rect(x + i + 1, y + 7, 1, 6, 'maquinaria', 2);
    }
    // The hand hole, the tape over the lid.
    art(p, x + 2, y + 6, ['eeeee', '.kkk.']);
    const t = x + Math.floor(w / 2) - 1;
    p.rect(t, y, 3, 4, 'carton', 1);
    p.rect(t, y + 4, 3, 3, 'carton', 2);
  };
  // The lowest first: each one hides the foot of the lid behind it.
  crate(1, 5, 23);
  crate(3, 18, 22);
  crate(1, 31, 24);
  // What did not fit: half a toaster and a coil.
  art(p, 3, 1, ['.BBBBC.', 'BCkCkCD', 'BCCCCCE', 'CDDDDEE'], {});
  art(p, 15, 2, ['.rR.', 'r..q', 'Rqq.'], {});
  // The label on the middle one.
  art(p, 12, 25, ['gggggggH', 'ghhhwhhH', 'gwhwhhhH', 'ghwhhhhH', 'HHHHHHHH']);
  // The strap round the lot.
  for (let y = 5; y < 45; y++) {
    const x = y < 19 ? 20 : y < 32 ? 21 : 21;
    p.px(x, y, 'abs', y % 7 === 0 ? 2 : 0);
    p.px(x + 1, y, 'abs', 3);
  }
  return p.outline();
}

/** The «APTO» label on the floor, 36 × 18: thick paper, the green band, the small print, one corner already coming off. */
export function makeAptoSticker(): Canvas {
  const p = new Paint(36, 18);
  p.rect(2, 1, 32, 16, 'abs', 0);
  p.rect(1, 2, 34, 14, 'abs', 0);
  p.rect(2, 16, 32, 1, 'abs', 3);
  p.rect(34, 3, 1, 13, 'abs', 2);
  p.rect(3, 3, 30, 8, 'verde', 3);
  p.rect(3, 3, 30, 1, 'verde', 2);
  p.rect(3, 10, 30, 1, 'verde', 4);
  const tmp = new Canvas(30, 8);
  stencil(tmp, 0, 1, 'APTO', SHINE);
  const x0 = 3 + Math.floor((30 - stencilWidth('APTO')) / 2);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 30; x++) if (tmp.get(x, y)[3] > 0) p.px(x0 + x, 4 + y, 'abs', 0);
  for (let x = 4; x < 27; x += 4) p.rect(x, 12, 3, 1, 'abs', 3);
  for (let x = 4; x < 20; x += 4) p.rect(x, 14, 2, 1, 'abs', 3);
  // The corner, peeling: its back, in shade, and the floor under it.
  art(p, 29, 1, ['uuu...', '.tuuu.', '..tuuv', '...tuv', '....tt']);
  p.erase(33, 1);
  p.erase(34, 2);
  return p.outline();
}

/** The label in flight, 14 × 9, two frames: face up, then edge on. */
export function makeAptoFlying(): Canvas {
  const sheet = new Canvas(28, 9);
  const a = new Paint(14, 9);
  art(a, 1, 1, ['wwwwwwwwwwu.', 'whhhhhhhhhuu', 'wHHwHHHwHHwu', 'wHHHwHwHHHwu', 'wHHHHwHHHHwu', 'wwwwwwwwwwwu', 'tttttttttttt']);
  const b = new Paint(14, 9);
  art(b, 1, 3, ['.wwwwwwwwww.', 'whhhhhhhhhhu', '.uuuuuuuuuu.']);
  sheet.blit(a.outline(), 0, 0);
  sheet.blit(b.outline(), 14, 0);
  return sheet;
}
