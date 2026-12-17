// Camera framing, pure (no Phaser): tests/camara.test.ts checks it.

/** A span along one axis, in room pixels. */
export interface Span {
  lo: number;
  hi: number;
}

/**
 * The scroll along one axis for a view `view` px long that wants to be at `want`: it always keeps
 * `keep` in the picture (the toaster, with room round it), and `also` too if both fit (the boss).
 * If they do not fit, it keeps `keep` and shows as much of `also` as it can.
 */
export function frameAxis(want: number, keep: Span, also: Span, view: number): number {
  const keepMin = keep.hi - view;
  const keepMax = keep.lo;
  const lo = Math.max(keepMin, also.hi - view);
  const hi = Math.min(keepMax, also.lo);
  if (lo <= hi) return Math.min(hi, Math.max(lo, want));
  // Both do not fit: as close to the other one as the toaster allows.
  return also.lo < keep.lo ? keepMin : keepMax;
}

/**
 * How far the camera may scroll along one axis for a room `room` px long in a view `view` px
 * long: from the room's start to its end; a room shorter than the view sits centred in it (the
 * black margins on both sides, not all on one).
 */
export function scrollRange(room: number, view: number): Span {
  if (room < view) {
    const c = Math.floor((room - view) / 2);
    return { lo: c, hi: c };
  }
  return { lo: 0, hi: room - view };
}

/** Px left under the toaster's feet when the Mostrador's camera starts to follow it down. */
export const HUB_FOLLOW = 58;

/**
 * The Mostrador's camera (M14 (p2)): what hangs on its back wall has to be whole, so it stays up
 * while the toaster is in the top half, and goes down with it towards the waiting room.
 */
export const hubScroll = (feetY: number, view: number): number => Math.max(0, feetY + HUB_FOLLOW - view);
