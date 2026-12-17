// Reads keyboard, mouse and gamepad and turns them into a sim Input for this tick.
import type { Input } from '../sim/world.ts';
import { PATTERNS } from '../data/patterns.ts';
import { actionOf, type Action } from './keymap.ts';
import { assistAim, type Target } from './aim.ts';
import { DEADZONE, device, PAD, readPad, useKeys } from './device.ts';
import { settings } from './settings.ts';

/** How far in front of the body a stick aims with nobody there (px). */
export const STICK_REACH = 60;
/** The mouse has to move this much to take the aim back from the pad (px): a nudged table is not a hand. */
const MOUSE_WAKES = 3;
/** The stick's last aim: for the whole page, like the device (a door does not turn the toaster round). */
let stickAim = 0;

/**
 * Keys held down right now (KeyboardEvent.code), for the whole page and not per scene: walking
 * through a door restarts the scene, and a key held through it never sends another keydown (nota
 * del humano del 2026-10-30: the toaster stopped until the key was pressed again). The window's
 * own listeners also hear the key-ups that come while the scene is being restarted.
 */
const HELD = new Set<string>();
let listening = false;

function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('keydown', (e) => HELD.add(e.code), true);
  window.addEventListener('keyup', (e) => HELD.delete(e.code), true);
  window.addEventListener('blur', () => HELD.clear());
}

export interface AimSource {
  /** Player body centre in world space, for stick aiming. */
  bodyX: number;
  bodyY: number;
  /** Who a stick may lean towards (src/render/aim.ts); nobody by default. */
  targets?: () => readonly Target[];
}

export class Controls {
  /** Keys held down right now (the page's, see HELD). */
  private held = HELD;
  private scene: Phaser.Scene;
  private rollQueued = false;
  private patternQueued: string | undefined;
  private prevPadRoll = false;
  private prevPadSwap = false;
  private swapQueued = 0;
  private useQueued = false;
  private interactQueued = false;
  private prevPadInteract = false;
  private prevPadUse = false;
  private lastWheel = -1e9;
  /** 'mouse' or 'pad': whichever was used last decides the aim and the crosshair. */
  get mode(): 'mouse' | 'pad' {
    return device() === 'pad' ? 'pad' : 'mouse';
  }
  /** Set by tests / bots to drive the game without real devices. */
  override: Partial<Input> | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    listen();
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // The page must not scroll with the arrows or the space bar.
    kb.addCapture([K.SPACE, K.UP, K.DOWN, K.LEFT, K.RIGHT]);
    // The keys are read by what they do (Opciones › Teclas can change them), from the options.
    kb.on('keydown', (e: KeyboardEvent) => {
      this.held.add(e.code);
      useKeys();
      if (e.repeat) return;
      const a = actionOf(settings().keys, e.code);
      if (a === 'roll') this.rollQueued = true;
      // Change weapon: its key (next), or the mouse wheel (below).
      else if (a === 'swap') this.swapQueued = 1;
      else if (a === 'use') this.useQueued = true;
      else if (a === 'interact') this.interactQueued = true;
    });
    kb.on('keyup', (e: KeyboardEvent) => this.held.delete(e.code));
    // (Both lists are the same set: the window's listeners keep it right between scenes.)
    // Keys let go while the window was not looking would stay held.
    const forget = (): void => this.held.clear();
    scene.game.events.on(Phaser.Core.Events.BLUR, forget);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(Phaser.Core.Events.BLUR, forget));
    scene.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const now = scene.time.now;
      if (dy === 0 || now - this.lastWheel < 140) return;
      this.lastWheel = now;
      this.swapQueued = Math.sign(dy);
    });
    // Test room: number keys fire the enemy bullet patterns from the first dummy.
    const names = Object.keys(PATTERNS);
    kb.on('keydown', (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= names.length) this.patternQueued = names[n - 1];
    });
    scene.input.mouse?.disableContextMenu();
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      useKeys();
      if (p.rightButtonDown()) this.rollQueued = true;
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (Math.hypot(p.x - p.prevPosition.x, p.y - p.prevPosition.y) >= MOUSE_WAKES) useKeys();
    });
  }

  private pad(): Gamepad | null {
    return readPad();
  }

  private prevPadStart = true;
  private prevPadBack = true;

  /** The pad's «back» button was just pressed (after a report, it goes to the title, as Esc does). */
  padBack(): boolean {
    const down = !!this.pad()?.buttons[PAD.b]?.pressed;
    const hit = down && !this.prevPadBack;
    this.prevPadBack = down;
    return hit;
  }

  /** The pad's Start button was just pressed (it opens the pause menu). */
  padPause(): boolean {
    const pad = this.pad();
    const down = !!pad?.buttons[PAD.start]?.pressed;
    const hit = down && !this.prevPadStart;
    this.prevPadStart = down;
    return hit;
  }

  /** Whether any key of `a` is held. */
  private down(a: Action): boolean {
    return settings().keys[a].some((c) => this.held.has(c));
  }

  /** Forgets every key held (the pause menu was up: their key-ups went elsewhere). */
  releaseAll(): void {
    this.held.clear();
  }

  read(src: AimSource): Input {
    let mx = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    let my = (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
    const pointer = this.scene.input.activePointer;
    const cam = this.scene.cameras.main;
    const wp = cam.getWorldPoint(pointer.x, pointer.y);
    let aimX = wp.x;
    let aimY = wp.y;
    let fire = pointer.leftButtonDown();
    let reload = this.down('reload');
    let roll = this.rollQueued;
    this.rollQueued = false;
    let swap = this.swapQueued;
    this.swapQueued = 0;
    let use = this.useQueued;
    this.useQueued = false;
    let interact = this.interactQueued;
    this.interactQueued = false;

    const pad = this.pad();
    if (pad) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > DEADZONE) {
        mx = ax;
        my = ay;
      }
      const rx = pad.axes[2] ?? 0;
      const ry = pad.axes[3] ?? 0;
      const btn = (i: number): boolean => !!pad.buttons[i]?.pressed;
      const padFire = btn(PAD.rt) || btn(PAD.rb);
      if (padFire) fire = true;
      if (Math.hypot(rx, ry) > DEADZONE) stickAim = Math.atan2(ry, rx);
      // The right stick let go and nothing being fired: it looks where it walks.
      else if (!padFire && Math.hypot(ax, ay) > DEADZONE) stickAim = Math.atan2(ay, ax);
      const padRoll = btn(PAD.a) || btn(PAD.lt);
      if (padRoll && !this.prevPadRoll) roll = true;
      this.prevPadRoll = padRoll;
      if (btn(PAD.x)) reload = true;
      // Y: next weapon.
      const padSwap = btn(PAD.y);
      if (padSwap && !this.prevPadSwap) swap = 1;
      this.prevPadSwap = padSwap;
      // LB: interact (talk, buy, open a chest).
      const padInteract = btn(PAD.lb);
      if (padInteract && !this.prevPadInteract) interact = true;
      this.prevPadInteract = padInteract;
      // B: active item.
      const padUse = btn(PAD.b);
      if (padUse && !this.prevPadUse) use = true;
      this.prevPadUse = padUse;
      if (this.mode === 'pad') {
        const to = assistAim(src.bodyX, src.bodyY, stickAim, settings().aimAssist && src.targets ? src.targets() : [], STICK_REACH);
        aimX = to.x;
        aimY = to.y;
      }
    }
    const input: Input = { moveX: mx, moveY: my, aimX, aimY, fire, roll, reload };
    if (swap) input.swap = swap;
    if (use) input.useItem = true;
    if (interact) input.interact = true;
    if (this.patternQueued) {
      input.debugPattern = this.patternQueued;
      this.patternQueued = undefined;
    }
    if (this.override) Object.assign(input, this.override);
    if (this.override?.roll) this.override.roll = false;
    if (this.override?.swap) this.override.swap = 0;
    if (this.override?.useItem) this.override.useItem = false;
    if (this.override?.interact) this.override.interact = false;
    return input;
  }
}
