// M14 (v7b): the Altavoz Inteligente, in the new style (docs/ESTILO_ARTE.md, «M14c · El estilo
// nuevo»), with the painting tools of src/art/pintor.ts. A home speaker: a cylinder of mustard
// fabric on a white plastic base, the ring of light on top and one hand cupped behind its ear. Its
// «microphone off» light is on and red; it listens all the same, that's the joke. The ring shows its
// volume: dark, then cyan, yellow and red, a quarter at a time. Answering, its mouth opens in the
// mesh like an equaliser and the hands come up in apology.
import type { Canvas } from '../../src/art/canvas.ts';
import { INK, SHINE, type Material } from '../../src/art/paleta.ts';
import { Paint } from '../../src/art/pintor.ts';
import { glove, legs } from './planta1-nuevo.ts';
import { narrowPoseCycle, type Pose } from './pose.ts';

export const ALTAVOZ_W = 40;
export const ALTAVOZ_H = 44;
export const ALTAVOZ_FEET = { x: 19, y: 42 } as const;
export const ALTAVOZ_LEGS2 = [13, 20] as const;
/** Its mouth, px above its feet: the waves come out of it (muzzleY). */
export const ALTAVOZ_MOUTH_Y = 15;
export const ALTAVOZ_MARKS = 4;

const CX = 19;
/** Half the width of the cylinder, and the rows of its top ellipse and of its foot. */
const RX = 12;
const TOP = 8;
const FOOT = 35;

/** The shade of the cylinder across: lit on the left third, dark at the right edge. */
function tone(dx: number): number {
  const u = (dx + RX) / (2 * RX);
  return u < 0.08 ? 2 : u < 0.4 ? 1 : u < 0.68 ? 2 : u < 0.88 ? 3 : 4;
}

/** `mark`: lights of the ring that are on, in quarters (0–4). `talk`: answering, mouth half open (0) or wide (1). */
export function makeAltavoz(pose: Pose = { xb: ALTAVOZ_LEGS2[0], xf: ALTAVOZ_LEGS2[1], bob: 0 }, mark = 0, talk?: 0 | 1): Canvas {
  const p = new Paint(ALTAVOZ_W, ALTAVOZ_H);
  const d = pose.bob;
  // The power cable, from its back down to the floor.
  for (const [x, y] of [[6, 33], [5, 34], [4, 35], [3, 36], [3, 37], [2, 38], [2, 39]] as const) p.px(x, y + d, 'goma', 2);
  p.rect(0, 40, 3, 2, 'goma', 3);
  p.px(0, 40, 'goma', 1);
  legs(p, pose, 36 + d, ALTAVOZ_FEET.y, 'goma');
  // The body: rows of mesh, curved at the foot like the top.
  for (let dx = -RX; dx <= RX; dx++) {
    const sag = Math.round(3 * Math.sqrt(Math.max(0, 1 - (dx / (RX + 0.5)) ** 2)));
    for (let y = TOP; y <= FOOT - 3 + sag; y++) {
      const base = y > FOOT - 6 + sag;
      const t = tone(dx);
      if (base) p.px(CX + dx, y + d, 'acero', y === FOOT - 5 + sag ? Math.max(0, t - 1) : t);
      else {
        // The weave: every other thread a tone deeper, offset row by row along the curve.
        const row = y - sag;
        const deep = row % 2 === 0 && (dx + (row >> 1)) % 2 === 0 ? 1 : 0;
        p.px(CX + dx, y + d, 'mostaza', t + deep);
      }
    }
  }
  // The top: a disc of dark plastic inside its ring of light.
  const ty = TOP + d;
  p.ellipsoid(CX + 0.5, ty + 0.5, RX + 0.5, 4.5, 'mostaza', { dither: 0, bias: 0.5 });
  const lit: Material = mark >= 4 ? 'rojo' : mark === 3 ? 'amarillo' : 'cian';
  for (let y = -5; y <= 5; y++) {
    for (let x = -RX; x <= RX; x++) {
      const r = (x / 11) ** 2 + (y / 4.2) ** 2;
      if (r > 1) continue;
      if (r > 0.6) {
        // Round from the front, clockwise: the share of the ring its volume lights.
        const turn = (Math.atan2(-x / 11, y / 4.2) / (Math.PI * 2) + 1) % 1;
        if (turn < mark / ALTAVOZ_MARKS) p.px(CX + x, ty + y, lit, y < 0 ? 2 : 1);
        else p.px(CX + x, ty + y, 'goma', 3);
      } else p.px(CX + x, ty + y, 'goma', y < -1 ? 1 : 2);
    }
  }
  // The volume buttons, + and −, worn.
  p.px(CX - 3, ty, 'goma', 0);
  p.px(CX + 3, ty, 'goma', 0);
  // Its face, behind the mesh: eyes of light, turned a little to the front.
  const ey = 17 + d;
  for (const [i, ex] of [CX - 2, CX + 6].entries()) {
    const w = i === 0 ? 5 : 4;
    p.rect(ex - 1, ey - 1, w, 6, 'mostaza', 5);
    if (talk !== undefined) {
      // Eyes shut, in a service smile.
      p.rect(ex - 1, ey + 2, w, 1, 'acero', 0);
      p.px(ex - 1, ey + 3, 'acero', 0);
      p.px(ex + w - 2, ey + 3, 'acero', 0);
    } else {
      // Half shut with nothing to hear; wide open as it fills.
      const lid = mark === 0 ? 3 : mark <= 2 ? 2 : 0;
      p.rect(ex - 1, ey + lid - 1, w, 6 - lid, 'acero', 0);
      p.rect(ex + w - 4, ey + Math.max(1, lid - 1), 2, 3, 'goma', 5);
      p.raw(ex + w - 4, ey + Math.max(1, lid - 1), INK);
      if (lid) p.rect(ex - 1, ey - 1, w, lid, 'mostaza', 4);
    }
  }
  // Its mouth: a polite line; answering, the bars of an equaliser.
  const my = ALTAVOZ_FEET.y - ALTAVOZ_MOUTH_Y + d;
  if (talk === undefined) {
    p.rect(CX + 1, my, 6, 1, 'mostaza', 6);
    p.px(CX + 7, my - 1, 'mostaza', 6);
  } else {
    p.rect(CX - 3, my - 3, 13, 7, 'mostaza', 6);
    const bars = talk === 0 ? [1, 2, 1, 3, 1, 2] : [2, 1, 3, 1, 3, 1];
    for (const [i, h] of bars.entries()) p.rect(CX - 2 + i * 2, my - h + 1, 1, h * 2 - 1, 'cian', i % 2 === 0 ? 1 : 0);
  }
  // «Microphone off»: its red light, always on.
  p.rect(CX - 9, 29 + d, 2, 2, 'rojo', 1);
  p.px(CX - 9, 29 + d, 'rojo', 0);
  // The shop's sticker, half peeled, on the lit side.
  p.rect(CX - 10, 18 + d, 4, 5, 'crema', 1);
  p.rect(CX - 9, 19 + d, 2, 1, 'rojo', 2);
  p.rect(CX - 9, 21 + d, 3, 1, 'crema', 4);
  p.px(CX - 7, 22 + d, 'crema', 3);
  // A glint on the rim.
  p.raw(CX - 8, ty + 4, SHINE);
  if (talk === undefined) {
    // The back hand down; the front one cupped behind where an ear would be.
    glove(p, 3, 25 + d, 'acero');
    p.ellipsoid(34, 17.5 + d, 2.6, 4.2, 'acero', { dither: 0 });
    p.rect(32, 15 + d, 2, 5, 'acero', 4);
    p.px(35, 13 + d, 'acero', 0);
  } else {
    glove(p, 2, 17 + d - talk, 'acero');
    glove(p, 34, 17 + d - talk, 'acero');
  }
  return p.outline();
}

/** Its sheet: breathing (2) and walking (4) with the ring dark, the same for each of its marks, and answering (2). */
export function makeAltavozFrames(): Canvas[] {
  const cyc = narrowPoseCycle(...ALTAVOZ_LEGS2);
  const out: Canvas[] = [];
  for (let m = 0; m <= ALTAVOZ_MARKS; m++) for (const f of cyc) out.push(makeAltavoz(f.pose, m));
  return [...out, makeAltavoz(undefined, 4, 0), makeAltavoz(undefined, 4, 1)];
}
