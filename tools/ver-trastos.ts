// M14c (a9a): los trastos de cada planta (src/art/decor.ts) sobre su propio suelo, en una lámina a 4×; una fila por planta.
// node tools/ver-trastos.ts <archivo.png>
import { writeFileSync } from 'node:fs';
import { ROOMS } from '../src/data/rooms.ts';
import { buildRoom } from '../src/sim/room.ts';
import { Rng } from '../src/sim/rng.ts';
import { JUNK, junk, putPiece } from '../src/art/decor.ts';
import { paintRoom } from '../src/art/room.ts';
import { Canvas, scaled } from '../src/art/canvas.ts';
import { encodePng } from './sprites/png.ts';

const out = process.argv[2] ?? 'capturas/trastos.png';
const W = 26 * 12;
const sheet = new Canvas(W, 26 * 6, [20, 15, 32, 255]);
for (let level = 1; level <= 6; level++) {
  const floor = paintRoom({ ...buildRoom(ROOMS['carga-descarga']!), level }, 'trastos').canvas;
  const y0 = (level - 1) * 26;
  for (let y = 0; y < 25; y++) for (let x = 0; x < W; x++) sheet.put(x, y0 + y, floor.get(48 + x, 6 * 24 + y));
  const rng = new Rng('lamina' + level);
  JUNK[level - 1]!.forEach((j, i) => {
    for (let n = 0; n < 2; n++) {
      let p = junk(rng, level);
      while (p.name !== j.name) p = junk(rng, level);
      putPiece(sheet, p, (i * 2 + n) * 26 + 2, y0 + 21 - p.canvas.h);
    }
  });
}
writeFileSync(out, encodePng(scaled(sheet, 4)));
