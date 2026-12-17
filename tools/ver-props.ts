// Every thing that stands in a room (or the sheets named) on one sheet, drawn big on the floor colour
// of its own plant: to look at them without playing.
// `node tools/ver-props.ts [salida.png [clave,clave…|prefijo* [zoom]]]`
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { MATERIALS as M } from '../src/art/paleta.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const out = process.argv[2] ?? 'capturas/ver-props.png';
const Z = Number(process.argv[4] ?? 5);
const W = 1500;
const DEFAULT = [
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => ['caja', 'barril', 'carrito', 'mesa'].map((k) => (n === 1 ? k : `${k}-${n}`))),
  'regleta', 'garrafa', 'estanteria', 'estanteria-caida-lado', 'estanteria-caida-frente', 'estanteria-caida-espalda', 'estanteria-monton',
];
const sheets = allSheets();
const asked = process.argv[3]?.split(',').flatMap((k) => (k.endsWith('*') ? Object.keys(sheets).filter((s) => s.startsWith(k.slice(0, -1))) : [k]));
const keys = asked ?? DEFAULT;
/** Mid floor tone of each plant (its laminate, carpet, tiles…), by the sheet's suffix. */
const FLOORS: Record<string, RGBA> = { 1: M.suelo[2]!, 2: M.tecnico[2]!, 3: [84, 70, 96, 255], 4: M.moqueta[2]!, 5: M.linoleo[2]!, 6: M.baldosa[2]! };
const spots: Array<{ key: string; x: number; y: number }> = [];
let x = 8, y = 8, rowH = 0;
for (const key of keys) {
  const c = sheets[key]!.canvas;
  if (x + c.w * Z > W && x > 8) { x = 8; y += rowH + 12; rowH = 0; }
  spots.push({ key, x, y });
  x += c.w * Z + 16;
  rowH = Math.max(rowH, c.h * Z);
}
const cv = new Canvas(W, y + rowH + 8, M.suelo[2]!);
for (const s of spots) {
  const c = sheets[s.key]!.canvas;
  const floor = FLOORS[/-(\d)$/.exec(s.key)?.[1] ?? '1']!;
  cv.rect(s.x - 4, s.y - 4, c.w * Z + 8, c.h * Z + 8, floor);
  for (let j = 0; j < c.h * Z; j++) for (let i = 0; i < c.w * Z; i++) {
    const p = c.get(Math.floor(i / Z), Math.floor(j / Z));
    if (p[3] > 0) cv.set(s.x + i, s.y + j, p);
  }
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, encodePng(cv));
console.log(`${out}: ${keys.map((k) => `${k} ${sheets[k]!.canvas.w}x${sheets[k]!.canvas.h}`).join(', ')}`);
