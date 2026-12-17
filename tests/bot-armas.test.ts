// M14 (v7a): the bot uses every weapon it finds, each where it is worth most (src/sim/armory.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES } from '../src/data/enemies.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { bestSlot, sceneAt, worth } from '../src/sim/armory.ts';
import { Bot } from '../src/sim/bot.ts';
import { createWorld, DT, giveWeapon, newWeapon, spawnEnemy, step, type World } from '../src/sim/world.ts';

const W = (id: string, dist: number, crowd = 0): number => worth(WEAPONS[id]!, { dist, crowd });

function carrying(seed: string, ...ids: string[]): World {
  const w = createWorld({ seed, noEnemies: true });
  w.room.props = [];
  w.pickups = [];
  w.dummies = [];
  w.noDamage = true;
  w.player.arsenal = ids.map((id) => newWeapon(WEAPONS[id]!));
  w.player.slot = 0;
  w.player.weapon = w.player.arsenal[0]!;
  return w;
}

test('cada arma vale algo a su distancia y casi nada fuera de su alcance', () => {
  for (const [id, d] of Object.entries(WEAPONS)) {
    const reach = d.bulletSpeed * d.bulletLife;
    const near = W(id, Math.min(60, reach * 0.6));
    assert.ok(Number.isFinite(near) && near > 1, `${id}: ${near}`);
    assert.ok(W(id, reach + 40) < near * 0.15, `${id}: fuera de alcance`);
  }
});

test('de cerca, la plancha; a media distancia, la grapadora; lejos, el secador', () => {
  const pick = (dist: number): string => ['plancha', 'grapadora', 'secador'].reduce((a, b) => (W(b, dist) > W(a, dist) ? b : a));
  assert.equal(pick(35), 'plancha');
  assert.equal(pick(150), 'grapadora');
  assert.equal(pick(280), 'secador');
});

test('las de grupo valen más contra un grupo; las de uno solo, igual', () => {
  for (const id of ['palomitera', 'ladron', 'videoclub', 'megafono', 'taper', 'tendedero']) assert.ok(W(id, 60, 3) > W(id, 60) * 1.3, id);
  assert.equal(W('secador', 60, 3), W('secador', 60));
});

test('no cambia por poca diferencia, ni va y viene entre dos', () => {
  const w = carrying('v7-histeresis', 'secador', 'grapadora');
  for (let dist = 30; dist < 320; dist += 5) {
    const s = { dist, crowd: 0 };
    w.player.slot = 0;
    w.player.weapon = w.player.arsenal[0]!;
    if (bestSlot(w, s) === 0) continue;
    w.player.slot = 1;
    w.player.weapon = w.player.arsenal[1]!;
    assert.equal(bestSlot(w, s), 1, `a ${dist} px`);
  }
});

test('la escena cuenta a los que están al lado del que apunta, no a él', () => {
  const w = carrying('v7-escena', 'secador');
  w.player.x = 200;
  w.player.y = 200;
  for (const x of [300, 320, 340, 480]) w.enemies.push(spawnEnemy(w.nextId++, ENEMIES.aspirador!, x, 200));
  assert.deepEqual(sceneAt(w, 300, 200), { dist: 100, crowd: 2 });
});

test('vacía la otra antes de recargar; con las dos vacías, se queda y recarga', () => {
  const w = carrying('v7-vacia', 'secador', 'imanes');
  const s = { dist: 90, crowd: 0 };
  assert.equal(bestSlot(w, s), 0);
  w.player.weapon.ammo = 0;
  assert.equal(bestSlot(w, s), 1);
  w.player.arsenal[1]!.ammo = 0;
  assert.equal(bestSlot(w, s), 0);
});

test('el bot dispara con todas las armas, con el Secador en la otra mano (menos el Almidón, que ni de cerca hace más que él)', () => {
  for (const id of Object.keys(WEAPONS)) {
    if (id === 'secador' || id === 'almidon') continue;
    const w = createWorld({ seed: `v7-${id}`, room: 'sala-pruebas' });
    w.noDamage = true;
    giveWeapon(w, id);
    w.player.slot = 0;
    w.player.weapon = w.player.arsenal[0]!;
    w.enemies = [];
    w.pickups = [];
    for (let i = 0; i < 4; i++) {
      const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp: 1e6 }, w.player.x + 50 + i * 12, w.player.y - 30 + i * 20);
      en.state = 'idle';
      en.until = 1e6;
      w.enemies.push(en);
    }
    const bot = new Bot(id);
    let shots = 0;
    for (let i = 0; i < 20 / DT && !shots; i++) {
      step(w, bot.think(w));
      shots += w.events.filter((e) => e.type === 'shot' && e.weapon === id).length;
    }
    assert.ok(shots > 0, id);
  }
});
