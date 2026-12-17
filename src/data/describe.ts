// What an item or a weapon does, as short lines for the description window (and, later, the
// inventory). Each line says whether it is good or bad for the player, so the window can colour
// it: almost every item gives something and takes something.
import { activeHint, DEFAULT_KEY_WORDS, singleUseHint, type KeyWords } from './texts.ts';
import type { ActiveItemDef, CharacterDef, Modifier, StatKey, WeaponDef } from './types.ts';

export interface EffectLine {
  text: string;
  good: boolean;
}

/** Name of each stat, and whether more of it is better. */
const STATS: Record<StatKey, { name: string; more: boolean }> = {
  damage: { name: 'Daño', more: true },
  fireRate: { name: 'Cadencia', more: true },
  magazine: { name: 'Cargador', more: true },
  reloadTime: { name: 'Tiempo de recarga', more: false },
  spreadDeg: { name: 'Dispersión', more: false },
  bulletSpeed: { name: 'Velocidad de bala', more: true },
  bulletLife: { name: 'Alcance', more: true },
  bulletRadius: { name: 'Tamaño de bala', more: true },
  knockback: { name: 'Empuje', more: true },
  recoil: { name: 'Retroceso', more: false },
  pellets: { name: 'Balas por disparo', more: true },
  speed: { name: 'Velocidad', more: true },
  maxHp: { name: 'Vida máxima', more: true },
  rollCooldown: { name: 'Espera entre volteretas', more: false },
  rollSpeed: { name: 'Largo de voltereta', more: true },
};

/** A number as it is written here: with a comma. */
const num = (n: number): string => String(n).replace('.', ',');
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);

/** One line per stat change and per bullet behaviour, in the order the modifier lists them. */
export function modifierLines(m: Modifier): EffectLine[] {
  const out: EffectLine[] = [];
  for (const c of m.stats ?? []) {
    const s = STATS[c.stat];
    if (c.add !== undefined && c.add !== 0) {
      // Life goes in halves of a heart.
      const text = c.stat === 'maxHp' ? `${signed(c.add / 2)} ${Math.abs(c.add) === 2 ? 'corazón' : 'corazones'}` : `${s.name} ${signed(c.add)}`;
      out.push({ text, good: c.add > 0 === s.more });
    }
    if (c.mul !== undefined && c.mul !== 1) {
      const pct = Math.round((c.mul - 1) * 100);
      out.push({ text: `${s.name} ${signed(pct)} %`, good: c.mul > 1 === s.more });
    }
  }
  const b = m.bullets;
  if (b?.pierce) out.push({ text: `Atraviesa ${b.pierce} ${b.pierce === 1 ? 'enemigo' : 'enemigos'}`, good: true });
  if (b?.bounce) out.push({ text: `Rebota ${b.bounce} ${b.bounce === 1 ? 'vez' : 'veces'}`, good: true });
  if (b?.homing) out.push({ text: 'Balas que persiguen', good: true });
  if (b?.slow) out.push({ text: `Frena a quien toca un ${Math.round((1 - b.slow.mul) * 100)} % durante ${String(b.slow.time).replace('.', ',')} s`, good: true });
  if (b?.last?.mul) out.push({ text: `La última bala del cargador: daño ×${b.last.mul}`, good: true });
  if (b?.last?.pierce) out.push({ text: b.last.pierce >= 10 ? 'La última bala atraviesa a todos' : `La última bala atraviesa ${b.last.pierce} más`, good: true });
  if (b?.stick) out.push({ text: `Las balas se quedan pegadas ${String(b.stick.time).replace('.', ',')} s donde chocan`, good: true });
  if (b?.stick?.slow) out.push({ text: `Los pegotes frenan un ${Math.round((1 - b.stick.slow.mul) * 100)} % a quien los pisa`, good: true });
  if (b?.crit) out.push({ text: `${Math.round(b.crit.chance * 100)} % de balas con daño ×${String(b.crit.mul).replace('.', ',')}`, good: true });
  if (b?.wave) out.push({ text: 'Las balas van en tirabuzón', good: true });
  if (b?.pop) out.push({ text: `Las balas revientan en ${b.pop.count} palomitas más`, good: true });
  if (b?.arc) out.push({ text: `La corriente salta a ${b.arc.jumps === 1 ? 'un enemigo' : `${b.arc.jumps} enemigos`} más`, good: true });
  if (b?.rise) out.push({ text: `Cada rebote: daño +${Math.round(b.rise.step * 100)} %`, good: true });
  if (b?.focus) out.push({ text: `Golpes seguidos al mismo: daño +${Math.round(b.focus.step * 100)} % cada uno`, good: true });
  if (b?.far) out.push({ text: `Cuanto más lejos llega la bala, más daño: hasta ×${round1(b.far.mul)}`, good: true });
  if (b?.cutoff) out.push({ text: `Quien quede por debajo del ${Math.round(b.cutoff.below * 100)} % de vida, cae`, good: true });
  if (b?.recall) out.push({ text: 'Las balas atraviesan a todos y vuelven', good: true });
  const k = m.perks;
  if (k?.standby) out.push({ text: `Tras ${String(k.standby.time).replace('.', ',')} s sin disparar, la siguiente: daño ×${String(k.standby.mul).replace('.', ',')}`, good: true });
  if (k?.tacks) out.push({ text: `Cada voltereta deja ${k.tacks.count} chinchetas en el suelo`, good: true });
  if (k?.airbag) {
    out.push({ text: 'Al recibir un golpe, aparta a los enemigos', good: true });
    out.push({ text: `...y los frena un ${Math.round((1 - k.airbag.slow.mul) * 100)} % durante ${String(k.airbag.slow.time).replace('.', ',')} s`, good: true });
  }
  if (k?.wallet) {
    out.push({ text: `Cada cupón que lleves: daño +${Math.round(k.wallet.step * 100)} % (hasta +${Math.round(k.wallet.max * 100)} %)`, good: true });
    out.push({ text: `Cada golpe: ${k.wallet.fee} cupones de comisión`, good: false });
  }
  if (k?.orbit) out.push({ text: `Gira a tu alrededor y para una bala cada ${num(k.orbit.rest)} s`, good: true });
  if (k?.drone) out.push({ text: `Cada ${num(k.drone.every)} s, un paquete al más cercano`, good: true });
  if (k?.gas) out.push({ text: 'Quien cae explota y daña a los que tenga cerca', good: true });
  if (k?.fault) {
    out.push({ text: `Cada corazón que te falte: daño +${Math.round(k.fault.step * 100)} % (hasta +${Math.round(k.fault.max * 100)} %)`, good: true });
    out.push({ text: `Con la vida llena: daño ${Math.round((k.fault.full - 1) * 100)} %`, good: false });
  }
  if (k?.plant) out.push({ text: `Sin moverte ${num(k.plant.time)} s: cadencia +${Math.round((k.plant.mul - 1) * 100)} %`, good: true });
  if (k?.charge) out.push({ text: `+${k.charge} ${k.charge === 1 ? 'pila' : 'pilas'} por sala limpia`, good: true });
  if (k?.coupons) out.push({ text: `${Math.round(k.coupons * 100)} % de bajas con un cupón más`, good: true });
  if (k?.rollClear) out.push({ text: 'La voltereta corta balas', good: true });
  if (k?.rush) out.push({ text: `Tras recargar: cadencia +${Math.round((k.rush.mul - 1) * 100)} % durante ${String(k.rush.time).replace('.', ',')} s`, good: true });
  if (k?.shrug) out.push({ text: `${Math.round(k.shrug * 100)} % de golpes que no hacen daño`, good: true });
  if (k?.freeChests) out.push({ text: `${k.freeChests === 1 ? 'Un cofre' : `${k.freeChests} cofres`} por planta sin ticket`, good: true });
  if (k?.hurtRing) out.push({ text: `Al recibir un golpe suelta ${k.hurtRing} balas en corro`, good: true });
  if (k?.pet) {
    out.push({ text: `Sala limpia sin golpes: daño +${Math.round(k.pet.step * 100)} % (hasta +${Math.round(k.pet.step * k.pet.max * 100)} %)`, good: true });
    out.push({ text: 'Un golpe y vuelve a tener hambre', good: false });
  }
  if (k?.fullHpDamage) out.push({ text: `Con la vida llena: daño +${Math.round((k.fullHpDamage - 1) * 100)} %`, good: true });
  if (k?.grip) out.push({ text: 'Resbala: tarda en frenar y en girar', good: false });
  if (k?.hurtIframes) out.push({ text: `Tras un golpe, invulnerable ×${String(k.hurtIframes).replace('.', ',')} de tiempo`, good: true });
  if (k?.punchIn) out.push({ text: `Sala limpia en menos de ${k.punchIn} s: un cupón más`, good: true });
  if (k?.trial) out.push({ text: 'Se acaba al subir de planta', good: false });
  if (k?.discount) out.push({ text: `La tienda cobra un ${Math.round(k.discount * 100)} % menos`, good: true });
  if (k?.urgent) out.push({ text: `Tras cada voltereta, la siguiente bala: daño ×${String(k.urgent).replace('.', ',')}`, good: true });
  if (k?.replyAll) {
    out.push({ text: `${Math.round(k.replyAll.chance * 100)} % de aciertos se parten en ${k.replyAll.count} balas hacia otros`, good: true });
  }
  if (k?.chain) out.push({ text: 'La bala urgente siempre se parte, y sus trozos hacen el doble', good: true });
  if (k?.fullHpCharge) out.push({ text: `Sala limpia con la vida llena: +${k.fullHpCharge} ${k.fullHpCharge === 1 ? 'pila' : 'pilas'}`, good: true });
  if (k?.chargeMul) out.push({ text: `El objeto activo se carga un ${Math.round((k.chargeMul - 1) * 100)} % más deprisa`, good: true });
  if (k?.expiredChests) out.push({ text: `${Math.round(k.expiredChests * 10)} de cada 10 cofres de premio han caducado`, good: false });
  if (k?.queue) {
    out.push({ text: `Al entrar en una sala: daño ${Math.round((k.queue.start - 1) * 100)} %`, good: false });
    out.push({ text: `Cada ${k.queue.every} s en ella: daño +${Math.round(k.queue.step * 100)} % (hasta +${Math.round((k.queue.max - 1) * 100)} %)`, good: true });
  }
  if (k?.echo) out.push({ text: `Cada ${k.echo.every} s, un disparo se repite solo (daño ×${String(k.echo.mul).replace('.', ',')})`, good: true });
  if (k?.recorded) out.push({ text: `Quien te hiere queda grabado ${k.recorded.time} s: daño ×${String(k.recorded.mul).replace('.', ',')}`, good: true });
  if (k?.complaint) out.push({ text: `Tras un golpe: ${k.complaint.shots} disparos persiguen al culpable`, good: true });
  if (k?.escalate) out.push({ text: 'Las que persiguen al grabado: marca doble', good: true });
  if (k?.echoPierce) out.push({ text: `La repetición atraviesa ${k.echoPierce === 1 ? 'a un enemigo' : `a ${k.echoPierce} enemigos`}`, good: true });
  if (k?.stars) {
    out.push({ text: 'Sala limpia sin daño: una estrella', good: true });
    out.push({ text: `Con ${k.stars.need} estrellas: +${k.stars.hp / 2} ${k.stars.hp === 2 ? 'corazón' : 'corazones'}`, good: true });
    out.push({ text: 'Un golpe borra las estrellas', good: false });
  }
  if (k?.revive) out.push({ text: `Una vez: vuelve de la baja con ${k.revive / 2} ${k.revive === 2 ? 'corazón' : 'corazones'}`, good: true });
  return out;
}

/** What an active item does, and how to use it (with `keys`, the keys the player has chosen). */
export function activeLines(a: ActiveItemDef, keys: KeyWords = DEFAULT_KEY_WORDS): EffectLine[] {
  const e = a.effect;
  let what: string;
  if (e.type === 'clearFire') what = 'Borra las balas enemigas';
  else if (e.type === 'hold') what = `Congela la sala ${String(e.seconds).replace('.', ',')} s (a los jefes, los frena)`;
  else if (e.type === 'returnFire') what = 'Devuelve las balas cercanas a quien disparó';
  else if (e.type === 'swapGoods') what = 'Cambia lo que hay en la sala por algo parecido';
  else if (e.type === 'sellGoods') what = 'Vende lo que haya en el suelo por cupones';
  else what = `Cura ${e.amount / 2} ${e.amount === 2 ? 'corazón' : 'corazones'}`;
  return [
    { text: what, good: true },
    { text: a.singleUse ? singleUseHint(keys) : activeHint(a.charges, keys), good: true },
  ];
}

const round1 = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');

/** A weapon on paper: what it does in a second of trigger held (with its reloads), in one burst, in one pull, and how far it reaches. */
export interface WeaponProfile {
  /** Damage per second over many magazines (reloads included), if every bullet hits. */
  dps: number;
  /** Damage per second while the magazine lasts. */
  burst: number;
  /** Damage of one pull of the trigger (every pellet). */
  alpha: number;
  /** How far a bullet flies (px). */
  range: number;
  /** Seconds of fire a magazine gives. */
  magazineSeconds: number;
}

export function weaponProfile(w: WeaponDef): WeaponProfile {
  const alpha = w.damage * w.pellets;
  // Bursts (the Etiquetadora): the pause after each one slows the rate down.
  // Pressure (the Cafetera): every shot let go full, so the time to fill it goes on top.
  const rate = w.burst ? w.burst.shots / (w.burst.shots / w.fireRate + w.burst.pause) : w.pressure ? 1 / (1 / w.fireRate + w.pressure.time) : w.fireRate;
  // Gathering speed (the Molinillo): the climb costs the shots it would have fired in it.
  const climb = w.spin ? w.spin.up * (1 - (1 + w.spin.from) / 2) : 0;
  // Earning interest (the Hucha), the rounds that come in while the rest go out: it lasts until what is left earns nothing.
  const even = w.interest ? rate / w.interest.rate : 0;
  const magazineSeconds = even > w.magazine ? Math.log(even / (even - w.magazine)) / w.interest!.rate : w.magazine / rate + climb;
  const rounds = even > w.magazine ? rate * magazineSeconds : w.magazine;
  // Labels (the Etiquetadora): against one enemy, every `need`-th one also goes off.
  const tag = w.bullets?.tag;
  // Discs (the Videoclub) hit once on the way out and once more on the way back.
  // The Datáfono's instalments are always collected; of the Táper's cloud, two thirds of what it has in it,
  // four whiffs (it is also hurt on landing).
  const later = alpha * (w.bullets?.owe ? w.bullets.owe.times * w.bullets.owe.mul : 0) + (w.lob ? w.lob.cloud.damage * 4 : 0);
  // M14 (v3): of the Tendedero, the line; of the Lector, the mean price over a magazine on the same one;
  // of the Tubo, half way; of the Tragaperras, the mean prize (of several coins at once, half hit).
  const focus = w.bullets?.focus;
  const climbing = focus ? Array.from({ length: w.magazine }, (_, i) => 1 + focus.step * Math.min(i, focus.max)).reduce((a, b) => a + b, 0) / w.magazine : 1;
  const far = w.bullets?.far ? (1 + w.bullets.far.mul) / 2 : 1;
  const spins = w.reels?.reduce((n, p) => n + p.weight, 0) ?? 1;
  const luck = w.reels?.reduce((n, p) => n + (p.weight / spins) * p.mul * (p.fanDeg >= 360 ? 2 : p.count > 1 ? p.count / 2 + 0.5 : 1), 0) ?? 1;
  const direct = w.cord ? w.damage * w.cord.mul * (w.pellets - 1) : alpha * climbing * far * luck;
  const perShot = direct * (w.bullets?.recall ? 2 : 1) + later + (tag ? (w.damage * tag.mul) / tag.need : 0);
  // M14 (v4): of the Despertador, the bang too; of the Teléfono, the life nobody has to take off.
  const scale = (w.snooze ? 1 + w.snooze.mul : 1) / (1 - (w.bullets?.cutoff?.below ?? 0));
  return {
    dps: (scale * perShot * rounds) / (magazineSeconds + w.reloadTime),
    burst: (scale * perShot * rounds) / magazineSeconds,
    alpha,
    range: w.bulletSpeed * w.bulletLife,
    magazineSeconds,
  };
}

/** Ordinals for the labeller's line (the font has no «ª»). */
const ORDINALS: Record<number, string> = { 2: 'segunda', 3: 'tercera', 4: 'cuarta', 5: 'quinta' };

/** A weapon's numbers, so the differences between weapons can be read. */
export function weaponLines(w: WeaponDef): EffectLine[] {
  const shots = w.pellets > 1 ? ` × ${w.pellets}` : '';
  const range = Math.round((w.bulletSpeed * w.bulletLife) / 10) * 10;
  return [
    { text: `Daño ${round1(w.damage)}${shots} · ${round1(w.pressure ? 1 / (1 / w.fireRate + w.pressure.time) : w.fireRate)} disparos/s`, good: true },
    { text: `Cargador ${w.magazine} · recarga ${round1(w.reloadTime)} s · alcance ${range}`, good: true },
    // What its own bullets do (the megaphone): pierce from 20 up reads as «everyone».
    // M14 (l4b): the remote's pierce and criticals share a line; the soldering iron's drops that stay.
    ...(w.bullets?.pierce || w.bullets?.crit
      ? [{ text: [
          w.bullets.pierce ? (w.bullets.pierce >= 20 ? 'Atraviesa a todos y los empuja' : `Atraviesa ${w.bullets.pierce} ${w.bullets.pierce === 1 ? 'enemigo' : 'enemigos'}`) : '',
          w.bullets.crit ? `${Math.round(w.bullets.crit.chance * 100)} % con daño ×${String(w.bullets.crit.mul).replace('.', ',')}` : '',
        ].filter(Boolean).join(' · '), good: true }]
      : []),
    ...(w.bullets?.stick ? [{ text: `Las que fallan se quedan pegadas ${String(w.bullets.stick.time).replace('.', ',')} s`, good: true }] : []),
    // M14 (v1): what each of the five new ones does, in a line.
    ...(w.bullets?.pop ? [{ text: `Cada grano estalla en ${w.bullets.pop.count} palomitas`, good: true }] : []),
    ...(w.bullets?.recall ? [{ text: 'Atraviesa, vuelve a la mano y hiere dos veces', good: true }] : []),
    ...(w.bullets?.arc ? [{ text: `La corriente salta a ${w.bullets.arc.jumps} enemigos más`, good: true }] : []),
    ...(w.bullets?.bounce && !w.ray ? [{ text: `Rebota ${w.bullets.bounce} veces${w.bullets.rise ? ` · daño +${Math.round(w.bullets.rise.step * 100)} % en cada una` : ''}`, good: true }] : []),
    // M14 (v2): and the next five.
    ...(w.spin ? [{ text: `Coge velocidad en ${round1(w.spin.up)} s sin soltar el gatillo`, good: true }] : []),
    ...(w.bullets?.pull ? [{ text: 'Arrastra a los demás hacia el que golpea', good: true }] : []),
    ...(w.bullets?.quench ? [{ text: 'Su polvo apaga las balas que toca', good: true }] : []),
    ...(w.lob ? [{ text: `Vuela por encima de todo y apesta ${round1(w.lob.cloud.life)} s`, good: true }] : []),
    ...(w.bullets?.owe ? [{ text: `Y ${w.bullets.owe.times} plazos del ${Math.round(w.bullets.owe.mul * 100)} % del daño cada uno`, good: true }] : []),
    // M14 (v3): and five more.
    ...(w.cord ? [{ text: 'La cuerda barre a todos los que pilla en medio', good: true }] : []),
    ...(w.bullets?.focus
      ? [{ text: `Seguidos al mismo: +${Math.round(w.bullets.focus.step * 100)} % cada vez (tope +${Math.round(w.bullets.focus.step * w.bullets.focus.max * 100)} %)`, good: true }]
      : []),
    ...(w.fetch ? [{ text: 'Recoge los dardos del suelo y no recargas', good: true }] : []),
    ...(w.bullets?.far ? [{ text: `Cuanto más lejos, más daño: hasta ×${round1(w.bullets.far.mul)}`, good: true }] : []),
    ...(w.reels ? [{ text: `Cada tirada: una, tres, una gorda o ${Math.max(...w.reels.map((p) => p.count))} monedas`, good: true }] : []),
    // M14 (v4): and the last five.
    ...(w.swing ? [{ text: 'De cerca: golpea a todos y devuelve las balas', good: true }] : []),
    ...(w.snooze ? [{ text: 'Se quedan pegados y, al recargar, estallan todos', good: true }] : []),
    ...(w.leash ? [{ text: 'Sin soltar el gatillo, va adonde apuntes', good: true }] : []),
    ...(w.ray ? [{ text: 'Un rayo: llega en el acto y rebota una vez', good: true }] : []),
    ...(w.bullets?.cutoff ? [{ text: `Remata a quien deje con menos del ${Math.round(w.bullets.cutoff.below * 100)} % de vida`, good: true }] : []),
    ...(w.interest ? [{ text: 'Se llena sola: más deprisa cuanto más le quede', good: true }] : []),
    ...(w.pressure ? [{ text: `Mantén pulsado ${round1(w.pressure.time)} s y suelta: daño máximo`, good: true }] : []),
    // The labeller: bursts, and the label that goes off.
    ...(w.burst ? [{ text: `En ráfagas de ${w.burst.shots}${w.bullets?.tag ? ` · la ${ORDINALS[w.bullets.tag.need] ?? String(w.bullets.tag.need)} estalla` : ''}`, good: true }] : []),
  ];
}

/** One line of the stats table: the value without items, the value now, and whether it got better. */
export interface StatRow {
  label: string;
  base: string;
  now: string;
  /** 0 the same, 1 better than without items, -1 worse. */
  delta: -1 | 0 | 1;
}

function row(label: string, base: number, now: number, show: (n: number) => string, more: boolean): StatRow {
  const b = show(base);
  const n = show(now);
  const delta = b === n ? 0 : now > base === more ? 1 : -1;
  return { label, base: b, now: n, delta };
}

const shots = (w: WeaponDef): number => w.damage * w.pellets;
const reach = (w: WeaponDef): number => Math.round((w.bulletSpeed * w.bulletLife) / 10) * 10;

/** The weapon in hand, untouched and as the items leave it. */
export function weaponStatRows(base: WeaponDef, now: WeaponDef): StatRow[] {
  const dmg = (w: WeaponDef): string => (w.pellets > 1 ? `${round1(w.damage)} × ${w.pellets}` : round1(w.damage));
  return [
    { ...row('Daño', shots(base), shots(now), round1, true), base: dmg(base), now: dmg(now) },
    row('Cadencia', base.fireRate, now.fireRate, (n) => `${round1(n)}/s`, true),
    row('Cargador', base.magazine, now.magazine, String, true),
    row('Recarga', base.reloadTime, now.reloadTime, (n) => `${round1(n)} s`, false),
    row('Alcance', reach(base), reach(now), String, true),
    row('Dispersión', base.spreadDeg, now.spreadDeg, (n) => String(Math.round(n)), false),
  ];
}

/** The character, untouched and as the items leave it. */
export function characterStatRows(base: CharacterDef, now: CharacterDef): StatRow[] {
  return [
    row('Corazones', base.maxHp, now.maxHp, (n) => round1(n / 2), true),
    row('Velocidad', base.speed, now.speed, (n) => String(Math.round(n)), true),
    // In hundredths: the roll waits a few tenths, and an item changes it by a few hundredths.
    row('Voltereta cada', base.rollCooldown, now.rollCooldown, (n) => `${String(Math.round(n * 100) / 100).replace('.', ',')} s`, false),
  ];
}

/** El Becario Eterno's experience points in the inventory (none for the others): the points and the damage they add. */
export function meritRows(def: CharacterDef, merit: number): StatRow[] {
  const ab = def.ability;
  if (ab?.kind !== 'merit') return [];
  return [{ label: 'Experiencia', base: '0', now: `${merit} (daño +${Math.round(ab.step * merit * 100)} %)`, delta: merit > 0 ? 1 : 0 }];
}
