// node tools/medir-bordes.ts [partidas] [planta] — how much happens off the screen (M14f (f1)): of the
// warnings the enemies give before attacking, how many are out of the picture, and how many fights end
// with the last enemy out of sight. The camera here is the game's without its lean towards the aim.
import { edgeMarks } from '../src/render/bordes.ts';
import { Bot } from '../src/sim/bot.ts';
import { createWorld, DT, step } from '../src/sim/world.ts';

const runs = Number(process.argv[2] ?? 20);
const only = Number(process.argv[3] ?? 0);
const W = 480;
const H = 270;
const axis = (p: number, room: number, view: number): number => (room < view ? (room - view) / 2 : Math.max(0, Math.min(room - view, p - view / 2)));

for (let level = only || 1; level <= (only || 5); level++) {
  let warned = 0;
  let unseen = 0;
  let last = 0;
  let lastUnseen = 0;
  for (let i = 0; i < runs; i++) {
    const w = createWorld({ seed: `bordes-${i}`, floor: true, level });
    const bot = new Bot(`bordes-${i}`);
    w.noDamage = true;
    const before = new Map<number, string>();
    for (let t = 0; t < 240 / DT && !w.over && !w.won; t++) {
      step(w, bot.think(w));
      const view = { x: axis(w.player.x, w.room.w, W), y: axis(w.player.y - 12, w.room.h, H), w: W, h: H };
      const seen = w.enemies.map((en) => ({ x: en.x, y: en.y, state: en.state, mid: -(en.def.hurt.y + en.def.hurt.h / 2) }));
      w.enemies.forEach((en, k) => {
        if (en.state === 'warn' && before.get(en.id) !== 'warn') {
          warned++;
          if (edgeMarks([seen[k]!], view).length) unseen++;
        }
        before.set(en.id, en.state);
      });
      if (seen.length === 1) {
        last++;
        if (edgeMarks(seen, view).length) lastUnseen++;
      }
    }
  }
  const pc = (a: number, b: number): string => `${((a / Math.max(1, b)) * 100).toFixed(1)} %`;
  console.log(`Planta ${level}: ${warned} avisos, fuera de cuadro el ${pc(unseen, warned)}; con un solo enemigo, no se le ve el ${pc(lastUnseen, last)} del tiempo`);
}
