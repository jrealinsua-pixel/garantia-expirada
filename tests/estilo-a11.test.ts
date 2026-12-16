// M14c (a11a) y (a11b): los iconos del marcador y las placas, ventanas y barras de la interfaz.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { contrast, MATERIALS } from '../src/art/paleta.ts';
import { silhouetteOverlap } from '../src/art/pintor.ts';
import { HEART_X, hudLayout } from '../src/render/hud.ts';
import { battery, card, colour, fillGauge, formSheet, GAUGE, gaugeTube, GLASS, hazardTape, hudPlate, panel, type Pen, scrollBar, selected, UI, well } from '../src/render/ventana.ts';
import * as ui from '../tools/sprites/interfaz-nuevo.ts';

/** A Pen on a Canvas; it remembers how far it painted. */
function pen(w: number, h: number): { g: Pen; cv: Canvas; out: { x0: number; y0: number; x1: number; y1: number } } {
  const cv = new Canvas(w, h);
  const out = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  let c: RGBA = [0, 0, 0, 255];
  const g: Pen = {
    fillStyle(color, alpha = 1) {
      c = [(color >> 16) & 255, (color >> 8) & 255, color & 255, Math.round(alpha * 255)];
      return g;
    },
    fillRect(x, y, rw, rh) {
      assert.ok([x, y, rw, rh].every(Number.isInteger), `rectángulo fuera de la rejilla: ${[x, y, rw, rh].join()}`);
      assert.ok(rw >= 0 && rh >= 0, 'rectángulo del revés');
      out.x0 = Math.min(out.x0, x);
      out.y0 = Math.min(out.y0, y);
      out.x1 = Math.max(out.x1, x + rw);
      out.y1 = Math.max(out.y1, y + rh);
      cv.rect(x, y, rw, rh, c);
      return g;
    },
  };
  return { g, cv, out };
}
const frame = (s: Canvas, w: number, k: number): Canvas => {
  const out = new Canvas(w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < w; x++) out.put(x, y, s.get(k * w + x, y));
  return out;
};
/** Mean colour of the opaque pixels. */
const mean = (cv: Canvas): RGBA => {
  let n = 0;
  const t = [0, 0, 0];
  for (const row of cv.p) for (const c of row) if (c[3] === 255) { n++; t[0]! += c[0]; t[1]! += c[1]; t[2]! += c[2]; }
  return [t[0]! / n, t[1]! / n, t[2]! / n, 255];
};
const dist = (a: RGBA, b: RGBA): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('los iconos tienen su tamaño y los corazones se distinguen: lleno, medio, vacío y los prestados', () => {
  const hearts = ui.makeHearts();
  assert.deepEqual([hearts.w, hearts.h], [ui.HEART_W * 3, ui.HEART_H]);
  for (const s of [ui.makeShieldHearts(), ui.makeTurboHud(), ui.makeSurgeHud()]) assert.deepEqual([s.w, s.h], [ui.HEART_W * 2, ui.HEART_H]);
  const whole = [0, 1, 2].map((k) => frame(hearts, ui.HEART_W, k));
  // The three states share their silhouette: the row of hearts does not dance.
  assert.equal(silhouetteOverlap(whole[0]!, whole[2]!), 1);
  assert.equal(silhouetteOverlap(whole[0]!, whole[1]!), 1);
  const kinds = [whole[0]!, whole[1]!, whole[2]!, frame(ui.makeShieldHearts(), ui.HEART_W, 0), frame(ui.makeTurboHud(), ui.HEART_W, 0), frame(ui.makeSurgeHud(), ui.HEART_W, 0)].map(mean);
  for (let i = 0; i < kinds.length; i++) for (let j = i + 1; j < kinds.length; j++) assert.ok(dist(kinds[i]!, kinds[j]!) > 18, `${i} y ${j} se confunden`);
  // A torn warranty loses its right side.
  const torn = frame(ui.makeShieldHearts(), ui.HEART_W, 1);
  assert.equal(torn.get(ui.HEART_W - 2, 3)[3], 0);
});

test('en el marcador, los corazones vecinos comparten como mucho la columna del contorno', () => {
  const l = hudLayout({ hearts: 10, shields: 3, coupons: 0, tickets: 0, hasActive: true, items: 0, magazine: 10, mapW: 0, mapH: 0, hint: null });
  assert.equal(l.hearts[0]!.x, HEART_X);
  const xs = [...l.hearts, ...l.shields].map((p) => p.x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i]! - xs[i - 1]! >= ui.HEART_W - 1);
  assert.ok(l.shields[0]!.x >= l.hearts[9]!.x + ui.HEART_W, 'lo prestado va aparte');
});

test('los textos se leen sobre el cristal de las placas y las ventanas', () => {
  const glass = colour(GLASS);
  for (const [name, c] of Object.entries(UI)) {
    if (name === 'goldDark') continue;
    const min = name === 'dim' ? 2.5 : 4.5;
    assert.ok(contrast(colour(c), glass) >= min, `${name}: ${contrast(colour(c), glass).toFixed(2)}`);
  }
  assert.ok(contrast(colour(UI.gold), MATERIALS.pantalla[3]!) >= 4.5, 'el oro sobre la línea elegida');
});

test('cada pieza pinta dentro de su sitio, a cualquier tamaño', () => {
  for (const [w, h] of [[200, 120], [460, 254], [61, 37]] as const) {
    const near = (o: { x0: number; y0: number; x1: number; y1: number }, pad: number, what: string): void =>
      assert.ok(o.x0 >= 10 - pad && o.y0 >= 10 - pad && o.x1 <= 10 + w + 3 && o.y1 <= 10 + h + 3, `${what} se sale a ${w} × ${h}`);
    const a = pen(w + 20, h + 20);
    panel(a.g, 10, 10, w, h);
    near(a.out, 1, 'la ventana');
    const b = pen(w + 20, h + 20);
    card(b.g, 10, 10, w, h, UI.gold);
    near(b.out, 1, 'la ficha');
    const c = pen(w + 20, h + 20);
    hudPlate(c.g, { x: 10, y: 10, w, h });
    near(c.out, 0, 'la placa');
    assert.equal(c.cv.get(10, 10)[3], 0, 'las esquinas de la placa van cortadas');
    const d = pen(w + 20, h + 20);
    formSheet(d.g, { x: 10, y: 10, w, h }, 13, colour(UI.bad), colour(UI.bad));
    near(d.out, 1, 'el parte');
    const e = pen(w + 20, h + 20);
    hazardTape(e.g, 10, 10, w);
    assert.ok(e.out.x0 >= 10 && e.out.x1 <= 10 + w, 'la cinta se sale');
    const f = pen(w + 20, h + 20);
    well(f.g, 10, 10, w, h);
    selected(f.g, 10, 10, w, 13);
    assert.deepEqual([f.out.x0, f.out.x1], [10, 10 + w]);
  }
});

test('la pila del objeto activo y las barras dicen lo que hay', () => {
  for (const charges of [1, 2, 3, 4, 5, 6, 8]) {
    const lit = (n: number): number => {
      const p = pen(20, 30);
      battery(p.g, 5, 8, 17, charges, n);
      assert.ok(p.out.y0 >= 6 && p.out.y1 <= 25 && p.out.x0 >= 5 && p.out.x1 <= 11, `la pila de ${charges} se sale`);
      const on: readonly number[] = n >= charges ? GAUGE.verde : GAUGE.amarillo;
      let rows = 0;
      for (let y = 0; y < 30; y++) {
        const c = p.cv.get(7, y);
        if (on.includes((c[0] << 16) | (c[1] << 8) | c[2])) rows++;
      }
      return rows;
    };
    for (let n = 0; n < charges; n++) assert.ok(lit(n + 1) > lit(n), `${n + 1} de ${charges} no se nota`);
    assert.equal(lit(0), 0);
  }
  const p = pen(120, 20);
  gaugeTube(p.g, 10, 8, 100, 5);
  fillGauge(p.g, 10, 8, 0, 5, GAUGE.rojo);
  const empty = p.cv.get(10, 10);
  fillGauge(p.g, 10, 8, 40, 5, GAUGE.rojo);
  assert.ok(dist(p.cv.get(49, 10), empty) > 60 && dist(p.cv.get(50, 10), empty) === 0, 'la vida acaba donde toca');
  const s = pen(20, 60);
  scrollBar(s.g, 5, 5, 50, 20, 10);
  assert.deepEqual([s.out.y0, s.out.y1], [5, 55]);
});
