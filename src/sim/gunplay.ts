// M14 (v3): what the five newest weapons do (WeaponDef.cord, fetch and reels; BulletBehaviour.focus
// and far). src/sim/world.ts fires the bullets and calls in here at each step of their life.
import type { ReelPrize, WeaponDef } from '../data/types.ts';
import { shredSide } from './enemies.ts';
import { isWallAt } from './room.ts';
import type { Rect } from './vec.ts';
import { damageProp, DT, dummyHurtBox, faqBlocks, isDead, markScale, openPlan, slowDown, stickLabel, takenScale, type Bullet, type World } from './world.ts';

/** Where bullet `i` of `n` goes in a fan of `fanDeg` between neighbours (radians; 360: shared out all round). */
export function fanAngle(i: number, n: number, fanDeg: number): number {
  if (fanDeg >= 360) return (2 * Math.PI * i) / n;
  return ((i - (n - 1) / 2) * fanDeg * Math.PI) / 180;
}

// ————— Tendedero Extensible —————

/** Peg `i` of the pull opens out to its place in the fan. */
export function fanPeg(b: Bullet, def: WeaponDef, i: number): void {
  b.dir += fanAngle(i, def.pellets, def.cord!.fanDeg);
  b.vx = Math.cos(b.dir) * b.speed;
  b.vy = Math.sin(b.dir) * b.speed;
}

/** A line from each peg of the pull to the next; whoever one of them hits, the others of the pull spare. */
export function tiePegs(pegs: readonly Bullet[], mul: number): void {
  const hits: NonNullable<Bullet['cord']>['hits'] = [];
  for (let i = 0; i + 1 < pegs.length; i++) {
    pegs[i]!.cord = { to: pegs[i + 1]!.id, mul, hits };
    pegs[i]!.tied = pegs[i + 1]!.tied = true;
  }
}

/** Whether the segment from (ax, ay) to (bx, by) touches `r`; where along it (0–1), or null. */
export function crosses(ax: number, ay: number, bx: number, by: number, r: Rect): number | null {
  let t0 = 0;
  let t1 = 1;
  for (const [p, d, lo, hi] of [[ax, bx - ax, r.x, r.x + r.w], [ay, by - ay, r.y, r.y + r.h]] as const) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return null;
      continue;
    }
    const [a, b] = d > 0 ? [(lo - p) / d, (hi - p) / d] : [(hi - p) / d, (lo - p) / d];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return (t0 + t1) / 2;
}

/**
 * Every tick: each line still up hurts whoever it runs into, once a pull. Without its two pegs it comes
 * down, and the one left is a bullet like any other. What stops a bullet from the front (a shredder's
 * mouth, the assistant's shield) tears the line.
 */
export function sweepCords(w: World): void {
  if (!w.bullets.some((b) => b.tied)) return;
  const byId = new Map(w.bullets.map((b) => [b.id, b]));
  for (const b of w.bullets) {
    const cord = b.cord;
    if (!cord) continue;
    const to = byId.get(cord.to);
    if (!to) {
      delete b.cord;
      continue;
    }
    for (const t of [...w.enemies, ...w.dummies]) {
      const en = 'state' in t ? t : null;
      if (cord.hits.includes(t.id) || (en && (isDead(en) || ['gone', 'dying', 'lurk'].includes(en.state)))) continue;
      const hb = dummyHurtBox(t);
      const at = crosses(b.x, b.y, to.x, to.y, { x: hb.x - b.r, y: hb.y - b.r, w: hb.w + 2 * b.r, h: hb.h + 2 * b.r });
      if (at === null) continue;
      const angle = b.dir + Math.atan2(Math.sin(to.dir - b.dir), Math.cos(to.dir - b.dir)) / 2;
      if (en && (shredSide(en, angle) === 'front' || faqBlocks(en, angle))) {
        w.events.push({ type: 'faqBlock', x: b.x + (to.x - b.x) * at, y: b.y + (to.y - b.y) * at, angle });
        delete b.cord;
        break;
      }
      cord.hits.push(t.id);
      const damage = en ? (en.state === 'roar' ? 0 : b.damage * cord.mul * takenScale(en) * markScale(en)) : b.damage * cord.mul;
      t.hitT = damage > 0 ? 0.12 : 0.04;
      t.damageTaken += damage;
      if (en) {
        en.lastHit = angle;
        en.vx += Math.cos(angle) * b.knockback * en.def.knockbackScale;
        en.vy += Math.sin(angle) * b.knockback * en.def.knockbackScale;
      }
      w.events.push({ type: 'hit', x: b.x + (to.x - b.x) * at, y: b.y + (to.y - b.y) * at, angle, damage, target: t.id });
      if (damage <= 0) continue;
      // What an item makes the pegs do on a hit, the line does too.
      if (en && b.slow) slowDown(en, b.slow);
      if (b.tag) stickLabel(w, b, t);
      if (b.owe) openPlan(b, t);
    }
    // Furniture that breaks is swept as well (each piece once).
    for (const pr of w.room.props.slice()) {
      if (!pr.def.hp || cord.hits.includes(pr)) continue;
      const up = { x: pr.box.x, y: pr.box.y - b.h, w: pr.box.w, h: pr.box.h };
      if (crosses(b.x, b.y, to.x, to.y, up) === null) continue;
      cord.hits.push(pr);
      damageProp(w, pr, b.damage * cord.mul);
    }
  }
  const held = new Set(w.bullets.flatMap((b) => (b.cord ? [b.id, b.cord.to] : [])));
  for (const b of w.bullets) if (b.tied && !held.has(b.id)) delete b.tied;
}

// ————— Lector de Códigos —————

/** The hit `b` has just landed on `target`: one more in a row (dearer), or the first on somebody else. */
export function scanScale(w: World, b: Bullet, target: number): number {
  const f = b.focus!;
  const p = w.player;
  const n = p.scan?.target === target ? Math.min(f.max, p.scan.n + 1) : 0;
  p.scan = { target, n, t: f.time };
  w.events.push({ type: 'price', x: b.x, y: b.y, target, n, full: n === f.max });
  return 1 + f.step * n;
}

// ————— Tubo Neumático —————

const farScale = (b: Bullet): number => 1 + (b.far!.mul - 1) * Math.min(1, (b.flown ?? 0) / b.far!.over);

/** One more step of the way: whatever else has multiplied its damage stays multiplied. */
export function growFar(b: Bullet, dt: number): void {
  const was = farScale(b);
  b.flown = (b.flown ?? 0) + Math.abs(b.speed) * dt;
  b.damage *= farScale(b) / was;
}

// ————— Dardos de Ventosa —————

/**
 * The dart ends here: it falls a little short of what it hit, to one side or the other (so that several
 * on the same one do not pile up), or on the last bit of floor there is.
 */
export function dropDart(w: World, b: Bullet): void {
  const short = w.rng.range(4, 28);
  const side = w.rng.range(-20, 20);
  let x = b.x - Math.cos(b.dir) * short - Math.sin(b.dir) * side;
  let y = b.y + b.h - Math.sin(b.dir) * short + Math.cos(b.dir) * side;
  const back = Math.hypot(b.vx, b.vy) || 1;
  const blocked = (): boolean => isWallAt(w.room, x, y) || w.room.props.some((pr) => x > pr.box.x && x < pr.box.x + pr.box.w && y > pr.box.y && y < pr.box.y + pr.box.h);
  if (blocked()) [x, y] = [b.x, b.y + b.h];
  for (let i = 0; i < 12 && blocked(); i++) {
    x -= (b.vx / back) * 3;
    y -= (b.vy / back) * 3;
  }
  w.darts.push({ id: w.nextId++, x, y, t: 0, life: b.fetch!.time, weapon: b.weapon ?? '', dir: b.dir });
  w.events.push({ type: 'dartDown', x, y });
}

/** Every tick: the darts on the floor wait, and the ones the player walks over go back to their weapon. */
export function updateDarts(w: World): void {
  const p = w.player;
  if (p.scan && (p.scan.t -= DT) <= 0) delete p.scan;
  if (!w.darts.length) return;
  w.darts = w.darts.filter((d) => {
    d.t += DT;
    if (d.t >= d.life) return false;
    const ws = p.arsenal.find((o) => o.base.id === d.weapon);
    const fetch = ws?.def.fetch;
    // (Not the moment it lands: the one fired point-blank would never touch the floor.)
    if (!ws || !fetch || w.over || d.t < 0.12 || Math.hypot(d.x - p.x, d.y - p.y) > fetch.reach) return true;
    const reloading = ws.reload > 0;
    if (reloading) ws.reload = Math.max(1e-6, ws.reload - ws.def.reloadTime / ws.def.magazine);
    else if (ws.ammo < ws.def.magazine) ws.ammo++;
    else return true;
    w.events.push({ type: 'dartUp', x: d.x, y: d.y, reloading });
    return false;
  });
}

// ————— Tragaperras de Bar —————

/** The prize a roll of `r` (0–1) stops at. */
export function spinReels(reels: readonly ReelPrize[], r: number): ReelPrize {
  let left = r * reels.reduce((n, p) => n + p.weight, 0);
  for (const p of reels) if ((left -= p.weight) < 0) return p;
  return reels[reels.length - 1]!;
}

/** One coin of the prize. */
export function payOut(b: Bullet, prize: ReelPrize): void {
  b.prize = prize.id;
  b.damage *= prize.mul;
  if (prize.size) b.r *= prize.size;
  if (prize.pierce) b.pierce = (b.pierce ?? 0) + prize.pierce;
}
