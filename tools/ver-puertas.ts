// M14c (a8h): las puertas de las seis plantas en una lámina a 3×: arriba, abiertas; abajo, cerradas.
// node tools/ver-puertas.ts <archivo.png>
import { writeFileSync } from 'node:fs';
import { ROOMS } from '../src/data/rooms.ts';
import { buildRoom } from '../src/sim/room.ts';
import { paintRoom } from '../src/art/room.ts';
import { Canvas, scaled } from '../src/art/canvas.ts';
import { HOUSING, makeShutterFrames } from './sprites/persianas-nuevo.ts';
import { encodePng } from './sprites/png.ts';

const out = process.argv[2] ?? 'capturas/puertas.png';
// Each doorway with 14 px of wall round it: north, west, east, south.
const COL = [0, 84, 140, 196];
const sheet = new Canvas(284 * 2, 84 * 6, [20, 15, 32, 255]);
for (let level = 1; level <= 6; level++) {
  const art = paintRoom({ ...buildRoom(ROOMS['carga-descarga']!, ['N', 'S', 'E', 'W']), level }, 'puertas');
  for (const shut of [false, true]) {
    const S = art.canvas.clone();
    for (const d of art.doors) {
      const s = makeShutterFrames(d.w, d.h, level);
      const rows = shut ? d.h : HOUSING;
      for (let y = 0; y < rows; y++) for (let x = 0; x < d.w; x++) S.put(d.x + x, d.y + y, s.get((shut ? 0 : d.w) + x, y));
    }
    for (const d of art.doors) {
      const i = ['N', 'W', 'E', 'S'].indexOf(d.dir);
      const x0 = d.x - 14;
      const y0 = d.y - 14;
      for (let y = 0; y < d.h + 28; y++) {
        for (let x = 0; x < d.w + 28; x++) {
          if (x0 + x < 0 || y0 + y < 0 || x0 + x >= S.w || y0 + y >= S.h) continue;
          sheet.put((shut ? 284 : 0) + COL[i]! + x, (level - 1) * 84 + 4 + y, S.get(x0 + x, y0 + y));
        }
      }
    }
  }
}
writeFileSync(out, encodePng(scaled(sheet, 3)));
