// Every song of the game (how they are written: src/audio/music.ts).
//
// They all hide the same five notes, the company's jingle: down, down, up and up again, ending on
// the second one (E C A B C in the warehouse). At the counter it is hold music, in C major and out
// of tune; every floor puts it through its own machine; the true ending is the only place where it
// is played properly. The report of a toaster that is down stops one note short.
import type { SongDef } from './music.ts';

export const SONGS: Record<string, SongDef> = {
  // Floor 1, the warehouse: mall muzak on a loop for twenty years, gone a little sour.
  planta: {
    id: 'planta',
    bpm: 108,
    chords: ['A:m', 'F', 'C', 'G', 'A:m', 'F', 'D:m', 'E:7', 'F', 'G', 'E:m', 'A:m', 'F', 'G', 'D:m', 'E:7'],
    melody: [
      'E5 - - . C5 . A4 - - . B4 - C5 - . .',
      'A4 - - - . . C5 . D5 - C5 - A4 - . .',
      'G4 - - . C5 . E5 - - . D5 - C5 - . .',
      'B4 - - - . . D5 . G5 - F5 - D5 - . .',
      'E5 - - . C5 . A4 - - . B4 - C5 - . .',
      'A4 - - - . . C5 . F5 - E5 - C5 - . .',
      'D5 - - . F5 . A5 - - . G5 - F5 - . .',
      'E5 - - - - - G#4 - - - B4 - E5 - - -',
      'A5 - - - G5 - F5 - C5 - - - F5 - . .',
      'G5 - - - F5 - D5 - B4 - - - D5 - . .',
      'E5 - - - G5 - E5 - B4 - - - . . B4 C5',
      'C5 - B4 - A4 - - - . . A4 B4 C5 - E5 -',
      'A5 - - - G5 - F5 - C5 - - - F5 - . .',
      'G5 - A5 - B5 - - - A5 - G5 - D5 - . .',
      'F5 - E5 - D5 - - - A4 - D5 - F5 - . .',
      'E5 - - - D5 - B4 - G#4 - - - - - . .',
    ],
    lead: { kind: 'square', duty: 0.25, sour: 5 },
    calm: { bass: '1---5---1---5---', arp: '0120120120120120', drums: '....h.......h...' },
    fight: { bass: '..8...8...8...8.', drums: 'k...s...k.k.s.h.', fill: 'k...s...k.s.s.ss' },
    volume: 0.79,
  },

  // Floor 2, the computers: a server room humming, sixteenths without a breath and an echo in every aisle.
  informatica: {
    id: 'informatica',
    bpm: 124,
    chords: ['E:m', 'C', 'G', 'D', 'E:m', 'C', 'A:m', 'B:7', 'C', 'D', 'E:m', 'E:m', 'C', 'A:m', 'B:7', 'B:7'],
    melody: [
      'B5 - G5 - E5 - F#5 - G5 - - - . . E5 .',
      'G5 - E5 - C5 - D5 - E5 - - - . . . .',
      'D5 . D5 . G5 . B5 . A5 - G5 - D5 - . .',
      'F#5 - - - A5 - - - F#5 - E5 - D5 - . .',
      'B5 - G5 - E5 - F#5 - G5 - - - B5 - D6 -',
      'E6 - - - D6 - B5 - G5 - - - . . . .',
      'C6 . C6 . B5 . A5 . G5 - A5 - C6 - . .',
      'B5 - - - A5 - F#5 - D#5 - - - - - . .',
      '. . . . G5 . G5 . E5 . G5 . C6 - - -',
      '. . . . A5 . A5 . F#5 . A5 . D6 - - -',
      '. . . . B5 . B5 . G5 . B5 . E6 - - -',
      'D6 - B5 - G5 - F#5 - E5 - - - . . . .',
      '. . . . G5 . G5 . E5 . G5 . C6 - - -',
      '. . . . A5 . A5 . E5 . A5 . C6 - - -',
      'D#6 - - - C6 - B5 - A5 - F#5 - D#5 - F#5 -',
      'B5 - - - - - - - . . . . B4 . B4 .',
    ],
    lead: { kind: 'square', duty: 0.125, vibrato: 8 },
    arpVoice: { kind: 'square', duty: 0.5, volume: 0.7 },
    calm: { bass: '1-..1-..1-..1-5-', arp: '0241024102410241', drums: 'k.....h.....h...' },
    fight: { bass: '..1.8.1...1.8.8.', drums: 'k.h.k.o.k.h.k.oh', fill: 'k.h.k.o.s.s.ssss' },
    echo: { steps: 3, gain: 0.35 },
    volume: 0.97,
  },

  // Floor 3, the toys: a music box that will not run down, in three-four and in a minor key.
  jugueteria: {
    id: 'jugueteria',
    bpm: 150,
    steps: 12,
    chords: ['G:m', 'D:7', 'G:m', 'C:m', 'G:m', 'D:7', 'Eb', 'D:7', 'Bb', 'F', 'G:m', 'D', 'C:m', 'G:m', 'D:7', 'G:m'],
    melody: [
      'D6 - - - Bb5 - - - G5 - - -',
      'A5 - - - Bb5 - - - A5 - . .',
      'G5 - - - Bb5 - - - D6 - - -',
      'Eb6 - - - - - - - C6 - . .',
      'D6 - - - Bb5 - - - G5 - - -',
      'A5 - - - F#5 - - - D5 - . .',
      'G5 - - - Bb5 - - - Eb6 - D6 -',
      'C6 - - - A5 - - - F#5 - . .',
      'F6 - - - D6 - - - Bb5 - - -',
      'C6 - - - A5 - - - F5 - . .',
      'D6 - Eb6 - D6 - C#6 - D6 - - -',
      'A5 - - - - - - - . . . .',
      'Eb6 - - - C6 - - - G5 - - -',
      'D6 - - - Bb5 - - - G5 - - -',
      'A5 - Bb5 - A5 - G5 - F#5 - A5 -',
      'G5 - - - - - - - . . . .',
    ],
    lead: { kind: 'box', sour: 9 },
    arpVoice: { kind: 'box', volume: 1.3 },
    calm: { bass: '1---........', arp: '....x---x---' },
    fight: { bass: '....5---5---', arp: '0.1.2.3.2.1.', drums: 'k...s...s.h.', fill: 'k...s.t.t.tt' },
    volume: 0.8,
  },

  // Floor 4, the offices: lift jazz with the typing pool for a rhythm section.
  oficinas: {
    id: 'oficinas',
    bpm: 106,
    chords: ['F:maj7', 'D:m7', 'G:m7', 'C:7', 'A:m7', 'D:7', 'G:m7', 'C:7', 'Bb:maj7', 'Bb:m7', 'A:m7', 'D:m7', 'G:m7', 'C:7', 'F:maj7', 'C:7'],
    melody: [
      'C6 - - A5 - - F5 - - - G5 - A5 - - .',
      'A5 - - F5 - - D5 - - - - - . . . .',
      'Bb5 - - G5 - - D5 - - - F5 - G5 - - .',
      'G5 - - E5 - - C5 - - - - - . . . .',
      'C6 - - A5 - - E5 - - - G5 - A5 - - .',
      'C6 - - A5 - - F#5 - - - - - . . . .',
      'Bb5 - A5 - G5 - F5 - D5 - - - G5 - - -',
      'E5 - - - - - . . . . C5 - E5 - G5 -',
      'A5 - - - - - D6 - - - - - C6 - Bb5 -',
      'Ab5 - - - - - Db6 - - - - - Bb5 - Ab5 -',
      'G5 - - - - - C6 - - - - - B5 - C6 -',
      'A5 - - - - - - - . . . . A5 . A5 .',
      'Bb5 . Bb5 . A5 . G5 . F5 - - - D5 - - -',
      'E5 . E5 . F5 . G5 . Bb5 - - - G5 - - -',
      'A5 - - - F5 - - - C5 - - - - - . .',
      '. . . . . . . . C5 - D5 - E5 - G5 -',
    ],
    lead: { kind: 'organ', vibrato: 14 },
    arpVoice: { kind: 'organ', volume: 0.8 },
    calm: { bass: '1---3---5---n---', arp: '..x.....x.......', drums: 'w.ww..w.w.w..ww.', fill: 'w.ww..w.ww.wb...' },
    fight: { bass: '..8...8...8...8.', drums: 'k..hs..hk.khs..h', fill: 'k..hs..hk.s.s.s.' },
    swing: 0.3,
    volume: 0.89,
  },

  // Floor 5, customer service: the hold music, brisk, down the line; after eight bars it is cut off and engaged.
  atencion: {
    id: 'atencion',
    bpm: 114,
    chords: ['C', 'F', 'C', 'G', 'A:m', 'F', 'D:m', 'G:7', 'C:m', 'Ab', 'F:m', 'G:7', 'C:m', 'Ab', 'F:m', 'G:7'],
    melody: [
      'G5 - E5 - C5 - D5 - E5 - - - . . . .',
      'A5 - F5 - C5 - E5 - F5 - - - . . . .',
      'G5 - E5 - C5 - D5 - E5 - G5 - C6 - - -',
      'B5 - - - A5 - - - G5 - - - - - . .',
      'A5 - E5 - C5 - D5 - E5 - - - . . . .',
      'A5 - F5 - C5 - E5 - F5 - - - . . . .',
      'A5 - F5 - D5 - E5 - F5 - A5 - D6 - - -',
      'B5 - - - - - . . . . . . . . . .',
      'G5 . G5 . . . . . G5 . G5 . . . . .',
      'G5 . G5 . . . . . Ab5 - - - G5 - - -',
      'F5 - Ab5 - C6 - - - Bb5 - Ab5 - G5 - F5 -',
      'G5 - - - F5 - - - D5 - - - B4 - - -',
      'G5 . G5 . . . . . G5 . G5 . . . . .',
      'C6 - - - Bb5 - Ab5 - Eb5 - - - . . . .',
      'Ab5 - G5 - F5 - Eb5 - D5 - - - F5 - - -',
      'G5 - - - - - - - . . . . D5 - F5 -',
    ],
    lead: { kind: 'square', duty: 0.5, volume: 1.5, sour: 6 },
    arpVoice: { kind: 'triangle', volume: 1.6 },
    phone: true,
    calm: { bass: '1-----5-1---5---', arp: '..x...x...x...x.', drums: '......h.......h.' },
    fight: { bass: '1.1.8.1.1.1.8.8.', drums: 'k..ks..hk.k.s.hh', fill: 'k..ks..ht.t.t.tt' },
    volume: 0.5,
  },

  // The Servicio Técnico: nobody has had the music on here for years. Scrap, a saw and a lot of floor.
  taller: {
    id: 'taller',
    bpm: 84,
    chords: ['E:m', 'E:m', 'F', 'F', 'A:m', 'A:m', 'C', 'B:7', 'E:m', 'E:m', 'F', 'E:m'],
    melody: [
      'B4 - - - - - G4 - - - - - E4 - - -',
      'F#4 - - - G4 - - - - - - - . . . .',
      'C5 - - - - - A4 - - - - - F4 - - -',
      'E4 - - - - - - - . . . . . . . .',
      'E5 - - - - - C5 - - - - - A4 - - -',
      'B4 - - - C5 - - - - - - - . . . .',
      'G4 - - - - - - - E5 - - - D5 - - -',
      'D#5 - - - - - B4 - - - - - . . . .',
      'B5 - - - - - G5 - - - - - E5 - - -',
      'F#5 - - - G5 - - - - - - - . . . .',
      '. . . . A5 - G5 - F5 - - - E5 - - -',
      'E5 - - - - - - - . . . . . . . .',
    ],
    lead: { kind: 'triangle', volume: 1.3, vibrato: 18, sour: 4 },
    bassVoice: { kind: 'saw', volume: 0.5 },
    calm: { bass: '1-------....1---', drums: 'k.......z.......', fill: 'k.......z.....z.' },
    fight: { bass: '1.11.11.1.11.1n.', arp: '0.1.2.1.0.1.2.1.', drums: 'k.h.z.h.k.k.z.hh', fill: 'k.h.z.h.t.t.z.zz' },
    echo: { steps: 6, gain: 0.45 },
    volume: 0.93,
  },

  // The returns counter: the hold music itself. Please do not hang up.
  mostrador: {
    id: 'mostrador',
    bpm: 92,
    chords: ['C:maj7', 'A:m7', 'D:m7', 'G:7', 'C:maj7', 'A:m7', 'D:m7', 'G:7', 'F:maj7', 'E:m7', 'D:m7', 'C:maj7', 'F:maj7', 'F:m7', 'C:maj7', 'G:7'],
    melody: [
      'G5 - - - E5 - - - C5 - - - D5 - - -',
      'E5 - - - - - - - - - . . . . . .',
      'A5 - - - F5 - - - D5 - - - E5 - - -',
      'F5 - - - - - - - D5 - . . . . . .',
      'G5 - - - E5 - - - C5 - - - D5 - - -',
      'E5 - - - A5 - - - C6 - - - - - . .',
      'B5 - A5 - F5 - - - D5 - - - F5 - - -',
      'E5 - - - D5 - - - - - - - . . . .',
      'C6 - - - A5 - - - E5 - - - - - . .',
      'B5 - - - G5 - - - D5 - - - - - . .',
      'A5 - - - F5 - - - C5 - - - D5 - E5 -',
      'G5 - - - - - - - E5 - . . . . . .',
      'C6 - - - A5 - - - E5 - - - - - . .',
      'C6 - - - Ab5 - - - Eb5 - - - - - . .',
      'G5 - E5 - C5 - D5 - E5 - - - - - . .',
      '. . . . . . . . D5 - - - G5 - - -',
    ],
    lead: { kind: 'box', sour: 12 },
    arpVoice: { kind: 'triangle', volume: 1.5 },
    calm: { bass: '1-----5-5-----1-', arp: '0.x..x..x..x..x.', drums: 'h..r..h...r.h.r.' },
    volume: 0.85,
  },

  // The shop, on any floor: too cheerful for what it charges.
  tienda: {
    id: 'tienda',
    bpm: 122,
    chords: ['G', 'E:m', 'C', 'D:7', 'G', 'E:m', 'A:m', 'D:7'],
    melody: [
      'D6 - B5 . G5 - A5 . B5 - - - D6 . D6 .',
      'B5 - G5 . E5 - F#5 . G5 - - - . . . .',
      'E6 - C6 . G5 - B5 . C6 - - - E6 . E6 .',
      'D6 - C6 . A5 - F#5 . D5 - - - . . . .',
      'D6 - B5 . G5 - A5 . B5 - - - D6 . D6 .',
      'E6 - D6 . B5 - G5 . E5 - - - G5 - - -',
      'C6 - B5 . A5 - C6 . E6 - - - D6 - C6 -',
      'B5 - - . A5 - - . F#5 - A5 - D5 - - -',
    ],
    lead: { kind: 'organ', vibrato: 10 },
    arpVoice: { kind: 'square', duty: 0.25 },
    calm: { bass: '1...5...1...5.n.', arp: '..x...x...x...x.', drums: 'k.h.c.h.k.h.c.h.', fill: 'k.h.c.h.k.c.b...' },
    swing: 0.2,
    volume: 0.83,
  },

  // The credits of the true ending: the jingle at last, in tune and meaning it.
  final: {
    id: 'final',
    bpm: 96,
    chords: ['F', 'G', 'E:m', 'A:m', 'F', 'G', 'C', 'C', 'A:m', 'E:m', 'F', 'C', 'F', 'G', 'C', 'C'],
    melody: [
      'A5 - - - F5 - - - C5 - - - E5 - - -',
      'F5 - - - - - D5 - B4 - - - D5 - - -',
      'G5 - - - E5 - - - B4 - - - D5 - - -',
      'E5 - - - - - - - C5 - - - E5 - - -',
      'A5 - - - F5 - - - C5 - - - E5 - - -',
      'G5 - - - - - A5 - B5 - - - D6 - - -',
      'C6 - - - - - B5 - G5 - - - E5 - - -',
      'G5 - - - - - - - . . . . . . . .',
      'C6 - - - B5 - A5 - E5 - - - - - . .',
      'B5 - - - A5 - G5 - D5 - - - - - . .',
      'A5 - - - G5 - F5 - C5 - - - F5 - - -',
      'E5 - - - - - - - G5 - - - - - . .',
      'A5 - - - - - C6 - F6 - - - E6 - - -',
      'D6 - - - - - B5 - G5 - - - B5 - - -',
      'G5 - - - E5 - - - C5 - - - D5 - - -',
      'E5 - - - - - - - C5 - - - - - . .',
    ],
    lead: { kind: 'box', volume: 1.1 },
    arpVoice: { kind: 'triangle', volume: 1.5 },
    calm: { bass: '1-----5-8-----5-', arp: '0.1.2.3.4.3.2.1.', drums: 'k...r...k.k.r...', fill: 'k...r...k.t.t.t.' },
    echo: { steps: 4, gain: 0.3 },
    volume: 0.72,
  },

  // Bosses of floor 1: D minor, the bass running and the snare on every beat.
  jefa: {
    id: 'jefa',
    bpm: 144,
    chords: ['D:m', 'D:m', 'Bb', 'C', 'D:m', 'D:m', 'G:m', 'A:7', 'D:m', 'D:m', 'Bb', 'C', 'D:m', 'F', 'G:m', 'A:7'],
    melody: [
      'D5 . D5 . F5 . D5 . A5 - - . G5 . F5 .',
      'E5 - F5 - E5 - D5 - C#5 - - - A4 - - -',
      'D5 . D5 . F5 . D5 . Bb5 - - . A5 . G5 .',
      'G5 - A5 - G5 - F5 - E5 - - - C5 - - -',
      'D5 . D5 . F5 . D5 . A5 - - . G5 . F5 .',
      'E5 - F5 - G5 - A5 - Bb5 - - - A5 - - -',
      'G5 . Bb5 . D6 - - . C6 . Bb5 . A5 . G5 .',
      'A5 - - - G5 - - - F5 - E5 - C#5 - E5 -',
      'A5 . F5 . D5 . E5 . F5 - - - . . . .',
      'A5 . F5 . D5 . E5 . F5 - A5 - D6 - - -',
      'D6 . Bb5 . F5 . A5 . Bb5 - - - . . . .',
      'C6 - Bb5 - G5 - E5 - C5 - E5 - G5 - - -',
      'A5 . F5 . D5 . E5 . F5 - - - . . . .',
      'C6 . A5 . F5 . G5 . A5 - C6 - F6 - - -',
      'Bb5 - A5 - G5 - F5 - E5 - D5 - C#5 - - -',
      'E5 . A5 . C#6 . E6 . A5 - - - - - . .',
    ],
    lead: { kind: 'square', duty: 0.5 },
    calm: { bass: '1-5-1-8-1-5-1-8-', drums: 'k.h.s.h.k.k.s.h.', fill: 'k.h.s.h.s.s.ssss' },
    fight: { arp: '0120120120120120', drums: '..k...k...kk..kk', double: -12 },
    volume: 0.79,
  },

  // Bosses of floor 2: E minor, stuttering, four on the floor.
  'jefe-informatica': {
    id: 'jefe-informatica',
    bpm: 150,
    chords: ['E:m', 'E:m', 'C', 'B:7', 'E:m', 'G', 'A:m', 'B:7', 'E:m', 'E:m', 'C', 'D', 'E:m', 'C', 'A:m', 'B:7'],
    melody: [
      'E5 . E5 E5 . E5 . G5 . E5 . B5 - - Bb5 -',
      'A5 - G5 - E5 . D5 . E5 - - - . . . .',
      'C5 . C5 C5 . C5 . E5 . C5 . G5 - - F#5 -',
      'F#5 - D#5 - B4 . D#5 . F#5 - - - . . . .',
      'E5 . E5 E5 . E5 . G5 . E5 . B5 - - Bb5 -',
      'B5 . G5 . D5 . E5 . G5 - - - B5 - D6 -',
      'E6 - D6 - C6 - B5 - A5 - G5 - F#5 - E5 -',
      'D#5 . F#5 . A5 . B5 . D#6 - - - . . . .',
      'B5 . G5 . E5 . F#5 . G5 . . . B5 . . .',
      'B5 . G5 . E5 . F#5 . G5 - - - E6 - - -',
      'C6 . G5 . E5 . F#5 . G5 . . . C6 . . .',
      'D6 . A5 . F#5 . G5 . A5 - - - F#6 - - -',
      'E6 - - D6 - - B5 - - G5 - - A5 - B5 -',
      'E6 - - D6 - - C6 - - G5 - - E5 - G5 -',
      'A5 . C6 . E6 . A5 . C6 . E6 . A6 - - -',
      'B5 - A5 - F#5 - D#5 - B4 - - - . . . .',
    ],
    lead: { kind: 'square', duty: 0.25 },
    calm: { bass: '1.11.1811.11.188', drums: 'k.o.k.o.k.o.k.o.', fill: 'k.o.k.o.s.s.ssss' },
    fight: { arp: '0213021302130213', drums: 'h.hhs.hhh.hhs.hs', double: 12 },
    echo: { steps: 2, gain: 0.22 },
    volume: 0.84,
  },

  // Bosses of floor 3: the waltz with the spring overwound.
  'jefe-jugueteria': {
    id: 'jefe-jugueteria',
    bpm: 208,
    steps: 12,
    chords: ['C:m', 'G:7', 'C:m', 'G:7', 'Ab', 'F:m', 'D:dim', 'G:7', 'C:m', 'Bb', 'Ab', 'G:7', 'C:m', 'F:m', 'G:7', 'C:m'],
    melody: [
      'G5 . . . Eb5 . . . C5 . . .',
      'D5 . Eb5 . D5 . C5 . B4 . . .',
      'C5 . Eb5 . G5 . C6 - - - . .',
      'B5 - - - - - Ab5 - G5 - . .',
      'C6 . . . Ab5 . . . Eb5 . . .',
      'F5 . G5 . F5 . Eb5 . C5 . . .',
      'F5 . Ab5 . B5 . D6 - - - . .',
      'G5 - F5 - Eb5 - D5 - B4 - . .',
      'C6 - - - - - D6 - Eb6 - - -',
      'D6 - - - - - C6 - Bb5 - - -',
      'C6 - - - - - Bb5 - Ab5 - - -',
      'G5 - - - B5 - - - D6 - - -',
      'Eb6 . D6 . C6 . G5 . Eb5 . G5 .',
      'C6 . Ab5 . F5 . Ab5 . C6 . F6 .',
      'Eb6 - D6 - C6 - B5 - G5 - F5 -',
      'C5 - - - . . . . G5 . G5 .',
    ],
    lead: { kind: 'square', duty: 0.25, sour: 7 },
    arpVoice: { kind: 'box', volume: 1.8 },
    calm: { bass: '1---5---8---', arp: '....x...x...', drums: 'k...s...s...', fill: 'k...s.s.s.ss' },
    fight: { arp: '012345432101', drums: 'h.hhk.hhk.kk', double: 12 },
    volume: 0.73,
  },

  // Bosses of floor 4: F minor, a march in a suit, three against four.
  'jefe-oficinas': {
    id: 'jefe-oficinas',
    bpm: 138,
    chords: ['F:m', 'F:m', 'Db', 'C:7', 'F:m', 'Ab', 'Bb:m', 'C:7', 'Bb:m', 'F:m', 'C:7', 'F:m', 'Bb:m', 'F:m', 'Db', 'C:7'],
    melody: [
      'C6 - . Ab5 - . F5 - . G5 - . Ab5 - - -',
      'C6 - . Ab5 - . F5 - . E5 - . F5 - - -',
      'F6 - . Db6 - . Ab5 - . C6 - . Db6 - - -',
      'C6 - Bb5 - G5 - E5 - C5 - - - . . . .',
      'C6 - . Ab5 - . F5 - . G5 - . Ab5 - - -',
      'Eb6 - . C6 - . Ab5 - . Bb5 - . C6 - - -',
      'Db6 - C6 - Bb5 - Ab5 - G5 - F5 - Eb5 - Db5 -',
      'C5 . E5 . G5 . Bb5 . C6 - - - . . . .',
      'F5 - - - Db5 - - - Bb5 - - - - - Ab5 -',
      'Ab5 - - - F5 - - - C5 - - - - - . .',
      'G5 . G5 . Bb5 . G5 . E5 . G5 . C6 - - -',
      'Ab5 . Ab5 . C6 . Ab5 . F5 - - - . . . .',
      'Db6 - - - Bb5 - - - F6 - - - - - Eb6 -',
      'C6 - - - Ab5 - - - F5 - - - - - . .',
      'F5 - G5 - Ab5 - Bb5 - C6 - Db6 - Eb6 - F6 -',
      'E6 - - - C6 - - - G5 - - - E5 - - -',
    ],
    lead: { kind: 'saw', vibrato: 10 },
    arpVoice: { kind: 'organ' },
    calm: { bass: '1.1.5.1.1.1.5.n.', arp: 'x.....x.....x...', drums: 'k.w.s.ww..w.s.w.', fill: 'k.w.s.ww.s.sb.ss' },
    fight: { arp: '0.2.1.2.0.2.1.2.', drums: 'h.k.h.k.k.hkh.kk', double: -12 },
    volume: 1.28,
  },

  // Bosses of floor 5: B minor, and the phone will not stop ringing.
  'jefe-atencion': {
    id: 'jefe-atencion',
    bpm: 152,
    chords: ['B:m', 'B:m', 'G', 'F#:7', 'B:m', 'D', 'E:m', 'F#:7', 'G', 'A', 'B:m', 'B:m', 'G', 'A', 'F#:7', 'F#:7'],
    melody: [
      'F#5 F#5 F#5 F#5 . . F#5 F#5 F#5 F#5 . . D5 - B4 -',
      'C#5 - D5 - F#5 - - - E5 - D5 - C#5 - - -',
      'G5 G5 G5 G5 . . G5 G5 G5 G5 . . D5 - B4 -',
      'C#5 - E5 - F#5 - - - A#5 - - - . . . .',
      'F#5 . D5 . B4 . C#5 . D5 . F#5 . B5 - - -',
      'A5 . F#5 . D5 . E5 . F#5 . A5 . D6 - - -',
      'G5 - F#5 - E5 - G5 - B5 - A5 - G5 - - -',
      'F#5 - E5 - C#5 - A#4 - F#5 - - - . . . .',
      'B5 - - - - - A5 - G5 - - - D5 - - -',
      'A5 - - - - - G5 - E5 - - - C#5 - - -',
      'D6 - - - C#6 - B5 - F#5 - - - - - . .',
      'F#5 F#5 F#5 F#5 . . F#5 F#5 F#5 F#5 . . . . . .',
      'B5 - - - - - D6 - G6 - - - F#6 - D6 -',
      'E6 - - - - - C#6 - A5 - - - E5 - - -',
      'F#5 . A#5 . C#6 . E6 . F#6 - - - E6 - C#6 -',
      'A#5 - - - - - - - . . . . F#5 . F#5 .',
    ],
    lead: { kind: 'square', duty: 0.5 },
    calm: { bass: '1.1.8.1.1.1.8.5.', drums: 'k..ks..kk..ks.h.', fill: 'k..ks..kt.t.s.ss' },
    fight: { arp: '0120120120120120', drums: 'h.h.o.h.h.h.o.ss', double: -12 },
    volume: 0.75,
  },

  // The Servicio Técnico's: everything at once, and in the middle the hold music, as if somebody had picked up.
  'jefe-taller': {
    id: 'jefe-taller',
    bpm: 160,
    chords: ['A:m', 'F', 'D:m', 'E:7', 'A:m', 'G', 'F', 'E:7', 'C', 'G', 'A:m', 'E:m', 'F', 'G', 'Bb', 'E:7'],
    melody: [
      'E5 . C5 . A4 . B4 . C5 . E5 . A5 - - -',
      'C6 . A5 . F5 . G5 . A5 . C6 . F6 - - -',
      'A5 . F5 . D5 . E5 . F5 . A5 . D6 - - -',
      'B5 - G#5 - E5 - G#5 - B5 - D6 - E6 - - -',
      'E6 - - C6 - - A5 - - B5 - - C6 - - -',
      'D6 - - B5 - - G5 - - A5 - - B5 - - -',
      'C6 - - A5 - - F5 - - G5 - - A5 - - -',
      'G#5 - A5 - B5 - D6 - C6 - B5 - G#5 - E5 -',
      'G5 - - - E5 - - - C5 - - - D5 - - -',
      'E5 - - - - - D5 - B4 - - - D5 - - -',
      'E5 - - - C5 - - - A4 - - - B4 - - -',
      'C5 - - - B4 - - - G4 - - - B4 - - -',
      'A4 . C5 . F5 . A5 . C6 . A5 . F5 . A5 .',
      'B4 . D5 . G5 . B5 . D6 . B5 . G5 . B5 .',
      'D6 - - - C6 - - - Bb5 - - - F5 - - -',
      'E5 . E5 . G#5 . B5 . E6 - - - . . . .',
    ],
    lead: { kind: 'saw', vibrato: 8 },
    bassVoice: { kind: 'saw', volume: 0.6 },
    calm: { bass: '1-1-8-1-1-1-8-5-', drums: 'k.h.z.h.k.k.z.h.', fill: 'k.h.z.h.t.t.z.zz' },
    fight: { arp: '0120120120120120', drums: '..k.s.k...kks.kk', double: -12 },
    volume: 1.01,
  },

  // A floor done: the jingle, quick and pleased with itself.
  superada: {
    id: 'superada',
    bpm: 132,
    chords: ['C', 'C'],
    melody: ['G5 . E5 . C5 . D5 . E5 . G5 . C6 - - -', 'C6 - - - . . . . . . . . . . . .'],
    lead: { kind: 'square', duty: 0.25 },
    calm: { bass: '1...5...1...8---', arp: '0120120120120120', drums: 'k.h.s.h.k.s.b...' },
    once: true,
    volume: 1.11,
  },

  // Down: the jingle, tired, and one note short. The rest of it is not covered.
  baja: {
    id: 'baja',
    bpm: 92,
    chords: ['A:m', 'E'],
    melody: ['E5 - - - C5 - - - A4 - - - - - - -', 'B4 - - - - - - - - - - - . . . .'],
    lead: { kind: 'box', sour: 22 },
    calm: { bass: '1-------5-------' },
    once: true,
    volume: 1.09,
  },
};

/** The song of each floor (by level; the last one is the Servicio Técnico's). */
const FLOOR_SONGS = ['planta', 'informatica', 'jugueteria', 'oficinas', 'atencion', 'taller'] as const;
const BOSS_SONGS = ['jefa', 'jefe-informatica', 'jefe-jugueteria', 'jefe-oficinas', 'jefe-atencion', 'jefe-taller'] as const;

const byLevel = (list: readonly string[], level: number): string => list[Math.max(0, Math.min(list.length - 1, level - 1))]!;

/** What the music needs to know about the world. */
export interface MusicScene {
  level: number;
  /** The kind of room (RoomKind, or the test room and the counter). */
  kind: string;
  over: boolean;
  /** Enemies standing, the boss included. */
  enemies: number;
  /** Life left of the boss in the room, 0 to 1, and its phase (from 0); unset without a boss. */
  boss?: { life: number; phase: number };
  /** The boss is coming apart. */
  bossDown?: boolean;
}

/** The song for what is happening and how much of its fight layer is heard (0 to 1). */
export function musicFor(s: MusicScene): { song: string | null; fight: number } {
  if (s.over || s.bossDown) return { song: null, fight: 0 };
  if (s.kind === 'hub') return { song: 'mostrador', fight: 0 };
  // The second layer comes in when the boss gets angry: past its first phase, or under half its life.
  if (s.boss) return { song: byLevel(BOSS_SONGS, s.level), fight: s.boss.phase > 0 || s.boss.life < 0.5 ? 1 : 0 };
  if (s.kind === 'shop') return { song: 'tienda', fight: 0 };
  return { song: byLevel(FLOOR_SONGS, s.level), fight: s.enemies > 0 ? 1 : 0 };
}

/** The songs a floor is going to need, the first one first. */
export const songsOfLevel = (level: number): string[] => [byLevel(FLOOR_SONGS, level), 'tienda', byLevel(BOSS_SONGS, level)];
