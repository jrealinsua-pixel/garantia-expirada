// M14 (v7b): the Altavoz Inteligente. It hears the toaster's shots, goes to where they were fired
// from and turns its volume up with each one; full, it answers with its waves. Its numbers are in
// its data (ListenerBrain in src/data/types.ts).
import { PATTERNS } from '../data/patterns.ts';
import type { ListenerBrain } from '../data/types.ts';
import { approach, enter, muzzleHeight, wayTo } from './enemies.ts';
import { patternDuration } from './patterns.ts';
import { DT, firePattern, isDead, slide, type Enemy, type World } from './world.ts';

/** How fast it changes speed and shakes off a push (px/s²). */
const GRIP = 900;
/** Close enough to where the shot came from: nobody here (px). */
const ARRIVED = 8;

/** Lights of its ring that are on: 0 (it has heard nothing) to `levels` (about to answer). */
export function volumeMark(en: Enemy): number {
  const levels = en.def.anim?.volume?.levels ?? 1;
  const v = en.volume ?? 0;
  return v <= 0 ? 0 : Math.min(levels, 1 + Math.floor(v * levels));
}

/** Answering: from the moment it is full until it has had a rest. It does not listen meanwhile, like everyone who answers. */
const answering = (en: Enemy): boolean => en.state === 'warn' || en.state === 'fire' || en.state === 'brake';

/**
 * This tick's shot, if there was one, reaches every speaker in the room (even a slowed one, which
 * skips ticks in updateEnemies).
 */
export function listen(w: World): void {
  if (!w.events.some((e) => e.type === 'shot')) return;
  for (const en of w.enemies) {
    const b = en.def.brain;
    if (b.kind !== 'listener' || isDead(en) || answering(en)) continue;
    const was = volumeMark(en);
    en.volume = Math.min(1, (en.volume ?? 0) + Math.min(en.quietT ?? b.gap, b.gap) / b.fill);
    en.quietT = 0;
    en.heardAt = { x: w.player.x, y: w.player.y };
    const mark = volumeMark(en);
    if (mark > was) w.events.push({ type: 'speakerUp', x: en.x, y: en.y - b.muzzleY, mark, source: en.id });
  }
}

export function updateListener(w: World, en: Enemy, b: ListenerBrain): void {
  const p = w.player;
  en.t += DT;
  let goX = 0;
  let goY = 0;
  switch (en.state) {
    case 'walk': {
      en.quietT = (en.quietT ?? 0) + DT;
      const v = en.volume ?? 0;
      if (v >= 1 && !w.over) {
        enter(en, 'warn', b.telegraph);
        delete en.heardAt;
        delete en.dest;
        w.events.push({ type: 'speakerAnswer', x: en.x, y: en.y - b.muzzleY, n: en.answers ?? 0, source: en.id });
        w.events.push({ type: 'telegraph', x: en.x, y: en.y - b.muzzleY, time: b.telegraph, aim: 0, aimed: false, color: 'cyan', source: en.id });
        en.answers = (en.answers ?? 0) + 1;
        break;
      }
      if (en.quietT > b.quiet) en.volume = Math.max(0, v - DT / b.drain);
      // Nobody says anything: it comes to see.
      if (en.quietT >= b.bored && !w.over) {
        en.quietT = b.quiet;
        en.heardAt = { x: p.x, y: p.y };
        w.events.push({ type: 'speakerBored', x: en.x, y: en.y - b.muzzleY, source: en.id });
      }
      if (en.heardAt) {
        const left = Math.hypot(en.heardAt.x - en.x, en.heardAt.y - en.y);
        if (left < ARRIVED) {
          delete en.heardAt;
          delete en.dest;
        } else {
          const to = wayTo(w, en, en.heardAt);
          const d = Math.hypot(to.x - en.x, to.y - en.y) || 1;
          const sp = b.speed[0] + (b.speed[1] - b.speed[0]) * v;
          goX = ((to.x - en.x) / d) * sp;
          goY = ((to.y - en.y) / d) * sp;
        }
      }
      const look = en.heardAt ? en.heardAt.x - en.x : p.x - en.x;
      if (Math.abs(look) > 2) en.facing = look > 0 ? 1 : -1;
      break;
    }
    case 'warn':
      if (en.t >= en.until) {
        const def = PATTERNS[b.pattern];
        if (!def) throw new Error(`Unknown pattern ${b.pattern}`);
        const mh = muzzleHeight(w, en, b.muzzleY);
        firePattern(w, def, en.x, en.y - mh, Math.atan2(p.y - en.y, p.x - en.x), { telegraph: 0, source: en.id, by: en.def.id, height: mh });
        // (Its mouth stays open a moment after the last wave.)
        enter(en, 'fire', patternDuration(def) + 0.2);
      }
      break;
    case 'fire':
      if (en.t >= en.until) {
        en.volume = 0;
        enter(en, 'brake', b.recover);
      }
      break;
    default:
      if (en.t >= en.until || en.state !== 'brake') {
        en.quietT = 0;
        enter(en, 'walk', Infinity);
      }
  }
  approach(en, goX, goY, GRIP);
  if (en.vx !== 0 || en.vy !== 0) {
    const ox = en.x;
    const oy = en.y;
    slide(w, en, en.def.footRadius, en.vx * DT, en.vy * DT);
    en.moved += Math.hypot(en.x - ox, en.y - oy);
  }
}
