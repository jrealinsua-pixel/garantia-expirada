// Who waits at a floor's entrance (M14 (p1)) and how its errand goes. Pure: src/sim/world.ts calls
// it when a floor is laid out, a room is cleared, the toaster is hurt or the interact button is
// pressed. Data: src/data/visitors.ts.
import { VISITOR_CHANCE, VISITOR_RETURN_CHANCE, VISITORS, visitorDef, type VisitorDef, type VisitorId } from '../data/visitors.ts';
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
  /** Rooms that count so far. */
  rooms: number;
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
export const newVisit = (id: VisitorId, back: boolean): Visit => ({ id, back, state: 'nuevo', rooms: 0, hurt: false });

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

/** Rooms the errand takes (0: it is not about rooms). */
export const errandRooms = (def: VisitorDef): number => (def.errand.kind === 'ticket' ? 0 : def.errand.rooms);

/**
 * A combat room was cleared in `secs` with the errand on: whether it counted, whether it was
 * spoilt (a hit, too slow) and whether that was the last one.
 */
export function roomForErrand(v: Visit, secs: number): 'cuenta' | 'no' | 'hecho' | null {
  if (v.state !== 'encargo') return null;
  const e = visitorDef(v.id)!.errand;
  if (e.kind === 'ticket') return null;
  const ok = e.kind === 'intacto' ? !v.hurt : secs < e.seconds;
  if (!ok) return 'no';
  v.rooms++;
  if (v.rooms < e.rooms) return 'cuenta';
  v.state = 'hecho';
  return 'hecho';
}

/** The toaster was hurt: whether it has just cost it the rooms it had ('intacto'). */
export function hurtOnErrand(v: Visit): boolean {
  if (v.state !== 'encargo' || visitorDef(v.id)!.errand.kind !== 'intacto') return false;
  v.hurt = true;
  const lost = v.rooms > 0;
  v.rooms = 0;
  return lost;
}

/** What a floor's visitor says when spoken to (`heard` times already on this floor, for the short lines). */
export function visitPages(v: Visit, step: 'ask' | 'wait' | 'done', heard: number): string[] {
  const def = visitorDef(v.id)!;
  if (step === 'ask') return [...(v.back && def.askAgain.length ? def.askAgain : def.ask)];
  if (step === 'done') return [...def.thanks];
  return [def.waiting[heard % def.waiting.length]!];
}
