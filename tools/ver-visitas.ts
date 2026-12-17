// M14 (p1): los personajes de visita (sus dos fotogramas) junto a la Tostadora y el Chatarrero, a 6×.
// node tools/ver-visitas.ts <archivo.png>
import { writeFileSync } from 'node:fs';
import { Canvas, scaled } from '../src/art/canvas.ts';
import { MATERIALS } from '../src/art/paleta.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const sheets = allSheets();
const cv = new Canvas(440, 64, MATERIALS.suelo[2]);
let x = 4;
for (const k of ['visita-buzon', 'visita-regalo', 'visita-fichador', 'visita-mochila', 'visita-cajero', 'pedido']) {
  const s = sheets[k]!;
  cv.blit(s.canvas, x, 58 - s.frameH);
  x += s.canvas.w + 4;
}
for (const k of ['objeto-carta-certificada', 'objeto-lazo-reutilizado', 'objeto-horas-extra', 'objeto-casco-talla-unica']) {
  cv.blit(sheets[k]!.canvas, x, 20);
  x += 18;
}
cv.blit(sheets['tostadora']!.canvas, x, 58 - sheets['tostadora']!.frameH);
writeFileSync(process.argv[2] ?? 'capturas/visitas.png', encodePng(scaled(cv, 4)));
