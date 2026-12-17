// What the window may read: the files of the built game (escritorio/app/juego) and nothing else.
import { join, normalize, sep } from 'node:path';

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json',
  png: 'image/png',
  txt: 'text/plain; charset=utf-8',
};

/** Nothing from outside, whatever the page asks for. (Phaser turns its pictures into blob: and data:.) */
export const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export function contentType(file: string): string {
  return TYPES[file.slice(file.lastIndexOf('.') + 1).toLowerCase()] ?? 'application/octet-stream';
}

/** The file `url` asks for inside `dir`, or null if it points anywhere else. */
export function fileFor(dir: string, url: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(new URL(url).pathname);
  } catch {
    return null;
  }
  if (path.includes('\0') || path.includes('\\')) return null;
  const root = normalize(dir);
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  return file.startsWith(root.endsWith(sep) ? root : root + sep) ? file : null;
}

/** The game's own addresses; the rest are refused before they leave the computer. */
export function isOurs(url: string): boolean {
  return /^(juego|blob|data|devtools):/.test(url);
}

const VIEW = { w: 480, h: 270 };
/** The window's first size: the game at the largest whole number of times that leaves some desk around it. */
export function firstSize(area: { width: number; height: number }): { width: number; height: number } {
  const n = Math.max(1, Math.floor(Math.min((area.width * 0.95) / VIEW.w, (area.height * 0.92) / VIEW.h)));
  return { width: VIEW.w * n, height: VIEW.h * n };
}
