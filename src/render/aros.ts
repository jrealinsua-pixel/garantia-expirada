// M14f (f3): «Aro en las balas enemigas», an option for those who cannot tell the enemy's red from the
// toaster's orange (or just want to see them better): a white ring with a dark edge round every enemy
// bullet. It is a shape, not a colour, and nothing of the player's ever has one.
import { Canvas, type RGBA } from '../art/canvas.ts';
import type { Bullet } from '../sim/world.ts';
import { addCanvasTexture } from './textures.ts';

const WHITE: RGBA = [255, 255, 255, 255];
const INK: RGBA = [14, 12, 22, 255];
const MIN_R = 5;
const MAX_R = 26;

/** Radius of the ring round a drawing `size` px across: a px of air between the two. */
export const ringRadius = (size: number): number => Math.max(MIN_R, Math.min(MAX_R, Math.round(size / 2) + 2));

/** A ring of radius `r`: one white px, and one dark outside it so it reads on a light floor too. */
export function ringCanvas(r: number): Canvas {
  const cv = new Canvas(r * 2 + 3, r * 2 + 3);
  const c = r + 1;
  for (let y = 0; y < r * 2 + 3; y++) {
    for (let x = 0; x < r * 2 + 3; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d >= r - 0.5 && d < r + 0.5) cv.put(x, y, WHITE);
      else if (d >= r + 0.5 && d < r + 1.5) cv.put(x, y, INK);
    }
  }
  return cv;
}

/** Whether a bullet gets a ring: the enemy's, flying (what lies on the floor has its own look). */
export const ringed = (b: Pick<Bullet, 'owner' | 'stuck'>): boolean => b.owner === 'enemy' && !b.stuck;

export class BulletRings {
  private readonly scene: Phaser.Scene;
  private readonly pool: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Puts a ring round each enemy bullet, where its sprite is and as big; none with the option off. */
  update(bullets: readonly Bullet[], sprites: ReadonlyMap<number, Phaser.GameObjects.Image>, on: boolean): void {
    let n = 0;
    if (on) {
      for (const b of bullets) {
        const s = ringed(b) ? sprites.get(b.id) : undefined;
        if (!s?.visible) continue;
        const key = this.texture(ringRadius(Math.min(s.frame.width, s.frame.height) * s.scaleX));
        const ring = (this.pool[n] ??= this.scene.add.image(0, 0, key));
        ring.setTexture(key).setPosition(s.x, s.y).setDepth(s.depth - 0.1).setVisible(true);
        n++;
      }
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i]!.setVisible(false);
  }

  private texture(r: number): string {
    const key = `aro-${r}`;
    if (!this.scene.textures.exists(key)) addCanvasTexture(this.scene, key, ringCanvas(r));
    return key;
  }
}
