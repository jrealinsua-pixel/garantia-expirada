// Where the game runs (M15): in a browser tab, or in the desktop version's window (escritorio/),
// which hands it files on disk, a real full screen and a way out. Everything that differs
// between the two is here; the rest of the game does not know.

/** What escritorio/src/preload.ts leaves on `window`. In a browser there is none. */
export interface DesktopBridge {
  /** A saved text, or null. */
  load(key: string): string | null;
  /** Keeps a text on disk; null erases it. False if the disk refused. */
  save(key: string, text: string | null): boolean;
  isFullscreen(): boolean;
  setFullscreen(on: boolean): void;
  /** F11 or the system changed it: the options show it. */
  onFullscreen(told: (on: boolean) => void): void;
  quit(): void;
}

export function desktop(): DesktopBridge | null {
  return (globalThis as { __GE_ESCRITORIO__?: DesktopBridge }).__GE_ESCRITORIO__ ?? null;
}

/** A saved text, or null if there is none or storage is blocked. */
export function loadText(key: string): string | null {
  try {
    const d = desktop();
    return d ? d.load(key) : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Keeps a text between games; null erases it. If storage is blocked it lasts until the game is closed. */
export function saveText(key: string, text: string | null): void {
  try {
    const d = desktop();
    if (d) d.save(key, text);
    else if (text === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, text);
  } catch {
    // Private mode, blocked storage or a full disk: kept in memory only.
  }
}

export function isFullscreen(scale: Phaser.Scale.ScaleManager): boolean {
  return desktop()?.isFullscreen() ?? scale.isFullscreen;
}

/** The browser only allows it after a key or a click (never from a gamepad); the desktop window, always. */
export function setFullscreen(scale: Phaser.Scale.ScaleManager, on: boolean): void {
  const d = desktop();
  if (d) d.setFullscreen(on);
  else if (on) scale.startFullscreen();
  else scale.stopFullscreen();
}
