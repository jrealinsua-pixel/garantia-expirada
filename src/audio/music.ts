// Chiptune music made in code: each song is data (src/audio/songs.ts: tempo, chords, a melody and
// one-bar patterns for bass, arpeggio and drums, in sixteenth-note steps) and renderSong turns it
// into one loop of samples, seamless (what rings past the end wraps round to the start). Pure and
// deterministic, like the effects.
//
// A song has two layers of the same length, made to sound at the same time: «calm» (the tune) and
// «fight» (more drums, a busier bass), which the game fades in and out with what happens in the room.
import { Rng } from '../sim/rng.ts';

/** «square» (with its duty), «triangle», «saw», «organ» (three drawbars) or «box» (a music box: rings and dies). */
export type VoiceKind = 'square' | 'triangle' | 'saw' | 'organ' | 'box';

export interface Voice {
  kind: VoiceKind;
  /** Duty of the square wave (0.5 if unset). */
  duty?: number;
  /** Volume, 1 being the usual for its part. */
  volume?: number;
  /** Vibrato, in cents, once the note has been held a moment. */
  vibrato?: number;
  /** Out of tune: each note up to this many cents off. */
  sour?: number;
}

export type Layer = 'calm' | 'fight';

/** What accompanies the melody in a layer: one-bar patterns, a character per step. */
export interface Backing {
  /** 1 root, 3 third, 5 fifth, 7 the chord's top note, 8 octave, n a semitone under the next root; - holds, . silence. */
  bass?: string;
  /** Chord notes, from 0 (the root); past the last one, up an octave. x the whole chord; - holds, . silence. */
  arp?: string;
  /** See DRUMS; . nothing. */
  drums?: string;
  /** Drums of the last bar of every eight, if different. */
  fill?: string;
  /** Plays the melody again this many semitones away, quietly. */
  double?: number;
}

/** A song: bars of 16 steps (4/4) or 12 (3/4). Melody tokens are notes («A4», «C#5»), «-» to hold the last one, «.» for silence. */
export interface SongDef {
  id: string;
  /** Beats per minute (a beat is 4 steps). */
  bpm: number;
  /** Steps per bar: 16 if unset, 12 for a waltz. */
  steps?: 12 | 16;
  /** One chord per bar: root and quality, e.g. «A:m», «F», «E:7». The bass and the arpeggio follow it. */
  chords: string[];
  /** One string of tokens per bar (space-separated), as many bars as chords. */
  melody: string[];
  lead: Voice;
  arpVoice?: Voice;
  bassVoice?: Voice;
  calm: Backing;
  fight?: Backing;
  /** 0 straight; 0.33 the off-beat eighths late, like a triplet. */
  swing?: number;
  /** Repeats of the melody: every `steps` steps, `gain` times as loud. */
  echo?: { steps: number; gain: number };
  /** The melody comes down a telephone line: no lows and no highs. */
  phone?: boolean;
  /** A jingle: it plays once and what rings at the end is kept. */
  once?: boolean;
  volume: number;
}

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 } as const;

/** MIDI number of a note name like «A4», «C#5» or «Bb3». */
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Nota mal escrita: ${name}`);
  const base = NOTE[m[1] as keyof typeof NOTE] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 12 * (Number(m[3]) + 1) + base;
}

export const freqOf = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6],
};

/** The notes of a chord (MIDI, root in octave 3): «A:m» → A C E; «E:7» → E G# B D. */
export function chordNotes(chord: string): number[] {
  const [root, q = ''] = chord.split(':');
  const r = midi(`${root}3`);
  const shape = QUALITY[q];
  if (!shape) throw new Error(`Acorde desconocido: ${chord}`);
  return shape.map((n) => r + n);
}

/** Steps of one bar. */
export const barSteps = (s: SongDef): number => s.steps ?? 16;

/** A note to play: from step `at`, `len` steps long. */
export interface NoteEv {
  at: number;
  len: number;
  m: number;
}

/** Reads the melody bars into notes (holds extend the note before). */
export function melodyNotes(song: SongDef): NoteEv[] {
  const out: NoteEv[] = [];
  const steps = barSteps(song);
  let cur: NoteEv | null = null;
  song.melody.forEach((bar, b) => {
    const toks = bar.trim().split(/\s+/);
    if (toks.length !== steps) throw new Error(`${song.id}: el compás ${b + 1} tiene ${toks.length} pasos, no ${steps}`);
    toks.forEach((t, i) => {
      const at = b * steps + i;
      if (t === '-') {
        if (cur) cur.len++;
      } else if (t === '.') cur = null;
      else {
        cur = { at, len: 1, m: midi(t) };
        out.push(cur);
      }
    });
  });
  return out;
}

/** Reads a one-bar pattern into (character, step, length). */
function patternHits(p: string): { c: string; i: number; len: number }[] {
  const out: { c: string; i: number; len: number }[] = [];
  let cur: { c: string; i: number; len: number } | null = null;
  [...p].forEach((c, i) => {
    if (c === '-') {
      if (cur) cur.len++;
    } else if (c === '.') cur = null;
    else out.push((cur = { c, i, len: 1 }));
  });
  return out;
}

/** Where step `s` falls, in steps, with swing: the second half of each beat comes late. */
const swung = (s: number, swing: number): number => {
  const f = s % 4;
  return s - f + (f <= 2 ? f * (1 + swing) : 2 * (1 + swing) + (f - 2) * (1 - swing));
};

/** Seconds one loop of the song lasts. */
export const songSeconds = (s: SongDef): number => (s.chords.length * barSteps(s) * 15) / s.bpm;

/** What a jingle keeps ringing after its last bar, in seconds. */
const TAIL = 0.6;

/** The buffer being filled: past the end it wraps round (a loop) or is cut (a jingle). */
interface Out {
  buf: Float32Array;
  sr: number;
  loop: boolean;
}

/** Rounds the corner of a square or saw wave at the jump (PolyBLEP), so high notes do not whistle. */
function blep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

/** Adds one note, with a short attack and a decay. */
function addTone(o: Out, start: number, dur: number, f: number, v: Voice, vol: number, decayTo: number): void {
  const { buf, sr } = o;
  const box = v.kind === 'box';
  const rel = box ? 0.5 : 0.04;
  const n = Math.floor((dur + rel) * sr);
  const len = buf.length;
  let at = Math.floor(start * sr);
  const duty = v.duty ?? 0.5;
  const amp = vol * (v.volume ?? 1);
  const vib = (v.vibrato ?? 0) / 1731; // cents to a fraction of the frequency
  const attack = 0.004 * sr;
  const body = Math.max(0.05, dur) * sr;
  const durN = dur * sr;
  const relN = rel * sr;
  // The music box dies by itself, quicker the higher it is.
  const die = box ? Math.exp(-(2.2 + f / 500) / sr) : 1;
  let ring = 1;
  let phase = 0;
  const base = f / sr;
  for (let i = 0; i < n; i++, at++) {
    if (at >= len) {
      if (!o.loop) return;
      at -= len;
    }
    let dt = base;
    if (vib && i > 0.18 * sr) dt *= 1 + vib * Math.sin((i / sr) * 34);
    phase += dt;
    if (phase >= 1) phase -= 1;
    let w: number;
    if (v.kind === 'square') {
      const p2 = phase >= duty ? phase - duty : phase - duty + 1;
      w = (phase < duty ? 1 : -1) + blep(phase, dt) - blep(p2, dt);
    } else if (v.kind === 'triangle') w = phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4;
    else if (v.kind === 'saw') w = (phase * 2 - 1 - blep(phase, dt)) * 0.9;
    else {
      const a = phase * Math.PI * 2;
      w = box ? Math.sin(a) + Math.sin(a * 4) * 0.35 * ring * ring : Math.sin(a) * 0.8 + Math.sin(a * 2) * 0.45 + Math.sin(a * 3) * 0.25;
    }
    let env = i < attack ? i / attack : 1;
    if (box) {
      ring *= die;
      env *= ring * 1.5;
      if (i > durN) env *= Math.max(0, 1 - (i - durN) / relN);
    } else env *= i < durN ? 1 - (1 - decayTo) * Math.min(1, i / body) : decayTo * Math.max(0, 1 - (i - durN) / relN);
    buf[at]! += w * env * amp;
  }
}

interface DrumDef {
  len: number;
  vol: number;
  /** A falling tone: from, to (Hz), and how loud. */
  tone?: readonly [number, number, number];
  /** Noise: how loud, how dark (1 bright, 0 dull) and whether only its brightness is kept. */
  noise?: readonly [number, number, boolean];
  /** How fast it dies. */
  curve: number;
}

/**
 * k kick, s snare, h hat, o open hat, t tom, c clap, w wood block (typewriter keys), b little bell
 * (the typewriter's, a shop door's), z scrap metal, r rim.
 */
export const DRUMS: Record<string, DrumDef> = {
  k: { len: 0.14, vol: 0.88, tone: [150, 45, 1], curve: 2 },
  s: { len: 0.13, vol: 0.55, tone: [190, 190, 0.25], noise: [0.8, 0.45, false], curve: 2 },
  h: { len: 0.035, vol: 0.35, noise: [1, 0.9, true], curve: 1 },
  o: { len: 0.16, vol: 0.3, noise: [1, 0.9, true], curve: 1.5 },
  t: { len: 0.2, vol: 0.6, tone: [190, 80, 1], curve: 2 },
  c: { len: 0.11, vol: 0.45, noise: [1, 0.7, true], curve: 3 },
  w: { len: 0.04, vol: 0.26, tone: [1150, 900, 1], curve: 2 },
  b: { len: 0.5, vol: 0.16, tone: [2637, 2637, 1], curve: 3 },
  z: { len: 0.22, vol: 0.3, tone: [437, 421, 0.8], noise: [0.6, 0.8, true], curve: 3 },
  r: { len: 0.05, vol: 0.35, tone: [520, 380, 0.8], noise: [0.3, 0.8, true], curve: 2 },
};

function addDrum(o: Out, start: number, d: DrumDef, rng: Rng, vol: number): void {
  const { buf, sr } = o;
  const n = Math.floor(d.len * sr);
  let at = Math.floor(start * sr);
  let phase = 0;
  let lp = 0;
  const fall = d.tone ? Math.pow(d.tone[1] / d.tone[0], 1 / n) : 1;
  let f = d.tone ? d.tone[0] : 0;
  for (let i = 0; i < n; i++, at++) {
    if (at >= buf.length) {
      if (!o.loop) return;
      at -= buf.length;
    }
    let s = 0;
    if (d.tone) {
      phase += f / sr;
      f *= fall;
      s += Math.sin(phase * Math.PI * 2) * d.tone[2];
    }
    if (d.noise) {
      const nz = rng.range(-1, 1);
      lp += (nz - lp) * d.noise[1];
      s += (d.noise[2] ? nz - lp * 0.6 : lp) * d.noise[0];
    }
    buf[at]! += s * Math.pow(1 - i / n, d.curve) * vol * d.vol;
  }
}

/** Samples gone through between two yields in the passes over the whole buffer. */
const CHUNK = 1 << 16;

/** Adds the melody to `o` with its echo and, if it comes by phone, its filter. */
function* addLead(o: Out, song: SongDef, v: Voice, shift: number, vol: number): Generator<void, void> {
  const step = 15 / song.bpm;
  const swing = song.swing ?? 0;
  const bus: Out = { ...o, buf: new Float32Array(o.buf.length) };
  const rng = new Rng(`desafino:${song.id}`);
  let k = 0;
  for (const n of melodyNotes(song)) {
    const off = v.sour ? rng.range(-v.sour, v.sour) / 100 : 0;
    const at = swung(n.at, swing);
    addTone(bus, at * step, (swung(n.at + n.len, swing) - at) * step * 0.92, freqOf(n.m + shift + off), v, vol, 0.55);
    if (++k % 2 === 0) yield;
  }
  yield;
  const { buf } = bus;
  const len = buf.length;
  if (song.phone) {
    const lowK = 1 - Math.exp((-2 * Math.PI * 2600) / o.sr);
    const highK = 1 - Math.exp((-2 * Math.PI * 500) / o.sr);
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < len; i++) {
      // (The tiny push keeps the filter out of denormals, which are very slow, in the silences.)
      lo += (buf[i]! + 1e-12 - lo) * lowK;
      hi += (lo - hi) * highK;
      buf[i] = (lo - hi) * 1.5;
      if (i % CHUNK === 0) yield;
    }
  }
  const taps: readonly (readonly [number, number])[] = song.echo ? [[0, 1], [1, song.echo.gain], [2, song.echo.gain ** 2]] : [[0, 1]];
  for (const [i, gain] of taps) {
    const d = Math.round(i * (song.echo?.steps ?? 0) * step * o.sr);
    for (let j = 0; j < len; j++) {
      const at = j + d;
      if (at < len) o.buf[at]! += buf[j]! * gain;
      else if (o.loop) o.buf[at - len]! += buf[j]! * gain;
      if (j % CHUNK === 0) yield;
    }
    yield;
  }
}

/** A layer of a song, made a bit at a time: it yields often, so the game can be drawn in between. */
export function* renderLayer(song: SongDef, layer: Layer, sr = 44100): Generator<void, Float32Array> {
  if (song.melody.length !== song.chords.length) throw new Error(`${song.id}: ${song.melody.length} compases de melodía para ${song.chords.length} acordes`);
  const step = 15 / song.bpm;
  const steps = barSteps(song);
  const swing = song.swing ?? 0;
  const time = (s: number): number => swung(s, swing) * step;
  const o: Out = { buf: new Float32Array(Math.round((songSeconds(song) + (song.once ? TAIL : 0)) * sr)), sr, loop: !song.once };
  const back = layer === 'calm' ? song.calm : song.fight;
  if (!back) return o.buf;
  const rng = new Rng(`musica:${song.id}:${layer}`);
  const v = song.volume;
  if (layer === 'calm') yield* addLead(o, song, song.lead, 0, 0.16 * v);
  if (back.double !== undefined) yield* addLead(o, song, { ...song.lead, kind: 'square', duty: 0.25 }, back.double, 0.07 * v);
  const bassVoice: Voice = song.bassVoice ?? { kind: 'triangle' };
  const arpVoice: Voice = song.arpVoice ?? { kind: 'square', duty: 0.125 };
  for (let b = 0; b < song.chords.length; b++) {
    const at = b * steps;
    const notes = chordNotes(song.chords[b]!);
    const root = notes[0]! - 12;
    const next = chordNotes(song.chords[(b + 1) % song.chords.length]!)[0]! - 12;
    if (back.bass) {
      for (const h of patternHits(back.bass)) {
        const m = h.c === '1' ? root : h.c === '3' ? notes[1]! - 12 : h.c === '5' ? notes[2]! - 12 : h.c === '7' ? notes.at(-1)! - 12 : h.c === '8' ? root + 12 : next - 1;
        const t = time(at + h.i);
        addTone(o, t, (time(at + h.i + h.len) - t) * 0.85, freqOf(m), bassVoice, 0.32 * v, 0.75);
      }
    }
    yield;
    if (back.arp) {
      for (const h of patternHits(back.arp)) {
        const t = time(at + h.i);
        const len = (time(at + h.i + h.len) - t) * 0.75;
        const of = (i: number): number => notes[i % notes.length]! + 12 * (1 + Math.floor(i / notes.length));
        const play = h.c === 'x' ? notes.map((n) => n + 12) : [of(Number(h.c))];
        for (const m of play) addTone(o, t, len, freqOf(m), arpVoice, 0.05 * v, 0.35);
      }
    }
    yield;
    const line = b % 8 === 7 || b === song.chords.length - 1 ? (back.fill ?? back.drums) : back.drums;
    if (line) {
      [...line].forEach((k, i) => {
        const d = DRUMS[k];
        if (d) addDrum(o, time(at + i), d, rng, v);
      });
    }
    yield;
  }
  yield;
  // Peaks (a kick on top of everything) are rounded off instead of turning the whole song down.
  const KNEE = 0.7;
  const ROOM = 0.25;
  for (let i = 0; i < o.buf.length; i++) {
    const x = o.buf[i]!;
    const a = Math.abs(x);
    if (a > KNEE) o.buf[i] = Math.sign(x) * (KNEE + ROOM * Math.tanh((a - KNEE) / ROOM));
    if (i % CHUNK === 0) yield;
  }
  return o.buf;
}

/** One loop of a layer of the song as samples, ready to loop with no gap (all at once). */
export function renderSong(song: SongDef, sr = 44100, layer: Layer = 'calm'): Float32Array {
  const it = renderLayer(song, layer, sr);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}
