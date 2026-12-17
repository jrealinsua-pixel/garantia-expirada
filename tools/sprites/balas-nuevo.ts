// M14c (a10b): the bullets in the new style: what the ten weapons fire, and the three plain enemy
// bullets. The rule is the one it always was (docs/ESTILO_ARTE.md): what is yours is orange and
// yellow; what hurts is red or cyan with a white core and a dark rim. Each sheet has two frames that
// the game alternates, and the drawing is centred on the point that hits: a tail has as much
// empty room in front of it.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { GLOW, GLOW2 } from '../../src/art/lib.ts';
import { INK, MATERIALS as M, SHINE, mix } from '../../src/art/paleta.ts';

export const BULLET_FRAMES = 2;

/** 1–2: the orange rim of every player bullet; 3–5: yellow to white hot. */
const HOT: Record<string, RGBA> = { '1': GLOW2, '2': GLOW, '3': M.amarillo[1]!, '4': M.amarillo[0]!, '5': SHINE };

/** Frames side by side from rows of text; every row of every frame has to be as long. */
export function sheet(frames: readonly (readonly string[])[], cols: Record<string, RGBA>): Canvas {
  const w = frames[0]![0]!.length;
  const h = frames[0]!.length;
  const cv = new Canvas(w * frames.length, h);
  frames.forEach((rows, f) => {
    if (rows.length !== h) throw new Error(`El fotograma ${f} tiene ${rows.length} filas, no ${h}`);
    rows.forEach((row, y) => {
      if (row.length !== w) throw new Error(`Fotograma ${f}, fila ${y}: ${row.length} columnas, no ${w}`);
      [...row].forEach((ch, x) => ch !== '.' && cv.put(f * w + x, y, cols[ch]!));
    });
  });
  return cv;
}

/** The Secador's: a ball of hot air with a ragged tail. */
export const makeHotAir = (): Canvas =>
  sheet([
    ['......1111.....', '...1.122221....', '..1.12333321...', '111122345321...', '2.2233455321...', '111122345321...', '..1.12333321...', '...1.122221....', '......1111.....'],
    ['......1111.....', '.....122221....', '.1..12333321...', '..1122345321...', '112233455321...', '..1122345321...', '.1..12333321...', '.....122221....', '......1111.....'],
  ], HOT);

/** The Grapadora's: a red-hot staple flying back first, with the air it cuts. */
export const makeHotStaple = (): Canvas =>
  sheet([
    ['...22222..', '1.2355541.', '.....3541.', '...1.3541.', '.....3541.', '1.2355541.', '...22222..'],
    ['...22222..', '.12355541.', '1....3541.', '.....3541.', '1....3541.', '.12355541.', '...22222..'],
  ], HOT);

/** The Etiquetadora's: a price label that flaps. */
export const makePriceLabel = (): Canvas =>
  sheet([
    ['.2222222.', '255555552', '25r5rr542', '25r55r4o2', '244444442', '.1111111.'],
    ['..222222.', '.25555552', '25r5rr542', '25r55r4o2', '24444442.', '.111111..'],
  ], { ...HOT, r: M.rojo[3]!, o: GLOW2 });

/** The Picahielos': a cube of frozen juice, tumbling. */
export const makeJuice = (): Canvas =>
  sheet([
    ['.222222.', '24444431', '25444331', '23333321', '23533321', '23333321', '22222211', '.111111.'],
    ['...22...', '..2441..', '.244431.', '24454331', '23443321', '.233321.', '..2321..', '...11...'],
  ], HOT);

/** The Soldador's: a drop of tin, silver inside the hot rim, the glint running round it. */
export const makeTin = (): Canvas =>
  sheet([
    ['..111..', '.12221.', '125ss21', '12ssS21', '12sSS21', '.12221.', '..111..'],
    ['..111..', '.12221.', '12s5s21', '12ssS21', '12SSs21', '.12221.', '..111..'],
  ], { ...HOT, s: M.acero[1]!, S: M.acero[3]! });

/** The Mando's: an infrared pulse, a short streak. */
export const makeInfrared = (): Canvas =>
  sheet([
    ['....11111....', '.111r44r11...', '1rrr45554r1..', '.111r44r11...', '....11111....'],
    ['....11111....', '...1r44r11...', '.1rr45554r1..', '...1r44r11...', '....11111....'],
  ], { ...HOT, r: M.rojo[2]! });

/** The Palomitera's (M14 (v1)): a kernel of corn, hot, with the pale tip it was pulled off by, tumbling. */
export const makeKernel = (): Canvas =>
  sheet([
    ['...11..', '..1441.', '.144321', '1443321', '1543321', '.15221.', '..111..'],
    ['..111..', '.12451.', '1234441', '1233441', '123321.', '.1221..', '..11...'],
  ], HOT);

/** And what it turns into: a puff of popcorn, white over gold. */
export const makePopcorn = (): Canvas =>
  sheet([
    ['..221..', '.25542.', '2555432', '2454542', '1244431', '.12321.', '..11...'],
    ['...22..', '.22552.', '2545542', '2554432', '.244442', '.13321.', '..111..'],
  ], HOT);

/** The Videoclub's: a disc spinning flat on, gold in the light, its hole and the glint that goes round. */
export const makeDisc = (): Canvas =>
  sheet([
    ['...11111...', '..1225541..', '.122255431.', '12223343321', '12233113321', '12331..1321', '12343113221', '12344332221', '.143552221.', '..1455221..', '...11111...'],
    ['...11111...', '..1222221..', '.143222251.', '14433223551', '14553113541', '13441..1331', '12333113321', '12233223221', '.122344321.', '..1245521..', '...11111...'],
  ].map((f) => f.map((r, y) => (y === 5 ? r.replace('..', '11') : r))), HOT);

/** The Ladrón's: a short crackling spark. */
export const makeSpark = (): Canvas =>
  sheet([
    ['..1.......1..', '.121..11.121.', '1245112441451', '.154445445521', '..1211215411.', '...1..1.121..', '.........1...'],
    ['...1......1..', '..121.1..151.', '.14511411451.', '1254445445541', '.12112455121.', '..1...121.1..', '.......1.....'],
  ], HOT);

/** The Chicles': a gumball, round and shiny, rolling. */
export const makeGumball = (): Canvas =>
  sheet([
    ['..11111..', '.1233321.', '123554321', '125543321', '125433322', '123333221', '122332211', '.1222211.', '..11111..'],
    ['..11111..', '.1233321.', '123355321', '123455321', '123345322', '122333221', '112222211', '.1122221.', '..11111..'],
  ], HOT);

/** An enemy bullet sent back (Devuélvase al Remitente): an envelope that turns over, the flap and the address with its red stamp. */
export const makeReturned = (): Canvas =>
  sheet([
    ['.222222222.', '25555555552', '23555555532', '25355555352', '25533533552', '25555355552', '25555555552', '.111111111.'],
    ['.222222222.', '255555555r2', '25ooo555rr2', '25555555552', '25oooooo552', '25oooo55552', '25555555552', '.111111111.'],
  ], { ...HOT, r: M.rojo[2]!, o: GLOW2 });

/** A tack on the floor (Caja de Chinchetas), point up: steel on its brass head, and the glint on the point. */
export const makeTack = (): Canvas =>
  sheet([
    ['...s...', '...S...', '...S...', '.23432.', '2344432', '.11111.'],
    ['...5...', '...s...', '...S...', '.23332.', '2334332', '.11111.'],
  ], { ...HOT, s: M.acero[1]!, S: M.acero[2]! });

/** A parcel from the Dron de Reparto (M14 (v6)): a hot little box with its tape crossed, tumbling. */
export const makeParcel = (): Canvas =>
  sheet([
    ['.2222222.', '233c33cc2', '244c44442', '25555cc52', '24ccc4442', '233c33332', '.1111111.'],
    ['..22222..', '.244c442.', '2444c4442', '2cccccc52', '2555c4442', '.233c332.', '..11111..'],
  ], { ...HOT, c: M.carton[3]! });

/** The Cafetera's: a jet of espresso, boiling, with its golden foam in front. */
export const makeCoffee = (): Canvas =>
  sheet([
    ['.....111111....', '..1112222331...', '.12cc22334431..', '1cCccc22344541.', 'cCCccc223455542', '1cCccc22344541.', '.12cc22334431..', '..1112222331...', '.....111111....'],
    ['....1111111....', '.11.12223331...', '..1cc22234431..', '.1cCcc22344541.', '1cCCcc223455542', '.1cCcc22344541.', '..1cc22234431..', '.11.12223331...', '....1111111....'],
  ], { ...HOT, c: M.teca[2]!, C: M.teca[4]! });

/** The Molinillo's (M14 (v2)): a peppercorn, cracked and hot, with a short tail. */
export const makePepper = (): Canvas =>
  sheet([
    ['.....11..', '.1.12431.', '112344521', '.1.12431.', '.....11..'],
    ['....111..', '..1123421', '.12345431', '1.112321.', '....11...'],
  ], HOT);

/** The Imanes': a little horseshoe magnet, spinning; its tips glow. */
export const makeMagnet = (): Canvas =>
  sheet([
    ['..1111...', '.122221..', '1233321..', '12321.11.', '123321551', '12321.11.', '1233355..', '.122255..', '..1111...'],
    ['..11111..', '.1233321.', '123333321', '1232.2321', '123222321', '122.1.221', '155...551', '155...551', '.11...11.'],
  ], HOT);

/** The Extintor's: a ball of dry powder, lumpy and golden in the light. */
export const makePowder = (): Canvas =>
  sheet([
    ['....1111...', '..1133331..', '.133444331.', '13345554331', '13455544331', '13454444331', '13344443321', '.133333321.', '.1233322211', '..122211.1.', '...111.....'],
    ['...111.....', '..133311.1.', '.1344433311', '13455444331', '13455544331', '13345554321', '13334444321', '.133334321.', '1122333211.', '.1.112221..', '.....111...'],
  ], HOT);

/** The Táper's: the box tumbling through the air, its lid flapping and something green inside. */
export const makeLunchBox = (): Canvas =>
  sheet([
    ['...111.......', '..14441111...', '.1.1144444111', '1222221144441', '1233333222111', '123gGg33g3321', '12gGgGgGgG321', '1233G33G33321', '.12222222221.', '..111111111..'],
    ['....11111....', '...1222221...', '..123g333211.', '.123GgG333241', '1233gGgG32441', '1233gGG324441', '1233Gg324441.', '.1233324441..', '..12224441...', '...111111....'],
  ], { ...HOT, g: M.verde[1]!, G: M.verde[2]! });

/** The Datáfono's: a strip of receipt with its figures in red, rippling. */
export const makeReceipt = (): Canvas =>
  sheet([
    ['..111....11..', '.144411114411', '14r4r4444r431', '13444r4r44431', '.1333333r3331', '..1111133311.', '......1111...'],
    ['......1111...', '..11114444111', '.1444r4r44441', '134r44444r431', '13334r4r33331', '.13331111331.', '..111....11..'],
  ], { ...HOT, r: M.rojo[2]! });

/** The Tendedero's (M14 (v3)): a wooden peg flying mouth first, snapping. */
export const makePeg = (): Canvas =>
  sheet([
    ['.1111....1.', '1333322221.', '.2222334521', '...12551...', '.2222334521', '1333322221.', '.1111....1.'],
    ['...........', '1111111111.', '13333334521', '.1222552221', '13333334521', '1111111111.', '...........'],
  ], HOT);

/** The Lector's: a bar code in a flash of light. */
export const makeBarcode = (): Canvas =>
  sheet([
    ['2.2..2.2.', '3231.3231', '454235452', '555245552', '454235452', '3231.3231', '2.2..2.2.'],
    ['.2.2..2.2', '1323.1323', '254532454', '255542555', '254532454', '1323.1323', '.2.2..2.2'],
  ], HOT);

/** The Dardos': the stick and the sucker in front, wobbling. */
export const makeDart = (): Canvas =>
  sheet([
    ['.2.........11..', '121.......1331.', '.122222221344r.', '3344444443345r1', '.122222221344r.', '121.......1331.', '.2.........11..'],
    ['1.2.......11...', '121......1331..', '.122222221344r.', '3344444443345r1', '.122222221344r.', '121......1331..', '1.2.......11...'],
  ], { ...HOT, r: GLOW2 });

/** One of them on the floor, waiting: upright on its sucker, and the glint that says «pick me up». */
export const DART_W = 11;
export const DART_H = 16;
export const makeFloorDart = (): Canvas =>
  sheet([
    [
      '...........', '....i.i....', '...i2i2i...', '...i3i3i...', '....i3i....', '....i4i....', '....i3i....', '....i3i....',
      '....i3i....', '....i2i....', '...iipii...', '..ipqPPi...', '.ipqPPPPi..', 'ipPPPPQQQi.', '.iiiiiiii..', '...........',
    ],
    [
      '...........', '....i.i....', '...i5i5i...', '...i5i5i...', '....i5i....', '....i5i....', '....i4i....', '....i4i....',
      '....i3i....', '....i3i....', '...iipii...', '..iqqPPi...', '.iqqPPPPi..', 'ipPPPPQQQi.', '.iiiiiiii..', '...........',
    ],
  ], { ...HOT, i: INK, p: M.rosa[0]!, q: SHINE, P: M.rosa[2]!, Q: M.rosa[4]! });

/** The Tubo's: the capsule of the pneumatic post, felt rings at both ends and somebody's memo inside. */
export const makeCapsule = (): Canvas =>
  sheet([
    ['..11111111111..', '.1221333312211.', '122314444r13221', '233344455r13342', '122314444r13221', '.1221333312211.', '..11111111111..'],
    ['..11111111111..', '.1221333312211.', '1223144r4413221', '2333445r5513342', '1223144r4413221', '.1221333312211.', '..11111111111..'],
  ], { ...HOT, r: M.rojo[2]! });

/** The Tragaperras': a coin, face on and side on. */
export const makeCoin = (): Canvas =>
  sheet([
    ['..11111..', '.1233321.', '123444321', '134424431', '134244431', '134424431', '123444321', '.1233321.', '..11111..'],
    ['...111...', '..12321..', '..13431..', '.1134311.', '.1135311.', '.1134311.', '..13431..', '..12321..', '...111...'],
  ], HOT);

/** The Notificaciones': the bubble with its «!», and the red dot that blinks. */
export const makeNotice = (): Canvas =>
  sheet([
    ['.3333333.', '322255221', '322255221', '322255221', '322222221', '322255221', '122222221', '.1221111.', '..11.....'],
    ['.33333rr.', '32225rrrr', '32225rrrr', '322255rr1', '322222221', '322255221', '122222221', '.1221111.', '..11.....'],
  ], { ...HOT, r: M.rojo[2]! });

/**
 * A puff made of circles [x, y, r]: orange rim, lit from the top left. For what is soft: the
 * steam of the iron and the starch.
 */
function puff(size: number, frames: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>>): Canvas {
  const cv = new Canvas(size * frames.length, size);
  frames.forEach((circles, f) => {
    const depth = (x: number, y: number): number => Math.max(...circles.map(([cx, cy, r]) => r - Math.hypot(x + 0.5 - cx, y + 0.5 - cy)));
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = depth(x, y);
        if (d <= 0) continue;
        const low = (x + y * 1.3) / (size * 2.3);
        cv.put(f * size + x, y, d < 1 ? HOT[low > 0.55 ? '1' : '2']! : low < 0.42 ? SHINE : low < 0.6 ? M.amarillo[0]! : M.amarillo[1]!);
      }
    }
  });
  return cv;
}

export const STEAM_SIZE = 11;
export const makeHotSteam = (): Canvas =>
  puff(STEAM_SIZE, [
    [[4, 4.5, 3.4], [7.2, 4, 2.9], [6, 7.2, 3.3]],
    [[5.2, 3.6, 3.2], [7.4, 6.2, 3], [3.8, 6.6, 3.2]],
  ]);
export const STARCH_SIZE = 9;
export const makeStarch = (): Canvas =>
  puff(STARCH_SIZE, [
    [[5, 5, 3.3], [1.6, 2.2, 1.3]],
    [[4.6, 4.6, 3.3], [7.8, 7.6, 1.2]],
  ]);

export const WAVE_W = 9;
export const WAVE_H = 15;
/** The Megáfono's: a wave front, thick in the middle, and its echo, nearer or further behind. */
export function makeWave(): Canvas {
  const cv = new Canvas(WAVE_W * BULLET_FRAMES, WAVE_H);
  const cy = (WAVE_H - 1) / 2;
  for (let f = 0; f < BULLET_FRAMES; f++) {
    for (let y = 0; y < WAVE_H; y++) {
      for (let x = 0; x < WAVE_W; x++) {
        const v = Math.abs(y - cy) / (cy + 0.5);
        const d = Math.hypot(x + 3, y - cy);
        const thick = 1.9 * (1 - v * v) + 0.5;
        const off = 9.6 - d;
        let c: RGBA | null = null;
        if (off >= 0 && off < thick) c = off < 1 ? (v > 0.6 ? GLOW2 : GLOW) : v < 0.45 ? SHINE : M.amarillo[0]!;
        else if (Math.abs(d - (f ? 5.2 : 6.1)) < 0.6 && v < 0.5) c = M.amarillo[2]!;
        if (c) cv.put(f * WAVE_W + x, y, c);
      }
    }
  }
  return cv;
}

/**
 * The plain enemy bullet (9 x 9): a lit ball with a white core in a glow that swells and shrinks,
 * on a dark rim (but not so dark that the bullet looks smaller than it is). The hit circle covers the coloured 7 x 7.
 */
function ball(m: 'rojo' | 'cian'): Canvas {
  const R = M[m];
  return sheet([
    ['..00000..', '.0122210.', '012333210', '023444320', '023444310', '023444210', '012332110', '.0122110.', '..00000..'],
    ['..00000..', '.0133310.', '013333310', '033444330', '033444330', '033444320', '013333210', '.0133110.', '..00000..'],
  ], { '0': m === 'rojo' ? R[4]! : mix(R[3]!, R[4]!, 0.5), '1': R[3]!, '2': R[2]!, '3': R[1]!, '4': SHINE });
}
export const makeRedBall = (): Canvas => ball('rojo');
export const makeCyanBall = (): Canvas => ball('cian');

/** The ice cube of the Nevera: square, white on top, and the glint that goes across it. */
export const makeIce = (): Canvas =>
  sheet([
    ['.000000.', '04444430', '04444330', '03322220', '03422210', '03222210', '02221110', '.000000.'],
    ['.000000.', '04444430', '04443330', '03222240', '03222420', '03224210', '02211110', '.000000.'],
  ], { '0': M.cian[4]!, '1': M.cian[3]!, '2': M.cian[2]!, '3': M.cian[1]!, '4': SHINE });

/** The Raqueta's (M14 (v4)): an enemy bullet on its way back, all sparks. */
export const makeVolt = (): Canvas =>
  sheet([
    ['2....1.....', '.2..122..2.', '..1133311..', '.12344431.2', '.1345554321', '21345554311', '.1234554321', '2.12444321.', '..1133311..', '.2..221..2.', '.....1....2'],
    ['.....2....2', '.2..221..2.', '..1133311..', '2.13444321.', '.1234555431', '11345554312', '.1345554321', '.12344431.2', '..1133311..', '.2..122..2.', '2....1.....'],
  ], HOT);

/** The Despertador's: a clock with its two bells, shaking. */
export const makeClock = (): Canvas =>
  sheet([
    ['.11.....11.', '1331.1.1331', '13322222331', '.124444421.', '.2445r5442.', '.2455r5542.', '.2455rr542.', '.244555442.', '.12444421..', '1.122221.1.', '.1......1..'],
    ['..11.....11', '.1331.1.133', '.1322222331', '..124444421', '..2445r5442', '..2455r5542', '..2455rr542', '..244555442', '..12444421.', '.1.122221.1', '..1......1.'],
  ], { ...HOT, r: M.rojo[3]! });

/** One of them waiting, on the floor or on somebody: tick, tock, and ringing (red, both bells blurred). */
export const CLOCK_W = 15;
export const CLOCK_H = 14;
export const makeWaitingClock = (): Canvas => {
  const body = (bells: readonly string[], face: readonly string[]): string[] => [
    ...bells, '..iiyyyyyii....', '.iyywwwwwyyi...', ...face, '.iyywwwwwyoi...', '..iooyyyooi....', '..iiiiiiiiii...', '.iki.....iki...', '..i.......i....', '...............',
  ];
  const still = ['.iii..i..iii...', 'iLLli.i.iLLli..', 'iLllliiiiLlli..'];
  const rows = [
    body(still, ['.iywwwkwwwyi...', '.iywwwkwwwyi...', '.iywwwkrrwoi...']),
    body(still, ['.iywwwkwwryi...', '.iywwwkwrwyi...', '.iywwwkwwwoi...']),
    body(['i.iii...iii..i.', '.iLLli.iLLli...', 'i.illliillli.i.'], ['.iyrwwkwwryi...', '.iywrwkwrwyi...', '.iywwwkwwwoi...']),
  ];
  return sheet(rows, { i: INK, y: M.amarillo[1]!, o: M.amarillo[3]!, w: SHINE, k: INK, r: M.rojo[2]!, L: GLOW, l: GLOW2 });
};

/** The Yoyó: the disc spinning on its string, its star a blur. */
export const makeYoyoDisc = (): Canvas =>
  sheet([
    [
      '....11111....', '..112222211..', '.12233333221.', '.12333433321.', '1233345433321', '1233455543321',
      '1234555554321', '1233455543321', '1233454543321', '.12343334321.', '.12233333221.', '..112222211..', '....11111....',
    ],
    [
      '....11111....', '..112222211..', '.12233333221.', '.12343334321.', '1233454543321', '1233455543321',
      '1234555554321', '1233455543321', '1233345433321', '.12333433321.', '.12233333221.', '..112222211..', '....11111....',
    ],
  ], HOT);

/** The Puntero's: the dot where the beam ends. */
export const makeDot = (): Canvas =>
  sheet([
    ['..1.1..', '.12221.', '1244421', '.24542.', '1244421', '.12221.', '..1.1..'],
    ['...1...', '..121..', '.12421.', '1245421', '.12421.', '..121..', '...1...'],
  ], HOT);

/** The Teléfono's: the engaged tone, three bars of it, flying. */
export const makeTone = (): Canvas =>
  sheet([
    ['.......11..', '...11.1331.', '11.131.1341', '131.131.341', '141.141.351', '131.131.341', '11.131.1341', '...11.1331.', '.......11..'],
    ['......11...', '..11.1331..', '1.131.1341.', '31.131.341.', '41.141.3511', '31.131.341.', '1.131.1341.', '..11.1331..', '......11...'],
  ], HOT);

/** The Hucha's (M14 (p5)): a one-cent coin, spinning. */
export const makeCent = (): Canvas =>
  sheet([
    ['..111..', '.12221.', '1244321', '1243421', '1234321', '.12221.', '..111..'],
    ['...1...', '..121..', '..131..', '..141..', '..131..', '..121..', '...1...'],
  ], HOT);
