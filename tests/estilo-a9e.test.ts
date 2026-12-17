// M14c (a9e): what stands, lies or runs in the bosses' rooms, in the new style (tools/sprites/salas-jefe.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Canvas, type RGBA } from '../src/art/canvas.ts';
import { MATERIALS, contrast, luminance } from '../src/art/paleta.ts';
import { PROPS } from '../src/data/props.ts';
import { allSheets } from '../tools/sprites/build.ts';

const sheets = allSheets();
const frames = (key: string): Canvas[] => {
  const s = sheets[key]!;
  return Array.from({ length: s.canvas.w / s.frameW }, (_, f) => {
    const cv = new Canvas(s.frameW, s.frameH);
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) cv.put(x, y, s.canvas.get(f * s.frameW + x, y));
    return cv;
  });
};
const pixels = (cv: Canvas): RGBA[] => cv.p.flat().filter((c) => c[3] > 0);

test('estilo a9e: las hojas miden lo de siempre: las cajas de choque se hicieron para ellas', () => {
  const sizes: Record<string, [number, number, number]> = {
    'carpeta-nube': [20, 18, 1], 'caja-botin': [24, 24, 4], 'mampara-movil': [72, 24, 2], 'mesa-juntas': [168, 52, 1],
    'mostrador-bajo': [72, 30, 4], 'mostrador-bajo-v': [24, 82, 1], 'zona-menu': [72, 48, 6], 'pila-cajas': [26, 46, 1],
    'cinta-despiece': [48, 24, 1], 'rodillos-despiece': [16, 24, 2], 'etiqueta-apto': [36, 18, 1], 'etiqueta-apto-vuelo': [14, 9, 2],
  };
  for (const [key, [w, h, n]] of Object.entries(sizes)) {
    const s = sheets[key]!;
    assert.deepEqual([s.frameW, s.frameH, s.canvas.w / s.frameW], [w, h, n], key);
    const fr = frames(key);
    assert.equal(new Set(fr.map((f) => JSON.stringify(f.p))).size, n, `${key}: fotogramas repetidos`);
    const def = PROPS[key];
    if (def) assert.ok(-def.box.x <= w / 2 && -def.box.y <= h, `${key}: la caja se sale del dibujo`);
  }
});

test('estilo a9e: lo que va debajo de las balas es oscuro (la cinta) o se transparenta (las zonas del menú)', () => {
  const belt = pixels(frames('cinta-despiece')[0]!);
  const mean = belt.reduce((a, c) => a + luminance(c), 0) / belt.length;
  assert.ok(mean < 0.045, `la cinta, demasiado clara: ${mean.toFixed(3)}`);
  for (const bullet of [MATERIALS.rojo[2]!, MATERIALS.cian[2]!]) assert.ok(contrast(bullet, belt[30]!) > 2.2);
  for (const [i, f] of frames('zona-menu').entries()) {
    const see = pixels(f).filter((c) => c[3] < 130).length / pixels(f).length;
    assert.ok(see > 0.75, `zona ${i}: solo se transparenta ${see.toFixed(2)}`);
  }
});

test('estilo a9e: las mamparas tapan su hueco entero y los mostradores bajos se juntan sin dejar rendijas', () => {
  assert.equal(pixels(frames('mampara-movil')[0]!).length, 72 * 24);
  for (const f of frames('mostrador-bajo')) for (let x = 0; x < 72; x++) for (const y of [5, 15, 28]) assert.equal(f.get(x, y)[3], 255, `${x},${y}`);
});
