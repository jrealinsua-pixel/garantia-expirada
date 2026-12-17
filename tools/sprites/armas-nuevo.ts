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

/**
 * Palomitera de Fiesta: the striped paper tub of the cinema with the popcorn heaped over the rim, and
 * a steel chute bolted to one side, its mouth glowing.
 */
export function makePalomitera(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '...1001.011.........',
      '.011201101211.......',
      '1002110210012.......',
      'RwwRRwwRRwwRR.......',
      'rwWrrwWrrwWrrAABb...',
      'rwWrrwWrrwWrrBBCcyz.',
      'rwWrrwWrrwWrrCCDdoyz',
      '.sWSssWSssWSsDDEeoy.',
      '.sWSssWSssWSsEEFf...',
      '..sSSssSSss.........',
      '........bcd.........',
      '........cde.........',
    ], {
      ...COMMON, '0': ['crema', 0], '1': ['amarillo', 0], '2': ['amarillo', 2],
      R: ['rojo', 1], r: ['rojo', 2], s: ['rojo', 3], S: ['rojo', 4], w: ['esmalte', 0], W: ['esmalte', 2],
      y: ['amarillo', 1], z: ['amarillo', 0], o: ['amarillo', 2],
    });
  });
}

/**
 * Videoclub a Domicilio: a disc player from the corner shop: violet plastic, the clock that nobody ever
 * set and the membership sticker, with a disc, all its rainbow, half out of the slot.
 */
export function makeVideoclub(): Canvas {
  return gun((p) => {
    // The disc, half out: dark rim, silver, and a wedge of colours across it.
    for (let y = 1; y <= 12; y++) {
      for (let x = 10; x <= 20; x++) {
        const d = Math.hypot(x - 14.7, y - 6);
        if (d > 5.3) continue;
        const a = Math.atan2(y - 6, x - 14.7);
        if (d < 1.1) p.px(x, y, 'goma', 4);
        else if (d < 2.1) p.px(x, y, 'acero', 3);
        else if (a > -1.25 && a < -0.75) p.px(x, y, 'amarillo', 0);
        else if (a >= -0.75 && a < -0.25) p.px(x, y, 'fucsia', 1);
        else if (a >= -0.25 && a < 0.3) p.px(x, y, 'cian', 2);
        else if (a >= 0.3 && a < 0.8) p.px(x, y, 'verde', 1);
        else p.px(x, y, 'acero', d > 4.4 ? 3 : a < -1.2 ? 0 : 2);
      }
    }
    pixels(p, 1, 3, [
      '.0000000000..',
      '011111111112.',
      '1kkkkk1YYy123',
      '1kgGgk1yYy233',
      '2kkkkk22222aa',
      '233333333334.',
      '.4444444444..',
    ], { ...COMMON, ...tones('violeta'), k: ['pantalla', 5], g: ['verde', 0], G: ['verde', 2], Y: ['amarillo', 1], y: ['rojo', 2] });
    pixels(p, 8, 10, ['bcd', 'bcd', 'cde'], COMMON);
  });
}

/**
 * Ladrón de Cinco Tomas: the white multi-plug with three more plugged into it, one scorched socket, and
 * two bare copper ends at the front with the spark between them.
 */
export function makeLadron(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '...aab..............',
      '...bbc..rrs.........',
      '..abbcd.rRs...L.....',
      '.0000000000001.L....',
      '011111111111122LLy..',
      '1kk1kk1kk11111233.yz',
      '1kk1kk1qq122222..zz.',
      '222222qQQq222334.yz.',
      '3333333q33333344Lly.',
      '.4444444444444.l....',
      '.......3444...l.....',
      '........344.........',
    ], {
      ...COMMON, ...tones('esmalte'), k: ['goma', 4], q: ['quemada', 1], Q: ['quemada', 3], r: ['rojo', 2], R: ['rojo', 1], s: ['rojo', 4],
      L: ['laton', 1], l: ['laton', 2], y: ['amarillo', 1], z: ['amarillo', 0],
    });
  });
}

/**
 * Máquina de Chicles: the glass globe full of gumballs on its red iron base, with the coin slot and
 * the chute they roll out of, one already on its way.
 */
export function makeChicles(): Canvas {
  return gun((p) => {
    pixels(p, 4, 9, ['2333333334', '...bcd....', '...bcd....', '...cde....'], { ...COMMON, ...tones('rojo') });
    // The globe, and the gumballs inside, packed.
    p.ellipsoid(6.5, 5, 5, 4.6, 'vidrio', { dither: 0 });
    pixels(p, 2, 2, [
      '...........',
      '..1.......',
      '.1.rR.yY..',
      'vVRgGryYaA',
      'vVrgGvVraA',
      '.yYaAvVrR.',
      '..Y.Ag.G..',
    ].map((r) => r.padEnd(10, '.').slice(0, 10)), {
      '1': ['vidrio', 0], r: ['rojo', 1], R: ['rojo', 2], y: ['amarillo', 1], Y: ['amarillo', 2], g: ['verde', 1], G: ['verde', 3],
      v: ['violeta', 1], V: ['violeta', 3], a: ['azul', 1], A: ['azul', 3],
    });
    // Lid on top, collar, and the chute.
    pixels(p, 4, 0, ['......', '.0112.'], tones('rojo'));
    pixels(p, 11, 5, ['..00.....', '.011122..', '011122112', '1DE222oyo', '2EF333yoo', '.3344433.'], { ...COMMON, ...tones('rojo'), o: ['amarillo', 2], y: ['amarillo', 0] });
  });
}

/**
 * Cafetera de 19 Bares: chrome all over, the pressure gauge on top with its needle in the red, the
 * group with its black handle (that is the grip) and the spout, steaming.
 */
export function makeCafetera(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '....ewww............',
      '...ewwwrw...........',
      '...ewkrww...ab......',
      '.AAewwwwe...cd......',
      'ABBBeeeeBBBBAE......',
      'BCCCCCCCCCCCCBE.....',
      'BCttTTTttCCCCCEaab..',
      'CDtTtttTtDDDDDFbcoq.',
      'DEEEEEEEEEEEEEFccoy.',
      '.FFFFFbcdFFFFF......',
      '......bcd...........',
      '......cdee..........',
    ], {
      ...COMMON, w: ['esmalte', 0], k: ['goma', 5], r: ['rojo', 2], t: ['rojo', 3], T: ['rojo', 1],
      o: ['teca', 1], q: ['teca', 3], y: ['amarillo', 1],
    });
  });
}

/**
 * Molinillo de Pimienta a Pilas (M14 (v2)): a turned-wood pepper mill lying down, the knob behind and the
 * steel grinder in front, with peppercorns in its teeth, and the torch nobody asked for under it.
 */
export function makeMolinillo(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '........00111.......',
      '......0011112222....',
      '.12..0*1112222233AB.',
      '1*23011111222223ABCk',
      '12233111122222334BCD',
      '2233322222222334kCDk',
      '.34..3333333344CDEE.',
      '......333444445EEFk.',
      '.......abcABCDyz....',
      '.......bcdDEEEoy....',
      '.......bcd..........',
      '.......cde..........',
    ], { ...COMMON, ...tones('teca'), k: ['goma', 5], y: ['amarillo', 1], z: ['amarillo', 0], o: ['amarillo', 2] });
  });
}

/**
 * Imanes de Nevera (M14 (v2)): a red horseshoe magnet with its bare tips to the front, a spark between
 * them, and the souvenirs that stuck to it: a sun, a palm tree and a slice of pizza.
 */
export function makeImanes(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '....000yYy11111.....',
      '..00111Yzy1gG112AABB',
      '.01112222ygGgG33BCCD',
      '011222333.3tT334CDDE',
      '01123.....T......z..',
      '0122.............zy.',
      '1223............zy..',
      '12222......Pp....y..',
      '.22233333pPrP334AABB',
      '..3333344rPp4445CDDE',
      '....44bcd.p.5555DEEF',
      '......cde...........',
    ], {
      ...COMMON, ...tones('rojo'), y: ['amarillo', 1], Y: ['amarillo', 2], z: ['amarillo', 0], g: ['verde', 1], G: ['verde', 3],
      t: ['teca', 1], T: ['teca', 3], p: ['tostada', 0], P: ['amarillo', 1], r: ['rojo', 2],
    });
    pixels(p, 8, 11, ['bcd', 'cde'], COMMON);
  });
}

/**
 * Extintor Caducado (M14 (v2)): the red bottle lying down with its white label (the date, crossed
 * out), the valve with its pin still in and the hose round to the black horn, white with powder.
 */
export function makeExtintor(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '...........yy..bbc..',
      '.........AByAb...cd.',
      '..0000111.BC......bw',
      '.0**111112CD...abbcw',
      '011wwwww122DBCabccdW',
      '111wqqrw2223CDbccddw',
      '122wwrww2233DEbcddeW',
      '223WrWWW333E..cdeefw',
      '.33333334445.....eew',
      '..444bcd55........e.',
      '......bcd...........',
      '......cdee..........',
    ], { ...COMMON, ...tones('rojo'), w: ['esmalte', 0], W: ['esmalte', 2], q: ['goma', 3], r: ['rojo', 2], y: ['amarillo', 1] });
    pixels(p, 8, 10, ['bcd'], COMMON);
  });
}

/**
 * Táper Olvidado (M14 (v2)): the box with its blue lid popping off, the name on a strip of tape and what used
 * to be lentils, green, climbing out at the front with an eye of its own.
 */
export function makeTaper(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '........00112.......',
      '.....0011112223.....',
      '..0*1111222333......',
      '.01112223333........',
      '.223333.............',
      '.2...gG.gGGg..gwkg..',
      '.vgGggGGGGGhGGGGkGh.',
      '.VGgwwwwwwGGhGHHGGHg',
      '.VgGwqqqqwGGGGHVhHGh',
      '.XGHwwwwwwHGHHHV.gHh',
      '..XVVbcdVVVVVVX...h.',
      '......cdee..........',
    ], {
      ...COMMON, ...tones('azul'), v: ['vidrio', 1], V: ['vidrio', 3], X: ['vidrio', 4], w: ['esmalte', 0], q: ['goma', 2],
      g: ['verde', 0], G: ['verde', 1], h: ['verde', 2], H: ['verde', 3], k: ['goma', 5],
    });
  });
}

/**
 * Datáfono sin Contacto (M14 (v2)): the card reader of every bar: grey case, green screen, its keys (the red
 * one worn blank) and the receipt curling out at the front, longer than it should be.
 */
export function makeDatafono(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '...............wwW..',
      '..0111111122..wqqwW.',
      '.011111111223ww..wqW',
      '01ppppppp1223qW...wW',
      '01pGgGggp1k1kwW..wW.',
      '11pgGGgGp2kkkW..ww..',
      '12ppppppp2k2kW......',
      '122222222233334.....',
      '.23rR3Yy3gG33344....',
      '..444444444445......',
      '.......bcd..........',
      '.......cdee.........',
    ], {
      ...COMMON, ...tones('turquesa'), p: ['pantalla', 4], g: ['verde', 0], G: ['verde', 2], k: ['esmalte', 1],
      w: ['esmalte', 0], W: ['esmalte', 3], q: ['rojo', 2], r: ['rojo', 2], R: ['rojo', 3], y: ['amarillo', 2], Y: ['amarillo', 1],
    });
  });
}

/**
 * Tendedero Extensible (M14 (v3)): the reel of a retractable clothes line, white and blue, its crank on
 * top, and at the front the wooden peg that goes first, open, with the line already in its mouth.
 */
export function makeTendedero(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '.....yY.............',
      '...00Yz11........ii.',
      '..0*111122.....iiJK.',
      '.011ssSS223..iiJJK..',
      '.01ssSTTS23.iJJK....',
      '011sSTwTT233JMK.wwWW',
      '012sSTTTU234JMLwW...',
      '.12SSTTU2344.JJKL...',
      '.2233UU2344...JJKKL.',
      '..33334445......KLL.',
      '....4bcd5...........',
      '.....bcdd...........',
    ], {
      ...COMMON, ...tones('esmalte'), s: ['azul', 1], S: ['azul', 2], T: ['azul', 3], U: ['azul', 4], w: ['amarillo', 0], W: ['amarillo', 2],
      y: ['rojo', 1], Y: ['rojo', 2], z: ['rojo', 3], i: ['haya', 0], J: ['haya', 1], K: ['haya', 2], L: ['haya', 3], M: ['acero', 2],
    });
    pixels(p, 8, 11, ['bcde', 'bcde'], COMMON);
  });
}

/**
 * Lector de Códigos (M14 (v3)): the checkout's scanner, a wedge of black rubber and yellow plastic with
 * the window at the front, its red line lit, the trigger and the curly cord it has been torn off by.
 */
export function makeLector(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '..........aabbbccc..',
      '.....0000111122bcRd.',
      '...00*11111122cdRrRd',
      '..0011wwwww223cdRrrd',
      '..011wqwqqw233cdrrRd',
      '..122wqwqqw33.dderd.',
      '...22222333...eeee..',
      '.....2334...........',
      'cc...bccd...........',
      'd.cc.bccd...........',
      '.d.ccbcde...........',
      '..d..cdde...........',
    ], {
      ...COMMON, ...tones('amarillo'), w: ['esmalte', 0], q: ['goma', 5], R: ['rojo', 1], r: ['rojo', 2],
    });
    pixels(p, 7, 8, ['2334ee', 'bccdE.', 'bccdd.', 'cdded.', 'cddee.'], { ...COMMON, ...tones('amarillo') });
  });
}

/**
 * Dardos de Ventosa (M14 (v3)): the toy shop's dart gun, orange and violet like no real one, and the dart in
 * its mouth with the pink sucker that will not stick to anything.
 */
export function makeDardos(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '..v.................',
      '.vVx..............rR',
      '.vVX0011112222...rRq',
      '..VXo*OOOOpppPabRRqQ',
      '..vVoOOOppppPPyyYRqQ',
      '.vVXOOpVVVpPPabRRRqQ',
      '.vVXopVvvVXPP....RqQ',
      '..XX.VvX.VX.......QQ',
      '.....vVX.XV.........',
      '.....vVXXX..........',
      '....vVVX............',
      '....VVXX............',
    ], {
      ...COMMON, '0': ['tostada', 0], '1': ['amarillo', 2], '2': ['amarillo', 3], o: ['rojo', 1], O: ['amarillo', 2], p: ['oxido', 1], P: ['oxido', 2],
      v: ['violeta', 2], V: ['violeta', 3], X: ['violeta', 5], x: ['violeta', 4], y: ['amarillo', 0], Y: ['amarillo', 1],
      r: ['rosa', 0], R: ['rosa', 1], q: ['rosa', 2], Q: ['rosa', 4],
    });
    pixels(p, 7, 10, ['vVVX', 'vVVX', 'VVXX'], { v: ['violeta', 2], V: ['violeta', 3], X: ['violeta', 5] });
  });
}

/**
 * Tubo Neumático (M14 (v3)): a length of the offices' brass pipe with its flanges, the pressure dial on
 * top, and a capsule showing through the slit on its way out.
 */
export function makeTubo(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '......wwww..........',
      '.....wWqWWw.........',
      '.....wWWqWw.........',
      'BB0...wwww...00..00.',
      'BC1000000000011001*1',
      'CC1*11kkkkkk11221112',
      'CD122kvVVrRkk2221kk2',
      'DD222kVVXrRkk3332kk3',
      'DE2333kkkkkk33443334',
      'EE3444444444444.4445',
      'EE4....bccd..44..55.',
      '.......bccde........',
    ], {
      ...COMMON, '0': ['laton', 0], '1': ['laton', 1], '2': ['laton', 1], '3': ['laton', 2], '4': ['laton', 2], '5': ['laton', 3], k: ['goma', 5],
      w: ['acero', 2], W: ['esmalte', 0], q: ['rojo', 2], v: ['vidrio', 1], V: ['vidrio', 2], X: ['vidrio', 3], r: ['rojo', 1], R: ['rojo', 3],
    });
    pixels(p, 8, 11, ['bccd', 'bccd'], COMMON);
  });
}

/**
 * Tragaperras de Bar (M14 (v3)): the whole machine cut down to fit a hand: red cabinet, gold trim, three
 * reels (two sevens and a lemon, as always), the arm up behind and the coin tray for a mouth.
 */
export function makeTragaperras(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '.rr.gGyGgGyGgGyG....',
      'rRRR0111111112223...',
      'rRRR01LLLLLLLL223...',
      '.RQ01LwwLwwLwwL23...',
      '..A01LqqLqqLyyL23gG.',
      '..B12LwqLwqLyYL34GHk',
      '..C12LwwLwwLwwL34Gkk',
      '..CD22LLLLLLLL3344kk',
      '...D2233gGGH33444GkH',
      '....3334444444455HH.',
      '.......bccde........',
      '.......bccde........',
    ], {
      ...COMMON, ...tones('rojo'), r: ['cian', 1], R: ['cian', 2], Q: ['cian', 4], g: ['amarillo', 0], G: ['amarillo', 1], H: ['amarillo', 3],
      y: ['amarillo', 1], Y: ['amarillo', 2], L: ['goma', 5], w: ['esmalte', 0], q: ['rojo', 2], k: ['goma', 5],
    });
  });
}

/**
 * Raqueta Matamoscas (M14 (v4)): an electric fly swatter, green handle with its button, yellow frame
 * and the live mesh, a spark in the middle of it.
 */
export function makeRaqueta(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '............yyyyyy..',
      '...........yYYYYYYo.',
      '..........yYGqGqGqYo',
      '..........yYqGq*GqYo',
      '...rR.....yYGq*GqGYo',
      '.011111111AYq***qGYo',
      '0122222222BYGq*GqGYo',
      '12333333334Yq*GqGqYo',
      '.44444444.4YGqGqGqYo',
      '..........oYqGqGqGYo',
      '...........oYYYYYYo.',
      '............oooooo..',
    ], {
      ...COMMON, ...tones('verde'), y: ['amarillo', 0], Y: ['amarillo', 1], o: ['amarillo', 3], G: ['acero', 1], q: ['goma', 5], r: ['rojo', 1], R: ['rojo', 3],
    });
  });
}

/**
 * Despertador con Repetición (M14 (v4)): the double-bell alarm clock of always, mint green with brass bells,
 * ten past ten for ever, and the tube the next one comes out of.
 */
export function makeDespertador(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '.lL..mm..lL.........',
      'lLLM.mm.lLLM........',
      '.MM00111.MM.........',
      '..0wwwwww1..........',
      '.0wwwkwwwW1.aabbbc..',
      '01wwwkwwwW12bbccddek',
      '01wwwkrrwW12ccdddekk',
      '12wwwwwwWW23cdddeekk',
      '.12wwwwWW23..deeee..',
      '..22222233..........',
      '.D..bccd.D..........',
      '....bccd............',
    ], {
      ...COMMON, ...tones('verde'), w: ['esmalte', 0], W: ['esmalte', 2], k: ['goma', 5], r: ['rojo', 2], l: ['laton', 0], L: ['laton', 1], M: ['laton', 3], m: ['acero', 2],
    });
  });
}

/**
 * Yoyó de Campeonato (M14 (v4)): the yo-yo itself, blue with its gold star, and the loop of the string for
 * the finger. (Out on its string, what is left in the hand is the string.)
 */
export function makeYoyo(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '..........00111.....',
      '........001111122...',
      '.......01*111y1122..',
      '......01*111yY11222.',
      '.ww...0111yyyYYYo22.',
      'w..w..01111yYYYo123.',
      'w..wwwwww11yYYYo223.',
      '.ww...1111yYo1oYo33.',
      '......1221yo111o33..',
      '.......12222222333..',
      '........222223333...',
      '..........33333.....',
    ], { ...tones('azul'), y: ['amarillo', 0], Y: ['amarillo', 1], o: ['amarillo', 3], w: ['esmalte', 0] });
  });
}

/**
 * Puntero Láser de Reunión (M14 (v4)): a chrome pen with its clip, the red button, the lens alight and
 * the key ring of some congress.
 */
export function makePuntero(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '....................',
      '....................',
      '.AAAAAAAAB..........',
      '.A.......C.rrR......',
      'a00000000b00RRR1ccd.',
      'b1**1111*c11111122dr',
      'b22222222c22222233dr',
      'c33333333d33333344e.',
      '.l....bccd..........',
      'l.L...bccd..........',
      'L.M...bccd..........',
      '.M....cdde..........',
    ], { ...COMMON, ...tones('acero'), k: ['goma', 5], r: ['rojo', 0], R: ['rojo', 2], l: ['laton', 0], L: ['laton', 1], M: ['laton', 3] });
  });
}

/**
 * Teléfono de Góndola (M14 (v4)): the red handset off a wall, its keys on the inside, and what is left of the
 * curly cord.
 */
export function makeTelefono(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '.0001..........0001.',
      '00*1120......000*112',
      '01112220000000111122',
      '01122211111111111223',
      '12222wwqwwqwwq222233',
      '12223wwqwwqwwq322334',
      '2kkk344444444444kkk4',
      '.kkk4..........4kkk.',
      'd.....bccd..........',
      '.dd...bccd..........',
      'd..d..bccd..........',
      '.dd...cdde..........',
    ], { ...COMMON, ...tones('rojo'), w: ['esmalte', 0], q: ['rojo', 4], k: ['goma', 5] });
  });
}

/**
 * Hucha de Cerdito (M14 (p5)): the china pig off the bank's counter, a coin half way into its back, the
 * snout for a mouth and a crack somebody has glued.
 */
export function makeHucha(): Canvas {
  return gun((p) => {
    pixels(p, 1, 1, [
      '.......yYYo.........',
      '....00.yYYo..00.....',
      '...0*1kkkkkk1112....',
      '.q0**1111111112d2...',
      'q.011111112212k22001',
      'q.0111x1122222222kR2',
      '.q111x11222222223RRk',
      '..1122x22222233332R3',
      '..222x2222233334433.',
      '...22333333344444...',
      '...233.bccd.344.....',
      '...344.bccd.455.....',
    ], { ...COMMON, ...tones('rosa'), y: ['amarillo', 0], Y: ['amarillo', 1], o: ['amarillo', 3], k: ['goma', 5], q: ['rosa', 3], x: ['rosa', 4], R: ['rosa', 1] });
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
  'arma-palomitera': makePalomitera,
  'arma-videoclub': makeVideoclub,
  'arma-ladron': makeLadron,
  'arma-chicles': makeChicles,
  'arma-cafetera': makeCafetera,
  'arma-molinillo': makeMolinillo,
  'arma-imanes': makeImanes,
  'arma-extintor': makeExtintor,
  'arma-taper': makeTaper,
  'arma-datafono': makeDatafono,
  'arma-tendedero': makeTendedero,
  'arma-lector': makeLector,
  'arma-dardos': makeDardos,
  'arma-tubo': makeTubo,
  'arma-tragaperras': makeTragaperras,
  'arma-raqueta': makeRaqueta,
  'arma-despertador': makeDespertador,
  'arma-yoyo': makeYoyo,
  'arma-puntero': makePuntero,
  'arma-telefono': makeTelefono,
  'arma-hucha': makeHucha,
};
