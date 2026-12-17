// M14 (v5b): two active items (bullets back to the sender, a swap with no ticket) and three passive
// ones that play with the roll, the blow and the purse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeLines, modifierLines } from '../src/data/describe.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { ACTIVE_ITEMS, ITEMS, itemsUpTo } from '../src/data/items.ts';
import { ACTIVE_LINES, POINTLESS_LINES } from '../src/data/texts.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { createWorld, DT, firePattern, giveActive, giveItem, hurtPlayer, NO_INPUT, spawnEnemy, step, useActive, walletScale, worldHash } from '../src/sim/world.ts';
import type { Enemy, Pickup, World } from '../src/sim/world.ts';

const LEVELS: Record<string, number> = { 'caja-chinchetas': 2, 'airbag-segunda-mano': 3, 'monedero-electronico': 4 };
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

function still(w: World, x: number, y: number, id = 'aspirador'): Enemy {
  const en = spawnEnemy(w.nextId++, { ...ENEMIES[id]!, hp: 1e6 }, x, y);
  en.state = 'idle';
  en.until = 1e6;
  w.enemies.push(en);
  return en;
}

/** One enemy bullet flying at the toaster from (x, y), fired by `from`. */
function incoming(w: World, x: number, y: number, from?: Enemy): void {
  firePattern(w, { kind: 'fan', count: 1, spreadDeg: 0, speed: 60, life: 6, color: 'red' }, x, y, Math.atan2(190 - y, 200 - x), { by: 'aspirador' });
  step(w, NO_INPUT);
  if (from) w.bullets.at(-1)!.from = from.id;
}

const lying = (w: World, kind: 'arma' | 'objeto' | 'activo', id: string, x: number, extra: Partial<Pickup> = {}): Pickup => {
  const k: Pickup = { id: w.nextId++, kind, value: 1, x, y: 260, vx: 0, vy: 0, age: 1, ...(kind === 'arma' ? { weapon: id } : { item: id }), ...extra };
  w.pickups.push(k);
  return k;
};

test('v5b: tres pasivos desde su planta y dos activos, con su ficha y sus frases', () => {
  for (const [id, level] of Object.entries(LEVELS)) {
    assert.ok(itemsUpTo(level).includes(id) && !itemsUpTo(level - 1).includes(id), `${id}: planta ${level}`);
    const lines = modifierLines(ITEMS[id]!.mod);
    assert.ok(lines.some((l) => l.good) && lines.some((l) => !l.good), `${id}: ${lines.map((l) => l.text).join(' / ')}`);
  }
  const texts = new Set(Object.values(ACTIVE_ITEMS).map((a) => activeLines(a)[0]!.text));
  assert.equal(texts.size, Object.keys(ACTIVE_ITEMS).length, 'cada activo dice lo suyo');
  for (const a of Object.values(ACTIVE_ITEMS)) assert.ok(ACTIVE_LINES[a.effect.type], a.id);
});

test('Devuélvase al Remitente: cada bala cercana vuelve a quien la disparó y le hace daño; las lejanas siguen', () => {
  const w = range('v5b-remitente');
  giveActive(w, 'remitente');
  const near = still(w, 200, 120);
  const sender = still(w, 330, 200);
  incoming(w, 260, 190, sender);
  incoming(w, 480, 190, sender);
  const far = w.bullets.at(-1)!;
  assert.ok(useActive(w));
  assert.ok(w.events.some((e) => e.type === 'returned' && e.points.length === 1));
  assert.ok(w.bullets.includes(far) && far.owner === 'enemy');
  const back = w.bullets.find((b) => b.look === 'returned')!;
  assert.ok(back.owner === 'player' && back.vx > 0);
  for (let i = 0; i < ticks(1); i++) step(w, NO_INPUT);
  assert.ok(sender.damageTaken > 0 && near.damageTaken === 0, 'la recibe quien la mandó');
  assert.equal(w.player.hp, w.player.def.maxHp);
});

test('Devuélvase al Remitente: si quien la disparó ya no está, va al más cercano', () => {
  const w = range('v5b-remitente-2');
  giveActive(w, 'remitente');
  const other = still(w, 200, 110);
  incoming(w, 260, 190);
  assert.ok(useActive(w));
  for (let i = 0; i < ticks(1); i++) step(w, NO_INPUT);
  assert.ok(other.damageTaken > 0);
});

test('sin nada que devolver o que cambiar no se gastan las pilas, y se dice por qué', () => {
  for (const id of ['remitente', 'cambio', 'pegamento']) {
    const w = range(`v5b-nada-${id}`);
    giveActive(w, id);
    w.events = [];
    assert.ok(!useActive(w), id);
    assert.equal(w.player.active!.charge, ACTIVE_ITEMS[id]!.charges);
    const e = w.events.find((x) => x.type === 'activeEmpty');
    assert.ok(e?.type === 'activeEmpty' && POINTLESS_LINES[e.pointless ?? ''], id);
    // With no batteries, the reason is the batteries.
    w.player.active!.charge = 0;
    w.events = [];
    useActive(w);
    const f = w.events.find((x) => x.type === 'activeEmpty');
    assert.ok(f?.type === 'activeEmpty' && f.pointless === undefined, id);
  }
});

test('Cambio sin Ticket: cada cosa, por otra de su clase y su calidad; el precio se queda, y tickets y cupones ni se tocan', () => {
  for (let s = 0; s < 12; s++) {
    const w = range(`v5b-cambio-${s}`, 'pila');
    giveActive(w, 'cambio');
    const plain = lying(w, 'objeto', 'cinta', 60);
    const good = lying(w, 'objeto', 'garantia', 120, { price: 20 });
    const gun = lying(w, 'arma', 'grapadora', 260);
    const act = lying(w, 'activo', 'espera', 320, { charge: 0 });
    const ticket: Pickup = { id: w.nextId++, kind: 'ticket', value: 1, x: 380, y: 260, vx: 0, vy: 0, age: 1 };
    w.pickups.push(ticket);
    const ids = [plain, good, gun, act].map((k) => k.id);
    assert.ok(useActive(w));
    assert.ok(plain.item !== 'cinta' && plain.item !== 'pila' && ITEMS[plain.item!]!.quality === undefined, String(plain.item));
    assert.ok(good.item !== 'garantia' && ITEMS[good.item!]!.quality === 'buena' && good.price === 20, String(good.item));
    assert.ok(gun.weapon !== 'grapadora' && WEAPONS[gun.weapon!]!.quality === WEAPONS.grapadora!.quality, String(gun.weapon));
    assert.ok(act.item !== 'espera' && act.item !== 'cambio' && act.charge === 0, String(act.item));
    assert.ok([plain, good, gun, act].every((k, i) => k.id !== ids[i]));
    assert.ok(w.pickups.includes(ticket) && ticket.age === 1);
    assert.equal(w.player.active!.charge, 0);
  }
});

test('Cambio sin Ticket: en una planta, lo que se va vuelve al fondo de la baraja y nada se repite', () => {
  const w = createWorld({ seed: 'v5b-baraja', floor: true });
  const f = w.floor!;
  giveActive(w, 'cambio');
  const id = f.items.shift()!;
  const before = [...f.items, id].sort();
  const k = lying(w, 'objeto', id, 200);
  assert.ok(useActive(w));
  assert.equal(f.items.at(-1), id);
  assert.deepEqual([...f.items, k.item!].sort(), before);
});

test('Caja de Chinchetas: cada voltereta deja cuatro en su camino; pinchan una vez a quien las pisa y se acaban', () => {
  const w = range('v5b-chinchetas', 'caja-chinchetas');
  const x0 = w.player.x;
  for (let i = 0; i < ticks(1); i++) step(w, { ...NO_INPUT, moveX: i === 0 ? 1 : 0, roll: i === 0 });
  const tacks = w.bullets.filter((b) => b.look === 'tack');
  assert.equal(tacks.length, 4);
  assert.ok(tacks.every((b) => b.x >= x0 && b.x <= w.player.x && b.vx === 0));
  assert.ok(tacks.at(-1)!.x - tacks[0]!.x > 25, 'repartidas por el camino');
  const en = still(w, tacks[1]!.x, tacks[1]!.y + 4);
  en.def = { ...en.def, hurt: { x: -3, y: -8, w: 6, h: 8 } };
  for (let i = 0; i < ticks(1); i++) step(w, NO_INPUT);
  const once = en.damageTaken;
  assert.ok(once > 0);
  for (let i = 0; i < ticks(1); i++) step(w, NO_INPUT);
  assert.equal(en.damageTaken, once, 'quieto encima, no se pincha más');
  for (let i = 0; i < ticks(4); i++) step(w, NO_INPUT);
  assert.equal(w.bullets.length, 0, 'se acaban');
});

test('Airbag de Segunda Mano: el golpe duele igual, pero aparta, frena y limpia de balas el corro entero', () => {
  const run = (...items: string[]): { w: World; near: Enemy; far: Enemy } => {
    const w = range('v5b-airbag', ...items);
    const near = still(w, 240, 200);
    const far = still(w, 380, 200);
    incoming(w, 280, 190);
    assert.ok(hurtPlayer(w, 1, -1, 1, 0));
    return { w, near, far };
  };
  const a = run('airbag-segunda-mano');
  assert.equal(a.w.player.hp, a.w.player.def.maxHp - 1);
  assert.ok(a.near.vx > 0 && a.near.slowMul === 0.5 && a.near.slowT! > 2);
  assert.ok(a.far.vx === 0 && !a.far.slowT);
  assert.equal(a.w.bullets.length, 0);
  assert.ok(a.w.events.some((e) => e.type === 'airbag'));
  const b = run();
  assert.ok(b.near.vx === 0 && b.w.bullets.length === 1, 'sin él, nada de eso');
});

test('Monedero Electrónico: un 1 % por cupón hasta 25, y dos de comisión en cada golpe', () => {
  const w = range('v5b-monedero', 'monedero-electronico');
  const dmg = (coupons: number): number => {
    w.player.coupons = coupons;
    w.bullets = [];
    w.player.weapon.cooldown = 0;
    step(w, { ...NO_INPUT, fire: true, aimX: 400, aimY: 190 });
    return w.bullets[0]!.damage / w.player.weapon.def.damage;
  };
  for (const [n, k] of [[0, 1], [10, 1.1], [25, 1.25], [90, 1.25]] as const) assert.ok(Math.abs(dmg(n) - k) < 1e-9, `${n} cupones`);
  w.player.coupons = 3;
  hurtPlayer(w, 1, -1, 1, 0);
  assert.equal(w.player.coupons, 1);
  w.player.invulnerable = 0;
  hurtPlayer(w, 1, -1, 1, 0);
  assert.equal(w.player.coupons, 0);
  assert.equal(walletScale(w.player), 1);
  const poor = range('v5b-sin-monedero');
  poor.player.coupons = 10;
  hurtPlayer(poor, 1, -1, 1, 0);
  assert.equal(poor.player.coupons, 10);
});

test('con los cinco encima la simulación sigue siendo determinista', () => {
  const run = (): string => {
    const w = range('v5b-det', ...Object.keys(LEVELS));
    giveActive(w, 'remitente');
    still(w, 300, 200);
    for (let i = 0; i < ticks(6); i++) {
      if (i % 40 === 0) incoming(w, 300, 190);
      step(w, { ...NO_INPUT, moveX: Math.sin(i / 50), moveY: Math.cos(i / 70), roll: i % 90 === 0, useItem: i === 130, fire: i % 3 === 0, aimX: 300, aimY: 190 });
    }
    return worldHash(w);
  };
  assert.equal(run(), run());
});
