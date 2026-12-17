// M14c (a9c): the Mostrador and the machines in the new style (tools/sprites/mostrador-nuevo.ts and
// maquinas-nuevo.ts): only palette colours, a closed dark outline, and the geometry the game counts on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allSheets } from '../tools/sprites/build.ts';
import { BOARD_CARDS, BOARD_H, BOARD_W, FACE_BACK, FACE_H, FACE_W } from '../src/art/hub.ts';
import type { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS, SHINE, contrast, hueSat, luminance, mix } from '../src/art/paleta.ts';
import { legibility } from '../src/art/pintor.ts';
import { Canvas as Cv } from '../src/art/canvas.ts';

const S = allSheets();
const FLOOR = MATERIALS.suelo[2]!;
const key = (c: readonly number[]): string => c.join(',');
/** Frame `i` of a sheet. */
function frame(k: string, i = 0): Canvas {
  const s = S[k]!;
  const out = new Cv(s.frameW, s.frameH);
  for (let y = 0; y < s.frameH; y++) for (let x = 0; x < s.frameW; x++) out.put(x, y, s.canvas.get(i * s.frameW + x, y));
  return out;
}
const count = (k: string): number => S[k]!.canvas.w / S[k]!.frameW;
const equal = (a: Canvas, b: Canvas): boolean => a.p.every((r, y) => r.every((c, x) => key(c) === key(b.get(x, y))));

const STANDING = ['caja-devoluciones', 'chatarrero', 'turnos', 'archivador', 'poste', 'autocobro'];
const HUNG = ['tablon', 'telefono', 'cartel-mercancia'];
const LIFTS = ['montacargas', 'montacargas-servicio'];

test('estilo a9c: solo colores de la paleta (y sus contornos)', () => {
  const ok = new Set([key(INK), key(SHINE), ...Object.values(MATERIALS).flatMap((R) => [...R.map(key), key(mix(R[R.length - 1]!, INK, 0.45))])]);
  ok.add(key(mix(MATERIALS.pantalla[1]!, SHINE, 0.2)));
  for (const k of [...STANDING, ...HUNG, ...LIFTS, 'mostrador', 'cinta-cola', 'cinta-almacen', 'cita-previa', 'cita-marcas', 'cita-sello', 'fichas-tablon']) {
    for (const row of S[k]!.canvas.p) for (const c of row) if (c[3] > 0) assert.ok(c[3] === 255 && ok.has(key(c)), `${k}: ${key(c)}`);
  }
});

test('estilo a9c: se leen sobre el suelo, con el contorno cerrado', () => {
  for (const k of [...STANDING, ...LIFTS]) {
    for (let i = 0; i < count(k); i++) {
      const l = legibility(frame(k, i), FLOOR);
      assert.ok(l.darkEdge >= 0.8, `${k} ${i}: borde oscuro ${l.darkEdge.toFixed(2)}`);
      assert.ok(l.edgeContrast >= 1.6, `${k} ${i}: contraste ${l.edgeContrast.toFixed(2)}`);
      assert.ok(l.melts < 0.34, `${k} ${i}: se funde ${l.melts.toFixed(2)}`);
    }
  }
  // The outline never falls off the frame: a lit pixel on the border would be cut.
  for (const k of [...STANDING, ...HUNG, ...LIFTS]) {
    for (let i = 0; i < count(k); i++) {
      const f = frame(k, i);
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        if ((x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) && f.get(x, y)[3] > 0) assert.ok(luminance(f.get(x, y)) < 0.04, `${k} ${i}: cortado en ${x},${y}`);
      }
    }
  }
});

test('estilo a9c: los tres tramos del mostrador empalman, también con el de la Caja', () => {
  const [l, m, r] = [frame('mostrador', 0), frame('mostrador', 1), frame('mostrador', 2)];
  const till = frame('caja-devoluciones');
  const dx = (till.w - m.w) / 2;
  assert.equal(dx % 1, 0);
  for (let y = 10; y < m.h; y++) {
    for (const [a, b, who] of [[l, m, 'izquierda-medio'], [m, r, 'medio-derecha']] as const) {
      assert.ok(a.get(23, y)[3] === 255 && b.get(0, y)[3] === 255, `hueco en ${who}, fila ${y}`);
    }
    // Under the register the Caja's stretch is the plain middle one.
    if (y > 20) assert.equal(key(till.get(dx + 11, till.h - m.h + y)), key(m.get(11, y)));
  }
});

test('estilo a9c: la Caja y el autocobro cambian de cara, y el autocobro se pone rojo al negarse', () => {
  assert.ok(!equal(frame('caja-devoluciones', 0), frame('caja-devoluciones', 1)));
  assert.equal(count('autocobro'), 3);
  const reds = (i: number): number => frame('autocobro', i).p.slice(0, 18).flat().filter((c) => c[3] > 0 && MATERIALS.rojo.some((r) => key(r) === key(c))).length;
  assert.ok(reds(0) < 10 && reds(1) < 10 && reds(2) > 100, `${reds(0)} ${reds(1)} ${reds(2)}`);
});

test('estilo a9c: las caras del tablón caben en su tarjeta y las siluetas se distinguen del fondo', () => {
  assert.equal(S['fichas-tablon']!.frameW, FACE_W);
  assert.equal(S['fichas-tablon']!.frameH, FACE_H);
  assert.equal(count('fichas-tablon'), 10);
  const back = MATERIALS.vidrio[4]!;
  assert.equal(FACE_BACK, (back[0] << 16) | (back[1] << 8) | back[2]);
  assert.ok(contrast(MATERIALS.goma[5]!, back) > 3);
  const board = S.tablon!.canvas;
  assert.deepEqual([board.w, board.h], [BOARD_W, BOARD_H]);
  for (const [i, c] of BOARD_CARDS.entries()) {
    for (let y = 0; y < FACE_H; y++) for (let x = 0; x < FACE_W; x++) assert.equal(key(board.get(c.x + x, c.y + y)), key(back), `tarjeta ${i}`);
    const [face, shape] = [frame('fichas-tablon', i), frame('fichas-tablon', 5 + i)];
    for (let y = 0; y < FACE_H; y++) for (let x = 0; x < FACE_W; x++) assert.equal(face.get(x, y)[3], shape.get(x, y)[3]);
  }
});

test('estilo a9c: la cinta corre sin saltos: tras sus cuatro fotogramas vuelve a empezar 8 px más arriba', () => {
  // Frame k + 1 is frame k moved 2 px up, on the rubber (the edges do not move).
  const f = [0, 1, 2, 3].map((i) => frame('cinta-almacen', i));
  let same = 0;
  let all = 0;
  for (let k = 0; k < 4; k++) for (let y = 0; y < 20; y++) for (let x = 8; x < 40; x++) {
    all++;
    if (key(f[(k + 1) % 4]!.get(x, y)) === key(f[k]!.get(x, y + 2))) same++;
  }
  assert.ok(same / all > 0.98, `${same}/${all}`);
});

test('estilo a9c: el montacargas listo enciende la flecha y el piloto verde', () => {
  for (const k of LIFTS) {
    const green = (i: number): number => frame(k, i).p.flat().filter((c) => c[3] > 0 && hueSat(c).s > 0.4 && hueSat(c).h > 80 && hueSat(c).h < 150).length;
    assert.ok(green(1) > green(0), k);
    const lit = (i: number): number => frame(k, i).p.flat().filter((c) => key(c) === key(MATERIALS.amarillo[1]!)).length;
    assert.ok(lit(0) === 0 && lit(1) > 10, k);
  }
});
