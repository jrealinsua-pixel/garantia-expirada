// M14 (v4): the last five weapons of the thirty. The Raqueta swings and sends bullets back; the Despertador's
// clocks wait and go off when it reloads; the Yoyó stays on its string while the trigger is held; the Puntero
// is a beam; the Teléfono hangs up on whoever is nearly done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weaponLines, weaponProfile } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { HUNG_UP_LINES } from '../src/data/texts.ts';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../src/data/weapons.ts';
import { FONT_CHARS, fontText } from '../src/art/font.ts';
import { SFX } from '../src/audio/synth.ts';
import { isWallAt } from '../src/sim/room.ts';
import { addModifier, createWorld, DT, giveItem, giveWeapon, HAND_HEIGHT, isDead, NO_INPUT, selectWeapon, spawnEnemy, step, SWAP_TIME } from '../src/sim/world.ts';
import type { Bullet, Enemy, Input, SimEvent, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { raqueta: 1, despertador: 2, yoyo: 3, puntero: 4, telefono: 5 };
const ticks = (s: number): number => Math.ceil(s / DT);

/** The test room with nothing in the way, the toaster holding `weapon` (ready to fire, and dead straight). */
function range(seed: string, weapon: string): World {
  const w = createWorld({ seed, noEnemies: true });
  Object.assign(w.room, { props: [] });
  Object.assign(w, { pickups: [], noDamage: true, dummies: [] });
  Object.assign(w.player, { x: 120, y: 200 });
  giveWeapon(w, weapon);
  for (let i = 0; i < ticks(SWAP_TIME) + 2; i++) step(w, NO_INPUT);
  w.player.weapon.def = { ...w.player.weapon.def, spreadDeg: 0 };
  return w;
}

/** A vacuum cleaner `dx`, `dy` from the toaster. */
function still(w: World, dx: number, dy = 0, hp = 1e6): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp }, w.player.x + dx, w.player.y + dy);
  w.enemies.push(en);
  return en;
}

/** Steps `secs` aiming `dx`, `dy` from the hand, everyone held where they are; returns the events. */
function run(w: World, secs: number, fire = false, dx = 300, dy = 0): SimEvent[] {
  const seen: SimEvent[] = [];
  const { x, y } = w.player;
  const at = w.enemies.map((en) => [en, en.x, en.y] as const);
  const input: Input = { ...NO_INPUT, fire, aimX: x + dx, aimY: y - HAND_HEIGHT + dy };
  for (let i = 0; i < ticks(secs); i++) {
    step(w, input);
    seen.push(...w.events);
    Object.assign(w.player, { x, y, vx: 0, vy: 0 });
    for (const [en, ex, ey] of at) if (en.state !== 'dying') Object.assign(en, { state: 'idle', until: 1e6, x: ex, y: ey, vx: 0, vy: 0 });
  }
  return seen;
}
const mine = (w: World): Bullet[] => w.bullets.filter((b) => b.owner === 'player');
const of = <T extends SimEvent['type']>(ev: SimEvent[], type: T): Extract<SimEvent, { type: T }>[] => ev.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);
const near = (a: number, b: number, msg?: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`);

/** An enemy bullet at (dx, dy) from the toaster's body, coming at it. */
function incoming(w: World, dx: number, dy = 0): Bullet {
  const b: Bullet = {
    id: w.nextId++, owner: 'enemy', x: w.player.x + dx, y: w.player.y - 12 + dy, vx: -40, vy: 0, r: 4, life: 5, damage: 1, knockback: 0, color: 'red', age: 0, dir: Math.PI, speed: 40, h: HAND_HEIGHT,
  };
  w.bullets.push(b);
  return b;
}

test('v4: treinta y una con la de la (p5); cada una desde su planta, con sprites, sonido y una línea que dice lo suyo', () => {
  assert.equal(Object.keys(WEAPONS).length, 31);
  const keys = new Set(Object.keys(JSON.parse(readFileSync(new URL('../public/assets/sprites.json', import.meta.url), 'utf8')) as object));
  for (const [id, level] of Object.entries(LEVELS)) {
    const d = WEAPONS[id]!;
    assert.ok(FINDABLE_WEAPONS.includes(id), id);
    assert.ok(weaponsUpTo(level).includes(id) && (level === 1 || !weaponsUpTo(level - 1).includes(id)), `${id}: planta ${level}`);
    for (const k of [d.look.sprite, d.look.bullet]) assert.ok(keys.has(k), k);
    assert.ok(SFX[d.look.sound], d.look.sound);
    const lines = weaponLines(d).map((l) => l.text);
    assert.ok(lines.length === 3 && lines.every((l) => l.length <= 48), `${id}: ${lines.join(' / ')}`);
    assert.ok(weaponProfile(d).dps > weaponProfile(WEAPONS.secador!).dps && weaponProfile(d).dps < 7, `${id}: ${weaponProfile(d).dps}`);
  }
  assert.ok(keys.has('reloj-espera'));
  for (const k of ['voltio', 'tictac', 'alarma', 'colgado']) assert.ok(SFX[k], k);
  for (const t of HUNG_UP_LINES) for (const ch of fontText(t)) assert.ok(ch === ' ' || FONT_CHARS.includes(ch), `${t}: «${ch}»`);
});

test('Raqueta: hiere una vez por golpe a todos los que tiene delante, y a nadie de detrás ni de lejos', () => {
  const w = range('moscas', 'raqueta');
  const d = WEAPONS.raqueta!;
  const front = [still(w, 34), still(w, 30, 22)];
  const out = [still(w, -34), still(w, 120)];
  const ev = run(w, 0.3, true);
  assert.equal(of(ev, 'shot').length, 1);
  assert.equal(mine(w).length, 0, 'no dispara nada');
  for (const en of front) near(en.damageTaken, d.damage);
  for (const en of out) assert.equal(en.damageTaken, 0);
  assert.equal(w.player.weapon.ammo, d.magazine - 1);
  assert.equal(w.swings.length, 0);
});

test('Raqueta: las balas que pilla vuelven adonde apuntas y ya son tuyas; las de detrás siguen', () => {
  const w = range('moscas-balas', 'raqueta');
  const front = incoming(w, 36);
  const behind = incoming(w, -30);
  const en = still(w, 170);
  const ev = run(w, 0.2, true);
  assert.equal(of(ev, 'batted').length, 1);
  assert.ok(!w.bullets.some((b) => b.id === front.id) && w.bullets.some((b) => b.id === behind.id));
  assert.equal(mine(w).length, 1);
  run(w, 0.9);
  near(en.damageTaken, WEAPONS.raqueta!.swing!.bat);
});

test('Raqueta: una bala más por disparo es un golpe más ancho, no dos', () => {
  const w = range('moscas-ancha', 'raqueta');
  addModifier(w, { id: 'prueba', stats: [{ stat: 'pellets', add: 1 }] });
  run(w, DT * 2, true);
  assert.equal(w.swings.length, 1);
  assert.ok(w.swings[0]!.arc > (WEAPONS.raqueta!.swing!.arcDeg * Math.PI) / 180 + 0.2);
});

test('Despertador: se queda en quien golpea y estalla al recargar, también a los de al lado', () => {
  const w = range('cinco-minutos', 'despertador');
  const d = WEAPONS.despertador!;
  const en = still(w, 90);
  const beside = still(w, 90, 26);
  run(w, DT, true);
  run(w, 2);
  near(en.damageTaken, d.damage);
  assert.equal(w.clocks.length, 1);
  assert.equal(w.clocks[0]!.on, en.id);
  step(w, { ...NO_INPUT, reload: true, aimX: w.player.x + 300, aimY: w.player.y });
  const ev = run(w, 0.5);
  assert.equal(of(ev, 'clockBoom').length, 1);
  near(en.damageTaken, d.damage * (1 + d.snooze!.mul));
  near(beside.damageTaken, d.damage * d.snooze!.mul, 'al de al lado:');
  assert.equal(w.clocks.length, 0);
});

test('Despertador: con el cargador vacío suenan todos, uno detrás de otro; los que fallan esperan en el suelo', () => {
  const w = range('cinco-minutos-mas', 'despertador');
  const n = WEAPONS.despertador!.magazine;
  const ev: SimEvent[] = [];
  while (w.player.weapon.reload <= 0) ev.push(...run(w, DT, true));
  let set = of(ev, 'clockSet').length;
  for (const c of w.clocks) assert.ok(!isWallAt(w.room, c.x, c.y));
  const at: number[] = [];
  for (let i = 0; i < ticks(2); i++) {
    step(w, NO_INPUT);
    for (const _ of of(w.events, 'clockBoom')) at.push(i);
    set += of(w.events, 'clockSet').length;
  }
  assert.equal(set, n);
  const before = of(ev, 'clockBoom').length;
  assert.equal(before + at.length, n);
  assert.equal(new Set(at).size, at.length, 'nunca dos a la vez');
  // On somebody who falls, it stays where they fell; and on its own, after a long while, it rings.
  const alone = range('solo', 'despertador');
  const en = still(alone, 80);
  run(alone, DT, true);
  run(alone, 0.6);
  en.damageTaken = 1e6;
  run(alone, 0.2);
  assert.ok(alone.clocks.length === 1 && alone.clocks[0]!.on === undefined);
  assert.equal(of(run(alone, WEAPONS.despertador!.snooze!.time), 'clockBoom').length, 1);
});

test('Yoyó: sin soltar, se queda fuera donde apuntas y golpea una y otra vez; al soltar, vuelve a la mano', () => {
  const w = range('hilo', 'yoyo');
  const d = WEAPONS.yoyo!;
  const en = still(w, 80);
  const ev = run(w, 2, true, 80);
  assert.equal(of(ev, 'shot').length, 1, 'un solo lanzamiento');
  assert.equal(mine(w).length, 1);
  const hits = of(ev, 'hit').length;
  assert.ok(hits >= 5 && hits <= Math.ceil(2 * d.fireRate), `${hits} golpes`);
  near(en.damageTaken, hits * d.damage);
  assert.ok(w.player.weapon.ammo < d.magazine - 5, 'el hilo se gasta mientras está fuera');
  const left = w.player.weapon.ammo;
  const back = run(w, 0.8);
  assert.equal(of(back, 'caught').length, 1);
  assert.equal(mine(w).length, 0);
  assert.equal(w.player.weapon.ammo, left, 'en la mano no se gasta');
});

test('Yoyó: nunca más lejos que su hilo ni dentro de una pared; sin hilo vuelve solo, y al cambiar de arma también', () => {
  const w = range('hilo-pared', 'yoyo');
  const reach = WEAPONS.yoyo!.bulletSpeed * WEAPONS.yoyo!.bulletLife;
  w.player.x = 60;
  for (let i = 0; i < ticks(1.2); i++) {
    run(w, DT, true, i < 40 ? 300 : -300, i % 60);
    for (const b of mine(w)) {
      assert.ok(Math.hypot(b.x - w.player.x, b.y - (w.player.y - HAND_HEIGHT)) < reach + 16);
      if (!b.returning) assert.ok(!isWallAt(w.room, b.x, b.y + b.h), 'fuera de la pared');
    }
  }
  const ev = run(w, 5, true);
  assert.ok(of(ev, 'reloadStart').length >= 1 && of(ev, 'caught').length >= 1);
  const s = range('hilo-cambio', 'yoyo');
  run(s, 0.4, true);
  assert.equal(mine(s).length, 1);
  selectWeapon(s, s.player.slot + 1);
  run(s, 0.8);
  assert.equal(mine(s).length, 0);
});

test('Puntero: llega en el acto, hasta su alcance, y rebota una vez en la pared', () => {
  const w = range('reunion', 'puntero');
  const d = WEAPONS.puntero!;
  const en = still(w, 200);
  const ev = run(w, DT * 2, true);
  near(en.damageTaken, d.damage);
  const ray = of(ev, 'ray')[0]!;
  assert.equal(ray.points.length, 2);
  assert.ok(ray.stopped && ray.points[1]!.x > w.player.x + 150);
  const open = range('reunion-larga', 'puntero');
  const all = of(run(open, DT * 2, true), 'ray')[0]!;
  near(Math.round(Math.hypot(all.points[1]!.x - all.points[0]!.x, all.points[1]!.y - all.points[0]!.y)), Math.round(d.bulletSpeed * d.bulletLife));
  // Off the left wall and back, through where nobody was aimed at.
  const wall = range('reunion-pared', 'puntero');
  wall.player.x = 100;
  const bent = of(run(wall, DT * 2, true, -100, 60), 'ray')[0]!;
  assert.equal(bent.points.length, 3);
  assert.ok(bent.points[2]!.x > bent.points[1]!.x && bent.points[2]!.y > bent.points[1]!.y);
  run(wall, 0.2);
  assert.equal(mine(wall).length, 0);
});

test('Puntero con objetos: atraviesa, se queda pegado a la pared y vuelve, sin perderse por el camino', () => {
  const w = range('reunion-objetos', 'puntero');
  giveItem(w, 'carta-certificada');
  const two = [still(w, 120), still(w, 200)];
  run(w, DT * 2, true);
  for (const en of two) assert.ok(en.damageTaken > 0);
  for (const id of ['plastilina', 'devolucion-gratuita', 'palomitas-microondas', 'cable-rizado', 'tarjeta']) {
    const r = range(`reunion-${id}`, 'puntero');
    giveItem(r, id);
    still(r, 90);
    run(r, 1.5, true, 200, 40);
    for (const b of mine(r)) assert.ok(b.x > 0 && b.y > 0 && b.x < r.room.w && b.y < r.room.h, `${id}: ${b.x}, ${b.y}`);
    run(r, 5);
    assert.equal(mine(r).length, 0, id);
  }
});

test('Teléfono: a quien deja con menos del 30 % de vida le cuelga; a un jefe solo le pega más', () => {
  const d = WEAPONS.telefono!;
  const cut = d.bullets!.cutoff!;
  const w = range('gondola', 'telefono');
  const hp = d.damage / 0.75;
  const weak = still(w, 60, 0, hp);
  const ev = run(w, 0.02, true).concat(run(w, 0.4));
  assert.equal(of(ev, 'hungUp').length, 1);
  assert.ok(isDead(weak));
  const s = range('gondola-sano', 'telefono');
  const strong = still(s, 60, 0, d.damage * 2);
  run(s, 0.02, true);
  run(s, 0.4);
  near(strong.damageTaken, d.damage, 'con la mitad de la vida, nada:');
  const b = range('gondola-jefe', 'telefono');
  const boss = still(b, 60, 0, 100);
  boss.def = { ...boss.def, boss: { title: 'JEFA', motto: 'De pruebas' } };
  boss.damageTaken = 75;
  run(b, 0.02, true);
  run(b, 0.4);
  near(boss.damageTaken, 75 + d.damage * cut.boss);
});

test('v4: con el Contestador y con más balas por disparo, ninguna se rompe ni deja nada atrás', () => {
  for (const id of Object.keys(LEVELS)) {
    const w = range(`eco-${id}`, id);
    giveItem(w, 'contestador');
    addModifier(w, { id: 'prueba', stats: [{ stat: 'pellets', add: 2 }] });
    const en = still(w, 45);
    run(w, 6, true, 60);
    assert.ok(en.damageTaken > 0, id);
    run(w, 14);
    assert.equal(mine(w).length + w.clocks.length + w.swings.length, 0, id);
  }
});
