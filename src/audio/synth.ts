// Tiny sfxr-style synthesiser: every sound effect is generated from a handful of parameters.
// Pure function (seeded noise), so tools can also export the same sounds to WAV later.
import { Rng } from '../sim/rng.ts';

export type Wave = 'square' | 'saw' | 'sine' | 'noise' | 'triangle';

export interface SfxParams {
  wave: Wave;
  /** Start and end frequency in Hz (exponential slide). */
  freq: number;
  freqEnd: number;
  attack: number;
  sustain: number;
  decay: number;
  volume: number;
  /** Square duty cycle 0..1. */
  duty?: number;
  /** Vibrato depth (fraction of frequency) and speed (Hz). */
  vibrato?: number;
  vibratoSpeed?: number;
  /** Bit-crush: hold each sample this many times. */
  crush?: number;
  /** Simple one-pole low-pass, 0 (off) .. 1 (heavy). */
  lowpass?: number;
}

export function synth(p: SfxParams, sampleRate = 44100, seed = 'sfx'): Float32Array {
  const rng = new Rng(seed);
  const total = p.attack + p.sustain + p.decay;
  const n = Math.max(1, Math.floor(total * sampleRate));
  const out = new Float32Array(n);
  let phase = 0;
  let noise = 0;
  let lp = 0;
  let held = 0;
  const crush = Math.max(1, Math.floor(p.crush ?? 1));
  const lpk = 1 - Math.min(0.95, p.lowpass ?? 0);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const k = t / total;
    let f = p.freq * Math.pow(p.freqEnd / p.freq, k);
    if (p.vibrato) f *= 1 + p.vibrato * Math.sin(2 * Math.PI * (p.vibratoSpeed ?? 6) * t);
    const prev = phase;
    phase = (phase + f / sampleRate) % 1;
    if (phase < prev) noise = rng.range(-1, 1);
    let s: number;
    switch (p.wave) {
      case 'square':
        s = phase < (p.duty ?? 0.5) ? 0.6 : -0.6;
        break;
      case 'saw':
        s = (phase * 2 - 1) * 0.7;
        break;
      case 'sine':
        s = Math.sin(phase * 2 * Math.PI);
        break;
      case 'triangle':
        s = (phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4) * 0.8;
        break;
      case 'noise':
        s = noise;
        break;
    }
    let env: number;
    if (t < p.attack) env = t / p.attack;
    else if (t < p.attack + p.sustain) env = 1;
    else env = Math.max(0, 1 - (t - p.attack - p.sustain) / p.decay);
    lp += (s - lp) * lpk;
    if (i % crush === 0) held = lp * env * p.volume;
    out[i] = held;
  }
  return out;
}

/** The game's sound effects. Names are used by the renderer. */
export const SFX: Record<string, SfxParams> = {
  // Hair dryer shot: a puff of noise with a falling whine.
  disparo: { wave: 'noise', freq: 2400, freqEnd: 500, attack: 0.002, sustain: 0.02, decay: 0.09, volume: 0.32, lowpass: 0.35 },
  disparoTono: { wave: 'square', freq: 520, freqEnd: 180, attack: 0.001, sustain: 0.01, decay: 0.07, volume: 0.12, duty: 0.3 },
  // The stapler: a dry metal clack; the iron: a hiss of steam with a thump.
  grapa: { wave: 'square', freq: 1900, freqEnd: 700, attack: 0.001, sustain: 0.008, decay: 0.035, volume: 0.15, duty: 0.2, crush: 2 },
  vapor: { wave: 'noise', freq: 3600, freqEnd: 900, attack: 0.004, sustain: 0.09, decay: 0.22, volume: 0.3, lowpass: 0.55 },
  // The megaphone: a squawk through a cheap horn, with the feedback whine on top.
  megafono: { wave: 'square', freq: 640, freqEnd: 470, attack: 0.004, sustain: 0.11, decay: 0.16, volume: 0.17, duty: 0.4, vibrato: 0.09, vibratoSpeed: 38, crush: 3 },
  // The price gun: the clack of its lever with the label torn off; «Rebajado», the till's bell.
  // M13 (3): the Picahielos Turbo (a crunchy click of ice) and the Batidora's blades grinding an enemy.
  picahielos: { wave: 'noise', freq: 4200, freqEnd: 1600, attack: 0.001, sustain: 0.006, decay: 0.03, volume: 0.13, lowpass: 0.6, crush: 3 },
  // M13 (6): a push notification (the bright two-tone «ding» everybody hears in their sleep).
  notificacion: { wave: 'sine', freq: 1320, freqEnd: 1980, attack: 0.002, sustain: 0.04, decay: 0.12, volume: 0.16, vibrato: 0.02, vibratoSpeed: 20 },
  cuchillas: { wave: 'saw', freq: 520, freqEnd: 140, attack: 0.002, sustain: 0.07, decay: 0.12, volume: 0.24, vibrato: 0.35, vibratoSpeed: 70, lowpass: 0.5, crush: 3 },
  // M13 (4): the starch spray (a short «pssst» of a trigger bottle) and the soleplate scalding a foot (a sizzle).
  almidon: { wave: 'noise', freq: 5200, freqEnd: 3000, attack: 0.004, sustain: 0.03, decay: 0.07, volume: 0.1, lowpass: 0.35 },
  suela: { wave: 'noise', freq: 7000, freqEnd: 5200, attack: 0.002, sustain: 0.05, decay: 0.12, volume: 0.08, lowpass: 0.15, vibrato: 0.2, vibratoSpeed: 55 },
  etiqueta: { wave: 'square', freq: 1500, freqEnd: 380, attack: 0.001, sustain: 0.012, decay: 0.045, volume: 0.13, duty: 0.3, crush: 3 },
  // M14 (l4b): the soldering iron (a short sizzle of flux) and the universal remote (the tiny
  // electronic chirp of a button, two quick blips).
  soldador: { wave: 'noise', freq: 6200, freqEnd: 2600, attack: 0.002, sustain: 0.025, decay: 0.08, volume: 0.1, lowpass: 0.3, vibrato: 0.25, vibratoSpeed: 60 },
  mando: { wave: 'square', freq: 2900, freqEnd: 3300, attack: 0.001, sustain: 0.018, decay: 0.03, volume: 0.09, duty: 0.25, vibrato: 0.3, vibratoSpeed: 90, crush: 2 },
  // M14 (v1): the kernel out of the popcorn maker and its pop; the disc thrown and back in the tray; the
  // multi-plug's crackle and its jump; the gumball down the chute; the espresso jet and its valve.
  palomitera: { wave: 'square', freq: 420, freqEnd: 190, attack: 0.001, sustain: 0.012, decay: 0.06, volume: 0.15, duty: 0.35, crush: 2 },
  palomita: { wave: 'noise', freq: 2600, freqEnd: 1100, attack: 0.001, sustain: 0.008, decay: 0.05, volume: 0.22, lowpass: 0.5 },
  disco: { wave: 'sine', freq: 620, freqEnd: 1150, attack: 0.004, sustain: 0.04, decay: 0.12, volume: 0.15, vibrato: 0.12, vibratoSpeed: 32 },
  discoVuelta: { wave: 'square', freq: 980, freqEnd: 1560, attack: 0.001, sustain: 0.015, decay: 0.05, volume: 0.1, duty: 0.25 },
  chispazo: { wave: 'saw', freq: 1700, freqEnd: 420, attack: 0.001, sustain: 0.012, decay: 0.05, volume: 0.12, vibrato: 0.5, vibratoSpeed: 110, crush: 4 },
  arco: { wave: 'noise', freq: 6400, freqEnd: 2200, attack: 0.001, sustain: 0.03, decay: 0.08, volume: 0.14, vibrato: 0.6, vibratoSpeed: 95, crush: 3 },
  chicle: { wave: 'sine', freq: 300, freqEnd: 760, attack: 0.002, sustain: 0.02, decay: 0.07, volume: 0.22 },
  cafetera: { wave: 'noise', freq: 4400, freqEnd: 700, attack: 0.002, sustain: 0.08, decay: 0.2, volume: 0.32, lowpass: 0.5 },
  presion: { wave: 'saw', freq: 90, freqEnd: 300, attack: 0.08, sustain: 0.5, decay: 0.12, volume: 0.07, lowpass: 0.4, vibrato: 0.12, vibratoSpeed: 24 },
  presionLista: { wave: 'square', freq: 1500, freqEnd: 1900, attack: 0.002, sustain: 0.05, decay: 0.08, volume: 0.1, duty: 0.25 },
  // M14 (v2): a peppercorn through the mill; the magnet thrown, and its clack dragging the others; the
  // extinguisher's blast; the lunch box thrown and its splat; the card reader's beep and each instalment.
  molinillo: { wave: 'noise', freq: 2400, freqEnd: 1300, attack: 0.001, sustain: 0.01, decay: 0.03, volume: 0.13, lowpass: 0.45, vibrato: 0.4, vibratoSpeed: 120, crush: 4 },
  iman: { wave: 'triangle', freq: 240, freqEnd: 520, attack: 0.002, sustain: 0.025, decay: 0.07, volume: 0.22, crush: 2 },
  imanTira: { wave: 'saw', freq: 110, freqEnd: 420, attack: 0.01, sustain: 0.06, decay: 0.07, volume: 0.13, lowpass: 0.4, vibrato: 0.15, vibratoSpeed: 45 },
  extintor: { wave: 'noise', freq: 3800, freqEnd: 1500, attack: 0.004, sustain: 0.07, decay: 0.14, volume: 0.2, lowpass: 0.4 },
  taper: { wave: 'square', freq: 260, freqEnd: 470, attack: 0.002, sustain: 0.02, decay: 0.07, volume: 0.15, duty: 0.4, crush: 3 },
  taperCae: { wave: 'noise', freq: 1100, freqEnd: 260, attack: 0.001, sustain: 0.06, decay: 0.2, volume: 0.32, lowpass: 0.55, vibrato: 0.3, vibratoSpeed: 26 },
  datafono: { wave: 'square', freq: 1760, freqEnd: 1760, attack: 0.001, sustain: 0.03, decay: 0.03, volume: 0.08, duty: 0.5 },
  plazo: { wave: 'square', freq: 1180, freqEnd: 880, attack: 0.001, sustain: 0.02, decay: 0.05, volume: 0.08, duty: 0.25 },
  // M14 (v3): the line unreeling; the scanner's beep (its pitch climbs with the price); the dart and its
  // sucker, off the floor and on it; the capsule out of the tube; the coin, and what the reels pay.
  tendedero: { wave: 'triangle', freq: 620, freqEnd: 260, attack: 0.002, sustain: 0.03, decay: 0.09, volume: 0.22, vibrato: 0.3, vibratoSpeed: 55 },
  lector: { wave: 'noise', freq: 5200, freqEnd: 3600, attack: 0.001, sustain: 0.01, decay: 0.03, volume: 0.1, lowpass: 0.7 },
  bip: { wave: 'square', freq: 980, freqEnd: 980, attack: 0.001, sustain: 0.035, decay: 0.02, volume: 0.07, duty: 0.5 },
  dardo: { wave: 'triangle', freq: 300, freqEnd: 780, attack: 0.001, sustain: 0.02, decay: 0.07, volume: 0.24, crush: 2 },
  dardoSuelo: { wave: 'triangle', freq: 210, freqEnd: 150, attack: 0.001, sustain: 0.01, decay: 0.04, volume: 0.14 },
  dardoCoge: { wave: 'sine', freq: 420, freqEnd: 1150, attack: 0.001, sustain: 0.01, decay: 0.06, volume: 0.22 },
  tubo: { wave: 'noise', freq: 900, freqEnd: 3600, attack: 0.006, sustain: 0.05, decay: 0.12, volume: 0.24, lowpass: 0.45 },
  tragaperras: { wave: 'square', freq: 1320, freqEnd: 1980, attack: 0.001, sustain: 0.015, decay: 0.06, volume: 0.1, duty: 0.25 },
  premio: { wave: 'square', freq: 1050, freqEnd: 2100, attack: 0.001, sustain: 0.07, decay: 0.12, volume: 0.1, duty: 0.25, vibrato: 0.12, vibratoSpeed: 40 },
  premioGordo: { wave: 'square', freq: 1400, freqEnd: 2400, attack: 0.001, sustain: 0.4, decay: 0.35, volume: 0.13, duty: 0.25, vibrato: 0.35, vibratoSpeed: 22 },
  // M14 (v4): the swatter through the air and what it fries; a clock on its way, and all of them ringing;
  // the yo-yo's string; the pointer, hardly there; the handset, and the line going dead.
  raqueta: { wave: 'noise', freq: 2600, freqEnd: 700, attack: 0.012, sustain: 0.04, decay: 0.09, volume: 0.22, lowpass: 0.5 },
  voltio: { wave: 'saw', freq: 190, freqEnd: 90, attack: 0.001, sustain: 0.05, decay: 0.12, volume: 0.22, vibrato: 0.8, vibratoSpeed: 70 },
  despertador: { wave: 'triangle', freq: 520, freqEnd: 840, attack: 0.001, sustain: 0.02, decay: 0.07, volume: 0.22 },
  tictac: { wave: 'square', freq: 2100, freqEnd: 1700, attack: 0.001, sustain: 0.006, decay: 0.015, volume: 0.08, duty: 0.25 },
  alarma: { wave: 'square', freq: 2050, freqEnd: 2050, attack: 0.001, sustain: 0.11, decay: 0.05, volume: 0.1, duty: 0.4, vibrato: 0.25, vibratoSpeed: 48 },
  yoyo: { wave: 'sine', freq: 240, freqEnd: 620, attack: 0.004, sustain: 0.06, decay: 0.12, volume: 0.26, vibrato: 0.15, vibratoSpeed: 34 },
  puntero: { wave: 'sine', freq: 2500, freqEnd: 1900, attack: 0.001, sustain: 0.015, decay: 0.03, volume: 0.09 },
  telefono: { wave: 'sine', freq: 425, freqEnd: 425, attack: 0.002, sustain: 0.05, decay: 0.03, volume: 0.24, crush: 2 },
  colgado: { wave: 'square', freq: 330, freqEnd: 110, attack: 0.001, sustain: 0.04, decay: 0.16, volume: 0.16, duty: 0.5 },
  // M14 (p5): a coin out of the pig, and the one it earns.
  hucha: { wave: 'triangle', freq: 900, freqEnd: 480, attack: 0.001, sustain: 0.015, decay: 0.06, volume: 0.22, crush: 2 },
  interes: { wave: 'sine', freq: 1650, freqEnd: 2200, attack: 0.001, sustain: 0.01, decay: 0.05, volume: 0.06 },
  rebajado: { wave: 'square', freq: 2350, freqEnd: 2300, attack: 0.001, sustain: 0.05, decay: 0.28, volume: 0.13, duty: 0.25, vibrato: 0.03, vibratoSpeed: 30 },
  vaporGolpe: { wave: 'square', freq: 150, freqEnd: 50, attack: 0.001, sustain: 0.03, decay: 0.1, volume: 0.24, duty: 0.5 },
  // Changing weapon (a holster click) and finding one (a little fanfare).
  cambiar: { wave: 'square', freq: 700, freqEnd: 420, attack: 0.001, sustain: 0.02, decay: 0.05, volume: 0.13, duty: 0.3, crush: 2 },
  arma: { wave: 'square', freq: 440, freqEnd: 1320, attack: 0.005, sustain: 0.16, decay: 0.25, volume: 0.15, duty: 0.35, vibrato: 0.05, vibratoSpeed: 14 },
  golpe: { wave: 'square', freq: 180, freqEnd: 60, attack: 0.001, sustain: 0.02, decay: 0.08, volume: 0.3, duty: 0.5, crush: 2 },
  golpeRuido: { wave: 'noise', freq: 900, freqEnd: 300, attack: 0.001, sustain: 0.01, decay: 0.06, volume: 0.25 },
  pared: { wave: 'noise', freq: 3000, freqEnd: 1500, attack: 0.001, sustain: 0.005, decay: 0.04, volume: 0.12, lowpass: 0.5 },
  rodar: { wave: 'noise', freq: 400, freqEnd: 1600, attack: 0.02, sustain: 0.08, decay: 0.16, volume: 0.22, lowpass: 0.6 },
  recargar: { wave: 'square', freq: 900, freqEnd: 1300, attack: 0.001, sustain: 0.02, decay: 0.03, volume: 0.14, duty: 0.25 },
  recargado: { wave: 'square', freq: 1300, freqEnd: 1800, attack: 0.001, sustain: 0.03, decay: 0.05, volume: 0.14, duty: 0.25 },
  // Enemy attack warning: a rising, wobbling beep, like an appliance about to do something bad.
  aviso: { wave: 'square', freq: 380, freqEnd: 1100, attack: 0.01, sustain: 0.16, decay: 0.12, volume: 0.13, duty: 0.4, vibrato: 0.06, vibratoSpeed: 18 },
  // Aspirador Desahuciado: motor revving up for the charge, skid, crash into the wall, bump.
  motor: { wave: 'saw', freq: 90, freqEnd: 260, attack: 0.02, sustain: 0.3, decay: 0.2, volume: 0.16, vibrato: 0.08, vibratoSpeed: 30, lowpass: 0.4 },
  derrape: { wave: 'noise', freq: 2200, freqEnd: 900, attack: 0.01, sustain: 0.18, decay: 0.15, volume: 0.14, lowpass: 0.3 },
  choque: { wave: 'square', freq: 140, freqEnd: 45, attack: 0.001, sustain: 0.05, decay: 0.2, volume: 0.3, duty: 0.5, crush: 3 },
  empujon: { wave: 'square', freq: 260, freqEnd: 90, attack: 0.001, sustain: 0.02, decay: 0.1, volume: 0.24, duty: 0.35 },
  // Bombilla de Bajo Consumo switching on (fluorescent buzz) and its moth diving (wing flutter).
  encender: { wave: 'saw', freq: 100, freqEnd: 125, attack: 0.01, sustain: 0.28, decay: 0.12, volume: 0.13, vibrato: 0.3, vibratoSpeed: 50, lowpass: 0.3 },
  aleteo: { wave: 'noise', freq: 1400, freqEnd: 700, attack: 0.005, sustain: 0.08, decay: 0.1, volume: 0.16, lowpass: 0.4, vibrato: 0.5, vibratoSpeed: 40 },
  // Coming apart: a crunch of plastic and metal, then the bits rattling down.
  desmontar: { wave: 'noise', freq: 1800, freqEnd: 160, attack: 0.001, sustain: 0.06, decay: 0.32, volume: 0.34, lowpass: 0.45, crush: 3 },
  // A coupon picked up: a short, bright till «ding».
  cupon: { wave: 'square', freq: 1350, freqEnd: 2100, attack: 0.001, sustain: 0.03, decay: 0.08, volume: 0.12, duty: 0.25 },
  reponer: { wave: 'square', freq: 520, freqEnd: 260, attack: 0.01, sustain: 0.12, decay: 0.15, volume: 0.12, duty: 0.4, vibrato: 0.04, vibratoSpeed: 9 },
  // The toaster gets hurt: a short electric crackle that drops.
  dolor: { wave: 'square', freq: 700, freqEnd: 120, attack: 0.001, sustain: 0.05, decay: 0.18, volume: 0.3, duty: 0.3, crush: 4, vibrato: 0.2, vibratoSpeed: 45 },
  // Down for good: the motor winding down.
  baja: { wave: 'saw', freq: 320, freqEnd: 35, attack: 0.005, sustain: 0.25, decay: 0.7, volume: 0.3, lowpass: 0.35, vibrato: 0.1, vibratoSpeed: 12 },
  // Hand mixer: the whirr of its lunge, and the jammed slider going into TURBO.
  batir: { wave: 'saw', freq: 220, freqEnd: 420, attack: 0.005, sustain: 0.16, decay: 0.1, volume: 0.16, vibrato: 0.25, vibratoSpeed: 60, lowpass: 0.45 },
  turbo: { wave: 'square', freq: 300, freqEnd: 1500, attack: 0.01, sustain: 0.25, decay: 0.15, volume: 0.17, duty: 0.3, vibrato: 0.15, vibratoSpeed: 35 },
  // Remote control: an old TV switching off (a high whine dropping to nothing) and back on (a click
  // and a burst of static).
  apagar: { wave: 'square', freq: 1600, freqEnd: 90, attack: 0.001, sustain: 0.05, decay: 0.16, volume: 0.13, duty: 0.2, lowpass: 0.6 },
  zapear: { wave: 'noise', freq: 2400, freqEnd: 1200, attack: 0.001, sustain: 0.05, decay: 0.12, volume: 0.17, crush: 2 },
  // The toaster comes apart: the slices pop out, the spring goes «boing», the report is stamped.
  saltar: { wave: 'square', freq: 260, freqEnd: 980, attack: 0.001, sustain: 0.03, decay: 0.09, volume: 0.22, duty: 0.4, crush: 2 },
  muelle: { wave: 'triangle', freq: 330, freqEnd: 520, attack: 0.002, sustain: 0.2, decay: 0.35, volume: 0.28, vibrato: 0.35, vibratoSpeed: 22 },
  sello: { wave: 'noise', freq: 600, freqEnd: 120, attack: 0.001, sustain: 0.03, decay: 0.16, volume: 0.32, lowpass: 0.25, crush: 2 },
  // Shutters: a metal roller door slamming down, and rattling back up when the room is clear.
  persiana: { wave: 'noise', freq: 900, freqEnd: 90, attack: 0.002, sustain: 0.12, decay: 0.3, volume: 0.3, lowpass: 0.3, crush: 3, vibrato: 0.3, vibratoSpeed: 30 },
  desbloquear: { wave: 'square', freq: 330, freqEnd: 990, attack: 0.005, sustain: 0.18, decay: 0.2, volume: 0.13, duty: 0.35, vibrato: 0.08, vibratoSpeed: 16 },
  // A ticket dispenser calling a turn: one note of the chime of every waiting room (played twice, the second a fourth down).
  // A reception phone ringing: the old electric bell, its hammer rattling (one ring of three).
  timbre: { wave: 'square', freq: 1150, freqEnd: 1120, attack: 0.003, sustain: 0.2, decay: 0.08, volume: 0.1, duty: 0.4, vibrato: 0.14, vibratoSpeed: 24, lowpass: 0.3 },
  // Being put through to someone else: the click of the line and the two pips of the transfer.
  transferir: { wave: 'square', freq: 1320, freqEnd: 660, attack: 0.002, sustain: 0.06, decay: 0.08, volume: 0.12, duty: 0.3 },
  // A forklift backing up: the flat, insistent reversing beep.
  pitido: { wave: 'square', freq: 1040, freqEnd: 1040, attack: 0.002, sustain: 0.11, decay: 0.03, volume: 0.09, duty: 0.5, lowpass: 0.5 },
  // A virtual assistant typing: one click of a touch screen (played three times).
  teclear: { wave: 'square', freq: 1800, freqEnd: 1700, attack: 0.001, sustain: 0.012, decay: 0.03, volume: 0.07, duty: 0.2 },
  // A retractable queue tape let go: the whir of it reeling back in and the clack of the hook.
  cinta: { wave: 'noise', freq: 2400, freqEnd: 300, attack: 0.002, sustain: 0.07, decay: 0.12, volume: 0.22, lowpass: 0.5, crush: 2, vibrato: 0.4, vibratoSpeed: 45 },
  turno: { wave: 'triangle', freq: 880, freqEnd: 874, attack: 0.004, sustain: 0.22, decay: 0.35, volume: 0.17, vibrato: 0.02, vibratoSpeed: 6 },
  // Walking through a door into the next room: a quick draught.
  puerta: { wave: 'noise', freq: 500, freqEnd: 1700, attack: 0.02, sustain: 0.04, decay: 0.14, volume: 0.13, lowpass: 0.65 },
  vacio: { wave: 'square', freq: 220, freqEnd: 200, attack: 0.001, sustain: 0.015, decay: 0.02, volume: 0.15, duty: 0.15 },
  // A boss's name card slams in: a low, wobbling compressor groan.
  jefe: { wave: 'saw', freq: 120, freqEnd: 48, attack: 0.01, sustain: 0.45, decay: 0.8, volume: 0.26, vibrato: 0.12, vibratoSpeed: 7, lowpass: 0.28, crush: 2 },
  // Its motto: the fridge's hum as the door seals.
  zumbido: { wave: 'square', freq: 60, freqEnd: 62, attack: 0.05, sustain: 0.5, decay: 0.4, volume: 0.1, duty: 0.3, lowpass: 0.2, vibrato: 0.05, vibratoSpeed: 50 },
  // La Nevera Suprema's dispenser loading ice (a rattle), a ball of frost thrown (a whoosh) and
  // landing (a crack of ice).
  cubitos: { wave: 'noise', freq: 3200, freqEnd: 2200, attack: 0.002, sustain: 0.18, decay: 0.12, volume: 0.13, crush: 3, vibrato: 0.6, vibratoSpeed: 28 },
  lanzar: { wave: 'noise', freq: 700, freqEnd: 2000, attack: 0.03, sustain: 0.06, decay: 0.12, volume: 0.12, lowpass: 0.55 },
  escarcha: { wave: 'square', freq: 2400, freqEnd: 600, attack: 0.001, sustain: 0.02, decay: 0.16, volume: 0.15, duty: 0.2, crush: 3 },
  // Its second phase: the door swinging open (a long rusty creak), an expired product landing (a
  // wet splat) and a loyalty card shot down (a snip).
  portazo: { wave: 'saw', freq: 180, freqEnd: 310, attack: 0.04, sustain: 0.35, decay: 0.25, volume: 0.16, vibrato: 0.3, vibratoSpeed: 19, lowpass: 0.4, crush: 2 },
  chof: { wave: 'noise', freq: 420, freqEnd: 90, attack: 0.002, sustain: 0.04, decay: 0.18, volume: 0.22, lowpass: 0.3 },
  // Every enemy bullet on screen vanishes at once (a boss changes phase or falls): a bright sweep.
  barrido: { wave: 'square', freq: 600, freqEnd: 2400, attack: 0.01, sustain: 0.12, decay: 0.25, volume: 0.12, duty: 0.25, vibrato: 0.1, vibratoSpeed: 24 },
  // A bullet bouncing off a boss that cannot be hurt right now.
  clinc: { wave: 'square', freq: 2600, freqEnd: 2100, attack: 0.001, sustain: 0.01, decay: 0.06, volume: 0.1, duty: 0.15 },
  // A boss coming apart: short blasts all over it, then the whole thing collapsing.
  estallido: { wave: 'noise', freq: 1200, freqEnd: 80, attack: 0.001, sustain: 0.04, decay: 0.22, volume: 0.3, lowpass: 0.35, crush: 4 },
  derrumbe: { wave: 'noise', freq: 700, freqEnd: 40, attack: 0.005, sustain: 0.35, decay: 1.1, volume: 0.34, lowpass: 0.25, crush: 3, vibrato: 0.2, vibratoSpeed: 9 },
  // The goods lift: a low motor whine that rises (or falls, detuned) with a rattle.
  ascensor: { wave: 'saw', freq: 70, freqEnd: 140, attack: 0.05, sustain: 0.7, decay: 0.4, volume: 0.15, vibrato: 0.15, vibratoSpeed: 26, lowpass: 0.3, crush: 2 },
  // A spare heart picked up: two quick rising notes.
  curar: { wave: 'square', freq: 660, freqEnd: 1320, attack: 0.005, sustain: 0.08, decay: 0.18, volume: 0.14, duty: 0.4, vibrato: 0.04, vibratoSpeed: 12 },
  tarjeta: { wave: 'square', freq: 1800, freqEnd: 2600, attack: 0.001, sustain: 0.015, decay: 0.05, volume: 0.12, duty: 0.25 },
  // Active items: using one (a rising zap), one without batteries (a flat buzz), a battery in (a blip)
  // and the hold music (a wobbly, cheap tone).
  activar: { wave: 'square', freq: 300, freqEnd: 1500, attack: 0.002, sustain: 0.12, decay: 0.2, volume: 0.15, duty: 0.4, vibrato: 0.06, vibratoSpeed: 20 },
  sinCarga: { wave: 'square', freq: 110, freqEnd: 100, attack: 0.002, sustain: 0.1, decay: 0.05, volume: 0.13, duty: 0.5, crush: 3 },
  pila: { wave: 'square', freq: 900, freqEnd: 1400, attack: 0.001, sustain: 0.03, decay: 0.08, volume: 0.12, duty: 0.3 },
  // The shop till: the scanner beep of a sale, and its two flat notes of «no».
  escaner: { wave: 'square', freq: 1900, freqEnd: 1900, attack: 0.001, sustain: 0.07, decay: 0.04, volume: 0.12, duty: 0.4 },
  cajaError: { wave: 'square', freq: 340, freqEnd: 250, attack: 0.002, sustain: 0.16, decay: 0.12, volume: 0.13, duty: 0.5, crush: 2 },
  // A printer jamming: paper grinding in the rollers.
  atasco: { wave: 'noise', freq: 520, freqEnd: 260, attack: 0.01, sustain: 0.35, decay: 0.2, volume: 0.2, lowpass: 0.4, crush: 4, vibrato: 0.5, vibratoSpeed: 22 },
  // A webcam: the beep of REC coming on, and the shutter of the photo it shares.
  grabar: { wave: 'square', freq: 1480, freqEnd: 1480, attack: 0.001, sustain: 0.05, decay: 0.05, volume: 0.1, duty: 0.5 },
  obturador: { wave: 'noise', freq: 2600, freqEnd: 900, attack: 0.001, sustain: 0.012, decay: 0.08, volume: 0.24, lowpass: 0.5, crush: 2 },
  // The smart speaker: the blip of each mark of its ring, and the courteous chime before it answers.
  oido: { wave: 'sine', freq: 620, freqEnd: 760, attack: 0.002, sustain: 0.03, decay: 0.07, volume: 0.13 },
  asistente: { wave: 'sine', freq: 520, freqEnd: 1040, attack: 0.01, sustain: 0.22, decay: 0.3, volume: 0.2, vibrato: 0.05, vibratoSpeed: 9 },
  // A wind-up robot: the key ratcheting as it winds itself up, the spring running down, and the
  // tin clank of a bounce.
  cuerda: { wave: 'square', freq: 1100, freqEnd: 1500, attack: 0.001, sustain: 0.4, decay: 0.08, volume: 0.1, duty: 0.2, crush: 3, vibrato: 0.6, vibratoSpeed: 32 },
  agotado: { wave: 'saw', freq: 520, freqEnd: 70, attack: 0.005, sustain: 0.3, decay: 0.3, volume: 0.13, lowpass: 0.45, vibrato: 0.35, vibratoSpeed: 11 },
  // The shredder: blades grinding paper (a bullet swallowed, or winding up to lunge), and the
  // flurry of strips it spits back.
  triturar: { wave: 'noise', freq: 600, freqEnd: 380, attack: 0.002, sustain: 0.12, decay: 0.08, volume: 0.2, lowpass: 0.4, vibrato: 0.5, vibratoSpeed: 40 },
  escupir: { wave: 'noise', freq: 3000, freqEnd: 1200, attack: 0.004, sustain: 0.05, decay: 0.16, volume: 0.24, lowpass: 0.6 },
  // The photocopier: the lamp humming across the glass, and the copy sliding out of the tray.
  escanear: { wave: 'triangle', freq: 220, freqEnd: 330, attack: 0.05, sustain: 0.8, decay: 0.15, volume: 0.1, vibrato: 0.08, vibratoSpeed: 50 },
  copia: { wave: 'noise', freq: 1800, freqEnd: 700, attack: 0.01, sustain: 0.2, decay: 0.1, volume: 0.18, lowpass: 0.5, crush: 2 },
  // The air conditioner about to blow: a rising hiss of cold air.
  soplar: { wave: 'noise', freq: 900, freqEnd: 2400, attack: 0.15, sustain: 0.25, decay: 0.2, volume: 0.14, lowpass: 0.5 },
  // The DENEGADO stamp: a heavy rubber thud on the floor, and the buzzer of a roll denied on its ink.
  estampar: { wave: 'noise', freq: 180, freqEnd: 60, attack: 0.001, sustain: 0.05, decay: 0.2, volume: 0.32, lowpass: 0.25 },
  denegado: { wave: 'square', freq: 140, freqEnd: 120, attack: 0.002, sustain: 0.16, decay: 0.06, volume: 0.13, duty: 0.4, crush: 2 },
  chapa: { wave: 'square', freq: 820, freqEnd: 430, attack: 0.001, sustain: 0.02, decay: 0.09, volume: 0.15, duty: 0.3, crush: 3 },
  // El Muñeco de Moda (M10 5b): the pricing gun stamping a new tag (a dry double clack)...
  rebaja: { wave: 'square', freq: 1500, freqEnd: 380, attack: 0.001, sustain: 0.025, decay: 0.07, volume: 0.17, duty: 0.25, crush: 3 },
  // ...and off down the catwalk: a camera flash charging up, the whine climbing.
  pasarela: { wave: 'triangle', freq: 900, freqEnd: 3400, attack: 0.02, sustain: 0.32, decay: 0.12, volume: 0.12, vibrato: 0.04, vibratoSpeed: 30 },
  // The Muñeco breaks out of its box: cardboard tearing (M10 5c)...
  carton: { wave: 'noise', freq: 1800, freqEnd: 300, attack: 0.002, sustain: 0.18, decay: 0.25, volume: 0.3, lowpass: 0.5, crush: 2, vibrato: 0.35, vibratoSpeed: 38 },
  // ...and the sale stickers peeling off as it spins: a quick rising rip.
  pegatina: { wave: 'noise', freq: 600, freqEnd: 2600, attack: 0.004, sustain: 0.09, decay: 0.08, volume: 0.16, lowpass: 0.7, vibrato: 0.2, vibratoSpeed: 50 },
  // El Director de Recursos Inhumanos (M10 planta 4 5b): one dry clap...
  palmada: { wave: 'noise', freq: 2600, freqEnd: 1200, attack: 0.001, sustain: 0.012, decay: 0.08, volume: 0.3, lowpass: 0.8 },
  // ...the frosted glass sliding along its rail, a long low hiss...
  deslizar: { wave: 'noise', freq: 320, freqEnd: 520, attack: 0.08, sustain: 1.2, decay: 0.3, volume: 0.13, lowpass: 0.3, vibrato: 0.08, vibratoSpeed: 9 },
  // ...and a dismissal letter slapping open on the carpet.
  carta: { wave: 'noise', freq: 1400, freqEnd: 500, attack: 0.002, sustain: 0.04, decay: 0.1, volume: 0.2, lowpass: 0.6, crush: 2 },
  // M14 (v5b): the second-hand airbag goes off, and the rubber stamp with its envelope going back.
  airbag: { wave: 'noise', freq: 2200, freqEnd: 90, attack: 0.001, sustain: 0.06, decay: 0.42, volume: 0.34, lowpass: 0.45 },
  rehusado: { wave: 'noise', freq: 420, freqEnd: 1500, attack: 0.002, sustain: 0.05, decay: 0.22, volume: 0.24, lowpass: 0.45, crush: 2 },
  // M14 (v6): a parcel let go of from the air, the fault light coming on, and rubber feet on a tiled floor.
  paquete: { wave: 'triangle', freq: 620, freqEnd: 240, attack: 0.002, sustain: 0.03, decay: 0.12, volume: 0.22, lowpass: 0.6 },
  averia: { wave: 'square', freq: 740, freqEnd: 730, attack: 0.002, sustain: 0.16, decay: 0.12, volume: 0.12, duty: 0.3, vibrato: 0.12, vibratoSpeed: 12 },
  ventosa: { wave: 'triangle', freq: 190, freqEnd: 110, attack: 0.001, sustain: 0.02, decay: 0.08, volume: 0.3, crush: 2 },
  espera: { wave: 'triangle', freq: 523, freqEnd: 392, attack: 0.05, sustain: 1.2, decay: 0.6, volume: 0.16, vibrato: 0.03, vibratoSpeed: 5 },
  // The Centralita's voice menu (M11 5b): one tone of a phone keypad, played for each zone that
  // lights up and for the option she says.
  pulsar: { wave: 'square', freq: 1209, freqEnd: 1209, attack: 0.002, sustain: 0.09, decay: 0.04, volume: 0.1, duty: 0.5, lowpass: 0.5 },
  // The rain on the wrong zones: static on the line, all at once.
  chaparron: { wave: 'noise', freq: 2200, freqEnd: 500, attack: 0.004, sustain: 0.22, decay: 0.25, volume: 0.22, lowpass: 0.55, crush: 3 },
  // Phase 3 (M11 5c): the line gone dead, the busy tone (425 Hz, played three times while she is
  // quiet)...
  comunicando: { wave: 'square', freq: 425, freqEnd: 425, attack: 0.004, sustain: 0.16, decay: 0.03, volume: 0.1, duty: 0.5, lowpass: 0.35 },
  // ...and the cords whipping round: a low swish.
  latigo: { wave: 'noise', freq: 300, freqEnd: 1300, attack: 0.03, sustain: 0.18, decay: 0.2, volume: 0.15, lowpass: 0.4, vibrato: 0.1, vibratoSpeed: 14 },
};
