// Any sprite sheets, frame by frame, at 4x on the floor of a plant, to look at them without playing.
// `node tools/ver-hoja.ts clave[,clave…] [salida.png] [material del suelo]`
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Canvas } from '../src/art/canvas.ts';
import { MATERIALS as M, type Material } from '../src/art/paleta.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const keys = (process.argv[2] ?? 'fuente-agua').split(',');
const out = process.argv[3] ?? 'capturas/ver-hoja.png';
const floor = M[(process.argv[4] ?? 'moqueta') as Material][2]!;
const Z = 4;
const W = 1500;
const sheets = allSheets();
const spots: Array<{ key: string; f: number; x: number; y: number }> = [];
let x = 4, y = 4, row = 0;
for (const key of keys) {
  const s = sheets[key];
  if (!s) throw new Error(`No hay hoja ${key}`);
  for (let f = 0; f < s.canvas.w / s.frameW; f++) {
    if (x + s.frameW * Z > W) { x = 4; y += row + 4; row = 0; }
    spots.push({ key, f, x, y });
    x += s.frameW * Z + 4;
    row = Math.max(row, s.frameH * Z);
  }
}
const cv = new Canvas(W, y + row + 4, floor);
for (const s of spots) {
  const { canvas, frameW, frameH } = sheets[s.key]!;
  for (let j = 0; j < frameH * Z; j++) for (let i = 0; i < frameW * Z; i++) {
    const p = canvas.get(s.f * frameW + Math.floor(i / Z), Math.floor(j / Z));
    if (p[3] > 0) cv.set(s.x + i, s.y + j, p);
  }
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, encodePng(cv));
console.log(`${out}: ${spots.length} fotogramas`);
