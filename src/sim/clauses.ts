// «Cláusulas» (M14 (j6)): strips of contract the Política de Devoluciones lays across the room. Each is
// marked on the floor for `warn` s while it unrolls; then it applies for `life` s: whoever stands on it
// is hurt (rolling over it, with the roll's i-frames, does nothing). They lie under the furniture and
// bullets fly over them: they close floor, not air.
import type { BossClauseAttack } from '../data/types.ts';
import { BACK_WALL_ROWS, TILE } from './room.ts';
import { canBeHurt, DT, hurtPlayer, isRolling, type Enemy, type World } from './world.ts';

export interface Clause {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Seconds since it was marked; it applies from `warn` to `warn + life`. */
  t: number;
  warn: number;
  life: number;
  /** Across the room (its text runs along it) or down it. */
  down: boolean;
  source: number;
  by: string;
}

/** How far inside its edge the feet have to be (px): its border forgives. */
const EDGE = 4;

/** Whether clause `c` applies now. */
export const applies = (c: Clause): boolean => c.t >= c.warn;

/** Whether the point (x, y) is on clause `c`, its forgiving edge left out. */
export const onClause = (c: Clause, x: number, y: number): boolean => x > c.x + EDGE && x < c.x + c.w - EDGE && y > c.y + EDGE && y < c.y + c.h - EDGE;

/**
 * Lays the strips of `a`: across or down the room (by turns), one over the toaster and the others at
 * least `gap` px of free floor away from each other. Returns how many fitted.
 */
export function layClauses(w: World, en: Enemy, a: BossClauseAttack): number {
  const down = !(en.clauseDown ?? w.rng.chance(0.5));
  en.clauseDown = down;
  const p = w.player;
  const top = BACK_WALL_ROWS * TILE;
  const [from, to, at] = down ? [TILE, w.room.w - TILE, p.x] : [top, w.room.h - TILE, p.y];
  // The room is wider than tall: one strip fewer across.
  const count = down ? a.count : Math.max(1, a.count - 1);
  const place = (v: number): number => Math.max(from, Math.min(to - a.size, v));
  const spots = [place(at - a.size / 2)];
  for (let tries = 0; tries < 60 && spots.length < count; tries++) {
    const v = place(w.rng.range(from, to - a.size));
    if (spots.every((s) => Math.abs(s - v) >= a.size + a.gap)) spots.push(v);
  }
  for (const v of spots) {
    const s = Math.round(v);
    const box = down ? { x: s, y: top, w: a.size, h: w.room.h - TILE - top } : { x: TILE, y: s, w: w.room.w - TILE * 2, h: a.size };
    w.clauses.push({ id: w.nextId++, ...box, t: 0, warn: a.telegraph, life: a.life, down, source: en.id, by: en.def.id });
  }
  w.events.push({ type: 'clauses', boss: en.id, down, count: spots.length, warn: a.telegraph });
  return spots.length;
}

/** The strips go on: into force, then torn up. */
export function updateClauses(w: World): void {
  if (w.clauses.length === 0) return;
  const p = w.player;
  for (const c of w.clauses) {
    const was = applies(c);
    c.t += DT;
    if (applies(c) && !was) w.events.push({ type: 'clauseIn', x: c.x + c.w / 2, y: c.y + c.h / 2 });
  }
  w.clauses = w.clauses.filter((c) => c.t < c.warn + c.life);
  if (isRolling(p) || !canBeHurt(w)) return;
  const c = w.clauses.find((k) => applies(k) && onClause(k, p.x, p.y));
  if (!c) return;
  // Off it, the short way.
  const back = c.down ? (p.x < c.x + c.w / 2 ? -1 : 1) : p.y < c.y + c.h / 2 ? -1 : 1;
  hurtPlayer(w, 1, c.source, c.down ? back : 0, c.down ? 0 : back, { by: 'clausula', how: 'contact' });
}
