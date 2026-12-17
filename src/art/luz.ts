// M14c (a12): light and atmosphere. What each floor's light is like (its lamps, the colour of its
// dark corners, what floats in its air) and the textures it is made of: shadows, pools, beams and
// the vignette. Everything in flat steps with clean edges, like the painted pools of the floor
// (dithered or smooth, they looked dirty). Pure: src/render/ambiente.ts puts it on the screen.
import { Canvas, type RGBA } from './canvas.ts';
import type { BulletColor } from '../sim/patterns.ts';

export type RGB = readonly [number, number, number];

/** What floats in the air: how many specks, their colours, and how they drift (px/s). */
export interface Motes {
  count: number;
  colors: readonly RGB[];
  vx: number;
  vy: number;
  /** How far they sway sideways as they go, px. */
  sway: number;
  /** They glint on and off (glitter) instead of glowing steadily. */
  twinkle?: boolean;
}

export interface FloorLight {
  /** The colour the dark corners and the vignette sink into: dark, and of the floor's own hue. */
  shade: RGB;
  /** The light of its lamps. */
  lamp: RGB;
  /** How much the corners away from the lamps go dark (0–1, at their darkest). */
  gloom: number;
  /** One of its tubes is on its last legs. */
  faulty: boolean;
  motes: Motes;
}

/** The Mostrador, then floors 1 to 6. */
export const FLOOR_LIGHTS: readonly FloorLight[] = [
  // The Mostrador: warm, lived-in, a bit of dust.
  { shade: [26, 14, 34], lamp: [255, 222, 160], gloom: 0.2, faulty: false, motes: { count: 14, colors: [[255, 232, 190]], vx: 2, vy: 4, sway: 5 } },
  // 1, the warehouse: old warm tubes over steel, and the dust of ten thousand returned boxes.
  { shade: [14, 12, 40], lamp: [255, 226, 150], gloom: 0.3, faulty: true, motes: { count: 22, colors: [[255, 236, 196], [214, 200, 178]], vx: 3, vy: 5, sway: 6 } },
  // 2, Informática: cold panels, and lint going up with the hot air of the racks.
  { shade: [6, 20, 34], lamp: [190, 236, 255], gloom: 0.32, faulty: false, motes: { count: 18, colors: [[190, 236, 220], [150, 206, 200]], vx: 0, vy: -9, sway: 3 } },
  // 3, the toy shop: pink bulbs, and the glitter nobody will ever sweep up.
  { shade: [38, 10, 40], lamp: [255, 208, 214], gloom: 0.28, faulty: false, motes: { count: 20, colors: [[255, 196, 226], [206, 190, 255], [255, 236, 196]], vx: 1, vy: 7, sway: 9, twinkle: true } },
  // 4, the offices: flat light, and the air conditioning blowing paper dust sideways.
  { shade: [16, 14, 30], lamp: [232, 236, 226], gloom: 0.28, faulty: true, motes: { count: 16, colors: [[222, 222, 214]], vx: 14, vy: 2, sway: 3 } },
  // 5, Atención al Cliente: a waiting room's cold glow, the air as still as the queue.
  { shade: [6, 16, 42], lamp: [196, 232, 244], gloom: 0.28, faulty: false, motes: { count: 12, colors: [[200, 228, 236]], vx: 1, vy: 2, sway: 8 } },
  // 6, the Servicio Técnico: work lamps, and soot coming down from the machines.
  { shade: [14, 18, 22], lamp: [244, 236, 176], gloom: 0.36, faulty: true, motes: { count: 22, colors: [[176, 172, 150], [140, 138, 128]], vx: -3, vy: 8, sway: 4 } },
];

export function floorLight(level: number, hub = false): FloorLight {
  return hub ? FLOOR_LIGHTS[0]! : FLOOR_LIGHTS[Math.max(1, Math.min(FLOOR_LIGHTS.length - 1, Math.trunc(level)))]!;
}

export const hex = (c: RGB): number => (c[0] << 16) | (c[1] << 8) | c[2];

/** The floor shadow under anyone: violet (docs/ESTILO_ARTE.md), a dark heart where it touches and a lighter rim. */
export const SHADOW: RGB = [14, 8, 34];
export const SHADOW_CORE = 176;
export const SHADOW_RIM = 104;

export function shadowCanvas(rx: number, ry: number): Canvas {
  const cv = new Canvas(rx * 2 + 1, ry * 2 + 1);
  for (let y = 0; y <= ry * 2; y++) {
    for (let x = 0; x <= rx * 2; x++) {
      const d = ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2;
      if (d <= 1) cv.put(x, y, [...SHADOW, d <= 0.5 ? SHADOW_CORE : SHADOW_RIM]);
    }
  }
  return cv;
}

/** Half width and height of the shadow of a body `w` px wide (its hurt box), in the sizes there are. */
export function shadowSize(w: number): { rx: number; ry: number } {
  const rx = Math.max(6, Math.round(w / 2) + 2);
  return { rx, ry: rx >= 20 ? 7 : rx >= 11 ? 5 : 3 };
}

/** A pool of light to add over the floor, white (it is tinted): an ellipse in `rings` steps, the middle the brightest. */
export function glowCanvas(rx: number, ry: number, rings = 3): Canvas {
  const cv = new Canvas(rx * 2 + 1, ry * 2 + 1);
  for (let y = 0; y <= ry * 2; y++) {
    for (let x = 0; x <= rx * 2; x++) {
      const d = Math.hypot((x - rx) / rx, (y - ry) / ry);
      if (d > 1) continue;
      const q = Math.min(rings, Math.floor((1 - d) * rings) + 1);
      cv.put(x, y, [255, 255, 255, Math.round((255 * q) / rings)]);
    }
  }
  return cv;
}

/** The light a tube sheds on the wall behind it, white: `top` px wide at the tube, `bottom` at the skirting, fading in four steps. */
export function beamCanvas(top: number, bottom: number, h: number): Canvas {
  const cv = new Canvas(bottom, h);
  const steps = 4;
  for (let y = 0; y < h; y++) {
    const w = top + ((bottom - top) * y) / (h - 1);
    const q = steps - Math.floor((y * steps) / h);
    for (let x = 0; x < bottom; x++) {
      const off = Math.abs(x + 0.5 - bottom / 2);
      if (off > w / 2) continue;
      // The edge of the cone, a step dimmer.
      const k = off > w / 2 - 6 ? q - 0.5 : q;
      cv.put(x, y, [255, 255, 255, Math.round((255 * k) / steps)]);
    }
  }
  return cv;
}

export interface GloomRoom {
  w: number;
  h: number;
  /** Top of the floor: the back wall has its own light. */
  top: number;
  lamps: ReadonlyArray<{ x: number; y: number }>;
}

/** Radii of the lit part round a lamp; past it, the gloom comes in `GLOOM_STEPS` steps of `GLOOM_REACH` each. */
const LIT = { x: 108, y: 76 };
const GLOOM_STEPS = 3;
const GLOOM_REACH = 0.34;

/** The dark away from the lamps: nothing under them, and up to `light.gloom` of its shade in the corners. */
export function gloomCanvas(room: GloomRoom, light: FloorLight): Canvas {
  const cv = new Canvas(room.w, room.h);
  if (room.lamps.length === 0) return cv;
  const tones: RGBA[] = Array.from({ length: GLOOM_STEPS }, (_, i) => [...light.shade, Math.round((255 * light.gloom * (i + 1)) / GLOOM_STEPS)]);
  for (let y = room.top; y < room.h; y++) {
    for (let x = 0; x < room.w; x++) {
      let d = Infinity;
      for (const l of room.lamps) d = Math.min(d, Math.hypot((x - l.x) / LIT.x, (y - l.y) / LIT.y));
      const q = Math.min(GLOOM_STEPS, Math.ceil((d - 1) / GLOOM_REACH));
      if (q > 0) cv.put(x, y, tones[q - 1]!);
    }
  }
  return cv;
}

/** The dark rim of the screen, in the floor's shade: clear in the middle, where the fight is. */
export function vignetteCanvas(w: number, h: number, shade: RGB, strength = 0.56): Canvas {
  const cv = new Canvas(w, h);
  const md = Math.hypot(w / 2, h / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) / md;
      const q = Math.round((255 * strength * d ** 2.6) / 14) * 14;
      if (q > 0) cv.put(x, y, [...shade, q]);
    }
  }
  return cv;
}

/** Enemy bullets come in two threats, red and cyan, and so does the light they shed on the floor. */
const COLD: ReadonlySet<BulletColor> = new Set<BulletColor>(['cyan', 'ice', 'bizcard', 'steel', 'bubble', 'note', 'foam', 'drop', 'glug']);
export const BULLET_LIGHT = { hot: [255, 84, 72] as RGB, cold: [84, 206, 226] as RGB, mine: [255, 206, 120] as RGB };

export function bulletLight(owner: 'player' | 'enemy', color: BulletColor): RGB {
  return owner === 'player' ? BULLET_LIGHT.mine : COLD.has(color) ? BULLET_LIGHT.cold : BULLET_LIGHT.hot;
}

/**
 * How bright each bullet's light is with `n` of them on screen: a full curtain would add up to a
 * pink floor, with no telling the bullets from it, so the more there are, the less each one sheds.
 */
export function crowdDim(n: number): number {
  return Math.max(0.3, Math.min(1, 40 / Math.max(1, n)));
}

/**
 * How bright a tube is at `t` seconds (0–1). A healthy one, always 1; a faulty one gives a couple
 * of blinks every few seconds, each with its own rhythm (`phase`).
 */
export function tubeLevel(t: number, phase: number, faulty: boolean): number {
  if (!faulty) return 1;
  const k = (t + phase * 7.3) % 7.3;
  if (k < 0.07) return 0.25;
  if (k < 0.16) return 0.9;
  if (k < 0.26) return 0.35;
  if (k < 0.4) return 0.75;
  return 1;
}
