// Plays the synthesised effects and the music with the Web Audio API. The sounds are synthesised
// in the background from the start, a bit at a time (an AudioBuffer needs no AudioContext); the
// context itself is created after the first input (browsers block audio until then), and by
// then there is usually nothing left to synthesise, so the first click does not stall the game.
import { SFX, synth } from '../audio/synth.ts';
import { renderLayer } from '../audio/music.ts';
import { SONGS } from '../audio/songs.ts';

/** Sample rate the sounds are synthesised at (any context plays them, resampled if it must). */
const PREPARE_RATE = 44100;
/** The songs', lower: they are long, and there is nothing up there to miss. */
const SONG_RATE = 32000;
/** Songs kept made at once: the counter's, a floor's three, the one before, and the two jingles. */
const SONGS_KEPT = 7;
/** Seconds the fight layer takes to come in and to go. */
const FIGHT_IN = 0.35;
const FIGHT_OUT = 2.2;

export class Sound {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private master: GainNode | null = null;
  volume = 0.7;
  /** Music: its own volume (0 to 1), the song that should be playing and the one that is. */
  musicVolume = 0.6;
  private musicGain: GainNode | null = null;
  /** Songs already made, a buffer for each layer, the least recently asked for first. */
  private songs = new Map<string, { calm: AudioBuffer; fight: AudioBuffer | null }>();
  /** Songs to make, the most urgent first, and the one being made. */
  private queue: string[] = [];
  private making: { name: string; steps: Generator<void, void> } | null = null;
  private busy = false;
  private wanted: string | null = null;
  private fade = 0.6;
  private playing: { name: string; srcs: AudioBufferSourceNode[]; gain: GainNode; fight: GainNode; since: number; length: number } | null = null;
  /** How much of the fight layer is heard, 0 to 1. */
  private fightLevel = 0;
  /** Where each song was left, in seconds, to carry on from there. */
  private left = new Map<string, number>();
  /** A jingle is playing until this moment of the context's clock: the song waits for it. */
  private jingleUntil = 0;
  private ducked = false;

  constructor() {
    this.prepare();
  }

  /**
   * Synthesises every effect into buffers at PREPARE_RATE, one per idle slot, before anyone has
   * clicked (the context resamples them when it plays them). The songs go by their own line: see prepareSongs.
   */
  private prepare(): void {
    if (typeof AudioBuffer === 'undefined' || typeof setTimeout === 'undefined') return;
    const jobs: (() => void)[] = Object.keys(SFX).map((name) => () => void this.effectBuffer(name, PREPARE_RATE));
    const next = (): void => {
      const job = jobs.shift();
      if (!job) return;
      job();
      setTimeout(next, 30);
    };
    setTimeout(next, 200);
  }

  /** The buffer of effect `name`, synthesised now if it was not ready. */
  private effectBuffer(name: string, rate: number): AudioBuffer | null {
    const known = this.buffers.get(name);
    if (known) return known;
    const p = SFX[name];
    if (!p) return null;
    const data = synth(p, rate, name);
    const buf = new AudioBuffer({ length: data.length, sampleRate: rate, numberOfChannels: 1 });
    buf.getChannelData(0).set(data);
    this.buffers.set(name, buf);
    return buf;
  }

  /** Makes these songs ready in the background, the first one first (what is about to be needed). */
  prepareSongs(names: readonly string[]): void {
    for (const name of names) this.touch(name);
    const missing = names.filter((n) => SONGS[n] && !this.songs.has(n) && this.making?.name !== n);
    this.queue = [...missing, ...this.queue.filter((n) => !missing.includes(n))].slice(0, SONGS_KEPT);
    this.makeSongs();
  }

  /** Song `name` is wanted again: it goes to the back of the line to be forgotten. */
  private touch(name: string): void {
    const s = this.songs.get(name);
    if (!s) return;
    this.songs.delete(name);
    this.songs.set(name, s);
  }

  /** Makes the queued songs a bit at a time, a few milliseconds per slot, so no frame is dropped. */
  private makeSongs(): void {
    if (this.busy || typeof AudioBuffer === 'undefined' || typeof setTimeout === 'undefined') return;
    this.busy = true;
    const slot = (): void => {
      if (!this.making) {
        const name = this.queue.shift();
        if (!name) {
          this.busy = false;
          return;
        }
        if (!this.songs.has(name)) this.making = { name, steps: this.make(name) };
      }
      const until = performance.now() + 4;
      while (this.making && performance.now() < until) if (this.making.steps.next().done) this.making = null;
      setTimeout(slot, 12);
    };
    setTimeout(slot, 12);
  }

  private *make(name: string): Generator<void, void> {
    const def = SONGS[name]!;
    const layers: (AudioBuffer | null)[] = [];
    for (const layer of ['calm', 'fight'] as const) {
      if (layer === 'fight' && !def.fight) {
        layers.push(null);
        continue;
      }
      const data = yield* renderLayer(def, layer, SONG_RATE);
      const buf = new AudioBuffer({ length: data.length, sampleRate: SONG_RATE, numberOfChannels: 1 });
      buf.getChannelData(0).set(data);
      layers.push(buf);
      yield;
    }
    this.songs.set(name, { calm: layers[0]!, fight: layers[1] ?? null });
    for (const old of this.songs.keys()) {
      if (this.songs.size <= SONGS_KEPT) break;
      if (old !== this.playing?.name && old !== this.wanted) this.songs.delete(old);
    }
    // Somebody was waiting for it.
    if (this.wanted === name) this.startWanted();
  }

  setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.applyMusicGain(0.05);
  }

  private applyMusicGain(ramp: number): void {
    const g = this.musicGain;
    if (!g || !this.ctx) return;
    const to = this.musicVolume * 0.55 * (this.ducked ? 0.35 : 1);
    g.gain.cancelScheduledValues(this.ctx.currentTime);
    g.gain.setValueAtTime(g.gain.value, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(to, this.ctx.currentTime + ramp);
  }

  /** Quieter while the game is paused. */
  duckMusic(on: boolean): void {
    this.ducked = on;
    this.applyMusicGain(0.25);
  }

  /**
   * Plays song `name` in a loop (src/audio/songs.ts), fading out the one before; the same song
   * again carries on where it is, and one left before, where it was left. Null fades the music
   * out. Before the first input it waits, and so it does if the song is not made yet.
   */
  playMusic(name: string | null, fade = 0.6): void {
    this.wanted = name;
    this.fade = fade;
    if (name && !this.songs.has(name)) this.prepareSongs([name]);
    this.startWanted();
  }

  /** How much of the fight layer is heard (0 to 1): it comes in at once and goes away slowly. */
  setFight(level: number): void {
    if (level === this.fightLevel) return;
    const up = level > this.fightLevel;
    this.fightLevel = level;
    if (this.playing && this.ctx) this.ramp(this.playing.fight, level, up ? FIGHT_IN : FIGHT_OUT);
  }

  /**
   * Plays a jingle once over silence: the song that was on fades out, and the one wanted comes
   * back when it is over. Nothing if it is not made yet (a jingle late is worse than none).
   */
  jingle(name: string): void {
    const ctx = this.ctx;
    const song = this.songs.get(name);
    if (!ctx || !song || !this.musicGain || ctx.state !== 'running') return;
    this.stopPlaying(0.25);
    const src = ctx.createBufferSource();
    src.buffer = song.calm;
    src.connect(this.musicGain);
    src.start();
    this.jingleUntil = ctx.currentTime + song.calm.duration;
    setTimeout(() => this.startWanted(), song.calm.duration * 1000 + 60);
  }

  private ramp(g: GainNode, to: number, secs: number): void {
    const now = this.ctx!.currentTime;
    const from = g.gain.value;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(from, now);
    g.gain.linearRampToValueAtTime(to, now + secs);
  }

  private stopPlaying(fade: number): void {
    const old = this.playing;
    if (!old || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.left.set(old.name, (now - old.since) % old.length);
    this.ramp(old.gain, 0, fade);
    for (const s of old.srcs) s.stop(now + fade + 0.05);
    this.playing = null;
  }

  /** Puts on the song wanted, if it can be. */
  private startWanted(): void {
    const ctx = this.ctx;
    const name = this.wanted;
    if (!ctx || !this.musicGain || this.playing?.name === name) return;
    this.stopPlaying(this.fade);
    const song = name ? this.songs.get(name) : undefined;
    // (During a jingle it waits: its timer comes back here.)
    if (!name || !song || ctx.currentTime < this.jingleUntil) return;
    this.touch(name);
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const fight = ctx.createGain();
    gain.gain.value = 0;
    this.ramp(gain, 1, Math.min(this.fade, 0.4));
    fight.gain.value = this.fightLevel;
    fight.connect(gain).connect(this.musicGain);
    const from = this.left.get(name) ?? 0;
    const srcs: AudioBufferSourceNode[] = [];
    for (const [buffer, out] of [[song.calm, gain], [song.fight, fight]] as const) {
      if (!buffer) continue;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(out);
      src.start(now, from);
      srcs.push(src);
    }
    this.playing = { name, srcs, gain, fight, since: now - from, length: song.calm.duration };
  }

  /** Changes the effects volume (0 to 1) at once, sounds already playing included. */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume * 0.55;
    this.musicGain.connect(this.ctx.destination);
    // (The effects were synthesised in the background; any still missing, now.)
    for (const name of Object.keys(SFX)) this.effectBuffer(name, PREPARE_RATE);
    // The song asked for before the first input starts now.
    this.startWanted();
  }

  play(name: string, opts: { volume?: number; detune?: number } = {}): void {
    const ctx = this.ctx;
    const buf = this.buffers.get(name);
    if (!ctx || !buf || !this.master || ctx.state !== 'running') return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.detune.value = opts.detune ?? 0;
    const g = ctx.createGain();
    g.gain.value = opts.volume ?? 1;
    src.connect(g).connect(this.master);
    src.start();
  }
}
