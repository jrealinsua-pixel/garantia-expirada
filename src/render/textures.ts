// Turns the shared pixel Canvas into Phaser textures, and registers the bitmap font.
import { Canvas } from '../art/canvas.ts';
import { buildBigFontAtlas, buildFontAtlas, FONT_H, FONT_LINE } from '../art/font.ts';

export const FONT = 'letra-pequena';
/** The same letters drawn for twice the size, smoothed (same advances, so layouts do not change). */
export const FONT_BIG = 'letra-grande';

/** The face to draw a text of `size` px with: 16 and up have their own. */
export const face = (size: number): string => (size >= FONT_H * 2 ? FONT_BIG : FONT);

/** Changes the size of a text, and its face with it. */
export function sized(t: Phaser.GameObjects.BitmapText, size: number): Phaser.GameObjects.BitmapText {
  return t.setFont(face(size), size);
}

export function canvasToHtml(cv: Canvas): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = cv.w;
  el.height = cv.h;
  const ctx = el.getContext('2d')!;
  const img = ctx.createImageData(cv.w, cv.h);
  let o = 0;
  for (let y = 0; y < cv.h; y++) {
    for (let x = 0; x < cv.w; x++) {
      const c = cv.p[y]![x]!;
      img.data[o++] = c[0];
      img.data[o++] = c[1];
      img.data[o++] = c[2];
      img.data[o++] = c[3];
    }
  }
  ctx.putImageData(img, 0, 0);
  return el;
}

export function addCanvasTexture(scene: Phaser.Scene, key: string, cv: Canvas): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvasToHtml(cv));
}

/** Soft floor shadow (pixel ellipse) of the given radii. */
export function shadowTexture(scene: Phaser.Scene, rx: number, ry: number): string {
  const key = `sombra-${rx}x${ry}`;
  if (scene.textures.exists(key)) return key;
  const cv = new Canvas(rx * 2 + 1, ry * 2 + 1);
  for (let y = 0; y <= ry * 2; y++) {
    for (let x = 0; x <= rx * 2; x++) {
      if (((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2 <= 1) cv.set(x, y, [8, 6, 16, 105]);
    }
  }
  addCanvasTexture(scene, key, cv);
  return key;
}

export function registerFont(scene: Phaser.Scene): void {
  registerFace(scene, FONT, buildFontAtlas(), 1);
  registerFace(scene, FONT_BIG, buildBigFontAtlas(), 2);
}

/** Registers an atlas as a bitmap font; `k` is how many times the base size it is drawn at. */
function registerFace(scene: Phaser.Scene, key: string, atlas: ReturnType<typeof buildFontAtlas>, k: number): void {
  const { canvas, cells } = atlas;
  addCanvasTexture(scene, key, canvas);
  let xml = `<font><info face="${key}" size="${FONT_H * k}"/><common lineHeight="${FONT_LINE * k}"/><chars>`;
  xml += `<char id="32" x="0" y="0" width="0" height="0" xoffset="0" yoffset="0" xadvance="${3 * k}"/>`;
  for (const [ch, c] of cells) {
    xml += `<char id="${ch.codePointAt(0)}" x="${c.x}" y="0" width="${c.w}" height="${(FONT_H + 2) * k}" xoffset="0" yoffset="0" xadvance="${c.w - k}"/>`;
  }
  xml += '</chars></font>';
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const frame = scene.textures.getFrame(key);
  const data = Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(doc, frame, 0, 0);
  scene.cache.bitmapFont.add(key, { data, texture: key, frame: null });
}
