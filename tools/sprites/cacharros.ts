// M14 (v6): what goes round the toaster (src/sim/gadgets.ts): the delivery drone and the dead
// satellite. The same light as everything else: from above and the left, dark outline.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { MATERIALS as M, SHINE } from '../../src/art/paleta.ts';
import { sheet } from './balas-nuevo.ts';

const COLS: Record<string, RGBA> = {
  K: M.acero[5]!, a: M.acero[0]!, b: M.acero[1]!, c: M.acero[2]!, d: M.acero[3]!, e: M.acero[4]!,
  w: SHINE, r: M.rojo[2]!, R: M.rojo[0]!, y: M.amarillo[1]!, o: M.amarillo[2]!, q: M.amarillo[3]!,
  n: M.azul[0]!, p: M.azul[1]!, P: M.azul[2]!, D: M.azul[4]!, t: M.carton[1]!, T: M.carton[3]!,
};

/** Drone frames: 0–1 carrying its parcel (the rotors turn), 2–3 empty-handed. A courier's yellow, so it stands out from the casings. */
export const DRONE_W = 23;
export const DRONE_H = 15;
const HULL = [
  '....KdK.......KdK......',
  '...KKdKKKKKKKKKdKK.....',
  '...KyyyyyyyyyyyooK.....',
  '...KyyoKrRKyyooooK.....',
  '...KyooKrrKooooqqK.....',
  '....KKKKKKKKKKKKK......',
];
const BOX = ['.....KK.......KK.......', '......KKKKKKKKK........', '......KttyyyttK........', '......KtTyyyTTK........', '......KTTyyyTTK........', '......KKKKKKKKK........'];
const NONE = ['.....KK.......KK.......', ...Array.from({ length: 5 }, () => '.'.repeat(DRONE_W))];
const BLUR = ['.aaaabaaa...aaabaaaa...', '.....K.........K.......', '.....K.........K.......'];
const EDGE = ['....aba.......aba......', '.....K.........K.......', '.....K.........K.......'];
export const makeDrone = (): Canvas => sheet([[...BLUR, ...HULL, ...BOX], [...EDGE, ...HULL, ...BOX], [...BLUR, ...HULL, ...NONE], [...EDGE, ...HULL, ...NONE]], COLS);

/** Satellite frames: 0–1 in service (its light blinks), 2 out of it for a moment. Wrapped in the gold foil of the real ones. */
export const SAT_W = 23;
export const SAT_H = 13;
const sat = (light: string): string[] => [
  '...........K...........',
  `..........K${light}K..........`,
  '.KKKKKKK.KKKKK.KKKKKKK.',
  '.KnpKpPK.KyyoK.KnpKpPK.',
  '.KppKPPK.KyooK.KppKPPK.',
  '.KKKKKKKKKyoyKKKKKKKKK.',
  '.KppKpPKddoyoddKppKpPK.',
  '.KpPKPPKKKooqKKKpPKPPK.',
  '.KKKKKKK.KoqoK.KKKKKKK.',
  '.KppKpPK.KoqqK.KppKpPK.',
  '.KKKKKKK.KKKKK.KKKKKKK.',
  '..........KwbK.........',
  '...........KK..........',
];
const DARK: Record<string, string> = { n: 'P', p: 'P', P: 'D', y: 'o', o: 'q' };
export const makeSatellite = (): Canvas => sheet([sat('r'), sat('R'), sat('K').map((r) => [...r].map((ch) => DARK[ch] ?? ch).join(''))], COLS);
