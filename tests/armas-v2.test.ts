// M14 (v2): five more weapons. The Molinillo gathers speed; the Imanes drag the others towards whoever
// they hit; the Extintor puts bullets out; the Táper is lobbed over everything and leaves a cloud; the
// Datáfono charges every hit in instalments.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weaponLines, weaponProfile } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../src/data/weapons.ts';
import { SFX } from '../src/audio/synth.ts';
import { isWallAt } from '../src/sim/room.ts';
import { addModifier, createWorld, DT, giveWeapon, HAND_HEIGHT, instalmentsLeft, NO_INPUT, spawnEnemy, step, SWAP_TIME } from '../src/sim/world.ts';
import type { Bullet, Enemy, Input, SimEvent, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { molinillo: 1, imanes: 2, extintor: 3, taper: 4, datafono: 5 };
const ticks = (s: number): number => Math.ceil(s / DT);

/** The test room with nothing in the way, the toaster holding `weapon` (ready to fire). */
function range(seed: string, weapon: string): World {
  const w = createWorld({ seed, noEnemies: true });
  Object.assign(w.room, { props: [] });
  Object.assign(w, { pickups: [], noDamage: true, dummies: [] });
  Object.assign(w.player, { x: 120, y: 200 });
  giveWeapon(w, weapon);
  for (let i = 0; i < ticks(SWAP_TIME) + 2; i++) step(w, NO_INPUT);
  return w;
}

/** A vacuum cleaner that never falls, `dx`, `dy` from the toaster. */
function still(w: World, dx: number, dy = 0, hp = 1e6): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp }, w.player.x + dx, w.player.y + dy);
  w.enemies.push(en);
  return en;
}

/** Steps `secs` aiming `dx` px ahead, the enemies (but for `loose`) held where they are; returns the events. */
function run(w: World, secs: number, fire = false, dx = 300, loose = false): SimEvent[] {
  const seen: SimEvent[] = [];
  const at = w.enemies.map((en) => [en, en.x, en.y] as const);
  const input: Input = { ...NO_INPUT, fire, aimX: w.player.x + dx, aimY: w.player.y - HAND_HEIGHT };
  for (let i = 0; i < ticks(secs); i++) {
    step(w, input);
    seen.push(...w.events);
    for (const [en, x, y] of at) Object.assign(en, { state: 'idle', until: 1e6 }, loose ? {} : { x, y, vx: 0, vy: 0 });
  }
  return seen;
}
const mine = (w: World): Bullet[] => w.bullets.filter((b) => b.owner === 'player');
const shots = (ev: SimEvent[]): number => ev.filter((e) => e.type === 'shot').length;
const near = (a: number, b: number, msg?: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`);

test('v2: cinco armas más, cada una desde su planta, con sprites, sonido y una línea que dice lo suyo', () => {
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
  for (const k of ['nube-taper', 'recibo-plazos']) assert.ok(keys.has(k), k);
});

test('la Sala de Pruebas tiene un pedestal para cada arma', () => {
  const w = createWorld({ seed: 'pedestales', noEnemies: true });
  assert.deepEqual(w.pickups.filter((k) => k.kind === 'arma').map((k) => k.weapon).sort(), [...FINDABLE_WEAPONS].sort());
});

test('Molinillo: arranca despacio, coge velocidad sin soltar y la pierde al soltar, al recargar y al cambiar de arma', () => {
  const w = range('pimienta', 'molinillo');
  const d = WEAPONS.molinillo!;
  const first = shots(run(w, 0.4, true));
  run(w, d.spin!.up - 0.4, true);
  near(w.player.weapon.spin!, 1);
  w.player.weapon.ammo = d.magazine;
  const full = shots(run(w, 0.4, true));
  assert.ok(full >= first * 2, `${first} y luego ${full}`);
  assert.ok(Math.abs(full - 0.4 * d.fireRate) <= 1.5, `${full} a tope`);
  run(w, d.spin!.down + 0.05);
  assert.equal(w.player.weapon.spin, 0);
  run(w, 0.8, true);
  w.player.weapon.ammo = 1;
  const before = w.player.weapon.spin!;
  run(w, 0.5, true);
  assert.ok(w.player.weapon.reload > 0 && w.player.weapon.spin! < before, 'se para mientras recarga');
  w.player.weapon.spin = 1;
  step(w, { ...NO_INPUT, swap: 1 });
  step(w, { ...NO_INPUT, swap: -1 });
  assert.ok(!w.player.weapon.spin);
});

test('Imanes: el golpeado atrae a los demás, no a los jefes ni a los que están lejos, y nadie se pasa de largo', () => {
  const w = range('imanes', 'imanes');
  const target = still(w, 70);
  const side = still(w, 70, 60);
  const far = still(w, 70, 60 + WEAPONS.imanes!.bullets!.pull!.range);
  const was = { side: side.y, far: far.y };
  run(w, DT, true);
  const ev = run(w, 0.6, false, 300, true);
  assert.equal(ev.filter((e) => e.type === 'pull').length, 1);
  assert.ok(was.side - side.y > 12, `arrastrado ${(was.side - side.y).toFixed(1)} px`);
  assert.ok(side.y > target.y, 'sin pasarse');
  near(far.y, was.far);
  // Several in a row do not fling it: it stays by the magnet.
  run(w, 4, true, 300, true);
  assert.ok(Math.hypot(side.x - target.x, side.y - target.y) < 60);
  const b = range('imanes-jefe', 'imanes');
  still(b, 70);
  const boss = still(b, 70, 60);
  boss.def = { ...boss.def, boss: ENEMIES.nevera?.boss ?? ({} as never) };
  run(b, DT, true);
  assert.ok(!run(b, 0.6).some((e) => e.type === 'pull'));
});

test('Extintor: cada nube apaga dos balas enemigas y sigue; el Secador, ninguna', () => {
  const against = (weapon: string): { left: number; cuts: number } => {
    const w = range(`polvo-${weapon}`, weapon);
    w.player.weapon.def = { ...w.player.weapon.def, pellets: 1, spreadDeg: 0 };
    const y = w.player.y - HAND_HEIGHT;
    for (let i = 0; i < 3; i++) {
      w.bullets.push({ id: w.nextId++, owner: 'enemy', x: 165 + i * 12, y, vx: 0, vy: 0, r: 3, life: 9, damage: 1, knockback: 0, color: 'red', age: 0, dir: Math.PI, speed: 0, h: HAND_HEIGHT });
    }
    run(w, DT, true);
    const ev = run(w, 0.6);
    return { left: w.bullets.filter((b) => b.owner === 'enemy').length, cuts: ev.filter((e) => e.type === 'bulletCut').length };
  };
  assert.deepEqual(against('extintor'), { left: 1, cuts: 2 });
  assert.deepEqual(against('secador'), { left: 3, cuts: 0 });
});

test('Táper: vuela por encima del que está en medio, cae donde apuntas, salpica una vez y deja una nube que hiere y se va', () => {
  const w = range('taper', 'taper');
  const d = WEAPONS.taper!;
  w.player.weapon.def = { ...w.player.weapon.def, spreadDeg: 0 };
  const between = still(w, 60);
  const target = still(w, 150);
  run(w, DT, true, 150);
  const air = run(w, 0.3);
  assert.ok(mine(w).length === 1 && !air.some((e) => e.type === 'hit' || e.type === 'bulletWall'));
  const ev = run(w, 0.5);
  const at = ev.find((e) => e.type === 'splat');
  assert.ok(at && at.type === 'splat' && Math.abs(at.x - target.x) < 4 && Math.abs(at.y - target.y) < 4, JSON.stringify(at));
  assert.equal(at.hit, 1);
  run(w, d.lob!.cloud.life);
  assert.equal(between.damageTaken, 0);
  const whiffs = Math.round((target.damageTaken - d.damage) / d.lob!.cloud.damage);
  assert.ok(whiffs >= 5 && whiffs <= 7, `${whiffs} tufos`);
  assert.equal(w.steam.length, 0, 'la nube se va');
});

test('Táper: nunca cae dentro de una pared ni más lejos de su alcance, y la nube no hace daño a quien lo tira', () => {
  for (const [x, dx] of [[60, -300], [120, 900], [120, 2]] as const) {
    const w = range(`taper-${x}-${dx}`, 'taper');
    w.player.x = x;
    const hp = w.player.hp;
    w.noDamage = false;
    const ev = [...run(w, DT, true, dx), ...run(w, 1.2)];
    const at = ev.find((e) => e.type === 'splat');
    assert.ok(at && at.type === 'splat', `${x} ${dx}`);
    assert.ok(!isWallAt(w.room, at.x, at.y));
    assert.ok(Math.abs(at.x - x) <= weaponProfile(WEAPONS.taper!).range + 30, `${at.x}`);
    w.player.x = at.x;
    w.player.y = at.y;
    run(w, 1);
    assert.equal(w.player.hp, hp);
  }
});

test('Táper: los objetos que agrandan las balas agrandan la nube', () => {
  const w = range('taper-grande', 'taper');
  addModifier(w, { id: 'prueba', stats: [{ stat: 'bulletRadius', mul: 1.5 }] });
  run(w, DT, true, 100);
  run(w, 1);
  near(w.steam[0]!.r, WEAPONS.taper!.lob!.cloud.r * 1.5);
});

test('Datáfono: cada golpe abre cuatro plazos, se cobran juntos y pueden con él aunque ya no le dispares', () => {
  const w = range('plazos', 'datafono');
  const d = WEAPONS.datafono!;
  const owe = d.bullets!.owe!;
  const en = still(w, 60);
  run(w, DT, true);
  run(w, 0.3);
  near(en.damageTaken, d.damage, 'solo la entrada:');
  assert.equal(instalmentsLeft(en), owe.times);
  const ev = run(w, owe.every * owe.times + 0.2);
  assert.equal(ev.filter((e) => e.type === 'instalment').length, owe.times);
  near(en.damageTaken, d.damage * (1 + owe.times * owe.mul));
  assert.ok(!en.plans);
  // Two hits, two plans, one charge for both each time.
  const two = range('plazos-dos', 'datafono');
  const b = still(two, 60);
  const seen = [...run(two, 0.45, true), ...run(two, 3)];
  const n = shots(seen);
  assert.ok(n === 2, `${n} disparos`);
  near(b.damageTaken, n * d.damage * (1 + owe.times * owe.mul));
  assert.ok(seen.filter((e) => e.type === 'instalment').length <= owe.times + 1);
  // And whoever cannot pay falls, and is counted.
  const poor = range('plazos-embargo', 'datafono');
  still(poor, 60, 0, d.damage * (1 + owe.mul * 1.5));
  run(poor, DT, true);
  const end = run(poor, 2);
  assert.ok(end.some((e) => e.type === 'instalment' && e.last));
  assert.equal(poor.kills, 1);
  assert.ok(!poor.enemies.some((e) => e.def.id === 'aspirador'));
});

test('Táper con los objetos de la (v5a): revienta en palomitas y la corriente salta desde el primero que salpica', () => {
  const w = range('taper-objetos', 'taper');
  addModifier(w, { id: 'prueba', bullets: { pop: { count: 3, mul: 0.3, life: 0.28, speed: 170 }, arc: { jumps: 1, range: 65, mul: 0.5 } } });
  still(w, 150);
  still(w, 150, 55);
  run(w, DT, true, 150);
  const ev = run(w, 1);
  for (const type of ['splat', 'pop', 'arc']) assert.equal(ev.filter((e) => e.type === type).length, 1, type);
});
