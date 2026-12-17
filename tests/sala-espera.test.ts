// M14 (p3): what the visitors of the waiting room are good for: the Reloj's best times, the Regalo's
// swap for the first ticket and the Buzón's suggestion for floor 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontText, textWidth } from '../src/art/font.ts';
import { ITEMS } from '../src/data/items.ts';
import { SUGGESTIONS } from '../src/data/suggestions.ts';
import { DEFAULT_KEY_WORDS, SUGGESTION_DONE, SUGGESTION_LOST, TIMES_FLOORS, winReport } from '../src/data/texts.ts';
import { visitorLocked, VISITORS } from '../src/data/visitors.ts';
import { giftLayout, suggestionLayout, timesLayout, type WaitLayout } from '../src/render/espera.ts';
import { HUD_H, HUD_W } from '../src/render/hud.ts';
import { deedsOf } from '../src/sim/achievements.ts';
import { GIFT_CHOICES, GIFT_LEVEL, giftOffers, nextGift, suggestionOf, toggleSuggestion, type RunPrep } from '../src/sim/favors.ts';
import { emptyProfile, parseProfile, recordFloor, recordRun, type Profile } from '../src/sim/profile.ts';
import { createWorld, DT, enterRoom, giveWeapon, leaveHub, nextFloor, NO_INPUT, START_TICKETS, step, type World } from '../src/sim/world.ts';

const run = (prep: RunPrep, seed = 'espera'): World => {
  const hub = createWorld({ seed: 'mostrador', hub: { guests: VISITORS.map((v) => v.id) } });
  hub.prep = prep;
  hub.leftHub = true;
  return leaveHub(hub, seed)!;
};
/** Into the boss's room of floor 1, and down with it (with a hit in between, if asked). */
function beatBoss(w: World, seconds = 100, hurt = false): string[] {
  const f = w.floor!;
  const id = f.layout.rooms.find((r) => r.kind === 'boss')!.id;
  const out: string[] = [];
  // (Through its door, as the game does.)
  enter(w, id);
  for (let i = 0; i < 600 && w.intro; i++) step(w, NO_INPUT);
  w.hurtSinceIntro = hurt;
  w.tick = Math.round(seconds / DT);
  for (let i = 0; i < 900 && !w.lift; i++) {
    w.bullets = [];
    w.emitters = [];
    w.player.invulnerable = 1;
    for (const en of w.enemies) en.damageTaken = en.def.hp;
    step(w, NO_INPUT);
    for (const e of w.events) if (e.type === 'suggestion') out.push(e.done ? 'hecha' : 'fallida');
  }
  assert.ok(w.lift, 'el jefe cae');
  return out;
}
const enter = (w: World, id: number): void => enterRoom(w, id, 'S');
const clearAll = (w: World): void => {
  for (const r of w.floor!.layout.rooms) if (r.kind === 'combat') w.floor!.rooms[r.id]!.cleared = true;
};

test('regalo: tres objetos corrientes de las primeras plantas, los mismos hasta la partida siguiente', () => {
  const seen = new Set<string>();
  for (let runs = 0; runs < 60; runs++) {
    const p: Profile = { ...emptyProfile(), runs };
    const offers = giftOffers(p);
    assert.equal(new Set(offers).size, GIFT_CHOICES);
    assert.deepEqual(offers, giftOffers(p));
    for (const id of offers) {
      seen.add(id);
      assert.notEqual(ITEMS[id]!.quality, 'buena', `${id} es demasiado bueno para regalarlo`);
      assert.ok((ITEMS[id]!.level ?? 1) <= GIFT_LEVEL);
      assert.ok(!visitorLocked([]).includes(id));
    }
  }
  assert.ok(seen.size >= 12, `variedad: ${seen.size}`);
  const known = { ...emptyProfile(), found: { items: ['pila', 'manual', 'cinta'], actives: [], weapons: [] } };
  assert.deepEqual(giftOffers(known).sort(), ['cinta', 'manual', 'pila'], 'primero, lo que ya se conoce');
});

test('regalo: se elige dando vueltas, y se paga con el ticket de salida', () => {
  const offers = ['a', 'b'];
  let prep: RunPrep = { suggestion: 'prisa' };
  const round = [0, 1, 2].map(() => (prep = nextGift(prep, offers)).gift);
  assert.deepEqual(round, ['a', 'b', undefined]);
  assert.equal(prep.suggestion, 'prisa', 'lo del Buzón no se toca');
  const w = run({ gift: 'pila' });
  assert.deepEqual(w.player.items, ['pila']);
  assert.equal(w.player.tickets, START_TICKETS - 1);
  assert.ok(!w.floor!.items.includes('pila'), 'no vuelve a salir');
  const plain = run({});
  assert.equal(plain.player.tickets, START_TICKETS);
  assert.deepEqual(plain.player.items, []);
  assert.deepEqual(plain.floor!.layout, w.floor!.layout, 'la planta es la misma');
  assert.equal(plain.suggestion, undefined);
});

test('buzón: una sugerencia distinta tras cada partida; se acepta y se devuelve', () => {
  const p = emptyProfile();
  const ids = SUGGESTIONS.map((_, i) => suggestionOf({ ...p, runs: i + 4 }).id);
  assert.equal(new Set(ids).size, SUGGESTIONS.length);
  const on = toggleSuggestion({ gift: 'pila' }, 'prisa');
  assert.deepEqual(on, { gift: 'pila', suggestion: 'prisa' });
  assert.deepEqual(toggleSuggestion(on, 'prisa'), { gift: 'pila' });
  assert.equal(run({ suggestion: 'nada' }).suggestion, undefined, 'solo las que existen');
});

test('buzón: cada sugerencia se cumple, o no, cuando cae el jefe de la planta 1', () => {
  const ok: Record<string, (w: World) => string[]> = {
    limpieza: (w) => (clearAll(w), beatBoss(w)),
    prisa: (w) => beatBoss(w, 200),
    ahorro: (w) => ((w.player.coupons = 12), beatBoss(w)),
    serie: (w) => beatBoss(w),
    ticket: (w) => beatBoss(w),
    intacto: (w) => beatBoss(w),
  };
  const bad: Record<string, (w: World) => string[]> = {
    limpieza: (w) => beatBoss(w),
    prisa: (w) => beatBoss(w, 241),
    ahorro: (w) => ((w.player.coupons = 11), beatBoss(w)),
    serie: (w) => (giveWeapon(w, 'grapadora'), beatBoss(w)),
    ticket: (w) => ((w.player.tickets = 0), beatBoss(w)),
    intacto: (w) => beatBoss(w, 100, true),
  };
  for (const s of SUGGESTIONS) {
    const w = run({ suggestion: s.id });
    const tickets = w.player.tickets;
    assert.deepEqual(ok[s.id]!(w), ['hecha'], s.id);
    const lying = w.pickups.filter((k) => k.kind === 'ticket').length + w.player.tickets - tickets;
    if ('tickets' in s.prize) assert.equal(lying, s.prize.tickets, `${s.id} paga su ticket`);
    assert.deepEqual(deedsOf(w).suggestions, [s.id]);
    const x = run({ suggestion: s.id });
    assert.deepEqual(bad[s.id]!(x), ['fallida'], `${s.id}, mal`);
    assert.deepEqual(deedsOf(x).suggestions, []);
    // Upstairs there is none, done or not.
    x.won = true;
    assert.equal(nextFloor(x)!.suggestion, undefined);
  }
});

test('reloj: guarda la mejor marca de cada planta y la de la partida entera', () => {
  const floor = { character: 'tostadora', items: [], weapons: [] };
  let p = recordFloor(emptyProfile(), { ...floor, level: 1, seconds: 200 });
  p = recordFloor(p, { ...floor, level: 1, seconds: 240, suggestions: ['prisa', 'nadie'] });
  p = recordFloor(p, { ...floor, level: 2, seconds: 300.4 });
  assert.deepEqual(p.times, { 1: 200, 2: 300 });
  assert.deepEqual(p.suggestions, ['prisa']);
  assert.equal(p.bestWin, null);
  const end = { ...floor, kills: 1, coupons: 0, bosses: [], level: 5 };
  p = recordRun(p, { ...end, outcome: 'down', seconds: 900, floorSeconds: 100 });
  assert.equal(p.times[5], undefined, 'caer en una planta no es una marca');
  p = recordRun(p, { ...end, outcome: 'floor', seconds: 1500, floorSeconds: 400 });
  p = recordRun(p, { ...end, outcome: 'floor', seconds: 1600, floorSeconds: 350 });
  assert.equal(p.times[5], 350);
  assert.equal(p.bestWin, 1500);
  const back = parseProfile(JSON.stringify(p));
  assert.deepEqual([back.times, back.bestWin, back.suggestions], [p.times, p.bestWin, p.suggestions]);
  const old = parseProfile('{"runs":3}');
  assert.deepEqual([old.times, old.bestWin, old.suggestions], [{}, null, []], 'una partida guardada de antes');
  const info = { room: 'x', seconds: 90, kills: 1, coupons: 1 };
  assert.ok(winReport({ ...info, record: true }, () => 0).some((l) => l.text.includes('su mejor marca')));
  assert.ok(!winReport(info, () => 0).some((l) => l.text.includes('marca')));
});

test('los paneles caben, a los dos tamaños, y dejan ver a quien habla', () => {
  const inside = (L: WaitLayout, name: string): void => {
    assert.ok(L.x >= 0 && L.x + L.w <= HUD_W && L.y >= 0 && L.y + L.h <= HUD_H, `${name}: ${L.h} px de alto`);
    if (L.size === 8) assert.ok(L.y + L.h <= 150, `${name}: tapa la Sala de Espera (${L.h})`);
    const rows = new Map<number, [number, number][]>();
    for (const t of L.texts) {
      const wd = textWidth(fontText(t.text)) * (L.size / 8);
      const a = t.right ? t.x - wd : t.x;
      assert.ok(a >= L.x + 4 && a + wd <= L.x + L.w - 4, `${name}: «${t.text}» se sale`);
      assert.ok(t.y + L.size <= L.y + L.h, `${name}: «${t.text}» se sale por abajo`);
      const row = rows.get(t.y) ?? [];
      for (const [b, c] of row) assert.ok(a >= c || a + wd <= b, `${name}: «${t.text}» pisa a otro`);
      rows.set(t.y, [...row, [a, a + wd]]);
    }
  };
  const keys = DEFAULT_KEY_WORDS;
  for (const scale of [1, 2]) {
    const times = Object.fromEntries(TIMES_FLOORS.map((_, i) => [i + 1, 3599]));
    const full: Profile = { ...emptyProfile(), times, bestWin: 7199 };
    for (const v of VISITORS.find((o) => o.id === 'fichador')!.hub.again) {
      inside(timesLayout(emptyProfile(), v, scale), 'marcas');
      inside(timesLayout(full, v, scale), 'marcas');
    }
    for (let runs = 0; runs < 80; runs++) {
      const p = { ...emptyProfile(), runs };
      inside(giftLayout(p, {}, keys, scale), `regalo ${runs}`);
      for (const gift of giftOffers(p)) inside(giftLayout(p, { gift }, keys, scale), `regalo ${gift}`);
      inside(suggestionLayout(p, {}, keys, scale), `sugerencia ${runs}`);
      inside(suggestionLayout(p, { suggestion: suggestionOf(p).id }, keys, scale), `sugerencia ${runs}`);
    }
  }
  for (const t of [SUGGESTION_DONE, SUGGESTION_LOST]) assert.ok(textWidth(t) < 280);
});
