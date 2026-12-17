// M14 (v1): five new weapons, each with something no other does. The Palomitera's kernels pop into a ring
// of popcorn; the Videoclub's discs come back; the Ladrón's current jumps; the Chicles bounce and
// hit harder each time; the Cafetera is held and let go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weaponLines, weaponProfile } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../src/data/weapons.ts';
import { SFX } from '../src/audio/synth.ts';
import { isWallAt } from '../src/sim/room.ts';
import { addModifier, createWorld, DT, giveWeapon, HAND_HEIGHT, NO_INPUT, POP_RADIUS, spawnEnemy, step, SWAP_TIME } from '../src/sim/world.ts';
import type { Enemy, Input, SimEvent, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { palomitera: 1, videoclub: 2, ladron: 2, chicles: 3, cafetera: 4 };
const ticks = (s: number): number => Math.ceil(s / DT);

/** The test room with nothing in the way, the toaster holding `weapon` (ready to fire). */
function range(seed: string, weapon: string): World {
  const w = createWorld({ seed, noEnemies: true });
  w.room.props = [];
  w.pickups = [];
  w.noDamage = true;
  w.dummies = [];
  w.player.x = 120;
  w.player.y = 200;
  giveWeapon(w, weapon);
  for (let i = 0; i < ticks(SWAP_TIME) + 2; i++) step(w, NO_INPUT);
  return w;
}

/** A vacuum cleaner that stands still and never falls, `dx`, `dy` from the toaster. */
function still(w: World, dx: number, dy = 0): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp: 1e6, knockbackScale: 0 }, w.player.x + dx, w.player.y + dy);
  en.state = 'idle';
  en.until = 1e6;
  w.enemies.push(en);
  return en;
}

const aim = (w: World, fire: boolean): Input => ({ ...NO_INPUT, fire, aimX: w.player.x + 300, aimY: w.player.y - HAND_HEIGHT });

/** Steps `secs` with the trigger as `fire` says, the enemies held where they are; returns the events. */
function run(w: World, secs: number, fire: boolean | ((i: number) => boolean) = false): SimEvent[] {
  const seen: SimEvent[] = [];
  const at = w.enemies.map((en) => [en, en.x, en.y] as const);
  for (let i = 0; i < ticks(secs); i++) {
    step(w, aim(w, typeof fire === 'function' ? fire(i) : fire));
    for (const [en, x, y] of at) Object.assign(en, { x, y, vx: 0, vy: 0, state: 'idle', until: 1e6 });
    seen.push(...w.events);
  }
  return seen;
}
const mine = (w: World): World['bullets'] => w.bullets.filter((b) => b.owner === 'player');

test('v1: cinco armas más, cada una desde su planta, con sprites, sonido y una línea que dice lo suyo', () => {
  const keys = new Set(Object.keys(JSON.parse(readFileSync(new URL('../public/assets/sprites.json', import.meta.url), 'utf8')) as object));
  for (const [id, level] of Object.entries(LEVELS)) {
    const d = WEAPONS[id]!;
    assert.ok(FINDABLE_WEAPONS.includes(id), id);
    assert.ok(weaponsUpTo(level).includes(id) && (level === 1 || !weaponsUpTo(level - 1).includes(id)), `${id}: planta ${level}`);
    for (const k of [d.look.sprite, d.look.bullet, d.look.piece]) assert.ok(!k || keys.has(k), String(k));
    assert.ok(SFX[d.look.sound], d.look.sound);
    const lines = weaponLines(d).map((l) => l.text);
    assert.ok(lines.length === 3 && lines.every((l) => l.length <= 48), `${id}: ${lines.join(' / ')}`);
    assert.ok(weaponProfile(d).dps > weaponProfile(WEAPONS.secador!).dps && weaponProfile(d).dps < 7, id);
  }
});

test('Palomitera: el grano revienta en seis palomitas que perdonan al que golpea y hieren a los de al lado', () => {
  const w = range('palomitas', 'palomitera');
  const a = still(w, 60);
  const b = still(w, 60, 34);
  run(w, DT, true);
  const ev = run(w, 0.8);
  assert.equal(ev.filter((e) => e.type === 'pop').length, 1);
  const d = WEAPONS.palomitera!;
  assert.ok(Math.abs(a.damageTaken - d.damage) < 1e-9, `al primero, solo el grano (${a.damageTaken})`);
  assert.ok(b.damageTaken > 0 && b.damageTaken <= d.damage, `al de al lado, palomitas (${b.damageTaken})`);
});

test('Palomitera: también revienta contra la pared y al final de su alcance, y las palomitas no revientan otra vez', () => {
  for (const [name, x] of [['aire', 120], ['pared', 330]] as const) {
    const w = range(`palomitas-${name}`, 'palomitera');
    w.player.x = x;
    run(w, DT, true);
    let most = 0;
    let pops = 0;
    for (let i = 0; i < ticks(1.5); i++) {
      step(w, aim(w, false));
      pops += w.events.filter((e) => e.type === 'pop').length;
      const pieces = mine(w).filter((b) => b.piece);
      most = Math.max(most, pieces.length);
      for (const p of pieces) assert.ok(!p.pop && p.r === POP_RADIUS);
    }
    assert.equal(pops, 1, name);
    assert.equal(most, WEAPONS.palomitera!.bullets!.pop!.count, name);
    assert.equal(mine(w).length, 0, name);
  }
});

test('Videoclub: el disco atraviesa, vuelve y hiere dos veces a cada uno, y al cogerlo vuelve al cargador', () => {
  const w = range('disco', 'videoclub');
  const row = [still(w, 45), still(w, 75)];
  run(w, DT, true);
  assert.equal(w.player.weapon.ammo, 2);
  const ev = run(w, 1.5);
  const d = WEAPONS.videoclub!;
  row.forEach((en, i) => assert.ok(Math.abs(en.damageTaken - 2 * d.damage) < 1e-9, `${i}: ${en.damageTaken}`));
  assert.equal(ev.filter((e) => e.type === 'caught').length, 1);
  assert.equal(w.player.weapon.ammo, 3);
  assert.equal(mine(w).length, 0);
});

test('Videoclub: contra la pared da la vuelta, vuelve por encima de todo aunque te hayas ido, y corta la recarga', () => {
  const w = range('disco-pared', 'videoclub');
  w.player.x = 60;
  step(w, { ...aim(w, true), aimX: 0 });
  let left = 999;
  for (let i = 0; i < ticks(1) && mine(w).length > 0; i++) {
    left = Math.min(left, mine(w)[0]!.x);
    step(w, aim(w, false));
  }
  assert.ok(left > 10 && left < 40 && w.player.weapon.ammo === 3, `llega a ${left} y vuelve`);
  // Three discs in a row: the magazine is empty and a long reload starts. Then the toaster goes away.
  w.player.weapon.def = { ...w.player.weapon.def, reloadTime: 5, fireRate: 8 };
  for (let i = 0; i < ticks(0.6) && w.player.weapon.ammo > 0; i++) step(w, aim(w, true));
  assert.ok(w.player.weapon.reload > 0);
  w.player.x = 300;
  w.player.y = 120;
  let back = 0;
  for (let i = 0; i < ticks(3); i++) {
    step(w, aim(w, false));
    back += w.events.filter((e) => e.type === 'caught').length;
  }
  assert.ok(back >= 2, `${back} discos de vuelta`);
  assert.equal(w.player.weapon.reload, 0);
  assert.equal(w.player.weapon.ammo, 3);
  // With two discs a shot (an item), one round still gives back one round.
  addModifier(w, { id: 'prueba', stats: [{ stat: 'pellets', add: 1 }] });
  w.player.weapon.ammo = 1;
  run(w, DT, true);
  run(w, 2);
  assert.ok(w.player.weapon.ammo <= 3);
});

test('Videoclub: una bala de dos no regala munición', () => {
  const w = range('disco-doble', 'videoclub');
  addModifier(w, { id: 'prueba', stats: [{ stat: 'pellets', add: 1 }, { stat: 'magazine', add: 3 }] });
  w.player.weapon.ammo = 3;
  run(w, DT, true);
  assert.equal(mine(w).length, 2);
  run(w, 2);
  assert.equal(w.player.weapon.ammo, 3, 'sale una y vuelve una');
});

test('Ladrón: la corriente salta a los dos más cercanos, cada vez con menos fuerza, y no llega al que está lejos', () => {
  const w = range('ladron', 'ladron');
  const d = WEAPONS.ladron!;
  const arc = d.bullets!.arc!;
  const [a, b, c, e] = [still(w, 60), still(w, 60, 50), still(w, 60, 100), still(w, 60, 150)];
  run(w, DT, true);
  const ev = run(w, 0.5);
  const jump = ev.find((x) => x.type === 'arc');
  assert.ok(jump && jump.type === 'arc' && jump.points.length === 3);
  assert.ok(Math.abs(a!.damageTaken - d.damage) < 1e-9);
  assert.ok(Math.abs(b!.damageTaken - d.damage * arc.mul) < 1e-9);
  assert.ok(Math.abs(c!.damageTaken - d.damage * arc.mul ** 2) < 1e-9);
  assert.equal(e!.damageTaken, 0, 'solo dos saltos');
  // Out of reach: nothing jumps.
  const far = range('ladron-lejos', 'ladron');
  still(far, 60);
  const lone = still(far, 60, arc.range + 30);
  run(far, DT, true);
  assert.ok(!run(far, 0.5).some((x) => x.type === 'arc'));
  assert.equal(lone.damageTaken, 0);
});

test('Chicles: rebota tres veces y pega más fuerte en cada una', () => {
  const w = range('chicles', 'chicles');
  const d = WEAPONS.chicles!;
  w.player.x = 60;
  step(w, { ...NO_INPUT, fire: true, aimX: 0, aimY: w.player.y - HAND_HEIGHT });
  const b = mine(w)[0]!;
  const seen = new Set([b.damage]);
  for (let i = 0; i < ticks(1.5); i++) {
    step(w, aim(w, false));
    if (w.bullets.includes(b)) {
      seen.add(b.damage);
      assert.ok(!isWallAt(w.room, b.x, b.y + b.h), 'nunca dentro de la pared');
    }
  }
  assert.ok((b.rises ?? 0) >= 1 && seen.size === b.rises! + 1, `${b.rises} rebotes, ${seen.size} daños`);
  assert.ok(Math.abs(b.damage - d.damage * (1 + d.bullets!.rise!.step * b.rises!)) < 1e-9);
});

test('Cafetera: mantener llena la presión y soltar dispara; con prisas sale un cuarto, y a tope atraviesa', () => {
  const d = WEAPONS.cafetera!;
  const pr = d.pressure!;
  const full = range('cafe', 'cafetera');
  const ev = run(full, pr.time + 0.1, true);
  assert.ok(!ev.some((e) => e.type === 'shot'), 'mientras se mantiene, no dispara');
  assert.equal(ev.filter((e) => e.type === 'press').length, 2, 'empieza y avisa al llenarse');
  step(full, aim(full, false));
  const b = mine(full)[0]!;
  assert.ok(Math.abs(b.damage - d.damage) < 1e-9 && b.pierce === pr.pierce);
  const tap = range('cafe', 'cafetera');
  step(tap, aim(tap, true));
  step(tap, aim(tap, false));
  const t = mine(tap)[0]!;
  assert.ok(t.damage < d.damage * (pr.min + 0.05) && !t.pierce && t.r < b.r, `${t.damage}`);
  // Never letting go: the valve gives in.
  const valve = range('cafe', 'cafetera');
  let at = -1;
  for (let i = 0; i < ticks(3) && at < 0; i++) {
    step(valve, aim(valve, true));
    if (valve.events.some((e) => e.type === 'shot')) at = i * DT;
  }
  assert.ok(Math.abs(at - pr.time - pr.hold) < 0.05, `la válvula, a los ${at.toFixed(2)} s`);
});

test('Cafetera: pulsar deprisa no sale a cuenta, cambiar de arma suelta la presión y la cadencia la llena antes', () => {
  const fired = (seed: string, fire: (i: number) => boolean): number => {
    const w = range(seed, 'cafetera');
    const en = still(w, 60);
    run(w, 12, fire);
    return en.damageTaken;
  };
  const d = WEAPONS.cafetera!;
  const period = ticks(d.pressure!.time) + 2;
  const tapping = fired('cafe-prisas', (i) => i % 2 === 0);
  const held = fired('cafe-calma', (i) => i % (period + ticks(1 / d.fireRate)) < period + ticks(1 / d.fireRate) - 2);
  assert.ok(held > tapping * 1.3, `con calma ${held.toFixed(1)}, con prisas ${tapping.toFixed(1)}`);
  const w = range('cafe-cambio', 'cafetera');
  run(w, 0.4, true);
  assert.ok(w.player.weapon.press! > 0);
  step(w, { ...aim(w, true), swap: 1 });
  step(w, { ...aim(w, false), swap: -1 });
  assert.ok(!w.player.weapon.press && mine(w).every((b) => b.weapon !== 'cafetera'));
  const fast = range('cafe-cadencia', 'cafetera');
  addModifier(fast, { id: 'prueba', stats: [{ stat: 'fireRate', mul: 2 }] });
  const ev = run(fast, d.pressure!.time / 2 + 0.05, true);
  assert.equal(ev.filter((e) => e.type === 'press').length, 2, 'llena en la mitad de tiempo');
});
