// M14 (v6): the last six: what the toaster carries around it (a dead satellite, a drone, the gas of
// whoever falls, the fault light, rubber feet) and an active item that sells what lies on the floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modifierLines } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { ACTIVE_ITEMS, ITEMS, itemsUpTo } from '../src/data/items.ts';
import { SELL_PRICES, SHOP_PRICES } from '../src/data/shop.ts';
import { faultScale, GAS_FUSE, orbitAt, plantScale } from '../src/sim/gadgets.ts';
import { createWorld, DT, enterRoom, firePattern, giveActive, giveItem, hurtPlayer, isDead, NO_INPUT, spawnEnemy, step, useActive, worldHash } from '../src/sim/world.ts';
import type { Enemy, Pickup, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { 'piloto-averia': 1, 'patas-antideslizantes': 2, 'bombona-camping': 3, 'dron-reparto': 4, 'satelite-averiado': 5 };
const ticks = (s: number): number => Math.ceil(s / DT);

/** The test room, empty, the toaster with these items. */
function range(seed: string, ...items: string[]): World {
  const w = createWorld({ seed, noEnemies: true });
  w.room.props = [];
  w.pickups = [];
  w.dummies = [];
  w.player.x = 200;
  w.player.y = 200;
  for (const id of items) giveItem(w, id);
  return w;
}

function still(w: World, x: number, y: number, hp = 1e6): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES.aspirador!, hp }, x, y);
  en.state = 'idle';
  en.until = 1e6;
  w.enemies.push(en);
  return en;
}

const lying = (w: World, kind: 'arma' | 'objeto' | 'activo', id: string, x: number, extra: Partial<Pickup> = {}): Pickup => {
  const k: Pickup = { id: w.nextId++, kind, value: 1, x, y: 260, vx: 0, vy: 0, age: 1, ...(kind === 'arma' ? { weapon: id } : { item: id }), ...extra };
  w.pickups.push(k);
  return k;
};

test('v6: ya son 80 objetos; cinco pasivos, uno por planta, cada uno da algo y quita algo', () => {
  assert.equal(Object.keys(ITEMS).length + Object.keys(ACTIVE_ITEMS).length, 80);
  for (const [id, level] of Object.entries(LEVELS)) {
    assert.ok(itemsUpTo(level).includes(id) && (level === 1 || !itemsUpTo(level - 1).includes(id)), `${id}: planta ${level}`);
    const lines = modifierLines(ITEMS[id]!.mod);
    assert.ok(lines.some((l) => l.good) && lines.some((l) => !l.good), `${id}: ${lines.map((l) => l.text).join(' / ')}`);
  }
});

test('Piloto de Avería: un 12 % más por corazón que falte, hasta 36, y un 5 % menos con la vida llena', () => {
  const w = range('v6-piloto', 'piloto-averia');
  const p = w.player;
  p.def = { ...p.def, maxHp: 10 };
  for (const [hp, k] of [[10, 0.95], [9, 0.95], [8, 1.12], [6, 1.24], [4, 1.36], [1, 1.36]] as const) {
    p.hp = hp;
    assert.ok(Math.abs(faultScale(p) - k) < 1e-9, `${hp}: ${faultScale(p)}`);
  }
  p.weapon.cooldown = 0;
  step(w, { ...NO_INPUT, fire: true, aimX: 400, aimY: 190 });
  assert.ok(Math.abs(w.bullets[0]!.damage / p.weapon.def.damage - 1.36) < 1e-9);
  assert.equal(faultScale(range('v6-sin').player), 1);
});

test('Piloto de Avería: avisa al perder un corazón entero, no al curarse', () => {
  const w = range('v6-aviso', 'piloto-averia');
  const seen = (): number => {
    step(w, NO_INPUT);
    return w.events.filter((e) => e.type === 'fault').length;
  };
  assert.equal(seen(), 0);
  w.player.hp -= 1;
  assert.equal(seen(), 0);
  w.player.hp -= 1;
  assert.equal(seen(), 1);
  w.player.hp += 2;
  assert.equal(seen(), 0);
});

test('Patas Antideslizantes: quieta dispara más deprisa; al andar o rodar se acaba', () => {
  const shots = (moveX: number, ...items: string[]): number => {
    const w = range('v6-patas', ...items);
    let n = 0;
    const base = { ...w.player.weapon.def, magazine: 999 };
    for (let i = 0; i < ticks(5); i++) {
      w.player.weapon.def = base;
      w.player.weapon.ammo = 999;
      w.player.x = 200;
      step(w, { ...NO_INPUT, moveX, fire: true, aimX: 400, aimY: 190 });
      n += w.events.filter((e) => e.type === 'shot').length;
    }
    return n;
  };
  const plain = shots(0);
  assert.ok(shots(0, 'patas-antideslizantes') > plain * 1.2, 'quieta');
  assert.equal(shots(1, 'patas-antideslizantes'), shots(1), 'andando, como siempre');
  const w = range('v6-patas-2', 'patas-antideslizantes');
  for (let i = 0; i < ticks(0.5); i++) step(w, NO_INPUT);
  assert.ok(plantScale(w.player) > 1);
  step(w, { ...NO_INPUT, roll: true });
  assert.equal(plantScale(w.player), 1);
});

test('Bombona de Camping: quien cae explota un momento después, hace daño a los de al lado y nada a la tostadora', () => {
  const w = range('v6-bombona', 'bombona-camping');
  const first = still(w, 300, 200, 1);
  const second = still(w, 330, 200, 2);
  const third = still(w, 365, 200, 2);
  const far = still(w, 450, 120);
  w.player.x = 290;
  const hp = w.player.hp;
  first.damageTaken = 1;
  step(w, NO_INPUT);
  assert.equal(second.damageTaken, 0, 'se ve venir');
  for (let i = 0; i < ticks(GAS_FUSE) + 1; i++) step(w, NO_INPUT);
  assert.ok(isDead(second) && !isDead(third), 'el de al lado cae');
  for (let i = 0; i < ticks(GAS_FUSE) + 2; i++) step(w, NO_INPUT);
  assert.ok(isDead(third), 'y el siguiente, en cadena');
  assert.equal(far.damageTaken, 0);
  assert.equal(w.player.hp, hp);
  assert.equal(w.kills, 3);
  const none = range('v6-sin-bombona');
  still(none, 300, 200, 1).damageTaken = 1;
  const other = still(none, 330, 200, 2);
  for (let i = 0; i < ticks(1); i++) step(none, NO_INPUT);
  assert.equal(other.damageTaken, 0);
});

test('Dron de Reparto: sigue a la tostadora y le acierta al más cercano sin que nadie apunte, pegado a cualquier pared', () => {
  for (const [x, y, ex, ey] of [[200, 200, 300, 200], [60, 70, 160, 70], [60, 300, 150, 310], [200, 200, 200, 110], [200, 200, 205, 300]] as const) {
    const w = range('v6-dron', 'dron-reparto');
    w.player.x = x;
    w.player.y = y;
    const near = still(w, ex, ey);
    const far = still(w, ex + 130, ey);
    for (let i = 0; i < ticks(4); i++) step(w, NO_INPUT);
    assert.ok(near.damageTaken > 1.5, `(${x}, ${y}) → (${ex}, ${ey}): ${near.damageTaken}`);
    assert.equal(far.damageTaken, 0);
  }
  const w = range('v6-dron-solo', 'dron-reparto');
  for (let i = 0; i < ticks(3); i++) step(w, NO_INPUT);
  assert.equal(w.bullets.length, 0, 'sin nadie, no reparte');
});

test('Dron de Reparto: al cambiar de sala entra con la tostadora', () => {
  const w = createWorld({ seed: 'v6-dron-sala', floor: true });
  giveItem(w, 'dron-reparto');
  for (let i = 0; i < 30; i++) step(w, NO_INPUT);
  const door = w.floor!.layout.rooms[w.floor!.current]!.doors[0]!;
  enterRoom(w, door.to, door.dir);
  w.player.invulnerable = 5;
  for (let i = 0; i < 60; i++) step(w, NO_INPUT);
  assert.ok(Math.hypot(w.player.drone!.x - w.player.x, w.player.drone!.y - w.player.y) < 50);
});

test('Satélite Fuera de Servicio: para una bala, descansa, y vuelve a parar', () => {
  const w = range('v6-satelite', 'satelite-averiado');
  step(w, NO_INPUT);
  const shootIt = (): boolean => {
    const at = orbitAt(w.player);
    firePattern(w, { kind: 'fan', count: 1, spreadDeg: 0, speed: 10, life: 6, color: 'red' }, at.x, at.y, 0, { by: 'aspirador' });
    step(w, NO_INPUT);
    step(w, NO_INPUT);
    const cut = !w.bullets.some((b) => b.owner === 'enemy');
    w.bullets = [];
    return cut;
  };
  assert.ok(shootIt(), 'la primera');
  assert.ok(!shootIt(), 'descansando, pasa');
  for (let i = 0; i < ticks(1.6); i++) step(w, NO_INPUT);
  assert.ok(shootIt(), 'y otra vez');
});

test('Vendo por No Usar: vende lo del suelo, nunca lo de la tienda; los cupones llegan solos y lo vendido vuelve a la baraja', () => {
  const w = createWorld({ seed: 'v6-vendo', floor: true });
  const f = w.floor!;
  giveActive(w, 'vendo');
  const item = f.items.find((i) => !ITEMS[i]!.quality)!;
  f.items.splice(f.items.indexOf(item), 1);
  f.items = f.items.filter((i) => i !== 'garantia');
  lying(w, 'objeto', item, w.player.x);
  lying(w, 'objeto', 'garantia', w.player.x + 20);
  lying(w, 'arma', 'grapadora', w.player.x - 20);
  const priced = lying(w, 'activo', 'espera', w.player.x, { price: 15 });
  const before = w.player.coupons;
  assert.ok(useActive(w));
  for (let i = 0; i < ticks(5); i++) step(w, NO_INPUT);
  assert.equal(w.player.coupons - before, SELL_PRICES.objeto * 2 + SELL_PRICES.good + SELL_PRICES.arma);
  assert.ok(w.pickups.includes(priced));
  assert.ok(f.items.includes(item) && f.items.at(-1) === 'garantia' && f.weapons.at(-1) === 'grapadora');
  assert.equal(w.player.active!.charge, 0);
  // Nothing but the shop's: not used up.
  w.player.active!.charge = 2;
  assert.ok(!useActive(w));
  assert.equal(w.player.active!.charge, 2);
});

test('vender lo que da un cofre nunca paga el ticket que lo abrió', () => {
  for (const k of ['objeto', 'activo', 'arma'] as const) {
    assert.ok(SELL_PRICES[k] + SELL_PRICES.good < SHOP_PRICES.ticket, k);
    assert.ok((SELL_PRICES[k] + SELL_PRICES.good) * 2 < SHOP_PRICES[k] + 2, `${k}: mucho menos de lo que cuesta`);
  }
});

test('con los cinco encima, el Móvil incluido, la simulación sigue siendo determinista', () => {
  const run = (character?: string): string => {
    const w = createWorld({ seed: 'v6-det', noEnemies: true, ...(character ? { character } : {}) });
    for (const id of Object.keys(LEVELS)) giveItem(w, id);
    for (let i = 0; i < 5; i++) still(w, 260 + i * 25, 200, 4);
    for (let i = 0; i < ticks(8); i++) {
      if (i === 200) hurtPlayer(w, 2, -1, 1, 0);
      step(w, { ...NO_INPUT, moveX: i % 200 < 100 ? Math.sin(i / 50) : 0, roll: i % 190 === 0, fire: i % 3 === 0, aimX: 300, aimY: 190 });
    }
    return worldHash(w);
  };
  assert.equal(run(), run());
  assert.equal(run('movil'), run('movil'));
});
