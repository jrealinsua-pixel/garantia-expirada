import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barSteps, chordNotes, DRUMS, melodyNotes, midi, renderSong, songSeconds, type Layer } from '../src/audio/music.ts';
import { musicFor, SONGS, songsOfLevel, type MusicScene } from '../src/audio/songs.ts';
import { createWorld } from '../src/sim/world.ts';
import { sceneOf } from '../src/render/banda.ts';

test('las notas y los acordes se leen bien', () => {
  assert.equal(midi('A4'), 69);
  assert.equal(midi('C#5'), 73);
  assert.equal(midi('Bb3'), 58);
  assert.throws(() => midi('H2'));
  assert.deepEqual(chordNotes('A:m'), [57, 60, 64]);
  assert.deepEqual(chordNotes('E:7'), [52, 56, 59, 62]);
  assert.deepEqual(chordNotes('F'), [53, 57, 60]);
  assert.deepEqual(chordNotes('F:maj7'), [53, 57, 60, 64]);
  assert.throws(() => chordNotes('F:raro'));
});

test('cada canción está bien escrita: compases completos, un acorde por compás y patrones de un compás', () => {
  for (const [id, s] of Object.entries(SONGS)) {
    const steps = barSteps(s);
    assert.equal(s.id, id);
    assert.equal(s.melody.length, s.chords.length, id);
    for (const back of [s.calm, s.fight]) {
      for (const p of [back?.bass, back?.arp, back?.drums, back?.fill]) if (p !== undefined) assert.equal(p.length, steps, `${id}: «${p}»`);
      assert.match(back?.bass ?? '', /^[13578n.-]*$/, id);
      assert.match(back?.arp ?? '', /^[0-9x.-]*$/, id);
      for (const c of `${back?.drums ?? ''}${back?.fill ?? ''}`) assert.ok(c === '.' || DRUMS[c], `${id}: no hay tambor «${c}»`);
    }
    assert.ok(melodyNotes(s).length >= (s.once ? 4 : s.chords.length * 2), `${id}: melodía con chicha`);
    for (const c of s.chords) chordNotes(c);
  }
});

test('las canciones no desafinan: casi todo lo que cae en un tiempo es del acorde', () => {
  for (const s of Object.values(SONGS)) {
    const strong = melodyNotes(s).filter((n) => n.at % 4 === 0);
    const inside = strong.filter((n) => chordNotes(s.chords[Math.floor(n.at / barSteps(s))]!).some((c) => (c - n.m) % 12 === 0));
    assert.ok(inside.length / strong.length > 0.7, `${s.id}: ${inside.length} de ${strong.length}`);
  }
});

test('todas llevan dentro la sintonía de la empresa: baja, baja, sube y vuelve a la segunda nota', () => {
  const hasJingle = (notes: number[]): boolean => notes.some((_, i) => {
    const [a, b, c, d, e] = notes.slice(i, i + 5);
    return e !== undefined && a! > b! && b! > c! && d! > c! && e === b! && d! < e;
  });
  for (const s of Object.values(SONGS)) {
    const notes = melodyNotes(s).map((n) => n.m);
    // The one for a toaster that is down stops one note short.
    if (s.id === 'baja') {
      assert.ok(!hasJingle(notes));
      assert.ok(hasJingle([...notes, notes[1]!]));
    } else assert.ok(hasJingle(notes), s.id);
  }
});

test('una vuelta de canción dura lo que debe, suena, no satura y siempre sale igual', () => {
  for (const s of Object.values(SONGS)) {
    const sr = 8000;
    const layers: Layer[] = s.fight ? ['calm', 'fight'] : ['calm'];
    let length = 0;
    for (const layer of layers) {
      const a = renderSong(s, sr, layer);
      if (s.once) assert.ok(a.length / sr > songSeconds(s) && Math.abs(a.at(-1)!) < 0.02, `${s.id}: acaba en silencio`);
      else assert.equal(a.length, Math.round(songSeconds(s) * sr));
      // Both layers are as long: they go round together.
      length ||= a.length;
      assert.equal(a.length, length);
      let peak = 0;
      let sq = 0;
      for (const x of a) {
        assert.ok(Number.isFinite(x));
        peak = Math.max(peak, Math.abs(x));
        sq += x * x;
      }
      assert.ok(peak <= 0.951, `${s.id} satura (${peak})`);
      assert.ok(Math.sqrt(sq / a.length) > 0.03, `${s.id} (${layer}) casi no suena`);
      // The loop joins: the first and last samples are close (what rings past the end wraps to the start).
      if (!s.once) assert.ok(Math.abs(a[0]! - a[a.length - 1]!) < 0.6);
      assert.deepEqual(renderSong(s, sr, layer).slice(0, 2000), a.slice(0, 2000));
    }
  }
});

test('cada planta tiene su canción y la de sus jefes, y ninguna se repite', () => {
  const at = (o: Partial<MusicScene>): ReturnType<typeof musicFor> => musicFor({ level: 1, kind: 'combat', over: false, enemies: 0, ...o });
  const floors = [1, 2, 3, 4, 5, 6].map((level) => at({ level }).song!);
  const bosses = [1, 2, 3, 4, 5, 6].map((level) => at({ level, kind: 'boss', enemies: 1, boss: { life: 1, phase: 0 } }).song!);
  assert.equal(new Set([...floors, ...bosses]).size, 12);
  for (const id of [...floors, ...bosses]) assert.ok(SONGS[id]?.fight, `${id}: con su capa de pelea`);
  for (let level = 1; level <= 6; level++) assert.deepEqual(songsOfLevel(level), [floors[level - 1], 'tienda', bosses[level - 1]]);
  floors.forEach((f, i) => assert.ok(SONGS[bosses[i]!]!.bpm > SONGS[f]!.bpm, `la de los jefes de la ${i + 1} va más deprisa`));
});

test('la música sigue lo que pasa en la sala', () => {
  const s: MusicScene = { level: 2, kind: 'combat', over: false, enemies: 3 };
  assert.deepEqual(musicFor(s), { song: 'informatica', fight: 1 });
  assert.deepEqual(musicFor({ ...s, enemies: 0 }), { song: 'informatica', fight: 0 });
  assert.equal(musicFor({ ...s, kind: 'shop', enemies: 0 }).song, 'tienda');
  assert.equal(musicFor({ ...s, kind: 'hub' }).song, 'mostrador');
  assert.equal(musicFor({ ...s, over: true }).song, null);
  // The boss: its second layer, when it changes phase or is down to half its life.
  const boss = { ...s, kind: 'boss', enemies: 1 };
  assert.deepEqual(musicFor({ ...boss, boss: { life: 0.9, phase: 0 } }), { song: 'jefe-informatica', fight: 0 });
  assert.equal(musicFor({ ...boss, boss: { life: 0.9, phase: 1 } }).fight, 1);
  assert.equal(musicFor({ ...boss, boss: { life: 0.4, phase: 0 } }).fight, 1);
  // Coming apart, silence; gone, the floor's again.
  assert.equal(musicFor({ ...boss, bossDown: true }).song, null);
  assert.deepEqual(musicFor({ ...boss, enemies: 0 }), { song: 'informatica', fight: 0 });
});

test('lo que la música mira del mundo es lo que hay', () => {
  const w = createWorld({ seed: 'musica', floor: true, level: 3 });
  assert.deepEqual(sceneOf(w), { level: 3, kind: 'start', over: false, enemies: 0 });
  assert.equal(musicFor(sceneOf(w)).song, 'jugueteria');
  const b = createWorld({ seed: 'musica', room: 'jefe', level: 1 });
  const en = b.enemies.find((e) => e.def.boss)!;
  assert.equal(musicFor(sceneOf(b)).song, 'jefa');
  assert.equal(musicFor(sceneOf(b)).fight, 0);
  en.damageTaken = en.def.hp * 0.7;
  assert.equal(musicFor(sceneOf(b)).fight, 1);
  en.state = 'dying';
  assert.equal(musicFor(sceneOf(b)).song, null);
});
