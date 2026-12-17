// M14c (a9d): lo pequeño del suelo (src/art/suelo.ts) sobre el de cada planta, a 4×, una fila por planta:
// todos los restos, el cable, la pintura (palabra, flechas, zona), el felpudo y un trozo de alfombra.
// node tools/ver-suelo.ts <archivo.png>
import { writeFileSync } from 'node:fs';
import { Canvas, hx, scaled } from '../src/art/canvas.ts';
import { paintRoom } from '../src/art/room.ts';
import * as F from '../src/art/suelo.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildRoom } from '../src/sim/room.ts';
import { encodePng } from './sprites/png.ts';

const W = 384;
const H = 60;
const sheet = new Canvas(W, H * 6, [20, 15, 32, 255]);
F.FLOOR_LOOKS.forEach((look, k) => {
  const floor = paintRoom({ ...buildRoom(ROOMS['carga-descarga']!), level: k + 1 }, 'suelo').canvas;
  const row = new Canvas(W, H - 2);
  for (let y = 0; y < row.h; y++) for (let x = 0; x < W; x++) row.put(x, y, floor.get(168 + ((x + 24) % 96), 144 + (y % 48)));
  const rng = new Rng('lamina' + k);
  let x = 6;
  for (const l of [F.RECEIPT, ...look.litter]) {
    for (let i = 0; i < l.art.length; i++) {
      const p = F.litterPiece(rng, { name: l.name, art: [l.art[i]!] });
      F.putLitter(row, p, x, 6 + (i % 3) * 9);
      if (i % 3 === 2 || i === l.art.length - 1) x += 14;
    }
  }
  F.putLitter(row, F.cable(rng), x + 4, 6);
  F.floorWord(row, 8, 42, look.bays[0]!, look.paint);
  F.chevrons(row, 130, 14, 'N', look.paint);
  F.bay(row, 150, 6, 90, 42, look.bays[1]!, look.paint);
  F.doormat(row, 250, 18, 52, look.mat[0], hx(look.mat[1]), hx(look.mat[2]), hx(look.mat[3]));
  F.carpet(row, 316, 4, 44, 48, hx(look.carpet[0]), hx(look.carpet[1]));
  sheet.blit(row, 0, k * H);
});
writeFileSync(process.argv[2] ?? 'capturas/suelo.png', encodePng(scaled(sheet, 4)));
