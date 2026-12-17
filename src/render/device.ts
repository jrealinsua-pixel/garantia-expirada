// What the player has in hands, keyboard and mouse or a gamepad (M14d (c2)): whichever was used last.
// The texts name its buttons, the aim and the crosshair follow it, and the pad rumbles only then. Kept
// for the whole page, not per scene: walking through a door must not give the aim back to the mouse.
import { PAD_BUTTONS, type KeyWords, type PadButtons, type PadWords } from '../data/texts.ts';

export type Device = 'keys' | 'pad';

let now: Device = 'keys';
let playstation = false;

export function device(): Device {
  return now;
}

export function useKeys(): void {
  now = 'keys';
}

export function usePad(id: string): void {
  now = 'pad';
  playstation = isPlaystation(id);
}

/** Sony's pads, by what the browsers call them (054c is Sony's number); the rest have an Xbox's letters. */
export function isPlaystation(id: string): boolean {
  return /054c|playstation|dualshock|dualsense|\bps[345]\b/i.test(id);
}

/** The buttons of the standard mapping (Gamepad.buttons), by name. */
export const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, start: 9, up: 12, down: 13, left: 14, right: 15 } as const;

const SONY: PadButtons = { a: 'Cruz', b: 'Círculo', x: 'Cuadrado', y: 'Triángulo', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', start: 'Options' };

/** What the buttons of the last pad used are called. */
export function padNames(ps = playstation): PadButtons {
  return ps ? SONY : PAD_BUTTONS;
}

/** How the texts name the pad's buttons (instead of keyNames, while a pad is in use). */
export function padWords(ps = playstation): KeyWords {
  const b = padNames(ps);
  const one = (own: string, all = own): { own: string; all: string } => ({ own, all });
  const pad: PadWords = { aim: 'Stick derecho', fire: b.rt, again: b.x, confirm: b.a, back: b.b };
  return {
    move: one('Stick izquierdo'), roll: one(b.a, `${b.a} o ${b.lt}`), reload: one(b.x), swap: one(b.y), use: one(b.b), interact: one(b.lb), pad,
  };
}

/** A pad's sticks count from here on (they never rest at exactly zero). */
export const DEADZONE = 0.22;

/** Whether anything on the pad is being touched. */
export function padTouched(p: Pick<Gamepad, 'buttons' | 'axes'>): boolean {
  return p.buttons.some((b) => b.pressed) || Math.hypot(p.axes[0] ?? 0, p.axes[1] ?? 0) > DEADZONE || Math.hypot(p.axes[2] ?? 0, p.axes[3] ?? 0) > DEADZONE;
}

/** The first pad connected, if any; touching it makes it the device in use. */
export function readPad(): Gamepad | null {
  const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    if (padTouched(p)) usePad(p.id);
    return p;
  }
  return null;
}

/** A stronger rumble is not cut short by a weaker one. */
let rumbleUntil = 0;
let rumbleForce = 0;

/** How hard the pad shakes (0–1, slow motor and fast motor) for a camera shake of this intensity. */
export function rumbleOf(intensity: number): { strong: number; weak: number } {
  const k = Math.max(0, Math.min(1, intensity / 0.018));
  return { strong: k * k, weak: Math.min(1, 0.12 + 0.7 * k) };
}

/** Shakes the pad in use for `ms` as a camera shake of `intensity` would (nothing with the keyboard, or if it cannot). */
export function rumble(ms: number, intensity: number): void {
  if (now !== 'pad') return;
  const t = Date.now();
  if (t < rumbleUntil && intensity < rumbleForce) return;
  const motor = (readPad() as { vibrationActuator?: { playEffect?: (kind: string, o: object) => Promise<unknown> } } | null)?.vibrationActuator;
  if (!motor?.playEffect) return;
  const { strong, weak } = rumbleOf(intensity);
  rumbleUntil = t + ms;
  rumbleForce = intensity;
  motor.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {
    // Some pads say they can and cannot.
  });
}
