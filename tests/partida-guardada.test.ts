// M14d (c1): the run kept between visits. What is saved at the entrance of a floor gives back the
// same floor and the same toaster, and a broken or old save is the same as none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontText, textWidth } from '../src/art/font.ts';
import { resumeLabel, restartText, RESUME_LINE, quitKeptText, QUIT_HUB_TEXT } from '../src/data/texts.ts';
import { ITEMS } from '../src/data/items.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { checkpointOf, parseCheckpoint, resumeRun, type RunTally } from '../src/sim/checkpoint.ts';
import { addModifier, createWorld, giveActive, giveItem, giveWeapon, nextFloor, NO_INPUT, step, type World } from '../src/sim/world.ts';

const TALLY: RunTally = { seconds: 412.5, kills: 61, bosses: ['nevera-suprema'], recorded: false };
/** Saved, written down, read again and gone on with. */
const roundTrip = (w: World): World => resumeRun(parseCheckpoint(JSON.stringify(checkpointOf(w, TALLY)))!);

/** Floor 2 of a run that has bought, found and lost a bit of everything. */
function loaded(): World {
  const w = createWorld({ seed: 'guardada', floor: true, level: 1, unlocked: ['batidora'], locked: ['contenedor-amarillo'], visitors: { fresh: ['buzon', 'regalo'], back: ['fichador'] } });
  for (const id of ['grapadora', 'hucha', 'palomitera']) giveWeapon(w, id);
  for (const id of ['pila', 'manual', 'resistencia', 'cinco-estrellas'].filter((i) => ITEMS[i])) giveItem(w, id);
  addModifier(w, { id: 'cinco-estrellas-corazon', stats: [{ stat: 'maxHp', add: 2 }] });
  addModifier(w, { id: 'financiacion', stats: [{ stat: 'maxHp', add: -2 }] });
  giveActive(w, 'pegamento', 0);
  const p = w.player;
  Object.assign(p, { coupons: 17, tickets: 2, hp: 3, stars: 2, starsHurt: true, pet: 1, toasts: 5 });
  p.arsenal[0]!.ammo = 1;
  p.arsenal[2]!.ammo = 4;
  p.arsenal[2]!.earned = 0.4;
  // (The weapon just drawn is ready long before the floor is won.)
  p.weapon.cooldown = 0;
  w.docs = ['recibo'];
  w.won = true;
  return nextFloor(w)!;
}

/** What has to be the same on both sides. */
const face = (w: World): unknown => {
  const p = w.player;
  const f = w.floor!;
  return {
    seed: w.seed, level: w.level, service: w.service, unlocked: w.unlocked, locked: w.locked, visitors: w.visitors, docs: w.docs,
    hp: p.hp, maxHp: p.def.maxHp, speed: p.def.speed, coupons: p.coupons, tickets: p.tickets, items: p.items, mods: p.mods.map((m) => m.id), synergies: p.synergies, active: p.active,
    arsenal: p.arsenal.map((ws) => ({ id: ws.base.id, ammo: ws.ammo, earned: ws.earned, def: ws.def })), slot: p.slot, hand: p.weapon.base.id,
    counters: [p.stars, p.starsHurt, p.pet, p.toasts], at: [p.x, p.y],
    layout: f.layout, rooms: f.rooms.map((r) => r.template), boss: f.boss, weapons: f.weapons, itemsLeft: f.items, actives: f.actives, visit: f.visit,
    rng: w.rng.state(),
  };
};

test('M14d (c1): retomada, es la misma planta con la misma tostadora', () => {
  const w = loaded();
  const back = roundTrip(w);
  assert.deepEqual(face(back), face(w));
  assert.equal(back.player.weapon, back.player.arsenal[back.player.slot]);
  assert.deepEqual(back.events, [], 'nada se anuncia como recién cogido');
});

test('M14d (c1): retomarla dos veces seguidas no da ni quita nada', () => {
  const w = loaded();
  assert.deepEqual(face(roundTrip(roundTrip(w))), face(w));
});

test('M14d (c1): cada arma y cada objeto se guardan', () => {
  const w = createWorld({ seed: 'todo', floor: true, level: 3 });
  for (const id of Object.keys(WEAPONS)) giveWeapon(w, id);
  for (const id of Object.keys(ITEMS)) giveItem(w, id);
  const p = w.player;
  const back = roundTrip(w).player;
  assert.deepEqual(back.items, p.items);
  assert.deepEqual(back.arsenal.map((ws) => ws.def), p.arsenal.map((ws) => ws.def));
  assert.equal(back.def.maxHp, p.def.maxHp);
});

test('M14d (c1): la planta retomada se juega igual, tic a tic', () => {
  const a = loaded();
  const b = roundTrip(a);
  a.events = [];
  for (let i = 0; i < 600; i++) {
    const input = { ...NO_INPUT, moveX: Math.sin(i / 40), moveY: -Math.cos(i / 25), aimX: 200, aimY: 10, fire: i % 90 < 45 };
    step(a, input);
    step(b, input);
  }
  assert.deepEqual([b.player.x, b.player.y, b.player.weapon.ammo, b.bullets.length], [a.player.x, a.player.y, a.player.weapon.ammo, a.bullets.length]);
});

test('M14d (c1): no se guarda ni la sala suelta ni una tostadora de baja', () => {
  assert.equal(checkpointOf(createWorld({ seed: 'x', room: 'sala-pruebas' }), TALLY), null);
  const w = createWorld({ seed: 'x', floor: true });
  w.over = true;
  assert.equal(checkpointOf(w, TALLY), null);
});

test('M14d (c1): lo que lleva la partida (tiempo, bajas, jefes) también vuelve', () => {
  const c = parseCheckpoint(JSON.stringify(checkpointOf(loaded(), { ...TALLY, recorded: true })))!;
  assert.deepEqual([c.seconds, c.kills, c.bosses, c.recorded], [412.5, 61, ['nevera-suprema'], true]);
});

test('M14d (c1): una partida rota, vieja o tocada a mano no rompe nada', () => {
  const good = checkpointOf(loaded(), TALLY)!;
  const spoilt = [{ version: 0 }, { character: 'horno' }, { level: 9 }, { level: 1.5 }, { seed: 4 }].map((o) => JSON.stringify({ ...good, ...o }));
  for (const raw of [null, '', '{', 'null', '[]', '7', '{}', ...spoilt]) {
    assert.equal(parseCheckpoint(raw), null, String(raw).slice(0, 40));
  }
  // What no longer exists is left out; the rest goes on.
  const odd = {
    ...good, mods: ['pila', 'no-existe', 'toString', { id: 'trampa', maxHp: 20 }, 4],
    weapons: [{ id: 'constructor', ammo: 3 }, { id: 'grapadora', ammo: 1e9 }], slot: 7, hp: 'mucha',
    active: { id: 'nada', charge: 2 }, coupons: -4, visitors: { fresh: ['nadie', 'buzon'] }, counters: null, flags: 'no',
  };
  const w = resumeRun(parseCheckpoint(JSON.stringify(odd))!);
  assert.deepEqual(w.player.items, ['pila']);
  assert.deepEqual(w.player.arsenal.map((ws) => ws.base.id), ['grapadora']);
  assert.equal(w.player.weapon.ammo, w.player.weapon.def.magazine);
  assert.deepEqual([w.player.hp, w.player.coupons, w.player.active, w.player.slot], [1, 0, null, 0]);
  // With no weapon left it has at least its own.
  const bare = resumeRun(parseCheckpoint(JSON.stringify({ ...good, weapons: [] }))!);
  assert.equal(bare.player.arsenal.length, 1);
  for (let i = 0; i < 60; i++) step(bare, { ...NO_INPUT, fire: true });
});

test('M14d (c1): los textos caben en su ventana', () => {
  for (const l of [1, 6]) {
    assert.ok(textWidth(fontText(`» ${resumeLabel(l)} «`)) <= 190, resumeLabel(l));
    for (const t of [restartText(l), quitKeptText(l)]) assert.ok(textWidth(fontText(t)) <= 290, `${textWidth(fontText(t))}: ${t}`);
  }
  for (const t of [QUIT_HUB_TEXT, RESUME_LINE]) assert.ok(textWidth(fontText(t)) <= 290, t);
});
