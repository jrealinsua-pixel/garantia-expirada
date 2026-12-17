// A little help for aiming with a stick (M14d (c2)): the aim leans towards whoever is almost in line.
// It never turns round to look for anyone, and a wall in between is a wall. Pure (no Phaser).

/** Full help within this angle of a target, none from the second one on (radians). */
const FULL = (6 * Math.PI) / 180;
const NONE = (16 * Math.PI) / 180;
/** Farther than this nobody is helped (px). */
const REACH = 260;

export interface Target {
  x: number;
  y: number;
}

const turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Where a stick pointing at `angle` from (x, y) aims: on the target nearest to that line, if one is
 * near enough to it; leaning towards it in between; and straight on, `far` px away, with nobody there.
 */
export function assistAim(x: number, y: number, angle: number, targets: readonly Target[], far = 60): Target {
  let best: { off: number; d: number } | null = null;
  for (const t of targets) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < 1 || d > REACH) continue;
    const off = turn(angle, Math.atan2(t.y - y, t.x - x));
    if (Math.abs(off) < NONE && (!best || Math.abs(off) < Math.abs(best.off))) best = { off, d };
  }
  if (!best) return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far };
  const k = Math.max(0, Math.min(1, (NONE - Math.abs(best.off)) / (NONE - FULL)));
  const a = angle + best.off * k;
  // As far as the target: the gun is beside the body, so aiming nearer or farther would miss it.
  return { x: x + Math.cos(a) * best.d, y: y + Math.sin(a) * best.d };
}

/** The part of a room this needs (src/sim/room.ts): its tiles, 1 for a wall. */
interface Walls {
  cols: number;
  tiles: ArrayLike<number>;
}

/** Whether no wall stands between two points (furniture does not count: it can be fired over the top of, or broken). */
export function inSight(room: Walls, tile: number, a: Target, b: Target): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (tile / 2)));
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n;
    const y = a.y + ((b.y - a.y) * i) / n;
    if (room.tiles[Math.floor(y / tile) * room.cols + Math.floor(x / tile)] === 1) return false;
  }
  return true;
}
