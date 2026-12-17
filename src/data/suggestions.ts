// The Buzón's suggestions (M14 (p3)): once it lives in the Mostrador, it proposes something to do on
// floor 1 of the next run, a different one after each run. Settled when that floor's boss falls.
// Nobody has to take them and failing costs nothing. src/sim/favors.ts keeps the count.

/** What has to be true when the boss of floor 1 falls. */
export type SuggestionGoal =
  /** The boss took no life off the toaster since its entrance. */
  | { kind: 'intacto' }
  /** It fell before this many seconds on the floor. */
  | { kind: 'prisa'; seconds: number }
  /** This many coupons in the pocket (not counting the boss's). */
  | { kind: 'ahorro'; coupons: number }
  /** No other weapon was picked up. */
  | { kind: 'serie' }
  /** Every combat room was cleared first. */
  | { kind: 'limpieza' }
  /** A purchase ticket still in the pocket. */
  | { kind: 'ticket' };

export interface SuggestionDef {
  id: string;
  /** The suggestion, as somebody wrote it on the form. */
  text: string;
  /** What it means, in plain words. */
  rule: string;
  /** Two or three words, under the minimap. */
  short: string;
  goal: SuggestionGoal;
  /** The hard ones pay a ticket; the rest, coupons. */
  prize: { tickets: number } | { coupons: number };
}

export const SUGGESTIONS: readonly SuggestionDef[] = [
  {
    id: 'limpieza',
    text: '«Los pasillos están hechos un asco».',
    rule: 'Limpie todas las salas de la planta 1 antes de ver al jefe.',
    short: 'Limpieza a fondo',
    goal: { kind: 'limpieza' },
    prize: { coupons: 6 },
  },
  {
    id: 'prisa',
    text: '«Tardan muchísimo en atender».',
    rule: 'Venza al jefe de la planta 1 en menos de cuatro minutos.',
    short: 'Con prisa',
    goal: { kind: 'prisa', seconds: 240 },
    prize: { tickets: 1 },
  },
  {
    id: 'ahorro',
    text: '«Todo está carísimo».',
    rule: 'Venza al jefe de la planta 1 con doce cupones sin gastar.',
    short: 'Ahorro',
    goal: { kind: 'ahorro', coupons: 12 },
    prize: { coupons: 6 },
  },
  {
    id: 'serie',
    text: '«Antes las cosas venían con todo».',
    rule: 'Venza al jefe de la planta 1 sin coger otra arma.',
    short: 'Arma de serie',
    goal: { kind: 'serie' },
    prize: { tickets: 1 },
  },
  {
    id: 'ticket',
    text: '«Guarden siempre el ticket».',
    rule: 'Venza al jefe de la planta 1 con un ticket sin usar.',
    short: 'Guardar el ticket',
    goal: { kind: 'ticket' },
    prize: { coupons: 6 },
  },
  {
    id: 'intacto',
    text: '«El encargado me trató fatal».',
    rule: 'Venza al jefe de la planta 1 sin que le quite vida.',
    short: 'Jefe sin daños',
    goal: { kind: 'intacto' },
    prize: { tickets: 1 },
  },
];

export const suggestionDef = (id: string): SuggestionDef | undefined => SUGGESTIONS.find((s) => s.id === id);
