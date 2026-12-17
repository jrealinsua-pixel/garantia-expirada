// M14c (a9c): las piezas del Mostrador y las máquinas (todos sus fotogramas), sobre el suelo del almacén, en una lámina a 4×.
// node tools/ver-mostrador.ts <archivo.png>
import { writeFileSync } from 'node:fs';
import { Canvas, scaled } from '../src/art/canvas.ts';
import { MATERIALS } from '../src/art/paleta.ts';
import { allSheets } from './sprites/build.ts';
import { encodePng } from './sprites/png.ts';

const ROWS = [
  ['caja-devoluciones', 'chatarrero', 'mostrador'],
  ['turnos', 'archivador', 'poste', 'telefono', 'cita-previa', 'cartel-mercancia'],
  ['tablon', 'fichas-tablon', 'cinta-cola', 'cita-marcas', 'cita-sello'],
  ['autocobro', 'cortinas'],
  ['montacargas', 'montacargas-servicio'],
  ['cinta-almacen'],
];
const sheets = allSheets();
const heights = ROWS.map((r) => Math.max(...r.map((k) => sheets[k]!.frameH)) + 6);
const width = Math.max(...ROWS.map((r) => r.reduce((w, k) => w + sheets[k]!.canvas.w + 6, 6)));
const cv = new Canvas(width, heights.reduce((a, b) => a + b, 4), MATERIALS.suelo[2]);
let y = 4;
ROWS.forEach((r, i) => {
  let x = 6;
  for (const k of r) {
    const c = sheets[k]!.canvas;
    cv.blit(c, x, y + heights[i]! - 6 - c.h);
    x += c.w + 6;
  }
  y += heights[i]!;
});
writeFileSync(process.argv[2] ?? 'capturas/mostrador-piezas.png', encodePng(scaled(cv, 4)));
