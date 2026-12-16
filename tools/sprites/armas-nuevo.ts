// M14c (a13): the ten weapons in the new style (docs/ESTILO_ARTE.md, «Las armas»). The same
// drawing serves for the hand, the floor, the shop, the cards and the HUD. All of them are 22 x 14
// with the business end to the right: the old 18 x 11 plus four pixels behind and three on top, so
// the hand (GUN_GRIP in src/render/hud.ts) and the mouth stay where they were.
import type { Canvas } from '../../src/art/canvas.ts';
import { SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { GUN_H, GUN_W } from '../../src/render/hud.ts';

type Key = Record<string, readonly [Material, number]>;

/**
 * Paint rows of text at (x0, y0): each letter is a [material, tone] of `key`, «.» is nothing and
 * «*» the highlight. The outline takes the border, so the drawings live in 20 x 12 from (1, 1).
 */
export function pixels(p: Paint, x0: number, y0: number, rows: readonly string[], key: Key): void {
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      if (ch === '*') return p.raw(x0 + i, y0 + j, SHINE);
      const k = key[ch];
      if (!k) throw new Error(`«${ch}» no está en la clave (fila ${j})`);
      p.px(x0 + i, y0 + j, k[0], k[1]);
    }),
  );
}

const gun = (draw: (p: Paint) => void): Canvas => {
  const p = new Paint(GUN_W, GUN_H);
  draw(p);
  return p.outline();
};

/** Digits 0–6 for the tones of the main material of a drawing. */
const tones = (m: Material): Key => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((t) => [String(t), [m, t] as const]));
/** Letters a–f: dark rubber (grips, rings); A–G: steel. Shared by every drawing. */
const COMMON: Key = {
  a: ['goma', 0], b: ['goma', 1], c: ['goma', 2], d: ['goma', 3], e: ['goma', 4], f: ['goma', 5],
  A: ['acero', 0], B: ['acero', 1], C: ['acero', 2], D: ['acero', 3], E: ['acero', 4], F: ['acero', 5], G: ['acero', 6],
};

/**
 * Secador Mágnum 2200 W: the round housing with its air grille, the barrel, a chrome ring, the
 * rubber nozzle glowing inside, the red «2200 W» plate and the scorch the last guarantee didn't cover.
 */
export function makeSecador(): Canvas {
  return gun((p) => {
    // Handle, down and slightly back, with its red switch.
    pixels(p, 8, 9, ['2334', '234.', '234.', '345.'], tones('rosa'));
    p.px(12, 9, 'rojo', 1);
    p.px(12, 10, 'rojo', 3);
    p.cylinderH(9, 2, 8, 7, 'rosa');
    // Scorched by its own heat, next to the nozzle.
    for (const [x, y, t] of [[15, 3, 0], [15, 6, 1], [14, 7, 1], [15, 7, 2]] as const) p.px(x, y, 'quemada', t);
    pixels(p, 11, 4, ['wRR', 'rRr'], { w: ['rosa', 0], R: ['rojo', 2], r: ['rojo', 3] });
    // Chrome ring and nozzle.
    pixels(p, 16, 2, ['Aaab.', 'Bbbc.', 'Accdy', 'Ddddz', 'Cdddy', 'Eeeeo', 'Feef.'], {
      ...COMMON, y: ['amarillo', 1], z: ['amarillo', 0], o: ['amarillo', 2],
    });
    // Housing with the intake grille.
    p.ellipsoid(5.5, 5.5, 4.6, 4.6, 'rosa', { dither: 0, spec: true });
    for (const [x, y0, y1] of [[4, 5, 7], [6, 4, 8], [8, 5, 7]] as const) {
      for (let y = y0; y <= y1; y++) p.px(x, y, 'rosa', y === y0 ? 4 : 5);
    }
  });
}

/**
 * Grapadora Táctica: an office stapler that somebody took too seriously: red arm open over
 * its anvil plate, steel rail with a staple hanging out, brass hinge, the company's inventory sticker and a red-dot sight on top.
 */
export function makeGrapadora(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '...abbbV.....000....',
      '...veddd.00001111...',
      '....ed000111111122..',
      '..0001111111222223..',
      '.01111wwww2222333A..',
      '.12222wqqw3333ABBC..',
      'L3333333334ABBC.A...',
      'Ll3344ABBBCC....A...',
      'lLEBCCC.............',
      '.ABBBBBBBBBBBBBBBBBA',
      '.DEEEEEEbcdEEEEEEEE.',
      '........cde.........',
    ], { ...COMMON, ...tones('rojo'), v: ['cian', 1], V: ['rojo', 1], w: ['esmalte', 0], q: ['esmalte', 4], L: ['laton', 0], l: ['laton', 2], n: ['acero', 0] });
  });
}

/**
 * Plancha de Vapor Turbo: a white iron lying flat, its point forwards: dark handle in an arch, the
 * blue water tank, the thermostat on «lino», the soleplate with its steam holes, red hot at the
 * tip, and a pistol grip stuck on underneath with parcel tape (it never had one).
 */
export function makePlancha(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '....abbbbbbbb.......',
      '...bcddddddddde.....',
      '...cd......0dee.....',
      '..*011111111112.....',
      '.01HIIJ111r11122....',
      'e12IJJK222R222223...',
      '.e2333333333333334..',
      'ABBBBBBBBBBBBBBBBoy.',
      '.DFDDFDDFDDFDDDpooyz',
      '......TttTtu........',
      '........bcd.........',
      '........cde.........',
    ], {
      ...COMMON, ...tones('esmalte'), H: ['azul', 0], I: ['azul', 2], J: ['azul', 3], K: ['azul', 4],
      r: ['rojo', 1], R: ['rojo', 3], y: ['amarillo', 1], z: ['amarillo', 0], o: ['amarillo', 2], p: ['rojo', 2],
      T: ['carton', 0], t: ['carton', 1], u: ['carton', 3],
    });
  });
}

/**
 * Megáfono de Reclamaciones: the red driver at the back with tape across the battery lid, the cream
 * horn flaring to a red rim with the dark throat inside, and the price sticker, struck out.
 */
export function makeMegafono(): Canvas {
  return gun((p) => {
    pixels(p, 8, 9, ['bcde', 'bcd.', 'bcd.', 'cde.'], COMMON);
    p.px(13, 9, 'goma', 1);
    const half = (x: number): number => 1.6 + 3.9 * ((x - 7) / 12) ** 1.6;
    for (let x = 7; x <= 18; x++) {
      const y0 = Math.round(6 - half(x));
      const y1 = Math.round(6 + half(x));
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / (y1 - y0);
        p.px(x, y, 'crema', k < 0.12 ? 1 : k < 0.36 ? 0 : k < 0.6 ? 1 : k < 0.78 ? 2 : k < 0.95 ? 3 : 4);
      }
    }
    // A red ring half way along.
    for (let y = 3; y <= 9; y++) if (p.filled(13, y)) p.px(13, y, 'rojo', y <= 4 ? 1 : y <= 6 ? 2 : 3);
    // The mouth: red rim seen a little from the side, the dark throat and the cone in the middle.
    pixels(p, 18, 1, ['.1.', '112', '1e2', '1e2', '1f2', '2f2', '2f3', '2f3', '2e3', '334', '.4.'], { ...tones('rojo'), e: ['quemada', 3], f: ['quemada', 4] });
    pixels(p, 15, 4, ['YYy', 'rry'], { Y: ['amarillo', 1], y: ['amarillo', 2], r: ['rojo', 3] });
    // Driver drum.
    p.cylinderH(1, 3, 7, 7, 'rojo');
    for (let y = 3; y <= 9; y++) p.px(1, y, 'rojo', y <= 4 ? 2 : 4);
    for (let y = 3; y <= 9; y++) p.px(5, y, 'acero', y <= 4 ? 1 : y <= 7 ? 2 : 4);
  });
}

/**
 * Etiquetadora de Precios: the blue price gun of any aisle: the roll of labels on top, the window
 * with the price wheels, the steel nozzle with a label half out and the squeeze lever.
 */
export function makeEtiquetadora(): Canvas {
  return gun((p) => {
    pixels(p, 1, 4, [
      '.......0wwww0.......',
      '..0000000000111.....',
      '.0111111PPPPPP11AB..',
      '12222222PqPqqP22CDww',
      '23333333PqPPqP33Dewr',
      '.3444444444444444E..',
      '........3444..33....',
      '........344..33.....',
      '........455.3.......',
    ], { ...COMMON, ...tones('azul'), w: ['esmalte', 0], P: ['crema', 0], q: ['rojo', 3], r: ['rojo', 2] });
    // The roll, with its turns and the cardboard core.
    p.ellipsoid(5, 4, 4, 3.6, 'abs', { dither: 0, bias: 0.12 });
    pixels(p, 3, 2, ['.22.', '2tt2', '2tt2', '.22.'], { '2': ['abs', 2], t: ['carton', 1] });
  });
}

/**
 * Picahielos Turbo: the clear hopper full of cubes of orange juice, the white body with its red
 * stripe, the steel chute with a cube on its way out and the plug dangling, plugged into nothing.
 */
export function makePicahielos(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '..0000000000........',
      '..1oy2yO1oy3........',
      '..1Oo1oo2Oo3........',
      '...2yO2yo2y4........',
      '...233333344ABBC....',
      '.hiiiiiiiiiiiCDDCB..',
      'hiirRrRrRrRijDffoyo.',
      'ijjjjjjjjjjjkEEeoOo.',
      '.kkkkkkkkkkk..EEF...',
      '..d.....bcd.........',
      '.d......bcde........',
      '.LL.....cde.........',
    ], {
      ...COMMON, ...tones('vidrio'), h: ['esmalte', 0], i: ['esmalte', 1], j: ['esmalte', 2], k: ['esmalte', 4],
      r: ['rojo', 1], R: ['rojo', 2], o: ['amarillo', 2], O: ['amarillo', 3], y: ['amarillo', 1], L: ['laton', 1],
    });
  });
}

/**
 * Pulverizador de Almidón: the spray bottle of the ironing board: white bottle with its lemon
 * label, the starch showing at the shoulder, blue trigger head and a crust round the nozzle.
 */
export function makeAlmidon(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '....000000000.......',
      '...01111111111cdw*..',
      '...1222222222222cwy.',
      '...233333.33.44cd...',
      '.....ABC...33.......',
      '....hiiij..34.......',
      '..hhiiiijj.33.......',
      '.hiiiiiiijj34.......',
      '.hYYYYYYYyj.........',
      '.iYgYYwYYyj.........',
      '.iYYgwYYyyk.........',
      '..jjjjjjkk..........',
    ], {
      ...COMMON, ...tones('turquesa'), h: ['abs', 0], i: ['abs', 1], j: ['abs', 2], k: ['abs', 4],
      Y: ['amarillo', 1], y: ['amarillo', 2], g: ['verde', 2], w: ['abs', 0],
    });
  });
}

/**
 * Notificaciones Push: a golden bell lying on its side on a phone holder, its clapper out, with the
 * red badge nobody can clear.
 */
export function makeNotificaciones(): Canvas {
  return gun((p) => {
    const half = (x: number): number => (x < 8 ? 2 : x < 11 ? 2.6 : x < 15 ? 3.2 : 3.2 + (x - 14) * 0.65);
    for (let x = 6; x <= 17; x++) {
      const y0 = Math.round(6 - half(x));
      const y1 = Math.round(6 + half(x));
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / (y1 - y0);
        p.px(x, y, 'amarillo', k < 0.1 ? 1 : k < 0.3 ? 0 : k < 0.5 ? 1 : k < 0.75 ? 2 : k < 0.95 ? 3 : 4);
      }
    }
    pixels(p, 18, 1, ['1..', '1..', '3..', '4..', '44.', '412', '423', '44.', '4..', '3..', '4..'], tones('amarillo'));
    // The holder: black glass and grip.
    pixels(p, 1, 4, ['.011..', '012222', '123333', '123333', '.3444.'], tones('pantalla'));
    pixels(p, 8, 9, ['1234', '123.', '123.', '234.'], tones('pantalla'));
    // Sound lines of the phone's motor and the badge.
    pixels(p, 9, 1, ['.111.', '12w23', '1ww23', '12w23', '.www.'], { ...tones('rojo'), w: ['esmalte', 0] });
    p.px(10, 5, 'rojo', 3);
    p.px(12, 5, 'rojo', 3);
  });
}

/**
 * Soldador de Estaño: the technician's: a fat red handle with a yellow grip band, the steel shaft with
 * its vent rings, the tip white hot and a drop of tin about to fall.
 */
export function makeSoldador(): Canvas {
  return gun((p) => {
    // The handle: fat at the back, a waist for the fingers and a flange at the front.
    pixels(p, 2, 3, [
      '.0000......',
      '011111YYY.b',
      '112222YyY1b',
      '222222yyy2c',
      '223333yoy3d',
      '334444ooo4d',
      '.4444.....e',
    ], { ...COMMON, ...tones('rojo'), Y: ['amarillo', 1], y: ['amarillo', 2], o: ['amarillo', 3] });
    pixels(p, 13, 5, [
      'ABA.....',
      'CFCBooyz',
      'DGDDppoy',
      'E.E..A..',
      '.....AB.',
    ], { ...COMMON, o: ['amarillo', 2], y: ['amarillo', 1], z: ['amarillo', 0], p: ['rojo', 1] });
    // The cable out of the back, and the stand he holds it by.
    pixels(p, 1, 6, ['c.', 'd.', 'd.', '.d', '..', '.d'], COMMON);
    pixels(p, 9, 9, ['bcd', 'bcd', 'bcd', 'cde'], COMMON);
  });
}

/**
 * Mando Universal: a long black remote, fatter where the batteries go (the lid held with tape),
 * rubber buttons, the red one for switching things off and the infrared bulb lit up.
 */
export function makeMando(): Canvas {
  return gun((p) => {
    pixels(p, 1, 3, [
      '..111111............',
      '.12222222111111111..',
      '2TT3gG3BB3BB3BB3rR21',
      '3TTt33333333333333Rr',
      '3TTt4vV4CC4CC4CC44RR',
      '4TTt4444444444444443',
      '.5TT555555555555555.',
      '........bcd.........',
      '........bcd.........',
      '........cde.........',
    ], {
      ...COMMON, ...tones('goma'), T: ['carton', 1], t: ['carton', 3], r: ['rojo', 0], R: ['rojo', 2],
      g: ['verde', 1], G: ['verde', 3], v: ['azul', 1], V: ['azul', 3],
    });
  });
}

/** Every weapon's drawing, by the key of its sheet. */
export const GUNS: Record<string, () => Canvas> = {
  'arma-secador': makeSecador,
  'arma-grapadora': makeGrapadora,
  'arma-plancha': makePlancha,
  'arma-megafono': makeMegafono,
  'arma-etiquetadora': makeEtiquetadora,
  'arma-picahielos': makePicahielos,
  'arma-almidon': makeAlmidon,
  'arma-notificaciones': makeNotificaciones,
  'arma-soldador': makeSoldador,
  'arma-mando': makeMando,
};
