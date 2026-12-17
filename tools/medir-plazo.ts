// node tools/medir-plazo.ts [partidas] — how long a floor takes to its boss, from its entrance, and the coupons it is
// reached with: what the Cajero Automático's term (PLAZO_SECONDS) and deposit are set by. Floors 3 to 5, without damage.
import { PLAZO_SECONDS } from '../src/data/visitors.ts';
import { DT } from '../src/sim/world.ts';
import { playFloor, upperTime } from './bot.ts';
import { rebuild } from './medir-plantas.ts';

const runs = Number(process.argv[2] ?? 20);
for (let level = 3; level <= 5; level++) {
  const secs: number[] = [];
  let coupons = 0;
  for (let i = 0; i < runs; i++) {
    const w = rebuild(`medir-plantas-${i}`, i, level, 600, []);
    if (!w) continue;
    coupons += w.player.coupons;
    const r = playFloor(`medir-plantas-${i}`, upperTime(600, level), true, true, level, w);
    if (r.won) secs.push(r.world.tick * DT);
  }
  secs.sort((a, b) => a - b);
  const mean = secs.reduce((a, b) => a + b, 0) / Math.max(1, secs.length);
  console.log(
    `Planta ${level}: ${secs.length} de ${runs} · ${mean.toFixed(0)} s de media (${secs[0]?.toFixed(0)}–${secs.at(-1)?.toFixed(0)}) · ` +
      `a tiempo (${PLAZO_SECONDS} s) el ${Math.round((secs.filter((s) => s < PLAZO_SECONDS).length / Math.max(1, secs.length)) * 100)} % · llega con ${(coupons / runs).toFixed(1)} cupones`,
  );
}
