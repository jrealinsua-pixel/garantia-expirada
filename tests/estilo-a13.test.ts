// M14c (a13): the ten weapons in the new style (tools/sprites/armas-nuevo.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Canvas } from '../src/art/canvas.ts';
import { INK, MATERIALS } from '../src/art/paleta.ts';
import { Paint, legibility, silhouetteOverlap } from '../src/art/pintor.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { GLOSSARY, pictureScale } from '../src/render/glosario.ts';
import { GUN_GRIP, GUN_H, GUN_W } from '../src/render/hud.ts';
import { MUZZLE } from '../src/sim/world.ts';
import { GUNS, pixels } from '../tools/sprites/armas-nuevo.ts';
import { allSheets } from '../tools/sprites/build.ts';

const guns = Object.entries(GUNS).map(([key, make]) => [key, make()] as const);
const solid = (cv: Canvas, x: number, y: number): boolean => cv.get(x, y)[3] === 255;

test('estilo a13: las diez armas del juego tienen su dibujo nuevo, todas del mismo tamaño', () => {
  assert.deepEqual(Object.values(WEAPONS).map((w) => w.look.sprite).sort(), Object.keys(GUNS).sort());
  const sheets = allSheets();
  for (const [key, cv] of guns) {
    assert.deepEqual([cv.w, cv.h], [GUN_W, GUN_H], key);
    assert.deepEqual([sheets[key]!.frameW, sheets[key]!.frameH], [GUN_W, GUN_H], key);
  }
});

test('estilo a13: la mano sigue a la misma distancia de la boca y agarra arma, no aire', () => {
  // The sprite ends where the bullets come out (the mouth), and the hand is MUZZLE behind it.
  assert.ok(Math.abs(GUN_W - 0.5 - GUN_GRIP.x - MUZZLE) <= 1);
  for (const [key, cv] of guns) {
    let under = 0;
    for (let y = 9; y < GUN_H; y++) for (let x = 7; x <= 13; x++) if (solid(cv, x, y)) under++;
    assert.ok(under >= 12, `${key}: ${under} píxeles bajo la mano`);
    let front = 0;
    for (let x = 0; x < GUN_W; x++) for (let y = 0; y < GUN_H; y++) if (solid(cv, x, y)) front = x;
    assert.ok(front >= GUN_W - 2, `${key}: la boca se queda en la columna ${front}`);
  }
});

test('estilo a13: se leen sobre el suelo, con todos los tonos de la paleta nueva', () => {
  const palette = new Set(Object.values(MATERIALS).flatMap((r) => r.map((c) => c.slice(0, 3).join())));
  for (const [key, cv] of guns) {
    const l = legibility(cv, MATERIALS.suelo[2]!);
    assert.ok(l.darkEdge >= 0.8, `${key}: borde oscuro ${l.darkEdge.toFixed(2)}`);
    assert.ok(l.edgeContrast >= 1.6, `${key}: contraste del borde ${l.edgeContrast.toFixed(2)}`);
    assert.ok(l.melts <= 0.34, `${key}: se funde un ${Math.round(l.melts * 100)} %`);
    assert.ok(l.colours >= 10, `${key}: solo ${l.colours} tonos`);
    let own = 0;
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) if (palette.has(cv.get(x, y).slice(0, 3).join())) own++;
    assert.ok(own > l.area * 0.6, `${key}: ${own} de ${l.area} píxeles son de la paleta`);
    assert.ok([...Array(cv.w * cv.h).keys()].some((i) => cv.get(i % cv.w, Math.floor(i / cv.w)).slice(0, 3).join() === INK.slice(0, 3).join()), `${key}: sin tinta`);
  }
});

test('estilo a13: ninguna arma se confunde con otra por su silueta', () => {
  for (let i = 0; i < guns.length; i++) {
    for (let j = i + 1; j < guns.length; j++) {
      const o = silhouetteOverlap(guns[i]![1], guns[j]![1]);
      assert.ok(o < 0.85, `${guns[i]![0]} y ${guns[j]![0]}: ${o.toFixed(2)}`);
    }
  }
});

test('estilo a13: en el glosario caben a la escala más grande', () => {
  assert.equal(pictureScale(GUN_W, GUN_H), 4);
  assert.ok(GUN_W * 4 <= GLOSSARY.picW);
});

test('estilo a13: las letras de un dibujo tienen que estar en su clave', () => {
  assert.throws(() => pixels(new Paint(4, 4), 0, 0, ['x'], {}), /«x»/);
});
