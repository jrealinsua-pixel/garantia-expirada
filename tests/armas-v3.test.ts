// M14 (v3): five more weapons. The Tendedero's line sweeps everyone between its two pegs; the Lector
// goes up in price on the same one; the Dardos are picked up off the floor; the Tubo's capsules hit
// harder the further they fly; the Tragaperras pays whatever comes up, and is itself a prize.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weaponLines, weaponProfile } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { ACHIEVEMENTS } from '../src/data/logros.ts';
import { JACKPOT_LINE, SCAN_TOP_LINE, scanPrice } from '../src/data/texts.ts';
import { VISITORS } from '../src/data/visitors.ts';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../src/data/weapons.ts';
import { FONT_CHARS, fontText } from '../src/art/font.ts';
import { SFX } from '../src/audio/synth.ts';
import { grantAchievements } from '../src/sim/achievements.ts';
import { crosses, fanAngle, spinReels } from '../src/sim/gunplay.ts';
import { emptyProfile } from '../src/sim/profile.ts';
import { isWallAt } from '../src/sim/room.ts';
import { addModifier, createWorld, DT, giveItem, giveWeapon, HAND_HEIGHT, NO_INPUT, spawnEnemy, step, SWAP_TIME } from '../src/sim/world.ts';
import type { Bullet, Enemy, Input, SimEvent, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { tendedero: 1, lector: 2, dardos: 3, tubo: 4, tragaperras: 1 };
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

/** A vacuum cleaner that never falls, `dx`, `dy` from the toaster. */
function still(w: World, dx: number, dy = 0): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp: 1e6 }, w.player.x + dx, w.player.y + dy);
  w.enemies.push(en);
  return en;
}

/** Steps `secs` aiming straight ahead, the enemies held where they are (and the toaster too); returns the events. */
function run(w: World, secs: number, fire = false, dy = 0): SimEvent[] {
  const seen: SimEvent[] = [];
  const at = w.enemies.map((en) => [en, en.x, en.y] as const);
  const { x, y } = w.player;
  const input: Input = { ...NO_INPUT, fire, aimX: x + 300, aimY: y - HAND_HEIGHT + dy };
  for (let i = 0; i < ticks(secs); i++) {
    step(w, input);
    seen.push(...w.events);
    Object.assign(w.player, { x, y, vx: 0, vy: 0 });
    for (const [en, ex, ey] of at) Object.assign(en, { state: 'idle', until: 1e6, x: ex, y: ey, vx: 0, vy: 0 });
  }
  return seen;
}
const mine = (w: World): Bullet[] => w.bullets.filter((b) => b.owner === 'player');
const count = (ev: SimEvent[], type: SimEvent['type']): number => ev.filter((e) => e.type === type).length;
const near = (a: number, b: number, msg?: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`);

test('v3: cinco armas más, cada una desde su planta, con sprites, sonido y una línea que dice lo suyo', () => {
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
  for (const k of ['dardo-suelo', 'colada', 'rodillos']) assert.ok(keys.has(k), k);
  for (const k of ['bip', 'dardoSuelo', 'dardoCoge', 'premio', 'premioGordo']) assert.ok(SFX[k], k);
  for (const t of [JACKPOT_LINE, SCAN_TOP_LINE, scanPrice(3)]) for (const ch of fontText(t)) assert.ok(ch === ' ' || FONT_CHARS.includes(ch), `${t}: «${ch}»`);
});

test('el segmento que cruza un cuadro: de lado a lado, por dentro, por fuera y pegado a un eje', () => {
  const r = { x: 10, y: 10, w: 10, h: 10 };
  near(crosses(0, 15, 30, 15, r)!, 0.5);
  assert.ok(crosses(12, 12, 14, 14, r) !== null);
  assert.equal(crosses(0, 0, 30, 5, r), null);
  assert.equal(crosses(0, 15, 8, 15, r), null);
  assert.ok(crosses(15, 0, 15, 40, r) !== null && crosses(25, 0, 25, 40, r) === null);
});

test('Tendedero: las pinzas se abren y la cuerda hiere una vez a todos los que barre, aunque no los toque ninguna pinza', () => {
  const w = range('colada', 'tendedero');
  const d = WEAPONS.tendedero!;
  const a = still(w, 110);
  const b = still(w, 160);
  run(w, DT, true);
  assert.equal(mine(w).length, 2);
  assert.equal(mine(w).filter((k) => k.cord).length, 1, 'una cuerda');
  const ev = run(w, 0.75);
  near(a.damageTaken, d.damage * d.cord!.mul);
  near(b.damageTaken, d.damage * d.cord!.mul, 'atraviesa al primero:');
  assert.equal(count(ev, 'hit'), 2);
});

test('Tendedero: sin una de las pinzas no hay cuerda; con una bala más, dos cuerdas que no pegan dos veces', () => {
  const w = range('colada-pared', 'tendedero');
  const alone = still(w, 60);
  run(w, DT, true);
  const left = w.bullets.find((b) => b.cord)!;
  w.bullets = [left];
  Object.assign(left, { vy: 0, dir: 0 });
  run(w, 0.5);
  near(alone.damageTaken, WEAPONS.tendedero!.damage, 'la que queda es una bala corriente:');
  const three = range('colada-tres', 'tendedero');
  addModifier(three, { id: 'prueba', stats: [{ stat: 'pellets', add: 1 }] });
  three.player.weapon.def = { ...three.player.weapon.def, spreadDeg: 0 };
  const en = still(three, 120, 22);
  run(three, DT, true);
  assert.equal(mine(three).filter((k) => k.cord).length, 2);
  const ev = run(three, 0.8);
  assert.equal(count(ev, 'hit'), 1);
  near(en.damageTaken, WEAPONS.tendedero!.damage * WEAPONS.tendedero!.cord!.mul);
});

test('Lector: cada golpe seguido al mismo hace más, hasta un tope; con otro, o parando, vuelve a empezar', () => {
  const w = range('caja', 'lector');
  const d = WEAPONS.lector!;
  const f = d.bullets!.focus!;
  const en = still(w, 60);
  const hits = (ev: SimEvent[]): number[] => ev.flatMap((e) => (e.type === 'hit' ? [e.damage] : []));
  const first = hits(run(w, 2.6, true));
  assert.ok(first.length > f.max + 1, `${first.length} golpes`);
  first.forEach((dmg, i) => near(dmg, d.damage * (1 + f.step * Math.min(i, f.max)), `golpe ${i}:`));
  // Somebody else in between.
  en.x += 1000;
  w.player.weapon.ammo = 9;
  w.player.weapon.reload = 0;
  still(w, 60);
  near(hits(run(w, 0.4, true))[0]!, d.damage, 'a otro:');
  assert.equal(w.player.scan!.target, w.enemies[1]!.id);
  run(w, f.time + 0.1);
  assert.ok(!w.player.scan, 'parado, se olvida');
});

test('Dardos: caen donde acaban y se recogen al pisarlos; cada uno es un tiro más, o menos recarga', () => {
  const w = range('sofa', 'dardos');
  const d = WEAPONS.dardos!;
  still(w, 90);
  run(w, DT, true);
  const ev = run(w, 0.6);
  assert.equal(count(ev, 'dartDown'), 1);
  assert.equal(w.darts.length, 1);
  assert.equal(w.player.weapon.ammo, d.magazine - 1);
  Object.assign(w.player, { x: w.darts[0]!.x, y: w.darts[0]!.y });
  assert.equal(count(run(w, DT * 2), 'dartUp'), 1);
  assert.equal(w.player.weapon.ammo, d.magazine);
  assert.equal(w.darts.length, 0);
  // Reloading, it takes its share off the wait; a finished reload brings back the rest.
  const r = range('sofa-recarga', 'dardos');
  still(r, 90);
  run(r, 2.6, true);
  assert.ok(r.player.weapon.reload > 0 && r.darts.length >= 4, `${r.darts.length} en el suelo`);
  const left = r.player.weapon.reload;
  r.darts = r.darts.slice(0, 2).map((k, i) => ({ ...k, x: r.player.x + i * 200, y: r.player.y, t: 1 }));
  run(r, DT);
  near(left - r.player.weapon.reload, d.reloadTime / d.magazine + DT);
  run(r, d.reloadTime);
  assert.equal(r.player.weapon.ammo, d.magazine);
  assert.equal(r.darts.length, 0, 'los que quedaban ya están en el cargador');
});

test('Dardos: nunca caen dentro de una pared, desaparecen al rato y con el cargador lleno no se gastan', () => {
  const w = range('sofa-pared', 'dardos');
  w.player.x = 60;
  step(w, { ...NO_INPUT, fire: true, aimX: -300, aimY: w.player.y - HAND_HEIGHT });
  for (let i = 0; i < ticks(0.5); i++) step(w, NO_INPUT);
  assert.equal(w.darts.length, 1);
  assert.ok(!isWallAt(w.room, w.darts[0]!.x, w.darts[0]!.y));
  w.player.weapon.ammo = WEAPONS.dardos!.magazine;
  Object.assign(w.player, { x: w.darts[0]!.x, y: w.darts[0]!.y });
  run(w, 0.2);
  assert.equal(w.darts.length, 1, 'lleno, se queda en el suelo');
  w.player.x += 200;
  run(w, WEAPONS.dardos!.fetch!.time);
  assert.equal(w.darts.length, 0);
});

test('Dardos con la Devolución Gratuita: vuelven a la mano y no caen al suelo', () => {
  const w = range('sofa-devolucion', 'dardos');
  giveItem(w, 'devolucion-gratuita');
  still(w, 90);
  run(w, DT, true);
  const ev = run(w, 2);
  assert.equal(count(ev, 'caught'), 1);
  assert.equal(count(ev, 'dartDown'), 0);
  assert.equal(w.player.weapon.ammo, w.player.weapon.def.magazine);
});

test('Tubo: de cerca, lo justo; cuanto más lejos, más, hasta un tope', () => {
  const at = (dx: number): number => {
    const w = range(`correo-${dx}`, 'tubo');
    const en = still(w, dx);
    run(w, DT, true);
    run(w, 1);
    return en.damageTaken;
  };
  const d = WEAPONS.tubo!;
  const far = d.bullets!.far!;
  const [close, mid, end, more] = [at(40), at(150), at(310), at(370)];
  assert.ok(close < d.damage * 1.25 && close >= d.damage, `${close}`);
  assert.ok(mid > close * 1.4 && mid < end, `${mid}`);
  near(end!, d.damage * far.mul);
  near(more!, end!);
});

test('Tragaperras: los premios salen en su proporción, y cada uno paga lo suyo', () => {
  const reels = WEAPONS.tragaperras!.reels!;
  const total = reels.reduce((n, p) => n + p.weight, 0);
  for (const p of reels) {
    const got = Array.from({ length: 1000 }, (_, i) => spinReels(reels, i / 1000)).filter((q) => q === p).length;
    assert.ok(Math.abs(got / 1000 - p.weight / total) < 0.005, `${p.id}: ${got}`);
  }
  assert.equal(spinReels(reels, 1), reels[reels.length - 1]);
  for (const p of reels) {
    const w = range(`bar-${p.id}`, 'tragaperras');
    w.player.weapon.def = { ...w.player.weapon.def, reels: [p] };
    const shot = run(w, DT, true).find((e) => e.type === 'shot');
    assert.ok(shot && shot.type === 'shot' && shot.prize === p.id);
    const coins = mine(w);
    assert.equal(coins.length, p.count, p.id);
    near(coins[0]!.damage, WEAPONS.tragaperras!.damage * p.mul);
    assert.equal(w.player.weapon.ammo, WEAPONS.tragaperras!.magazine - 1, 'una tirada, un tiro');
  }
  // The jackpot goes all round, evenly.
  const all = Array.from({ length: 14 }, (_, i) => fanAngle(i, 14, 360));
  near(all[1]! - all[0]!, (2 * Math.PI) / 14);
  near(fanAngle(0, 2, 30) + fanAngle(1, 2, 30), 0);
});

test('«Don de gentes»: ayudar a tres visitas distintas da la Tragaperras', () => {
  const a = ACHIEVEMENTS.find((k) => k.id === 'don-de-gentes')!;
  assert.equal(a.reward!.id, 'tragaperras');
  assert.ok(a.n <= VISITORS.length);
  const p = emptyProfile();
  p.visitors = VISITORS.slice(0, 2).map((v) => v.id);
  assert.ok(!grantAchievements(p).includes(a.id));
  p.visitors = VISITORS.slice(0, 3).map((v) => v.id);
  assert.ok(grantAchievements(p).includes(a.id));
});
