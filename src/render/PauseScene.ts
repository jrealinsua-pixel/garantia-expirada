// Menus: the pause menu, drawn over the frozen game (GameScene is paused underneath), and the
// title screen (TitleScene, the same machinery with its own first screen). Options (effects
// volume, full screen, camera shake), the controls, credits, a new unit and back to the title,
// with the keyboard, the mouse or a pad.
import { FONT_LINE, fontText, textWidth } from '../art/font.ts';
import { paintRoom } from '../art/room.ts';
import { ROOMS } from '../data/rooms.ts';
import { buildRoom } from '../sim/room.ts';
import { Rng } from '../sim/rng.ts';
import {
  CONFIRM_MENU,
  CONFIRM_TEXT,
  CONFIRM_TITLE,
  CONTROLS_HEADERS,
  controlsRows,
  KEYS_ACTIONS,
  KEYS_NONE,
  KEYS_RESERVED,
  KEYS_RESET,
  KEYS_SUB,
  KEYS_TITLE,
  keysWaiting,
  CONTROLS_TITLE,
  CREDITS_LINES,
  INVENTORY_BEFORE,
  INVENTORY_EMPTY,
  INVENTORY_ITEMS,
  INVENTORY_MENU,
  INVENTORY_NO_SYNERGY,
  INVENTORY_SUB,
  INVENTORY_SYNERGIES,
  INVENTORY_TITLE,
  INVENTORY_WEAPON,
  inventoryBatteries,
  CREDITS_TITLE,
  menuHint,
  OPTION_LABELS,
  OPTIONS_TITLE,
  PAUSE_LINES,
  PAUSE_MENU,
  PAUSE_QUIT,
  QUIT_HUB_TEXT,
  quitKeptText,
  RESTART_MENU,
  RESTART_TITLE,
  restartText,
  resumeLabel,
  PAUSE_TITLE,
  QUIT_MENU,
  QUIT_TEXT,
  QUIT_TITLE,
  TITLE,
  TITLE_FOOTER,
  TITLE_MENU,
  TITLE_TAGLINE,
} from '../data/texts.ts';
import { activeLines, characterStatRows, meritRows, modifierLines, weaponStatRows, type EffectLine, type StatRow } from '../data/describe.ts';
import { ACTIVE_ITEMS, FINDABLE_ACTIVES, FINDABLE_ITEMS, ITEMS } from '../data/items.ts';
import { FINDABLE_WEAPONS } from '../data/weapons.ts';
import { downCause, GLOSSARY_MENU, glossaryMenuLabel, GLOSSARY_TITLE, HISTORY_EMPTY, HISTORY_MENU, HISTORY_SUB, HISTORY_SUB_DISK, HISTORY_TITLE, historyLines } from '../data/texts.ts';
import { glossary, glossaryProgress, GLOSSARY_TAB_ORDER, type GlossaryTab } from '../sim/glossary.ts';
import { paintGlossary } from './glosario.ts';
import { topCause } from '../sim/profile.ts';
import { DAILY_CHARACTER, dailyKey, dayOfWeek, dailyNumber, dailyStreak, giftName } from '../sim/daily.ts';
import { CHARACTERS, classicOrigin } from '../data/characters.ts';
import { DAILY_FOOT, DAILY_MENU, DAILY_START, DAILY_SUB, DAILY_TITLE, dailyLines } from '../data/texts.ts';
import { desktop, isFullscreen, setFullscreen } from './platform.ts';
import { profile, savedRun, saveSeenAchievements } from './save.ts';
import { SYNERGIES } from '../data/synergies.ts';
import { Menu, type MenuItem, type MenuResult } from './menu.ts';
import { keyboardWords, keyWords, saveSettings, settings } from './settings.ts';
import { device, type Device, PAD, padNames, readPad, rumble, useKeys } from './device.ts';
import { ACTIONS, copyKeymap, DEFAULT_KEYMAP, keyLabel, rebind, RESERVED_KEYS, type Action } from './keymap.ts';
import { cardLayout, INVENTORY, inventoryCardAt } from './hud.ts';
import { card, groove, panel, scrollBar, selected, UI, well } from './ventana.ts';
import { addCanvasTexture, face, FONT, sized } from './textures.ts';
import { makeLogo } from '../art/logo.ts';
import type { GameScene } from './GameScene.ts';

declare const __VERSION__: string;

const VIEW_W = 480;
const VIEW_H = 270;
const PANEL_W = 300;
const GOLD = UI.gold;
const CREAM = UI.cream;
const GREY = UI.grey;

type Screen = 'main' | 'daily' | 'history' | 'glossary' | 'inventory' | 'options' | 'keys' | 'controls' | 'credits' | 'confirmNew' | 'confirmQuit' | 'confirmRestart';

/** A direction of the pad held down: ms to the first repeat, and between the next ones. */
const PAD_REPEAT = { first: 380, next: 95 };

/** Where each first-screen action sits, so going back from a screen lands on what opened it. */
const PAUSE_ITEMS: MenuItem[] = [
  { kind: 'action', id: 'resume', label: PAUSE_MENU.resume },
  { kind: 'action', id: 'inventory', label: INVENTORY_MENU },
  { kind: 'action', id: 'glossary', label: GLOSSARY_MENU },
  { kind: 'action', id: 'options', label: PAUSE_MENU.options },
  { kind: 'action', id: 'controls', label: PAUSE_MENU.controls },
  { kind: 'action', id: 'newUnit', label: PAUSE_MENU.newUnit },
  { kind: 'action', id: 'quit', label: PAUSE_QUIT },
];
const TITLE_ITEMS: MenuItem[] = [
  { kind: 'action', id: 'start', label: TITLE_MENU.start },
  { kind: 'action', id: 'daily', label: DAILY_MENU },
  { kind: 'action', id: 'practice', label: TITLE_MENU.practice },
  { kind: 'action', id: 'options', label: TITLE_MENU.options },
  { kind: 'action', id: 'controls', label: TITLE_MENU.controls },
  { kind: 'action', id: 'glossary', label: GLOSSARY_MENU },
  { kind: 'action', id: 'history', label: HISTORY_MENU },
  { kind: 'action', id: 'credits', label: TITLE_MENU.credits },
];
/** The credits, with the engine (named here: data files may not mention it). */
const CREDITS: readonly string[] = [...CREDITS_LINES.slice(0, 2), 'Motor: Phaser 3 (licencia MIT)', ...CREDITS_LINES.slice(2)];
const OPENED_BY: Partial<Record<Screen, string>> = {
  daily: 'daily',
  history: 'history',
  glossary: 'glossary',
  inventory: 'inventory',
  options: 'options',
  controls: 'controls',
  credits: 'credits',
  confirmNew: 'newUnit',
  confirmQuit: 'quit',
  confirmRestart: 'start',
};

export class PauseScene extends Phaser.Scene {
  protected readonly mode: 'pause' | 'title';
  /** The day whose challenge the bulletin shows (M14 (r1)). */
  private dayKey = dailyKey(new Date());
  private screen: Screen = 'main';
  /** Opciones › Teclas: the action waiting for its new key. */
  private waiting: Action | null = null;
  /** Opciones › Teclas: a word about the last key pressed (a reserved one). */
  private keysNote = '';
  private menu!: Menu;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private subtitle = '';
  private fx = new Rng('pausa');
  /** Pad buttons and stick direction held last frame (so a press counts once). */
  private padPrev: boolean[] = [];
  private padDirPrev = 0;
  /** When a direction held down moves the cursor again (ms). */
  private padRepeat = 0;
  /** What the hints on screen were written for. */
  private hinted: Device = 'keys';
  /** Title screen: the toaster standing in front of the warehouse. */
  private hero: Phaser.GameObjects.Image | null = null;
  /** The glossary's open tab (enemies or weapons). */
  private glossTab: GlossaryTab = 'enemies';
  /** The achievements still to be seen when the «Méritos» tab was opened (marked «Nuevo» while it stays open). */
  private freshMerits: string[] | null = null;

  constructor(key = 'pause', mode: 'pause' | 'title' = 'pause') {
    super(key);
    this.mode = mode;
  }

  private get game_(): GameScene {
    return this.scene.get('game') as GameScene;
  }

  create(): void {
    this.screen = 'main';
    this.objs = [];
    this.hero = null;
    this.subtitle = this.fx.pick(PAUSE_LINES);
    this.padPrev = [];
    this.padDirPrev = 0;
    // The pad button that opened the menu is still down: it does not count.
    const pad = readPad();
    if (pad) this.padPrev = pad.buttons.map((b) => b.pressed);
    const snd = this.game_.sound2;
    if (this.mode === 'title') {
      this.drawTitleBackground();
      // Browsers only let sound start after the first key or click.
      snd.setVolume(settings().volume / 10);
      snd.setMusicVolume(settings().music / 10);
      snd.playMusic('planta');
      snd.setFight(0);
      snd.prepareSongs(['planta', 'mostrador']);
      const unlock = (): void => snd.unlock();
      this.input.on('pointerdown', unlock);
      this.input.keyboard?.on('keydown', unlock);
    } else {
      this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x0e0c16, 0.72).setOrigin(0, 0);
      snd.play('cambiar', { detune: -300 });
      snd.duckMusic(true);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => snd.duckMusic(false));
    }
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      useKeys();
      this.key(e.code, e.key);
    });
    this.input.on('pointerdown', useKeys);
    // F11 with the options open: the line says what there is now.
    desktop()?.onFullscreen(() => {
      if (this.scene.isActive() && this.screen === 'options') this.show('options', this.menu.index);
    });
    this.show('main');
  }

  /**
   * The customer-service queue of the warehouse (20 tiles: as wide as the screen), empty, dimmed,
   * with the toaster in front and a vignette.
   */
  private drawTitleBackground(): void {
    const t = ROOMS['cola-atencion']!;
    const room = buildRoom({ ...t, rows: t.rows.map((r) => r.replace(/[eo]/g, '.')) });
    if (!this.textures.exists('portada-sala')) addCanvasTexture(this, 'portada-sala', paintRoom(room, 'portada').canvas);
    this.add.image(VIEW_W / 2, VIEW_H / 2 + 20, 'portada-sala').setOrigin(0.5, 0.5);
    this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x0e0c16, 0.6).setOrigin(0, 0);
    const look = CHARACTERS.tostadora!.look;
    const o = classicOrigin(look, 0.5, 1);
    this.hero = this.add.image(74, VIEW_H - 30, look.sheet, 0).setOrigin(o.x, o.y).setScale(3);
    this.add.image(0, 0, 'vineta').setOrigin(0, 0);
  }

  private key(code: string, typed = ''): void {
    // Opciones › Teclas, waiting for the new key: this one is it (or Esc, to leave it as it was).
    if (this.waiting) {
      if (code === 'Escape') this.waiting = null;
      else if (RESERVED_KEYS.includes(code)) this.keysNote = KEYS_RESERVED;
      else {
        const s = settings();
        const keyLabels = { ...s.keyLabels };
        if (typed.length === 1 && typed.trim()) keyLabels[code] = typed;
        saveSettings({ keys: rebind(s.keys, this.waiting, code), keyLabels });
        this.waiting = null;
        this.keysNote = '';
        this.game_.sound2.play('cupon', { volume: 0.7 });
      }
      this.show('keys', this.menu.index);
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') this.move(-1);
    else if (code === 'ArrowDown' || code === 'KeyS') this.move(1);
    else if (code === 'ArrowLeft' || code === 'KeyA') this.side(-1);
    else if (code === 'ArrowRight' || code === 'KeyD') this.side(1);
    else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') this.apply(this.menu.confirm());
    else if (code === 'Escape' || code === 'KeyP' || code === 'Backspace') this.back();
  }

  /** Left or right: changes a setting, or in the glossary, the tab. */
  private side(d: number): void {
    if (this.screen !== 'glossary') {
      this.apply(this.menu.adjust(d));
      return;
    }
    const i = GLOSSARY_TAB_ORDER.indexOf(this.glossTab);
    this.switchTab(GLOSSARY_TAB_ORDER[(i + d + GLOSSARY_TAB_ORDER.length) % GLOSSARY_TAB_ORDER.length]!);
  }

  private switchTab(t: GlossaryTab): void {
    if (t === this.glossTab) return;
    this.glossTab = t;
    this.game_.sound2.play('cambiar', { volume: 0.6 });
    this.show('glossary');
  }

  private move(d: number): void {
    this.menu.move(d);
    this.game_.sound2.play('cambiar', { volume: 0.6 });
    this.paint();
  }

  private back(): void {
    if (this.waiting) {
      // (With the pad's button: it has no key to give.)
      this.waiting = null;
      this.show('keys', this.menu.index);
      return;
    }
    if (this.screen === 'keys') {
      this.show('options', this.optionIndex('keys'));
      return;
    }
    if (this.screen === 'main') {
      if (this.mode === 'pause') this.resume();
      return;
    }
    const items = this.mainItems();
    this.show('main', Math.max(0, items.findIndex((it) => it.id === OPENED_BY[this.screen])));
  }

  /** The first screen's lines. On the title, the run left halfway goes first (M14d (c1)). */
  private mainItems(): MenuItem[] {
    if (this.mode !== 'title') return PAUSE_ITEMS;
    const kept = savedRun();
    return [
      ...(kept ? [{ kind: 'action' as const, id: 'resumeRun', label: resumeLabel(kept.level) }] : []),
      ...TITLE_ITEMS,
      // Only in the desktop version: a browser tab closes by itself.
      ...(desktop() ? [{ kind: 'action' as const, id: 'exit', label: TITLE_MENU.exit }] : []),
    ];
  }

  /** What leaving the game loses: nothing in the Mostrador, this floor in a run that is kept, the whole run in the others. */
  private quitText(): string {
    const w = this.game_.world;
    if (w.room.kind === 'hub') return QUIT_HUB_TEXT;
    const kept = savedRun();
    return this.game_.isKept() && kept ? quitKeptText(kept.level) : QUIT_TEXT;
  }

  /** Where `id` sits in the options (to come back to it). */
  private optionIndex(id: string): number {
    this.show('options');
    return Math.max(0, this.menu.items.findIndex((it) => it.id === id));
  }

  private resume(): void {
    const g = this.game_;
    g.input.keyboard?.resetKeys();
    g.controls.releaseAll();
    g.refreshHint();
    g.sound2.play('cambiar', { detune: 300 });
    this.scene.resume('game');
    this.scene.stop();
  }

  private apply(r: MenuResult): void {
    const snd = this.game_.sound2;
    if (r.type === 'changed') {
      if (r.id === 'volume') {
        saveSettings({ volume: r.value as number });
        snd.setVolume((r.value as number) / 10);
      } else if (r.id === 'music') {
        saveSettings({ music: r.value as number });
        snd.setMusicVolume((r.value as number) / 10);
      } else if (r.id === 'shake') saveSettings({ shake: r.value as boolean });
      else if (r.id === 'flashes') saveSettings({ flashes: !(r.value as boolean) });
      else if (r.id === 'rings') saveSettings({ rings: r.value as boolean });
      else if (r.id === 'bigText') saveSettings({ bigText: r.value as boolean });
      else if (r.id === 'rumble') {
        saveSettings({ rumble: r.value as boolean });
        if (r.value) rumble(220, 0.014);
      } else if (r.id === 'aimAssist') saveSettings({ aimAssist: r.value as boolean });
      else if (r.id === 'fullscreen') {
        try {
          setFullscreen(this.scale, r.value as boolean);
        } catch {
          // The browser may refuse (no gesture, an iframe): the line shows what really happened.
        }
        this.time.delayedCall(300, () => this.screen === 'options' && this.show('options', this.menu.index));
      }
      snd.play('cupon', { volume: 0.7 });
      this.paint();
      return;
    }
    if (r.type !== 'action') return;
    const id = r.id;
    if (id.startsWith('key:')) {
      this.waiting = id.slice(4) as Action;
      this.keysNote = '';
      this.game_.sound2.play('recargar');
      this.show('keys', this.menu.index);
      return;
    }
    if (id === 'keysReset') {
      saveSettings({ keys: copyKeymap(DEFAULT_KEYMAP), keyLabels: {} });
      this.game_.sound2.play('cupon', { volume: 0.7 });
      this.show('keys', this.menu.index);
      return;
    }
    if (id === 'keys') {
      this.game_.sound2.play('recargar');
      this.keysNote = '';
      this.show('keys');
      return;
    }
    // A line of the inventory or the glossary: nothing to do but read it.
    if (id.includes(':')) return;
    snd.play('recargar');
    if (id === 'exit') desktop()?.quit();
    else if (id === 'resume' || (id === 'no' && this.screen !== 'confirmRestart') || id === 'back') this.back();
    else if (id === 'options' || id === 'controls' || id === 'credits' || id === 'inventory' || id === 'history') this.show(id);
    else if (id === 'daily') {
      // Today, by the player's clock: fixed when the bulletin opens (past midnight it is still this one).
      this.dayKey = dailyKey(new Date());
      this.show('daily');
    } else if (id === 'dailyStart') {
      snd.play('arma');
      this.scene.start('game', { daily: this.dayKey });
    }
    else if (id === 'glossary') {
      this.glossTab = 'enemies';
      this.show('glossary');
    }
    else if (id === 'newUnit') this.show('confirmNew');
    else if (id === 'quit') this.show('confirmQuit');
    else if (id === 'start' && savedRun()) this.show('confirmRestart');
    else if (id === 'resumeRun' || (id === 'no' && this.screen === 'confirmRestart')) {
      snd.play('arma');
      this.scene.start('game', { hub: true, resume: true });
    } else if (id === 'start' || id === 'practice' || (id === 'yes' && this.screen === 'confirmRestart')) {
      snd.play('arma');
      // «Partida nueva» goes to the Mostrador, where every run starts and ends.
      this.scene.start('game', id === 'practice' ? { sala: 'sala-pruebas' } : { hub: true });
    } else if (id === 'yes' && this.screen === 'confirmNew') {
      // Off to the recycling point: a new run of the same kind (back to the Mostrador if it came from there).
      const data = (this.scene.get('game').sys.settings.data ?? {}) as { hub?: boolean; sala?: string };
      this.scene.stop('game');
      this.scene.start('game', data);
    } else if (id === 'yes') {
      this.scene.stop('game');
      this.scene.start('title');
    }
  }

  /** Builds a screen's menu and draws it; `index` is where the cursor starts. */
  private show(screen: Screen, index = 0): void {
    this.screen = screen;
    if (screen !== 'glossary') this.freshMerits = null;
    if (screen === 'main') {
      // «Glosario» says so when there are achievements nobody has looked at yet.
      const news = profile().unseen.length > 0;
      this.menu = new Menu(this.mainItems().map((it) => ({ ...it, ...(it.id === 'glossary' && news ? { label: glossaryMenuLabel(true) } : {}) })));
    }
    else if (screen === 'options') {
      const s = settings();
      this.menu = new Menu([
        { kind: 'range', id: 'volume', label: OPTION_LABELS.volume, min: 0, max: 10, value: s.volume },
        { kind: 'range', id: 'music', label: OPTION_LABELS.music, min: 0, max: 10, value: s.music },
        { kind: 'toggle', id: 'fullscreen', label: OPTION_LABELS.fullscreen, value: isFullscreen(this.scale) },
        { kind: 'toggle', id: 'shake', label: OPTION_LABELS.shake, value: s.shake },
        { kind: 'toggle', id: 'flashes', label: OPTION_LABELS.flashes, value: !s.flashes },
        { kind: 'toggle', id: 'bigText', label: OPTION_LABELS.bigText, value: s.bigText },
        { kind: 'action', id: 'keys', label: OPTION_LABELS.keys },
        { kind: 'toggle', id: 'rumble', label: OPTION_LABELS.rumble, value: s.rumble },
        { kind: 'toggle', id: 'aimAssist', label: OPTION_LABELS.aimAssist, value: s.aimAssist },
        { kind: 'toggle', id: 'rings', label: OPTION_LABELS.rings, value: s.rings },
        { kind: 'action', id: 'back', label: PAUSE_MENU.back },
      ]);
    } else if (screen === 'keys') {
      const s = settings();
      const lines: MenuItem[] = ACTIONS.map((a) => ({
        kind: 'action',
        id: `key:${a}`,
        label: `${KEYS_ACTIONS[a]}: ${this.waiting === a ? '...' : s.keys[a][0] ? keyLabel(s.keys[a][0]!, s.keyLabels) : KEYS_NONE}`,
      }));
      lines.push({ kind: 'action', id: 'keysReset', label: KEYS_RESET }, { kind: 'action', id: 'back', label: PAUSE_MENU.back });
      this.menu = new Menu(lines);
    } else if (screen === 'inventory') {
      // One line per thing carried (passive items in the order found, the active one, the synergies on), then back.
      const p = this.game_.world.player;
      const lines: MenuItem[] = p.items.map((id) => ({ kind: 'action', id: `item:${id}`, label: ITEMS[id]?.name ?? id }));
      if (p.active) lines.push({ kind: 'action', id: `active:${p.active.id}`, label: ACTIVE_ITEMS[p.active.id]?.name ?? p.active.id });
      for (const id of p.synergies) lines.push({ kind: 'action', id: `syn:${id}`, label: SYNERGIES[id]?.name ?? id });
      lines.push({ kind: 'action', id: 'back', label: PAUSE_MENU.back });
      this.menu = new Menu(lines);
    } else if (screen === 'glossary') {
      // One line per entry of the open tab, then back.
      const lines: MenuItem[] = glossary(profile(), this.glossTab).map((e) => ({ kind: 'action', id: `gloss:${e.id}`, label: e.id }));
      lines.push({ kind: 'action', id: 'back', label: PAUSE_MENU.back });
      this.menu = new Menu(lines);
    } else if (screen === 'daily') {
      this.menu = new Menu([
        { kind: 'action', id: 'dailyStart', label: DAILY_START },
        { kind: 'action', id: 'back', label: PAUSE_MENU.back },
      ]);
    } else if (screen === 'controls' || screen === 'credits' || screen === 'history') this.menu = new Menu([{ kind: 'action', id: 'back', label: PAUSE_MENU.back }]);
    else {
      const t = screen === 'confirmNew' ? CONFIRM_MENU : screen === 'confirmRestart' ? RESTART_MENU : QUIT_MENU;
      this.menu = new Menu([
        { kind: 'action', id: 'no', label: t.no },
        { kind: 'action', id: 'yes', label: t.yes },
      ]);
    }
    this.menu.index = Math.min(index, this.menu.items.length - 1);
    this.paint();
  }

  /** Draws the current screen from scratch (it is small; nothing to keep between frames). */
  private paint(): void {
    for (const o of this.objs) o.destroy();
    this.objs = [];
    this.hinted = device();
    if (this.screen === 'inventory') {
      this.paintInventory();
      return;
    }
    if (this.screen === 'glossary') {
      const p = profile();
      let entries = glossary(p, this.glossTab);
      if (this.glossTab === 'merits') {
        // Seen now: the profile forgets them, but this visit keeps the «Nuevo» marks.
        if (!this.freshMerits) {
          this.freshMerits = [...p.unseen];
          if (p.unseen.length) saveSeenAchievements();
        }
        const fresh = this.freshMerits;
        entries = entries.map((e) => ({ ...e, fresh: fresh.includes(e.id) }));
      }
      paintGlossary(this, this.objs, {
        tab: this.glossTab,
        entries,
        progress: { enemies: glossaryProgress(p, 'enemies'), weapons: glossaryProgress(p, 'weapons'), merits: glossaryProgress(p, 'merits') },
        index: this.menu.index,
        hover: (i) => {
          this.menu.index = i;
          this.paint();
        },
        tabTo: (t) => this.switchTab(t),
        back: () => this.back(),
      });
      return;
    }
    const text = (x: number, y: number, s: string, tint: number, origin = 0.5): Phaser.GameObjects.BitmapText => {
      const t = this.add.bitmapText(x, y, FONT, fontText(s), 8).setOrigin(origin, 0).setTint(tint);
      this.objs.push(t);
      return t;
    };
    const cx = VIEW_W / 2;
    const titleMain = this.mode === 'title' && this.screen === 'main';
    const titles: Record<Screen, string> = {
      main: PAUSE_TITLE,
      daily: DAILY_TITLE,
      history: HISTORY_TITLE,
      glossary: GLOSSARY_TITLE,
      inventory: INVENTORY_TITLE,
      options: OPTIONS_TITLE,
      keys: KEYS_TITLE,
      controls: CONTROLS_TITLE,
      credits: CREDITS_TITLE,
      confirmNew: CONFIRM_TITLE,
      confirmQuit: QUIT_TITLE,
      confirmRestart: RESTART_TITLE,
    };
    const history = this.screen === 'history' ? this.historyRows() : this.screen === 'daily' ? this.dailyRows() : [];
    const keysSub = this.waiting ? keysWaiting(keyWords()) : this.keysNote || KEYS_SUB;
    const subs: Partial<Record<Screen, string>> = {
      history: desktop() ? HISTORY_SUB_DISK : HISTORY_SUB, daily: DAILY_SUB, main: this.subtitle, confirmNew: CONFIRM_TEXT, keys: keysSub,
      confirmQuit: this.screen === 'confirmQuit' ? this.quitText() : '', confirmRestart: restartText(savedRun()?.level ?? 1),
    };
    const sub = titleMain ? '' : subs[this.screen] ?? '';
    const rows = this.screen === 'controls' ? controlsRows(keyboardWords()).length + 1 : this.screen === 'credits' ? CREDITS.length : history.length;
    let h = 44 + (sub ? 12 : 0) + (rows ? rows * 11 + 8 : 0) + this.menu.items.length * 13 + 18;
    let w = this.screen === 'controls' || this.screen === 'credits' || this.screen === 'history' || this.screen === 'daily' ? 360 : PANEL_W;
    // The window's title, twice the size where there is room for it.
    const titleScale = !titleMain && h + FONT_LINE <= VIEW_H - 16 && textWidth(titles[this.screen]) * 2 <= w - 24 ? 2 : 1;
    if (titleScale > 1) h += FONT_LINE;
    let y0 = Math.round((VIEW_H - h) / 2) - 6;
    if (titleMain) {
      // The logo up top, the menu in a narrower panel under it, to the right of the toaster.
      this.drawLogo(cx, 26);
      h = this.menu.items.length * 13 + 30;
      w = 200;
      // (One line more with a run to go on with: it starts higher.)
      y0 = Math.min(112, 242 - h);
    }
    // On the title, the other screens stand to the right, clear of the toaster.
    const x0 = titleMain ? Math.round(cx - w / 2) + 30 : this.mode === 'title' ? Math.max(Math.round(cx - w / 2), VIEW_W - 8 - w) : Math.round(cx - w / 2);
    const mx = x0 + w / 2;
    const tc = titleMain ? cx : mx;
    const g = this.add.graphics();
    this.objs.push(g);
    panel(g, x0, y0, w, h);
    let y = y0 + 12;
    if (!titleMain) {
      sized(text(tc, y, titles[this.screen], GOLD), 8 * titleScale);
      y += 4 + FONT_LINE * titleScale;
      if (sub) {
        text(tc, y, sub, GREY);
        y += 12;
      }
      y += 4;
    }
    if (this.screen === 'controls') {
      const c1 = x0 + 14;
      const c2 = x0 + 120;
      const c3 = x0 + 236;
      text(c2, y, CONTROLS_HEADERS[0], GREY, 0);
      text(c3, y, CONTROLS_HEADERS[1], GREY, 0);
      y += 11;
      for (const [a, k, p] of controlsRows(keyboardWords(), padNames())) {
        text(c1, y, a, CREAM, 0);
        text(c2, y, k, 0xf4f1e8, 0);
        text(c3, y, p, 0x69dbd8, 0);
        y += 11;
      }
      y += 8;
    } else if (this.screen === 'history' || this.screen === 'daily') {
      const col = this.screen === 'daily' ? 110 : 160;
      for (const r of history) {
        text(x0 + 14, y, r.label, CREAM, 0);
        text(r.label ? x0 + col : mx, y, r.text, r.label ? 0xf4f1e8 : GREY, r.label ? 0 : 0.5);
        y += 11;
      }
      y += 8;
    } else if (this.screen === 'credits') {
      CREDITS.forEach((l, i) => {
        text(tc, y, l, i === CREDITS.length - 1 ? GREY : CREAM);
        y += 11;
      });
      y += 8;
    }
    this.menu.items.forEach((it, i) => {
      const on = i === this.menu.index;
      if (on) selected(g, x0 + 16, y - 2, w - 32, 13);
      const t = text(mx, y, (on ? '» ' : '') + Menu.text(it) + (on ? ' «' : ''), on ? GOLD : CREAM);
      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => {
        if (this.menu.index !== i) {
          this.menu.index = i;
          this.paint();
        }
      });
      t.on('pointerdown', () => {
        this.menu.index = i;
        this.apply(this.menu.confirm());
      });
      y += 13;
    });
    // How to use it, along the bottom of the panel (on the title, under it).
    if (titleMain) {
      text(cx, VIEW_H - 24, menuHint(keyWords()), GREY);
      text(6, VIEW_H - 11, TITLE_FOOTER, 0x5a627c, 0);
      const v = `v${__VERSION__}`;
      text(VIEW_W - 6 - textWidth(v), VIEW_H - 11, v, 0x5a627c, 0);
    } else text(tc, y0 + h - 14, menuHint(keyWords()), GREY);
  }

  /**
   * The inventory: on the left, the weapon in hand and the character with what the items have
   * done to each number (green better, red worse, and what it was before), and the synergies on;
   * on the right, what is carried (icon and name) and, under it, the chosen one in full.
   */
  private paintInventory(): void {
    const p = this.game_.world.player;
    const text = (x: number, y: number, s: string, tint: number, origin = 0): Phaser.GameObjects.BitmapText => {
      const t = this.add.bitmapText(x, y, FONT, fontText(s), 8).setOrigin(origin, 0).setTint(tint);
      this.objs.push(t);
      return t;
    };
    const x0 = INVENTORY.x;
    const y0 = INVENTORY.y;
    const W = INVENTORY.w;
    const H = INVENTORY.h;
    const big = settings().bigText;
    const g = this.add.graphics();
    this.objs.push(g);
    panel(g, x0, y0, W, H);
    text(VIEW_W / 2, y0 + 9, INVENTORY_TITLE, GOLD, 0.5);
    text(VIEW_W / 2, y0 + 20, INVENTORY_SUB, GREY, 0.5);
    // A divider between the two columns.
    const rx = x0 + 232;
    groove(g, rx - 8, y0 + 34, H - 64, true);

    // Left: the numbers.
    const lx = x0 + 10;
    let y = y0 + 36;
    const rows = (list: StatRow[]): void => {
      for (const r of list) {
        text(lx, y, r.label, CREAM);
        text(lx + 92, y, r.now, r.delta > 0 ? 0x7ef0a0 : r.delta < 0 ? 0xe0453b : 0xf4f1e8);
        if (r.delta !== 0) text(lx + 150, y, `${INVENTORY_BEFORE} ${r.base}`, GREY);
        y += 10;
      }
    };
    text(lx, y, `${INVENTORY_WEAPON} · ${p.weapon.def.name}`, GOLD);
    y += 12;
    rows(weaponStatRows(p.weapon.base, p.weapon.def));
    y += 6;
    text(lx, y, p.def.name, GOLD);
    y += 12;
    rows(characterStatRows(p.base.def, p.def));
    rows(meritRows(p.def, p.merit ?? 0));
    y += 6;
    text(lx, y, INVENTORY_SYNERGIES, GOLD);
    y += 12;
    if (p.synergies.length === 0) text(lx, y, INVENTORY_NO_SYNERGY, GREY);
    else text(lx, y, p.synergies.map((id) => SYNERGIES[id]?.name ?? id).join(' · '), 0x69dbd8).setMaxWidth(212);

    // Right: what is carried, a window of 6 lines round the chosen one.
    let ry = y0 + 36;
    const things = this.menu.items.filter((it) => it.id !== 'back');
    text(rx, ry, `${INVENTORY_ITEMS} (${p.items.length})`, GOLD);
    ry += 13;
    if (things.length === 0) text(rx, ry + 2, INVENTORY_EMPTY, GREY);
    const VISIBLE = big ? INVENTORY.visibleBig : INVENTORY.visible;
    const first = Math.max(0, Math.min(things.length - VISIBLE, this.menu.index - (big ? 0 : 2)));
    things.slice(first, first + VISIBLE).forEach((it, k) => {
      const i = first + k;
      const on = i === this.menu.index;
      const [kind, id] = it.id.split(':') as [string, string];
      const sprite = kind === 'item' ? ITEMS[id]?.sprite : kind === 'active' ? ACTIVE_ITEMS[id]?.sprite : undefined;
      if (on) selected(g, rx - 3, ry - 1, W - (rx - x0) - 8, INVENTORY.rowH);
      if (sprite) this.objs.push(this.add.image(rx + 8, ry + 8, sprite).setOrigin(0.5, 0.5));
      const t = text(rx + 20, ry + 4, it.label + (kind === 'active' ? ` (${keyWords().use.own})` : ''), on ? GOLD : kind === 'syn' ? 0x69dbd8 : CREAM);
      t.setInteractive({ useHandCursor: true }).on('pointerover', () => {
        if (this.menu.index !== i) {
          this.menu.index = i;
          this.paint();
        }
      });
      ry += INVENTORY.rowH;
    });
    if (first + VISIBLE < things.length) text(rx + 20, ry - 3, '...', GREY);
    // More than fits: a scroll bar on the right edge says how much and where.
    if (things.length > VISIBLE) {
      const top = y0 + 36 + 13;
      const track = VISIBLE * INVENTORY.rowH;
      const thumb = Math.max(6, Math.round((track * VISIBLE) / things.length));
      const at = top + Math.round(((track - thumb) * first) / (things.length - VISIBLE));
      scrollBar(g, x0 + W - 10, top, track, at, thumb);
    }

    // Under the list: the chosen one in full.
    const sel = this.menu.current;
    const dy = y0 + 36 + INVENTORY.listHead + VISIBLE * INVENTORY.rowH + 6;
    if (sel.id.includes(':')) {
      const [kind, id] = sel.id.split(':') as [string, string];
      let name = '';
      let sprite = '';
      let edge = GOLD;
      let desc = '';
      let lines: EffectLine[] = [];
      if (kind === 'item' && ITEMS[id]) {
        name = ITEMS[id].name;
        sprite = ITEMS[id].sprite;
        desc = ITEMS[id].description;
        lines = modifierLines(ITEMS[id].mod);
      } else if (kind === 'active' && ACTIVE_ITEMS[id]) {
        const a = ACTIVE_ITEMS[id];
        name = a.name;
        sprite = a.sprite;
        edge = 0x69dbd8;
        desc = a.description;
        lines = [...activeLines(a, keyWords()), ...(a.singleUse ? [] : [{ text: inventoryBatteries(p.active?.charge ?? 0, a.charges), good: (p.active?.charge ?? 0) >= a.charges }])];
      } else if (kind === 'syn' && SYNERGIES[id]) {
        name = SYNERGIES[id].name;
        edge = 0x69dbd8;
        desc = SYNERGIES[id].text;
        lines = modifierLines(SYNERGIES[id].mod);
      }
      // Big: the list already says what kind of thing it is, so the window leaves that line out.
      if (big) this.paintBigCard(sprite, name, '', desc, lines, edge);
      else {
        well(g, rx - 3, dy - 3, W - (rx - x0) - 8, H - (dy - y0) - 24);
        const d = text(rx + 2, dy, desc, CREAM).setMaxWidth(W - (rx - x0) - 16);
        let ly = dy + Math.ceil(d.getTextBounds(true).global.height) + 4;
        for (const l of lines) {
          text(rx + 2, ly, l.text, l.good ? 0x7ef0a0 : 0xe0453b);
          ly += 10;
        }
      }
    }

    // Back, and how to use it.
    const back = this.menu.items.length - 1;
    const on = this.menu.index === back;
    const b = text(VIEW_W / 2, y0 + H - 26, (on ? '» ' : '') + PAUSE_MENU.back + (on ? ' «' : ''), on ? GOLD : CREAM, 0.5);
    b.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.back());
    text(VIEW_W / 2, y0 + H - 14, menuHint(keyWords()), GREY, 0.5);
  }

  /**
   * The big description window (texto grande) for the thing chosen in the inventory, over the
   * bottom of the panel: the same window that comes up when it is picked up.
   */
  private paintBigCard(sprite: string, name: string, kind: string, description: string, effects: EffectLine[], edge: number): void {
    const L = cardLayout(fontText(name), fontText(kind), fontText(description), effects.map((e) => fontText(e.text)), 2);
    const { x, y } = inventoryCardAt(L.w, L.h);
    const g = this.add.graphics();
    this.objs.push(g);
    card(g, x, y, L.w, L.h, edge, 1);
    well(g, x + L.well.x, y + L.well.y, L.well.w, L.well.h);
    if (sprite) this.objs.push(this.add.image(x + L.icon.x, y + L.icon.y, sprite).setOrigin(0.5, 0.5).setScale(2));
    const put = (t: { text: string; x: number; y: number }, tint: number): void => {
      this.objs.push(this.add.bitmapText(x + t.x, y + t.y, face(L.size), t.text, L.size).setTint(tint));
    };
    put(L.name, GOLD);
    if (L.kind.text) put(L.kind, GREY);
    put(L.desc, CREAM);
    for (const e of L.effects) put(e, effects[e.index]!.good ? 0x7ef0a0 : 0xe0453b);
  }

  /** «Garantía Expirada» as the shop's enamelled sign (src/art/logo.ts), and the tagline. */
  private drawLogo(cx: number, y: number): void {
    if (!this.textures.exists('logotipo')) addCanvasTexture(this, 'logotipo', makeLogo(TITLE));
    const logo = this.add.image(cx, y - 8, 'logotipo').setOrigin(0.5, 0);
    const tag = this.add.bitmapText(cx, y + 46, FONT, fontText(TITLE_TAGLINE), 8).setOrigin(0.5, 0).setTint(CREAM);
    this.objs.push(logo, tag);
  }

  /** The record of past runs, as lines (or a single one when there is none yet). */
  /** The day's bulletin: what the challenge is, how it went today, and the foot. */
  private dailyRows(): { label: string; text: string }[] {
    const p = profile();
    const key = this.dayKey;
    const rec = p.dailies[key];
    return [
      ...dailyLines({
        key,
        weekday: dayOfWeek(key),
        number: dailyNumber(key),
        character: CHARACTERS[DAILY_CHARACTER]?.name ?? DAILY_CHARACTER,
        gift: giftName(key),
        best: rec ?? null,
        streak: dailyStreak(p.dailies, key),
      }),
      { label: '', text: DAILY_FOOT },
    ];
  }

  private historyRows(): { label: string; text: string }[] {
    const p = profile();
    if (p.runs === 0) return [{ label: '', text: HISTORY_EMPTY }];
    const c = topCause(p);
    return historyLines({
      runs: p.runs,
      downs: p.downs,
      floorsCleared: p.floorsCleared,
      bestFloorSeconds: p.bestFloorSeconds,
      bossesBeaten: Object.values(p.bosses).reduce((a, b) => a + b, 0),
      kills: p.kills,
      coupons: p.coupons,
      longestRun: p.longestRun,
      found: p.found.items.filter((id) => FINDABLE_ITEMS.includes(id)).length + p.found.actives.filter((id) => FINDABLE_ACTIVES.includes(id)).length,
      findable: FINDABLE_ITEMS.length + FINDABLE_ACTIVES.length,
      weapons: p.found.weapons.filter((id) => FINDABLE_WEAPONS.includes(id)).length,
      findableWeapons: FINDABLE_WEAPONS.length,
      cause: c ? { text: downCause(c.by, c.how), times: c.times } : null,
    });
  }

  update(time: number): void {
    // The toaster on the title screen bobs a little, as if it still had a spring in it.
    if (this.hero) this.hero.setY(VIEW_H - 30 - (Math.sin(time / 500) > 0.6 ? 3 : 0));
    // The pad: d-pad or left stick to choose, A to accept, B to go back, Start to continue.
    const pad = readPad();
    // The hints name what is in hands: the keys or the buttons.
    if (device() !== this.hinted) this.paint();
    if (!pad) return;
    const now = pad.buttons.map((b) => b.pressed);
    const hit = (i: number): boolean => !!now[i] && !this.padPrev[i];
    const ay = pad.axes[1] ?? 0;
    const ax = pad.axes[0] ?? 0;
    const dir = now[PAD.up] || ay < -0.6 ? -1 : now[PAD.down] || ay > 0.6 ? 1 : now[PAD.left] || ax < -0.6 ? -2 : now[PAD.right] || ax > 0.6 ? 2 : 0;
    // Held down, it repeats, as a key does (the glossary is long).
    if (dir !== this.padDirPrev) this.padRepeat = time + PAD_REPEAT.first;
    const again = dir === this.padDirPrev && time >= this.padRepeat;
    if (again) this.padRepeat = time + PAD_REPEAT.next;
    if (dir !== 0 && !this.waiting && (dir !== this.padDirPrev || again)) {
      if (Math.abs(dir) === 1) this.move(dir);
      else this.side(Math.sign(dir));
    }
    this.padDirPrev = dir;
    if (hit(PAD.b)) this.back();
    else if (this.waiting) {
      // Waiting for a key: only the keyboard has those.
    } else if (hit(PAD.a)) this.apply(this.menu.confirm());
    else if (hit(PAD.start)) {
      if (this.mode === 'pause') this.resume();
      else this.apply(this.menu.confirm());
    }
    this.padPrev = now;
  }
}

/** The title screen: the menus of the pause scene with their own first screen. */
export class TitleScene extends PauseScene {
  constructor() {
    super('title', 'title');
  }
}
