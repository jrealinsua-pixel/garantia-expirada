// node tools/medir-arsenal.ts [salas] — what carrying several weapons is worth to the bot (M14 (v7a)): combat rooms
// and Neveras with the Secador alone, with each trio below and with the trio but never changing from its last one.
import { templatesOf } from '../src/data/rooms.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { Bot } from '../src/sim/bot.ts';
import { createWorld, DT, newWeapon, step } from '../src/sim/world.ts';

const TRIOS = [['secador'], ['secador', 'ladron', 'grapadora'], ['secador', 'taper', 'mando'], ['secador', 'extintor', 'cafetera'], ['secador', 'tendedero', 'tubo'], ['secador', 'chicles', 'imanes']];

function run(seed: string, room: string, ids: string[], swaps: boolean): { won: boolean; seconds: number; hurts: number; used: Set<string> } {
  const w = createWorld({ seed, room, depth: 3 });
  w.intro = null;
  const p = w.player;
  p.arsenal = ids.map((id) => newWeapon(WEAPONS[id]!));
  p.slot = p.arsenal.length - 1;
  p.weapon = p.arsenal[p.slot]!;
  const bot = new Bot(seed);
  const used = new Set<string>();
  let hurts = 0;
  for (let t = 0; t < 180 / DT && !w.over; t++) {
    const input = bot.think(w);
    step(w, swaps ? input : { ...input, swap: 0 });
    for (const e of w.events) {
      if (e.type === 'hurt') hurts++;
      else if (e.type === 'shot') used.add(e.weapon);
      else if (e.type === 'bossDying') return { won: true, seconds: t * DT, hurts, used };
    }
    if (room !== 'jefe' && w.enemies.length === 0) return { won: true, seconds: t * DT, hurts, used };
  }
  return { won: false, seconds: 180, hurts, used };
}

const n = Number(process.argv[2] ?? 80);
const combat = templatesOf('combat');
for (const ids of TRIOS) {
  for (const swaps of ids.length > 1 ? [false, true] : [false]) {
    const rooms = Array.from({ length: n }, (_, i) => run(`arsenal-${i}`, combat[i % combat.length]!.id, ids, swaps));
    const bosses = Array.from({ length: Math.ceil(n / 3) }, (_, i) => run(`arsenal-jefa-${i}`, 'jefe', ids, swaps));
    const won = rooms.filter((r) => r.won);
    const bwon = bosses.filter((r) => r.won);
    const mean = (a: number[]): string => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);
    const pct = (a: unknown[], b: unknown[]): string => ((100 * a.length) / b.length).toFixed(0);
    const hurts = (rooms.reduce((a, r) => a + r.hurts, 0) / n).toFixed(2);
    console.log(
      `${ids.join('+').padEnd(30)} ${swaps ? 'cambiando' : 'sin cambiar'} · salas ${pct(won, rooms)} %, ${mean(won.map((r) => r.seconds))} s, ${hurts} golpes · ` +
        `jefa ${pct(bwon, bosses)} %, ${mean(bwon.map((r) => r.seconds))} s · usa ${mean(rooms.map((r) => r.used.size))} armas por sala`,
    );
  }
}
