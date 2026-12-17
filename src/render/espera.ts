// The panels of the Sala de Espera (M14 (p3)): the Reloj's time sheet, the Regalo's wrapping to
// choose from and the Buzón's suggestion. High on the screen: the waiting room is at the bottom of
// the Mostrador, so whoever is asked stays in sight under them. Pure (no Phaser): the scene draws
// the layout; tests/sala-espera.test.ts checks that it fits at both text sizes.
import { FONT_LINE, textWidth, wrapLines } from '../art/font.ts';
import { modifierLines } from '../data/describe.ts';
import { ITEMS } from '../data/items.ts';
import { SUGGESTIONS } from '../data/suggestions.ts';
import {
  clock, GIFT_PANEL_COST, GIFT_PANEL_NONE, GIFT_PANEL_NOTE, GIFT_PANEL_TITLE, GIFT_TAKEN, giftHint, PRIZE_LABEL, prizeText, SUGGESTION_TAKEN,
  suggestionDoneCount, suggestionHint, suggestionTitle, TIMES_EMPTY, TIMES_FLOORS, TIMES_HINT, TIMES_TITLE, TIMES_TOTAL, type KeyWords,
} from '../data/texts.ts';
import { giftOffers, suggestionOf, type RunPrep } from '../sim/favors.ts';
import type { Profile } from '../sim/profile.ts';
import { HUD_W } from './hud.ts';

export type WaitRole = 'title' | 'count' | 'text' | 'dim' | 'name' | 'chosen' | 'good' | 'bad' | 'time' | 'foot' | 'hint';

export interface WaitText {
  text: string;
  x: number;
  y: number;
  role: WaitRole;
  /** Right-aligned at x. */
  right?: boolean;
}

export interface WaitLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  barH: number;
  texts: WaitText[];
  /** Dashed lines across. */
  rules: number[];
  /** Item pictures (16 px), with their zoom and whether they are the one chosen. */
  icons: { sprite: string; x: number; y: number; zoom: number; on: boolean }[];
}

/** Top of the panel on the screen. */
const TOP = 6;
const ICON = 16;

/** Writes lines down a panel, then places it. */
class Sheet {
  readonly line: number;
  readonly w: number;
  readonly texts: WaitText[] = [];
  readonly rules: number[] = [];
  readonly icons: WaitLayout['icons'] = [];
  readonly barH: number;
  y: number;
  readonly scale: number;
  constructor(title: string, count: string, scale: number) {
    this.scale = scale;
    this.line = FONT_LINE * scale;
    this.w = scale > 1 ? HUD_W - 8 : 300;
    this.barH = this.line + 3;
    this.y = this.barH + 4;
    this.texts.push({ text: title, x: 6, y: 2, role: 'title' });
    if (count) this.texts.push({ text: count, x: this.w - 6, y: 2, role: 'count', right: true });
  }
  width(s: string): number {
    return textWidth(s) * this.scale;
  }
  /** A paragraph from `x`. */
  put(s: string, role: WaitRole, x = 8): void {
    for (const l of wrapLines(s, this.w - 8 - x, this.scale)) {
      this.texts.push({ text: l, x, y: this.y, role });
      this.y += this.line;
    }
  }
  /** Something on the left and something at the right edge, on one line (two if they do not fit). */
  pair(left: string, lr: WaitRole, right: string, rr: WaitRole, x = 8): void {
    this.texts.push({ text: left, x, y: this.y, role: lr });
    if (right && x + this.width(left) + 8 + this.width(right) > this.w - 8) this.y += this.line;
    if (right) this.texts.push({ text: right, x: this.w - 8, y: this.y, role: rr, right: true });
    this.y += this.line;
  }
  rule(): void {
    this.rules.push(this.y + 1);
    this.y += 5;
  }
  done(): WaitLayout {
    const x = Math.round((HUD_W - this.w) / 2);
    for (const t of [...this.texts, ...this.icons]) {
      t.x += x;
      t.y += TOP;
    }
    return { x, y: TOP, w: this.w, h: this.y + 2, size: 8 * this.scale, barH: this.barH, texts: this.texts, rules: this.rules.map((r) => r + TOP), icons: this.icons };
  }
}

/** The Reloj de Fichar's: the best time of each floor and of a whole run. `quip`: what it adds. */
export function timesLayout(p: Profile, quip: string, scale = 1): WaitLayout {
  // The Servicio Técnico is only on the sheet once somebody has been up there.
  const floors = TIMES_FLOORS.map((name, i) => ({ name, t: p.times[i + 1] })).filter((f, i) => i < 5 || f.t);
  const s = new Sheet(TIMES_TITLE, `${floors.filter((f) => f.t).length}/${floors.length}`, scale);
  floors.forEach((f, i) => s.pair(`${i + 1} · ${f.name}`, f.t ? 'text' : 'dim', f.t ? clock(f.t) : TIMES_EMPTY, f.t ? 'time' : 'dim'));
  s.rule();
  s.pair(TIMES_TOTAL, p.bestWin ? 'name' : 'dim', p.bestWin ? clock(p.bestWin) : TIMES_EMPTY, p.bestWin ? 'time' : 'dim');
  s.rule();
  s.put(scale > 1 ? TIMES_HINT : quip, 'foot');
  return s.done();
}

/** The Regalo's: the things to choose from, what each does, and the one chosen. */
export function giftLayout(p: Profile, prep: RunPrep, keys: KeyWords, scale = 1): WaitLayout {
  const s = new Sheet(GIFT_PANEL_TITLE, '', scale);
  if (scale === 1) {
    s.put(GIFT_PANEL_NOTE, 'text');
    s.rule();
  }
  const side = ICON * scale;
  const x = 8 + side + 8;
  for (const id of giftOffers(p)) {
    const def = ITEMS[id]!;
    const on = prep.gift === id;
    const top = s.y;
    s.pair(def.name, on ? 'chosen' : 'name', on ? GIFT_TAKEN : '', 'chosen', x);
    // What it does: good things in green, bad ones in red (with big text, only the chosen one's).
    if (scale === 1 || on) {
      let cx = x;
      for (const e of modifierLines(def.mod)) {
        const wd = s.width(e.text);
        if (cx > x && cx + wd > s.w - 8) {
          cx = x;
          s.y += s.line;
        }
        s.texts.push({ text: e.text, x: cx, y: s.y, role: e.good ? 'good' : 'bad' });
        cx += wd + 10 * scale;
      }
      s.y += s.line;
    }
    s.y = Math.max(s.y, top + side + 2);
    s.icons.push({ sprite: def.sprite, x: 8, y: top + Math.floor((s.y - top - side) / 2), zoom: scale, on });
    s.y += 3;
  }
  s.rule();
  s.pair(scale > 1 ? GIFT_PANEL_COST : prep.gift ? '' : GIFT_PANEL_NONE, 'foot', giftHint(keys), 'hint');
  return s.done();
}

/** The Buzón's: the suggestion it has, what it means, the prize and whether it is taken. */
export function suggestionLayout(p: Profile, prep: RunPrep, keys: KeyWords, scale = 1): WaitLayout {
  const def = suggestionOf(p);
  const on = prep.suggestion === def.id;
  const s = new Sheet(suggestionTitle(p.runs), suggestionDoneCount(p.suggestions.length, SUGGESTIONS.length), scale);
  s.put(def.text, 'name');
  s.y += 2;
  s.put(def.rule, 'text');
  s.put(`${PRIZE_LABEL}: ${prizeText(def.prize)}`, 'time');
  s.rule();
  s.pair(on ? SUGGESTION_TAKEN : '', 'chosen', suggestionHint(keys, on), 'hint');
  return s.done();
}
