// Floor decoration by floor (M14b (h11b), the human's note of 2026-11-13: «los escenarios son
// pésimos, necesito más detalles, más decoración»). What the room painter (src/art/room.ts) puts on
// top of the tiles so a room tells you which floor of the store you are on:
//
// - the contact shadow of the walls on the floor (the back wall is tall: its shadow is long);
// - clutter piled in the corners (two or three pieces of the floor's own junk);
// - odd pieces left along the walls.
//
// Everything here is decoration, painted into the room's background: nothing collides. So every
// piece is low (lying on the floor, at most a knee high), a little darker and less saturated than
// the props you can use (src/data/props.ts: boxes, barrels, tables), and never in the bullets'
// colours (bright red, cyan), so it is never mistaken for something that blocks or hurts.
//
// M14c (a9a): redrawn in the new style (docs/ESTILO_ARTE.md), six pieces per floor, each drawn as
// rows of letters over the palette's ramps (digits: tones of the piece's own material).
import { Rng } from '../sim/rng.ts';
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, mix, type Material } from './paleta.ts';

/** How far a piece sinks towards the ink (the props you can use are drawn at full colour). */
export const DECOR_DIM = 0.27;

export interface Piece {
  canvas: Canvas;
  /** Its name, for the room's feature list (tests). */
  name: string;
}

/** A piece: its materials (one is picked), its drawings (one is picked; short rows are padded) and whether it can lie the other way round. */
interface Junk {
  name: string;
  ramps: readonly Material[];
  art: ReadonlyArray<readonly string[]>;
  flip?: boolean;
}

const M = MATERIALS;
/** The fixed colours. Capital: the same thing in shade. */
export const LETTERS: Readonly<Record<string, RGBA>> = {
  k: INK,
  w: M.crema[2]!, W: M.crema[3]!, e: M.crema[4]!,
  a: M.acero[2]!, A: M.acero[3]!, S: M.acero[4]!, D: M.acero[5]!,
  g: M.goma[2]!, G: M.goma[4]!,
  r: M.granate[2]!, R: M.granate[3]!, Q: M.granate[4]!,
  y: M.mostaza[2]!, Y: M.mostaza[3]!,
  b: M.azul[3]!, B: M.azul[4]!, N: M.azul[5]!,
  v: M.verde[3]!, V: M.verde[4]!,
  c: M.carton[2]!, C: M.carton[3]!, X: M.carton[4]!,
  o: M.oxido[1]!, O: M.oxido[2]!,
  h: M.haya[2]!, H: M.haya[3]!, J: M.haya[4]!,
  p: M.rosa[2]!, P: M.rosa[3]!,
  l: M.laton[1]!, L: M.laton[2]!,
};

export const JUNK: readonly (readonly Junk[])[] = [
  [
    {
      // A box somebody flattened and left there, its tape still on.
      name: 'carton-plano', ramps: ['carton'], flip: true,
      art: [[
        '...1111111111111',
        '..122222232222223',
        '.1222222232222233',
        '1222222223222223',
        'hhhhhhhhhhhhhhh3',
        'HHHHHHHHHHHHHHH4',
        '1222222232222233',
        '.22XX2223222233',
        '..3333334333334',
      ]],
    },
    {
      // A pallet; on one, the box nobody took off it.
      name: 'palet', ramps: ['haya'],
      art: [[
        '222.222.222.222.2223',
        '333.333.333.333.3334',
        '4444444444444444444',
        '222.222.22..222.2223',
        '333.333.3...333.3334',
        '4444444444444444444',
        '222.222.222.222.2223',
        '333.333.333.333.3334',
        '555.kkk.555.kkk.5555',
      ], [
        '222.222.222.222.2223',
        '33cccccccccccc3.3334',
        '44ccccchhcccCC44444',
        '22ccccchhcccCC2.2223',
        '33CCCCCHHCCCCC3.3334',
        '44CCCCCHHCCCXX44444',
        '22CwwwCHHCCCXX2.2223',
        '33XXXXXXXXXXXX3.3334',
        '555.kkk.555.kkk.5555',
      ]],
    },
    {
      // Packing peanuts, the ones that stick to everything.
      name: 'bolitas', ramps: ['crema'], flip: true,
      art: [[
        '.......22',
        '....22.33',
        '....33.22..22',
        '.22.22.33..33.22',
        '.33.33.22.22..33',
        '22.22.2233.33.22',
        '33.33.33.22.2233',
        '.........33.33',
      ]],
    },
    {
      // A roll of stretch film on its side, the end come loose.
      name: 'film', ramps: ['vidrio'], flip: true,
      art: [[
        '.3333333333333c',
        '322222222222Scc',
        '3444444444444Ckc',
        '3433333333334Ckc',
        '3444444444444Ccc',
        '3555555555555cc',
        '.55555555555.c',
        '..44444444',
      ]],
    },
    {
      // The tape gun, out of tape.
      name: 'precintadora', ramps: ['granate', 'azul'], flip: true,
      art: [[
        '...cccc',
        '..cCkkCc',
        '..ck..kcSaa',
        '..cCkkCCSSSa',
        '.233ccc3..a',
        '2333',
        '.334',
        '.3344',
        '..334',
      ]],
    },
    {
      // Delivery notes on a clipboard: signed by someone who does not work here.
      name: 'albaran', ramps: ['carton'], flip: true,
      art: [[
        '...SaaS',
        '22wSSSSww2',
        '2wwwwwwwwW3',
        '2weeeeewwW3',
        '2wwwwwwwwW3',
        '2weeeweewW3',
        '2wwwwwwwwW3',
        '2wwwwbbbwW3',
        '2WWWWWbWWW3',
        '33333333333',
      ]],
    },
  ],
  [
    {
      // Cables nobody will ever untangle.
      name: 'maraña', ramps: ['goma'], flip: true,
      art: [[
        '....2222',
        '..22....2.bbbbb',
        '.2..bbb..2b....b',
        '2..b...b.b2....b',
        '2.bb...2bb.2..b',
        '.b2...2..b.2bb',
        '.b.222..b.22.22',
        '..bb..bb....2.ee',
        '....bb.......2eW',
      ]],
    },
    {
      // Circuit boards stacked any old way.
      name: 'placas', ramps: ['verde'], flip: true,
      art: [[
        '..33333333333',
        '..3kk3l3aa3l4',
        '..3kk3333334455',
        '.333333333345',
        '.3l3kkk3l3345',
        '3333333333345',
        '3aa3l3kk3l345',
        '3aa333kk33345',
        '4444444444445',
      ]],
    },
    {
      // A mouse, belly up, its light out.
      name: 'raton', ramps: ['beige', 'goma'], flip: true,
      art: [[
        '.22222',
        '2333334.....gg',
        '23kk3334gg.g..g',
        '23kk3334..g...g',
        '2333334.......g',
        '.44444......gg',
      ]],
    },
    {
      // A crate of keyboards: all of them without the Ñ.
      name: 'teclados', ramps: ['azul'],
      art: [[
        '.wwwwwwwwwwwwww',
        '.wewewewewewewW',
        'wwwwwwwwwwwwwwWW',
        'wewewewewewewewW',
        '3333333333333334',
        '3444444444444445',
        '34kk4kk4kk4kk445',
        '34kk4kk4kk4kk445',
        '3444444444444445',
        '5555555555555555',
      ]],
    },
    {
      // A laptop that opens all the way now.
      name: 'portatil', ramps: ['lacado'], flip: true,
      art: [[
        '..222222222222',
        '..2NNNaNNNNNN3',
        '..2NNaNaNNNNN3',
        '..2NaNNNaaNNN3',
        '..2NNNNNNNaNN3',
        '..333333333333',
        '.2wkwkwkwkwkw3',
        '2wkwkwkwkwkwk3',
        '22222SSSS22223',
        '4444444444444',
      ]],
    },
    {
      // A driver CD: for a printer that was recalled.
      name: 'disco', ramps: ['vidrio'], flip: true,
      art: [[
        '....333333',
        '..33222p2233',
        '.3222222pp223',
        '32222444222223',
        '3222444444p223',
        '32224kkkk4p223',
        '32224444442222',
        '.4222244422224',
        '..44222222244',
        '....4444444',
      ]],
    },
  ],
  [
    {
      // Building blocks that will never go back in their box.
      name: 'bloques', ramps: ['mostaza'], flip: true,
      art: [[
        '.....bb.bb',
        '.....bbbbbb',
        '.2.2.BBBBBB',
        '2222.BBBBBB.r.r',
        '2222v.v....rrrrr',
        '3333vvvv...RRRRR',
        '3333VVVV.2.2.2',
        '....VVVV222222',
        '........333333',
      ]],
    },
    {
      // A ball that lost its air.
      name: 'pelota', ramps: ['granate'], flip: true,
      art: [[
        '....22ww',
        '..222wwww33',
        '.2222wwwWW33',
        '22233wwkWW333',
        '2333.wwWW.3334',
        '33333wWWW33344',
        '.3344WWWe4444',
      ]],
    },
    {
      // A toy car on its back, wheels up.
      name: 'cochecito', ramps: ['azul', 'menta'], flip: true,
      art: [[
        '..GGG......GGG',
        '..GGG......GGG',
        '3333333333333333',
        '3333333333333334',
        'y44444444444444r',
        '....4aaakaa4',
        '....4AAAkAA4',
        '.....444444',
      ]],
    },
    {
      // A puzzle with the lid off: 998 of 1000.
      name: 'puzle', ramps: ['carton'],
      art: [[
        '11111111111',
        '1bbbbbbbbb2..v',
        '1bbwwbbbbb2.vvv',
        '1bwwwwbbyb2..v',
        '1vbbbbbvvv2',
        '1vvvbbvvvV2.bb',
        '1vVVvvvVVV2bbb',
        '22222222222.bb',
        '33333333333',
      ]],
    },
    {
      // A teddy bear, face down. Its tag says it can do things.
      name: 'oso', ramps: ['haya'], flip: true,
      art: [[
        '.22....',
        '2332...22222..23',
        '.33322333333322333',
        '2333333333333333334',
        '233333333333333333',
        '.3333344333333443344',
        '23344.444444444.344',
        '.44ww.........444',
        '...wr',
      ]],
    },
    {
      // A toy xylophone with a bar missing, and the stick.
      name: 'xilofono', ramps: ['haya'], flip: true,
      art: [[
        'rr............ww',
        'rr.yy........hww',
        'rr.yy....bb.h',
        '2r2yy2222bb2h2',
        'rr.yy....bbh.pp',
        'rr.yy....bh..pp',
        '2r2yy2222bb222p2',
        'rr.YY....BB..PP',
        'RR.YY....BB',
        'RR',
      ]],
    },
  ],
  [
    {
      // Reams of paper for a printer with no toner.
      name: 'folios', ramps: ['azul', 'granate'],
      art: [[
        '.wwwwwwwwwwwwW',
        '.ww333333333wW',
        'wWW444444444WWe',
        'wwwwwwwwwwwwwW',
        'ww333333333wwW',
        'WW444444444WWe',
        '.wwwwwwwwwwwwwW',
        '.ww333333333wwW',
        '.WW444444444WWe',
      ]],
    },
    {
      // «Actas 2009», fallen open at the page nobody signed.
      name: 'archivador', ramps: ['fieltro', 'granate'], flip: true,
      art: [[
        '22222222222222222',
        '2wwwwwww3wwwwwww3',
        '2weeeeewawwwwwww3',
        '2wwwwwww3weeeeew3',
        '2weeeewwawwwwwww3',
        '2wwwwwww3weeewww3',
        '2weeeeewawwwwwww3',
        '2WWWWWWW3WWWWWWW3',
        '44444444444444444',
      ]],
    },
    {
      // The office plant, dead since the last restructuring.
      name: 'planta-seca', ramps: ['pladur'],
      art: [[
        '..O....YO',
        '.OoO.O..oO.Y',
        'Y..OoO.oO..oO',
        '.O..OoOoO.oO',
        'oO...OoO.OO.O',
        '.....OO..Y',
        '..111111111',
        '..222222233',
        '...2222233',
        '...2222334.O',
        '...2223334..Y',
        '....333344',
      ]],
    },
    {
      // Somebody's personal effects, in the box they give you for it.
      name: 'efectos-personales', ramps: ['carton'],
      art: [[
        '....kkkk.....g',
        '.ww.kppk..vv.g',
        'wwwwkppk.vVvvg',
        'wWw.kkkk..Vv.g',
        '222222222222222',
        '233333333333334',
        '2333kkkkkk33334',
        '233333333333334',
        '23wwwwww3333334',
        '444444444444445',
      ]],
    },
    {
      // «El mejor jefe del mundo», and what was in it.
      name: 'taza', ramps: ['crema'], flip: true,
      art: [[
        '.222222222',
        '2OOOOOOOOO3',
        '22XXXXXXX23.33',
        '22222222233.3',
        '22r22r22233..3',
        '2rrrrr22233..3',
        '22rrr22233..3',
        '222r22223333',
        '.333333334',
        '.XXX4444..XXX',
        '..XXXXXXXXX',
      ]],
    },
    {
      // A briefcase with nothing in it, which was the problem.
      name: 'maletin', ramps: ['polipiel', 'goma'], flip: true,
      art: [[
        '.....GGGGG',
        '....G.....G',
        '.222222222222222',
        '23333333333333334',
        '233l3333333l33334',
        '34L44444444L44445',
        '33333333333333334',
        '33333333333333334',
        '33333333333333345',
        '.555555555555555',
      ]],
    },
  ],
  [
    {
      // Complaint forms, in triplicate, weighed down with the stamp.
      name: 'hojas-reclamacion', ramps: ['granate'], flip: true,
      art: [[
        '.....HH',
        '.....hH',
        '....3333',
        '.ww.3444wwww',
        'wwwwwwwwwwwW',
        'weeeeeewwwwW.ww',
        'wwwwwwwrrrwWwww',
        'weeeewwrwrwWeww',
        'wwwwwwwrrrwWwwW',
        'WWWWWWWWWWWWWW',
      ]],
    },
    {
      // «Suelo mojado», lying where it fell. Dry since 2015.
      name: 'suelo-mojado', ramps: ['mostaza'], flip: true,
      art: [[
        '..2222222222222',
        '.222222222222223',
        '.22b2222b22b2223',
        '22bBb22bBbbBb23',
        '22bBb22bBbbBb23',
        '222B2222B22B223',
        '3333333333333G',
        '.444444444444GG',
      ]],
    },
    {
      // A bin overflowing with numbers that were never called.
      name: 'papelera-turnos', ramps: ['servicio'],
      art: [[
        '....ww..pp',
        '..pp.wwww.ww',
        '.wwwppwwppwwp',
        '.1111111111112',
        '.2kk2kk2kk2kk3',
        '.2kk2kk2kk2kk3',
        '..23333333334',
        '..2k2kk2kk2k4',
        'w.2k2kk2kk2k4',
        'ww.333333334.pp',
        '...444444444..p',
      ]],
    },
    {
      // A receiver off the hook, still on a call.
      name: 'auricular', ramps: ['goma'], flip: true,
      art: [[
        '..2222......2222',
        '.222233222222223',
        '22333333333333334',
        '23333333333333334',
        '23344444444444345.g',
        '.3445......53445.gg',
        '..55........555gg.g',
      ]],
    },
    {
      // An umbrella. Its owner is still in the queue, or was.
      name: 'paraguas', ramps: ['violeta', 'granate', 'linoleo'], flip: true,
      art: [[
        '...............HHH',
        '............l..H..H',
        'S.2222222222lSSS..H',
        'SS3333333333l.....H',
        '..444444444.l',
      ]],
    },
    {
      // A file: «Expediente 1 de 1». There are four more under it.
      name: 'expediente', ramps: ['carton'], flip: true,
      art: [[
        '....wwwwwwwwwww',
        '.222wwwwwwwwwwwW',
        '222222wwwwwwwwwW2',
        '23333333333333333',
        '23wwwwwww33333334',
        '23weeeeew33rrr334',
        '23wwwwwww33rkr334',
        '23weeewww33rrr334',
        '23333333333333334',
        '.44444444444444',
      ]],
    },
  ],
  [
    {
      // Spare parts, none of them the one you need.
      name: 'piezas', ramps: ['maquinaria', 'azul'],
      art: [[
        '...aa....ll',
        '..aSSa.o.lLl.S',
        '.aSkkSaooaaSSS',
        '.aSSSSoO.aSllSS',
        '222222222222222',
        '233333333333334',
        '2344k4444k44434',
        '2333k3333k33334',
        '233333333333334',
        '555555555555555',
      ]],
    },
    {
      // Oily rags, in the heap that insurance asked about.
      name: 'trapos', ramps: ['beige', 'granate'], flip: true,
      art: [[
        '......333',
        '...33344433',
        '.3334445444333',
        '33444554444bbb',
        '344444444bbBBb',
        '.4443344bBBBBB',
        '..555445BBBB.N',
      ]],
    },
    {
      // A fan with no blades: the grille and the motor.
      name: 'ventilador', ramps: ['acero'], flip: true,
      art: [[
        '...33333',
        '.33.4.4.33',
        '.3.4.4.4.4',
        '3.4.222.4.4',
        '34.42k24.44',
        '3.4.333.4.4',
        '.3.4.4.4.4',
        '.44.4.4.44',
        '...44444',
        '.....4',
        '..5555555',
      ]],
    },
    {
      // A toolbox, open. What was in it is on the board, in white paint.
      name: 'caja-herramientas', ramps: ['maquinaria', 'granate'],
      art: [[
        '.2222222222222',
        '.3555555555553',
        '.3333333333333',
        '22222222222222',
        '2kkkkkSkkkkkk3',
        '33333333333334',
        '333SS3333SS334',
        '33333333333334',
        '44444444444445',
      ]],
    },
    {
      // A toaster's shell: the rest of it is in five others.
      name: 'carcasa', ramps: ['acero', 'ororosa', 'crema'], flip: true,
      art: [[
        '..33333333333',
        '.3kkkkkkkkkk34',
        '.3kkkSkSkkkk34',
        '.3kkSkkkkkkk34',
        '.3333333333345',
        '.3443333333345',
        '.3443333333345.o',
        '.4444444444455o.',
        '..G........G',
      ]],
    },
    {
      // The oil can, and the drop that always falls outside.
      name: 'aceitera', ramps: ['granate', 'mostaza'], flip: true,
      art: [[
        '............S',
        '..........SS',
        '....GG..SS',
        '...2233S',
        '..G2233',
        '.G223334',
        'G.223334',
        '.G233344',
        '..333344..XX',
        '..44444..XXXX',
      ]],
    },
  ],
];

/** Draws a piece with its ink outline round it (1 px of margin), sunk into the background. */
function build(j: Junk, rng: Rng): Piece {
  const R = M[rng.pick(j.ramps)];
  const rows = rng.pick(j.art);
  const w = Math.max(...rows.map((r) => r.length));
  const back = !!j.flip && rng.chance(0.5);
  const c = new Canvas(w + 2, rows.length + 2);
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]!;
      if (ch === '.') continue;
      const col = ch >= '0' && ch <= '9' ? R[Math.min(R.length - 1, Number(ch))]! : LETTERS[ch]!;
      c.put(1 + (back ? w - 1 - i : i), 1 + y, mix(col, INK, DECOR_DIM));
    }
  });
  const solid = c.clone();
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      if (solid.get(x, y)[3] === 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (solid.get(x + dx, y + dy)[3] === 0) c.put(x + dx, y + dy, INK);
    }
  }
  return { name: j.name, canvas: c };
}

const setOf = (level: number): readonly Junk[] => JUNK[Math.min(Math.max(level, 1), 6) - 1]!;

/** A random piece of floor `level`'s junk, never `avoid` (no two the same side by side). Level 6 and up share the workshop's. */
export function junk(rng: Rng, level: number, avoid?: string): Piece {
  return build(rng.pick(setOf(level).filter((j) => j.name !== avoid)), rng);
}

/** Names of every piece floor `level` can have (tests). */
export function junkNames(level: number): string[] {
  return setOf(level).map((j) => j.name);
}

/** Draws a piece with its soft shadow under it, its top-left corner at (x, y). */
export function putPiece(S: Canvas, p: Piece, x: number, y: number): void {
  const cv = p.canvas;
  const cx = x + cv.w / 2;
  const by = y + cv.h - 1;
  const rx = cv.w / 2 + 1;
  for (let j = -2; j <= 1; j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) if (((i - cx) / rx) ** 2 + (j / 2.2) ** 2 <= 1) S.set(i, by + j + 1, [8, 6, 16, 70]);
  S.blit(cv, x, y);
}

