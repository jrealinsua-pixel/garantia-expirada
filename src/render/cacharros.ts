// M14 (v6): what goes round the toaster, drawn: the dead satellite, the delivery drone, the fault light
// over its head and the rubber feet under it. What they do is in src/sim/gadgets.ts; their one-off
// effects (a bang, a parcel), in GameScene.handleEvents.
import type Phaser from 'phaser';
import { DRONE_HEIGHT, faultScale, orbitAt, plantScale } from '../sim/gadgets.ts';
import type { World } from '../sim/world.ts';

/** Seconds the drone flies empty-handed after dropping a parcel. */
const EMPTY = 0.5;

export class GadgetView {
  private readonly sat: Phaser.GameObjects.Image;
  private readonly drone: Phaser.GameObjects.Image;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly shade: Phaser.GameObjects.Graphics;

  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.sat = scene.add.image(0, 0, 'satelite', 0).setVisible(false);
    this.drone = scene.add.image(0, 0, 'dron', 0).setVisible(false);
    this.marks = scene.add.graphics();
    this.shade = scene.add.graphics().setDepth(-48000);
  }

  update(w: World): void {
    const p = w.player;
    const now = this.scene.time.now;
    const up = !w.over && w.room.kind !== 'hub';
    this.marks.clear().setDepth(p.y + 60);
    this.shade.clear();
    const o = up ? p.orbit : undefined;
    this.sat.setVisible(!!o);
    if (o) {
      const at = orbitAt(p);
      // Out of service for a moment after stopping a bullet: dark, small, and it shakes itself awake.
      const off = o.rest > 0;
      const wake = off && o.rest < 0.3 ? Math.round(Math.sin(now / 18)) : 0;
      this.sat.setPosition(Math.round(at.x) + wake, Math.round(at.y)).setFrame(off ? 2 : Math.floor(now / 300) % 2).setAlpha(off ? 0.55 : 1);
      this.sat.setDepth(at.y + 9 + (Math.sin(o.a) > 0 ? 20 : -20)).setRotation(Math.sin(o.a) * 0.3);
      this.shade.fillStyle(0x100d24, 0.22).fillEllipse(Math.round(at.x), Math.round(at.y) + 10, 14, 4);
    }
    const d = up ? p.drone : undefined;
    this.drone.setVisible(!!d);
    if (d) {
      const every = p.mods.find((m) => m.perks?.drone)?.perks?.drone?.every ?? 1;
      const empty = every - d.cd < EMPTY;
      this.drone.setPosition(Math.round(d.x), Math.round(d.y + Math.sin(now / 260) * 1.5)).setFrame((empty ? 2 : 0) + (Math.floor(now / 50) % 2));
      this.drone.setDepth(d.y + DRONE_HEIGHT + 50);
      this.shade.fillStyle(0x100d24, 0.25).fillEllipse(Math.round(d.x), Math.round(d.y) + DRONE_HEIGHT, 16, 5);
    }
    // The fault light: a dot that blinks over the head, faster the worse it is.
    const bonus = up ? faultScale(p) - 1 : 0;
    if (bonus > 0 && Math.floor(now / (bonus > 0.3 ? 130 : 260)) % 2 === 0) {
      const x = Math.round(p.x);
      const y = Math.round(p.y - p.base.def.look.feetY - 4);
      this.marks.fillStyle(0x4b1636, 1).fillRect(x - 2, y - 2, 5, 4).fillStyle(0xe44a3f, 1).fillRect(x - 1, y - 2, 3, 3).fillStyle(0xffc1a3, 1).fillRect(x - 1, y - 2, 1, 1);
    }
    // Feet down: a rubber foot at each corner, and a tick of light so it is seen that they grip.
    if (up && plantScale(p) > 1) {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      for (const [dx, dy] of [[-12, -3], [12, -3], [-10, 4], [10, 4]] as const) {
        this.shade.fillStyle(0x2a2a48, 1).fillRect(x + dx - 2, y + dy - 1, 4, 3).fillStyle(0xffd95a, 1).fillRect(x + dx - 2, y + dy - 1, 4, 1);
      }
    }
  }
}
