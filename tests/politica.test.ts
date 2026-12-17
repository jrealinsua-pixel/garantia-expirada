// M14 (j6): La Política de Devoluciones, el segundo jefe de la planta 5. Se enrolla para cambiar de
// sitio, suelta letra pequeña, asteriscos que van a donde dice su nota y cláusulas que cierran franjas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS } from '../src/art/paleta.ts';
import { legibility } from '../src/art/pintor.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { PATTERNS } from '../src/data/patterns.ts';
import { floorBossPool } from '../src/data/rooms.ts';
import { DOWN_CAUSES } from '../src/data/texts.ts';
import type { BossBrain, BossClauseAttack } from '../src/data/types.ts';
import { enemyFrame } from '../src/render/enemyAnim.ts';
import { bossesOfFloor, pickFloorBoss } from '../src/sim/bosses.ts';
import { Bot } from '../src/sim/bot.ts';
import { applies, layClauses, onClause } from '../src/sim/clauses.ts';
import { checkInvariants, createWorld, DT, dummyHurtBox, firePattern, NO_INPUT, step, worldHash, type Enemy, type SimEvent, type World } from '../src/sim/world.ts';
import * as PO from '../tools/sprites/politica.ts';

const def = ENEMIES['politica-devoluciones']!;
const brain = def.brain as BossBrain;
const clause = brain.phases[0]!.attacks.find((a) => a.kind === 'clauses') as BossClauseAttack;
const ticks = (s: number): number => Math.ceil(s / DT);

function fight(seed = 'politica'): { w: World; boss: Enemy } {
  const w = createWorld({ seed, room: 'jefe-atencion', level: 5, boss: 'Ù' });
  w.intro = null;
  w.noDamage = true;
  const boss = w.enemies.find((e) => e.def === def);
  assert.ok(boss, 'la Política está en la sala del jefe de la planta 5');
  return { w, boss };
}

/** The boss asleep in a far corner: to try one thing at a time. */
function quiet(seed: string): { w: World; boss: Enemy } {
  const f = fight(seed);
  f.boss.state = 'stun';
  f.boss.until = 999;
  f.boss.bossPhase = 0;
  f.boss.x = 560;
  f.boss.y = 90;
  f.w.player.x = 200;
  f.w.player.y = 260;
  return f;
}

function run(w: World, s: number): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < ticks(s); i++) {
    step(w, NO_INPUT);
    out.push(...w.events);
  }
  return out;
}

test('la planta 5 elige entre la Centralita y la Política con la semilla, más o menos a medias', () => {
  assert.deepEqual(floorBossPool(5), ['Ú', 'Ù']);
  assert.deepEqual(bossesOfFloor(5), ['centralita', 'politica-devoluciones']);
  let n = 0;
  for (let i = 0; i < 400; i++) if (pickFloorBoss(`s-${i}`, 5) === 'Ù') n++;
  assert.ok(n > 140 && n < 260, `${n} de 400`);
});

test('sus datos: dos fases, lema, causas de baja y patrones; solo ella se enrolla', () => {
  assert.deepEqual(brain.phases.map((p) => p.name), ['Condiciones generales', 'Condiciones particulares']);
  for (const p of brain.phases) for (const a of p.attacks) if (a.kind === 'pattern') assert.ok(PATTERNS[a.pattern], a.pattern);
  assert.equal(def.boss?.motto, 'Devolución en 14 días. Hábiles. Del año que viene.');
  assert.ok(DOWN_CAUSES[def.id]?.bullet && DOWN_CAUSES[def.id]?.contact && DOWN_CAUSES.clausula?.contact);
  for (const d of Object.values(ENEMIES)) if (d.brain.kind === 'boss' && d !== def) assert.ok(!d.brain.scroll, d.id);
});

test('asteriscos: salen, se paran y van a donde estaba la tostadora, no a donde está', () => {
  const { w } = quiet('asterisco');
  const p = w.player;
  const note = { x: p.x, y: p.y };
  firePattern(w, PATTERNS['politica-asteriscos']!, 330, 210, Math.atan2(note.y - 210, note.x - 330), { by: def.id });
  run(w, 0.75);
  const held = w.bullets.filter((b) => b.note && !b.resumed);
  assert.ok(held.length >= 5, `${held.length} parados`);
  for (const b of held) assert.deepEqual([b.vx, b.vy, b.note!.x, b.note!.y], [0, 0, note.x, note.y]);
  // It walks off: they still go for the note.
  p.x = 420;
  p.y = 280;
  run(w, 0.4);
  const off = w.bullets.filter((b) => b.note && b.resumed);
  assert.ok(off.length >= 4);
  for (const b of off) assert.ok(Math.abs(Math.sin(Math.atan2(note.y - 11 - b.y, note.x - b.x) - b.dir)) < 0.12, 'hacia la nota');
});

test('cláusulas: una bajo la tostadora, las demás dejan paso, y solo hacen daño en vigor y andando', () => {
  for (let s = 0; s < 12; s++) {
    const { w, boss } = quiet(`clausulas-${s}`);
    layClauses(w, boss, clause);
    const cs = w.clauses;
    assert.ok(cs.length >= 2 && cs.length <= clause.count);
    assert.ok(onClause(cs[0]!, w.player.x, w.player.y), 'la primera, bajo ella');
    const at = cs.map((c) => (c.down ? c.x : c.y)).sort((a, b) => a - b);
    for (let i = 1; i < at.length; i++) assert.ok(at[i]! - at[i - 1]! >= clause.size + clause.gap - 1, 'con sitio entre dos');
  }
  const { w, boss } = quiet('clausula-dano');
  w.noDamage = false;
  const hp = w.player.hp;
  layClauses(w, boss, clause);
  run(w, clause.telegraph - 0.1);
  assert.equal(w.player.hp, hp, 'mientras avisa, no');
  const ev = run(w, 0.3);
  assert.ok(ev.some((e) => e.type === 'clauseIn') && applies(w.clauses[0]!));
  assert.equal(w.player.hp, hp - 1, 'en vigor, medio corazón');
  run(w, clause.life);
  assert.equal(w.clauses.length, 0, 'caducan');
  // Rolling over one does nothing.
  const r = quiet('clausula-rodar');
  r.w.noDamage = false;
  layClauses(r.w, r.boss, clause);
  const c = r.w.clauses[0]!;
  r.w.clauses = [c];
  r.w.player.x = c.down ? c.x - 10 : 200;
  r.w.player.y = c.down ? 200 : c.y - 10;
  run(r.w, clause.telegraph + 0.1);
  const before = r.w.player.hp;
  for (let i = 0; i < ticks(0.4); i++) step(r.w, { ...NO_INPUT, roll: i === 0, moveX: c.down ? 1 : 0, moveY: c.down ? 0 : 1 });
  assert.equal(r.w.player.hp, before, 'rodando se cruza');
});

test('se enrolla entre ataque y ataque: cambia de sitio rodando, se le da donde está el rollo y no ataca', () => {
  const { w, boss } = fight('rollo');
  let rolls = 0;
  let gone = 0;
  let from = { x: boss.x, y: boss.y };
  const frames = new Set<number>();
  for (let i = 0; i < ticks(25); i++) {
    step(w, NO_INPUT);
    for (const e of w.events) {
      if (e.type !== 'scroll') continue;
      if (e.mode === 'roll') from = { x: boss.x, y: boss.y };
      if (e.mode === 'unfurl') {
        rolls++;
        gone += Math.hypot(boss.x - from.x, boss.y - from.y);
      }
    }
    if (boss.scroll?.mode === 'roll') {
      assert.equal(boss.state, 'idle', 'rodando no ataca');
      const h = dummyHurtBox(boss);
      assert.ok(h.h < 30 && h.w > h.h && Math.abs(h.y + h.h - boss.y) < 1);
      frames.add(enemyFrame(boss, i * DT * 1000));
    }
  }
  assert.ok(rolls >= 6, `${rolls} veces`);
  assert.ok(gone / rolls > 60, `de media, ${(gone / rolls).toFixed(0)} px`);
  assert.deepEqual([...frames].sort(), [...PO.POLITICA_FRAMES.roll]);
});

test('cambiar de fase rompe las cláusulas, y un combate entero con el bot es determinista', () => {
  const f = quiet('fase');
  layClauses(f.w, f.boss, clause);
  f.boss.state = 'idle';
  f.boss.until = 1;
  f.boss.damageTaken = Math.ceil(def.hp * 0.6);
  step(f.w, NO_INPUT);
  assert.equal(f.boss.bossPhase, 1);
  assert.equal(f.w.clauses.length, 0);
  const play = (): { hash: string; phase: number } => {
    const { w, boss } = fight('politica-bot');
    const bot = new Bot('politica-bot');
    let phase = 0;
    for (let i = 0; i < ticks(150) && !w.over && w.enemies.includes(boss); i++) {
      step(w, bot.think(w));
      phase = Math.max(phase, boss.bossPhase ?? 0);
      if (i % 120 === 0) assert.deepEqual(checkInvariants(w), []);
    }
    return { hash: worldHash(w), phase };
  };
  const a = play();
  assert.equal(a.phase, 1);
  assert.deepEqual(play(), a);
});

test('su dibujo: se lee sobre el linóleo, pisa el ancla, llena su caja de golpes y cada ataque tiene su pose', () => {
  const F = PO.POLITICA_FRAMES;
  const frames = PO.makePoliticaFrames();
  assert.equal(frames.length, F.count);
  assert.equal(new Set(frames.map((f) => f.p.flat().join())).size, F.count, 'todos distintos');
  for (const [k, f] of frames.entries()) {
    const l = legibility(f, MATERIALS.linoleo[3]!);
    assert.ok(l.darkEdge >= 0.75 && l.edgeContrast >= 1.6 && l.melts <= 1 / 3, `${k}: ${JSON.stringify(l)}`);
    let low = 0;
    let inside = 0;
    const h = def.hurt;
    f.p.forEach((row, y) => row.forEach((c, x) => {
      if (c[3] !== 255) return;
      low = y;
      const dx = x - def.anchor.x;
      const dy = y - def.anchor.y;
      if (dx >= h.x && dx < h.x + h.w && dy >= h.y && dy < h.y + h.h) inside++;
    }));
    assert.ok(low >= def.anchor.y - 1 && low <= def.anchor.y + 1, `${k}: lo más bajo, en la fila ${low}`);
    if (k < F.half) assert.ok(inside / (h.w * h.h) > 0.9, `${k}: llena ${(inside / (h.w * h.h)).toFixed(2)}`);
  }
  assert.deepEqual(def.anchor, PO.POLITICA_FEET);
  assert.deepEqual(brain.muzzle, PO.POLITICA_MOUTH);
  const bd = def.anim!.badge!;
  assert.deepEqual([bd.x, bd.y, bd.w], [PO.TITULO.x, PO.TITULO.y, PO.TITULO.w], 'el título, en su sitio y sin espejo');
  brain.phases.forEach((ph, i) => {
    for (const a of ph.attacks) {
      const base = a.kind === 'clauses' ? F.clause : a.kind === 'pattern' && a.pattern.includes('asteriscos') ? F.asterisk : F.read;
      assert.equal('pose' in a ? a.pose : undefined, base + i * PO.POLITICA_PER_PHASE);
    }
  });
});
