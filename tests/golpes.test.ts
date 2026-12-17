import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textWidth } from '../src/art/font.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { downReport, hurtLine, REPORT_HURTS } from '../src/data/texts.ts';
import { valueWidth } from '../src/render/form.ts';
import { createWorld, hurtPlayer } from '../src/sim/world.ts';

const name = (id: string): string | undefined => ENEMIES[id]?.name;

test('el mundo apunta quién da cada golpe, también los que cubre la garantía', () => {
  const w = createWorld({ seed: 'golpes', room: 'sala-pruebas' });
  const hit = (by: string): void => {
    w.player.invulnerable = 0;
    hurtPlayer(w, 1, -1, 1, 0, { by, how: 'bullet' });
  };
  w.player.shield = 1;
  hit('bombilla');
  hit('bombilla');
  hit('regleta');
  // Blinking, it is not hit.
  hurtPlayer(w, 1, -1, 1, 0, { by: 'polilla', how: 'contact' });
  assert.deepEqual(w.hurtsBy, { bombilla: 2, regleta: 1 });
});

test('la línea de golpes: el peor primero, y lo que no cabe o no tiene nombre, en «Otros»', () => {
  const all = (): boolean => true;
  assert.equal(hurtLine({ polilla: 1, bombilla: 3 }, name, all), 'Bombilla de Bajo Consumo 3 · Polilla Fiel 1');
  assert.equal(hurtLine({ polilla: 1, desconocido: 2, regleta: 2 }, name, all), 'Regleta 2 · Polilla Fiel 1 · Otros 2');
  assert.equal(hurtLine({ polilla: 1, bombilla: 3, regleta: 2 }, name, (t) => t.length < 40), 'Bombilla de Bajo Consumo 3 · Otros 3');
  assert.equal(hurtLine({ desconocido: 1 }, name, all), 'Otros 1');
  assert.equal(hurtLine({}, name, all), '');
});

test('el enemigo de nombre más largo cabe con sus golpes en su línea', () => {
  for (const [id, e] of Object.entries(ENEMIES)) {
    const line = hurtLine({ [id]: 9 }, name, (t) => textWidth(t) <= valueWidth(1));
    assert.ok(line.startsWith(e.name), `${e.name}: «${line}»`);
  }
  const lines = downReport({ by: 'bombilla', how: 'bullet', room: 'Sala', seconds: 9, kills: 1, coupons: 0, hurts: 'Polilla Fiel 1' }, () => 0);
  assert.deepEqual(lines[3], { label: REPORT_HURTS, text: 'Polilla Fiel 1' });
});
