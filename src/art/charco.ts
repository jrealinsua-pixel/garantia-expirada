// M14c (a10c): the shape of a puddle of water on the floor, worked out pixel by pixel as runs of one
// row each, so the game can lay it with rectangles. Pure: the same puddle always looks the same.

/** dark: the far lip, in the shade · light: the near lip, where the light catches · water · deep · shine. */
export type PuddlePart = 'dark' | 'light' | 'water' | 'deep' | 'shine';
export interface PuddleRun { x: number; y: number; w: number; part: PuddlePart }
export interface PuddleShape { x: number; y: number; rx: number; ry: number }

/** The runs of puddle `p`; nothing where `blocked` (walls). Never outside the ellipse that gets wet. */
export function puddleRuns(p: PuddleShape, blocked: (x: number, y: number) => boolean): PuddleRun[] {
  const out: PuddleRun[] = [];
  // Where it lies decides its lobes: two puddles side by side are not the same stamp.
  const s = (Math.round(p.x) * 0.37 + Math.round(p.y) * 0.73) % 6.28;
  const depth = (x: number, y: number): number => {
    const u = (x + 0.5 - p.x) / p.rx;
    const v = (y + 0.5 - p.y) / p.ry;
    const t = Math.atan2(v, u);
    return Math.hypot(u, v) + 0.05 * (1 + Math.cos(t * 3 + s)) + 0.03 * (1 + Math.cos(t * 5 - s * 2)) + 0.015 * (1 + Math.cos(t * 9 + s * 3));
  };
  const wet = (x: number, y: number): boolean => depth(x, y) <= 1 && !blocked(x + 0.5, y + 0.5);
  const partAt = (x: number, y: number): PuddlePart | null => {
    if (!wet(x, y)) return null;
    if (!wet(x, y - 1) || (!wet(x - 1, y) && y < p.y)) return 'dark';
    if (!wet(x, y + 1) || (!wet(x + 1, y) && y > p.y)) return 'light';
    const u = (x + 0.5 - p.x) / p.rx;
    const v = (y + 0.5 - p.y) / p.ry;
    // The lamp overhead, stretched along the water, and a shorter echo under it.
    if (Math.abs(v + 0.42 + u * 0.12) < 0.5 / p.ry && u > -0.5 && u < 0.08) return 'shine';
    if (Math.abs(v + 0.18 + u * 0.12) < 0.5 / p.ry && u > -0.58 && u < -0.36) return 'shine';
    if (Math.abs(v - 0.46) < 0.5 / p.ry && u > 0.2 && u < 0.46) return 'shine';
    return depth(x, y) < 0.72 ? 'deep' : 'water';
  };
  for (let y = Math.floor(p.y - p.ry); y <= p.y + p.ry; y++) {
    let run: PuddleRun | null = null;
    for (let x = Math.floor(p.x - p.rx); x <= p.x + p.rx + 1; x++) {
      const part = partAt(x, y);
      if (run && part === run.part) {
        run.w++;
        continue;
      }
      run = part ? { x, y, w: 1, part } : null;
      if (run) out.push(run);
    }
  }
  return out;
}
