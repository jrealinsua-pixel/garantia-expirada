// What puts the music on: it looks at the world every frame and asks for the song of the moment
// (musicFor, src/audio/songs.ts) and how much of its fight layer is heard. What it asks for does
// not change most of the time, and Sound ignores being asked for the same thing twice.
import { musicFor, songsOfLevel, type MusicScene } from '../audio/songs.ts';
import { SERVICE_LEVEL, type World } from '../sim/world.ts';
import type { Sound } from './audio.ts';

/** What the music needs to know about the world. */
export function sceneOf(w: World): MusicScene {
  const bosses = w.enemies.filter((en) => en.def.boss);
  const up = bosses.filter((en) => en.state !== 'dying');
  const scene: MusicScene = {
    level: w.level,
    kind: w.room.kind,
    over: w.over || w.won,
    // Those who wait for you to come near are no fight yet.
    enemies: w.enemies.filter((en) => en.state !== 'gone' && en.state !== 'dying' && en.state !== 'lurk').length,
  };
  if (up.length) {
    scene.boss = {
      life: up.reduce((sum, en) => sum + Math.max(0, 1 - en.damageTaken / en.def.hp), 0) / up.length,
      phase: Math.max(...up.map((en) => en.phase)),
    };
  } else if (bosses.length) scene.bossDown = true;
  return scene;
}

export class Banda {
  private readonly snd: Sound;
  /** The boss of the room is coming apart: when there is nothing left of it, the jingle. */
  private falling = false;
  private hushed = false;
  private song: string | null | undefined;

  constructor(snd: Sound, w: World) {
    this.snd = snd;
    snd.prepareSongs(w.room.kind === 'hub' ? ['mostrador', ...songsOfLevel(1)] : [...songsOfLevel(w.level), 'baja', 'superada']);
    this.follow(w);
  }

  follow(w: World): void {
    if (this.hushed) return;
    const scene = sceneOf(w);
    const { song, fight } = musicFor(scene);
    if (scene.bossDown) this.falling = true;
    else if (this.falling) {
      this.falling = false;
      // (Nobody plays jingles in the Servicio Técnico.)
      if (!w.over && w.level < SERVICE_LEVEL) {
        this.snd.jingle('superada');
        if (!w.won) this.snd.prepareSongs(songsOfLevel(w.level + 1));
      }
    }
    this.snd.setFight(fight);
    if (song === this.song) return;
    this.song = song;
    this.snd.playMusic(song, song ? 0.6 : 1.5);
  }

  /** Silence, whatever happens from now on in this room. */
  hush(fade: number): void {
    this.hushed = true;
    this.snd.playMusic(null, fade);
  }
}
