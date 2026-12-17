// The desktop version's saves (M15): one text file per key in a folder of the user's. No
// Electron here, so the tests run it on their own.
import { closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** What can be kept. Anything else is not the game's. */
const FILES: Record<string, string> = {
  'garantia-expirada/perfil': 'perfil.json',
  'garantia-expirada/partida': 'partida.json',
  'garantia-expirada/opciones': 'opciones.json',
  ventana: 'ventana.json',
};

function readWhole(file: string): string | null {
  try {
    const text = readFileSync(file, 'utf8');
    JSON.parse(text);
    return text;
  } catch {
    return null;
  }
}

export class Disk {
  readonly dir: string;
  constructor(dir: string) {
    this.dir = dir;
  }

  private path(key: string): string | null {
    const name = Object.hasOwn(FILES, key) ? FILES[key] : undefined;
    return name ? join(this.dir, name) : null;
  }

  /** The text kept under `key`; if its file is cut short or scrambled, the copy before it. */
  load(key: string): string | null {
    const file = this.path(key);
    return file ? readWhole(file) ?? readWhole(file + '.anterior') : null;
  }

  /**
   * Keeps `text` (null erases it, with its copy: a run that is over must not come back). It is
   * written aside and renamed, so a power cut leaves the old file or the new one, never half of
   * one: this is a game about appliances that die.
   */
  save(key: string, text: string | null): boolean {
    const file = this.path(key);
    if (!file) return false;
    try {
      if (text === null) {
        rmSync(file, { force: true });
        rmSync(file + '.anterior', { force: true });
        return true;
      }
      mkdirSync(this.dir, { recursive: true });
      const aside = file + '.nuevo';
      const fd = openSync(aside, 'w');
      try {
        writeFileSync(fd, text);
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      // (Only a whole file is worth being the copy.)
      if (existsSync(file) && readWhole(file) !== null) copyFileSync(file, file + '.anterior');
      renameSync(aside, file);
      return true;
    } catch {
      return false;
    }
  }
}
