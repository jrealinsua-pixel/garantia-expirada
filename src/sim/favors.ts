// What the visitors of the waiting room are good for between runs (M14 (p3)): the Buzón proposes a
// suggestion for floor 1, the Regalo swaps the ticket every run starts with for a plain item, and the
// Reloj keeps the best time of each floor. Pure: the Mostrador's panels (src/render/espera.ts) read
// it, and src/sim/world.ts applies what was chosen when the run starts and settles the suggestion.
import { ITEMS, itemsUpTo } from '../data/items.ts';
import { lockedContent } from '../data/logros.ts';
import { SUGGESTIONS, suggestionDef, type SuggestionDef } from '../data/suggestions.ts';
import { visitorLocked } from '../data/visitors.ts';
import type { Profile } from './profile.ts';
import { Rng } from './rng.ts';
import type { World } from './world.ts';

/** What the next run leaves the Mostrador with. */
export interface RunPrep {
  /** Item the Regalo hands over in exchange for the first ticket. */
  gift?: string;
  /** The Buzón's suggestion taken (src/data/suggestions.ts). */
  suggestion?: string;
}

/** A suggestion taken, on floor 1 of the run. */
export interface Suggested {
  id: string;
  state: 'encargo' | 'hecha' | 'fallida';
}

/** The suggestion the Buzón has this time: the next one after every run. */
export const suggestionOf = (p: Pick<Profile, 'runs'>): SuggestionDef => SUGGESTIONS[p.runs % SUGGESTIONS.length]!;

/** How many things the Regalo has to choose from. */
export const GIFT_CHOICES = 3;
/** They come from the first floors (floor 1 alone has only seven ordinary ones). */
export const GIFT_LEVEL = 2;

/**
 * What the Regalo has under the wrapping this time: ordinary items of the first floors (never a «buena» one)
 * that this profile's chests can hold, the ones already seen first. The same until the next run.
 */
export function giftOffers(p: Pick<Profile, 'runs' | 'found' | 'achievements' | 'visitors'>): string[] {
  const locked = [...lockedContent(p.achievements), ...visitorLocked(p.visitors)];
  const pool = itemsUpTo(GIFT_LEVEL).filter((id) => ITEMS[id]!.quality !== 'buena' && !locked.includes(id));
  const all = new Rng(`envoltorio:${p.runs}`).shuffle([...pool]);
  const seen = all.filter((id) => p.found.items.includes(id));
  return [...seen, ...all.filter((id) => !seen.includes(id))].slice(0, GIFT_CHOICES);
}

/** The use key at the Regalo's panel: the next offer; after the last one, none. */
export function nextGift(prep: RunPrep, offers: readonly string[]): RunPrep {
  const i = prep.gift ? offers.indexOf(prep.gift) : -1;
  const { gift: _gift, ...rest } = prep;
  const next = offers[i + 1];
  return next ? { ...rest, gift: next } : rest;
}

/** The use key at the Buzón's panel: takes the suggestion, or gives it back. */
export function toggleSuggestion(prep: RunPrep, id: string): RunPrep {
  const { suggestion, ...rest } = prep;
  return suggestion === id ? rest : { ...rest, suggestion: id };
}

/** How a suggestion stands: what it counts (if anything) and whether it can still be done. */
export function suggestionStatus(w: World, def: SuggestionDef, seconds: number): { have?: number; need?: number; met: boolean; lost: boolean } {
  const g = def.goal;
  const p = w.player;
  if (g.kind === 'prisa') return { have: Math.floor(seconds), need: g.seconds, met: seconds < g.seconds, lost: seconds >= g.seconds };
  if (g.kind === 'ahorro') return { have: p.coupons, need: g.coupons, met: p.coupons >= g.coupons, lost: false };
  if (g.kind === 'ticket') return { have: Math.min(1, p.tickets), need: 1, met: p.tickets >= 1, lost: false };
  if (g.kind === 'serie') {
    const other = p.arsenal.some((ws) => ws.base.id !== p.base.def.startWeapon);
    return { met: !other, lost: other };
  }
  if (g.kind === 'limpieza') {
    const f = w.floor;
    return { met: !!f && f.layout.rooms.every((r) => r.kind !== 'combat' || f.rooms[r.id]!.cleared), lost: false };
  }
  return { met: w.flawless.length > 0, lost: false };
}

/**
 * The suggestion in hand, looked at again: `bossDown` settles it. Returns what it has just become,
 * or null while it goes on (or once it was over).
 */
export function reviewSuggestion(w: World, seconds: number, bossDown: boolean): 'hecha' | 'fallida' | null {
  const s = w.suggestion;
  const def = s?.state === 'encargo' ? suggestionDef(s.id) : undefined;
  if (!s || !def) return null;
  const st = suggestionStatus(w, def, seconds);
  if (!bossDown && !st.lost) return null;
  s.state = bossDown && st.met ? 'hecha' : 'fallida';
  return s.state;
}
