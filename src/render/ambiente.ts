// M14c (a12): puts the light of src/art/luz.ts on the screen: the gloom away from the lamps, the
// light of the tubes on the back wall, what the bullets, the gun and the blasts shed on the floor,
// the specks in the air and the vignette. Only drawing: nothing here touches the simulation.
import { Canvas } from '../art/canvas.ts';
import { beamCanvas, bulletLight, crowdDim, floorLight, gloomCanvas, glowCanvas, hex, tubeLevel, vignetteCanvas, type FloorLight, type RGB } from '../art/luz.ts';
import type { Rng } from '../sim/rng.ts';
import type { World } from '../sim/world.ts';
import { settings } from './settings.ts';
import { addCanvasTexture } from './textures.ts';

/** Over the painted room and what is stuck to its floor; under shadows and everyone. */
const GLOOM_DEPTH = -99990;
const BEAM_DEPTH = -99980;
const FLOOR_LIGHT_DEPTH = -49900;
/** The specks float over everyone, under the screen's own things. */
const MOTE_DEPTH = 84000;
const VIGNETTE_DEPTH = 90000;

const BEAM = { top: 44, bottom: 112, y: 10 };
const BEAM_ALPHA = 0.2;
const BULLET_GLOW = { rx: 13, ry: 11, enemy: 0.3, mine: 0.16 };

interface Flash {
  s: Phaser.GameObjects.Image;
  t: number;
  life: number;
  alpha: number;
}

interface Mote {
  s: Phaser.GameObjects.Image;
  x: number;
  y: number;
  phase: number;
  /** Nearer specks go a little faster and shine a little more. */
  near: number;
}

export interface AmbienceRoom {
  w: number;
  h: number;
  /** Top of the floor (the height of the back wall). */
  top: number;
  lamps: ReadonlyArray<{ x: number; y: number }>;
  /** Where the light falls on the floor: under the lamps, except in the treasure room (its middle). */
  pools: ReadonlyArray<{ x: number; y: number }>;
  level: number;
  hub: boolean;
}

/** A texture made once per game. */
function once(scene: Phaser.Scene, key: string, make: () => Parameters<typeof addCanvasTexture>[2]): string {
  if (!scene.textures.exists(key)) addCanvasTexture(scene, key, make());
  return key;
}

export class Ambience {
  readonly light: FloorLight;
  private scene: Phaser.Scene;
  private room: AmbienceRoom;
  private tubes: Phaser.GameObjects.Image[] = [];
  private faultyTube: number;
  private glows: Phaser.GameObjects.Image[] = [];
  private flashes: Flash[] = [];
  private motes: Mote[] = [];
  private glowKey: string;
  private flashKey: string;
  private view: { w: number; h: number };

  constructor(scene: Phaser.Scene, room: AmbienceRoom, fx: Rng, view: { w: number; h: number }) {
    this.scene = scene;
    this.room = room;
    this.view = view;
    const light = (this.light = floorLight(room.level, room.hub));
    addCanvasTexture(scene, 'penumbra', gloomCanvas({ ...room, lamps: room.pools }, light));
    scene.add.image(0, 0, 'penumbra').setOrigin(0, 0).setDepth(GLOOM_DEPTH);
    const beam = once(scene, 'luz-tubo', () => beamCanvas(BEAM.top, BEAM.bottom, room.top - BEAM.y));
    for (const l of room.lamps) {
      this.tubes.push(scene.add.image(l.x, BEAM.y, beam).setOrigin(0.5, 0).setDepth(BEAM_DEPTH).setTint(hex(light.lamp)).setBlendMode(Phaser.BlendModes.ADD).setAlpha(BEAM_ALPHA));
    }
    this.faultyTube = light.faulty && room.lamps.length > 0 ? fx.int(0, room.lamps.length - 1) : -1;
    this.glowKey = once(scene, 'luz-bala', () => glowCanvas(BULLET_GLOW.rx, BULLET_GLOW.ry));
    this.flashKey = once(scene, 'luz-golpe', () => glowCanvas(64, 48, 4));
    const mote = once(scene, 'mota', () => new Canvas(1, 1, [255, 255, 255, 255]));
    for (let i = 0; i < light.motes.count; i++) {
      const s = scene.add.image(0, 0, mote).setDepth(MOTE_DEPTH).setTint(hex(fx.pick([...light.motes.colors])));
      this.motes.push({ s, x: fx.range(0, view.w), y: fx.range(0, view.h), phase: fx.range(0, Math.PI * 2), near: fx.range(0.6, 1.3) });
    }
    const key = `vineta-${room.hub ? 0 : room.level}`;
    scene.add.image(0, 0, once(scene, key, () => vignetteCanvas(view.w, view.h, light.shade))).setOrigin(0, 0).setScrollFactor(0).setDepth(VIGNETTE_DEPTH);
  }

  /** Something lights up the floor for a moment: a shot, a blast. `rx` is how far it reaches. */
  flash(x: number, y: number, rx: number, color: RGB, alpha: number, life: number): void {
    // With «Destellos suaves», half the light.
    const k = settings().flashes ? 1 : 0.5;
    const s = this.scene.add.image(Math.round(x), Math.round(y), this.flashKey).setDepth(FLOOR_LIGHT_DEPTH).setBlendMode(Phaser.BlendModes.ADD).setTint(hex(color)).setScale(rx / 64);
    this.flashes.push({ s: s.setAlpha(alpha * k), t: 0, life, alpha: alpha * k });
  }

  update(dt: number, now: number, w: World): void {
    const t = now / 1000;
    this.tubes.forEach((s, i) => s.setAlpha(BEAM_ALPHA * tubeLevel(t, i, i === this.faultyTube && settings().flashes)));
    this.flashes = this.flashes.filter((f) => {
      f.t += dt;
      if (f.t >= f.life) {
        f.s.destroy();
        return false;
      }
      // In steps, like everything else.
      f.s.setAlpha((f.alpha * Math.ceil((1 - f.t / f.life) * 4)) / 4);
      return true;
    });
    this.lightBullets(w);
    this.drift(dt, t);
  }

  private lightBullets(w: World): void {
    let n = 0;
    const dim = crowdDim(w.bullets.length);
    for (const b of w.bullets) {
      if (b.stuck) continue;
      const s = (this.glows[n] ??= this.scene.add.image(0, 0, this.glowKey).setDepth(FLOOR_LIGHT_DEPTH).setBlendMode(Phaser.BlendModes.ADD));
      n++;
      // Bigger bullets shed more light; a dying one, less.
      const size = Math.max(0.8, Math.min(2, b.r / 3.5));
      const fade = b.life < 0.15 ? 0.5 : 1;
      s.setVisible(true).setPosition(Math.round(b.x), Math.round(b.y) + 2).setScale(size)
        .setTint(hex(bulletLight(b.owner, b.color))).setAlpha((b.owner === 'player' ? BULLET_GLOW.mine : BULLET_GLOW.enemy) * fade * dim);
    }
    for (let i = n; i < this.glows.length; i++) this.glows[i]!.setVisible(false);
  }

  private drift(dt: number, t: number): void {
    const m = this.light.motes;
    const cam = this.scene.cameras.main;
    const { w, h } = this.view;
    for (const q of this.motes) {
      q.x += m.vx * q.near * dt;
      q.y += m.vy * q.near * dt;
      // They live in the room, but there are only enough for the picture: the ones that leave it come back on the other side.
      const x = q.x + Math.sin(t * 0.7 + q.phase) * m.sway;
      const sx = (((x - cam.scrollX) % w) + w) % w;
      const sy = (((q.y - cam.scrollY) % h) + h) % h;
      const wx = cam.scrollX + sx;
      const wy = cam.scrollY + sy;
      // Seen only where there is light to see them by, and never over the black outside.
      let lit = 0;
      for (const l of this.room.pools) lit = Math.max(lit, 1 - Math.hypot((wx - l.x) / 150, (wy - l.y) / 130));
      const inside = wx > 24 && wx < this.room.w - 24 && wy > 12 && wy < this.room.h - 24;
      const glint = m.twinkle ? Math.max(0, Math.sin(t * 2.2 * q.near + q.phase)) : 0.75 + 0.25 * Math.sin(t + q.phase);
      const a = inside ? Math.min(1, 0.12 + lit) * glint * q.near : 0;
      q.s.setPosition(Math.round(wx), Math.round(wy)).setAlpha(Math.round(Math.min(0.75, a) * 8) / 8);
    }
  }
}
