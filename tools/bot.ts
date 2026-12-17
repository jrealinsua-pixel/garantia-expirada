// npm run bot [-- --partidas N --segundos S --personaje ID]: plays N headless games with the bot and fails on
// exceptions, broken invariants, non-determinism or a bot that gets stuck for good.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Bot, crossHub } from '../src/sim/bot.ts';
import { checkInvariants, createWorld, DT, frostSlow, LAST_LEVEL, nextFloor, step, worldHash, type World } from '../src/sim/world.ts';
import { ROOT } from './lib/deps.ts';
import { FLOOR_TOUGHNESS } from '../src/data/rooms.ts';

export interface BotReport {
  partidas: number;
  fallos: number;
  segundosPorPartida: number;
  disparosMedios: number;
  precision: number;
  atascos: number;
  /** Times an enemy bumped into the player, per minute (no hearts yet: a proxy for danger). */
  golpesPorMinuto: number;
  /** Enemies taken apart and coupons picked up, per minute. */
  bajasPorMinuto: number;
  cuponesPorMinuto: number;
  /** Mean seconds until the first full clear of the test room (games that never clear it count as the whole game). */
  primeraLimpieza: number;
  /** Games the bot is still standing at the end (%), mean seconds alive, and hits taken per minute alive. */
  supervivencia: number;
  /** Games in which the bot empties the room (every enemy taken apart) before going down (%): the M2 criterion. */
  superaSala: number;
  segundosVivo: number;
  heridasPorMinuto: number;
  msPorPartida: number;
  /** The boss fight (M4 criterion): see BossReport. */
  jefe?: BossReport;
  /** Floor 1's other boss, La Lavadora Programa Eco (M14 (j2)), in the same room. */
  lavadora?: BossReport;
  /** The same against floor 2's boss, el Router del Wifi, in its Sala de Redes. */
  router?: BossReport;
  /** Floor 2's other boss, La Nube de Almacenamiento (M14 (j3)), in the same room. */
  nube?: BossReport;
  /** And against floor 3's, el Muñeco de Moda, in its Escaparate de Novedades. */
  muneco?: BossReport;
  /** Floor 3's other boss, La Consola Edición Coleccionista (M14 (j4)), in the same room. */
  consola?: BossReport;
  /** And floor 4's, El Director de Recursos Inhumanos, in the Sala de Juntas (M10 planta 4 5b). */
  director?: BossReport;
  /** Floor 4's other boss, La Fuente de Agua de Oficina (M14 (j5)), in the same room. */
  fuente?: BossReport;
  /** And floor 5's, La Centralita, in her room (M11 5b). */
  centralita?: BossReport;
  /** Floor 5's other boss, La Política de Devoluciones (M14 (j6)), in the same room. */
  politica?: BossReport;
  /** And the final boss, La Trituradora, in the Taller de Reacondicionado (M12 (4a)). */
  trituradora?: BossReport;
  /** Whole floors (M3 criterion): see FloorReport. */
  plantas: FloorReport;
  errores: string[];
}

/** A floor above the first (2: Informática, 3: Juguetería), as part of the same runs: see runFloors. */
export interface Floor2Report {
  /** Floor 2 walked whole with nothing able to hurt the bot (%; must be 100), on its own. */
  recorridoSinDanio: number;
  /** Runs that won the floor below and so went on to this one, and the half hearts they arrived with. */
  llegan: number;
  vidaAlLlegar: number;
  /** Of those: the floor won (its boss beaten, down the lift), went down (%), and went down in the boss room (%). */
  gana: number;
  caidas: number;
  caeEnElJefe: number;
  salasLimpias: number;
  segundosPorSala: number;
  heridasPorSala: number;
}

export interface FloorReport {
  plantas: number;
  /** Runs started from the Mostrador: the bot stands at every station, then takes the conveyor (%), and the mean seconds it takes. */
  cruzaMostrador: number;
  segundosMostrador: number;
  planta2?: Floor2Report;
  planta3?: Floor2Report;
  planta4?: Floor2Report;
  planta5?: Floor2Report;
  /** Floors whose every room (but the secret one) the bot walks into, with nothing able to hurt it: must be 100 %. */
  recorridoSinDanio: number;
  /** Mean seconds to walk the whole floor that way. */
  segundosRecorrido: number;
  /** The same floors with damage on: walked whole (%), went down (%), rooms visited and combat rooms cleared per floor. */
  recorridoConDanio: number;
  caidas: number;
  /** Whole runs with damage on: floors won (boss beaten, down the lift), mean seconds of a won floor, and floors lost in the boss room (%). */
  ganaPlanta: number;
  segundosPlanta: number;
  caeEnLaJefa: number;
  salasVisitadas: number;
  salasLimpias: number;
  /** Mean seconds a combat room takes to clear (from walking in to the shutters rolling up). */
  segundosPorSala: number;
  heridasPorSala: number;
  /** Weapons carried at the end (with damage on), and how many different arsenals the floors ended with. */
  armas: number;
  arsenalesDistintos: number;
  /** Passive items carried at the end (with damage on), and how many different builds (weapons + items) the floors ended with. */
  objetos: number;
  buildsDistintas: number;
  /** Floors (with damage on) that ended with an active item, and how many times it was used per floor. */
  conActivo: number;
  usosActivo: number;
  /** Floors (with damage on) that ended with at least one synergy on. */
  conSinergia: number;
  /** Tickets picked up and chests opened per floor (with damage on). */
  tickets: number;
  cofres: number;
  /** Tables tipped over per floor (M9b 13b; with damage on). */
  mesas: number;
  /** Things bought in the shop per floor, and coupons spent there per floor (with damage on). */
  compras: number;
  gastoTienda: number;
}

function arg(name: string, def: number): number {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? Number(process.argv[i + 1]) : def;
}

/** Who the bot plays (`--personaje becario`; M13: «el bot gana la planta 1 con todos»). */
const CHARACTER = ((): string => {
  const i = process.argv.indexOf('--personaje');
  return i >= 0 ? process.argv[i + 1]! : 'tostadora';
})();

interface GameResult {
  hash: string;
  shots: number;
  /** Bullets fired (the iron fires several per shot): what the accuracy is measured on. */
  bullets: number;
  hits: number;
  contacts: number;
  stuck: number;
  kills: number;
  coupons: number;
  clearT: number;
  alive: number;
  hurts: number;
  errors: string[];
}

function playOne(seed: string, seconds: number): GameResult {
  const w = createWorld({ seed, character: CHARACTER });
  const bot = new Bot(seed);
  let shots = 0;
  let bullets = 0;
  let hits = 0;
  let contacts = 0;
  let clearT = seconds;
  let hurts = 0;
  const errors: string[] = [];
  const ticks = Math.round(seconds / DT);
  try {
    for (let i = 0; i < ticks; i++) {
      step(w, bot.think(w));
      for (const e of w.events) {
        if (e.type === 'shot') {
          shots++;
          bullets += w.player.weapon.def.pellets;
        } else if (e.type === 'hit') hits++;
        else if (e.type === 'contact') contacts++;
        else if (e.type === 'hurt') hurts++;
      }
      if (w.over) break;
      if (clearT === seconds && w.enemies.length === 0) clearT = w.tick * DT;
      if (i % 30 === 0) {
        const errs = checkInvariants(w);
        if (errs.length) {
          errors.push(`${seed} tick ${w.tick}: ${errs.join('; ')}`);
          break;
        }
      }
    }
  } catch (e) {
    errors.push(`${seed}: excepción ${(e as Error).stack ?? e}`);
  }
  // Stuck for most of the game counts as a hang.
  const alive = w.over ? w.tick * DT : seconds;
  if (bot.stuck > (alive / 3) * 0.5 && alive > 9) errors.push(`${seed}: el bot se ha quedado atascado ${bot.stuck} veces`);
  return { hash: worldHash(w), shots, bullets, hits, contacts, stuck: bot.stuck, kills: w.kills, coupons: w.player.coupons, clearT, alive, hurts, errors };
}

interface FloorResult {
  explored: boolean;
  /** Whole run (`full`): the boss beaten and down the goods lift; or gone down in the boss room. */
  won: boolean;
  downAtBoss: boolean;
  /** Weapon ids carried at the end, in the order found. */
  arsenal: string;
  /** Passive item ids carried at the end, in the order found ('' for none). */
  items: string;
  /** The active item carried at the end ('' for none) and how many times one was used. */
  active: string;
  uses: number;
  /** Synergies switched on at the end. */
  synergies: number;
  tickets: number;
  chests: number;
  tables: number;
  buys: number;
  spent: number;
  down: boolean;
  seconds: number;
  visited: number;
  cleared: number;
  roomSeconds: number[];
  hurts: number;
  hash: string;
  errors: string[];
  /** Hearts left (half hearts) at the end, and the world itself (to go on to the next floor). */
  life: number;
  world: World;
}

/**
 * The bot walks one generated floor until every room is visited, it goes down or time runs out;
 * with `full`, it goes on until the boss is beaten and it takes the goods lift (a whole run).
 * `level` picks the floor of the store; `start` goes on from a world already made (the next
 * floor of a run, see nextFloor) instead of a new one.
 */
export function playFloor(seed: string, maxSeconds: number, noDamage: boolean, full = false, level = 1, start?: World): FloorResult {
  const w = start ?? createWorld({ seed, floor: true, level, character: CHARACTER });
  w.noDamage = noDamage;
  const bot = new Bot(seed);
  const errors: string[] = [];
  const roomSeconds: number[] = [];
  let enteredAt = -1;
  let hurts = 0;
  let uses = 0;
  let tickets = 0;
  let chests = 0;
  let tables = 0;
  let buys = 0;
  let spent = 0;
  const ticks = Math.round(maxSeconds / DT);
  let seen = false;
  try {
    for (let i = 0; i < ticks && !(full ? w.won : seen) && !w.over; i++) {
      step(w, bot.think(w));
      if (!seen && Bot.explored(w)) seen = true;
      for (const e of w.events) {
        if (e.type === 'doors') {
          if (e.shut) enteredAt = w.tick;
          else if (enteredAt >= 0) roomSeconds.push((w.tick - enteredAt) * DT);
        } else if (e.type === 'hurt') hurts++;
        else if (e.type === 'active') uses++;
        else if (e.type === 'pickup' && e.kind === 'ticket') tickets++;
        else if (e.type === 'chest' && e.opened) chests++;
        else if (e.type === 'tip') tables++;
        else if (e.type === 'shop' && e.outcome === 'bought') {
          buys++;
          spent += e.price;
        }
      }
      if (i % 30 === 0) {
        const errs = checkInvariants(w);
        if (errs.length) {
          errors.push(`planta ${seed} tick ${w.tick}: ${errs.join('; ')}`);
          break;
        }
      }
    }
  } catch (e) {
    errors.push(`planta ${seed}: excepción ${(e as Error).stack ?? e}`);
  }
  const f = w.floor!;
  const explored = seen || Bot.explored(w);
  if (noDamage && !explored && !errors.length) {
    errors.push(`planta ${seed}: el bot no ha recorrido la planta en ${maxSeconds} s (atascado en ${w.room.id}, ${f.rooms.filter((r) => r.visited).length}/${f.layout.rooms.length - 1} salas)`);
  }
  // A whole run ends won or gone down: still going when time runs out is a hang.
  if (full && !noDamage && !w.won && !w.over && !errors.length) {
    errors.push(`planta ${seed} (nivel ${w.level}): ni gana ni cae en ${maxSeconds} s (sigue en ${w.room.id})`);
  }
  return {
    explored,
    won: w.won,
    downAtBoss: w.over && w.floor!.current === f.layout.boss,
    down: w.over,
    seconds: w.tick * DT,
    visited: f.rooms.filter((r) => r.visited).length,
    cleared: f.layout.rooms.filter((r) => r.kind === 'combat' && f.rooms[r.id]!.cleared).length,
    roomSeconds,
    hurts,
    arsenal: w.player.arsenal.map((ws) => ws.base.id).join('+'),
    items: w.player.items.join('+'),
    active: w.player.active?.id ?? '',
    synergies: w.player.synergies.length,
    tickets,
    chests,
    tables,
    buys,
    spent,
    uses,
    hash: worldHash(w),
    errors,
    life: w.player.hp,
    world: w,
  };
}

export interface BossReport {
  combates: number;
  /** Fights the bot wins (%), and the mean, shortest and longest of those fights (s). */
  gana: number;
  segundos: number;
  minimo: number;
  maximo: number;
  /** Hits taken per fight, and seconds per fight walking on frost. */
  heridas: number;
  segundosEnEscarcha: number;
  /** Fights that reach the second phase (%), when it starts (mean s), and hits taken in each phase per fight. */
  llegaFase2: number;
  segundoFase2: number;
  heridasFase1: number;
  heridasFase2: number;
  /** The same for a third phase (on the card: the Muñeco out of its box), if the boss has one. */
  llegaFase3: number;
  segundoFase3: number;
  heridasFase3: number;
  /** Fights won that end with the toaster going down the goods lift (%). */
  montacargas: number;
}

/** The bot fights the floor boss in its room (entrance skipped), with damage, up to `maxSeconds`. */
export function runBoss(fights: number, maxSeconds = 240, room = 'jefe', level = 1, boss?: string): { report: BossReport; errors: string[] } {
  const errors: string[] = [];
  const won: number[] = [];
  let hurts = 0;
  let frostT = 0;
  const phase2At: number[] = [];
  const phase3At: number[] = [];
  const phaseHurts = [0, 0, 0];
  let lifted = 0;
  for (let i = 0; i < fights; i++) {
    const seed = `jefe-${i}`;
    let phase = 0;
    const w = createWorld({ seed, room, level, character: CHARACTER, ...(boss ? { boss } : {}) });
    w.intro = null;
    const bot = new Bot(seed);
    try {
      for (let t = 0; t < maxSeconds / DT && !w.over; t++) {
        step(w, bot.think(w));
        for (const e of w.events) {
          if (e.type === 'hurt') {
            hurts++;
            phaseHurts[Math.min(2, phase)]!++;
          }
          // The fight is won when her life runs out; she then takes BOSS_DEATH s to come apart.
          if (e.type === 'bossDying') won.push(t * DT);
          if (e.type === 'bossPhase' && e.phase >= 1 && phase === 0) {
            phase = 1;
            phase2At.push(t * DT);
          }
          // The number on the card: the three sales are all phase 2.
          if (e.type === 'bossPhase' && (e.stage ?? e.phase + 1) >= 3 && phase < 2) {
            phase = 2;
            phase3At.push(t * DT);
          }
        }
        if (frostSlow(w, w.player.x, w.player.y) < 1) frostT += DT;
        // After the fight, down the lift (that is the end of the floor).
        if (w.won) {
          lifted++;
          break;
        }
        if (t % 30 === 0) {
          const errs = checkInvariants(w);
          if (errs.length) {
            errors.push(`jefe ${seed} tick ${w.tick}: ${errs.join('; ')}`);
            break;
          }
        }
      }
    } catch (e) {
      errors.push(`jefe ${seed}: excepción ${(e as Error).stack ?? e}`);
    }
  }
  const one = (n: number): number => Math.round(n * 10) / 10;
  return {
    report: {
      combates: fights,
      gana: one((won.length / fights) * 100),
      segundos: won.length ? one(won.reduce((a, b) => a + b, 0) / won.length) : 0,
      minimo: won.length ? one(Math.min(...won)) : 0,
      maximo: won.length ? one(Math.max(...won)) : 0,
      heridas: Math.round((hurts / fights) * 100) / 100,
      segundosEnEscarcha: one(frostT / fights),
      llegaFase2: one((phase2At.length / fights) * 100),
      segundoFase2: phase2At.length ? one(phase2At.reduce((a, b) => a + b, 0) / phase2At.length) : 0,
      heridasFase1: Math.round((phaseHurts[0]! / fights) * 100) / 100,
      heridasFase2: Math.round((phaseHurts[1]! / fights) * 100) / 100,
      llegaFase3: one((phase3At.length / fights) * 100),
      segundoFase3: phase3At.length ? one(phase3At.reduce((a, b) => a + b, 0) / phase3At.length) : 0,
      heridasFase3: Math.round((phaseHurts[2]! / fights) * 100) / 100,
      montacargas: won.length ? one((lifted / won.length) * 100) : 0,
    },
    errors,
  };
}

/** Time for a whole floor above the first: half as much again as the first, times its toughness. */
export function upperTime(maxSeconds: number, level: number): number {
  return level === 1 ? maxSeconds : maxSeconds * 1.5 * (FLOOR_TOUGHNESS[level] ?? 1);
}

export function runFloors(floors: number, maxSeconds = 600): { report: FloorReport; errors: string[]; failed: number } {
  const errors: string[] = [];
  let failed = 0;
  let walked = 0;
  let walkT = 0;
  let explored = 0;
  let down = 0;
  let won = 0;
  let wonT = 0;
  let downAtBoss = 0;
  let visited = 0;
  let cleared = 0;
  let hurts = 0;
  const rooms: number[] = [];
  const arsenals: string[] = [];
  const builds: string[] = [];
  let items = 0;
  let withActive = 0;
  let uses = 0;
  let withSynergy = 0;
  let tickets = 0;
  let chests = 0;
  let tables = 0;
  let buys = 0;
  let spent = 0;
  // Floor 2: walked on its own without damage, and played on from floor 1 when the run gets there.
  // The floors above the first, tallied on their own (the run goes on up while it keeps winning).
  const up = new Map<number, { walked: number; reached: number; life: number; won: number; down: number; downAtBoss: number; cleared: number; hurts: number; rooms: number[] }>();
  for (let l = 2; l <= LAST_LEVEL; l++) up.set(l, { walked: 0, reached: 0, life: 0, won: 0, down: 0, downAtBoss: 0, cleared: 0, hurts: 0, rooms: [] });
  let crossed = 0;
  let hubT = 0;
  for (let i = 0; i < floors; i++) {
    const a = playFloor(`planta-${i}`, maxSeconds, true);
    if (a.explored) walked++;
    // The floors above are half as big again (and their enemies tougher): the same 1.5 times the time as their full runs below,
    // and more for a floor whose enemies take more breaking (FLOOR_TOUGHNESS).
    for (const [l, t] of up) {
      const a2 = playFloor(`planta-${i}`, upperTime(maxSeconds, l), true, false, l);
      if (a2.explored) t.walked++;
      if (a2.errors.length) {
        failed++;
        errors.push(...a2.errors);
      }
    }
    walkT += a.seconds;
    // The whole run starts in the Mostrador, as in the game (half of them with the Chatarrero there).
    const hub = crossHub(`planta-${i}`, { chatarrero: i % 2 === 1, character: CHARACTER });
    if (hub.errors.length) {
      failed++;
      errors.push(...hub.errors);
    } else {
      crossed++;
      hubT += hub.seconds;
    }
    const b = playFloor(`planta-${i}`, maxSeconds, false, true, 1, hub.run ?? undefined);
    if (b.won) {
      won++;
      wonT += b.seconds;
    }
    if (b.downAtBoss) downAtBoss++;
    if (b.explored) explored++;
    if (b.down) down++;
    visited += b.visited;
    cleared += b.cleared;
    hurts += b.hurts;
    rooms.push(...b.roomSeconds);
    arsenals.push(b.arsenal);
    builds.push(`${b.arsenal}|${b.items}|${b.active}`);
    if (b.active) withActive++;
    uses += b.uses;
    if (b.synergies) withSynergy++;
    tickets += b.tickets;
    chests += b.chests;
    tables += b.tables;
    buys += b.buys;
    spent += b.spent;
    items += b.items ? b.items.split('+').length : 0;
    let below = b;
    for (const [l, t] of up) {
      const next = below.won ? nextFloor(below.world) : null;
      if (!next) break;
      t.reached++;
      t.life += next.player.hp;
      // The floors above have more enemies per room: half as much time again (and their toughness).
      const c = playFloor(`planta-${i}`, upperTime(maxSeconds, l), false, true, l, next);
      if (c.won) t.won++;
      if (c.down) t.down++;
      if (c.downAtBoss) t.downAtBoss++;
      t.cleared += c.cleared;
      t.hurts += c.hurts;
      t.rooms.push(...c.roomSeconds);
      if (c.errors.length) {
        failed++;
        errors.push(...c.errors);
      }
      below = c;
    }
    for (const r of [a, b]) {
      if (r.errors.length) {
        failed++;
        errors.push(...r.errors);
      }
    }
  }
  const x = playFloor('planta-determinismo', 30, false).hash;
  const y = playFloor('planta-determinismo', 30, false).hash;
  if (x !== y) {
    failed++;
    errors.push(`Planta no determinista: ${x} ≠ ${y}`);
  }
  const pct = (n: number): number => Math.round((n / floors) * 1000) / 10;
  const one = (n: number): number => Math.round(n * 10) / 10;
  const upper = (l: number): Floor2Report => {
    const t = up.get(l)!;
    const of = (n: number): number => (t.reached ? Math.round((n / t.reached) * 1000) / 10 : 0);
    return {
      recorridoSinDanio: pct(t.walked),
      llegan: t.reached,
      vidaAlLlegar: t.reached ? one(t.life / t.reached) : 0,
      gana: of(t.won),
      caidas: of(t.down),
      caeEnElJefe: of(t.downAtBoss),
      salasLimpias: t.reached ? one(t.cleared / t.reached) : 0,
      segundosPorSala: t.rooms.length ? one(t.rooms.reduce((a, v) => a + v, 0) / t.rooms.length) : 0,
      heridasPorSala: t.rooms.length ? Math.round((t.hurts / Math.max(1, t.cleared)) * 100) / 100 : 0,
    };
  };
  return {
    report: {
      plantas: floors,
      cruzaMostrador: pct(crossed),
      segundosMostrador: crossed ? one(hubT / crossed) : 0,
      planta2: upper(2),
      planta3: upper(3),
      planta4: upper(4),
      planta5: upper(5),
      recorridoSinDanio: pct(walked),
      segundosRecorrido: one(walkT / floors),
      recorridoConDanio: pct(explored),
      caidas: pct(down),
      ganaPlanta: pct(won),
      segundosPlanta: won ? one(wonT / won) : 0,
      caeEnLaJefa: pct(downAtBoss),
      salasVisitadas: one(visited / floors),
      salasLimpias: one(cleared / floors),
      segundosPorSala: rooms.length ? one(rooms.reduce((s, v) => s + v, 0) / rooms.length) : 0,
      heridasPorSala: rooms.length ? Math.round((hurts / Math.max(1, cleared)) * 100) / 100 : 0,
      armas: one(arsenals.reduce((s, a) => s + a.split('+').length, 0) / floors),
      arsenalesDistintos: new Set(arsenals).size,
      objetos: one(items / floors),
      buildsDistintas: new Set(builds).size,
      conActivo: pct(withActive),
      usosActivo: one(uses / floors),
      conSinergia: pct(withSynergy),
      tickets: one(tickets / floors),
      cofres: one(chests / floors),
      mesas: one(tables / floors),
      compras: one(buys / floors),
      gastoTienda: one(spent / floors),
    },
    errors,
    failed,
  };
}

export function runBots(games: number, seconds: number, floors = 0, bosses = 0): BotReport {
  const t0 = performance.now();
  const errors: string[] = [];
  let shots = 0;
  let bullets = 0;
  let hits = 0;
  let stuck = 0;
  let contacts = 0;
  let kills = 0;
  let coupons = 0;
  let clearT = 0;
  let alive = 0;
  let survived = 0;
  let cleared = 0;
  let hurts = 0;
  let failed = 0;
  for (let i = 0; i < games; i++) {
    const r = playOne(`bot-${i}`, seconds);
    shots += r.shots;
    bullets += r.bullets;
    hits += r.hits;
    stuck += r.stuck;
    contacts += r.contacts;
    kills += r.kills;
    coupons += r.coupons;
    clearT += r.clearT;
    alive += r.alive;
    hurts += r.hurts;
    if (r.alive >= seconds) survived++;
    if (r.clearT < seconds) cleared++;
    if (r.errors.length) {
      failed++;
      errors.push(...r.errors);
    }
  }
  // Determinism: the same seed must give the same result.
  const a = playOne('bot-determinismo', 20).hash;
  const b = playOne('bot-determinismo', 20).hash;
  if (a !== b) {
    failed++;
    errors.push(`No determinista: ${a} ≠ ${b}`);
  }
  const ms = performance.now() - t0;
  const fl = runFloors(floors);
  failed += fl.failed;
  errors.push(...fl.errors);
  const boss = runBoss(bosses);
  failed += boss.errors.length;
  errors.push(...boss.errors);
  const lavadora = runBoss(bosses, 240, 'jefe', 1, 'À');
  failed += lavadora.errors.length;
  errors.push(...lavadora.errors);
  const router = runBoss(bosses, 240, 'jefe-informatica', 2);
  failed += router.errors.length;
  errors.push(...router.errors);
  const nube = runBoss(bosses, 240, 'jefe-informatica', 2, 'Ç');
  failed += nube.errors.length;
  errors.push(...nube.errors);
  const muneco = runBoss(bosses, 240, 'jefe-jugueteria', 3);
  failed += muneco.errors.length;
  errors.push(...muneco.errors);
  const consola = runBoss(bosses, 240, 'jefe-jugueteria', 3, 'È');
  failed += consola.errors.length;
  errors.push(...consola.errors);
  const director = runBoss(bosses, 240, 'jefe-oficinas', 4);
  failed += director.errors.length;
  errors.push(...director.errors);
  const fuente = runBoss(bosses, 240, 'jefe-oficinas', 4, 'Ò');
  failed += fuente.errors.length;
  errors.push(...fuente.errors);
  const centralita = runBoss(bosses, 240, 'jefe-atencion', 5);
  failed += centralita.errors.length;
  errors.push(...centralita.errors);
  const politica = runBoss(bosses, 240, 'jefe-atencion', 5, 'Ù');
  failed += politica.errors.length;
  errors.push(...politica.errors);
  const trituradora = runBoss(bosses, 240, 'jefe-taller', 6);
  failed += trituradora.errors.length;
  errors.push(...trituradora.errors);
  return {
    partidas: games,
    fallos: failed,
    segundosPorPartida: seconds,
    disparosMedios: Math.round(shots / games),
    precision: bullets ? Math.round((hits / bullets) * 1000) / 10 : 0,
    atascos: stuck,
    golpesPorMinuto: Math.round((contacts / games / (seconds / 60)) * 10) / 10,
    bajasPorMinuto: Math.round((kills / games / (seconds / 60)) * 10) / 10,
    cuponesPorMinuto: Math.round((coupons / games / (seconds / 60)) * 10) / 10,
    primeraLimpieza: Math.round((clearT / games) * 10) / 10,
    supervivencia: Math.round((survived / games) * 1000) / 10,
    superaSala: Math.round((cleared / games) * 1000) / 10,
    segundosVivo: Math.round((alive / games) * 10) / 10,
    heridasPorMinuto: alive ? Math.round((hurts / (alive / 60)) * 10) / 10 : 0,
    msPorPartida: Math.round((ms / (games + 2)) * 10) / 10,
    plantas: fl.report,
    jefe: boss.report,
    lavadora: lavadora.report,
    router: router.report,
    nube: nube.report,
    muneco: muneco.report,
    consola: consola.report,
    director: director.report,
    fuente: fuente.report,
    centralita: centralita.report,
    politica: politica.report,
    trituradora: trituradora.report,
    errores: errors.slice(0, 20),
  };
}

if (import.meta.main) {
  const report = runBots(arg('partidas', 200), arg('segundos', 60), arg('plantas', 20), arg('jefes', 30));
  mkdirSync(join(ROOT, 'logs'), { recursive: true });
  writeFileSync(join(ROOT, 'logs/bot.json'), JSON.stringify(report, null, 2));
  console.log(
    `${report.partidas} partidas de ${report.segundosPorPartida} s · ${report.fallos} fallos · ` +
      `${report.disparosMedios} disparos de media · precisión ${report.precision} % · ${report.atascos} atascos · ${report.golpesPorMinuto} golpes/min · ` +
      `${report.bajasPorMinuto} bajas/min · ${report.cuponesPorMinuto} cupones/min · sala limpia en ${report.primeraLimpieza} s · ` +
      `vacía la sala ${report.superaSala} % · sobrevive ${report.supervivencia} % · ${report.segundosVivo} s vivo · ${report.heridasPorMinuto} heridas/min · ${report.msPorPartida} ms/partida`,
  );
  const pl = report.plantas;
  if (pl.plantas) {
    console.log(
      `${pl.plantas} plantas · sin daño la recorre entera el ${pl.recorridoSinDanio} % en ${pl.segundosRecorrido} s · ` +
        `con daño la recorre el ${pl.recorridoConDanio} % ` +
        `y la gana (jefa y montacargas) el ${pl.ganaPlanta} % en ${pl.segundosPlanta} s; cae el ${pl.caidas} % (${pl.caeEnLaJefa} % ante la jefa) · ` +
        `${pl.salasVisitadas} salas visitadas y ${pl.salasLimpias} de combate limpias por planta · ` +
        `${pl.segundosPorSala} s y ${pl.heridasPorSala} heridas por sala de combate · ` +
        `acaba con ${pl.armas} armas y ${pl.objetos} objetos, ${pl.arsenalesDistintos} arsenales y ${pl.buildsDistintas} builds distintas · ` +
        `el ${pl.conActivo} % con objeto activo, ${pl.usosActivo} usos por planta · el ${pl.conSinergia} % con alguna sinergia · ${pl.tickets} tickets y ${pl.cofres} cofres abiertos por planta · ` +
        `vuelca ${pl.mesas} mesas por planta · ` +
        `compra ${pl.compras} cosas en la tienda (${pl.gastoTienda} cupones) por planta`,
    );
    console.log(`Mostrador · el bot pasa por todo y coge la cinta en el ${pl.cruzaMostrador} % de las partidas, en ${pl.segundosMostrador} s`);
  }
  for (const [n, p2] of [[2, pl.planta2], [3, pl.planta3], [4, pl.planta4], [5, pl.planta5]] as const) {
    if (!pl.plantas || !p2) continue;
    console.log(
      `Planta ${n} · sin daño la recorre entera el ${p2.recorridoSinDanio} % · llegan ${p2.llegan} de ${pl.plantas} partidas, con ${p2.vidaAlLlegar} medios corazones · ` +
        `la gana el ${p2.gana} % y cae el ${p2.caidas} % (${p2.caeEnElJefe} % ante el jefe) · ` +
        `${p2.salasLimpias} salas de combate limpias · ${p2.segundosPorSala} s y ${p2.heridasPorSala} heridas por sala de combate`,
    );
  }
  const j = report.jefe;
  if (j?.combates) {
    console.log(
      `${j.combates} combates contra la jefa · gana el ${j.gana} % en ${j.segundos} s (${j.minimo}–${j.maximo} s) · ` +
        `${j.heridas} heridas por combate (${j.heridasFase1} en la fase 1, ${j.heridasFase2} en la 2) · ${j.segundosEnEscarcha} s en la escarcha · ` +
        `baja en el montacargas el ${j.montacargas} % de las victorias · ` +
        `llega a la fase 2 el ${j.llegaFase2} %, a los ${j.segundoFase2} s`,
    );
  }
  const lv = report.lavadora;
  if (lv?.combates) {
    console.log(
      `${lv.combates} combates contra la Lavadora · gana el ${lv.gana} % en ${lv.segundos} s (${lv.minimo}–${lv.maximo} s) · ` +
        `${lv.heridas} heridas por combate (${lv.heridasFase1} en el prelavado, ${lv.heridasFase2} en el lavado, ${lv.heridasFase3} centrifugando) · ` +
        `llega al lavado el ${lv.llegaFase2} %, a los ${lv.segundoFase2} s; centrifuga el ${lv.llegaFase3} %, a los ${lv.segundoFase3} s`,
    );
  }
  const r = report.router;
  if (r?.combates) {
    console.log(
      `${r.combates} combates contra el Router · gana el ${r.gana} % en ${r.segundos} s (${r.minimo}–${r.maximo} s) · ` +
        `${r.heridas} heridas por combate (${r.heridasFase1} en la fase 1, ${r.heridasFase2} en la 2) · ` +
        `llega a la fase 2 el ${r.llegaFase2} %, a los ${r.segundoFase2} s`,
    );
  }
  const nb = report.nube;
  if (nb?.combates) {
    console.log(
      `${nb.combates} combates contra la Nube · gana el ${nb.gana} % en ${nb.segundos} s (${nb.minimo}–${nb.maximo} s) · ` +
        `${nb.heridas} heridas por combate (${nb.heridasFase1} subiendo archivos, ${nb.heridasFase2} con el almacenamiento lleno) · ` +
        `llega a la fase 2 el ${nb.llegaFase2} %, a los ${nb.segundoFase2} s`,
    );
  }
  const co = report.consola;
  if (co?.combates) {
    console.log(
      `${co.combates} combates contra la Consola · gana el ${co.gana} % en ${co.segundos} s (${co.minimo}–${co.maximo} s) · ` +
        `${co.heridas} heridas por combate (${co.heridasFase1} en la edición coleccionista, ${co.heridasFase2} con el pase de temporada) · ` +
        `llega a la fase 2 el ${co.llegaFase2} %, a los ${co.segundoFase2} s`,
    );
  }
  const m = report.muneco;
  if (m?.combates) {
    console.log(
      `${m.combates} combates contra el Muñeco · gana el ${m.gana} % en ${m.segundos} s (${m.minimo}–${m.maximo} s) · ` +
        `${m.heridas} heridas por combate (${m.heridasFase1} en la fase 1, ${m.heridasFase2} en las rebajas, ${m.heridasFase3} sin caja) · ` +
        `llega a las rebajas el ${m.llegaFase2} %, a los ${m.segundoFase2} s; sale de la caja el ${m.llegaFase3} %, a los ${m.segundoFase3} s`,
    );
  }
  const po = report.politica;
  if (po?.combates) {
    console.log(
      `${po.combates} combates contra la Política · gana el ${po.gana} % en ${po.segundos} s (${po.minimo}–${po.maximo} s) · ` +
        `${po.heridas} heridas por combate (${po.heridasFase1} en las condiciones generales, ${po.heridasFase2} en las particulares) · ` +
        `llega a la fase 2 el ${po.llegaFase2} %, a los ${po.segundoFase2} s`,
    );
  }
  const fu = report.fuente;
  if (fu?.combates) {
    console.log(
      `${fu.combates} combates contra la Fuente · gana el ${fu.gana} % en ${fu.segundos} s (${fu.minimo}–${fu.maximo} s) · ` +
        `${fu.heridas} heridas por combate (${fu.heridasFase1} en la fase 1, ${fu.heridasFase2} sin garrafa, ${fu.heridasFase3} con la nueva) · ` +
        `llega al cambio de garrafa el ${fu.llegaFase2} %, a los ${fu.segundoFase2} s; a la nueva el ${fu.llegaFase3} %, a los ${fu.segundoFase3} s`,
    );
  }
  const d = report.director;
  if (d?.combates) {
    console.log(
      `${d.combates} combates contra el Director · gana el ${d.gana} % en ${d.segundos} s (${d.minimo}–${d.maximo} s) · ` +
        `${d.heridas} heridas por combate (${d.heridasFase1} en la fase 1, ${d.heridasFase2} en la reestructuración, ${d.heridasFase3} de pie) · ` +
        `llega a la reestructuración el ${d.llegaFase2} %, a los ${d.segundoFase2} s; se levanta el ${d.llegaFase3} %, a los ${d.segundoFase3} s`,
    );
  }
  const c = report.centralita;
  if (c?.combates) {
    console.log(
      `${c.combates} combates contra la Centralita · gana el ${c.gana} % en ${c.segundos} s (${c.minimo}–${c.maximo} s) · ` +
        `${c.heridas} heridas por combate (${c.heridasFase1} en la fase 1, ${c.heridasFase2} en la de los departamentos, ${c.heridasFase3} con la llamada cortada) · ` +
        `llega a los departamentos el ${c.llegaFase2} %, a los ${c.segundoFase2} s; se corta la llamada el ${c.llegaFase3} %, a los ${c.segundoFase3} s`,
    );
  }
  const tr = report.trituradora;
  if (tr?.combates) {
    console.log(
      `${tr.combates} combates contra la Trituradora · gana el ${tr.gana} % en ${tr.segundos} s (${tr.minimo}–${tr.maximo} s) · ` +
        `${tr.heridas} heridas por combate (${tr.heridasFase1} en el diagnóstico, ${tr.heridasFase2} en el despiece, ${tr.heridasFase3} en el control de calidad) · ` +
        `llega al despiece el ${tr.llegaFase2} %, a los ${tr.segundoFase2} s; al control de calidad el ${tr.llegaFase3} %, a los ${tr.segundoFase3} s`,
    );
  }
  for (const e of report.errores) console.error('✖ ' + e);
  process.exit(report.fallos ? 1 : 0);
}
