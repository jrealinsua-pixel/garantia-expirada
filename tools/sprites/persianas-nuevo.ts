// M14c (a8h): the shutters of a room's doors in the new style, two frames each (pilot light red:
// shut; green: open), a set per floor. The top nine rows are the roller's housing with the pilot
// light: they stay in view when the shutter is up (SHUTTER_ROLLED in src/render/GameScene.ts).
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { INK, MATERIALS, SHINE, mix, type Ramp6 } from '../../src/art/paleta.ts';
import { stencil, stencilWidth } from '../../src/art/warehouse.ts';

const M = MATERIALS;
const AC = M.acero;
const CR = M.crema;
const MO = M.mostaza;
const GR = M.granate;
const VE = M.verde;
const AZ = M.azul;

/** Rows of the housing. */
export const HOUSING = 9;

interface Look {
  slat: Ramp6;
  /** The slat's face tone. */
  tone: number;
  kick: readonly [RGBA, RGBA];
  sign(f: Canvas, w: number, h: number): void;
}

/** A card: ink round it, lit top edge, shaded bottom. */
function card(f: Canvas, x: number, y: number, w: number, h: number, face: RGBA, lit: RGBA, low: RGBA): void {
  f.rect(x - 1, y - 1, w + 2, h + 2, INK);
  f.rect(x, y, w, h, face);
  f.rect(x, y, w, 1, lit);
  f.rect(x, y + h - 1, w, 1, low);
}

/** Where a sign goes: centred between the housing and the kick strip. */
const middle = (h: number, sh: number): number => HOUSING + Math.max(1, Math.floor((h - HOUSING - 5 - sh) / 2));
const narrow = (w: number): boolean => w < 40;

const LOOKS: readonly Look[] = [
  {
    // The warehouse: «CERRADO», sprayed through a stencil straight on the slats.
    slat: M.suelo, tone: 2, kick: [MO[2]!, INK],
    sign(f, w, h) {
      const paint = (g: Canvas, x: number, y: number): void => {
        // Fainter where it went into the gap between two slats.
        for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.get(i, j)[3] > 0) f.put(x + i, y + j, mix(f.get(x + i, y + j), CR[1]!, (HOUSING + y + j) % 4 === 1 ? 0.42 : 0.68));
      };
      if (narrow(w)) {
        // No entry: the bar in the circle.
        const g = new Canvas(13, 13);
        for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (i * i + j * j <= 40 && (i * i + j * j > 22 || Math.abs(j) < 2)) g.put(i + 6, j + 6, SHINE);
        paint(g, (w - 13) >> 1, middle(h, 13));
        return;
      }
      const tw = stencilWidth('CERRADO');
      const g = new Canvas(tw, 6);
      stencil(g, 0, 0, 'CERRADO', SHINE);
      paint(g, (w - tw) >> 1, middle(h, 5));
    },
  },
  {
    // Informática: a little screen hanging there, which has found an error.
    slat: M.armario, tone: 2, kick: [M.armario[0]!, M.armario[5]!],
    sign(f, w, h) {
      const sw = narrow(w) ? 14 : 32;
      const sh = h < 30 ? 8 : 12;
      const x = (w - sw) >> 1;
      const y = middle(h, sh);
      card(f, x, y, sw, sh, M.goma[4]!, M.goma[2]!, M.goma[5]!);
      f.rect(x + 1, y + 1, sw - 2, sh - 2, AZ[5]!);
      if (narrow(w)) {
        // The hourglass that never runs out.
        for (let j = 0; j < 7; j++) f.rect(x + 4 + Math.min(j, 6 - j), y + 2 + j, 7 - 2 * Math.min(j, 6 - j), 1, AZ[j === 0 || j === 6 ? 0 : 1]!);
        return;
      }
      stencil(f, x + 16 - (stencilWidth('ERROR') >> 1), y + (sh < 10 ? 2 : 3), 'ERROR', AZ[0]!);
      if (sh >= 10) f.rect(x + 4, y + 9, 15, 1, AZ[2]!);
    },
  },
  {
    // The Juguetería: the fair lights, fused but for one.
    slat: M.ciruela, tone: 2, kick: [GR[3]!, MO[3]!],
    sign(f, w, h) {
      const y0 = h < 30 ? 11 : 13;
      const yAt = (x: number): number => y0 + Math.round(Math.sin((x / (w - 1)) * Math.PI) * 4);
      for (let x = 2; x < w - 2; x++) f.put(x, yAt(x), INK);
      let n = 0;
      for (let x = 4; x < w - 5; x += 7, n++) {
        const lit = n === 2;
        const y = yAt(x) + 1;
        const R = [GR, VE, AZ, MO][n % 4]!;
        f.rect(x - 1, y, 4, 4, INK);
        f.rect(x, y, 2, 1, M.laton[2]!);
        f.rect(x, y + 1, 2, 3, lit ? M.rosa[1]! : R[4]!);
        f.put(x, y + 1, lit ? SHINE : R[2]!);
        if (lit) for (const [i, j] of [[-2, 1], [3, 1], [-2, 3], [3, 3], [0, 5], [1, 5]] as const) f.put(x + i, y + j, mix(f.get(x + i, y + j), M.rosa[1]!, 0.5));
      }
    },
  },
  {
    // The Oficinas: «Reunión», since 2011.
    slat: M.pladur, tone: 2, kick: [M.pladur[1]!, M.pladur[5]!],
    sign(f, w, h) {
      const word = 'REUNIÓN';
      const tw = narrow(w) ? 10 : stencilWidth(word) + 4;
      const sh = narrow(w) ? 11 : 10;
      const x = (w - tw) >> 1;
      const y = middle(h, sh) + (h < 30 ? -1 : 1);
      // Its string.
      for (let i = 0; i < 4; i++) {
        f.put(x + 1 + i, y - 1 - i, INK);
        f.put(x + tw - 2 - i, y - 1 - i, INK);
      }
      card(f, x, y, tw, sh, CR[2]!, CR[0]!, CR[4]!);
      if (narrow(w)) {
        f.rect(x + 2, y + 2, 6, 2, GR[2]!);
        f.rect(x + 2, y + 6, 6, 1, AC[4]!);
        f.rect(x + 2, y + 8, 4, 1, AC[4]!);
      } else stencil(f, x + 2, y + 3, word, GR[2]!);
    },
  },
  {
    // Atención al Cliente: «Cerrada», and the arrow to the next one, closed too.
    slat: M.servicio, tone: 2, kick: [M.servicio[0]!, M.servicio[5]!],
    sign(f, w, h) {
      const word = 'CERRADA';
      const tw = narrow(w) ? 12 : stencilWidth(word) + 4;
      const low = h < 30;
      const sh = low ? 8 : 13;
      const x = (w - tw) >> 1;
      const y = middle(h, sh);
      card(f, x, y, tw, sh, CR[1]!, SHINE, CR[4]!);
      const ay = narrow(w) ? y + 8 : y + 10;
      if (narrow(w)) f.rect(x + 2, y + 2, 8, 3, GR[2]!);
      else stencil(f, x + 2, y + (low ? 2 : 2), word, GR[2]!);
      if (!low || narrow(w)) {
        f.rect(x + 2, ay, tw - 4, 1, AZ[4]!);
        f.rect(x + tw - 4, ay - 1, 1, 3, AZ[4]!);
      }
      for (const tx of [x - 1, x + tw - 2]) f.rect(tx, y - 1, 3, 2, M.beige[1]!);
    },
  },
  {
    // The workshop's own shutter is broken. Nobody has opened a ticket.
    slat: M.nave, tone: 2, kick: [VE[3]!, CR[3]!],
    sign(f, w, h) {
      const span = h - HOUSING - 9;
      for (let x = 2; x < w - 2; x++) {
        const y = HOUSING + 1 + Math.round((span * x) / w);
        for (let k = 0; k < 4; k++) f.put(x, y + k, k === 3 ? mix(f.get(x, y + k), INK, 0.6) : (x + k) % 8 < 4 ? M.amarillo[2]! : INK);
      }
      const word = 'AVERIADA';
      const tw = narrow(w) ? 10 : stencilWidth(word) + 4;
      const sh = narrow(w) ? 10 : 9;
      const x = (w - tw) >> 1;
      const y = middle(h, sh);
      card(f, x, y, tw, sh, CR[2]!, CR[0]!, CR[4]!);
      if (narrow(w)) {
        for (let i = 0; i < 6; i++) {
          f.rect(x + 2 + i, y + 2 + i, 1, 1, GR[2]!);
          f.rect(x + 7 - i, y + 2 + i, 1, 1, GR[2]!);
        }
      } else stencil(f, x + 2, y + 2, word, GR[2]!);
      for (const tx of [x - 1, x + tw - 2]) f.rect(tx, y - 1, 3, 2, M.beige[1]!);
    },
  },
];

function shutter(w: number, h: number, look: Look, light: 'red' | 'green'): Canvas {
  const f = new Canvas(w, h);
  const R = look.slat;
  const t = look.tone;
  f.rect(0, 0, w, h, INK);
  // The slats, 4 px: lit lip, two of face, the gap.
  for (let j = HOUSING; j < h - 5; j++) f.rect(1, j, w - 2, 1, [R[6]!, R[t - 1]!, R[t]!, R[t + 1]!][j % 4]!);
  look.sign(f, w, h);
  // The guides at the sides and the shadow the housing throws.
  for (const x of [1, w - 3]) {
    f.rect(x, HOUSING, 2, h - HOUSING, AC[4]!);
    f.rect(x, HOUSING, 1, h - HOUSING, AC[3]!);
  }
  for (let x = 1; x < w - 1; x++) for (let j = 0; j < 2; j++) f.put(x, HOUSING + j, mix(f.get(x, HOUSING + j), INK, j ? 0.35 : 0.7));
  // The housing: a rounded box with its screws.
  for (let j = 1; j < HOUSING - 1; j++) f.rect(1, j, w - 2, 1, R[[t - 2, t - 1, t, t, t + 1, t + 2, t + 3][j - 1]!]!);
  for (const x of [4, w - 6]) f.rect(x, 4, 2, 1, AC[2]!);
  const L = light === 'red' ? M.rojo : VE;
  const cx = w >> 1;
  f.rect(cx - 6, 2, 12, 5, INK);
  f.rect(cx - 5, 3, 10, 3, L[2]!);
  f.rect(cx - 5, 3, 10, 1, L[1]!);
  f.rect(cx - 4, 3, 3, 1, SHINE);
  f.rect(cx - 5, 5, 10, 1, L[3]!);
  // The kick strip, and the rubber lip under it.
  for (let x = 1; x < w - 1; x++) for (let j = 0; j < 3; j++) f.put(x, h - 5 + j, (x + j) % 8 < 4 ? look.kick[0] : look.kick[1]);
  f.rect(1, h - 5, w - 2, 1, AC[2]!);
  f.rect(0, h - 2, w, 2, INK);
  return f;
}

/** The two frames of a floor's shutter, side by side. */
export function makeShutterFrames(w: number, h: number, level = 1): Canvas {
  const out = new Canvas(w * 2, h);
  (['red', 'green'] as const).forEach((light, i) => out.blit(shutter(w, h, LOOKS[level - 1]!, light), i * w, 0));
  return out;
}
