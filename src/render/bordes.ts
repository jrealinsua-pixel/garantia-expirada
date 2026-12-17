// M14f (f1): what is going on off the screen. A room is bigger than the picture, and an enemy winding
// up its shot out of sight was a hit nobody could have seen coming: a small arrow on the edge of the
// screen points at it, red and beating. When few are left, the ones out of sight get a quiet yellow
// one, so nobody has to go round the room looking for the last one. Pure but for drawEdges.
import type { Box } from './hud.ts';

/** What this needs to know of an enemy. */
export interface EdgeEnemy {
  x: number;
  y: number;
  state: string;
  /** Middle of its body, up from its feet. */
  mid: number;
}

export interface EdgeMark {
  /** Middle of the arrow, on the screen. */
  x: number;
  y: number;
  /** Where it points, in eighths of a turn: 0 right, 2 down, 4 left, 6 up. */
  dir: number;
  /** About to attack. */
  hot: boolean;
}

/** With this many enemies left or fewer, the ones out of sight are always pointed at. */
export const EDGE_FEW = 3;
/** Px from the edge of the screen to the middle of an arrow. */
export const EDGE_INSET = 10;
/** An enemy whose middle is less than this far out is still half in the picture: no arrow. */
const EDGE_OUT = 4;
/** Arrows nearer than this to each other become one. */
const EDGE_MERGE = 12;

const HOT = new Set(['warn', 'charge', 'fire']);
/** Not there, not anybody yet, or not any more. */
const UNSEEN = new Set(['gone', 'lurk', 'dying']);

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * The arrows for the enemies out of `view` (the part of the room on the screen, in room pixels),
 * clear of `avoid` (the HUD's corners, in screen pixels).
 */
export function edgeMarks(enemies: readonly EdgeEnemy[], view: Box, avoid: readonly Box[] = []): EdgeMark[] {
  const there = enemies.filter((e) => !UNSEEN.has(e.state));
  const few = there.length <= EDGE_FEW;
  const out: EdgeMark[] = [];
  // The ones about to attack first: where two arrows meet, theirs stays.
  for (const hot of [true, false]) {
    if (!hot && !few) continue;
    for (const e of there) {
      if (HOT.has(e.state) !== hot) continue;
      const sx = e.x - view.x;
      const sy = e.y - e.mid - view.y;
      const dx = sx < -EDGE_OUT ? -1 : sx > view.w + EDGE_OUT ? 1 : 0;
      const dy = sy < -EDGE_OUT ? -1 : sy > view.h + EDGE_OUT ? 1 : 0;
      if (!dx && !dy) continue;
      let x = clamp(Math.round(sx), EDGE_INSET, view.w - EDGE_INSET);
      let y = clamp(Math.round(sy), EDGE_INSET, view.h - EDGE_INSET);
      for (const b of avoid) {
        const m = 6;
        if (b.w <= 0 || x <= b.x - m || x >= b.x + b.w + m || y <= b.y - m || y >= b.y + b.h + m) continue;
        // Out of there the shorter way.
        const toX = b.x + b.w / 2 < view.w / 2 ? b.x + b.w + m : b.x - m;
        const toY = b.y + b.h / 2 < view.h / 2 ? b.y + b.h + m : b.y - m;
        if (Math.abs(toY - y) < Math.abs(toX - x)) y = toY;
        else x = toX;
      }
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < EDGE_MERGE)) continue;
      out.push({ x, y, dir: (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8, hot });
    }
  }
  return out;
}

/** Pixels of the arrow in direction `dir`, from its middle; `r` px from there to its tip. */
export function arrowPixels(dir: number, r = 3): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const turns = Math.floor(dir / 2);
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      // Pointing right, or down and right (half a square); the other six are these turned.
      if (dir % 2 ? i + j < 0 : i + r > 2 * (r - Math.abs(j))) continue;
      let [x, y] = [i, j];
      for (let k = 0; k < turns; k++) [x, y] = [-y || 0, x];
      out.push({ x, y });
    }
  }
  return out;
}

/** What this needs of Phaser's Graphics. */
interface Pen {
  clear(): Pen;
  fillStyle(color: number, alpha?: number): Pen;
  fillRect(x: number, y: number, w: number, h: number): Pen;
}

const INK = 0x0e0c16;
const RED = 0xe0453b;
const RED_LIGHT = 0xffd2c4;
const GOLD = 0xd9a52a;

/** Draws the arrows; `t` in seconds, for the beat of the red ones (they lean towards where they point). */
export function drawEdges(g: Pen, marks: readonly EdgeMark[], t: number): void {
  g.clear();
  const beat = Math.floor(t * 8) % 2;
  for (const m of marks) {
    const px = arrowPixels(m.dir, m.hot ? 4 : 3);
    const a = (m.dir * Math.PI) / 4;
    const push = m.hot ? beat * 2 : 0;
    const x = m.x + Math.round(Math.cos(a) * push);
    const y = m.y + Math.round(Math.sin(a) * push);
    g.fillStyle(INK, m.hot ? 1 : 0.8);
    for (const p of px) g.fillRect(x + p.x - 1, y + p.y - 1, 3, 3);
    g.fillStyle(m.hot ? (beat ? RED_LIGHT : RED) : GOLD, m.hot ? 1 : 0.9);
    for (const p of px) g.fillRect(x + p.x, y + p.y, 1, 1);
  }
}
