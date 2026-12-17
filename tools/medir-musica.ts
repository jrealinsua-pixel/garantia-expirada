// What can be told of the songs without listening: how long each lasts, how loud its layers are as
// the ear hears them (the lows count less), what the two together peak at, how many of the notes
// that fall on a beat belong to the chord, and how long it takes to make.
// With --wav <carpeta>, it also saves each song: one loop calm and then one with both layers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { barSteps, chordNotes, melodyNotes, renderSong, songSeconds } from '../src/audio/music.ts';
import { SONGS } from '../src/audio/songs.ts';

const SR = 44100;
const wavAt = process.argv.indexOf('--wav');
const dir = wavAt > 0 ? process.argv[wavAt + 1] : undefined;

/** RMS after a gentle high pass at 250 Hz, in dB. */
function loudness(b: Float32Array): number {
  const k = 1 - Math.exp((-2 * Math.PI * 250) / SR);
  let lo = 0;
  let sq = 0;
  for (const x of b) {
    lo += (x - lo) * k;
    sq += (x - lo) ** 2;
  }
  return 10 * Math.log10(sq / b.length + 1e-9);
}

function wav(parts: Float32Array[]): Buffer {
  const n = parts.reduce((a, p) => a + p.length, 0);
  const out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + n * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * 2, 40);
  let at = 44;
  for (const p of parts) for (const x of p) at = out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x * 0.55)) * 32767), at);
  return out;
}

if (dir) mkdirSync(dir, { recursive: true });
console.log('canción             dura   calma  las dos  pico  en el acorde  ms');
for (const s of Object.values(SONGS)) {
  const t0 = performance.now();
  const calm = renderSong(s, SR, 'calm');
  const fight = renderSong(s, SR, 'fight');
  const ms = performance.now() - t0;
  const both = calm.map((x, i) => x + fight[i]!);
  let peak = 0;
  for (const x of both) peak = Math.max(peak, Math.abs(x));
  const strong = melodyNotes(s).filter((n) => n.at % 4 === 0);
  const inside = strong.filter((n) => chordNotes(s.chords[Math.floor(n.at / barSteps(s))]!).some((c) => (c - n.m) % 12 === 0));
  const cells = [
    s.id.padEnd(18),
    `${songSeconds(s).toFixed(1).padStart(5)}s`,
    loudness(calm).toFixed(1).padStart(6),
    loudness(both).toFixed(1).padStart(7),
    peak.toFixed(2).padStart(6),
    `${Math.round((inside.length / strong.length) * 100)} %`.padStart(10),
    ms.toFixed(0).padStart(8),
  ];
  console.log(cells.join(' '));
  if (dir) writeFileSync(join(dir, `${s.id}.wav`), wav(s.fight ? [calm, both] : [calm]));
}
