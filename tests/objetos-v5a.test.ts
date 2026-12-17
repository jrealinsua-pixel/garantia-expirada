// M14 (v5a): five items that bring the rules of the new weapons (v1) to any weapon, in small. With the
// weapon the rule comes from, they add up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modifierLines } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { ITEMS, itemsUpTo } from '../src/data/items.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { moddedWeapon } from '../src/sim/mods.ts';
import { createWorld, DT, giveItem, giveWeapon, HAND_HEIGHT, NO_INPUT, spawnEnemy, step, SWAP_TIME } from '../src/sim/world.ts';
import type { Enemy, SimEvent, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { 'palomitas-microondas': 1, 'enganche-farola': 2, 'canica-perdida': 3, 'modo-reposo': 4, 'devolucion-gratuita': 5 };
const ticks = (s: number): number => Math.ceil(s / DT);
const mine = (w: World): World['bullets'] => w.bullets.filter((b) => b.owner === 'player');

/** The test room, empty, the toaster with `weapon` in hand and these items. */
function range(seed: string, weapon: string, ...items: string[]): World {
  const w = createWorld({ seed, noEnemies: true });
  w.room.props = [];
  w.pickups = [];
  w.dummies = [];
  w.noDamage = true;
  w.player.x = 120;
  w.player.y = 200;
  if (weapon !== 'secador') giveWeapon(w, weapon);
  for (const id of items) giveItem(w, id);
  for (let i = 0; i < ticks(SWAP_TIME) + 2; i++) step(w, NO_INPUT);
  return w;
}

function still(w: World, dx: number, dy = 0): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp: 1e6, knockbackScale: 0 }, w.player.x + dx, w.player.y + dy);
  w.enemies.push(en);
  return en;
}

/** One shot to the right and then `secs` without firing, the enemies held still; returns the events. */
function shoot(w: World, secs: number, aimX = w.player.x + 300): SimEvent[] {
  const seen: SimEvent[] = [];
  const at = w.enemies.map((en) => [en, en.x, en.y] as const);
  for (let i = 0; i < ticks(secs); i++) {
    for (const [en, x, y] of at) Object.assign(en, { x, y, vx: 0, vy: 0, state: 'idle', until: 1e6 });
    step(w, { ...NO_INPUT, fire: i === 0, aimX, aimY: w.player.y - HAND_HEIGHT });
    seen.push(...w.events);
  }
  return seen;
}

test('v5a: cada uno desde su planta, y su ficha dice lo que da y lo que quita', () => {
  for (const [id, level] of Object.entries(LEVELS)) {
    assert.ok(itemsUpTo(level).includes(id) && (level === 1 || !itemsUpTo(level - 1).includes(id)), `${id}: planta ${level}`);
    const lines = modifierLines(ITEMS[id]!.mod);
    assert.ok(lines.some((l) => l.good) && lines.some((l) => !l.good), `${id}: ${lines.map((l) => l.text).join(' / ')}`);
    assert.ok(ITEMS[id]!.name.split(' ').length <= 4, id);
  }
});

test('Palomitas de Microondas: cualquier bala acaba en tres; con la Palomitera, se suman', () => {
  const w = range('v5-palomitas', 'secador', 'palomitas-microondas');
  const ev = shoot(w, 2);
  const pop = ev.filter((e) => e.type === 'pop');
  assert.ok(pop.length === 1 && pop[0]!.type === 'pop' && pop[0]!.count === 3);
  assert.equal(moddedWeapon(WEAPONS.palomitera!, [ITEMS['palomitas-microondas']!.mod]).bullets!.pop!.count, 9);
});

test('Enganche a la Farola: la corriente salta a uno más; con el Ladrón, a tres', () => {
  const w = range('v5-farola', 'secador', 'enganche-farola');
  const [a, b, c] = [still(w, 60), still(w, 60, 50), still(w, 60, 100)];
  shoot(w, 0.6);
  assert.ok(a!.damageTaken > 0 && Math.abs(b!.damageTaken - a!.damageTaken * 0.5) < 1e-9 && c!.damageTaken === 0);
  assert.equal(moddedWeapon(WEAPONS.ladron!, [ITEMS['enganche-farola']!.mod]).bullets!.arc!.jumps, 3);
});

test('Canica Perdida: un rebote que pega más; con el Manual, dos que pegan más', () => {
  const best = (...items: string[]): number => {
    const w = range('v5-canica', 'secador', ...items);
    w.player.x = 60;
    let top = 0;
    const seen = (): void => mine(w).forEach((b) => { top = Math.max(top, b.damage); });
    for (let i = 0; i < ticks(3); i++) {
      step(w, { ...NO_INPUT, fire: i === 0, aimX: 0, aimY: w.player.y - HAND_HEIGHT });
      seen();
    }
    return top;
  };
  const base = best('manual');
  assert.ok(Math.abs(best('canica-perdida') - base * 1.3) < 1e-9);
  const b = moddedWeapon(WEAPONS.secador!, [ITEMS['canica-perdida']!.mod, ITEMS.manual!.mod]).bullets!;
  assert.deepEqual([b.bounce, b.rise!.max], [3, 2]);
});

test('Modo Reposo: tras 1,4 s sin disparar, avisa y la siguiente casi dobla; la de después, no', () => {
  const w = range('v5-reposo', 'secador', 'modo-reposo');
  const first = shoot(w, 0.5);
  assert.ok(!first.some((e) => e.type === 'rested'));
  const d = w.player.weapon.def.damage;
  step(w, { ...NO_INPUT, fire: true, aimX: 400, aimY: 190 });
  assert.ok(mine(w).every((b) => !b.rested));
  let told = 0;
  for (let i = 0; i < ticks(2); i++) {
    step(w, NO_INPUT);
    told += w.events.filter((e) => e.type === 'rested').length;
  }
  assert.equal(told, 1, 'avisa una vez');
  shoot(w, DT);
  const b = mine(w).find((x) => x.rested)!;
  assert.ok(Math.abs(b.damage - d * 1.8) < 1e-9);
});

test('Devolución Gratuita: todas vuelven y hieren dos veces, pero la munición gastada, gastada está', () => {
  for (const id of ['secador', 'grapadora', 'plancha', 'soldador']) {
    const w = range(`v5-devolucion-${id}`, id, 'devolucion-gratuita');
    const en = still(w, 45);
    const ammo = w.player.weapon.ammo;
    const ev = shoot(w, 2.5);
    assert.ok(ev.filter((e) => e.type === 'hit').length >= 2, id);
    assert.ok(en.damageTaken > 0 && w.player.weapon.ammo === ammo - 1, `${id}: ${w.player.weapon.ammo} de ${ammo}`);
    assert.equal(mine(w).length, 0, `${id}: no queda ninguna por ahí`);
  }
});
