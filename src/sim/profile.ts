// The player's record between runs: what has been played, found and beaten. Pure (the browser
// storage is in src/render/save.ts), so tests can play runs into it. Later milestones read it to
// unlock things (M9's hub, M12's secret floor: beat every boss, win with three characters).

import { ROSTER } from '../data/unlocks.ts';
import { newUnlocks, serviceMet } from './unlocks.ts';
import { LORE } from '../data/lore.ts';
import { parseDailies, recordDaily, type DailyRecord, type DailyResult } from './daily.ts';
import { grantAchievements } from './achievements.ts';
import { SYNERGIES } from '../data/synergies.ts';
import { visitorDef } from '../data/visitors.ts';
import { suggestionDef } from '../data/suggestions.ts';
import { ENEMIES } from '../data/enemies.ts';
import { floorOfBoss } from './bosses.ts';

/**
 * The documents beating these bosses gives, in archivador order. A boss's document is its floor's
 * (M14 (j1)): whichever boss the floor brought leaves it, so the expediente never waits on luck.
 */
const bossDocs = (bosses: readonly string[]): string[] =>
  LORE.filter((l) => {
    if (!('boss' in l.source)) return false;
    const own = l.source.boss;
    const floor = floorOfBoss(own);
    return bosses.some((b) => b === own || (floor !== undefined && floorOfBoss(b) === floor));
  }).map((l) => l.id);

/** Characters available from the start (no condition on the tablón). */
const STARTERS = ROSTER.filter((r) => !r.condition).map((r) => r.id);

export interface Profile {
  version: 1;
  /** Runs that ended (taken down or floor cleared). */
  runs: number;
  downs: number;
  floorsCleared: number;
  /** Times each boss (enemy id) has been taken down. */
  bosses: Record<string, number>;
  /** Floors cleared with each character (character id). */
  wins: Record<string, number>;
  /** Games won (floor 5 beaten) with each character (character id). */
  victories: Record<string, number>;
  kills: number;
  /**
   * Enemies taken apart, by enemy id (M14 glosario): an enemy is «descubierto» once it has fallen
   * at least once. Counted from this version on (older saves start it empty).
   */
  killed: Record<string, number>;
  /** Coupons carried at the end of each run, added up. */
  coupons: number;
  /** Fastest floor cleared (s), null until one is. */
  bestFloorSeconds: number | null;
  /** Longest run (s). */
  longestRun: number;
  /** What took the player down, «enemy:how» → times. */
  causes: Record<string, number>;
  /** Everything ever picked up, by id (for the compendium and the unlocks). */
  found: { items: string[]; actives: string[]; weapons: string[] };
  /** How the last run ended (what the hub's Caja de Devoluciones comments), null before the first. */
  last: LastRun | null;
  /** Characters unlocked (ids, src/data/unlocks.ts), for good. The Tostadora always. */
  unlocked: string[];
  /** Story documents found (ids, src/data/lore.ts), in the order found. */
  docs: string[];
  /** The Servicio Técnico's appointment (M12): its requirements were met once, for good. */
  service: boolean;
  /** Times the true ending has been seen (M12 (5)): the Trituradora beaten and the toaster boxed. */
  endings: number;
  /**
   * The character «en exposición» on the tablón (M13 (1)): the one the next run starts with. Read it
   * through `exhibited` (src/sim/unlocks.ts), which falls back to the Tostadora when it cannot be played.
   */
  chosen: string;
  /** The daily challenges played (M14 (r1)), by day «AAAA-MM-DD»: the best attempt and how many. */
  dailies: Record<string, DailyRecord>;
  /** Synergies ever switched on (ids, src/data/synergies.ts), in the order first seen (M14 logros). */
  synergies: string[];
  /** Bosses ever beaten without losing life after their entrance (enemy ids, M14 logros). */
  flawless: string[];
  /** Achievements earned (ids, src/data/logros.ts), in the order earned. For good. */
  achievements: string[];
  /** Earned achievements the game has not announced yet (the screen clears them with `seenAchievements`). */
  unseen: string[];
  /** Visitors whose errand has been done (ids, src/data/visitors.ts), in order: they live in the Mostrador (M14 (p1)). */
  visitors: string[];
  /** Best time (s) of each floor cleared, by its number: the Reloj de Fichar's record (M14 (p3)). */
  times: Record<string, number>;
  /** Fastest whole run won (s), null until one is. */
  bestWin: number | null;
  /** The Buzón's suggestions ever done (ids, src/data/suggestions.ts), in order (M14 (p3)). */
  suggestions: string[];
}

/** The last run, as the hub remembers it. */
export interface LastRun {
  character: string;
  outcome: 'down' | 'floor';
  /** Floor the run ended on (1 = the first). */
  level: number;
  seconds: number;
  kills: number;
  cause?: { by: string; how: 'bullet' | 'contact' };
  /** Characters this run unlocked (for the hub to announce). */
  unlocked?: string[];
  /** Story documents this run found. */
  docs?: string[];
  /** This run met the Servicio Técnico's requirements (for the hub to announce). */
  service?: true;
}

/** How a run ended and what it carried. */
export interface RunResult {
  character: string;
  outcome: 'down' | 'floor';
  seconds: number;
  kills: number;
  coupons: number;
  /** Bosses taken down in this run (enemy ids). */
  bosses: readonly string[];
  /** Seconds on the last floor (for the fastest floor), when the run had several; default `seconds`. */
  floorSeconds?: number;
  /** Floor the run ended on (1 = the first); default 1. */
  level?: number;
  /** Story documents picked up in the run (the secret rooms'); the bosses' come from `bosses`. */
  docs?: readonly string[];
  /** Enemies taken apart on the last floor, by id (World.killsBy); the earlier floors went in with `recordFloor`. */
  killsBy?: Readonly<Record<string, number>>;
  /** Synergies switched on during the last floor (World.synergiesSeen plus the ones still on). */
  synergies?: readonly string[];
  /** Bosses beaten on the last floor without losing life after their entrance (World.flawless). */
  flawless?: readonly string[];
  /** Visitors whose errand was done on the last floor (World.helped). */
  visitors?: readonly string[];
  /** The Buzón's suggestion, if it was done. */
  suggestions?: readonly string[];
  cause?: { by: string; how: 'bullet' | 'contact' };
  items: readonly string[];
  active?: string;
  weapons: readonly string[];
}

export function emptyProfile(): Profile {
  return {
    version: 1,
    runs: 0,
    downs: 0,
    floorsCleared: 0,
    bosses: {},
    wins: {},
    victories: {},
    kills: 0,
    killed: {},
    coupons: 0,
    bestFloorSeconds: null,
    longestRun: 0,
    causes: {},
    found: { items: [], actives: [], weapons: [] },
    last: null,
    unlocked: [...STARTERS],
    docs: [],
    service: false,
    endings: 0,
    chosen: STARTERS[0]!,
    dailies: {},
    synergies: [],
    flawless: [],
    achievements: [],
    unseen: [],
    visitors: [],
    times: {},
    bestWin: null,
    suggestions: [],
  };
}

const bump = (o: Record<string, number>, k: string): void => {
  o[k] = (o[k] ?? 0) + 1;
};
const union = (a: readonly string[], b: readonly string[]): string[] => [...a, ...b.filter((x, i) => !a.includes(x) && b.indexOf(x) === i)];

/** One floor cleared in the middle of a run (the run goes on upstairs): it counts as a floor, not as a run. */
export interface FloorResult {
  character: string;
  /** Which floor it was (for its best time); missing: not timed. */
  level?: number;
  seconds: number;
  items: readonly string[];
  active?: string;
  weapons: readonly string[];
  /** Enemies taken apart on this floor, by id (World.killsBy). */
  killsBy?: Readonly<Record<string, number>>;
  /** Synergies switched on during this floor. */
  synergies?: readonly string[];
  /** Bosses beaten on this floor without losing life after their entrance. */
  flawless?: readonly string[];
  /** Visitors whose errand was done on this floor (World.helped). */
  visitors?: readonly string[];
  /** The Buzón's suggestion, if it was done. */
  suggestions?: readonly string[];
}

/** The synergies and spotless bosses of a floor or a run, into the profile (only ids this version has). */
function addDeeds(p: Profile, r: { synergies?: readonly string[]; flawless?: readonly string[]; visitors?: readonly string[]; suggestions?: readonly string[] }): void {
  p.suggestions = union(p.suggestions, (r.suggestions ?? []).filter((id) => suggestionDef(id)));
  p.visitors = union(p.visitors, (r.visitors ?? []).filter((id) => visitorDef(id)));
  p.synergies = union(p.synergies, (r.synergies ?? []).filter((id) => SYNERGIES[id]));
  p.flawless = union(p.flawless, (r.flawless ?? []).filter((id) => ENEMIES[id]?.boss));
}

/** Adds one floor's kills by enemy id to the profile's tally. */
function addKills(p: Profile, by: Readonly<Record<string, number>> | undefined): void {
  if (!by) return;
  for (const [id, n] of Object.entries(by)) {
    const k = Math.max(0, Math.round(n));
    if (k > 0) p.killed[id] = (p.killed[id] ?? 0) + k;
  }
}

function addFloor(p: Profile, f: FloorResult): void {
  p.floorsCleared++;
  bump(p.wins, f.character);
  const s = Math.round(f.seconds);
  p.bestFloorSeconds = p.bestFloorSeconds === null ? s : Math.min(p.bestFloorSeconds, s);
  if (f.level !== undefined && s > 0) p.times[f.level] = Math.min(p.times[f.level] ?? Infinity, s);
  p.found.items = union(p.found.items, f.items);
  p.found.actives = union(p.found.actives, f.active ? [f.active] : []);
  p.found.weapons = union(p.found.weapons, f.weapons);
}

/** The profile after a floor cleared mid-run (a new object). */
export function recordFloor(old: Profile, f: FloorResult): Profile {
  const p: Profile = structuredClone(old);
  addFloor(p, f);
  addKills(p, f.killsBy);
  addDeeds(p, f);
  grantAchievements(p);
  return p;
}

/**
 * The profile after the true ending (M12 (5)): the Trituradora fell and the toaster was boxed. The
 * run itself was recorded when the Centralita fell (the appointment's lift counts as winning), and
 * the Trituradora's document, its boss count and the workshop floor come with it here (a new object).
 */
export function recordEnding(old: Profile, floor?: FloorResult): Profile {
  const p: Profile = structuredClone(old);
  p.endings++;
  bump(p.bosses, 'trituradora');
  if (floor) {
    addFloor(p, floor);
    addKills(p, floor.killsBy);
    addDeeds(p, floor);
  }
  p.docs = union(p.docs, bossDocs(['trituradora']));
  grantAchievements(p);
  return p;
}

/** The profile after one more run (a new object; the old one is left as it was). */
export function recordRun(old: Profile, r: RunResult): Profile {
  const p: Profile = structuredClone(old);
  p.runs++;
  p.kills += Math.max(0, Math.round(r.kills));
  addKills(p, r.killsBy);
  addDeeds(p, r);
  p.coupons += Math.max(0, Math.round(r.coupons));
  p.longestRun = Math.max(p.longestRun, Math.round(r.seconds));
  for (const b of r.bosses) bump(p.bosses, b);
  if (r.outcome === 'down') {
    p.downs++;
    if (r.cause) bump(p.causes, `${r.cause.by}:${r.cause.how}`);
  } else {
    addFloor(p, { ...r, seconds: r.floorSeconds ?? r.seconds });
    // A run that ends on a floor ends on the last one: the game is won.
    bump(p.victories, r.character);
    p.bestWin = Math.min(p.bestWin ?? Infinity, Math.round(r.seconds));
  }
  p.found.items = union(p.found.items, r.items);
  p.found.actives = union(p.found.actives, r.active ? [r.active] : []);
  p.found.weapons = union(p.found.weapons, r.weapons);
  p.last = {
    character: r.character,
    outcome: r.outcome,
    level: Math.max(1, Math.floor(r.level ?? 1)),
    seconds: Math.round(r.seconds),
    kills: Math.max(0, Math.round(r.kills)),
    ...(r.outcome === 'down' && r.cause ? { cause: { ...r.cause } } : {}),
  };
  const newDocs = union(p.docs, [...bossDocs(r.bosses), ...(r.docs ?? []).filter((d) => LORE.some((l) => l.id === d))]).slice(p.docs.length);
  if (newDocs.length) {
    p.docs = [...p.docs, ...newDocs];
    p.last.docs = newDocs;
  }
  const fresh = newUnlocks(p);
  if (fresh.length) {
    p.unlocked = [...p.unlocked, ...fresh];
    p.last.unlocked = fresh;
  }
  if (!p.service && serviceMet(p)) {
    p.service = true;
    p.last.service = true;
  }
  grantAchievements(p);
  return p;
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const counts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, n] of Object.entries(v)) if (count(n) > 0) out[k] = count(n);
  return out;
};
const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);

function parseLast(v: unknown): LastRun | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.character !== 'string' || (o.outcome !== 'down' && o.outcome !== 'floor')) return null;
  const last: LastRun = { character: o.character, outcome: o.outcome, level: Math.max(1, count(o.level)), seconds: count(o.seconds), kills: count(o.kills) };
  const c = o.cause as Record<string, unknown> | undefined;
  if (o.outcome === 'down' && c && typeof c === 'object' && typeof c.by === 'string' && (c.how === 'bullet' || c.how === 'contact')) last.cause = { by: c.by, how: c.how };
  const u = ids(o.unlocked);
  if (u.length) last.unlocked = u;
  const d = ids(o.docs);
  if (d.length) last.docs = d;
  if (o.service === true) last.service = true;
  return last;
}

/** Reads a saved profile, keeping what makes sense: a broken or strange save never breaks the game. */
export function parseProfile(raw: string | null): Profile {
  const p = emptyProfile();
  if (!raw) return p;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return p;
  }
  if (!o || typeof o !== 'object') return p;
  p.runs = count(o.runs);
  p.downs = count(o.downs);
  p.floorsCleared = count(o.floorsCleared);
  p.bosses = counts(o.bosses);
  p.wins = counts(o.wins);
  p.victories = counts(o.victories);
  // A save from before victories were kept: beating the Centralita was winning, with whoever won
  // the last run (or the Tostadora, the only one there was).
  if (!Object.keys(p.victories).length && (p.bosses['centralita'] ?? 0) > 0) {
    p.victories[p.last?.outcome === 'floor' ? p.last.character : STARTERS[0]!] = p.bosses['centralita']!;
  }
  p.kills = count(o.kills);
  p.killed = counts(o.killed);
  p.coupons = count(o.coupons);
  p.bestFloorSeconds = typeof o.bestFloorSeconds === 'number' && o.bestFloorSeconds > 0 ? Math.round(o.bestFloorSeconds) : null;
  p.longestRun = count(o.longestRun);
  p.causes = counts(o.causes);
  const f = (o.found ?? {}) as Record<string, unknown>;
  p.found = { items: ids(f.items), actives: ids(f.actives), weapons: ids(f.weapons) };
  p.last = parseLast(o.last);
  // Unlocks are kept (even of characters this version no longer has), and checked again: a save
  // from before a condition existed gets what it has earned.
  p.unlocked = union([...STARTERS], ids(o.unlocked));
  p.unlocked = [...p.unlocked, ...newUnlocks(p)];
  // Documents kept as saved; the bosses' are given again to a save from before they existed.
  p.docs = union(ids(o.docs), bossDocs(Object.keys(p.bosses)));
  // The appointment is for good; a save that already meets the requirements gets it.
  p.service = o.service === true || serviceMet(p);
  p.endings = count(o.endings);
  if (typeof o.chosen === 'string') p.chosen = o.chosen;
  p.dailies = parseDailies(o.dailies);
  p.synergies = ids(o.synergies);
  p.flawless = ids(o.flawless);
  p.visitors = ids(o.visitors);
  p.times = counts(o.times);
  p.bestWin = count(o.bestWin) || null;
  p.suggestions = ids(o.suggestions);
  // Earned ones are kept as saved (even if this version no longer has them), and a save from before
  // the achievements existed gets the ones it has earned, quietly (no flood of announcements).
  p.achievements = ids(o.achievements);
  p.unseen = ids(o.unseen).filter((id) => p.achievements.includes(id));
  const quiet = grantAchievements(p);
  p.unseen = p.unseen.filter((id) => !quiet.includes(id));
  return p;
}

/** The profile after one more attempt at the challenge of day `key` (the run itself goes in with recordRun). */
export function recordDailyRun(old: Profile, key: string, r: DailyResult): Profile {
  const p: Profile = { ...old, dailies: recordDaily(old.dailies, key, r) };
  grantAchievements(p);
  return p;
}

/** The profile once the earned achievements have been announced (a new object). */
export function seenAchievements(old: Profile): Profile {
  return { ...old, unseen: [] };
}

/** The cause that has taken the player down most often («enemy:how»), or null. */
export function topCause(p: Profile): { by: string; how: 'bullet' | 'contact'; times: number } | null {
  let best: [string, number] | null = null;
  for (const e of Object.entries(p.causes)) if (!best || e[1] > best[1] || (e[1] === best[1] && e[0] < best[0])) best = e;
  if (!best) return null;
  const [by, how] = best[0].split(':');
  return { by: by!, how: how === 'bullet' ? 'bullet' : 'contact', times: best[1] };
}
