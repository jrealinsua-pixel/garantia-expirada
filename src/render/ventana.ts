// M14c (a11): the plates, windows and bars of the interface in the new style. Everything on the
// screen that is not the world is the control panel of an old appliance: smoked glass in a steel
// bezel for the HUD, a screwed-on steel frame with hazard tape for the menus.
//
// Pure: it only needs something with `fillStyle` and `fillRect` (Phaser's Graphics in the game, a
// Canvas in tests/estilo-a11.test.ts). Content keeps the places it had: the frame is 3 px thick
// and the tape under it 4, so a window's text can start 8 px below its top edge.
import { INK, MATERIALS, mix, type Material } from '../art/paleta.ts';
import type { RGBA } from '../art/canvas.ts';
import type { Box } from './hud.ts';

export interface Pen {
  fillStyle(color: number, alpha?: number): Pen;
  fillRect(x: number, y: number, w: number, h: number): Pen;
}

export const rgb = (c: RGBA): number => (c[0] << 16) | (c[1] << 8) | c[2];
const tone = (m: Material, i: number): number => rgb(MATERIALS[m][i]!);

const INK_C = rgb(INK);
/** The smoked glass behind every text: the deepest tone of a screen, a touch bluer than ink. */
export const GLASS = rgb(mix(MATERIALS.pantalla[5]!, INK, 0.45));
/** The darker well things sit in. */
const WELL = rgb(mix(MATERIALS.pantalla[5]!, INK, 0.85));
export const UI = {
  gold: tone('amarillo', 1),
  goldDark: tone('amarillo', 3),
  cream: tone('crema', 2),
  paper: tone('crema', 0),
  grey: tone('acero', 3),
  dim: tone('acero', 4),
  teal: tone('cian', 2),
  good: 0x7ef0a0,
  bad: tone('rojo', 1),
} as const;

/** Thickness of a window's frame, and of the tape under its top side. */
export const FRAME = 3;
export const TAPE = 4;

/** A filled box with its four corner pixels missing (`cut` px along each side of the corner). */
function cutRect(g: Pen, x: number, y: number, w: number, h: number, cut = 1): void {
  for (let i = 0; i < cut; i++) {
    g.fillRect(x + cut - i, y + i, w - (cut - i) * 2, 1);
    g.fillRect(x + cut - i, y + h - 1 - i, w - (cut - i) * 2, 1);
  }
  g.fillRect(x, y + cut, w, h - cut * 2);
}

/** The four sides of a box one pixel thick, lit from the top left, without its corners. */
function bevel(g: Pen, x: number, y: number, w: number, h: number, lit: number, shade: number, alpha = 1): void {
  g.fillStyle(lit, alpha).fillRect(x + 1, y, w - 2, 1).fillRect(x, y + 1, 1, h - 2);
  g.fillStyle(shade, alpha).fillRect(x + 1, y + h - 1, w - 2, 1).fillRect(x + w - 1, y + 1, 1, h - 2);
}

/** A plate of the HUD: smoked glass (the room shows through a little) in a thin steel bezel. */
export function hudPlate(g: Pen, b: Box, alpha = 1, glass = 0.74): void {
  if (alpha <= 0) return;
  g.fillStyle(GLASS, glass * alpha);
  cutRect(g, b.x, b.y, b.w, b.h);
  bevel(g, b.x, b.y, b.w, b.h, tone('acero', 4), tone('acero', 6), 0.95 * alpha);
  // The glass catches the light along the top.
  g.fillStyle(tone('pantalla', 1), 0.28 * alpha).fillRect(b.x + 2, b.y + 1, b.w - 4, 1);
}

/** Slanted hazard tape, like the warehouse's: yellow a bit dirty, dark between, a light top edge. */
export function hazardTape(g: Pen, x: number, y: number, w: number, h: number = TAPE): void {
  g.fillStyle(tone('quemada', 4), 1).fillRect(x, y, w, h);
  const period = 10;
  for (let j = 0; j < h; j++) {
    g.fillStyle(tone('amarillo', j === 0 ? 1 : j === h - 1 ? 3 : 2), 1);
    for (let s = -period - j; s < w; s += period) {
      const a = Math.max(0, s);
      const e = Math.min(w, s + period / 2);
      if (e > a) g.fillRect(x + a, y + j, e - a, 1);
    }
  }
}

/** A cross-head screw, 3 px: `turn` picks which way its slot was left. */
function screw(g: Pen, x: number, y: number, turn: number): void {
  g.fillStyle(tone('acero', 5), 1).fillRect(x, y, 3, 3);
  g.fillStyle(tone('acero', 1), 1).fillRect(x, y, 2, 1).fillRect(x, y, 1, 2);
  g.fillStyle(INK_C, 1);
  if (turn % 2) g.fillRect(x + 1, y + 1, 2, 1);
  else g.fillRect(x + 1, y + 1, 1, 2);
}

export interface WindowOptions {
  /** The accent line inside the frame (gold by default; what it is about: red, teal...). */
  edge?: number;
  /** Hazard tape under the top side. */
  tape?: boolean;
  alpha?: number;
}

/** A window: a steel frame screwed on, an accent line inside it and dark glass. */
export function panel(g: Pen, x: number, y: number, w: number, h: number, o: WindowOptions = {}): void {
  const { edge = UI.gold, tape = true, alpha = 0.97 } = o;
  // A hard shadow below and to the right lifts it off whatever is behind.
  g.fillStyle(INK_C, 0.5).fillRect(x + 3, y + h + 1, w, 2).fillRect(x + w + 1, y + 3, 2, h - 2);
  g.fillStyle(INK_C, 1);
  cutRect(g, x - 1, y - 1, w + 2, h + 2, 2);
  g.fillStyle(tone('acero', 4), 1);
  cutRect(g, x, y, w, h, 1);
  bevel(g, x, y, w, h, tone('acero', 2), tone('acero', 5));
  // The glass, recessed: the frame's inner lip is dark on the lit side.
  const ix = x + FRAME - 1;
  const iy = y + FRAME - 1;
  const iw = w - (FRAME - 1) * 2;
  const ih = h - (FRAME - 1) * 2;
  g.fillStyle(INK_C, 1).fillRect(ix, iy, iw, ih);
  g.fillStyle(GLASS, alpha).fillRect(ix + 1, iy + 1, iw - 2, ih - 2);
  if (tape) {
    hazardTape(g, ix + 1, iy + 1, iw - 2);
    g.fillStyle(INK_C, 1).fillRect(ix + 1, iy + 1 + TAPE, iw - 2, 1);
  }
  // The accent: a thin line at the foot and a short one up each side from it.
  g.fillStyle(edge, 0.9).fillRect(ix + 1, iy + ih - 1, iw - 2, 1);
  if (!tape) g.fillRect(ix + 1, iy + 1, iw - 2, 1);
  g.fillStyle(edge, 0.45).fillRect(ix + 1, iy + ih - 11, 1, 10).fillRect(ix + iw - 2, iy + ih - 11, 1, 10);
  const turn = x + y + w;
  // Screw heads sit on a small plate at each corner.
  [[x, y], [x + w - 5, y], [x, y + h - 5], [x + w - 5, y + h - 5]].forEach(([sx, sy], i) => {
    g.fillStyle(tone('acero', 4), 1).fillRect(sx! + (sx === x ? 1 : 0), sy! + (sy === y ? 1 : 0), 4, 4);
    g.fillStyle(INK_C, 1).fillRect(sx === x ? x + 5 : x + w - 6, sy === y ? y + 2 : y + h - 5, 1, 3);
    g.fillStyle(INK_C, 1).fillRect(sx === x ? x + 2 : x + w - 5, sy === y ? y + 5 : y + h - 6, 3, 1);
    screw(g, sx! + 1, sy! + 1, turn + i);
  });
}

/** The description window: no tape and a thinner bezel, with `edge` all round (it is over the game). */
export function card(g: Pen, x: number, y: number, w: number, h: number, edge: number, alpha = 0.95): void {
  g.fillStyle(INK_C, 1);
  cutRect(g, x - 1, y - 1, w + 2, h + 2, 2);
  bevel(g, x, y, w, h, tone('acero', 3), tone('acero', 5));
  g.fillStyle(GLASS, alpha).fillRect(x + 1, y + 1, w - 2, h - 2);
  // Corner brackets in its colour, and a thin line along the foot.
  g.fillStyle(edge, 1);
  for (const [cx, cy, sx, sy] of [[x + 1, y + 1, 1, 1], [x + w - 2, y + 1, -1, 1], [x + 1, y + h - 2, 1, -1], [x + w - 2, y + h - 2, -1, -1]] as const) {
    g.fillRect(sx > 0 ? cx : cx - 6, cy, 7, 1);
    g.fillRect(cx, sy > 0 ? cy : cy - 4, 1, 5);
  }
  g.fillStyle(edge, 0.35).fillRect(x + 8, y + h - 2, w - 16, 1).fillRect(x + 8, y + 1, w - 16, 1);
}

/** A recessed well (behind an icon or a picture): dark lip above, light one below. */
export function well(g: Pen, x: number, y: number, w: number, h: number): void {
  g.fillStyle(WELL, 0.95).fillRect(x, y, w, h);
  bevel(g, x, y, w, h, INK_C, tone('acero', 5));
}

/** The line under the cursor in a list: a lit strip with a gold tab on its left. */
export function selected(g: Pen, x: number, y: number, w: number, h: number): void {
  g.fillStyle(tone('pantalla', 3), 1).fillRect(x, y, w, h);
  g.fillStyle(tone('pantalla', 2), 1).fillRect(x, y, w, 1);
  g.fillStyle(UI.gold, 1).fillRect(x, y, 2, h);
  g.fillStyle(UI.goldDark, 1).fillRect(x, y + h - 1, 2, 1);
}

/** A groove between two parts of a window (vertical if it is taller than wide). */
export function groove(g: Pen, x: number, y: number, len: number, vertical = false): void {
  g.fillStyle(INK_C, 1).fillRect(x, y, vertical ? 1 : len, vertical ? len : 1);
  g.fillStyle(tone('acero', 5), 1).fillRect(x + (vertical ? 1 : 0), y + (vertical ? 0 : 1), vertical ? 1 : len, vertical ? len : 1);
}

/** A scroll bar 3 px wide: its track and the thumb, `at` and `size` px along it. */
export function scrollBar(g: Pen, x: number, y: number, h: number, at: number, size: number): void {
  g.fillStyle(INK_C, 1).fillRect(x, y, 3, h);
  g.fillStyle(tone('pantalla', 4), 1).fillRect(x + 1, y, 1, h);
  g.fillStyle(tone('amarillo', 2), 1).fillRect(x, at, 3, size);
  g.fillStyle(UI.gold, 1).fillRect(x, at, 1, size);
  g.fillStyle(UI.goldDark, 1).fillRect(x + 2, at, 1, size).fillRect(x, at + size - 1, 3, 1);
}

/** Three tones of a gauge's liquid: light on top, body, shade at the foot. */
export type GaugeTones = readonly [number, number, number];
export const GAUGE: Record<'rojo' | 'amarillo' | 'verde' | 'blanco' | 'cian', GaugeTones> = {
  rojo: [tone('rojo', 1), tone('rojo', 2), tone('rojo', 4)],
  amarillo: [tone('amarillo', 0), tone('amarillo', 1), tone('amarillo', 3)],
  verde: [tone('verde', 1), tone('verde', 2), tone('verde', 4)],
  blanco: [0xffffff, tone('crema', 0), tone('crema', 2)],
  cian: [tone('cian', 1), tone('cian', 2), tone('cian', 4)],
};

/** A stretch of a gauge: `w` px of liquid in three tones. */
export function fillGauge(g: Pen, x: number, y: number, w: number, h: number, t: GaugeTones): void {
  if (w <= 0) return;
  g.fillStyle(t[1], 1).fillRect(x, y, w, h);
  g.fillStyle(t[0], 1).fillRect(x, y, w, 1);
  if (h > 2) g.fillStyle(t[2], 1).fillRect(x, y + h - 1, w, 1);
}

/** The empty tube of a gauge with its steel bezel (2 px round it). */
export function gaugeTube(g: Pen, x: number, y: number, w: number, h: number): void {
  g.fillStyle(INK_C, 0.95);
  cutRect(g, x - 2, y - 2, w + 4, h + 4);
  bevel(g, x - 2, y - 2, w + 4, h + 4, tone('acero', 3), tone('acero', 5));
  g.fillStyle(tone('rojo', 5), 0.75).fillRect(x, y, w, h);
  g.fillStyle(INK_C, 0.6).fillRect(x, y, w, 1);
}

/**
 * The active item's battery, a column of `charges` cells right of its slot: `lit` of them on
 * (amber while it charges, green when full), with the pole on top.
 */
export function battery(g: Pen, x: number, y: number, h: number, charges: number, lit: number): void {
  g.fillStyle(INK_C, 1).fillRect(x, y, 6, h).fillRect(x + 1, y - 2, 4, 2);
  g.fillStyle(tone('acero', 2), 1).fillRect(x + 2, y - 1, 2, 1);
  g.fillStyle(tone('acero', 5), 1).fillRect(x + 1, y, 4, 1);
  const inner = h - 2;
  const ready = lit >= charges;
  for (let i = 0; i < charges; i++) {
    // The cells share the column out to the pixel, whatever their number.
    const bottom = y + 1 + inner - Math.round((i * inner) / charges);
    const top = y + 1 + inner - Math.round(((i + 1) * inner) / charges);
    const ch = Math.max(1, bottom - top - 1);
    if (i < lit) fillGauge(g, x + 1, bottom - ch, 4, ch, ready ? GAUGE.verde : GAUGE.amarillo);
    else g.fillStyle(tone('pantalla', 3), 1).fillRect(x + 1, bottom - ch, 4, ch);
  }
}

/**
 * A printed form (the return slip, the report of a run, the papers on the Mostrador's wall): dark
 * glass with a border of the form's own colour `edge` and its header bar in `bar`, `barH` px tall,
 * with the tear-off holes along its foot.
 */
export function formSheet(g: Pen, b: Box, barH: number, edge: RGBA, bar: RGBA): void {
  const lit = MATERIALS.crema[0]!;
  g.fillStyle(INK_C, 0.5).fillRect(b.x + 3, b.y + b.h + 1, b.w, 2).fillRect(b.x + b.w + 1, b.y + 3, 2, b.h - 2);
  g.fillStyle(INK_C, 1);
  cutRect(g, b.x - 1, b.y - 1, b.w + 2, b.h + 2, 2);
  g.fillStyle(GLASS, 0.97).fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  bevel(g, b.x, b.y, b.w, b.h, rgb(mix(edge, lit, 0.2)), rgb(mix(edge, INK, 0.35)));
  g.fillStyle(rgb(bar), 1).fillRect(b.x + 1, b.y + 1, b.w - 2, barH);
  g.fillStyle(rgb(mix(bar, lit, 0.4)), 1).fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
  g.fillStyle(rgb(mix(bar, INK, 0.45)), 1).fillRect(b.x + 1, b.y + barH, b.w - 2, 1);
  for (let x = b.x + 5; x < b.x + b.w - 5; x += 5) g.fillStyle(rgb(mix(bar, INK, 0.6)), 1).fillRect(x, b.y + barH + 1, 2, 1);
}

/** 0xrrggbb to a colour of the art. */
export const colour = (c: number): RGBA => [(c >> 16) & 255, (c >> 8) & 255, c & 255, 255];
