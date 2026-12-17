// Any sheets of the game, side by side and enlarged, over the warehouse's floor: to look at a drawing on its own.
// node tools/ver-hojas.ts <out.png> <scale> <key>… (a key may end in «*»)
import { writeFileSync } from 'node:fs';
import { Canvas } from '../src/art/canvas.ts';
import { MATERIALS } from '../src/art/paleta.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const [out, k, ...keys] = process.argv.slice(2);
if (!out || !Number(k) || !keys.length) throw new Error('node tools/ver-hojas.ts <salida.png> <escala> <hoja>…');
const scale = Number(k);
const sheets = allSheets();
const found = Object.keys(sheets).filter((s) => keys.some((q) => (q.endsWith('*') ? s.startsWith(q.slice(0, -1)) : s === q)));
const WIDTH = 240;
const GAP = 4;
// In rows, as many as fit.
let x = GAP;
let y = GAP;
let tall = 0;
const at = found.map((s) => {
  const c = sheets[s]!.canvas;
  if (x + c.w + GAP > WIDTH && x > GAP) [x, y, tall] = [GAP, y + tall + GAP, 0];
  const spot = { c, x, y };
  x += c.w + GAP;
  tall = Math.max(tall, c.h);
  return spot;
});
const cv = new Canvas(WIDTH * scale, (y + tall + GAP) * scale);
for (let j = 0; j < cv.h; j++) for (let i = 0; i < cv.w; i++) cv.put(i, j, MATERIALS.suelo[2]!);
for (const s of at) {
  for (let j = 0; j < s.c.h * scale; j++) {
    for (let i = 0; i < s.c.w * scale; i++) {
      const c = s.c.get(Math.floor(i / scale), Math.floor(j / scale));
      if (c[3]) cv.put(s.x * scale + i, s.y * scale + j, c);
    }
  }
}
writeFileSync(out, encodePng(cv));
console.log(found.join(' '));
