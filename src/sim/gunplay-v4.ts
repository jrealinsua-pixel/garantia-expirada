// M14 (v4): the last five weapons of the thirty (WeaponDef.swing, snooze, leash and ray;
// BulletBehaviour.cutoff). None of the first four fires a bullet that flies and hits: the swatter swings,
// the alarm clocks wait, the yo-yo stays on its string and the pointer is there at once.
// src/sim/world.ts makes the shots (with everything the items add to them) and hands them over here.
import { isWallAt, type PropInstance } from './room.ts';
import { shredSide } from './enemies.ts';
import {
  arcFrom, catchDisc, damageProp, DT, dummyHurtBox, escalateScale, faqBlocks, gunPivot, isDead, learnHit, markScale, middleOf, openPlan, PLAYER_HURT_Y,
  popBullet, pullTo, seekTarget, slowDown, stickLabel, takenScale, type Bullet, type Dummy, type Enemy, type World,
} from './world.ts';
import { scanScale } from './gunplay.ts';

const away = (t: Enemy | Dummy): boolean => 'state' in t && (isDead(t) || ['gone', 'dying', 'lurk'].includes(t.state));
const everyone = (w: World): (Enemy | Dummy)[] => [...w.enemies, ...w.dummies].filter((t) => !away(t));

/**
 * Shot `b` hurts `t` without having to be where it is: `scale` of its damage, towards `angle`. With
 * `plain`, nothing but the damage and the push (a blast); otherwise, all it does on a hit. Returns the damage.
 */
export function landHit(w: World, b: Bullet, t: Enemy | Dummy, angle: number, born: Bullet[], scale = 1, plain = false): number {
  const en = 'state' in t ? t : null;
  const at = middleOf(t);
  if (!plain && en) {
    // What stops a bullet from the front stops this as well.
    if (shredSide(en, angle) === 'front' || faqBlocks(en, angle)) {
      w.events.push({ type: 'faqBlock', x: at.x, y: at.y, angle });
      return 0;
    }
  }
  const back = en && !plain && shredSide(en, angle) === 'back' && en.def.brain.kind === 'shredder' ? en.def.brain.backMul : 1;
  let damage = b.damage * scale;
  if (en) damage *= en.state === 'roar' ? 0 : takenScale(en) * markScale(en) * back * (plain ? 1 : escalateScale(w, b, en));
  if (b.focus && damage > 0 && !plain) damage *= scanScale(w, b, t.id);
  if (en && b.cutoff && damage > 0) damage = cutOff(w, b, en, damage);
  t.hitT = damage > 0 ? 0.12 : 0.04;
  t.damageTaken += damage;
  if (en) {
    en.lastHit = angle;
    en.vx += Math.cos(angle) * b.knockback * en.def.knockbackScale;
    en.vy += Math.sin(angle) * b.knockback * en.def.knockbackScale;
  } else (t as Dummy).leanV += Math.cos(angle) * b.knockback * 0.06;
  w.events.push({ type: 'hit', x: at.x, y: at.y, angle, damage, target: t.id, ...(b.crit && damage > 0 ? { crit: true } : {}) });
  if (damage <= 0) return 0;
  if (en && b.slow) slowDown(en, b.slow);
  if (plain) return damage;
  if (en) learnHit(w, en, angle);
  if (b.tag) stickLabel(w, b, t);
  if (b.arc) arcFrom(w, b, t);
  if (b.pull) pullTo(w, b.pull, t);
  if (b.owe) openPlan(b, t);
  if (b.pop) popBullet(w, { ...b, x: at.x, y: at.y, dir: angle }, born, t.id);
  return damage;
}

// ————— Raqueta Matamoscas —————

/** A swing under way: the shot it was (its damage and what the items add), `t` s in, and whom it has hit. */
export interface Swing {
  id: number;
  b: Bullet;
  aim: number;
  t: number;
  time: number;
  reach: number;
  /** Radians, the whole arc. */
  arc: number;
  /** Damage of the bullets it sends back. */
  bat: number;
  hits: (number | PropInstance)[];
}

/** Radians each extra bullet per shot opens the swing, and how long a bullet sent back flies (s) and how fast, at least and at most. */
const SWING_WIDER = 0.45;
const BATTED_LIFE = 1.3;
const BATTED_SPEED = [230, 420] as const;

/** The shots of a pull of a weapon that swings are one swing: the first of them, wider for each one more. */
export function startSwing(w: World, shots: readonly Bullet[]): void {
  const b = shots[0];
  const base = w.player.weapon.base;
  const def = w.player.weapon.def.swing;
  if (!b || !def) return;
  // Bigger bullets and more reach are a bigger racket.
  const reach = def.reach * Math.sqrt((b.r / base.bulletRadius) * ((b.speed * b.life) / (base.bulletSpeed * base.bulletLife)));
  const arc = Math.min(Math.PI * 2, (def.arcDeg * Math.PI) / 180 + SWING_WIDER * (shots.length - 1));
  w.swings.push({ id: w.nextId++, b, aim: b.dir, t: 0, time: def.time, reach, arc, bat: def.bat, hits: [] });
}

const inArc = (s: Swing, dx: number, dy: number, size: number): boolean => {
  const d = Math.hypot(dx, dy);
  if (d > s.reach + size) return false;
  if (d < size + 8) return true;
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.aim), Math.cos(Math.atan2(dy, dx) - s.aim)));
  return off <= s.arc / 2 + Math.atan2(size, d);
};

/**
 * Every tick of a swing: whoever is in its arc takes it, once; and every enemy bullet in it goes back
 * the way the toaster aims, its own from now on.
 */
export function updateSwings(w: World): void {
  if (!w.swings.length) return;
  const p = w.player;
  const born: Bullet[] = [];
  for (const s of w.swings) {
    s.t += DT;
    const x = p.x;
    const y = p.y - PLAYER_HURT_Y;
    for (const t of everyone(w)) {
      if (s.hits.includes(t.id)) continue;
      const m = middleOf(t);
      const hb = dummyHurtBox(t);
      if (!inArc(s, m.x - x, m.y - y, Math.min(hb.w, hb.h) / 2)) continue;
      s.hits.push(t.id);
      landHit(w, s.b, t, Math.atan2(m.y - y, m.x - x), born);
    }
    for (const pr of w.room.props.slice()) {
      if (!pr.def.hp || s.hits.includes(pr)) continue;
      if (!inArc(s, pr.box.x + pr.box.w / 2 - x, pr.box.y + pr.box.h / 2 - p.y, pr.box.w / 2)) continue;
      s.hits.push(pr);
      damageProp(w, pr, s.b.damage);
    }
    const points: { x: number; y: number }[] = [];
    w.bullets = w.bullets.map((b) => {
      if (b.owner !== 'enemy' || b.cut || !inArc(s, b.x - x, b.y - y, b.r)) return b;
      points.push({ x: b.x, y: b.y });
      const speed = Math.min(BATTED_SPEED[1], Math.max(BATTED_SPEED[0], Math.abs(b.speed) * 1.6));
      // Where it aims, a little open: ten bullets sent back are not one.
      const dir = s.aim + w.rng.range(-0.12, 0.12);
      return {
        id: w.nextId++, owner: 'player', x: b.x, y: b.y, vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed, r: 4, life: BATTED_LIFE,
        damage: (s.bat * s.b.damage) / p.weapon.base.damage, knockback: 40, color: 'red', age: 0, dir, speed, h: b.h, look: 'batted',
      } satisfies Bullet;
    });
    if (points.length) w.events.push({ type: 'batted', points });
  }
  w.bullets.push(...born);
  w.swings = w.swings.filter((s) => s.t < s.time);
}

// ————— Despertador con Repetición —————

/** An alarm clock waiting to ring: on whoever it hit (`on`), or on the floor at (x, y). */
export interface Clock {
  id: number;
  x: number;
  y: number;
  /** Height over the floor point it is drawn at (px). */
  h: number;
  on?: number;
  dx: number;
  t: number;
  /** Seconds to go, once they have all been told to ring. */
  ring?: number;
  weapon: string;
  /** The shot it was. */
  b: Bullet;
}

/** Seconds from the order to the first ring, and between one clock and the next. */
const RING_DELAY = 0.16;
const RING_GAP = 0.07;

/** The shot stays on `t`, where it hit it. */
export function stickClock(w: World, b: Bullet, t: Enemy | Dummy): void {
  // Here and there over it: one on top of another, five look like one.
  const h = Math.max(4, t.y - b.y + w.rng.range(-7, 7));
  w.clocks.push({ id: w.nextId++, x: t.x, y: t.y, h, on: t.id, dx: (b.x - t.x) * 0.6 + w.rng.range(-8, 8), t: 0, weapon: b.weapon ?? '', b: { ...b } });
  w.events.push({ type: 'clockSet', x: b.x, y: b.y, on: t.id });
}

/** The shot ends without hitting anyone: the clock stands on the floor there (just short of the wall). */
export function dropClock(w: World, b: Bullet): void {
  const v = Math.hypot(b.vx, b.vy) || 1;
  let x = b.x;
  let y = b.y + b.h;
  for (let i = 0; i < 8 && (isWallAt(w.room, x, y) || w.room.props.some((pr) => x > pr.box.x && x < pr.box.x + pr.box.w && y > pr.box.y && y < pr.box.y + pr.box.h)); i++) {
    x -= (b.vx / v) * 3;
    y -= (b.vy / v) * 3;
  }
  w.clocks.push({ id: w.nextId++, x, y, h: 0, dx: 0, t: 0, weapon: b.weapon ?? '', b: { ...b } });
  w.events.push({ type: 'clockSet', x, y });
}

/** Every tick: clocks go where who carries them goes, and when their weapon reloads they all ring, one after another. */
export function updateClocks(w: World): void {
  if (!w.clocks.length) return;
  const left: Clock[] = [];
  let queued = w.clocks.reduce((n, c) => Math.max(n, c.ring ?? 0), 0);
  for (const c of w.clocks) {
    c.t += DT;
    if (c.on !== undefined) {
      const t = [...w.enemies, ...w.dummies].find((o) => o.id === c.on);
      if (t && !away(t)) [c.x, c.y] = [t.x + c.dx, t.y];
      else {
        // Whoever carried it is gone: it stays where it fell.
        delete c.on;
        c.h = 0;
        c.dx = 0;
      }
    }
    const ws = w.player.arsenal.find((o) => o.base.id === c.weapon);
    const snooze = c.b.snooze!;
    if (c.ring === undefined && (!ws || ws.reload > 0 || c.t >= snooze.time)) {
      queued = c.ring = queued > 0 ? queued + RING_GAP : RING_DELAY;
      w.events.push({ type: 'clockRing', x: c.x, y: c.y - c.h });
    }
    if (c.ring === undefined || (c.ring -= DT) > 0) left.push(c);
    else goOff(w, c);
  }
  w.clocks = left;
}

/** A clock goes off: everyone near takes it, whoever carries it first of all. */
function goOff(w: World, c: Clock): void {
  const { radius, mul } = c.b.snooze!;
  const r = radius * Math.sqrt(c.b.r / (w.player.arsenal.find((o) => o.base.id === c.weapon)?.base.bulletRadius ?? c.b.r));
  const y = c.y - c.h;
  for (const t of everyone(w)) {
    const m = middleOf(t);
    const hb = dummyHurtBox(t);
    const size = Math.min(hb.w, hb.h) / 2;
    if (t.id !== c.on && Math.hypot(m.x - c.x, m.y - y) > r + size && Math.hypot(t.x - c.x, t.y - c.y) > r + size) continue;
    landHit(w, c.b, t, t.id === c.on ? c.b.dir : Math.atan2(t.y - c.y, t.x - c.x), [], mul, true);
  }
  for (const pr of w.room.props.slice()) {
    if (pr.def.hp && Math.hypot(pr.box.x + pr.box.w / 2 - c.x, pr.box.y + pr.box.h / 2 - c.y) <= r + pr.box.w / 2) damageProp(w, pr, c.b.damage * mul);
  }
  w.events.push({ type: 'clockBoom', x: c.x, y, radius: r });
}

// ————— Yoyó de Campeonato —————

/** Seconds the yo-yo of a played-back shot stays out, and how much faster it comes back than it goes. */
const PLAYBACK_OUT = 0.55;
const REEL_IN = 1.5;
const CATCH = 10;
/** Radians between yo-yos, with more than one bullet per shot. */
const YOYO_FAN = 0.35;

/** Shot `i` of `n` is a yo-yo, not a bullet. What made this one shot stronger (a roll, a rest, a critical) counts for its first hit. */
export function throwYoyo(w: World, b: Bullet, i: number, n: number, plain: number): void {
  const def = w.player.weapon.def;
  b.leash = {
    reach: b.speed * b.life, every: 1 / (def.fireRate * def.leash!.rate), off: (i - (n - 1) / 2) * YOYO_FAN, plain, next: [],
    ...(b.echo ? { auto: PLAYBACK_OUT } : {}),
  };
  b.life = 60;
  delete b.seek;
  delete b.wave;
}

/**
 * One tick of the yo-yo: while the trigger is held it goes to the point aimed at (no further than its
 * string), over furniture but not into walls, and hits whoever it touches again and again; let go, it
 * comes back to the hand. Returns whether it is still out.
 */
export function flyYoyo(w: World, b: Bullet, born: Bullet[]): boolean {
  const p = w.player;
  const l = b.leash!;
  const hand = gunPivot(p);
  b.age += DT;
  const held = l.auto !== undefined ? b.age < l.auto : !!p.line?.on && p.weapon.base.id === b.weapon && p.weapon.reload <= 0;
  if (!held) b.returning = true;
  // (A played-back one, or with another weapon in hand: no aim but the way it was thrown.)
  const to = l.auto === undefined ? p.line : undefined;
  const aim = to ? Math.atan2(to.y - hand.y, to.x - hand.x) + l.off : b.dir;
  const far = to ? Math.min(l.reach, Math.hypot(to.x - hand.x, to.y - hand.y)) : l.reach;
  const tx = b.returning ? hand.x : hand.x + Math.cos(aim) * far;
  const ty = b.returning ? hand.y : hand.y + Math.sin(aim) * far;
  const d = Math.hypot(tx - b.x, ty - b.y);
  if (b.returning && d < CATCH) {
    catchDisc(w, b);
    return false;
  }
  const speed = b.speed * (b.returning ? REEL_IN : Math.min(1, d / 14));
  const k = Math.min(1, (b.returning ? 22 : 13) * DT);
  b.vx += ((d > 0.01 ? (tx - b.x) / d : 0) * speed - b.vx) * k;
  b.vy += ((d > 0.01 ? (ty - b.y) / d : 0) * speed - b.vy) * k;
  const open = (x: number, y: number): boolean => b.returning || !isWallAt(w.room, x, y + b.h);
  if (open(b.x + b.vx * DT, b.y)) b.x += b.vx * DT;
  else b.vx = 0;
  if (open(b.x, b.y + b.vy * DT)) b.y += b.vy * DT;
  else b.vy = 0;
  // Never further than the string lets it, however fast the toaster runs the other way.
  const out = Math.hypot(b.x - hand.x, b.y - hand.y);
  if (!b.returning && out > l.reach) {
    b.x = hand.x + ((b.x - hand.x) * l.reach) / out;
    b.y = hand.y + ((b.y - hand.y) * l.reach) / out;
  }
  l.next = l.next.filter((h) => h.at > b.age);
  const due = (who: number | PropInstance): boolean => !l.next.some((h) => h.who === who);
  for (const t of everyone(w)) {
    const hb = dummyHurtBox(t);
    if (!due(t.id) || b.x + b.r < hb.x || b.x - b.r > hb.x + hb.w || b.y + b.r < hb.y || b.y - b.r > hb.y + hb.h) continue;
    l.next.push({ who: t.id, at: b.age + l.every });
    landHit(w, b, t, Math.atan2(t.y - p.y, t.x - p.x), born);
    b.damage = l.plain;
    delete b.crit;
  }
  for (const pr of w.room.props.slice()) {
    if (!pr.def.hp || !due(pr) || b.x < pr.box.x - b.r || b.x > pr.box.x + pr.box.w + b.r || b.y + b.h < pr.box.y - b.r || b.y > pr.box.y + pr.box.h + b.r) continue;
    l.next.push({ who: pr, at: b.age + l.every });
    damageProp(w, pr, b.damage);
  }
  // It knocks down what can be shot down, and the powder of an item puts out what it can.
  for (const o of w.bullets) {
    if (o.owner !== 'enemy' || o.cut || (!o.shootable && !b.quench) || Math.hypot(o.x - b.x, o.y - b.y) >= o.r + b.r + 1) continue;
    if (!o.shootable) b.quench!--;
    o.cut = true;
    w.events.push({ type: 'bulletCut', x: o.x, y: o.y, color: o.color });
  }
  return true;
}

// ————— Puntero Láser de Reunión —————

/** How far off its aim a beam goes to find who it seeks, with an item that makes bullets seek (radians). */
const RAY_SEEK = 0.24;

/** The shot is a beam: all of its flight in the next tick. */
export function fireRay(w: World, b: Bullet): void {
  const to = b.seek ? seekTarget(w, b) : null;
  if (to) {
    const want = Math.atan2(to.y - b.y, to.x - b.x);
    const off = Math.atan2(Math.sin(want - b.dir), Math.cos(want - b.dir));
    if (Math.abs(off) <= RAY_SEEK) b.dir = want;
  }
  b.speed *= b.life / DT;
  b.life = DT * 1.5;
  b.vx = Math.cos(b.dir) * b.speed;
  b.vy = Math.sin(b.dir) * b.speed;
  b.ray = [];
  delete b.seek;
  delete b.wave;
}

/** Px a beam moves between one look at what it touches and the next. */
export const RAY_STEP = 4;

/** The beam has got where it was going: it is seen whole, corner by corner. */
export function showRay(w: World, b: Bullet, stopped: boolean): void {
  const points = [...b.ray!, { x: b.x, y: b.y }];
  b.ray = [];
  w.events.push({ type: 'ray', points, stopped, ...(b.echo ? { echo: true } : {}) });
}

// ————— Hucha de Cerdito (M14 (p5)) —————

/** Every weapon that saves, in the hand or not, earns `rate` of what it has left each second: the fuller, the faster. Empty, nothing. */
export function earnInterest(w: World): void {
  const p = w.player;
  for (const ws of p.arsenal) {
    const save = ws.def.interest;
    if (!save || ws.reload > 0 || ws.ammo <= 0 || ws.ammo >= ws.def.magazine) {
      delete ws.earned;
      continue;
    }
    ws.earned = (ws.earned ?? 0) + save.rate * ws.ammo * DT;
    if (ws.earned < 1) continue;
    ws.earned -= 1;
    ws.ammo++;
    if (ws === p.weapon) w.events.push({ type: 'interest', x: p.x, y: p.y - PLAYER_HURT_Y, ammo: ws.ammo });
  }
}

// ————— Teléfono de Góndola —————

/** The damage of a hit of `damage` on `en` by a shot that hangs up: whoever would be left with next to nothing, falls; a boss only takes more. */
export function cutOff(w: World, b: Bullet, en: Enemy, damage: number): number {
  const c = b.cutoff!;
  const hp = en.def.hp;
  if (en.def.boss) return hp - en.damageTaken < hp * c.below ? damage * c.boss : damage;
  const left = hp - en.damageTaken - damage;
  if (left <= 0 || left >= hp * c.below) return damage;
  const m = middleOf(en);
  w.events.push({ type: 'hungUp', x: m.x, y: m.y, target: en.id });
  return damage + left + 1e-6;
}
