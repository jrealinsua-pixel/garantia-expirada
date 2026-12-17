// M14 (v7b): what shows how the Altavoz Inteligente works, drawn: on the floor, the spot it heard
// the last shot from and is going to; round its head, the glow of its ring and the sound coming in.
import type Phaser from 'phaser';
import { volumeMark } from '../sim/listener.ts';
import { isDead, type World } from '../sim/world.ts';

export interface ListenerMarks {
  floor: Phaser.GameObjects.Graphics;
  air: Phaser.GameObjects.Graphics;
}

/** The colour of its ring at each mark: calm, calm, warning, about to answer. */
const RING = [0x69dbd8, 0x69dbd8, 0x69dbd8, 0xffd95a, 0xff7d5c] as const;
/** Its ring, px above its feet. */
const RING_Y = 33;

export function drawListeners(g: ListenerMarks, w: World, now: number): void {
  g.floor.clear();
  g.air.clear();
  for (const en of w.enemies) {
    if (en.def.brain.kind !== 'listener' || isDead(en)) continue;
    const mark = volumeMark(en);
    const color = RING[mark] ?? RING[0];
    const x = Math.round(en.x);
    const y = Math.round(en.y) - RING_Y;
    if (en.heardAt) {
      // Ripples on the floor where the shot was heard: flat, like everything lying there.
      const k = (now / 900) % 1;
      for (const r of [k, (k + 0.5) % 1]) {
        g.floor.lineStyle(1, color, 0.75 * (1 - r));
        g.floor.strokeEllipse(Math.round(en.heardAt.x), Math.round(en.heardAt.y), 6 + 22 * r, 3 + 11 * r);
      }
    }
    if (mark > 0) g.air.fillStyle(color, 0.05 + 0.03 * mark).fillEllipse(x, y, 34 + 4 * mark, 18 + 2 * mark);
    // Just heard one: two arcs closing in on its ear.
    const ago = en.quietT ?? 1;
    if (en.state === 'walk' && mark > 0 && ago < 0.22) {
      const r = 20 - (ago / 0.22) * 10;
      const ex = x + en.facing * 12;
      const side = en.facing > 0 ? 0 : Math.PI;
      for (const rr of [r, r + 5]) {
        g.air.lineStyle(1, color, 0.9 * (1 - ago / 0.22));
        g.air.beginPath();
        g.air.arc(ex, y + 14, rr, side - 0.6, side + 0.6, false);
        g.air.strokePath();
      }
    }
  }
}
