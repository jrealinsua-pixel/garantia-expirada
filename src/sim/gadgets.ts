// What the toaster carries around it that is neither its weapon nor its numbers (M14 (v6)): the dead
// satellite that goes round it, the delivery drone that flies over it, the camping gas of whoever falls,
// the fault light and the non-slip feet. Pure; src/sim/world.ts calls it.
// Data: the perks `orbit`, `drone`, `gas`, `fault` and `plant` in src/data/items.ts.
import type { ActiveItemDef, PassiveItemDef, WeaponDef } from '../data/types.ts';
import { SELL_PRICES } from '../data/shop.ts';
import { clearLine } from './nav.ts';
import { normalize } from './vec.ts';
import {
  DT, dummyHurtBox, HAND_HEIGHT, isDead, PLAYER_HURT_Y, playerPerks, shotScale, takenScale,
  type Dummy, type Enemy, type Player, type World,
} from './world.ts';

/** How far from the toaster the satellite goes round (px; flattened, as everything seen from above), how fast (rad/s) and its size. */
const ORBIT_RADIUS = 33;
const ORBIT_FLAT = 0.75;
const ORBIT_TURN = 3.4;
const ORBIT_BODY = 6;

/** Where the drone hovers: behind the shoulder, at the height of its head; how far it sees and how its parcels fly. */
export const DRONE_HEIGHT = 40;
const DRONE_SIDE = 27;
const DRONE_SIGHT = 190;
const PARCEL_SPEED = 230;
const PARCEL_LIFE = 1.2;
const PARCEL_RADIUS = 3;

/** Camping gas: seconds from the fall to the bang (it is seen coming, and chains go one by one). */
export const GAS_FUSE = 0.18;

const out = (en: Enemy): boolean => isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar';

const middle = (o: Enemy | Dummy): { x: number; y: number } => {
  const hb = dummyHurtBox(o);
  return { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
};

/** The satellite's place round the toaster. */
export function orbitAt(p: Player): { x: number; y: number } {
  const a = p.orbit?.a ?? 0;
  return { x: p.x + Math.cos(a) * ORBIT_RADIUS, y: p.y - PLAYER_HURT_Y + Math.sin(a) * ORBIT_RADIUS * ORBIT_FLAT };
}

/** Satélite Fuera de Servicio: round and round; the enemy bullet it meets stops on it, and then it needs a moment. */
function updateOrbit(w: World): void {
  const p = w.player;
  const def = playerPerks(p).orbit;
  if (def.rest <= 0) {
    delete p.orbit;
    return;
  }
  const o = (p.orbit ??= { a: 0, rest: 0 });
  o.a = (o.a + ORBIT_TURN * DT) % (2 * Math.PI);
  if (o.rest > 0) {
    o.rest = Math.max(0, o.rest - DT);
    return;
  }
  const at = orbitAt(p);
  for (const b of w.bullets) {
    if (b.owner !== 'enemy' || b.cut || Math.hypot(b.x - at.x, b.y - at.y) >= ORBIT_BODY + b.r) continue;
    b.cut = true;
    o.rest = def.rest;
    w.events.push({ type: 'bulletCut', x: b.x, y: b.y, color: b.color }, { type: 'orbitHit', x: at.x, y: at.y });
    return;
  }
}

/** Dron de Reparto: it follows the toaster and drops a parcel on the nearest enemy it can see, whoever the toaster aims at. */
function updateDrone(w: World): void {
  const p = w.player;
  const def = playerPerks(p).drone;
  if (def.every <= 0) {
    delete p.drone;
    return;
  }
  const tx = p.x - p.facing * DRONE_SIDE;
  const ty = p.y - DRONE_HEIGHT;
  const d = (p.drone ??= { x: tx, y: ty, cd: def.every });
  // A new room (or a lift): it comes in with the toaster.
  if (Math.hypot(tx - d.x, ty - d.y) > 120) {
    d.x = tx;
    d.y = ty;
  }
  d.x += (tx - d.x) * Math.min(1, 5 * DT);
  d.y += (ty - d.y) * Math.min(1, 5 * DT);
  d.cd = Math.max(0, d.cd - DT);
  if (d.cd > 0) return;
  let best: { x: number; y: number } | null = null;
  let near = DRONE_SIGHT;
  // With nobody to deliver to, the dummies of the test room will do.
  for (const t of [...w.enemies.filter((en) => !out(en)), ...(w.enemies.length ? [] : w.dummies)]) {
    const dist = Math.hypot(t.x - p.x, t.y - p.y);
    if (dist >= near || !clearLine(w, p, { x: t.x, y: t.y }, 1)) continue;
    near = dist;
    best = middle(t);
  }
  if (!best) return;
  d.cd = def.every;
  const dir = normalize(best.x - d.x, best.y - d.y);
  const angle = Math.atan2(dir.y, dir.x);
  // It comes down on the way (`sink`), so what stops it is what stands between the two on the floor.
  w.bullets.push({
    id: w.nextId++, owner: 'player', x: d.x, y: d.y, vx: dir.x * PARCEL_SPEED, vy: dir.y * PARCEL_SPEED, r: PARCEL_RADIUS, life: PARCEL_LIFE,
    damage: def.damage * shotScale(w), knockback: 30, color: 'red', age: 0, dir: angle, speed: PARCEL_SPEED, h: DRONE_HEIGHT,
    sink: ((DRONE_HEIGHT - HAND_HEIGHT) * PARCEL_SPEED) / Math.max(20, Math.hypot(best.x - d.x, best.y - d.y)), look: 'parcel',
  });
  w.events.push({ type: 'parcel', x: d.x, y: d.y, angle });
}

/** Bombona de Camping: an enemy of the toaster's has fallen at (x, y); the gas goes off in a moment. */
export function leaveGas(w: World, x: number, y: number): void {
  if (playerPerks(w.player).gas.radius <= 0) return;
  (w.gas ??= []).push({ x, y, t: GAS_FUSE });
}

/** The gas cylinders whose time has come: whoever is near takes it (not the toaster: it is its own gas). */
function updateGas(w: World): void {
  if (!w.gas?.length) return;
  const def = playerPerks(w.player).gas;
  for (const g of w.gas) {
    g.t -= DT;
    if (g.t > 0 || def.radius <= 0) continue;
    for (const en of w.enemies) {
      if (out(en)) continue;
      const m = middle(en);
      const hb = dummyHurtBox(en);
      if (Math.hypot(m.x - g.x, m.y - g.y) > def.radius + Math.min(hb.w, hb.h) / 2) continue;
      const damage = def.damage * shotScale(w) * takenScale(en);
      const dir = normalize(m.x - g.x, m.y - g.y);
      en.damageTaken += damage;
      en.hitT = 0.12;
      en.lastHit = Math.atan2(dir.y, dir.x);
      en.vx += dir.x * 90 * en.def.knockbackScale;
      en.vy += dir.y * 90 * en.def.knockbackScale;
      w.events.push({ type: 'hit', x: m.x, y: m.y, angle: en.lastHit, damage, target: en.id });
    }
    w.events.push({ type: 'gas', x: g.x, y: g.y, radius: def.radius });
  }
  w.gas = w.gas.filter((g) => g.t > 0);
}

/** Hearts missing from the toaster's bar (whole ones). */
const missing = (p: Player): number => Math.max(0, Math.floor((p.def.maxHp - p.hp) / 2));

/** Piloto de Avería: what its bullets do with the hearts it is missing (a little less than normal with none missing). */
export function faultScale(p: Player): number {
  const f = playerPerks(p).fault;
  if (f.step <= 0) return 1;
  const n = missing(p);
  return n === 0 ? f.full : 1 + Math.min(f.max, f.step * n);
}

function updateFault(w: World): void {
  const p = w.player;
  if (playerPerks(p).fault.step <= 0) {
    delete p.faultOn;
    return;
  }
  const n = missing(p);
  if (p.faultOn !== undefined && n > p.faultOn) w.events.push({ type: 'fault', x: p.x, y: p.y - PLAYER_HURT_Y, bonus: faultScale(p) - 1 });
  p.faultOn = n;
}

/** Patas Antideslizantes: how much faster the weapon fires now (1 unless the toaster has its feet down). */
export function plantScale(p: Player): number {
  const f = playerPerks(p).plant;
  return f.mul > 1 && (p.plantT ?? 0) >= f.time ? f.mul : 1;
}

/** Counts how long the toaster has stood still (`moving`: it is being told to walk, or rolls). */
export function standStill(w: World, moving: boolean): void {
  const p = w.player;
  const f = playerPerks(p).plant;
  if (f.mul <= 1 || moving) {
    if ((p.plantT ?? 0) >= f.time && f.mul > 1) w.events.push({ type: 'planted', on: false, x: p.x, y: p.y });
    delete p.plantT;
    return;
  }
  const was = p.plantT ?? 0;
  p.plantT = was + DT;
  if (was < f.time && p.plantT >= f.time && w.room.kind !== 'hub') w.events.push({ type: 'planted', on: true, x: p.x, y: p.y });
}

/** One tick of everything above. */
export function updateGadgets(w: World): void {
  updateGas(w);
  if (w.over || w.room.kind === 'hub') return;
  updateOrbit(w);
  updateDrone(w);
  updateFault(w);
}

/** Vendo por No Usar: what it pays for a thing lying on the floor. */
export function sellPrice(kind: 'arma' | 'objeto' | 'activo', def: Pick<WeaponDef | PassiveItemDef | ActiveItemDef, 'quality'>): number {
  return SELL_PRICES[kind] + (def.quality === 'buena' ? SELL_PRICES.good : 0);
}
