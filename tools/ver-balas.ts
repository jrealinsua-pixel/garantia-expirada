// Every bullet, puddle and frost patch on one sheet, drawn at 6x on the floor colours of three
// plants: to look at them without playing. `node tools/ver-balas.ts [salida.png [clave,clave…]]`
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { MATERIALS as M } from '../src/art/paleta.ts';
import { ENEMY_SHOT_SHEETS } from './sprites/balas-enemigas-nuevo.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const out = process.argv[2] ?? 'capturas/ver-balas.png';
const Z = process.argv[3] ? 10 : 6;
const W = 1500;
const sheets = allSheets();
const keys = Object.keys(sheets).filter((k) => k.startsWith('bala-') || k in ENEMY_SHOT_SHEETS).filter((k) => !process.argv[3] || process.argv[3].split(',').includes(k));
const floors: RGBA[] = [M.suelo[2]!, M.tecnico[2]!, M.moqueta[2]!];
const spots: Array<{ key: string; x: number; y: number }> = [];
let x = 8, y = 8, rowH = 0;
for (const key of keys) {
  const c = sheets[key]!.canvas;
  if (x + c.w * Z > W) { x = 8; y += rowH + 12; rowH = 0; }
  spots.push({ key, x, y });
  x += c.w * Z + 20;
  rowH = Math.max(rowH, c.h * Z);
}
const cv = new Canvas(W, y + rowH + 8);
for (let j = 0; j < cv.h; j++) for (let i = 0; i < W; i++) cv.put(i, j, floors[Math.floor((i * 3) / W)]!);
for (const s of spots) {
  const c = sheets[s.key]!.canvas;
  for (let j = 0; j < c.h * Z; j++) for (let i = 0; i < c.w * Z; i++) {
    const p = c.get(Math.floor(i / Z), Math.floor(j / Z));
    if (p[3] > 0) cv.set(s.x + i, s.y + j, p);
  }
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, encodePng(cv));
console.log(`${out}: ${keys.map((k) => `${k} ${sheets[k]!.canvas.w}x${sheets[k]!.canvas.h}`).join(', ')}`);
