// M14 (j5): La Fuente de Agua de Oficina, el segundo jefe de la planta 4. Anda a oleadas (tres pasos
// y uno atrás) derramando agua que resbala; sus borbotones suben y vuelven a caer, sus vasos vuelan en
// curva, y en el «Cambio de garrafa» la vacía rueda suelta por la sala.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS } from '../src/art/paleta.ts';
import { legibility } from '../src/art/pintor.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { PATTERNS } from '../src/data/patterns.ts';
import { floorBossPool } from '../src/data/rooms.ts';
import { DOWN_CAUSES } from '../src/data/texts.ts';
import type { BossBrain } from '../src/data/types.ts';
import { sloshTilt } from '../src/render/enemyAnim.ts';
import { bossesOfFloor, pickFloorBoss } from '../src/sim/bosses.ts';
import { Bot } from '../src/sim/bot.ts';
import { isWallAt } from '../src/sim/room.ts';
import {
  checkInvariants, createWorld, DT, firePattern, NO_INPUT, onWater, step, wetFloor, worldHash, type Enemy, type Input, type SimEvent, type World,
} from '../src/sim/world.ts';
import * as FA from '../tools/sprites/fuente.ts';

const def = ENEMIES['fuente-agua']!;
const brain = def.brain as BossBrain;
const bottle = ENEMIES['garrafa-vacia']!;
const ticks = (s: number): number => Math.ceil(s / DT);

function fight(seed = 'fuente'): { w: World; boss: Enemy } {
  const w = createWorld({ seed, room: 'jefe-oficinas', level: 4, boss: 'Ò' });
  w.intro = null;
  w.noDamage = true;
  const boss = w.enemies.find((e) => e.def.id === 'fuente-agua');
  assert.ok(boss, 'la Fuente está en la sala del jefe de la planta 4');
  return { w, boss };
}

function run(w: World, s: number, input: Input = NO_INPUT): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < ticks(s); i++) {
    step(w, input);
    out.push(...w.events);
  }
  return out;
}

/** The fight with nobody in it but the toaster: to try one thing at a time. */
function empty(seed: string): World {
  const { w } = fight(seed);
  w.enemies = [];
  w.room.props = [];
  w.bullets = [];
  w.emitters = [];
  return w;
}

test('la planta 4 elige entre el Director y la Fuente con la semilla, más o menos a medias', () => {
  assert.deepEqual(floorBossPool(4), ['E', 'Ò']);
  assert.deepEqual(bossesOfFloor(4), ['director-rrhh', 'fuente-agua']);
  let n = 0;
  for (let i = 0; i < 400; i++) if (pickFloorBoss(`s-${i}`, 4) === 'Ò') n++;
  assert.ok(n > 140 && n < 260, `${n} de 400`);
});

test('sus datos: tres fases, lema, causas de baja, y la garrafa no sale en el glosario', () => {
  assert.deepEqual(brain.phases.map((p) => p.name), ['Hidratación corporativa', 'Cambio de garrafa', 'Garrafa nueva, misma agua']);
  for (const p of brain.phases) for (const a of p.attacks) if (a.kind === 'pattern') assert.ok(PATTERNS[a.pattern], a.pattern);
  assert.equal(def.boss?.motto, 'Hidratación corporativa. En vasos que no se pueden dejar en la mesa.');
  for (const id of ['fuente-agua', 'garrafa-vacia']) assert.ok(DOWN_CAUSES[id]?.bullet && DOWN_CAUSES[id]?.contact, id);
  assert.equal(bottle.glossary, false);
  for (const d of Object.values(ENEMIES)) if (d.brain.kind === 'boss' && d !== def) assert.ok(!d.brain.slosh, `${d.id} también va a oleadas`);
});

test('borbotón: las balas suben, se paran y vuelven a caer donde salieron', () => {
  const w = empty('borboton');
  const x = w.room.w / 2;
  const y = w.room.h / 2;
  firePattern(w, { kind: 'ring', count: 8, speed: 100, ebb: 1, color: 'glug' }, x, y, 0, { by: 'fuente-agua' });
  const far: number[] = [];
  let speed = 0;
  for (let i = 0; i < ticks(1.96); i++) {
    step(w, NO_INPUT);
    const b = w.bullets[0];
    speed = b?.ebb?.speed ?? speed;
    if (b) far.push(Math.hypot(b.x - x, b.y - y));
  }
  const top = Math.max(...far);
  assert.ok(Math.abs(top - speed / 2) < 4, `llega a ${top.toFixed(1)} px (velocidad × tiempo / 2)`);
  assert.ok(Math.abs(far.indexOf(top) * DT - 1) < 0.1, 'y se para al segundo');
  assert.ok(far.at(-1)! < 6, `acaba a ${far.at(-1)!.toFixed(1)} px de donde salió`);
  run(w, 0.3);
  assert.equal(w.bullets.length, 0, 'y desaparece');
});

test('los vasos vuelan en curva, una tanda hacia cada lado', () => {
  const end = (curl: number): number => {
    const w = empty(`vasos-${curl}`);
    const y = w.room.h / 2;
    firePattern(w, { kind: 'burst', count: 1, interval: 0, speed: 100, curl, color: 'cone' }, 100, y, 0, { by: 'fuente-agua' });
    run(w, 1.5);
    assert.ok(w.bullets[0], 'sigue en el aire');
    return w.bullets[0].y - y;
  };
  assert.ok(end(26) > 25 && end(-26) < -25);
  const p = PATTERNS['fuente-vasos']!;
  assert.ok(p.kind === 'sequence' && p.parts.some((q) => q.pattern.kind === 'fan' && (q.pattern.curl ?? 0) > 0) && p.parts.some((q) => q.pattern.kind === 'fan' && (q.pattern.curl ?? 0) < 0));
});

test('un charco resbala: cuesta pararse en él, y el que es de la Fuente se seca', () => {
  const stop = (wet: boolean): number => {
    const w = empty('resbala');
    const p = w.player;
    p.x = 200;
    p.y = 200;
    if (wet) wetFloor(w, 210, 200, { rx: 150, ry: 60, life: 5 });
    run(w, 0.6, { ...NO_INPUT, moveX: 1 });
    const x = p.x;
    run(w, 0.8);
    return p.x - x;
  };
  const dry = stop(false);
  const wet = stop(true);
  assert.ok(wet > dry + 8, `en seco se para en ${dry.toFixed(1)} px; mojado, en ${wet.toFixed(1)}`);
  const w = empty('seca');
  wetFloor(w, 200, 200, { rx: 30, ry: 18, life: 4 });
  // A jug's puddle stays.
  w.room.puddles!.push({ x: 400, y: 200, rx: 30, ry: 18 });
  assert.ok(onWater(w, 225, 200));
  run(w, 3.6);
  assert.ok(onWater(w, 200, 200) && !onWater(w, 225, 200), 'antes de irse encoge');
  run(w, 0.6);
  assert.ok(!onWater(w, 200, 200), 'se ha secado');
  assert.ok(onWater(w, 400, 200), 'el de una garrafa rota, no');
  for (let i = 0; i < 20; i++) wetFloor(w, 100 + i * 10, 250, { rx: 30, ry: 18, life: 4 });
  assert.ok(w.room.puddles!.filter((p) => p.dry).length <= 6, 'nunca está toda la sala mojada');
});

test('anda a oleadas: hacia delante, y de vuelta un poco, derramando cada tres', () => {
  const { w, boss } = fight('oleaje');
  const ev: SimEvent[] = [];
  let flips = 0;
  let tilt = 0;
  let last = { x: 0, y: 0 };
  for (let i = 0; i < ticks(25); i++) {
    step(w, NO_INPUT);
    ev.push(...w.events);
    if (boss.state !== 'idle') continue;
    if (boss.vx * last.x + boss.vy * last.y < 0) flips++;
    last = { x: boss.vx, y: boss.vy };
    tilt = Math.max(tilt, Math.abs(sloshTilt(boss)));
  }
  assert.ok(flips >= 10, `cambia de sentido ${flips} veces`);
  assert.ok(tilt > 0.04 && tilt < 0.12, `se inclina ${tilt.toFixed(3)} rad`);
  const swells = ev.filter((e) => e.type === 'slosh');
  const spills = swells.filter((e) => e.type === 'slosh' && e.spill).length;
  assert.ok(swells.length >= 6 && spills >= 2, `${swells.length} oleadas, ${spills} derrames`);
  assert.equal(spills, Math.floor(swells.length / brain.slosh!.spill.every));
});

test('«Cambio de garrafa»: la vacía rueda, rebota goteando sin salirse de la sala, y cae con ella', () => {
  const { w, boss } = fight('garrafa');
  boss.damageTaken = Math.ceil(def.hp * 0.45);
  const ev: SimEvent[] = [];
  let drops = 0;
  for (let i = 0; i < ticks(14); i++) {
    step(w, NO_INPUT);
    ev.push(...w.events);
    const g = w.enemies.find((e) => e.def === bottle);
    if (g) assert.ok(!isWallAt(w.room, g.x, g.y), 'dentro de la sala');
    if (w.bullets.some((b) => b.by === 'garrafa-vacia' && b.color === 'glug')) drops++;
  }
  assert.equal(boss.bossPhase, 1);
  assert.equal(w.enemies.filter((e) => e.def === bottle).length, 1);
  assert.ok(ev.filter((e) => e.type === 'windBounce').length >= 3, 'rebota');
  assert.ok(drops > 0, 'y gotea');
  boss.damageTaken = def.hp;
  run(w, 3);
  assert.ok(!w.enemies.some((e) => e.def === bottle && e.damageTaken < bottle.hp), 'cae con la Fuente');
  assert.deepEqual(checkInvariants(w), []);
});

test('un combate entero con el bot: determinista, sin romper nada y por las tres fases', () => {
  const play = (): { hash: string; phase: number } => {
    const { w, boss } = fight('fuente-bot');
    const bot = new Bot('fuente-bot');
    let phase = 0;
    for (let i = 0; i < ticks(150) && !w.over && w.enemies.includes(boss); i++) {
      step(w, bot.think(w));
      phase = Math.max(phase, boss.bossPhase ?? 0);
      if (i % 120 === 0) assert.deepEqual(checkInvariants(w), []);
    }
    return { hash: worldHash(w), phase };
  };
  const a = play();
  assert.equal(a.phase, 2);
  assert.deepEqual(play(), a);
});

test('su dibujo: se lee sobre la moqueta, pisa el ancla, llena su caja de golpes y cada ataque tiene su pose', () => {
  const frames = FA.makeFuenteFrames();
  const F = FA.FUENTE_FRAMES;
  assert.equal(frames.length, F.count);
  assert.equal(new Set(frames.map((f) => f.p.flat().join())).size, F.count, 'todos distintos');
  for (const [k, f] of frames.entries()) {
    const l = legibility(f, MATERIALS.moqueta[3]!);
    assert.ok(l.darkEdge >= 0.8 && l.edgeContrast >= 1.6 && l.melts <= 1 / 3, `${k}: ${JSON.stringify(l)}`);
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
    assert.ok(low >= def.anchor.y - 1 && low <= def.anchor.y, `${k}: lo más bajo, en la fila ${low}`);
    // Without its bottle the top of the box is empty.
    assert.ok(inside / (h.w * h.h) > (Math.floor(k / FA.FUENTE_PER_PHASE) === 1 ? 0.55 : 0.8), `${k}: llena ${(inside / (h.w * h.h)).toFixed(2)}`);
  }
  for (const f of FA.makeGarrafaVaciaFrames()) assert.ok(legibility(f, MATERIALS.moqueta[3]!).darkEdge >= 0.75);
  assert.deepEqual(def.anchor, FA.FUENTE_FEET);
  assert.deepEqual(brain.muzzle, FA.FUENTE_TAPS);
  assert.deepEqual(bottle.anchor, FA.GARRAFA_FEET);
  const pose: Record<string, number> = { 'fuente-borboton': F.gulp, 'fuente-borboton-2': F.gulp, 'fuente-vasos': F.cups, 'fuente-vasos-2': F.cups, 'fuente-grifos': F.taps, spit: F.taps };
  brain.phases.forEach((ph, i) => {
    assert.equal(ph.frameShift ?? 0, i * FA.FUENTE_PER_PHASE);
    for (const a of ph.attacks) {
      const key = a.kind === 'pattern' ? a.pattern : a.kind;
      assert.equal('pose' in a ? a.pose : undefined, pose[key]! + i * FA.FUENTE_PER_PHASE, key);
    }
  });
});
