// M14c (a10a): the effects in the new style (docs/ESTILO_ARTE.md, «Los efectos»): muzzle flashes,
// hit stars, dust, explosions, the burst an enemy goes out with and the scorch on the floor. Hard
// bands of the palette's tones, never a soft gradient; each one dies by breaking up into pieces
// (a ragged edge that opens holes), not by fading.
import { Canvas, type RGBA } from '../../src/art/canvas.ts';
import { INK, MATERIALS as M, SHINE } from '../../src/art/paleta.ts';
import { Rng } from '../../src/sim/rng.ts';

const strip = (frames: Canvas[]): Canvas => {
  const out = new Canvas(frames[0]!.w * frames.length, frames[0]!.h);
  frames.forEach((f, i) => out.blit(f, i * f.w, 0));
  return out;
};

/** Smooth value noise on a grid of `cell` px: what makes the edges ragged (the same on every run). */
function noise(seed: string, cell: number): (x: number, y: number) => number {
  const rng = new Rng(seed);
  const N = 32;
  const g = Array.from({ length: N * N }, () => rng.next());
  const at = (x: number, y: number): number => g[(((y % N) + N) % N) * N + (((x % N) + N) % N)]!;
  const s = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell;
    const fy = y / cell;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const u = s(fx - ix);
    const v = s(fy - iy);
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
}

// ---------------------------------------------------------------------------------------------
// Muzzle flashes

export const FLASH_W = 18;
export const FLASH_H = 15;
/** Frames of each kind of flash: the bang and what is left of it. */
export const FLASH_FRAMES = 2;

/** Hot air (every weapon but two) and steam (the irons'): the kinds, in the sheet's order. */
export const FLASH_KINDS = ['fuego', 'vapor'] as const;

/** Muzzle flashes pointing right, the mouth at x = 2: a tongue with two side ones, then its tatters. */
export function makeFlashes(): Canvas {
  const fire: RGBA[] = [SHINE, M.amarillo[0]!, M.amarillo[1]!, M.amarillo[2]!, M.oxido[1]!];
  const steam: RGBA[] = [SHINE, M.vidrio[0]!, M.vidrio[1]!, M.vidrio[2]!, M.vidrio[3]!];
  const cy = (FLASH_H - 1) / 2;
  const frames: Canvas[] = [];
  for (const cols of [fire, steam]) {
    const round = cols === steam;
    for (let f = 0; f < FLASH_FRAMES; f++) {
      const cv = new Canvas(FLASH_W, FLASH_H);
      // Tongues: [angle, length, half width]; the steam is a cloud, the fire a three-pointed star.
      const tongues = round
        ? [[0, 12, 5], [-0.5, 10, 4], [0.5, 10, 4]] as const
        : [[0, 15, 3.4], [-0.75, 9.5, 2.4], [0.75, 9.5, 2.4], [-1.5, 5, 1.6], [1.5, 5, 1.6]] as const;
      const n = noise(`flash-${round}`, 3);
      for (let y = 0; y < FLASH_H; y++) {
        for (let x = 0; x < FLASH_W; x++) {
          let heat = 0;
          for (const [a, len, w] of tongues) {
            const dx = x - 2;
            const dy = y - cy;
            const along = dx * Math.cos(a) + dy * Math.sin(a);
            const across = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
            if (along < -1.5 || along > len) continue;
            const t = Math.max(0, along) / len;
            const half = round ? w * Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.15 + 0.8 * t)))) : w * (1 - t) * (0.55 + 1.2 * Math.min(1, t * 4) * 0.5);
            if (across > half) continue;
            heat = Math.max(heat, (1 - across / (half + 0.4)) * (1 - t * 0.75));
          }
          if (heat <= 0) continue;
          if (f === 0) cv.put(x, y, cols[heat > 0.62 ? 0 : heat > 0.42 ? 1 : heat > 0.24 ? 2 : heat > 0.1 ? 3 : 4]!);
          else if (x > 4 && n(x, y) + heat * 0.35 > 0.62) cv.put(x, y, cols[heat > 0.4 ? 1 : heat > 0.2 ? 2 : 3]!);
        }
      }
      frames.push(cv);
    }
  }
  return strip(frames);
}

// ---------------------------------------------------------------------------------------------
// Hit stars

export const STAR_FRAMES = 4;

/**
 * A hit: a white star with `points` long spikes, that opens into a ring and breaks into its tips.
 * `size` is the side of the frame (17 a hit, 27 a critical one, 11 a wall).
 */
export function makeStar(size: number, points: number, cols: readonly RGBA[]): Canvas {
  const c = (size - 1) / 2;
  const frames: Canvas[] = [];
  for (let f = 0; f < STAR_FRAMES; f++) {
    const cv = new Canvas(size, size);
    const t = f / (STAR_FRAMES - 1);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - c;
        const dy = y - c;
        const d = Math.hypot(dx, dy) / (c + 0.5);
        const a = Math.atan2(dy, dx) + Math.PI / 2;
        // 1 on the axis of a spike, 0 half way between two; every other spike is shorter.
        const k = (a / (Math.PI * 2)) * points * 2;
        const near = Math.abs(k - Math.round(k)) * 2;
        const long = Math.round(k) % 2 === 0 ? 1 : 0.62;
        const reach = long * (1 - near) ** 1.6;
        if (f === 0) {
          const edge = Math.max(0.34, reach * 0.8);
          if (d < edge) cv.put(x, y, cols[d < edge * 0.6 ? 0 : 1]!);
        } else {
          const edge = Math.max(0.42 + 0.12 * t, reach * (0.85 + 0.15 * t));
          const hole = 0.1 + 0.62 * t;
          // The ring left between the spikes opens more at each frame.
          const ring = d > 0.42 + 0.12 * t - 0.16 && near > 0.55;
          if (d >= edge || d < hole || (f === STAR_FRAMES - 1 && (ring || long < 1))) continue;
          cv.put(x, y, cols[Math.min(cols.length - 1, f - 1 + (d < hole + 0.16 ? 1 : 0) + (d > edge - 0.1 ? 1 : 0))]!);
        }
      }
    }
    frames.push(cv);
  }
  return strip(frames);
}

const HIT: readonly RGBA[] = [SHINE, M.amarillo[0]!, M.amarillo[1]!, M.amarillo[2]!, M.oxido[1]!];
export const HIT_SIZE = 17;
export const CRIT_SIZE = 27;
export const WALL_SIZE = 11;
export const makeHitStar = (): Canvas => makeStar(HIT_SIZE, 4, HIT);
export const makeCritStar = (): Canvas => makeStar(CRIT_SIZE, 6, [SHINE, M.amarillo[0]!, M.amarillo[2]!, M.rojo[1]!, M.rojo[2]!]);
export const makeWallStar = (): Canvas => makeStar(WALL_SIZE, 4, [SHINE, M.acero[0]!, M.acero[1]!, M.acero[2]!, M.acero[3]!]);

// ---------------------------------------------------------------------------------------------
// Clouds: dust, explosions and the burst of a broken appliance

interface Blob {
  a: number;
  far: number;
  r: number;
  /** When it starts to go out (0–1). */
  late: number;
}

interface CloudOptions {
  size: number;
  frames: number;
  seed: string;
  blobs: number;
  /** Radius of the whole cloud at the end, and of each ball, in shares of half the frame. */
  spread: number;
  ball: number;
  /** Tones from the hottest to the coldest. */
  cols: readonly RGBA[];
  /** How many tones it cools down from first to last frame. */
  cool: number;
  /** Seen a little from above: it is flatter. */
  flat?: number;
  alpha?: number;
}

/**
 * Balls of smoke thrown out from the centre: each pixel belongs to the nearest one and takes its
 * tone from the light (top left) and from how much it has cooled (the rims first, and later
 * everything). At the end holes open and only scraps are left.
 */
export function makeCloud(o: CloudOptions): Canvas {
  const rng = new Rng(o.seed);
  const c = (o.size - 1) / 2;
  // Big clouds have an outer ring of balls and a looser one inside.
  const outer = o.blobs > 8 ? Math.round(o.blobs * 0.65) : o.blobs;
  const balls: Blob[] = Array.from({ length: o.blobs }, (_, i) => ({
    a: ((i + rng.range(-0.25, 0.25)) / (i < outer ? outer : o.blobs - outer)) * Math.PI * 2,
    far: i < outer ? rng.range(0.8, 1.02) : rng.range(0.3, 0.55),
    r: rng.range(0.75, 1.15),
    late: rng.range(0, 0.2),
  }));
  balls.push({ a: 0, far: 0, r: 1.5, late: 0 });
  // Two sizes of noise, the second one slanted, so the holes do not follow the grid.
  const n1 = noise(`${o.seed}-holes`, Math.max(2, o.size / 13));
  const n2 = noise(`${o.seed}-scraps`, Math.max(1.5, o.size / 22));
  const holes = (x: number, y: number): number => n1(x * 0.8 + y * 0.6, y * 0.8 - x * 0.6) * 0.6 + n2(x * 0.6 - y * 0.8, x * 0.8 + y * 0.6) * 0.4;
  const frames: Canvas[] = [];
  for (let f = 0; f < o.frames; f++) {
    const cv = new Canvas(o.size, o.size);
    const t = f / (o.frames - 1);
    const out = 1 - (1 - t) ** 3;
    const grow = 0.55 + 0.6 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.62);
    for (let y = 0; y < o.size; y++) {
      for (let x = 0; x < o.size; x++) {
        let best = 0;
        let tone = 0;
        for (const b of balls) {
          const R = c * o.ball * b.r * grow * (1 - 0.45 * Math.max(0, t - 0.6 - b.late));
          const d0 = c * o.spread * b.far * (0.25 + 0.75 * out);
          const dx = x - (c + Math.cos(b.a) * d0);
          const dy = (y - (c + Math.sin(b.a) * d0 * (o.flat ?? 1) - t * o.size * 0.05)) / (o.flat ?? 1);
          const q = (dx * dx + dy * dy) / (R * R);
          if (q >= 1) continue;
          const z = Math.sqrt(1 - q);
          if (z * R <= best) continue;
          best = z * R;
          const lit = (-0.5 * dx - 0.65 * dy) / R + 0.58 * z;
          tone = (1 - lit) * 1.9 + (1 - z) * 0.9;
        }
        if (best <= 0) continue;
        const h = holes(x, y);
        if (t > 0.45 && h < 0.2 + (t - 0.45) * 0.85) continue;
        const k = Math.round(tone * Math.min(1, 0.45 + t * 1.5) + o.cool * t + (h - 0.5) * 1.2);
        const q = o.cols[Math.max(0, Math.min(o.cols.length - 1, k))]!;
        cv.put(x, y, [q[0], q[1], q[2], o.alpha ?? 255]);
      }
    }
    frames.push(cv);
  }
  return strip(frames);
}

export const DUST_SIZE = 12;
export const DUST_FRAMES = 6;
/** Dust and smoke: light lilac greys, because the game tints it (steam, burnt toast, frost). */
export const makeDust = (): Canvas =>
  makeCloud({ size: DUST_SIZE, frames: DUST_FRAMES, seed: 'polvo', blobs: 4, spread: 0.5, ball: 0.5, cols: [M.abs[1]!, M.abs[2]!, M.abs[3]!, M.abs[4]!], cool: 2, alpha: 215 });

export const BOOM_SIZE = 112;
export const BOOM_FRAMES = 9;
const FIRE: readonly RGBA[] = [SHINE, M.amarillo[0]!, M.amarillo[1]!, M.amarillo[2]!, M.rojo[1]!, M.rojo[2]!, M.rojo[4]!, M.quemada[2]!, M.quemada[3]!, M.quemada[4]!];
const SPARK: readonly RGBA[] = [SHINE, M.cian[0]!, M.cian[1]!, M.cian[2]!, M.cian[3]!, M.cian[4]!, M.azul[5]!, M.pantalla[4]!, M.pantalla[5]!];
/** A drum going up: a fireball that turns into dark smoke. */
export const makeBoom = (): Canvas => makeCloud({ size: BOOM_SIZE, frames: BOOM_FRAMES, seed: 'explosion', blobs: 15, spread: 0.6, ball: 0.36, cols: FIRE, cool: 6.5 });
export const SHORT_SIZE = 80;
/** A power strip shorting out: the same, blue. */
export const makeShortBoom = (): Canvas => makeCloud({ size: SHORT_SIZE, frames: BOOM_FRAMES, seed: 'cortocircuito', blobs: 13, spread: 0.52, ball: 0.36, cols: SPARK, cool: 6 });

export const BREAK_SIZE = 52;
export const BREAK_FRAMES = 7;
/** An enemy coming apart: a white pop that turns into a ring of dust. */
const POP: readonly RGBA[] = [SHINE, M.amarillo[0]!, M.tostada[1]!, M.abs[3]!, M.abs[4]!, M.abs[5]!, M.abs[6]!];
export const makeBreak = (): Canvas => makeCloud({ size: BREAK_SIZE, frames: BREAK_FRAMES, seed: 'baja', blobs: 12, spread: 0.66, ball: 0.34, cols: POP, cool: 4 });

export const SCORCH_W = 44;
export const SCORCH_H = 22;
/** What a blast leaves on the floor: soot with ragged rays, seen flat. */
export function makeScorch(): Canvas {
  const cv = new Canvas(SCORCH_W, SCORCH_H);
  const n = noise('quemadura', 3);
  const rays = new Rng('rayos');
  const len = Array.from({ length: 14 }, () => rays.range(0.55, 1));
  for (let y = 0; y < SCORCH_H; y++) {
    for (let x = 0; x < SCORCH_W; x++) {
      const dx = (x + 0.5 - SCORCH_W / 2) / (SCORCH_W / 2);
      const dy = (y + 0.5 - SCORCH_H / 2) / (SCORCH_H / 2);
      const d = Math.hypot(dx, dy);
      const k = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * len.length) % len.length;
      const i = Math.floor(k);
      const near = 1 - Math.abs(k - i - 0.5) * 2;
      const edge = 0.5 + (len[i]! - 0.5) * near + (n(x, y) - 0.5) * 0.25;
      if (d > edge) continue;
      cv.put(x, y, [INK[0], INK[1], INK[2], d < edge * 0.5 ? 190 : d < edge * 0.8 ? 140 : 80]);
    }
  }
  return cv;
}
