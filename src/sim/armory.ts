// Which of the weapons it carries suits the bot now (M14 (v7a)). It reads the weapons' own numbers,
// so a new one is used as soon as it is in src/data/weapons.ts: nothing to add here.
import { weaponProfile, type WeaponProfile } from '../data/describe.ts';
import type { WeaponDef } from '../data/types.ts';
import type { Enemy, WeaponState, World } from './world.ts';

/** What the bot has in front: how far the one it aims at is (px), and how many more stand next to it. */
export interface Scene {
  dist: number;
  crowd: number;
}

/** Half of what an enemy is wide (px), for how many shots of a spread land on it. */
const BODY = 11;
/** Enemies this near the target (px) count as its crowd, and how many of them are worth counting. */
const CROWD_RANGE = 70;
const CROWD_MAX = 3;
/** How much better another weapon has to be for the bot to bother changing. */
const WORTH_IT = 1.2;
/** What an empty weapon is worth of a loaded one: enough less to empty the others first, and to stay and reload once all are. */
const EMPTY = 0.55;

/** A weapon's numbers do not change while its `def` is the same object (src/sim/mods.ts makes a new one). */
const profiles = new WeakMap<WeaponDef, WeaponProfile>();
function profileOf(d: WeaponDef): WeaponProfile {
  let p = profiles.get(d);
  if (!p) profiles.set(d, (p = weaponProfile(d)));
  return p;
}

/** What each enemy beside the target adds to a weapon's damage (1: as much as the target itself). */
function crowdShare(d: WeaponDef): number {
  const b = d.bullets;
  let share = 0;
  if (b?.pop) share += b.pop.mul * 1.2;
  if (b?.arc) share += b.arc.mul * 0.8;
  if (b?.recall || (b?.pierce ?? 0) >= 2) share += 0.4;
  else if (b?.pierce) share += 0.25;
  if (b?.tag) share += 0.15;
  if (d.pressure?.pierce) share += 0.2;
  if (d.lob) share += 0.7;
  if (d.cord || d.swing) share += 0.8;
  if (d.snooze || d.leash) share += 0.4;
  return share;
}

/** Roughly the damage per second weapon `d` would do in scene `s`. */
export function worth(d: WeaponDef, s: Scene): number {
  const p = profileOf(d);
  // Out of reach: next to nothing (a little, so that of two that do not reach the longest wins).
  if (s.dist > p.range + 8) return (0.1 * p.range) / s.dist;
  // Of a spread, the part that the target covers from here; what seeks, or bursts where it lands, does not care.
  const spread = (d.spreadDeg * Math.PI) / 180;
  const hit = d.bullets?.homing || d.lob || d.cord ? 1 : Math.min(1, Math.atan((BODY + d.bulletRadius) / Math.max(12, s.dist)) / Math.max(0.01, spread));
  // The longer it flies, the easier it is to walk away from.
  const late = 1 / (1 + (s.dist / d.bulletSpeed) * (d.bullets?.homing ? 0.3 : 0.6));
  // What grows on the way (the profile counts it half way there).
  const far = d.bullets?.far;
  const grown = far ? (1 + (far.mul - 1) * Math.min(1, s.dist / far.over)) / ((1 + far.mul) / 2) : 1;
  return p.dps * hit * late * grown * (1 + crowdShare(d) * Math.min(CROWD_MAX, s.crowd));
}

/** The scene round the enemy at (x, y). */
export function sceneAt(w: World, x: number, y: number): Scene {
  const p = w.player;
  const beside = (en: Enemy): boolean => en.state !== 'gone' && Math.hypot(en.x - x, en.y - y) < CROWD_RANGE;
  return { dist: Math.hypot(x - p.x, y - p.y), crowd: Math.max(0, w.enemies.filter(beside).length - 1) };
}

const ready = (ws: WeaponState): number => (ws.ammo > 0 && ws.reload <= 0 ? 1 : EMPTY);

/** The slot of the weapon to use: another one only if it is clearly better than the one in hand, or that one is empty. */
export function bestSlot(w: World, s: Scene): number {
  const p = w.player;
  let slot = p.slot;
  let best = worth(p.weapon.def, s) * ready(p.weapon) * WORTH_IT;
  p.arsenal.forEach((ws, i) => {
    const v = i === p.slot ? 0 : worth(ws.def, s) * ready(ws);
    if (v > best) {
      best = v;
      slot = i;
    }
  });
  return slot;
}
