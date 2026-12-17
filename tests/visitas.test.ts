// M14 (p1): the visitors at the floors' entrances: who comes, what they ask, how they pay and what the profile keeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textWidth } from '../src/art/font.ts';
import { DIALOGUE_PAGE_MAX } from '../src/data/dialogues.ts';
import { ACHIEVEMENTS } from '../src/data/logros.ts';
import { ITEMS } from '../src/data/items.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { PROPS } from '../src/data/props.ts';
import { VISITOR_CHANCE, VISITORS, visitorLocked, type VisitorId } from '../src/data/visitors.ts';
import { deedsOf } from '../src/sim/achievements.ts';
import { stationPages } from '../src/sim/dialogue.ts';
import { emptyProfile, parseProfile, recordFloor, recordRun, type Profile } from '../src/sim/profile.ts';
import { carrying, errandBoxes, pickVisit, termLeft, visitorPool, visitPages, type VisitorPool } from '../src/sim/visitors.ts';
import { createWorld, DT, enterRoom, giveWeapon, hurtPlayer, interactable, nextFloor, NO_INPUT, step, type World } from '../src/sim/world.ts';

const ALL: VisitorPool = { fresh: VISITORS.map((v) => v.id), back: [] };
const entrance = (visit: VisitorId, over: Partial<Parameters<typeof createWorld>[0]> = {}): World =>
  createWorld({ seed: 'visita', floor: true, level: 2, visit, visitors: ALL, locked: visitorLocked([]), ...over });
const talk = (w: World): string[] => {
  const st = w.room.stations[0]!;
  w.player.x = st.x;
  w.player.y = st.y + 12;
  w.events = [];
  step(w, { ...NO_INPUT, interact: true });
  const said = w.events.flatMap((e) => (e.type === 'visit' ? [e.step] : []));
  step(w, NO_INPUT);
  return said;
};
/** Walks into the n-th combat room not cleared yet and takes everything apart after `secs`; `hurt`: with a hit in between. */
function clearOne(w: World, secs = 1, hurt = false): void {
  const combat = w.floor!.layout.rooms.filter((r) => r.kind === 'combat').map((r) => r.id);
  const id = combat.find((i) => !w.floor!.rooms[i]!.cleared) ?? combat[0]!;
  // (Out of rooms: the first one again, full.)
  w.floor!.rooms[id]!.cleared = false;
  enterRoom(w, id, 'S');
  w.noDamage = false;
  if (hurt) {
    w.player.invulnerable = 0;
    w.player.hp = w.player.def.maxHp;
    assert.ok(hurtPlayer(w, 1, -1, 1, 0));
  }
  w.shutTick = w.tick - Math.round(secs / DT);
  for (let i = 0; i < 400 && w.doorsShut; i++) {
    w.bullets = [];
    w.emitters = [];
    w.player.invulnerable = 1;
    for (const en of w.enemies) en.damageTaken = en.def.hp;
    const t = w.shutTick;
    step(w, NO_INPUT);
    w.shutTick = t + 1;
  }
  assert.ok(!w.doorsShut, 'la sala se limpia');
}

test('visitas: los datos se sostienen (objeto propio, textos que caben, plantas, prop)', () => {
  const rewards = new Set<string>();
  for (const v of VISITORS) {
    assert.ok(v.pays === 'arma' ? WEAPONS[v.reward] : ITEMS[v.reward], `${v.id}: existe ${v.reward}`);
    assert.ok(!ACHIEVEMENTS.some((a) => a.reward?.id === v.reward), `${v.reward} no es también de un mérito`);
    rewards.add(v.reward);
    assert.ok(PROPS[v.prop]);
    assert.ok(v.levels[0] >= 1 && v.levels[1] <= 5);
    const some = [v.retry, v.taken, v.poor, v.late].flatMap((l) => l ?? []);
    const pages = [...v.ask, ...v.askAgain, ...some, ...v.waiting, ...v.thanks, ...v.hub.again, ...v.hub.lines.flatMap((l) => l.pages)];
    for (const p of pages) {
      assert.ok(p.length <= DIALOGUE_PAGE_MAX, `«${p}» no cabe`);
      assert.ok(!p.includes('!'), `«${p}»: sin exclamaciones`);
    }
    assert.equal(new Set(pages).size, pages.length, `${v.id} no se repite`);
    assert.ok(!v.returns || v.askAgain.length > 0);
    assert.ok(textWidth(v.short.toUpperCase()) <= 90, `${v.short}: cabe bajo el plano`);
  }
  assert.equal(rewards.size, VISITORS.length);
});

test('visitas: quién viene depende del perfil', () => {
  const p = emptyProfile();
  assert.deepEqual(visitorPool(p), { fresh: [], back: [] }, 'en la primera partida, nadie');
  assert.deepEqual(visitorPool({ ...p, runs: 2 }).fresh, ['buzon']);
  assert.deepEqual(visitorPool({ ...p, runs: 2, bosses: { 'lavadora-eco': 1 } }).fresh, ['buzon', 'regalo'], 'vale cualquier jefe');
  const helped: Profile = { ...p, runs: 5, visitors: ['buzon'] };
  assert.deepEqual(visitorPool(helped), { fresh: ['fichador'], back: ['buzon'] }, 'el Reloj viene después del Buzón, que vuelve');
  assert.deepEqual(visitorPool({ ...helped, visitors: ['regalo'] }).back, [], 'el Regalo, devuelto, no vuelve');
});

test('visitas: a veces hay alguien en la entrada, y nada más de la planta cambia', () => {
  let n = 0;
  for (let i = 0; i < 300; i++) {
    const v = pickVisit(`s${i}`, 3, ALL);
    if (v) n++;
    assert.deepEqual(v, pickVisit(`s${i}`, 3, ALL));
    const first = pickVisit(`s${i}`, 1, ALL);
    if (first) assert.equal(first.id, 'buzon', 'en la planta 1 solo sale el Buzón');
  }
  assert.ok(Math.abs(n / 300 - VISITOR_CHANCE) < 0.08, `${n} de 300`);
  assert.equal(pickVisit('x', 3, undefined), null);
  const a = createWorld({ seed: 'igual', floor: true, level: 3 });
  const b = createWorld({ seed: 'igual', floor: true, level: 3, visit: 'regalo' });
  assert.equal(a.floor!.visit, null);
  assert.deepEqual(a.floor!.layout, b.floor!.layout);
  assert.deepEqual(a.floor!.rooms.map((r) => r.template), b.floor!.rooms.map((r) => r.template));
});

test('visitas: en la entrada de cada planta tiene sitio y se llega a hablar con ella', () => {
  for (let level = 1; level <= 5; level++) {
    for (const v of VISITORS) {
      for (let i = 0; i < 8; i++) {
        const w = entrance(v.id, { level, seed: `sitio${i}` });
        assert.equal(w.room.stations.length, 1, `${v.id} en la planta ${level}`);
        const st = w.room.stations[0]!;
        for (const d of w.room.doors) assert.ok(d.dir !== 'N' || Math.abs(d.x + d.w / 2 - st.x) > 40, 'no tapa la puerta del fondo');
        // From the start, walking: first up to the back wall, then across to it.
        for (let k = 0; k < 400 && interactable(w)?.kind !== 'station'; k++) {
          const dx = st.x - w.player.x;
          const far = w.player.y > st.y + 16;
          step(w, { ...NO_INPUT, moveX: far ? 0 : Math.sign(dx), moveY: far ? -1 : 0 });
        }
        assert.equal(interactable(w)?.kind, 'station', `se llega a ${v.id} en la planta ${level} (${i})`);
      }
    }
  }
});

test('buzón: tres salas seguidas sin un rasguño; un golpe y vuelta a empezar; el premio llega donde estés', () => {
  const w = entrance('buzon');
  clearOne(w);
  assert.equal(w.floor!.visit!.rooms, 0, 'sin hablar con él, no cuenta');
  enterRoom(w, w.floor!.layout.start, 'S');
  assert.deepEqual(talk(w), ['ask']);
  assert.deepEqual(talk(w), ['wait']);
  clearOne(w);
  clearOne(w);
  assert.equal(w.floor!.visit!.rooms, 2);
  clearOne(w, 1, true);
  assert.equal(w.floor!.visit!.rooms, 0, 'el golpe se lleva las dos, y la sala del golpe no cuenta');
  clearOne(w);
  clearOne(w);
  w.events = [];
  clearOne(w);
  assert.equal(w.floor!.visit!.state, 'hecho');
  assert.ok(w.pickups.some((k) => k.item === 'carta-certificada'), 'el premio, en la misma sala');
  assert.deepEqual(w.helped, ['buzon']);
  enterRoom(w, w.floor!.layout.start, 'S');
  assert.deepEqual(talk(w), ['done']);
});

test('reloj de fichar: solo cuentan las salas rápidas, seguidas o no', () => {
  const w = entrance('fichador');
  talk(w);
  clearOne(w, 5);
  clearOne(w, 16);
  assert.equal(w.floor!.visit!.rooms, 1, 'la lenta no cuenta, pero no quita nada');
  clearOne(w, 5, true);
  clearOne(w, 14);
  assert.equal(w.floor!.visit!.state, 'hecho', 'los golpes le dan igual');
  assert.ok(w.pickups.some((k) => k.item === 'horas-extra'));
});

test('regalo: acepta un ticket, uno solo, y deja el lazo delante', () => {
  const w = entrance('regalo');
  w.player.tickets = 2;
  assert.deepEqual(talk(w), ['ask'], 'primero lo pide: no se lo queda sin avisar');
  assert.equal(w.player.tickets, 2);
  assert.deepEqual(talk(w), ['done']);
  assert.equal(w.player.tickets, 1);
  assert.ok(w.pickups.some((k) => k.item === 'lazo-reutilizado'));
  const poor = entrance('regalo');
  poor.player.tickets = 0;
  talk(poor);
  assert.deepEqual(talk(poor), ['wait']);
  assert.equal(poor.floor!.visit!.state, 'encargo');
});

test('mochila: el pedido va en la cabeza hasta la sala del jefe; al tercer golpe se pierde y hay que volver a por otro', () => {
  const w = entrance('mochila', { level: 3 });
  const v = w.floor!.visit!;
  const hit = (): string[] => {
    w.noDamage = false;
    w.player.invulnerable = 0;
    w.player.hp = w.player.def.maxHp;
    w.events = [];
    assert.ok(hurtPlayer(w, 1, -1, 1, 0));
    return w.events.flatMap((e) => (e.type === 'errand' ? [e.step] : []));
  };
  assert.equal(carrying(v), false);
  assert.deepEqual(hit(), [], 'sin pedido, los golpes no cuentan');
  assert.deepEqual(talk(w), ['ask']);
  assert.ok(carrying(v));
  assert.deepEqual(errandBoxes(v), { total: 3, on: 3 });
  assert.deepEqual([hit(), hit()], [['dent'], ['dent']]);
  assert.deepEqual(errandBoxes(v), { total: 3, on: 1 });
  assert.deepEqual(hit(), ['lost']);
  assert.equal(carrying(v), false);
  assert.ok(visitPages(v, 'ask', 0)[0]!.startsWith('Pedido devuelto'));
  assert.deepEqual(talk(w), ['ask']);
  clearOne(w);
  assert.ok(carrying(v), 'limpiar salas ni suma ni resta');
  enterRoom(w, w.floor!.layout.rooms.find((r) => r.kind === 'boss')!.id, 'S');
  step(w, NO_INPUT);
  assert.ok(carrying(v), 'durante la presentación del jefe, aún no');
  for (let i = 0; i < 900 && w.intro; i++) step(w, NO_INPUT);
  step(w, NO_INPUT);
  assert.equal(v.state, 'hecho');
  assert.ok(w.pickups.some((k) => k.item === 'casco-talla-unica'));
  assert.deepEqual(w.helped, ['mochila']);
});

/** The boss's room, its boss introduced and taken apart; the coupons it leaves by itself, without any visit, are in `plain`. */
function beatBoss(w: World): void {
  w.noDamage = true;
  enterRoom(w, w.floor!.layout.rooms.find((r) => r.kind === 'boss')!.id, 'S');
  for (let i = 0; i < 900 && w.intro; i++) step(w, NO_INPUT);
  w.pickups = [];
  const boss = w.enemies.find((en) => en.def.boss)!;
  for (let i = 0; i < 4000 && boss.state !== 'dying'; i++) {
    boss.damageTaken = boss.def.hp;
    step(w, NO_INPUT);
  }
}
const purse = (w: World): number => w.player.coupons + w.pickups.filter((k) => k.kind === 'cupon').length;

test('cajero: se queda todos los cupones (cinco por lo menos) y, con el jefe a tiempo, los devuelve con la mitad más y la Hucha', () => {
  const w = entrance('cajero', { level: 3 });
  const v = w.floor!.visit!;
  w.player.coupons = 4;
  assert.deepEqual(talk(w), ['ask'], 'primero lo explica');
  assert.deepEqual(talk(w), ['poor']);
  assert.equal(w.player.coupons, 4, 'con cuatro, ni los toca');
  w.player.coupons = 11;
  assert.equal(termLeft(v), null);
  assert.deepEqual(talk(w), ['taken']);
  assert.equal(w.player.coupons, 0);
  assert.equal(v.saved, 11);
  assert.deepEqual(talk(w), ['wait'], 'una sola vez');
  const left = termLeft(v)!;
  assert.ok(left > 290 && left <= 300);
  beatBoss(w);
  assert.equal(v.state, 'hecho');
  assert.equal(purse(w), 17);
  assert.ok(w.pickups.some((k) => k.kind === 'arma' && k.weapon === 'hucha'), 'su premio es un arma');
  assert.deepEqual(w.helped, ['cajero']);
});

test('cajero: los intereses tienen tope', () => {
  const w = entrance('cajero', { level: 4 });
  w.player.coupons = 40;
  talk(w);
  talk(w);
  beatBoss(w);
  assert.equal(purse(w), 52);
});

test('cajero: fuera de plazo cobra comisión, no paga nada y puede volver a salir; sin ingreso no pasa nada', () => {
  const w = entrance('cajero', { level: 3 });
  const v = w.floor!.visit!;
  w.player.coupons = 10;
  talk(w);
  talk(w);
  v.savedT = 301;
  assert.equal(termLeft(v), 0);
  beatBoss(w);
  assert.equal(purse(w), 7);
  assert.ok(!w.pickups.some((k) => k.kind === 'arma'));
  assert.deepEqual(w.helped, []);
  assert.ok(visitPages(v, 'done', 0)[0]!.startsWith('Plazo vencido'));
  w.won = true;
  assert.ok(nextFloor(w)!.visitors!.fresh.includes('cajero'));
  const no = entrance('cajero', { level: 3 });
  no.player.coupons = 10;
  talk(no);
  beatBoss(no);
  assert.equal(purse(no), 10);
  assert.equal(no.floor!.visit!.state, 'encargo');
});

test('Hucha de Cerdito: no sale en los cofres hasta cumplir con el Cajero; se llena sola, más deprisa cuanto más le queda', () => {
  assert.ok(visitorLocked([]).includes('hucha') && !visitorLocked(['cajero']).includes('hucha'));
  for (let i = 0; i < 12; i++) assert.ok(!createWorld({ seed: `hucha${i}`, floor: true, level: 5, locked: visitorLocked([]) }).floor!.weapons.includes('hucha'));
  const w = createWorld({ seed: 'intereses', noEnemies: true });
  w.noDamage = true;
  giveWeapon(w, 'hucha');
  const pig = w.player.weapon;
  const after = (ammo: number, secs: number): number => {
    pig.ammo = ammo;
    pig.reload = 0;
    delete pig.earned;
    for (let i = 0; i < Math.round(secs / DT); i++) step(w, NO_INPUT);
    return pig.ammo - ammo;
  };
  const [few, many] = [after(4, 2), after(16, 2)];
  assert.ok(few <= 1 && many >= 3, `con 4, +${few}; con 16, +${many}`);
  assert.equal(after(27, 4), 1, 'nunca más que el cargador');
  assert.equal(after(0, 2), 0, 'vacía no da nada');
  // Put away, it goes on earning.
  w.player.slot = 0;
  w.player.weapon = w.player.arsenal[0]!;
  assert.ok(after(16, 2) >= 3);
});

test('visitas: las que vuelven pagan con un ticket', () => {
  const w = entrance('buzon', { visitors: { fresh: [], back: ['buzon'] } });
  assert.ok(visitPages(w.floor!.visit!, 'ask', 0)[0]!.startsWith('La opinión de la otra vez'));
  talk(w);
  for (let i = 0; i < 3; i++) clearOne(w);
  assert.equal(w.floor!.visit!.state, 'hecho');
  assert.ok(w.pickups.some((k) => k.kind === 'ticket'));
  assert.ok(!w.pickups.some((k) => k.item === 'carta-certificada'));
  assert.deepEqual(w.helped, []);
});

test('visitas: su objeto no sale en ningún sitio hasta cumplir el encargo, y la siguiente planta no las repite', () => {
  const w = entrance('buzon', { level: 1 });
  const locked = visitorLocked([]);
  assert.ok(w.floor!.items.every((id) => !locked.includes(id)));
  assert.deepEqual(visitorLocked(['buzon']), locked.filter((id) => id !== 'carta-certificada'));
  talk(w);
  for (let i = 0; i < 3; i++) clearOne(w);
  w.won = true;
  const up = nextFloor(w)!;
  assert.deepEqual(up.visitors?.fresh, ['regalo', 'fichador', 'mochila', 'cajero']);
});

test('visitas: el perfil se queda con quien ayudas, y habla en el Mostrador', () => {
  const w = entrance('regalo');
  talk(w);
  talk(w);
  const floor = { character: 'tostadora', seconds: 100, items: [], weapons: [], ...deedsOf(w) };
  const p = recordFloor(emptyProfile(), floor);
  assert.deepEqual(p.visitors, ['regalo']);
  const q = recordRun(p, { ...floor, outcome: 'down', kills: 0, coupons: 0, bosses: [], visitors: ['regalo', 'buzon', 'nadie'] });
  assert.deepEqual(q.visitors, ['regalo', 'buzon'], 'sin repetir, y solo los que existen');
  assert.deepEqual(parseProfile(JSON.stringify(q)).visitors, q.visitors);
  assert.deepEqual(parseProfile('{"runs":3}').visitors, [], 'una partida guardada de antes');
  for (const v of VISITORS) {
    const here = stationPages(v.id, q);
    assert.equal(here.length > 0, q.visitors.includes(v.id), `${v.id} solo habla si vive allí`);
    if (here.length) assert.equal(new Set([0, 1, 2, 3].map((h) => stationPages(v.id, q, h)[0])).size, 4);
  }
});
