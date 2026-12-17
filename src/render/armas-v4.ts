// M14 (v4): how the last five weapons look: the swatter's sweep, the clocks waiting (and going off), the
// yo-yo's string, the pointer's beam and the line that goes dead. What they do is in src/sim/gunplay-v4.ts.
import type Phaser from 'phaser';
import { fontText } from '../art/font.ts';
import { HUNG_UP_LINES } from '../data/texts.ts';
import { gunPivot, PLAYER_HURT_Y, type SimEvent, type World } from '../sim/world.ts';

/** What these need of the scene's effects. */
export interface Effects {
  spark(x: number, y: number, a: number, speed: number, frame: number, tint?: number): void;
  puff(x: number, y: number, life: number, tint?: number): void;
  burst(key: string, x: number, y: number, life: number, depth: number, rotation?: number): void;
  shake(ms: number, intensity: number, force?: boolean): void;
  hitstop(s: number): void;
  sound(id: string, o?: { detune?: number; volume?: number }): void;
  float(x: number, y: number, text: string, tint: number): void;
  light(x: number, y: number, r: number, rgb: [number, number, number], k: number, s: number): void;
  range(a: number, b: number): number;
  pick<T>(list: readonly T[]): T;
}

const INK = 0x100d24;
const ORANGE = 0xff9a3a;
const YELLOW = 0xffd95a;
const WHITE = 0xfffbea;

/** Seconds a sweep and a beam are still seen after they are over. */
const SWEEP_FADE = 0.1;
const BEAM_FADE = 0.11;

interface Sweep {
  id: number;
  aim: number;
  arc: number;
  reach: number;
  time: number;
  t: number;
  /** It goes one way and the next time the other. */
  way: number;
}

export class WeaponsV4View {
  private readonly scene: Phaser.Scene;
  private readonly fx: Effects;
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly clocks = new Map<number, Phaser.GameObjects.Image>();
  private sweeps: Sweep[] = [];
  private beams: { points: { x: number; y: number }[]; t: number; faint: boolean }[] = [];
  private way = 1;

  constructor(scene: Phaser.Scene, fx: Effects) {
    this.scene = scene;
    this.fx = fx;
    this.g = scene.add.graphics();
  }

  /** How far the weapon is turned from where it aims (radians): the swatter, along its sweep. */
  tilt(): number {
    const s = this.sweeps[this.sweeps.length - 1];
    return s ? this.along(s) * s.way : 0;
  }

  /** Px the hand goes out with it, half way through most of all. */
  stretch(): number {
    const s = this.sweeps[this.sweeps.length - 1];
    return s ? 13 * Math.max(0, 1 - s.t / (s.time + SWEEP_FADE)) : 0;
  }

  /** Whether the hand is empty but for the string. */
  isOut(w: World): boolean {
    return w.bullets.some((b) => b.leash && !b.echo && b.weapon === w.player.weapon.base.id);
  }

  private along(s: Sweep): number {
    const k = Math.min(1, s.t / s.time);
    return (1 - (1 - k) * (1 - k) - 0.5) * s.arc;
  }

  /** The effect of one event; false if it is not one of these. */
  event(e: SimEvent, w: World): boolean {
    const fx = this.fx;
    switch (e.type) {
      case 'batted':
        // Back where it came from: the crack of three thousand volts for each one.
        fx.sound('voltio', { detune: fx.range(-100, 250) });
        fx.hitstop(0.045);
        fx.shake(90, 0.005);
        for (const q of e.points) {
          fx.burst('impacto-pared', q.x, q.y, 0.13, 85001);
          for (let i = 0; i < 4; i++) fx.spark(q.x, q.y, fx.range(0, Math.PI * 2), fx.range(40, 100), i % 2, i % 2 ? WHITE : YELLOW);
        }
        return true;
      case 'clockSet':
        fx.sound('tictac', { detune: fx.range(-200, 200) });
        return true;
      case 'clockRing':
        fx.sound('alarma', { detune: fx.range(-250, 250) });
        return true;
      case 'clockBoom': {
        fx.sound('estallido', { volume: 0.4, detune: fx.range(300, 600) });
        fx.shake(100, 0.005);
        fx.hitstop(0.025);
        fx.light(e.x, e.y, e.radius * 1.7, [255, 206, 120], 0.45, 0.2);
        // A flash the size of what it reaches, gone at once: six in a row must not hide who is under them.
        const bang = this.scene.add.circle(e.x, e.y, e.radius * 0.4, WHITE, 0.85).setDepth(e.y + 30).setStrokeStyle(3, ORANGE, 1);
        this.scene.tweens.add({
          targets: bang, radius: e.radius, duration: 200, ease: 'Cubic.easeOut',
          onUpdate: (t) => bang.setFillStyle(t.progress < 0.25 ? WHITE : YELLOW, 0.7 * (1 - t.progress)).setStrokeStyle(3, ORANGE, 1 - t.progress * 0.7),
          onComplete: () => bang.destroy(),
        });
        // Bells, springs and the two hands, all over the place.
        for (let i = 0; i < 9; i++) fx.spark(e.x, e.y, fx.range(0, Math.PI * 2), fx.range(60, 140), i % 3, [YELLOW, ORANGE, WHITE][i % 3]);
        return true;
      }
      case 'ray': {
        this.beams.push({ points: e.points, t: 0, faint: !!e.echo });
        const end = e.points[e.points.length - 1]!;
        e.points.slice(1, -1).forEach((q) => fx.spark(q.x, q.y, fx.range(0, Math.PI * 2), 40, 1, YELLOW));
        if (e.stopped) for (let i = 0; i < 2; i++) fx.spark(end.x, end.y, fx.range(0, Math.PI * 2), fx.range(20, 60), i, i ? WHITE : ORANGE);
        return true;
      }
      case 'hungUp':
        fx.sound('colgado', { detune: fx.range(-60, 60) });
        fx.hitstop(0.04);
        fx.float(e.x, e.y - 20, fontText(fx.pick(HUNG_UP_LINES)), YELLOW);
        for (let i = 0; i < 6; i++) fx.spark(e.x, e.y, fx.range(0, Math.PI * 2), fx.range(40, 90), i % 2, i % 2 ? WHITE : YELLOW);
        return true;
      case 'interest':
        // One more in the pig: hardly a clink, higher the fuller it is.
        fx.sound('interes', { detune: e.ammo * 20 });
        if (e.ammo % 2 === 0) fx.spark(e.x + fx.range(-8, 8), e.y, -Math.PI / 2 + fx.range(-0.3, 0.3), 35, 1, YELLOW);
        return true;
      case 'shot':
        if (w.player.weapon.def.swing) this.way = -this.way;
        return false;
      default:
        return false;
    }
  }

  update(w: World, dt: number): void {
    const p = w.player;
    const g = this.g.clear().setDepth(p.y + 40);
    // The sweep.
    for (const s of w.swings) {
      const old = this.sweeps.find((o) => o.id === s.id);
      if (old) old.t = s.t;
      else this.sweeps.push({ id: s.id, aim: s.aim, arc: s.arc, reach: s.reach, time: s.time, t: s.t, way: this.way });
    }
    this.sweeps = this.sweeps.filter((s) => s.t < s.time + SWEEP_FADE);
    for (const s of this.sweeps) {
      if (!w.swings.some((o) => o.id === s.id)) s.t += dt;
      this.drawSweep(g, p.x, p.y - PLAYER_HURT_Y, s);
    }
    // The beams.
    this.beams = this.beams.filter((b) => (b.t += dt) < BEAM_FADE);
    for (const b of this.beams) {
      const k = Math.sqrt(1 - b.t / BEAM_FADE) * (b.faint ? 0.5 : 1);
      for (const [width, color, a] of [[5, ORANGE, 0.28], [2.5, ORANGE, 0.9], [1, WHITE, 1]] as const) {
        g.lineStyle(width, color, a * k).beginPath().moveTo(b.points[0]!.x, b.points[0]!.y);
        for (const q of b.points.slice(1)) g.lineTo(q.x, q.y);
        g.strokePath();
      }
      const end = b.points[b.points.length - 1]!;
      g.fillStyle(ORANGE, 0.8 * k).fillCircle(end.x, end.y, 4).fillStyle(WHITE, k).fillCircle(end.x, end.y, 2);
    }
    // The string: tight on the way out, slack when it is near.
    const hand = gunPivot(p);
    for (const b of w.bullets) {
      const l = b.leash;
      if (!l) continue;
      const len = Math.hypot(b.x - hand.x, b.y - hand.y);
      const sag = b.returning ? 0 : Math.max(0, (1 - len / l.reach) * 9);
      for (const [width, color, dy] of [[3, INK, 0.5], [1, WHITE, 0]] as const) {
        g.lineStyle(width, color, b.echo ? 0.5 : 1).beginPath().moveTo(hand.x, hand.y + dy);
        for (let i = 1; i <= 8; i++) g.lineTo(hand.x + ((b.x - hand.x) * i) / 8, hand.y + ((b.y - hand.y) * i) / 8 + dy + sag * 4 * (i / 8) * (1 - i / 8));
        g.strokePath();
      }
    }
    this.drawClocks(w);
  }

  /** A fan of light that opens behind the racket, with the current jumping along its edge. */
  private drawSweep(g: Phaser.GameObjects.Graphics, x: number, y: number, s: Sweep): void {
    const fade = s.t > s.time ? 1 - (s.t - s.time) / SWEEP_FADE : 1;
    const from = s.aim - (s.arc / 2) * s.way;
    const to = s.aim + this.along(s) * s.way;
    const n = 14;
    const at = (a: number, r: number): { x: number; y: number } => ({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
    for (const [r0, r1, color, alpha] of [[0.45, 1, ORANGE, 0.4], [0.72, 0.98, YELLOW, 0.55], [0.88, 0.97, WHITE, 0.8]] as const) {
      // Thin where it started, whole where the racket is.
      const rim = Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, s.reach * r1));
      const inner = Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, s.reach * (r1 - (r1 - r0) * (i / n))));
      g.fillStyle(color, alpha * fade).fillPoints([...rim, ...inner.reverse()], true);
    }
    g.lineStyle(1, WHITE, fade).beginPath();
    for (let i = 0; i <= n; i++) {
      const q = at(from + ((to - from) * i) / n, s.reach * 0.86 + this.fx.range(-5, 5));
      if (i) g.lineTo(q.x, q.y);
      else g.moveTo(q.x, q.y);
    }
    g.strokePath();
  }

  private drawClocks(w: World): void {
    const now = this.scene.time.now;
    const alive = new Set<number>();
    for (const c of w.clocks) {
      alive.add(c.id);
      let v = this.clocks.get(c.id);
      if (!v) {
        v = this.scene.add.image(0, 0, 'reloj-espera').setOrigin(6 / 15, c.h ? 0.5 : 0.95);
        this.clocks.set(c.id, v);
      }
      const ringing = c.ring !== undefined;
      v.setFrame(ringing ? 2 : Math.floor(now / 500 + c.id) % 2);
      // It lands with a bounce, and rings jumping about.
      const hop = ringing ? Math.round(Math.abs(Math.sin(now / 22)) * 3) : Math.round(Math.max(0, 1 - c.t / 0.18) * 4);
      v.setPosition(Math.round(c.x) + (ringing ? Math.round(Math.sin(now / 11)) : 0), Math.round(c.y - c.h) - hop).setDepth(c.y + (c.h ? 3 : 0));
      v.setRotation(ringing ? Math.sin(now / 14 + c.id) * 0.3 : 0);
      if (ringing && Math.floor(now / 50) % 2) v.setTint(0xffa07a);
      else v.clearTint();
    }
    for (const [id, v] of this.clocks) {
      if (alive.has(id)) continue;
      v.destroy();
      this.clocks.delete(id);
    }
  }
}
