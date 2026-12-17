// Who waits at a floor's entrance (M14 (p1)) and how its errand goes. Pure: src/sim/world.ts calls
// it when a floor is laid out, a room is cleared, the toaster is hurt or the interact button is
// pressed. Data: src/data/visitors.ts.
import { VISITOR_CHANCE, VISITOR_RETURN_CHANCE, VISITORS, visitorDef, type VisitorId } from '../data/visitors.ts';
import { holds } from './dialogue.ts';
import type { Profile } from './profile.ts';
import { Rng } from './rng.ts';

/** The visitors a run can meet: with an errand never done, and back from the Mostrador. */
export interface VisitorPool {
  fresh: readonly VisitorId[];
  back: readonly VisitorId[];
}

/** The visitor of a floor and its errand. */
export interface Visit {
  id: VisitorId;
  /** It already lives in the Mostrador: it pays with a ticket. */
  back: boolean;
  /** `nuevo`: not spoken to yet; `encargo`: the errand is on; `hecho`: done. */
  state: 'nuevo' | 'encargo' | 'hecho';
  /** Rooms that count so far ('reparto': the blows the parcel has taken). */
  rooms: number;
  /** Parcels spoilt so far ('reparto'). */
  spoilt: number;
  /** The toaster has been hurt in the room it is in ('intacto'). */
  hurt: boolean;
}

/** The visitors this profile can meet in its next run. */
export function visitorPool(p: Profile): VisitorPool {
  return {
    fresh: VISITORS.filter((v) => !p.visitors.includes(v.id) && holds(v.appears, p)).map((v) => v.id),
    back: VISITORS.filter((v) => p.visitors.includes(v.id) && v.returns).map((v) => v.id),
  };
}

/** A visitor just arrived. */
export const newVisit = (id: VisitorId, back: boolean): Visit => ({ id, back, state: 'nuevo', rooms: 0, spoilt: 0, hurt: false });

/** Who waits at the entrance of floor `level`, if anybody. Its own generator: it moves nothing else on the floor. */
export function pickVisit(seed: string, level: number, pool: VisitorPool | undefined): Visit | null {
  if (!pool) return null;
  const rng = new Rng(`visita:${seed}`);
  const here = (ids: readonly VisitorId[]): VisitorId[] => ids.filter((id) => {
    const l = visitorDef(id)?.levels;
    return !!l && level >= l[0] && level <= l[1];
  });
  const fresh = here(pool.fresh);
  const back = here(pool.back);
  const roll = rng.next();
  if (fresh.length > 0) return roll < VISITOR_CHANCE ? newVisit(rng.pick(fresh), false) : null;
  return back.length > 0 && roll < VISITOR_RETURN_CHANCE ? newVisit(rng.pick(back), true) : null;
}

/** What the errand counts, for the boxes on the screen: rooms done, or blows the parcel can still take (0: nothing to count). */
export function errandBoxes(v: Visit): { total: number; on: number } {
  const e = visitorDef(v.id)!.errand;
  if (e.kind === 'ticket') return { total: 0, on: 0 };
  return e.kind === 'reparto' ? { total: e.hits, on: e.hits - v.rooms } : { total: e.rooms, on: v.rooms };
}

/** Whether the toaster has this visitor's parcel on its head. */
export const carrying = (v: Visit | null | undefined): v is Visit => !!v && v.state === 'encargo' && visitorDef(v.id)!.errand.kind === 'reparto';

/** The toaster has walked into the boss's room: whether it was bringing the parcel (and the errand is done). */
export function deliver(v: Visit): boolean {
  if (!carrying(v)) return false;
  v.state = 'hecho';
  return true;
}

/**
 * A combat room was cleared in `secs` with the errand on: whether it counted, whether it was
 * spoilt (a hit, too slow) and whether that was the last one.
 */
export function roomForErrand(v: Visit, secs: number): 'cuenta' | 'no' | 'hecho' | null {
  if (v.state !== 'encargo') return null;
  const e = visitorDef(v.id)!.errand;
  if (e.kind === 'ticket' || e.kind === 'reparto') return null;
  const ok = e.kind === 'intacto' ? !v.hurt : secs < e.seconds;
  if (!ok) return 'no';
  v.rooms++;
  if (v.rooms < e.rooms) return 'cuenta';
  v.state = 'hecho';
  return 'hecho';
}

/**
 * The toaster was hurt: `lost` if it has just cost it the rooms it had ('intacto') or the parcel
 * ('reparto': back to the visitor for another one), `dent` if the parcel took it, null if nothing.
 */
export function hurtOnErrand(v: Visit): 'lost' | 'dent' | null {
  const e = visitorDef(v.id)!.errand;
  if (v.state !== 'encargo') return null;
  if (e.kind === 'reparto') {
    v.rooms++;
    if (v.rooms < e.hits) return 'dent';
    v.rooms = 0;
    v.spoilt++;
    v.state = 'nuevo';
    return 'lost';
  }
  if (e.kind !== 'intacto') return null;
  v.hurt = true;
  const lost = v.rooms > 0;
  v.rooms = 0;
  return lost ? 'lost' : null;
}

/** What a floor's visitor says when spoken to (`heard` times already on this floor, for the short lines). */
export function visitPages(v: Visit, step: 'ask' | 'wait' | 'done', heard: number): string[] {
  const def = visitorDef(v.id)!;
  if (step === 'ask' && v.spoilt > 0 && def.retry) return [...def.retry];
  if (step === 'ask') return [...(v.back && def.askAgain.length ? def.askAgain : def.ask)];
  if (step === 'done') return [...def.thanks];
  return [def.waiting[heard % def.waiting.length]!];
}
