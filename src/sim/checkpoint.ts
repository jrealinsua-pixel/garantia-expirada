// The run kept between visits (M14d (c1)): what it takes to rebuild it at the entrance of the floor it
// was on. Only what the player carries and the seed are kept, never the rooms: the same seed lays the
// same floor out again. Pure; src/render/save.ts writes it down.
import { CHARACTERS } from '../data/characters.ts';
import { ACTIVE_ITEMS, ITEMS } from '../data/items.ts';
import type { Modifier } from '../data/types.ts';
import { VISITORS } from '../data/visitors.ts';
import { suggestionDef } from '../data/suggestions.ts';
import { WEAPONS } from '../data/weapons.ts';
import type { VisitorPool } from './visitors.ts';
import { addModifier, createWorld, giveItem, SERVICE_LEVEL, type Player, type World } from './world.ts';

/** Counters of the player that go on from floor to floor (half-earned stars, the pet's hunger…). */
const COUNTERS = ['toasts', 'merit', 'unpaid', 'stars', 'pet', 'phoneWalk', 'soleWalked'] as const satisfies readonly (keyof Player)[];
const FLAGS = ['toastPrimed', 'starsHurt', 'petHurt', 'meritHurt'] as const satisfies readonly (keyof Player)[];
/** Modifiers that are not items': both only move the hearts. */
const LOOSE_MODS: readonly string[] = ['cinco-estrellas-corazon', 'financiacion'];
/** Changing what is kept in a way old saves cannot follow means a new number: the old ones are dropped. */
const VERSION = 1;

/** What the run had done on the floors before this one. */
export interface RunTally {
  seconds: number;
  kills: number;
  bosses: string[];
  /** The run is already in the record (the Centralita fell, with the appointment): it is not counted again. */
  recorded: boolean;
}

export interface Checkpoint extends RunTally {
  version: number;
  seed: string;
  level: number;
  character: string;
  service: boolean;
  unlocked: string[];
  locked: string[];
  visitors?: VisitorPool;
  suggestion?: string;
  docs: string[];
  hp: number;
  coupons: number;
  tickets: number;
  /** What it has picked up, in order: an item's id, or the hearts a loose modifier moves. */
  mods: Array<string | { id: string; maxHp: number }>;
  active?: { id: string; charge: number; rest?: number };
  weapons: Array<{ id: string; ammo: number; earned?: number }>;
  slot: number;
  counters: Record<string, number>;
  flags: string[];
}

/** The run as it stands at the entrance of a floor. Null away from a floor, or with the toaster down. */
export function checkpointOf(w: World, tally: RunTally): Checkpoint | null {
  if (!w.floor || w.over) return null;
  const p = w.player;
  const counters: Record<string, number> = {};
  for (const k of COUNTERS) if (p[k]) counters[k] = p[k];
  return {
    version: VERSION,
    seed: w.seed,
    level: w.level,
    character: p.base.def.id,
    service: w.service,
    unlocked: [...w.unlocked],
    locked: [...w.locked],
    ...(w.visitors ? { visitors: { fresh: [...w.visitors.fresh], back: [...w.visitors.back] } } : {}),
    ...(w.suggestion ? { suggestion: w.suggestion.id } : {}),
    docs: [...w.docs],
    hp: p.hp,
    coupons: p.coupons,
    tickets: p.tickets,
    mods: p.mods.flatMap((m): Checkpoint['mods'] => (ITEMS[m.id] ? [m.id] : LOOSE_MODS.includes(m.id) ? [{ id: m.id, maxHp: heartsOf(m) }] : [])),
    ...(p.active ? { active: { ...p.active } } : {}),
    weapons: p.arsenal.map((ws) => ({ id: ws.base.id, ammo: ws.ammo, ...(ws.earned ? { earned: ws.earned } : {}) })),
    slot: p.slot,
    counters,
    flags: FLAGS.filter((k) => p[k]),
    seconds: tally.seconds,
    kills: tally.kills,
    bosses: [...tally.bosses],
    recorded: tally.recorded,
  };
}

const heartsOf = (m: Modifier): number => (m.stats ?? []).reduce((n, s) => n + (s.stat === 'maxHp' ? s.add ?? 0 : 0), 0);

/** The floor of `c` from its entrance, with everything the toaster carried there. */
export function resumeRun(c: Checkpoint): World {
  const w = createWorld({
    seed: c.seed, floor: true, level: c.level, character: c.character, service: c.service, unlocked: c.unlocked, locked: c.locked,
    ...(c.visitors ? { visitors: c.visitors } : {}),
  });
  const p = w.player;
  // The weapons first: the items (and the synergies between both) then leave each one as it was.
  if (c.weapons.length) {
    p.arsenal = c.weapons.map((s) => ({ def: WEAPONS[s.id]!, base: WEAPONS[s.id]!, ammo: s.ammo, cooldown: 0, reload: 0, ...(s.earned ? { earned: s.earned } : {}) }));
    p.slot = Math.min(c.slot, p.arsenal.length - 1);
    p.weapon = p.arsenal[p.slot]!;
  }
  for (const m of c.mods) {
    if (typeof m === 'string') giveItem(w, m);
    else addModifier(w, { id: m.id, stats: [{ stat: 'maxHp', add: m.maxHp }] });
  }
  // Giving things fills hearts and magazines: they go back to what they were.
  c.weapons.forEach((s, i) => (p.arsenal[i]!.ammo = Math.min(s.ammo, p.arsenal[i]!.def.magazine)));
  p.hp = Math.max(1, Math.min(c.hp, p.def.maxHp));
  p.active = c.active ? { ...c.active } : null;
  p.coupons = c.coupons;
  p.tickets = c.tickets;
  for (const k of COUNTERS) if (c.counters[k]) p[k] = c.counters[k];
  for (const k of FLAGS) if (c.flags.includes(k)) p[k] = true;
  // What it already carries is not in this floor's chests (as in nextFloor).
  const owned = new Set([...p.arsenal.map((ws) => ws.base.id), ...p.items, ...(p.active ? [p.active.id] : [])]);
  const f = w.floor!;
  f.weapons = f.weapons.filter((id) => !owned.has(id));
  f.items = f.items.filter((id) => !owned.has(id));
  f.actives = f.actives.filter((id) => !owned.has(id));
  w.docs = [...c.docs];
  if (c.suggestion) w.suggestion = { id: c.suggestion, state: 'encargo' };
  // Nothing of this has just happened: no banners, and no synergies to announce or count again.
  w.events = [];
  w.synergiesSeen = [];
  return w;
}

/**
 * Reads a saved run. A save can be old, or touched by hand: what the game no longer knows is left out,
 * and null means there is nothing to go on from (another version, no character, no floor).
 */
export function parseCheckpoint(raw: string | null): Checkpoint | null {
  if (!raw) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object' || o.version !== VERSION) return null;
  const n = (v: unknown, min: number, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min);
  const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const list = (v: unknown): Array<Record<string, unknown>> => (Array.isArray(v) ? v.filter((x) => !!x && typeof x === 'object') : []);
  const known = (table: object, id: unknown): id is string => typeof id === 'string' && Object.hasOwn(table, id);
  if (typeof o.seed !== 'string' || !o.seed || !known(CHARACTERS, o.character)) return null;
  if (typeof o.level !== 'number' || !Number.isInteger(o.level) || o.level < 1 || o.level > SERVICE_LEVEL) return null;
  const counters: Record<string, number> = {};
  const savedCounters = (o.counters && typeof o.counters === 'object' ? o.counters : {}) as Record<string, unknown>;
  for (const k of COUNTERS) if (savedCounters[k]) counters[k] = n(savedCounters[k], 0, 1e6);
  const mods: Checkpoint['mods'] = [];
  for (const m of Array.isArray(o.mods) ? (o.mods as unknown[]) : []) {
    if (known(ITEMS, m)) mods.push(m);
    else if (m && typeof m === 'object') {
      const l = m as { id?: unknown; maxHp?: unknown };
      if (typeof l.id === 'string' && LOOSE_MODS.includes(l.id)) mods.push({ id: l.id, maxHp: Math.round(n(l.maxHp, -24, 24)) });
    }
  }
  const weapons = list(o.weapons)
    .filter((s) => known(WEAPONS, s.id))
    .map((s) => ({ id: s.id as string, ammo: Math.floor(n(s.ammo, 0, 999)), ...(s.earned ? { earned: n(s.earned, 0, 1) } : {}) }));
  const a = (o.active ?? {}) as Record<string, unknown>;
  const active = known(ACTIVE_ITEMS, a.id) ? { id: a.id, charge: n(a.charge, 0, ACTIVE_ITEMS[a.id]!.charges), ...(a.rest ? { rest: n(a.rest, 0, 1) } : {}) } : null;
  const pool = o.visitors as { fresh?: unknown; back?: unknown } | undefined;
  const met = (v: unknown): VisitorPool['fresh'] => VISITORS.map((d) => d.id).filter((id) => strings(v).includes(id));
  return {
    version: VERSION,
    seed: o.seed,
    level: o.level,
    character: o.character,
    service: o.service === true,
    unlocked: strings(o.unlocked),
    locked: strings(o.locked),
    ...(pool && typeof pool === 'object' ? { visitors: { fresh: met(pool.fresh), back: met(pool.back) } } : {}),
    ...(typeof o.suggestion === 'string' && suggestionDef(o.suggestion) ? { suggestion: o.suggestion } : {}),
    docs: strings(o.docs),
    hp: n(o.hp, 1, 24),
    coupons: Math.floor(n(o.coupons, 0, 9999)),
    tickets: Math.floor(n(o.tickets, 0, 999)),
    mods,
    ...(active ? { active } : {}),
    weapons,
    slot: Math.floor(n(o.slot, 0, Math.max(0, weapons.length - 1))),
    counters,
    flags: strings(o.flags),
    seconds: n(o.seconds, 0, 1e7),
    kills: Math.floor(n(o.kills, 0, 1e6)),
    bosses: strings(o.bosses),
    recorded: o.recorded === true,
  };
}
