import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../src/data/weapons.ts';
import { weaponProfile } from '../src/data/describe.ts';
import { createWorld, DT, enterRoom, giveWeapon, NO_INPUT, SWAP_TIME, step, addModifier, type Input, type World } from '../src/sim/world.ts';

const aimRight = (w: World): Input => ({ ...NO_INPUT, aimX: w.player.x + 100, aimY: w.player.y - 10 });

/** Empty test room (no enemies, no weapons lying about) with the toaster in the open middle row. */
function range(seed: string): World {
  const w = createWorld({ seed, noEnemies: true });
  w.pickups = [];
  w.dummies = [];
  w.player.x = 60;
  w.player.y = 3 * 24 + 12;
  return w;
}

/** Shots (trigger pulls) and bullets fired in `secs` holding the trigger. */
function fireFor(w: World, secs: number): { shots: number; bullets: number } {
  let shots = 0;
  let bullets = 0;
  for (let i = 0; i < Math.round(secs / DT); i++) {
    const before = w.bullets.length;
    step(w, { ...aimRight(w), fire: true });
    const n = w.events.filter((e) => e.type === 'shot').length;
    shots += n;
    if (n) bullets += w.bullets.filter((b) => b.owner === 'player').length - before;
  }
  return { shots, bullets };
}

test('hay tres armas distintas, con nombre, descripción y sprites que existen', () => {
  const keys = new Set(Object.keys(JSON.parse(readFileSync(new URL('../public/assets/sprites.json', import.meta.url), 'utf8')) as object));
  const ids = Object.keys(WEAPONS);
  assert.ok(ids.length >= 3);
  for (const id of ['secador', 'grapadora']) assert.ok(WEAPONS[id], id);
  for (const def of Object.values(WEAPONS)) {
    assert.ok(def.name.length > 3 && def.description.length > 20, def.id);
    for (const t of [def.look.sprite, def.look.bullet]) assert.ok(keys.has(t), `${def.id}: falta el sprite ${t}`);
  }
  for (const id of FINDABLE_WEAPONS) assert.ok(WEAPONS[id], id);
  // They really play differently: rate, magazine, pellets and range.
  const s = WEAPONS.secador!;
  const g = WEAPONS.grapadora!;
  const p = WEAPONS.plancha!;
  assert.ok(g.fireRate > s.fireRate && g.magazine > s.magazine);
  assert.ok(p.pellets > 1 && p.bulletSpeed * p.bulletLife < (s.bulletSpeed * s.bulletLife) / 2);
});

test('la Sala de Pruebas tiene las armas en sus pedestales y se cogen con el botón de interactuar (andando por encima, no)', () => {
  const w = createWorld({ seed: 'pedestal', noEnemies: true });
  const arms = w.pickups.filter((k) => k.kind === 'arma');
  assert.deepEqual(arms.map((k) => k.weapon).sort(), [...FINDABLE_WEAPONS].sort());
  const k = arms[0]!;
  w.player.x = k.x - 30;
  w.player.y = k.y + 2;
  for (let i = 0; i < 40; i++) step(w, { ...NO_INPUT, moveX: i < 30 ? 1 : 0 });
  assert.equal(w.player.arsenal.length, 1, 'andando por encima no se coge');
  w.player.x = k.x;
  w.player.y = k.y + 2;
  step(w, { ...NO_INPUT, interact: true });
  assert.equal(w.player.arsenal.length, 2);
  assert.equal(w.player.weapon.base.id, k.weapon);
  assert.ok(!w.pickups.includes(k));
  const sw = w.events.find((e) => e.type === 'swap');
  assert.ok(sw && sw.type === 'swap' && sw.found && sw.count === 2);
});

test('rodando por encima de un arma no se coge', () => {
  const w = createWorld({ seed: 'rodar-arma', noEnemies: true });
  const k = w.pickups.find((p) => p.kind === 'arma')!;
  w.pickups = [k];
  w.player.x = k.x - 20;
  w.player.y = k.y + 2;
  step(w, { ...NO_INPUT, moveX: 1, aimX: k.x + 100, aimY: k.y, roll: true });
  let picked = false;
  for (let i = 0; i < 12; i++) {
    step(w, { ...NO_INPUT, moveX: 1 });
    if (w.player.rollT < 0) break;
    picked ||= w.events.some((e) => e.type === 'pickup');
  }
  assert.equal(picked, false);
});

test('cambiar de arma: rueda adelante y atrás, cada una guarda su munición y la recarga se pierde', () => {
  const w = range('cambio');
  giveWeapon(w, 'grapadora');
  giveWeapon(w, 'plancha');
  assert.equal(w.player.arsenal.length, 3);
  assert.equal(w.player.weapon.base.id, 'plancha');
  step(w, { ...aimRight(w), swap: 1 });
  assert.equal(w.player.weapon.base.id, 'secador');
  step(w, { ...aimRight(w), swap: -1 });
  assert.equal(w.player.weapon.base.id, 'plancha');
  step(w, { ...aimRight(w), swap: -1 });
  assert.equal(w.player.weapon.base.id, 'grapadora');
  // Spend some staples, change, come back: they are still spent.
  for (let i = 0; i < 40; i++) step(w, { ...aimRight(w), fire: true });
  const left = w.player.weapon.ammo;
  assert.ok(left < WEAPONS.grapadora!.magazine);
  step(w, { ...aimRight(w), swap: 1 });
  step(w, { ...aimRight(w), swap: -1 });
  assert.equal(w.player.weapon.ammo, left);
  // A reload in progress is lost on changing weapon.
  step(w, { ...aimRight(w), reload: true });
  assert.ok(w.player.weapon.reload > 0);
  step(w, { ...aimRight(w), swap: 1 });
  step(w, { ...aimRight(w), swap: -1 });
  assert.equal(w.player.weapon.reload, 0);
  assert.equal(w.player.weapon.ammo, left);
});

test('el arma nueva tarda un momento en disparar al sacarla', () => {
  const w = range('desenfundar');
  giveWeapon(w, 'grapadora');
  let first = -1;
  for (let i = 0; i < 60 && first < 0; i++) {
    step(w, { ...aimRight(w), fire: true });
    if (w.events.some((e) => e.type === 'shot')) first = i;
  }
  assert.ok(first * DT >= SWAP_TIME - 2 * DT, `primer disparo a ${first * DT}`);
});

test('la grapadora dispara más rápido que el secador y la plancha suelta cinco perdigones de corto alcance', () => {
  const ws = range('cadencia');
  const wg = range('cadencia');
  giveWeapon(wg, 'grapadora');
  const s = fireFor(ws, 1.5).shots;
  const g = fireFor(wg, 1.5).shots;
  assert.ok(g > s, `grapadora ${g} frente a secador ${s}`);

  const wp = range('perdigones');
  giveWeapon(wp, 'plancha');
  for (let i = 0; i < 30; i++) step(wp, aimRight(wp));
  step(wp, { ...aimRight(wp), fire: true });
  const pellets = wp.bullets.filter((b) => b.owner === 'player');
  assert.equal(pellets.length, WEAPONS.plancha!.pellets);
  const x0 = wp.player.x;
  let far = 0;
  for (let i = 0; i < 60; i++) {
    step(wp, aimRight(wp));
    for (const b of wp.bullets) far = Math.max(far, b.x - x0);
  }
  assert.ok(far < 130, `el vapor llega a ${far} px`);
  assert.equal(wp.bullets.length, 0);
});

test('los modificadores valen para todas las armas que lleva', () => {
  const w = range('mods-armas');
  giveWeapon(w, 'grapadora');
  addModifier(w, { id: 'prueba', stats: [{ stat: 'damage', add: 1 }, { stat: 'magazine', add: 4 }] });
  for (const ws of w.player.arsenal) {
    assert.equal(ws.def.damage, ws.base.damage + 1, ws.base.id);
    assert.equal(ws.def.magazine, ws.base.magazine + 4, ws.base.id);
    assert.equal(ws.ammo, ws.def.magazine, ws.base.id);
  }
  // A weapon found later comes with them too.
  giveWeapon(w, 'plancha');
  assert.equal(w.player.weapon.def.damage, WEAPONS.plancha!.damage + 1);
  assert.equal(w.player.weapon.ammo, WEAPONS.plancha!.magazine + 4);
  assert.equal(w.player.weapon.base.damage, WEAPONS.plancha!.damage, 'los datos no se tocan');
  assert.equal(w.player.weapon.base, WEAPONS.plancha, 'la base es la de los datos');
});

test('en la planta, las armas salen de los cofres (no sueltas) y cambian con la semilla', () => {
  const found = new Set<string>();
  // (As many floors as it takes: the more weapons there are, the longer each one takes to turn up.)
  for (let i = 0; i < 80 || (i < 600 && found.size < weaponsUpTo(1).length); i++) {
    const w = createWorld({ seed: `tesoro${i}`, floor: true });
    w.noDamage = true;
    const f = w.floor!;
    assert.equal(w.pickups.filter((k) => k.kind === 'arma').length, 0, 'la entrada no tiene armas');
    const t = f.layout.rooms.find((r) => r.kind === 'treasure')!;
    enterRoom(w, t.id, f.layout.rooms[t.id]!.doors[0]!.dir);
    assert.equal(w.pickups.filter((k) => k.kind === 'arma').length, 0, 'nada suelto en el tesoro (nota del humano del 2026-10-30)');
    w.player.tickets = 2;
    for (const c of w.room.props.filter((pr) => pr.chest)) {
      w.player.x = c.x;
      w.player.y = c.box.y + c.box.h + 6;
      step(w, { ...NO_INPUT, interact: true });
      assert.ok(c.chest!.open, `semilla ${i}: el cofre no se abre`);
    }
    for (const k of w.pickups) if (k.kind === 'arma') found.add(k.weapon!);
    // Coming back does not stock it again.
    const back = f.layout.rooms[t.id]!.doors[0]!;
    enterRoom(w, back.to, back.dir);
    enterRoom(w, t.id, back.dir);
    assert.equal(w.room.props.filter((pr) => pr.chest).length, 1, 'un cofre por sala (nota del humano del 2026-11-13)');
  }
  assert.deepEqual([...found].sort(), weaponsUpTo(1).sort());
});

test('cada arma gana claramente en algo y pierde en otra cosa (nota del humano)', () => {
  const ids = Object.keys(WEAPONS);
  // What each one is good at, bigger is better (a tight spread is accuracy).
  const traits: Record<string, (id: string) => number> = {
    'daño por segundo': (id) => weaponProfile(WEAPONS[id]!).dps,
    'daño por disparo': (id) => weaponProfile(WEAPONS[id]!).alpha,
    alcance: (id) => weaponProfile(WEAPONS[id]!).range,
    'segundos de cargador': (id) => weaponProfile(WEAPONS[id]!).magazineSeconds,
    puntería: (id) => -WEAPONS[id]!.spreadDeg,
    cadencia: (id) => WEAPONS[id]!.fireRate,
    // Bullets in the air: what a weapon of many pellets has (the Picahielos, M13 (3)).
    'balas por segundo': (id) => WEAPONS[id]!.fireRate * WEAPONS[id]!.pellets,
    'enemigos que atraviesa': (id) => WEAPONS[id]!.bullets?.pierce ?? 0,
    'estallido de etiquetas': (id) => WEAPONS[id]!.bullets?.tag?.mul ?? 0,
    // Stiffening what it hits: the Plancha's starch spray (M13 (4)).
    'frena al enemigo': (id) => 1 - (WEAPONS[id]!.bullets?.slow?.mul ?? 1),
    // Bullets that chase (the Notificaciones Push, M13 (6)): seconds they keep seeking.
    persigue: (id) => WEAPONS[id]!.bullets?.homing?.time ?? 0,
    'velocidad de bala': (id) => WEAPONS[id]!.bulletSpeed,
    // M14 (l4b): the prize weapons. Drops that stay where they land (the Soldador de Estaño), hits
    // on «the right channel» (the Mando Universal), push and bullet size (the Mando's pinpoint).
    'se queda pegada': (id) => WEAPONS[id]!.bullets?.stick?.time ?? 0,
    crítico: (id) => (WEAPONS[id]!.bullets?.crit?.chance ?? 0) * (WEAPONS[id]!.bullets?.crit?.mul ?? 1),
    empuje: (id) => WEAPONS[id]!.knockback,
    'tamaño de bala': (id) => WEAPONS[id]!.bulletRadius,
    // M14 (v1): the popcorn, the disc that comes back, the current that jumps, the bounces.
    palomitas: (id) => WEAPONS[id]!.bullets?.pop?.count ?? 0,
    'ida y vuelta': (id) => (WEAPONS[id]!.bullets?.recall ? 1 : 0),
    'salta a otros': (id) => WEAPONS[id]!.bullets?.arc?.jumps ?? 0,
    rebotes: (id) => WEAPONS[id]!.bullets?.bounce ?? 0,
    // M14 (v2): gathering speed, dragging, putting out, the cloud and the instalments.
    'coge velocidad': (id) => WEAPONS[id]!.spin?.up ?? 0,
    arrastra: (id) => WEAPONS[id]!.bullets?.pull?.force ?? 0,
    'apaga balas': (id) => WEAPONS[id]!.bullets?.quench ?? 0,
    nube: (id) => WEAPONS[id]!.lob?.cloud.life ?? 0,
    'a plazos': (id) => WEAPONS[id]!.bullets?.owe?.times ?? 0,
    // M14 (v3): the line, the price, the darts, the distance and the jackpot.
    cuerda: (id) => WEAPONS[id]!.cord?.fanDeg ?? 0,
    'sube el precio': (id) => (WEAPONS[id]!.bullets?.focus?.step ?? 0) * (WEAPONS[id]!.bullets?.focus?.max ?? 0),
    'se recoge': (id) => WEAPONS[id]!.fetch?.time ?? 0,
    'de lejos': (id) => WEAPONS[id]!.bullets?.far?.mul ?? 0,
    premio: (id) => Math.max(0, ...(WEAPONS[id]!.reels ?? []).map((r) => r.count)),
    // M14 (v4): the swing, the bang at the end, the string, the beam and the last word.
    'devuelve balas': (id) => WEAPONS[id]!.swing?.bat ?? 0,
    'estalla a la vez': (id) => WEAPONS[id]!.snooze?.mul ?? 0,
    'se guía': (id) => WEAPONS[id]!.leash?.rate ?? 0,
    'llega en el acto': (id) => (WEAPONS[id]!.ray ? 1 : 0),
    // M14 (p5): the pig's savings.
    intereses: (id) => WEAPONS[id]!.interest?.rate ?? 0,
    remata: (id) => WEAPONS[id]!.bullets?.cutoff?.below ?? 0,
    'daño por bala': (id) => WEAPONS[id]!.damage,
    recarga: (id) => -WEAPONS[id]!.reloadTime,
  };
  for (const id of ids) {
    // With fifteen weapons (M14 (v1)) not all of them can be the worst at something: compared two by
    // two instead, so that none is simply a better (or a worse) version of another.
    for (const other of ids) {
      if (other === id) continue;
      // «Clearly»: at least 20 % better.
      const wins = Object.values(traits).filter((f) => f(id) > f(other) + Math.abs(f(other)) * 0.2);
      assert.ok(wins.length > 0, `${id} no gana a ${other} en nada`);
    }
    // And each one is the best, or nearly, at something.
    const tops = Object.values(traits).filter((f) => f(id) > 0 && ids.filter((o) => f(o) > f(id)).length < 2);
    assert.ok(tops.length > 0 || Object.values(traits).some((f) => f(id) < 0 && ids.every((o) => f(o) <= f(id))), `${id} no destaca en nada`);
  }
  // Real differences of damage, not only of rate.
  assert.ok(new Set(ids.map((id) => WEAPONS[id]!.damage)).size > 1, 'todas hacen el mismo daño por bala');
  // The starting weapon is the weakest per second: whatever turns up is an upgrade in something.
  const start = weaponProfile(WEAPONS.secador!).dps;
  for (const id of FINDABLE_WEAPONS) assert.ok(weaponProfile(WEAPONS[id]!).dps > start, id);
});
