// El Altavoz Inteligente (M14 (v7b), planta 2): hears the toaster's shots, goes to where they were
// fired from, turns its volume up the longer it fires without a rest and, full, answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Canvas } from '../src/art/canvas.ts';
import { fontText, textWidth } from '../src/art/font.ts';
import { MATERIALS } from '../src/art/paleta.ts';
import { legibility, silhouetteOverlap } from '../src/art/pintor.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { SLOT_ENEMIES_1, SLOT_ENEMIES_2 } from '../src/data/rooms.ts';
import { DOWN_CAUSES, SPEAKER_BORED_LINE, SPEAKER_LINES } from '../src/data/texts.ts';
import type { ListenerBrain } from '../src/data/types.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { enemyFrame } from '../src/render/enemyAnim.ts';
import { GLOSSARY_ENEMIES } from '../src/sim/glossary.ts';
import { volumeMark } from '../src/sim/listener.ts';
import { activeWarnings, createWorld, DT, NO_INPUT, spawnEnemy, step, worldHash, type Enemy, type Input, type World } from '../src/sim/world.ts';
import * as A from '../tools/sprites/altavoz.ts';
import { allSheets } from '../tools/sprites/build.ts';
import * as P2 from '../tools/sprites/planta2-nuevo.ts';

const def = ENEMIES.altavoz!;
const brain = def.brain as ListenerBrain;
const ticks = (s: number): number => Math.ceil(s / DT);

function den(seed = 'altavoz'): { w: World; en: Enemy } {
  const w = createWorld({ seed, noEnemies: true, level: 2 });
  w.noDamage = true;
  w.room.props = [];
  const en = spawnEnemy(w.nextId++, def, 330, 200);
  w.enemies = [en];
  w.player.x = 130;
  w.player.y = 200;
  return { w, en };
}
/** Firing away from it, so nothing hits it. */
const away = (w: World, fire = true): Input => ({ ...NO_INPUT, aimX: w.player.x - 100, aimY: w.player.y - 10, fire });

test('el altavoz es contenido: datos, causas de baja, solo desde la planta 2 y uno por sala', () => {
  assert.ok(!/[!¡]/.test(def.name + def.description));
  assert.ok(DOWN_CAUSES.altavoz?.bullet && DOWN_CAUSES.altavoz.contact);
  assert.ok(!SLOT_ENEMIES_1.some((s) => s.ch === 'Â'));
  assert.equal(SLOT_ENEMIES_2.find((s) => s.ch === 'Â')?.max, 1);
  assert.ok(GLOSSARY_ENEMIES.includes('altavoz'));
  for (const l of [...SPEAKER_LINES, SPEAKER_BORED_LINE]) assert.ok(textWidth(fontText(l)) > 0 && textWidth(fontText(l)) < 180, l);
  let n = 0;
  for (let i = 0; i < 10; i++) {
    for (const st of createWorld({ seed: `alt-${i}`, floor: true, level: 2 }).floor!.rooms) n += st.template.rows.join('').split('Â').length - 1;
  }
  assert.ok(n >= 3, `altavoces en 10 plantas 2: ${n}`);
});


test('quieto hasta que oye un disparo; entonces va a donde se disparó, no a donde estás', () => {
  const { w, en } = den();
  const x0 = en.x;
  for (let i = 0; i < ticks(1); i++) step(w, away(w, false));
  assert.ok(Math.abs(en.x - x0) < 1, 'se mueve sin haber oído nada');
  assert.equal(volumeMark(en), 0);
  step(w, away(w));
  assert.ok(w.events.some((e) => e.type === 'shot'));
  assert.ok(w.events.some((e) => e.type === 'speakerUp' && e.mark === 1));
  const heard = { ...en.heardAt! };
  // The toaster goes somewhere else without a sound.
  w.player.y = 120;
  for (let i = 0; i < ticks(3); i++) step(w, away(w, false));
  assert.deepEqual(en.heardAt, heard, 'sigue yendo al mismo sitio');
  assert.ok(en.x < x0 - 40, 'no va');
  assert.ok(Math.abs(en.y - 200) < 4, 'va a por la tostadora en vez de al ruido');
});

test('disparar sin parar lo llena y contesta con tres ondas; con pausas no llega', () => {
  const { w, en } = den('lleno');
  let full = -1;
  const ids = new Set<number>();
  for (let i = 0; i < ticks(brain.fill + 2.5); i++) {
    const busy = en.state !== 'walk';
    step(w, away(w, !busy));
    if (full < 0 && w.events.some((e) => e.type === 'speakerAnswer')) full = i * DT;
    if (en.state === 'warn') {
      assert.equal(def.anim!.talk!.includes(enemyFrame(en, 500)), true);
      const wn = activeWarnings(w).find((x) => x.source === en.id);
      assert.ok(wn && wn.bullets && !wn.aimed && wn.color === 'cyan', 'no avisa');
    }
    for (const b of w.bullets) if (b.owner === 'enemy') ids.add(b.id);
  }
  assert.ok(full > brain.fill - 0.5 && full < brain.fill + 0.5, `se llena a los ${full} s`);
  assert.equal(ids.size, 42, 'tres ondas de catorce');
  assert.equal(en.answers, 1);
  // Two shots and a breather, again and again: never full.
  const calm = den('pausas');
  let shots = 0;
  for (let i = 0; i < ticks(14); i++) {
    step(calm.w, away(calm.w, (i * DT) % 2.4 < 0.7));
    shots += calm.w.events.filter((e) => e.type === 'shot').length;
  }
  assert.ok(shots >= 10, `solo ${shots} disparos`);
  assert.equal(calm.en.answers, undefined, 'contesta aunque dispares con calma');
});

test('cuenta el tiempo que disparas, no los tiros: un arma rápida y una lenta lo llenan casi igual', () => {
  const timeToFull = (id: string): number => {
    const { w, en } = den(`arma-${id}`);
    w.player.weapon = { ...w.player.weapon, base: WEAPONS[id]!, def: WEAPONS[id]!, ammo: 999 };
    for (let i = 0; i < ticks(8); i++) {
      w.player.weapon.ammo = 999;
      step(w, away(w));
      if (en.state === 'warn') return i * DT;
    }
    return Infinity;
  };
  const a = timeToFull('grapadora');
  const b = timeToFull('secador');
  assert.ok(Math.abs(a - b) < 0.7, `grapadora ${a} s, secador ${b} s`);
});

test('en silencio se apaga, y si nadie habla pregunta y viene a ver', () => {
  const { w, en } = den('silencio');
  for (let i = 0; i < ticks(1); i++) step(w, away(w));
  assert.ok((en.volume ?? 0) > 0.2);
  let asked = -1;
  let dark = -1;
  for (let i = 0; i < ticks(6) && asked < 0; i++) {
    step(w, away(w, false));
    if (dark < 0 && en.volume === 0) dark = i * DT;
    if (w.events.some((e) => e.type === 'speakerBored')) asked = i * DT;
  }
  assert.ok(dark > 0 && dark < brain.quiet + brain.drain, `se apaga a los ${dark} s`);
  assert.ok(Math.abs(asked - brain.bored) < 0.5, `pregunta a los ${asked} s`);
  assert.deepEqual(en.heardAt, { x: w.player.x, y: w.player.y });
});

test('rodea lo que tiene delante para llegar al ruido', () => {
  const { w, en } = den('rodeo');
  const box = { x: 220, y: 150, w: 20, h: 90 };
  w.room.props.push({ def: { id: 'muro', name: '', sprite: 'caja', box: { x: 0, y: 0, w: 20, h: 90 }, anchor: { x: 0, y: 0 }, blocksBullets: true } as never, x: 230, y: 240, box });
  step(w, away(w));
  for (let i = 0; i < ticks(12) && en.heardAt; i++) step(w, { ...away(w, false), moveY: 0 });
  assert.ok(Math.hypot(en.x - 130, en.y - 200) < 24, `se queda en ${en.x.toFixed(0)}, ${en.y.toFixed(0)}`);
});

test('el altavoz es determinista', () => {
  const run = (): string => {
    const { w } = den('det');
    for (let i = 0; i < ticks(12); i++) step(w, { ...away(w, i % 200 < 150), moveY: i % 120 < 60 ? 1 : -1 });
    return worldHash(w);
  };
  assert.equal(run(), run());
});

test('su hoja: se lee sobre el suelo, pisa el suelo, no se parece a los demás y el aro cuenta el volumen', () => {
  const frames = A.makeAltavozFrames();
  const s = allSheets().altavoz!;
  const anim = def.anim!;
  assert.equal(s.frameW, A.ALTAVOZ_W);
  assert.equal(s.canvas.w / s.frameW, frames.length);
  assert.equal(frames.length, anim.volume!.step * (anim.volume!.levels + 1) + anim.talk!.length);
  assert.deepEqual(def.anchor, A.ALTAVOZ_FEET);
  assert.equal(brain.muzzleY, A.ALTAVOZ_MOUTH_Y);
  for (const [i, f] of frames.entries()) {
    const l = legibility(f, MATERIALS.suelo[3]!);
    assert.ok(l.darkEdge >= 0.8 && l.edgeContrast >= 1.6 && l.melts <= 1 / 3, `${i}: ${JSON.stringify(l)}`);
    if (i % 6 === 3 || i % 6 === 5) continue;
    assert.ok([...Array(16).keys()].some((k) => f.get(11 + k, def.anchor.y)[3] === 255), `${i}: no pisa el suelo`);
  }
  for (const [id, o] of Object.entries({
    impresora: P2.makeImpresoraNuevaFrames()[0]!, cargador: P2.makeCargadorNuevoFrames()[0]!,
    raton: P2.makeRatonNuevoFrames()[0]!, webcam: P2.makeWebcamNuevaFrames()[0]!,
  })) assert.ok(silhouetteOverlap(frames[0]!, o) < 0.8, id);
  // Lit pixels on the ring: more with each mark (rows of the top disc).
  const lit = (f: Canvas): number => {
    const on = [MATERIALS.cian, MATERIALS.amarillo, MATERIALS.rojo].flatMap((m) => [m[1]!, m[2]!]).map((c) => c.join());
    let n = 0;
    for (let y = 3; y <= 12; y++) for (let x = 7; x <= 31; x++) if (on.includes(f.get(x, y).join())) n++;
    return n;
  };
  const counts = [0, 1, 2, 3, 4].map((m) => lit(frames[m * 6]!));
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i]! > counts[i - 1]!, `aro: ${counts.join(', ')}`);
});
