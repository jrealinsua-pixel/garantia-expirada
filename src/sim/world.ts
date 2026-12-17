// The simulation: pure, deterministic, no Phaser and no DOM. One call to step() is one tick of 1/60 s.
import { CHARACTERS } from '../data/characters.ts';
import { budgetCapOf, bulletSpeedOf, floorBossOf, HUB, ROOMS, slotEnemiesOf, templatesOf, toughened } from '../data/rooms.ts';
import { FINDABLE_WEAPONS, WEAPONS, weaponsUpTo } from '../data/weapons.ts';
import { ACTIVE_ITEMS, FINDABLE_ACTIVES, ITEMS, itemsUpTo } from '../data/items.ts';
import { ENEMIES } from '../data/enemies.ts';
import { VISITOR_TICKETS, visitorDef, VISITORS, type VisitorId } from '../data/visitors.ts';
import { suggestionDef } from '../data/suggestions.ts';
import { reviewSuggestion, type RunPrep, type Suggested } from './favors.ts';
import { faultScale, leaveGas, plantScale, sellPrice, standStill, updateGadgets } from './gadgets.ts';
import { deliver, deposit, hurtOnErrand, mature, newVisit, pickVisit, roomForErrand, termLeft, type Visit, type VisitStep, type VisitorPool } from './visitors.ts';
import { FINANCE_PRICE, RAFFLE_COUPONS, RAFFLE_PRICE, RAFFLE_PRIZES, SHOP_PRICES, SHOP_SHELVES, type RafflePrize, type ShopGood } from '../data/shop.ts';
import type { ActiveEffect, BlowerBrain, BulletBehaviour, CharacterDef, DummyDef, EnemyDef, Modifier, Perks, PropDef, ReelPrize, RoomTemplate, SurpriseDef, WeaponDef } from '../data/types.ts';
import { activeSynergies, moddedCharacter, moddedWeapon, perksOf } from './mods.ts';
import { SYNERGIES } from '../data/synergies.ts';
import { bossWarnSpot, isRunDown, shredBullet, shredSide, updateEnemies } from './enemies.ts';
import { PATTERNS } from '../data/patterns.ts';
import { conveyorPush, layRoomBelts, updateConveyors, type Conveyor } from './conveyors.ts';
import { updateClauses, type Clause } from './clauses.ts';
import { cutOff, dropClock, earnInterest, fireRay, flyYoyo, RAY_STEP, showRay, startSwing, stickClock, throwYoyo, updateClocks, updateSwings, type Clock, type Swing } from './gunplay-v4.ts';
import { dropDart, fanAngle, fanPeg, growFar, payOut, scanScale, spinReels, sweepCords, tiePegs, updateDarts } from './gunplay.ts';
import { updateCrates, type CrateDrop, type CrateState } from './crates.ts';
import { Rng } from './rng.ts';
import { pickFloorBoss } from './bosses.ts';
import { expandPattern, isAimed, type BulletColor, type Homing, type Pause, type PatternDef, type ShotSpec } from './patterns.ts';
import { generateFloor, generateWorkshop, OPPOSITE, type Dir, type Floor } from './floor.ts';
import {
  BACK_WALL_ROWS,
  buildRoom,
  doorApron,
  doorCells,
  enemyOfChar,
  fillTemplate,
  isWallAt,
  TILE,
  wallRectsNear,
  type PropInstance,
  type Room,
  type RoomDoor,
  type ChestTier,
  type Station,
  type StationKind,
  type TipSide,
  type FallSide,
  inPuddle,
  type Puddle,
} from './room.ts';
import { PROPS, REGLETA_CHANCE, SHELF_CHANCE, SPILL_CHANCE } from '../data/props.ts';
import { SPECIAL_HEARTS, SURGE_DAMAGE, SURGE_VALUE, TURBO_DAMAGE, TURBO_HEAL } from '../data/hearts.ts';
import { LORE } from '../data/lore.ts';
import { normalize, overlaps, pointInRect, type Rect } from './vec.ts';

export const DT = 1 / 60;
/** Height of the hand/gun pivot above the feet. */
export const BODY_HEIGHT = 14;
/** The floating hand orbits this point (feet minus this height) holding the gun. */
export const HAND_HEIGHT = 7;
/** Horizontal and vertical radius of that orbit. */
export const HAND_REACH = 10;
export const HAND_REACH_Y = 6;
/** Distance from the pivot to the muzzle. */
export const MUZZLE = 12;

export interface Input {
  /** Movement, each axis in [-1, 1]. */
  moveX: number;
  moveY: number;
  /** Aim point in world pixels. */
  aimX: number;
  aimY: number;
  fire: boolean;
  /** True only on the tick the button is pressed. */
  roll: boolean;
  reload: boolean;
  /** Change weapon on this tick: +1 the next one, -1 the previous one (wheel or button). */
  swap?: number;
  /** Use the active item on this tick (Q or a pad button). */
  useItem?: boolean;
  /**
   * The interact button was pressed on this tick (F or a pad button): talk, buy, open a chest.
   * Walking onto them no longer does it (nota del humano del 2026-10-30).
   */
  interact?: boolean;
  /** Test room only: name of a pattern (src/data/patterns.ts) the first dummy fires at the player. */
  debugPattern?: string;
}

export const NO_INPUT: Input = { moveX: 0, moveY: 0, aimX: 0, aimY: 0, fire: false, roll: false, reload: false };

export interface WeaponState {
  /** The weapon as the player's modifiers leave it (see refreshPlayer); `base` is the untouched one. */
  def: WeaponDef;
  base: WeaponDef;
  ammo: number;
  cooldown: number;
  /** Seconds left of reload, 0 when not reloading. */
  reload: number;
  /** Weapons that fire in bursts (WeaponDef.burst): shots of the current burst already fired. */
  burstN?: number;
  /** Weapons that build up pressure (WeaponDef.pressure): seconds the trigger has been held. */
  press?: number;
  /** Weapons that gather speed (WeaponDef.spin): how fast it is turning (0–1). */
  spin?: number;
  /** Fraction of a round its savings have earned so far (WeaponDef.interest). */
  earned?: number;
}

/** A round of the Dardos de Ventosa lying on the floor (WeaponDef.fetch), `t` s old, gone at `life`. */
export interface FloorDart {
  id: number;
  x: number;
  y: number;
  t: number;
  life: number;
  /** The weapon it goes back to, and which way it was flying. */
  weapon: string;
  dir: number;
}

export interface Player {
  /** Lector de Códigos (BulletBehaviour.focus): who it is scanning, the hits in a row before this one, and s left to go on. */
  scan?: { target: number; n: number; t: number };
  /** Yoyó de Campeonato (WeaponDef.leash): whether the trigger is held, and where it aims. */
  line?: { on: boolean; x: number; y: number };
  /**
   * The Tostadora's «Una de cada dos» (CharacterDef.ability): slices popped so far (the odd ones
   * come out burnt), and whether the reload under way spent enough to pop one when it ends.
   */
  toasts?: number;
  toastPrimed?: boolean;
  /** Modo Reposo (Perks.standby): seconds since its last shot. */
  restT?: number;
  /**
   * El Becario Eterno's «Experiencia demostrable» (CharacterDef.ability): points earned, whether
   * this room has hurt it, and the share of a coupon owed to it («Sin remunerar», carried over).
   */
  merit?: number;
  meritHurt?: boolean;
  unpaid?: number;
  /**
   * The Móvil Reacondicionado (CharacterDef.ability, 'phone'): px walked in a fight towards the next
   * battery, seconds it has stood still, and seconds left switched off («Batería al 1 %»).
   */
  phoneWalk?: number;
  stillT?: number;
  offT?: number;
  /** Pilas No Incluidas (Perks.rush): seconds left of firing faster after a reload. */
  rushT?: number;
  /** Número de Turno (Perks.queue): the steps its damage has gone up in this room (announced one by one). */
  queueLevel?: number;
  /** Contestador Automático (Perks.echo): seconds before the next shot is recorded, and the shot waiting to be played back. */
  echoCd?: number;
  echo?: { t: number; aim: number; power?: number; far?: number };
  /** Hoja de Reclamaciones (Perks.complaint): the enemy that last hurt the toaster, and the pulls left that chase it. */
  complaint?: { target: number; left: number };
  /** Valoración de Cinco Estrellas (Perks.stars): stars earned so far, and whether this room has hurt the toaster. */
  stars?: number;
  starsHurt?: boolean;
  /**
   * Mascota Virtual (Perks.pet): how fed it is (0 to its max), and whether the toaster has been hurt
   * since the last combat room was cleared (then clearing one does not feed it).
   */
  pet?: number;
  petHurt?: boolean;
  /** Caja de Chinchetas (Perks.tacks): tacks left so far by the roll under way. */
  tacksOut?: number;
  /** M14 (v6), src/sim/gadgets.ts. The satellite's angle and the seconds it still rests (Perks.orbit). */
  orbit?: { a: number; rest: number };
  /** The drone: where it is and seconds to its next parcel (Perks.drone). */
  drone?: { x: number; y: number; cd: number };
  /** Seconds standing still (Perks.plant), and the hearts missing last tick (Perks.fault). */
  plantT?: number;
  faultOn?: number;
  /** Pósit de Urgente: a roll has charged the next shot (it does Perks.urgent times the damage). */
  urgent?: boolean;
  /** The character as its modifiers leave it (see refreshPlayer); `base` is the untouched one. */
  def: CharacterDef;
  base: { def: CharacterDef };
  /** What items do to it, in the order they were picked up (synergies come on top, see refreshPlayer). */
  mods: Modifier[];
  /** Ids of the synergies switched on (src/data/synergies.ts), in table order. */
  synergies: string[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  aim: number;
  facing: 1 | -1;
  hp: number;
  /**
   * The Garantía Provisional (M9b 12a): life on loan, in halves of a heart like `hp`. A hit takes
   * it first; it is not healed, and it expires when the toaster goes down to another floor.
   */
  shield: number;
  /**
   * The special temporary hearts (M9b 12b, src/data/hearts.ts). `surge`: the Corazón de
   * Sobretensión, life on loan in halves (it pays before the warranty, and when a hit breaks it, it
   * shocks the room). `turbo`: the Corazón Modo Turbo is on (more damage until the next combat room
   * is cleared). Both are gone on the next floor.
   */
  surge: number;
  turbo: boolean;
  /** Seconds since the roll started, or -1 when not rolling. */
  rollT: number;
  rollDirX: number;
  rollDirY: number;
  rollCooldown: number;
  /** Giro de cuchillas (CharacterDef.ability, 'blades'): the enemies (and dummies) this roll has already ground. */
  bladeHits?: number[];
  /** Suela caliente (CharacterDef.ability, 'sole'): px walked since the last puff of steam. */
  soleWalked?: number;
  invulnerable: number;
  /** The weapon in hand: always one of `arsenal`, the one at `slot`. */
  weapon: WeaponState;
  /** Every weapon it carries, in the order they were found; each keeps its own ammo. */
  arsenal: WeaponState[];
  slot: number;
  /** Distance walked, for the walk animation. */
  walked: number;
  /** Discount coupons picked up (the currency). */
  coupons: number;
  /** Purchase tickets picked up (the keys): each opens one chest. */
  tickets: number;
  /** Ids of the passive items it carries (src/data/items.ts), in the order they were picked up. */
  items: string[];
  /**
   * The active item it carries (one at most) and the batteries it has stored; `rest`, the part of
   * a battery the Tecla Almohadilla has left for the next room.
   */
  active: { id: string; charge: number; rest?: number } | null;
}

/**
 * A discount coupon (currency), a spare heart (gives back `value` life; left alone at full
 * life), a weapon or a passive item (these two wait on a pedestal).
 */
/** `rasca`: a scratch card of the Sorteo de Fidelización (M14 (r2b)); it is only ever on a shelf, for sale. */
export type PickupKind = 'cupon' | 'corazon' | 'garantia' | 'turbo' | 'sobretension' | 'ticket' | 'arma' | 'objeto' | 'activo' | 'documento' | 'rasca';

/** Something lying on the floor that the player picks up by walking over it. */
export interface Pickup {
  id: number;
  kind: PickupKind;
  value: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it dropped: it can only be picked up (or pulled in) after PICKUP_DELAY. */
  age: number;
  /** A weapon lying on the floor (kind 'arma'): its id in src/data/weapons.ts. */
  weapon?: string;
  /** A passive or active item on its pedestal (kind 'objeto' or 'activo'): its id in src/data/items.ts. */
  item?: string;
  /** An active item's stored batteries (one put down keeps them). */
  charge?: number;
  /** A story document on the floor of a secret room (kind 'documento'): its id in src/data/lore.ts. */
  doc?: string;
  /** Put down just now under the toaster: it cannot be picked up until the toaster has stepped off it. */
  stepOff?: boolean;
  /** A coupon flying to the toaster over walls and furniture (the room is safe, M14b (h2)). */
  flying?: boolean;
  /** For sale on a shop shelf: its price in coupons (the interact button buys it, if it can be paid). */
  price?: number;
  /** Paid in life instead of coupons (the Oficina de Financiación, M14 (r2)): `price` is maximum life points taken for good. */
  pay?: 'vida';
}

/** Seconds after changing weapon before the new one fires (it is being drawn). */
export const SWAP_TIME = 0.22;
/** A weapon on the floor is picked up this close (px); it never flies to the player. */
const WEAPON_GRAB = 12;

/** Seconds a fresh pickup scatters before it can be collected. */
export const PICKUP_DELAY = 0.45;
/** Pickups closer than this to the player fly towards it (px). */
export const PICKUP_MAGNET = 44;
const PICKUP_GRAB = 8;
/** What is picked up with the interact button, not by walking over it (M14b (h2)). */
export const GRAB_KINDS: ReadonlySet<PickupKind> = new Set<PickupKind>(['arma', 'objeto', 'activo', 'ticket', 'documento']);
/** How close (px) the toaster must be to something on the floor to pick it up with the interact button. */
export const GRAB_REACH = 16;
/** Coupons flying to the toaster once the room is safe: their starting speed and the most (px/s). */
const COUPON_FLY = 160;
const COUPON_FLY_MAX = 320;
const PICKUP_FRICTION = 260;
const PICKUP_RADIUS = 2;

export interface Bullet {
  id: number;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  damage: number;
  knockback: number;
  color: BulletColor;
  /** Seconds alive, for the wave motion. */
  age: number;
  /** Direction and speed along it (the wave adds a sideways component). */
  dir: number;
  speed: number;
  wave?: { amp: number; freq: number };
  accel?: number;
  maxSpeed?: number;
  /** It flies in an arc (rad/s), or goes out and falls back (its speed as fired, and s to the top): see Common in patterns.ts. */
  curl?: number;
  ebb?: { speed: number; at: number };
  /** An asterisk's note (Pause.note): the spot on the floor it will go for. */
  note?: { x: number; y: number };
  homing?: Homing;
  /** It stops halfway and aims again (Pause); `resumed` once it has set off again. */
  pause?: Pause;
  resumed?: boolean;
  /** The player's bullets break it (the boss's loyalty cards). */
  shootable?: boolean;
  /** Player bullets with item behaviours: enemies it can still go through, walls it can still bounce off, */
  pierce?: number;
  bounce?: number;
  /** the enemies (and dummies) it already hit, and how it seeks the nearest enemy. */
  hits?: number[];
  seek?: NonNullable<BulletBehaviour['homing']>;
  /** Glitter: what it does to the speed of the enemies it hits (BulletBehaviour.slow). */
  slow?: NonNullable<BulletBehaviour['slow']>;
  /**
   * Age (s) at which its seeking last started: 0 when fired, and again every time it bounces or
   * goes through an enemy (M9b (14): the card and the manual or the drill complement each other).
   */
  seekFrom?: number;
  /** Shot down this tick: it is gone. */
  cut?: boolean;
  /** Player bullets: id of the weapon that fired it (how it is drawn). */
  weapon?: string;
  /** Player bullets: a slice of toast popped by a reload («Una de cada dos»); a burnt one wipes out enemy bullets. */
  toast?: 'golden' | 'burnt';
  /** Player bullets: a critical hit (its damage is already multiplied). */
  crit?: boolean;
  /** Player bullets: the last of the magazine with the limited-edition sticker (BulletBehaviour.last). */
  limited?: boolean;
  /** Player bullets: fired right after a roll with the Pósit de Urgente (its damage is already multiplied). */
  urgent?: boolean;
  /** Player bullets: a piece of one that split (Responder a Todos); it never splits again. */
  reply?: boolean;
  /** Player bullets with Plastilina Mezclada: they stick where they hit (BulletBehaviour.stick)... */
  stick?: NonNullable<BulletBehaviour['stick']>;
  /** ...and this one is stuck: it stays put and hurts every enemy that walks into it. */
  stuck?: boolean;
  /** Player bullets of the Etiquetadora: they leave a label on what they hurt (BulletBehaviour.tag). */
  tag?: NonNullable<BulletBehaviour['tag']>;
  /** Player bullets that pop into pieces where they end (BulletBehaviour.pop), and the pieces themselves. */
  pop?: NonNullable<BulletBehaviour['pop']>;
  piece?: boolean;
  /** Player bullets that come back (BulletBehaviour.recall); on its way back; its round goes back into the magazine. */
  recall?: NonNullable<BulletBehaviour['recall']>;
  returning?: boolean;
  refund?: boolean;
  /** Player bullets whose current jumps between enemies (BulletBehaviour.arc). */
  arc?: NonNullable<BulletBehaviour['arc']>;
  /** Player bullets that hit harder with each bounce (BulletBehaviour.rise), and the bounces counted so far. */
  rise?: NonNullable<BulletBehaviour['rise']>;
  rises?: number;
  /** M14 (v2): what drags the others towards whoever it hurts, the enemy bullets it can still put out, and the instalments it charges. */
  pull?: NonNullable<BulletBehaviour['pull']>;
  quench?: number;
  owe?: NonNullable<BulletBehaviour['owe']>;
  /** Player bullets in an arc over everything (WeaponDef.lob): the seconds it flies, its size and its cloud. */
  lob?: NonNullable<WeaponDef['lob']> & { time: number };
  /** M14 (v3): the count of hits in a row it follows, how far it has flown for its damage, and the dart it leaves on the floor. */
  focus?: NonNullable<BulletBehaviour['focus']>;
  far?: NonNullable<BulletBehaviour['far']>;
  flown?: number;
  fetch?: NonNullable<WeaponDef['fetch']>;
  /** Player bullets tied to the next peg of the pull (WeaponDef.cord): its id, and whom the pull's lines have already hit. */
  cord?: { to: number; mul: number; hits: (number | PropInstance)[] };
  /** It has a line on at least one side: the line does the hitting, and it flies past everyone. */
  tied?: boolean;
  /** M14 (v4): it stays where it hits as a clock; it is a yo-yo on its string; it is a beam (the corners it has turned this tick); it hangs up on who is nearly done. */
  snooze?: NonNullable<WeaponDef['snooze']>;
  leash?: {
    reach: number;
    /** Seconds between two hits on the same one, who has been hit and until when (by its age). */
    every: number;
    next: { who: number | PropInstance; at: number }[];
    /** Radians off the aim, and its damage after the first hit. */
    off: number;
    plain: number;
    /** A played-back throw: nobody holds it, it stays out this long (s). */
    auto?: number;
  };
  ray?: { x: number; y: number }[];
  cutoff?: NonNullable<BulletBehaviour['cutoff']>;
  /** Player bullets: what the reels paid (WeaponDef.reels). */
  prize?: ReelPrize['id'];
  /** Player bullets: the first after a rest with Modo Reposo (its damage is already multiplied). */
  rested?: boolean;
  /** Not a shot but an enemy bullet sent back (Devuélvase al Remitente), or a tack on the floor (Caja de Chinchetas). */
  look?: 'returned' | 'tack' | 'parcel' | 'batted';
  /** It comes down as it flies: px/s off its height over the floor (a parcel from the drone), down to a hand's. */
  sink?: number;
  /** Player bullets fired with pressure (WeaponDef.pressure): how full it was (0–1). */
  power?: number;
  /** Id of the enemy (or 'maniqui') that fired it, for the cause in the sick-leave report. */
  by?: string;
  /** Enemy bullets: the instance that fired it (Llamada Grabada marks it when the bullet hurts). */
  from?: number;
  /** Player bullets: the Contestador Automático's playback of a shot (its damage is already scaled). */
  echo?: boolean;
  /** Player bullets: Hoja de Reclamaciones, the enemy it chases and how hard it turns (degrees per second). */
  chase?: number;
  chaseTurn?: number;
  /**
   * Height above the floor it flies at (px). Walls and props stop it where its shadow, h px
   * below, meets them: in the three-quarter view a bullet flying along the back wall is drawn
   * over the wall's face without touching it.
   */
  h: number;
}

/**
 * A pattern being fired: its shots come out of (x, y) as their delay passes. `t` starts at
 * -telegraph, so the warning (blink, sound, marker) plays before the first shot.
 */
export interface Emitter {
  x: number;
  y: number;
  t: number;
  next: number;
  shots: ShotSpec[];
  owner: 'player' | 'enemy';
  /** Seconds of warning before the first shot (0 = fire at once). */
  telegraph: number;
  /** Id of whoever fires it (a dummy, later an enemy), to make it blink. */
  source?: number;
  /** Kind of whoever fires it (an enemy id or 'maniqui'), copied to its bullets. */
  by?: string;
  /** Height of the muzzle above the floor, copied to its bullets (Bullet.h). */
  height: number;
  /** Direction towards the target when fired, and whether the pattern follows it. */
  aim: number;
  aimed: boolean;
  color: BulletColor;
  /** It comes out of enemy `id`, (dx, dy) px from its feet, wherever that enemy walks (a boss drifting while it fires). */
  follow?: { id: number; dx: number; dy: number };
  /**
   * How its warning looks, if not the usual closing ring: a camera flash charging on the floor, or
   * the square shadow of a stamp coming down (with `stamp`).
   */
  mark?: 'flash' | 'stamp' | 'rain';
  /** «Lluvia en columnas» (mark `rain`): how far down the room its lane goes (px). */
  lane?: number;
  /**
   * A stamp coming down where it fires (the Director's «Denegado», BossStampAttack): when the
   * warning ends, a square of ink centred `STAMP_LIFT` px under (x, y), and whoever is under it is hurt.
   */
  stamp?: { w: number; h: number; life: number; max: number; damage: number };
  /** The directions its arms start in (SpiralDef.preview), drawn as long dotted lines while it warns. */
  arms?: number[];
}

/** Default warning for enemy attacks (s). Enough to react, short enough to stay tense. */
export const ENEMY_TELEGRAPH = 0.5;

export interface FireOptions {
  owner?: 'player' | 'enemy';
  telegraph?: number;
  source?: number;
  by?: string;
  /** Height of the muzzle above the floor (px, default 0). */
  height?: number;
  /** How its warning looks (Emitter.mark), and the stamp it brings down (Emitter.stamp). */
  mark?: 'flash' | 'stamp' | 'rain';
  stamp?: Emitter['stamp'];
  lane?: number;
}

export interface Dummy {
  id: number;
  def: DummyDef;
  x: number;
  y: number;
  /** Lean angle (radians) and its velocity: the dummy wobbles on its stand when hit. */
  lean: number;
  leanV: number;
  hitT: number;
  damageTaken: number;
  /** Datáfono (BulletBehaviour.owe): the plans it is paying, seconds to the next instalment, and between two. */
  plans?: { left: number; damage: number }[];
  planT?: number;
  planEvery?: number;
  /** Etiquetadora (BulletBehaviour.tag): labels stuck on it, and seconds before they peel off. */
  tags?: number;
  tagT?: number;
  /** Suela caliente (SoleAbility): seconds before the steam scalds it again. */
  scaldCd?: number;
}

/**
 * `roar`: a boss between two phases (it takes no damage and does nothing for BOSS_PHASE_BREAK s).
 * `dying`: a boss with no life left, coming apart for BOSS_DEATH s before it is taken out.
 */
export type EnemyState = 'walk' | 'warn' | 'charge' | 'brake' | 'stun' | 'idle' | 'fire' | 'off' | 'blink' | 'gone' | 'roar' | 'dying' | 'jam' | 'lurk' | 'reveal' | 'reverse';

export interface Enemy {
  id: number;
  def: EnemyDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: EnemyState;
  /** Seconds in the current state, and how long it lasts. */
  t: number;
  until: number;
  /** Locked direction of the current attack. */
  dirX: number;
  dirY: number;
  hitT: number;
  damageTaken: number;
  /** Seconds before it can push the player again. */
  contactCooldown: number;
  /** Distance travelled, for the walk animation. */
  moved: number;
  /** The enemy it escorts (see EnemyDef.escort), or -1. */
  owner: number;
  /** Free angle for brains that circle something (the moth's place in its orbit). */
  phase: number;
  /** Direction of the last bullet that hit it: it comes apart that way. */
  lastHit: number;
  /** Has gone into TURBO (chasers low on life). */
  turbo?: boolean;
  /** Where a blinker will switch back on (while it is switching off or gone). */
  dest?: { x: number; y: number };
  /** Air conditioners: seconds it has been swinging from side to side (its sweep). */
  sweepT?: number;
  /** Ticket dispensers: the turn it has called, lit on the floor (TurnCircle). */
  turn?: TurnCircle;
  /** Ticket dispensers: seconds before it calls its next turn. */
  callT?: number;
  /** Queue posts (QueuerBrain): the other post of its pair, while the tape joins them. */
  mate?: number;
  /** The other one of a pair, drawn with its own frames (EnemyAnim.altShift). */
  alt?: boolean;
  /** Queue posts: seconds before the pair (or the one left) next fires. */
  queueT?: number;
  /** Queue posts: the player is in the middle of its tape and close (the tape shortens and pushes). */
  tense?: boolean;
  /** Queue posts: seconds before working out again the way to where they want to stand (`dest`). */
  pathT?: number;
  /** Virtual assistants (ChatbotBrain): where the last hits came from (angles, oldest first). */
  heard?: number[];
  /** Virtual assistants: its shield of frequently asked questions, facing `dir` (towards the shots). */
  faq?: { dir: number; t: number; until: number };
  /**
   * Reception phones (PhoneBrain): passing the player on to the enemy `to` (or, without one,
   * putting them on hold), `t` s into its `until` s of warning.
   */
  transfer?: { to?: number; t: number; until: number };
  /** Reception phones: seconds before it can pass you on again; and whether its next attack is the call. */
  transferCd?: number;
  callNext?: boolean;
  /** Seconds before being hit makes a blinker vanish again; and the damage it had last tick. */
  blinkCd?: number;
  seenDamage?: number;
  /**
   * The smart speaker (ListenerBrain): its volume (0-1), seconds since the last shot it heard, where
   * it was fired from (until it gets there), and how many answers it has given.
   */
  volume?: number;
  quietT?: number;
  heardAt?: { x: number; y: number };
  answers?: number;
  /** Being watched live (a webcam shared its screen): for `t` more s its waits run `scale` times faster. */
  rush?: { t: number; scale: number };
  /** Remote-control cars: seconds before its batteries next give out (see RcCarBrain.stall). */
  stallT?: number;
  /**
   * A virtual assistant evading the question (ChatbotBrain.dodge): `t` s left of its glide, `cd` s
   * before it can do it again, `aimed` s the player has held their aim on it, `n` times so far.
   */
  evade?: { t: number; cd: number; aimed: number; n: number };
  /** Glitter (BulletBehaviour.slow): seconds left of going at `slowMul` of its speed. */
  slowT?: number;
  slowMul?: number;
  /** What it was slowed with, for the look: starch (the Plancha's Pulverizador, M13 (4)) instead of glitter. */
  slowLook?: 'starch';
  /** Suela caliente (SoleAbility): seconds before the steam scalds it again. */
  scaldCd?: number;
  /** Llamada Grabada (Perks.recorded): seconds left of taking `markMul` times the player's bullets. */
  markT?: number;
  markMul?: number;
  /** Datáfono (BulletBehaviour.owe): the plans it is paying, seconds to the next instalment, and between two. */
  plans?: { left: number; damage: number }[];
  planT?: number;
  planEvery?: number;
  /** Etiquetadora (BulletBehaviour.tag): labels stuck on it, and seconds before they peel off. */
  tags?: number;
  tagT?: number;
  /** Turrets that jam: volleys left before the next jam. */
  volleys?: number;
  /** Walls left to bounce off in this charge, or lunges left in this burst (M14b (h9a)). */
  bounces?: number;
  /** An enemy that follows in the player's footsteps: the path it remembers (M14b (h9c)). */
  trail?: { x: number; y: number }[];
  /** Air conditioners with a hose (BlowerBrain.hose): where it is plugged into the wall, and how far it reaches. */
  plug?: { x: number; y: number; reach: number };
  /** Ticket dispensers on the wall (TurnerBrain.wall): the spot against a wall it is going to, and seconds before it picks again. */
  wallSpot?: { x: number; y: number };
  wallT?: number;
  /** Bosses: index of the phase it is in, and of the attack it is doing or did last. */
  bossPhase?: number;
  attack?: number;
  /** Bosses with relays: seconds it has gone without any (see BossPhase.relays.every). */
  relayT?: number;
  /** Bosses: going round something in its way this tick (see bossRoam). */
  hugging?: boolean;
  /** Bosses that restructure their room: seconds since they last did (see BossPhase.restructure). */
  restructT?: number;
  /**
   * The Centralita's voice menu (BossMenuAttack): its zones on the floor (centres, numbered 1-n),
   * the one to press (`good`, an index), whether it has said which yet (and when: `saidAt`), `t` s
   * since the zones lit up, when the rain falls (`rainAt`) and whether it has.
   */
  menu?: { zones: Array<{ x: number; y: number; n: number }>; good: number; said: boolean; saidAt: number; t: number; rainAt: number; rained: boolean };
  /**
   * Bosses that put you through (BossPhase.transfer): seconds since the last transfer, how many so
   * far, and the circle marking the toaster while the bell rings (`t` s of `until`).
   */
  deptT?: number;
  deptCount?: number;
  deptMark?: { t: number; until: number };
  /** Bosses that go quiet (BossPhase.mute): seconds of attacks left before the next silence. */
  muteIn?: number;
  /** «Sincronizando…» (BossSyncAttack): its damage taken when the bar started filling. */
  syncFrom?: number;
  /** «Pase de temporada» (BossPhase.seasons): the season it is in, and seconds into it. */
  season?: number;
  seasonT?: number;
  /** A loot box that opened by itself (LootboxBrain): its selfSurprise comes out, not its surprise. */
  selfOpened?: boolean;
  /**
   * Bosses: seconds left of the current leg of its walk, how fast (share of its speed), which way
   * round the player (1 or -1) and how far from it.
   */
  legT?: number;
  legPace?: number;
  legSpin?: number;
  legKeep?: number;
  /**
   * The Nevera skating (BossBrain.glide): seconds before it may push off again, and px glided since
   * its last frost patch.
   */
  glideT?: number;
  glideTrail?: number;
  /**
   * The Router hopping to its relays (BossBrain.handoff): seconds until the next hop, and the hop
   * under way (the relay it goes to, seconds of warning left).
   */
  handoffIn?: number;
  handoff?: { relay: number; t: number; warn: number };
  /** Whether it has hopped to a relay before (the first hop says so). */
  hopped?: boolean;
  /**
   * The Política rolling itself up (BossBrain.scroll): what it is doing, seconds at it, the way it
   * rolls and px left; and whether its last clauses went down the room or across.
   */
  scroll?: { mode: 'open' | 'furl' | 'roll' | 'unfurl'; t: number; ux: number; uy: number; left: number };
  clauseDown?: boolean;
  /** The Fuente sloshing about (BossBrain.slosh): how far into this swell (0–1), and swells since it last spilt. */
  sloshT?: number;
  sloshN?: number;
  /** The Lavadora walking by pivots (BossBrain.waddle): seconds into this step, and which corner (1 or -1). */
  waddleT?: number;
  waddleSide?: number;
  /**
   * The Muñeco on its catwalk (BossBrain.catwalk): the end of the leg it walks (and whether it goes
   * across), seconds of pose left at the end of one, which side of the toaster it walks to next, and
   * whether its last leg went across.
   */
  catTo?: { x: number; y: number; across: boolean };
  catPose?: number;
  catSide?: number;
  catAcross?: boolean;
  /**
   * The Consola lagging (BossBrain.lag): where its ghost has got (it snaps there), seconds to the
   * next snap, and the spot of its last snap (where a rubber-band takes it back).
   */
  lagGhost?: { x: number; y: number; vx: number; vy: number };
  lagT?: number;
  lagPrev?: { x: number; y: number };
  /** The Director in his chair (BossBrain.chair): whether he has kicked off before. */
  kicked?: boolean;
  /**
   * The Centralita hauling herself about (BossBrain.cord): her cord plugged in at (ax, ay), the spot
   * (tx, ty) she stops at, the way she goes (ux, uy) and seconds since she threw it; seconds of rest
   * before the next throw; and whether she has thrown it before.
   */
  cord?: { ax: number; ay: number; tx: number; ty: number; ux: number; uy: number; t: number; warn: number };
  cordRest?: number;
  corded?: boolean;
  /**
   * The Trituradora on its tracks (BossBrain.treads): the way its front points (radians), what it is
   * doing (pivoting, marking its run, driving), seconds at it, and px of the run left.
   */
  tread?: { heading: number; mode: 'turn' | 'aim' | 'drive'; t: number; left: number };
  /** Whether it has driven before (the first run says so). */
  drove?: boolean;
  /**
   * Bosses that lay a conveyor belt (BossPhase.belt): the line along the end wall it rides (`x`),
   * how much faster than walking it goes there, and whether it has got there yet.
   */
  rail?: { x: number; move: number; on: boolean };
  /** Bosses that close the room with crates (BossPhase.crates): how far they have got. */
  crates?: CrateState;
  /**
   * Bosses on the catwalk (BossRunwayAttack): where it is walking to, px left before the next
   * flash, and seconds it has gone without getting anywhere (it gives up on a blocked catwalk).
   */
  runTo?: { x: number; y: number };
  /** The turn onto the catwalk: it first walks straight up or down to its lane, with no flashes. */
  runVia?: { x: number; y: number };
  runGap?: number;
  runStuck?: number;
  /** Shredders: bullets swallowed so far, and seconds left of chewing the last one (blades red). */
  swallowed?: number;
  chompT?: number;
  /** A photocopy (CopierBrain): the id of the photocopier that made it. Copies drop nothing. */
  copyOf?: number;
  /** Share of its pace it goes at (a copy: slower at everything, walking, waiting and attacking). */
  pace?: number;
  /** A copy fading out (its photocopier broke): seconds left before it falls. */
  fadeT?: number;
  /** Photocopiers: the enemy it is scanning (its id), or -1 when it will print sheets instead. */
  copyTarget?: number;
}

/**
 * A ball of frost thrown by a boss, then the patch it leaves. While `t` < 0 it is in the air,
 * flying from (fromX, fromY) to (x, y); at 0 it lands and the patch slows the player down
 * (to `slow` of its speed) inside an ellipse of `r` by `r` × FROST_FLAT until `t` reaches `life`.
 */
/** A puff of steam the Plancha de Vapor leaves on the floor (SoleAbility), or a forgotten lunch's cloud: `t` s old, gone at `life`. */
export interface Steam {
  id: number;
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  /** What it does to whoever has its feet on it, and every how many seconds. */
  damage: number;
  tick: number;
  /** The Táper Olvidado's cloud (M14 (v2)): green, and it stinks. */
  stink?: boolean;
}

export interface Frost {
  id: number;
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  slow: number;
  fromX: number;
  fromY: number;
  /** Height it is thrown from (px above the floor). */
  fromH: number;
  flight: number;
  /** Pattern it shatters into when it lands. */
  shatter?: string;
  /**
   * Not frost but an expired product the boss spits (its frame in the `producto-caducado` sheet):
   * it bursts where it lands and leaves no patch (`life` is 0).
   */
  product?: number;
  /** Not an expired product but this sprite (the Director's dismissal letters, `carta-despido`). */
  look?: string;
  /** A splash of the Fuente's (M14 (j5)): the puddle it leaves where it lands, drying after `life` s. */
  puddle?: { rx: number; ry: number; life: number };
  /**
   * Not frost but a label (this sprite) stuck on the floor: it slows the same, and is drawn as
   * the label (the Trituradora's «APTO» stickers, M12 (4c)).
   */
  sticker?: string;
  /**
   * Not frost but a building piece a bucket lobs (its frame in the `pieza` sheet): it lies on the
   * floor until `life`; stepping on it walking hurts (`damage`) and uses it up; a player bullet
   * sweeps it away (`swept`); rolling over it does nothing. It never slows anyone down.
   */
  brick?: number;
  damage?: number;
  swept?: boolean;
  /** A piece that lands under the player's feet does nothing until the player has stepped off it. */
  armed?: boolean;
  /** Not thrown but left behind by a skating boss (BossBrain.glide): it was never in the air. */
  trail?: boolean;
  /** Who threw it (enemy id, and its kind for the sick-leave report). */
  source: number;
  by: string;
}

/**
 * A square of red ink a DENEGADO stamp leaves on the floor (M10 planta 4 (4c)): `w` × `h` px centred
 * on (x, y), for `life` s (`t` counts up). Inside it the player cannot roll.
 */
export interface Ink {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  life: number;
  source: number;
}

/**
 * A turn called by a ticket dispenser (TurnerBrain): a circle of radius `r` on the floor with
 * number `num` (for window `desk`). `called`: the player has until `until` s to get into it;
 * `served`: it got there in time and the circle stops enemy bullets until `until`; `lost`: too
 * late, red until `until`. `t`: seconds in the current state.
 */
export interface TurnCircle {
  x: number;
  y: number;
  r: number;
  num: number;
  desk: number;
  state: 'called' | 'served' | 'lost';
  t: number;
  until: number;
}

/** Frost patches are flattened ellipses, as seen in three-quarter view. */
export const FROST_FLAT = 0.6;
/** No more patches than this at once: the oldest melts. */
export const MAX_FROST = 8;
/** No more patches of the Nevera's trail (Frost.trail) than this, besides those: the oldest melts. */
export const MAX_TRAIL = 8;
/** No more building pieces on the floor than this: the oldest is tidied away. */
export const MAX_BRICKS = 12;
/** Building pieces hurt within this radius of the player's feet (and are swept by bullets within it). */
export const BRICK_RADIUS = 5;

export type SimEvent =
  /** The interact button at a station of the Mostrador: it talks (or opens its panel). */
  | { type: 'interact'; station: StationKind }
  | { type: 'shot'; x: number; y: number; angle: number; weapon: string; limited?: boolean; urgent?: boolean; power?: number; spin?: number; prize?: ReelPrize['id'] }
  /** Responder a Todos: a bullet split at (x, y) into pieces flying off at `angles`. */
  | { type: 'replyAll'; x: number; y: number; angles: number[]; urgent?: boolean }
  | { type: 'hit'; x: number; y: number; angle: number; damage: number; target: number; crit?: boolean }
  | { type: 'bulletWall'; x: number; y: number; angle: number; bounced?: boolean }
  /** The player's modifiers changed (an item picked up or lost): its stats are recomputed. */
  | { type: 'mods'; id: string; added: boolean }
  /** A synergy switched on (or off: a piece of it was lost). */
  | { type: 'synergy'; id: string; added: boolean }
  /** A player bullet broke an enemy bullet that can be shot (a loyalty card). */
  | { type: 'bulletCut'; x: number; y: number; color: BulletColor }
  /** Giro de cuchillas: the rolling blender ground `target` (an enemy or a dummy) at (x, y), coming from `angle`. */
  | { type: 'blade'; x: number; y: number; angle: number; damage: number; target: number }
  /** Suela caliente: the steam on the floor scalded `target` (an enemy or a dummy) standing at (x, y). */
  | { type: 'scald'; x: number; y: number; damage: number; target: number; stink?: boolean }
  | { type: 'revive'; item: string; x: number; y: number; hp: number }
  | { type: 'jam'; x: number; y: number; source: number }
  /** A wind-up toy sets off, bounces off something, runs down, or starts winding itself up. */
  | { type: 'windGo' | 'windBounce' | 'windDown' | 'windUp'; x: number; y: number; source: number }
  /** A surprise envelope takes off or lands; or it breaks and `what` comes out (its SurpriseDef line). */
  | { type: 'hop' | 'hopLand'; x: number; y: number; source: number }
  /** A DENEGADO stamp: it rises to stamp (`tx`, `ty`), it lands and inks the floor (`hit`: the player was under it). */
  | { type: 'stampRise'; x: number; y: number; tx: number; ty: number; source: number }
  | { type: 'stamp'; x: number; y: number; w: number; h: number; hit: boolean; source: number }
  | { type: 'restructure'; count: number }
  | { type: 'clap'; boss: number; x: number; y: number }
  | { type: 'slid'; x: number; y: number }
  /** A ticket dispenser calls turn `num` to window `desk` (its circle at x, y); the player made it in time, or did not. */
  | { type: 'turnCall'; x: number; y: number; num: number; desk: number; source: number }
  | { type: 'turnServed'; x: number; y: number; source: number }
  | { type: 'turnLost'; x: number; y: number; source: number }
  /** A queue post broke: its tape snaps back into the other one (at x, y). */
  | { type: 'tapeSnap'; x: number; y: number; source: number }
  /** A virtual assistant learned where the shots come from: its shield goes up facing `dir`. */
  | { type: 'faqUp'; x: number; y: number; dir: number; source: number }
  /** A shot stopped by its shield of frequently asked questions. */
  | { type: 'faqBlock'; x: number; y: number; angle: number }
  /** A virtual assistant starts typing its bubbles. */
  | { type: 'typing'; x: number; y: number; source: number }
  /** A virtual assistant evades the question: it glides sideways along (dirX, dirY); `first`: its first time. */
  | { type: 'sidestep'; x: number; y: number; dirX: number; dirY: number; first: boolean; source: number }
  /** A skating boss pushes off (BossBrain.glide): which way, and how fast (px/s). */
  | { type: 'glide'; boss: number; x: number; y: number; dirX: number; dirY: number; speed: number }
  /** The Router starts a hop to one of its relays (BossBrain.handoff), and makes it. */
  | { type: 'handoffWarn'; boss: number; relay: number; x: number; y: number; tx: number; ty: number; time: number; first: boolean }
  | { type: 'handoff'; boss: number; relay: number; x: number; y: number; tx: number; ty: number }
  /** The Política rolls itself up, sets off rolling, and unrolls again (BossBrain.scroll). */
  | { type: 'scroll'; boss: number; x: number; y: number; mode: 'furl' | 'roll' | 'unfurl'; dirX: number; dirY: number }
  /** Clauses marked across the room, and one coming into force (src/sim/clauses.ts). */
  | { type: 'clauses'; boss: number; down: boolean; count: number; warn: number }
  | { type: 'clauseIn'; x: number; y: number }
  /** The Fuente's water comes to the end of a swell (BossBrain.slosh); `spill`: some went over the side. */
  | { type: 'slosh'; boss: number; x: number; y: number; dirX: number; spill: boolean }
  /** A boss walking by pivots lands the corner it swung (BossBrain.waddle): `side` 1 right, -1 left. */
  | { type: 'pivot'; boss: number; x: number; y: number; side: number }
  /** A boss on its catwalk strikes a pose at the end of a leg (BossBrain.catwalk); `first`: its first. */
  | { type: 'pose'; boss: number; x: number; y: number; first: boolean }
  /** A boss kicks off in its office chair (BossBrain.chair) along (dirX, dirY); `first`: its first. */
  | { type: 'chairKick'; boss: number; x: number; y: number; dirX: number; dirY: number; first: boolean }
  /** It rolls into a wall or a piece of furniture (BossBrain.chair). */
  | { type: 'chairBump'; boss: number; x: number; y: number }
  /** The Centralita throws her cord and plugs it in at (ax, ay) to haul herself there (BossBrain.cord). */
  | { type: 'cordThrow'; boss: number; x: number; y: number; ax: number; ay: number; first: boolean }
  /** Her haul is over: she unplugs it (`bump`: something stopped her on the way). */
  | { type: 'cordLetGo'; boss: number; x: number; y: number; bump: boolean }
  /** The Trituradora, lined up, marks its run (BossBrain.treads): from (x, y), `len` px along (dirX, dirY). */
  | { type: 'treadAim'; boss: number; x: number; y: number; dirX: number; dirY: number; len: number; first: boolean }
  /** And off it drives. */
  | { type: 'treadGo'; boss: number; x: number; y: number; dirX: number; dirY: number }
  /** Into a wall: it stops dead. */
  | { type: 'treadBump'; boss: number; x: number; y: number }
  /** It drives over a prop and crushes it. */
  | { type: 'crush'; boss: number; x: number; y: number; prop: string }
  /** A lagging boss snaps from (x, y) to (tx, ty) (BossBrain.lag); `back`: rubber-banding back. */
  | { type: 'lag'; boss: number; x: number; y: number; tx: number; ty: number; back: boolean }
  /** A forklift backing up: one beep (`first`: it has just put it in reverse). */
  | { type: 'reverseBeep'; x: number; y: number; first: boolean; source: number }
  /** A virtual assistant broke: «¿Le he ayudado?» over where it stood. */
  | { type: 'helpAsk'; x: number; y: number; source: number }
  /** A reception phone rings (its rings go off `at` s from now) or places its call. */
  | { type: 'phoneRing'; x: number; y: number; at: number[]; source: number }
  | { type: 'phoneCall'; x: number; y: number; source: number }
  /** A reception phone starts passing the player on to the enemy `to` («Le paso con un compañero»), or puts them on hold. */
  | { type: 'transferStart'; x: number; y: number; to?: number; source: number }
  /** ...and the two swap places: the phone was at (ax, ay) and is now at (bx, by). */
  | { type: 'transferDone'; ax: number; ay: number; bx: number; by: number; source: number; to: number }
  /** ...or the hold music starts, at (x, y). */
  | { type: 'onHold'; x: number; y: number; source: number }
  /** The player walked or rolled into a queue tape (at x, y, on it). Not every tick: see TAPE_BUMP_GAP. */
  | { type: 'tapeBump'; x: number; y: number }
  /** An air conditioner is about to blow its frost along the air. */
  | { type: 'acBlow'; x: number; y: number; source: number }
  /** The player tried to roll on ink: a clumsy step instead, no invulnerability. */
  | { type: 'rollDenied'; x: number; y: number; dirX: number; dirY: number }
  | { type: 'surprise'; x: number; y: number; line: string; spawned: number[]; coupons: number; enemy?: string; self?: boolean }
  /** A remote-control car overturns against something, rights itself, or its batteries give out. */
  | { type: 'carFlip' | 'carRight' | 'carStall'; x: number; y: number; source: number }
  /** A shredder: a bullet swallowed from the front, a fan of strips spat back, a lunge coming. */
  | { type: 'shred' | 'shredSpit' | 'shredJam'; x: number; y: number; source: number }
  /**
   * A photocopier lifts its lid to copy `target` (-1: nobody, it will print sheets); a copy
   * (`copy`, the new enemy's id) slides out of its tray; or it broke and its copies fade out.
   */
  | { type: 'copyScan'; x: number; y: number; target: number; source: number }
  | { type: 'copyMade'; x: number; y: number; copy: number; enemy: string; source: number }
  | { type: 'tonerOut'; x: number; y: number; source: number }
  | { type: 'reveal'; x: number; y: number; source: number }
  | { type: 'lagJump'; x: number; y: number; tx: number; ty: number; source: number }
  /** A webcam starts recording, loses the player, or shares its screen (`told` enemies attack now). */
  | { type: 'recStart'; x: number; y: number; source: number }
  | { type: 'recLost'; x: number; y: number; source: number }
  | { type: 'alert'; x: number; y: number; told: number[]; source: number }
  // The smart speaker (M14 (v7b)): its ring goes up to `mark` of its lights, it answers, or it wonders if you are there.
  | { type: 'speakerUp'; x: number; y: number; mark: number; source: number }
  | { type: 'speakerAnswer'; x: number; y: number; n: number; source: number }
  | { type: 'speakerBored'; x: number; y: number; source: number }
  | { type: 'bulletFade'; x: number; y: number }
  | { type: 'roll'; x: number; y: number; dirX: number; dirY: number }
  /** M14b (h7): a roll took the toaster up onto something low (a table, a box, a drum) to jump it. */
  | { type: 'vault'; x: number; y: number; dirX: number; dirY: number; prop: string }
  | { type: 'reloadStart'; time: number }
  | { type: 'reloadEnd' }
  /** The Tostadora popped a slice of toast at the end of a reload (burnt: every second one). */
  | { type: 'toast'; x: number; y: number; angle: number; burnt: boolean }
  /** Pilas No Incluidas: a fresh magazine fires faster for `time` s. */
  | { type: 'rush'; x: number; y: number; time: number }
  /** Caja de Cartón Vacía: a hit that did nothing («Era solo la caja»). */
  | { type: 'shrug'; x: number; y: number }
  /** Taza de Mejor Empleado: the first hit from full life, and the mug's bonus is gone until healed. */
  | { type: 'mugLost'; x: number; y: number }
  /** Tarjeta de Fichar: the room was cleared in `secs` s, under its limit, and one more coupon pops out at (x, y). */
  | { type: 'punch'; x: number; y: number; secs: number }
  /** Código Promocional Caducado: the chest this room would have left has expired. */
  | { type: 'expired'; x: number; y: number }
  /** Número de Turno: the queue moved on one (`top`: the damage will not go up any more in this room). */
  | { type: 'queue'; level: number; top: boolean; x: number; y: number }
  /** Contestador Automático: a shot recorded (`played` false) or played back (true). */
  | { type: 'echo'; played: boolean; x: number; y: number; angle: number; weapon: string }
  /** Llamada Grabada: the enemy that hurt the toaster is marked. */
  | { type: 'recorded'; target: number; x: number; y: number; time: number }
  /** Hoja de Reclamaciones: the complaint is filed against `target` (`shots` pulls will chase it). */
  | { type: 'complaint'; target: number; shots: number; x: number; y: number }
  /** Etiquetadora: a label stuck on `target` (an enemy or a dummy), the `count`-th in a row. */
  | { type: 'tag'; target: number; count: number; x: number; y: number }
  /** Etiquetadora: «Rebajado», the labels on `target` go off, hurting `hit` enemies round (x, y). */
  | { type: 'markdown'; target: number; x: number; y: number; radius: number; hit: number }
  /** Valoración de Cinco Estrellas: a star earned (`stars` of `need`), the heart they pay (`paid`), or the stars wiped by a hit (`stars` 0, `was`). */
  | { type: 'stars'; stars: number; need: number; x: number; y: number; paid?: boolean; was?: number }
  /** The Móvil Reacondicionado: switched off by standing still (`on` false) or back on (`on` true). */
  | { type: 'phoneOff'; on: boolean; x: number; y: number }
  /** «Experiencia demostrable»: a point earned (`level` of `max`), or points lost to a hit (`was` before it). */
  | { type: 'merit'; level: number; max: number; x: number; y: number; was?: number }
  /** Contrato en Prácticas: up a floor, and the contract is over (the item has left the inventory). */
  | { type: 'trialEnd'; item: string; x: number; y: number }
  | { type: 'empty' }
  | { type: 'charge'; x: number; y: number; dirX: number; dirY: number; source: number }
  | { type: 'brake'; x: number; y: number; source: number }
  | { type: 'bonk'; x: number; y: number; dirX: number; dirY: number; source: number }
  | { type: 'contact'; x: number; y: number; dirX: number; dirY: number; source: number }
  | { type: 'switchOn'; x: number; y: number; source: number }
  | { type: 'dart'; x: number; y: number; dirX: number; dirY: number; source: number }
  /** A chaser (the mixer) lunges, and goes into TURBO when low on life. */
  | { type: 'lunge'; x: number; y: number; dirX: number; dirY: number; source: number }
  | { type: 'turbo'; x: number; y: number; source: number }
  /** A blinker (the remote) switches off at (x, y) to reappear at (tx, ty); then switches on there. */
  | { type: 'blinkOut'; x: number; y: number; tx: number; ty: number; source: number }
  | { type: 'blinkIn'; x: number; y: number; source: number }
  /** A boss throws a ball of frost from (x, y) to land at (tx, ty) in `flight` s; then it lands. */
  | { type: 'frostThrow'; x: number; y: number; tx: number; ty: number; flight: number; source: number }
  | { type: 'frostLand'; x: number; y: number; r: number; product?: number; look?: string; brick?: number; sticker?: string }
  /** A building piece is stepped on (it hurt) or swept away by a bullet. */
  | { type: 'brickStep' | 'brickSwept'; x: number; y: number; brick: number; angle?: number }
  /** A boss starts a new phase of its fight. */
  | { type: 'bossPhase'; boss: number; phase: number; name: string; reboot?: string; line?: string; stage?: number }
  /** The Centralita's voice menu: its zones light up on the floor (Enemy.menu). */
  | { type: 'menuZones'; boss: number; count: number }
  /** It says which zone to press (number `n`); the others are about to get the rain. */
  | { type: 'menuOption'; boss: number; n: number; x: number; y: number }
  /** The rain falls on the wrong zones (their centres). */
  | { type: 'menuRain'; boss: number; zones: Array<{ x: number; y: number }> }
  /** The bell: a circle marks the toaster, about to be put through to another department. */
  | { type: 'deptMark'; boss: number; x: number; y: number }
  /** A boss gone quiet for `time` s (BossPhase.mute): its lights blank, the moment to hit it. */
  | { type: 'mute'; boss: number; x: number; y: number; time: number; line?: string }
  /** A boss diagnoses the toaster (BossPatternAttack.scan): a scanner beam on it for `time` s, and `line`. */
  | { type: 'scan'; boss: number; time: number; line: string }
  /** A conveyor belt starts up (Conveyor, src/sim/conveyors.ts), or stops when its boss falls. */
  | { type: 'conveyor'; id: number; on: boolean; x: number; y: number }
  /** The intake rollers at the end of a belt catch the toaster and throw it back (`dirX`, `dirY`). */
  | { type: 'bite'; x: number; y: number; dirX: number; dirY: number; source: number }
  /** A chunk of crates is marked on the floor (BossPhase.crates): `count` tiles round (x, y), down in `warn` s. */
  | { type: 'crateMark'; x: number; y: number; count: number; warn: number }
  /** And it lands: `count` stacks round (x, y), each at its spot (bottom-centre). */
  | { type: 'crateLand'; x: number; y: number; count: number; spots: Array<{ x: number; y: number }> }
  /** Put through: the toaster went from (fromX, fromY) to (x, y), in department `dept` (1-4). */
  | { type: 'deptTransfer'; boss: number; fromX: number; fromY: number; x: number; y: number; dept: number }
  /** A boss breaks out of its shell (BossPhase.shed): the prop is left at (x, y) (bottom-centre). */
  | { type: 'shed'; boss: number; x: number; y: number; prop: string }
  /** A boss calls its helpers (BossPhase.summon): they pop out next to it. */
  | { type: 'summon'; boss: number; x: number; y: number; spawned: number[] }
  /** The catwalk starts (the boss sets off) and each camera flash is left on the floor. */
  | { type: 'runway'; boss: number; x: number; y: number }
  | { type: 'flash'; x: number; y: number }
  /** A boss plants a relay (the Router's repeaters), and marks dropped connections on the floor. */
  | { type: 'relayPlant'; x: number; y: number; source: number }
  | { type: 'drops'; boss: number; count: number }
  /** Every enemy bullet (and whatever was in the air) vanished at once: a boss changed phase or fell. */
  | { type: 'fireCleared'; points: Array<{ x: number; y: number; color: BulletColor }> }
  /** A boss has no life left: it comes apart for `duration` s, then the usual `death`. */
  | { type: 'bossDying'; boss: number; x: number; y: number; duration: number; enemy: string }
  /** An enemy came apart. `alt` is how high it flew; `angle` the direction of the killing shot. */
  | { type: 'death'; x: number; y: number; alt: number; angle: number; enemy: string; source: number }
  /** Picked something up; `total` is the coupons after it, the life for a heart, the tickets for a ticket. */
  | { type: 'pickup'; x: number; y: number; kind: PickupKind; value: number; total: number; weapon?: string; item?: string }
  /** The player took weapon `weapon` in hand (`slot` of `count` it carries); `found` when it was just picked up. */
  | { type: 'swap'; weapon: string; slot: number; count: number; found: boolean }
  /**
   * The goods lift came up where the boss fell (it can be used once it is `ready`). `service`: it
   * is the Servicio Técnico's (M12 (2)), going up, and the run is already won (record it now).
   */
  | { type: 'lift'; x: number; y: number; service?: true }
  | { type: 'liftReady'; x: number; y: number }
  /** The toaster stepped on the Mostrador's conveyor: the hub is done and a run starts (see leaveHub). */
  | { type: 'leaveHub'; x: number; y: number }
  /**
   * The toaster stepped on the lift: the floor is done (see World.won). `final`: there was no lift,
   * this was the last floor of the run and its boss has fallen: the whole run is won (M11 3).
   */
  | { type: 'floorDone'; x: number; y: number; seconds: number; kills: number; coupons: number; final?: boolean }
  | { type: 'restock' }
  /** A cleared room left its reward: a ticket popped out, or a chest turned up. */
  | { type: 'reward'; reward: RoomReward; x: number; y: number; tier?: ChestTier }
  /** Walked into a shut chest: opened with a ticket (`item` is what came out), or locked (no ticket). */
  | { type: 'chest'; x: number; y: number; opened: boolean; tickets: number; item?: string; tier?: ChestTier; allen?: boolean }
  /** Plastilina Mezclada: a bullet stuck where it hit (`slows`: with Manualidades). */
  | { type: 'stick'; x: number; y: number; slows: boolean }
  /** M14 (v1): a kernel pops; the current jumps from the first point on; a disc is back in the hand. */
  | { type: 'pop'; x: number; y: number; count: number }
  | { type: 'arc'; points: { x: number; y: number }[] }
  | { type: 'caught'; x: number; y: number; weapon: string }
  /** M14 (v2): magnets drag these towards (x, y); a lunch box bursts on the floor; an instalment is paid (`last`: it fell paying it). */
  | { type: 'pull'; x: number; y: number; from: { x: number; y: number }[] }
  | { type: 'splat'; x: number; y: number; radius: number; hit: number }
  | { type: 'instalment'; x: number; y: number; target: number; damage: number; left: number; last: boolean }
  /** M14 (v3): the same item through the scanner again (`n` in a row, `full`: no dearer than this); a dart lies on the floor, or is picked up. */
  | { type: 'price'; x: number; y: number; target: number; n: number; full: boolean }
  | { type: 'dartDown'; x: number; y: number }
  | { type: 'dartUp'; x: number; y: number; reloading: boolean }
  /** M14 (v4): enemy bullets sent back by a swing; a clock stays somewhere (`on` someone), is told to ring and goes off; a beam, corner by corner; somebody is hung up on. */
  | { type: 'batted'; points: { x: number; y: number }[] }
  | { type: 'clockSet'; x: number; y: number; on?: number }
  | { type: 'clockRing'; x: number; y: number }
  | { type: 'clockBoom'; x: number; y: number; radius: number }
  | { type: 'ray'; points: { x: number; y: number }[]; stopped: boolean; echo?: boolean }
  /** Hucha de Cerdito (M14 (p5)): its savings have earned the weapon in hand one more round. */
  | { type: 'interest'; x: number; y: number; ammo: number }
  | { type: 'hungUp'; x: number; y: number; target: number }
  /** Modo Reposo: it has rested enough, the next shot is the strong one. */
  | { type: 'rested'; x: number; y: number }
  /** A weapon that builds up pressure: it starts (`full` in `time` s), and it is full. */
  | { type: 'press'; full: boolean; time: number }
  /** Mascota Virtual: fed one level (`level` up to `max`), or starved back to 0 by a hit (`was` the level it had). */
  | { type: 'pet'; level: number; max: number; x: number; y: number; was?: number }
  /** Mando con Vibración: hurt, the toaster shakes out a ring of its own bullets. */
  | { type: 'hurtRing'; x: number; y: number; count: number }
  /** Walked onto something for sale: bought it (`left` coupons after paying), or not (too poor, or a heart with all its life). */
  | { type: 'shop'; x: number; y: number; outcome: 'bought' | 'poor' | 'full' | 'insolvent'; good: PickupKind; price: number; left: number; item?: string; pay?: 'vida' }
  /** A scratch card bought and scratched (M14 (r2b)): what it said (the prize lies in front of the shelf). */
  | { type: 'raffle'; x: number; y: number; prize: RafflePrize }
  /**
   * The floor's visitor (M14 (p1)), at its feet (x, y), was spoken to: `ask` (the errand is on now),
   * `wait` (not done yet) or `done` (it is; a ticket handed over counts as done there and then).
   */
  | { type: 'visit'; x: number; y: number; id: VisitorId; step: VisitStep }
  /** Its errand moved on: a room counted, did not (`no`), a hit took the count away (`lost`), or it is done and its prize is out at (x, y). */
  /** The Buzón's suggestion (M14 (p3)) is settled; done, its prize turns up at (x, y). */
  | { type: 'suggestion'; id: string; done: boolean; x: number; y: number }
  | { type: 'errand'; id: VisitorId; step: 'cuenta' | 'no' | 'lost' | 'dent' | 'hecho' | 'ingreso' | 'tarde'; rooms: number; coupons?: number; x: number; y: number }
  /** The active item was used (`effect` is its effect's type). */
  | { type: 'active'; item: string; effect: string; x: number; y: number }
  /** Q with an active item that cannot be used now (not charged, or nothing to heal). */
  /** Q did nothing: not enough batteries or, with `pointless` (the effect's type), nothing for it to do. */
  | { type: 'activeEmpty'; item: string | null; charge: number; needs: number; pointless?: string }
  /** Devuélvase al Remitente: these enemy bullets turned round. Cambio sin Ticket: what lay here was swapped. */
  | { type: 'returned'; points: Array<{ x: number; y: number }> }
  | { type: 'swapped'; points: Array<{ x: number; y: number }> }
  /** Caja de Chinchetas: a tack dropped. Airbag de Segunda Mano: it went off. Monedero Electrónico: the fee of a blow. */
  | { type: 'tack'; x: number; y: number }
  | { type: 'airbag'; x: number; y: number; radius: number }
  | { type: 'walletFee'; x: number; y: number; paid: number; left: number }
  /** Vendo por No Usar: what lay here was sold. Satélite: it stopped a bullet. Dron: a parcel on its way. Bombona: bang. */
  | { type: 'sold'; points: Array<{ x: number; y: number }>; coupons: number }
  | { type: 'orbitHit'; x: number; y: number }
  | { type: 'parcel'; x: number; y: number; angle: number }
  | { type: 'gas'; x: number; y: number; radius: number }
  /** Piloto de Avería: a heart less, and the damage it adds now. Patas Antideslizantes: feet down, or up again. */
  | { type: 'fault'; x: number; y: number; bonus: number }
  | { type: 'planted'; on: boolean; x: number; y: number }
  /** A battery went into the active item (a combat room was cleared): `charge` of `needs`. */
  /** A battery into the active item: a room cleared, or (`walked`) the Móvil's «Carga en movimiento». */
  | { type: 'battery'; item: string; charge: number; needs: number; walked?: boolean }
  /** A hold (Música de Espera) ended: enemies and their bullets move again. */
  | { type: 'holdEnd' }
  /** The shutters of the room come down (shut) or roll up. */
  | { type: 'doors'; shut: boolean }
  /** The player walked through a door into floor room `id` (coming in through its `via` wall). */
  | { type: 'room'; id: number; via: Dir }
  /** A boss makes its entrance (World.intro): the player stands still for `duration` s. */
  | { type: 'bossIntro'; boss: number; duration: number }
  /** The entrance is over (or was skipped): the fight starts. */
  | { type: 'bossIntroEnd'; boss: number; skipped: boolean }
  /** The player lost `damage` life (now `hp`); `dirX, dirY` is where the blow came from towards it. */
  | { type: 'hurt'; x: number; y: number; damage: number; hp: number; dirX: number; dirY: number; source: number; shield?: number; covered?: number; surge?: number }
  /** The Corazón de Sobretensión broke: every enemy in `targets` took SURGE_DAMAGE. */
  | { type: 'surge'; x: number; y: number; targets: { id: number; x: number; y: number }[] }
  /** The Corazón Modo Turbo ran out (a combat room was cleared, M9b 12b). */
  | { type: 'turboEnd' }
  /** A prop that can blow up (at its feet x, y) was hit: `damage` of its `hp` taken; then lit, then the blast (M9b 13a). */
  | { type: 'propHit'; x: number; y: number; damage: number; hp: number }
  | { type: 'propLit'; x: number; y: number; fuse: number }
  | { type: 'blast'; x: number; y: number; radius: number; prop: string; floorY: number }
  /**
   * A prop that zaps (PropDef.zap, M14b (h11a1)) starts crackling at its feet (x, y): in `warn` s it
   * zaps within `radius` of (cx, cy); then it does, and `targets` are what it hit (the toaster too).
   */
  | { type: 'zapWarn'; x: number; y: number; cx: number; cy: number; radius: number; warn: number }
  | { type: 'zap'; x: number; y: number; cx: number; cy: number; radius: number; targets: Array<{ x: number; y: number }>; player: boolean; puddles: Puddle[] }
  /** A water jug burst (PropDef.spill, M14b (h11a3)) at its feet (x, y), leaving `puddle`. */
  | { type: 'spill'; x: number; y: number; puddle: Puddle }
  /**
   * A shelf (PropDef.topple, M14b (h11a2)) at its feet (x, y): hit (`wear` of its `hp`), starting
   * to go over `side` (it comes down in `warn` s on `area`), and down (`targets` were under it).
   */
  | { type: 'shelfHit'; x: number; y: number; wear: number; hp: number }
  | { type: 'shelfWobble'; x: number; y: number; side: FallSide; warn: number; area: Rect }
  | { type: 'shelfFall'; x: number; y: number; side: FallSide; area: Rect; targets: Array<{ x: number; y: number }>; player: boolean }
  /** A prop that breaks into nothing (PropDef.crumble) is gone: `shot` to bits, or its time up. */
  | { type: 'propCrumble'; x: number; y: number; prop: string; shot: boolean }
  /** «Almacenamiento lleno»: a boss drops temporary props (BossFolderAttack) at these spots. */
  | { type: 'folders'; boss: number; spots: Array<{ x: number; y: number }> }
  /** «Sincronizando…»: a boss starts filling its bar for `time` s (BossSyncAttack). */
  | { type: 'sync'; boss: number; time: number }
  /** The bar filled (`done`: the ring goes out) or was broken by the toaster. */
  | { type: 'syncEnd'; boss: number; x: number; y: number; done: boolean }
  /** A boss's rain: `cols` lanes marked from the back wall down. */
  | { type: 'rain'; boss: number; cols: number }
  /** «Pase de temporada»: a boss's phase starts season `index` (BossPhase.seasons), called `name`. */
  | { type: 'season'; boss: number; x: number; y: number; index: number; name: string }
  /** A loot box starts rattling: it is about to open by itself (LootboxBrain). */
  | { type: 'lootShake'; x: number; y: number; id: number }
  /** A table was tipped over (M9b 13b) to face `side`; hit while covering (`wear` of `hp`); broken. */
  | { type: 'tip'; x: number; y: number; side: TipSide }
  | { type: 'tableHit'; x: number; y: number; wear: number; hp: number; side: TipSide }
  | { type: 'tableBroke'; x: number; y: number; side?: TipSide }
  /** The player has no life left: the run is over. */
  | { type: 'down'; x: number; y: number; source: number; cause: DownCause }
  | { type: 'telegraph'; x: number; y: number; time: number; aim: number; aimed: boolean; color: BulletColor; source?: number };

export interface World {
  seed: string;
  /** Which floor of the store this is (1: the warehouse, 2: Informática). For now it only picks the look. */
  level: number;
  tick: number;
  rng: Rng;
  room: Room;
  player: Player;
  bullets: Bullet[];
  dummies: Dummy[];
  enemies: Enemy[];
  emitters: Emitter[];
  pickups: Pickup[];
  /** Loot decks of a world without a floor (made the first time a chest opens). */
  looseDecks?: { weapons: string[]; items: string[]; actives: string[] };
  /** Frost thrown by a boss: in the air or lying on the floor. */
  frost: Frost[];
  /** Squares of DENEGADO ink on the floor (Ink). */
  ink: Ink[];
  /** Conveyor belts running in this room (src/sim/conveyors.ts): the Trituradora's, M12 (4b). */
  conveyors: Conveyor[];
  /** Stacks of crates on their way down (src/sim/crates.ts): the Trituradora's, M12 (4c). */
  crates: CrateDrop[];
  /** Strips of contract closing the floor (M14 (j6), src/sim/clauses.ts). */
  clauses: Clause[];
  /** Suela caliente (M13 (4), the Plancha de Vapor): the puffs of steam she leaves as she walks. */
  steam: Steam[];
  /** Dardos de Ventosa (M14 (v3)): the rounds waiting on the floor to be picked up. */
  darts: FloorDart[];
  /** M14 (v4): the swings under way (Raqueta Matamoscas) and the clocks waiting to ring (Despertador con Repetición). */
  swings: Swing[];
  clocks: Clock[];
  /** Bombona de Camping: where somebody fell, and seconds to the bang (src/sim/gadgets.ts). */
  gas?: Array<{ x: number; y: number; t: number }>;
  events: SimEvent[];
  nextId: number;
  /** Enemies taken apart so far. */
  kills: number;
  /** The same, by enemy id (M14 glosario): what the profile adds up for the glossary and the achievements. */
  killsBy: Record<string, number>;
  /** Hits the toaster has taken on this floor, by what dealt them (DownCause.by): the report tells (M14f (f2)). */
  hurtsBy: Record<string, number>;
  /** Synergies switched on at some point of this floor (M14 logros), in the order they came. */
  synergiesSeen: string[];
  /** Bosses beaten on this floor without the player losing life since their entrance (M14 logros). */
  flawless: string[];
  /** Visitors whose errand has been done on this floor (M14 (p1)), but for the ones already in the Mostrador. */
  helped: VisitorId[];
  /** Who this run can meet at the entrances (WorldOptions.visitors); carried from floor to floor. */
  visitors?: VisitorPool;
  /** In the Mostrador: what the waiting room has for the next run (M14 (p3)); leaveHub applies it. */
  prep?: RunPrep;
  /** The Buzón's suggestion taken for this floor (only floor 1). */
  suggestion?: Suggested;
  /** Whether the player has been hurt since the last boss entrance (what `flawless` reads). */
  hurtSinceIntro: boolean;
  /** Story documents picked up in this run (src/data/lore.ts), carried up from floor to floor. */
  docs: string[];
  /** Seconds the room has been empty, counting towards its restock. */
  emptyT: number;
  /** Contrato en Prácticas: the contracts that ended on the way up to this floor, to be announced on its first tick. */
  trialEnded?: string[];
  /** The tick the shutters came down in this room (Tarjeta de Fichar times the fight from it). */
  shutTick: number;
  /** Whether this world spawns the room's enemies at all. */
  spawnsEnemies: boolean;
  /** The player is down: input is ignored and nothing can hurt it any more. */
  over: boolean;
  /** Tests and tools only: nothing hurts the player. */
  noDamage: boolean;
  /** What took the player down (null while it is up), for the sick-leave report. */
  cause: DownCause | null;
  /**
   * The room's shutters are down: in a combat room until its last enemy falls; in the test room,
   * always (nobody leaves the test room).
   */
  doorsShut: boolean;
  /** The floor being played, or null for a single room (the test room, ?sala=). */
  floor: FloorRun | null;
  /** A boss is making its entrance: nothing moves but the clock (see BOSS_INTRO). */
  intro: BossIntro | null;
  /** The goods lift down to the next floor, once the boss has fallen. */
  lift: Lift | null;
  /**
   * The last floor's boss has fallen (no lift there: the run ends on its own after FINALE_DELAY,
   * time to pick up the coupons). Where it fell, and the seconds since.
   */
  finale?: { x: number; y: number; t: number } | null;
  /** The toaster took the lift (or the last floor's boss fell): the floor is done and the world stands still. */
  won: boolean;
  /**
   * This run has the Servicio Técnico's appointment (Profile.service, M12): beating the last
   * floor's boss opens the lift up to SERVICE_LEVEL instead of ending the run.
   */
  service: boolean;
  /**
   * Characters unlocked in the profile (WorldOptions.unlocked): their starting weapons can turn up
   * in this run's chests and pedestals (weaponPool). Carried from the Mostrador to every floor.
   */
  unlocked: readonly string[];
  /**
   * Weapons and items this run keeps out of its loot (WorldOptions.locked): the rewards of the
   * achievements not earned yet (lockedContent in src/data/logros.ts). Carried to every floor; the
   * game shortens it when an achievement is earned mid-run, so the next floor already has it.
   */
  locked: readonly string[];
  /** Seconds left of a hold (Música de Espera): enemies, their bullets and attacks stand still. */
  holdT: number;
  /** The last tick the player bumped into a queue tape with a noise (holdTapes). */
  tapeBumpTick?: number;
  /** The Mostrador: the toaster stepped on the conveyor, the hub stands still and a run is due (see leaveHub). */
  leftHub: boolean;
  /** A single room (no floor): chests opened without a ticket in it (see FloorRun.freeChests). */
  freeChests?: number;
  /**
   * Bullets born in the middle of the bullet update (the Mando con Vibración's ring, when a bullet
   * hurts the toaster): they join the others once it is over (see step).
   */
  pendingBullets?: Bullet[];
}

export interface Lift {
  x: number;
  y: number;
  /** The Servicio Técnico's lift, up to the secret floor (on the last floor, with the appointment). */
  service?: true;
  /** Seconds since it came up: it takes the toaster from LIFT_READY on. */
  t: number;
}

/** Seconds the lift takes to come up and be ready (the «Liquidación total» stamp is read meanwhile), and how close the toaster's feet must be (px). */
export const LIFT_READY = 2.6;
export const LIFT_RADIUS = 12;
/** Half size of the lift's plate (the sprite is 40 × 20 px of plate). */
export const LIFT_HALF = { x: 20, y: 10 };

export interface BossIntro {
  /** Id of the boss. */
  boss: number;
  /** Seconds since it started. */
  t: number;
  /** Fire was released since it started: pressing it again skips the rest. */
  armed: boolean;
}

/** Seconds a boss's entrance lasts (name card and motto), and how soon it can be skipped. */
export const BOSS_INTRO = 3.6;
export const BOSS_INTRO_SKIP = 0.8;
/** Speed of a boss's bullets while on hold (Música de Espera): it slows down instead of stopping. */
export const HOLD_BOSS_SCALE = 0.5;

/** Seconds a boss stops between two phases (no damage, no attacks), and how long it takes to fall. */
export const BOSS_PHASE_BREAK = 1.6;
export const BOSS_DEATH = 2.6;

/** What each room of a floor is and what is left in it. */
export interface FloorRoomState {
  /** Its template with the slots already filled (enemies and obstacles for its depth). */
  template: RoomTemplate;
  /** Built the first time the player walks in, and kept. */
  room: Room | null;
  visited: boolean;
  /** No enemies left (rooms without combat are clear from the start). */
  cleared: boolean;
  /** Coupons left lying on its floor when the player walked out. */
  pickups: Pickup[];
  /** What a combat room leaves when it is cleared, besides its coupons (decided with the floor). */
  reward?: RoomReward;
  /** The goods lift, once its boss has fallen: it stays in its room when the player walks out. */
  lift?: Lift | null;
}

/** A ticket (a key) or a chest that a ticket opens. */
export type RoomReward = 'ticket' | 'chest' | 'heart' | 'shield' | 'turbo' | 'surge';
/**
 * The economy is scarce (nota del humano del 2026-10-30): a run starts with one ticket, each floor
 * has one combat room that leaves a ticket, two chests wait in the treasure room (one more in the
 * secret room), and now and then a cleared combat room leaves another chest. There are more
 * chests than tickets: often one stays shut.
 */
export const START_TICKETS = 1;
/** Combat rooms of each floor that leave a ticket when cleared. */
export const FLOOR_TICKETS = 1;
/** Chance that any other combat room leaves a chest when cleared (decided with the floor). */
export const CLEAR_CHEST_CHANCE = 0.15;
/**
 * Chance that a combat room with no ticket and no chest leaves a spare heart when cleared (decided
 * with the floor, M9b 15). Without them nothing heals between the start and the boss but the shop,
 * and the bot reached the boss with half a heart: hard was turning into impossible. M14b (h4), nota del
 * humano del 2026-11-13: from 35 % to 15 %; the first floor gave enough to refill the life one and a
 * half times.
 */
export const CLEAR_HEART_CHANCE = 0.15;
/**
 * Chance that a combat room with no ticket and no chest leaves a Garantía Provisional instead
 * (decided before the heart, M9b 12a): rarer than a heart, but the commonest of the special ones.
 */
export const CLEAR_SHIELD_CHANCE = 0.08;
/** The provisional warranty: what one gives (a heart) and the most the toaster can carry (two). */
export const SHIELD_VALUE = 2;
export const SHIELD_MAX = 4;
/** Chests in the treasure room: one (M14b (h3): never two chests in the same room). */
export const TREASURE_CHESTS = 1;
/** Combat rooms of each floor that always leave a chest when cleared (after the ticket's): with the treasure room's, two chests a floor, each in its own room. */
export const FLOOR_CHESTS = 1;
/** Coupons that spill out of a chest with its item. */
export const CHEST_COUPONS = 1;
/** Odds that a chest is the premium one (only good things in it). */
export const PREMIUM_CHANCE = 0.15;
/** Odds that a chest holds a weapon, or an active item (else a passive item). */
const CHEST_WEAPON = 0.2;
const CHEST_ACTIVE = 0.25;
/** How close the toaster's feet have to get to a chest to open it with the interact button (px). */
const CHEST_REACH = 10;
/** How close (px) to a standing table the toaster must be to tip it over. */
export const TIP_REACH = 8;

export interface FloorRun {
  layout: Floor;
  /** Id of the room the player is in. */
  current: number;
  /** Indexed by room id. */
  rooms: FloorRoomState[];
  /** Weapons still to be found on this floor, next one first (a seeded shuffle of weaponPool). */
  weapons: string[];
  /** Passive items still to be found on this floor, next one first (a seeded shuffle of itemsUpTo(level)). */
  items: string[];
  /** Active items still to be found on this floor (a seeded shuffle of FINDABLE_ACTIVES). */
  actives: string[];
  /** Chests opened without a ticket on this floor (Perks.freeChests, the Allen key). */
  freeChests?: number;
  /** Who waits at the entrance, and its errand (M14 (p1)). */
  visit: Visit | null;
  /** Template letter of the boss this floor brings (src/sim/bosses.ts pickFloorBoss; M14 (j1)). */
  boss: string;
}

/** What dealt the last blow: an enemy id (or 'maniqui'), and whether it was a bullet or a body. */
export interface DownCause {
  by: string;
  how: 'bullet' | 'contact';
}

/** Seconds the player cannot be hurt again after a hit (it blinks meanwhile). */
export const HURT_IFRAMES = 1.1;
/** Seconds the toaster cannot be hurt after a backup brings it back. */
export const REVIVE_IFRAMES = 2.5;
/** Px beyond its body at which a rolling toaster in flight mode cuts enemy bullets. */
export const ROLL_CUT_REACH = 4;
/** Enemy bullets this close to the player vanish when it is hurt, so one mistake costs one hit. */
export const HURT_CLEAR_RADIUS = 56;
/** The player's hit box for enemy bullets: a small circle on the body, smaller than the sprite. */
export const PLAYER_HURT_RADIUS = 4;
export const PLAYER_HURT_Y = 9;

export interface WorldOptions {
  seed: string;
  room?: string;
  /** A concrete template (a filled floor room) instead of one of ROOMS by id. */
  template?: RoomTemplate;
  /** Floor rooms picked by id have their slots filled for this depth (default 3). */
  depth?: number;
  /** Walls with a door (default: see buildRoom). */
  doors?: readonly Dir[];
  character?: string;
  /** Leave the room's enemies out (tests that only need the player and the dummies). */
  noEnemies?: boolean;
  /** Play a whole generated floor (seeded by `seed`), starting in its entrance. Ignores room and template. */
  floor?: boolean;
  /** Which floor of the store (default 1). */
  level?: number;
  /** The run has the Servicio Técnico's appointment (World.service). In the hub, see HubOptions. */
  service?: boolean;
  /** The Mostrador de Devoluciones (the hub between runs) instead of a room or a floor. */
  hub?: HubOptions;
  /**
   * Characters unlocked in the profile (Profile.unlocked): the starting weapons of the others join
   * the findable ones (weaponPool). Missing: none (tests, bots and the test room).
   */
  unlocked?: readonly string[];
  /**
   * Weapons and items left out of every loot deck (World.locked): the rewards of the achievements
   * not earned yet. Missing: none (tests, bots and the test room have everything).
   */
  locked?: readonly string[];
  /**
   * Template letter of the boss this floor (or this single room) brings instead of the one the seed
   * picks (src/sim/bosses.ts): tests and `?jefe=`. Ignored unless it is a boss's letter.
   */
  boss?: string;
  /** Visitors the floors of this run can have at their entrance (visitorPool). Missing: none (tests, bots, the daily challenge). */
  visitors?: VisitorPool;
  /** Who waits at this floor's entrance, whatever the seed says (tests and `?visita=`). */
  visit?: VisitorId;
}

/** Who is in the Mostrador this time (the profile decides; see src/sim/dialogue.ts). */
export interface HubOptions {
  /** The Chatarrero turns up once a boss has fallen; without him his spot is clear floor. */
  chatarrero?: boolean;
  /** Visitors whose errand has been done (Profile.visitors): they sit in the waiting room (M14 (p2)). */
  guests?: readonly string[];
  /** The appointment with the Servicio Técnico is granted: the runs started here carry it (World.service). */
  service?: boolean;
}

export function createWorld(opts: WorldOptions): World {
  const unlocked = opts.unlocked ?? [];
  const locked = opts.locked ?? [];
  const pool = (level: number): string[] => weaponPool(level, opts.character ?? 'tostadora', unlocked, locked);
  const forced = opts.boss !== undefined && ENEMIES[enemyOfChar(opts.boss) ?? '']?.boss ? opts.boss : undefined;
  const floor = opts.floor && !opts.hub ? planFloor(opts.seed, opts.level ?? 1, pool(opts.level ?? 1), locked, forced) : null;
  const single = opts.hub ? HUB : opts.template ?? ROOMS[opts.room ?? 'sala-pruebas'];
  let tpl = floor ? floor.rooms[floor.current]!.template : single;
  if (!tpl) throw new Error(`Unknown room ${opts.room}`);
  const filled = !floor && !opts.template && tpl.kind && tpl.kind !== 'hub';
  if (filled) {
    const level = opts.level ?? 1;
    tpl = fillTemplate(tpl, new Rng(`sala:${opts.seed}`), { depth: opts.depth ?? 3, pool: slotEnemiesOf(level), boss: forced ?? floorBossOf(level), cap: budgetCapOf(level) });
  }
  const def = CHARACTERS[opts.character ?? 'tostadora'];
  if (!def) throw new Error(`Unknown character ${opts.character}`);
  const wdef = WEAPONS[def.startWeapon];
  if (!wdef) throw new Error(`Unknown weapon ${def.startWeapon}`);
  const room = floor ? floorRoomOf(floor, floor.current) : buildRoom(tpl, opts.doors);
  if (opts.hub && !opts.hub.chatarrero) {
    room.stations = room.stations.filter((st) => st.kind !== 'chatarrero');
    room.props = room.props.filter((pr) => pr.def.id !== 'chatarrero');
  }
  // And the waiting room only has whoever has been helped (M14 (p2)).
  if (opts.hub) {
    const here = opts.hub.guests ?? [];
    const away = VISITORS.filter((v) => !here.includes(v.id));
    room.stations = room.stations.filter((st) => !away.some((v) => v.id === st.kind));
    room.props = room.props.filter((pr) => !away.some((v) => v.prop === pr.def.id));
  }
  let nextId = 1;
  const dummies: Dummy[] = room.dummySpawns.map((s) => ({ id: nextId++, def: s.def, x: s.x, y: s.y, lean: 0, leanV: 0, hitT: 0, damageTaken: 0 }));
  const w: World = {
    seed: opts.seed,
    level: opts.level ?? 1,
    tick: 0,
    rng: new Rng(opts.seed),
    room,
    player: {
      def,
      base: { def },
      mods: [],
      synergies: [],
      x: room.playerStart.x,
      y: room.playerStart.y,
      vx: 0,
      vy: 0,
      aim: 0,
      facing: 1,
      hp: def.maxHp,
      shield: 0,
      surge: 0,
      turbo: false,
      rollT: -1,
      rollDirX: 1,
      rollDirY: 0,
      rollCooldown: 0,
      invulnerable: 0,
      weapon: newWeapon(wdef),
      arsenal: [],
      slot: 0,
      walked: 0,
      coupons: 0,
      tickets: floor ? START_TICKETS : 0,
      items: [],
      active: null,
    },
    bullets: [],
    dummies,
    enemies: [],
    emitters: [],
    pickups: [],
    frost: [],
    ink: [],
    conveyors: [],
    crates: [],
    clauses: [],
    steam: [],
    darts: [],
    swings: [],
    clocks: [],
    events: [],
    nextId,
    kills: 0,
    killsBy: {},
    hurtsBy: {},
    synergiesSeen: [],
    flawless: [],
    helped: [],
    ...(opts.visitors ? { visitors: opts.visitors } : {}),
    hurtSinceIntro: true,
    docs: [],
    emptyT: 0,
    shutTick: 0,
    spawnsEnemies: !opts.noEnemies,
    over: false,
    noDamage: false,
    cause: null,
    doorsShut: room.kind === 'test',
    floor,
    intro: null,
    lift: null,
    won: false,
    service: opts.service ?? opts.hub?.service ?? false,
    unlocked,
    locked,
    holdT: 0,
    leftHub: false,
  };
  w.player.arsenal.push(w.player.weapon);
  layRoomBelts(w);
  if (floor) {
    floor.rooms[floor.current]!.visited = true;
    const back = !!opts.visit && !!opts.visitors?.back.includes(opts.visit);
    floor.visit = opts.visit ? newVisit(opts.visit, back) : pickVisit(opts.seed, w.level, opts.visitors);
    if (floor.visit) placeVisitor(room, floor.visit.id);
    setDoorTiles(w, true);
    return w;
  }
  // The test room lays out every findable weapon on its pedestals, to try them all; a treasure
  // (or secret) room played on its own stocks its pedestals as on a floor (and the secret one keeps
  // its story document).
  if (room.kind === 'hub') return w;
  if (room.kind === 'test') stockPedestals(w, [...FINDABLE_WEAPONS], [], []);
  else if (room.kind === 'shop') stockShop(w, decksOf(w));
  else if (room.kind === 'rare') stockRare(w, decksOf(w));
  else if (room.kind === 'treasure' || room.kind === 'secret') {
    const decks = lootDecks(opts.seed, opts.level ?? 1, pool(opts.level ?? 1), locked);
    stockPedestals(w, decks.weapons, decks.items, decks.actives);
    if (room.kind === 'secret') placeStoryDoc(w);
  }
  if (w.spawnsEnemies) spawnRoomEnemies(w);
  // Walking into a combat room brings its shutters down until the last enemy falls.
  if (fights(room) && w.enemies.length > 0) w.doorsShut = true;
  startIntro(w);
  return w;
}

/**
 * The run that starts when the toaster steps on the Mostrador's conveyor: floor 1 of a new run,
 * seeded by `seed` (the caller picks a fresh one per run), with the same character. Null while
 * the toaster has not stepped on it (or outside the hub).
 */
export function leaveHub(w: World, seed: string): World | null {
  if (w.room.kind !== 'hub' || !w.leftHub) return null;
  const visitors = w.visitors ? { visitors: w.visitors } : {};
  const run = createWorld({ seed, floor: true, level: 1, character: w.player.base.def.id, service: w.service, unlocked: w.unlocked, locked: w.locked, ...visitors });
  applyPrep(run, w.prep ?? {});
  return run;
}

/** What was arranged in the waiting room (M14 (p3)), on the first floor of the run: the Regalo's swap and the Buzón's suggestion. */
function applyPrep(run: World, prep: RunPrep): void {
  const gift = prep.gift;
  if (gift && ITEMS[gift] && run.player.tickets > 0) {
    run.player.tickets--;
    giveItem(run, gift);
    // (So it does not turn up again.)
    run.floor!.items = run.floor!.items.filter((id) => id !== gift);
  }
  if (prep.suggestion && suggestionDef(prep.suggestion)) run.suggestion = { id: prep.suggestion, state: 'encargo' };
}

/** The Buzón's suggestion, looked at again (`bossDown`: the floor's boss has just fallen, and it is settled). */
function checkSuggestion(w: World, bossDown: boolean): void {
  const res = reviewSuggestion(w, w.tick * DT, bossDown);
  if (!res) return;
  const p = w.player;
  const at = res === 'hecha' ? freeSpot(w, p.x, p.y + 18, 8) : p;
  const prize = suggestionDef(w.suggestion!.id)!.prize;
  if (res === 'hecha') {
    if ('tickets' in prize) for (let i = 0; i < prize.tickets; i++) dropTicket(w, at.x, at.y);
    else {
      for (let i = 0; i < prize.coupons; i++) {
        const a = (i / prize.coupons) * Math.PI * 2;
        w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, age: 0 });
      }
    }
  }
  w.events.push({ type: 'suggestion', id: w.suggestion!.id, done: res === 'hecha', x: at.x, y: at.y });
}

/**
 * Swaps the body in the Mostrador (the tablón's use key, M13 (1)): the character on display walks
 * on with its own life and starting weapon, where the other one stood. Only in the hub, where
 * nobody carries anything yet; false (and nothing changes) elsewhere or for an unknown id.
 */
export function setCharacter(w: World, id: string): boolean {
  const def = CHARACTERS[id];
  const wdef = def ? WEAPONS[def.startWeapon] : undefined;
  if (w.room.kind !== 'hub' || !def || !wdef) return false;
  const p = w.player;
  p.base = { def };
  p.def = def;
  p.mods = [];
  p.synergies = [];
  p.weapon = newWeapon(wdef);
  p.arsenal = [p.weapon];
  p.slot = 0;
  p.hp = def.maxHp;
  p.rollT = -1;
  p.rollCooldown = 0;
  refreshPlayer(p);
  return true;
}

/** How close (px) the toaster's feet must be to a station of the hub to use it. */
export const STATION_REACH = 30;
/** The same for a floor's visitor (M14 (p1)): from two steps away, so the toaster does not stand in front of who is talking. */
export const VISITOR_REACH = 46;

/** The hub's station the toaster is standing at (the closest within STATION_REACH), or null. */
export function nearStation(w: World): Station | null {
  const p = w.player;
  let best: Station | null = null;
  let bestD = Infinity;
  for (const st of w.room.stations) {
    const d = Math.hypot(st.x - p.x, st.y - p.y);
    if (d < bestD && d < (visitorDef(st.kind) ? VISITOR_REACH : STATION_REACH)) {
      best = st;
      bestD = d;
    }
  }
  return best;
}

/** Whether the toaster's feet are on the hub's conveyor (not just brushing its sides; against the wall behind it counts). */
export function onBelt(w: World): boolean {
  const b = w.room.belt;
  const p = w.player;
  return !!b && p.x > b.x + 4 && p.x < b.x + b.w - 4 && p.y > b.y && p.y < b.y + b.h;
}

/** The hub: stepping on the conveyor (not rolling over it) ends it. */
function updateBelt(w: World): void {
  if (w.room.kind !== 'hub' || w.leftHub || isRolling(w.player) || !onBelt(w)) return;
  const p = w.player;
  w.leftHub = true;
  p.vx = 0;
  p.vy = 0;
  w.events.push({ type: 'leaveHub', x: p.x, y: p.y });
}

/** How many rooms deeper each floor of the store starts (see planFloor): the enemy budget grows with it. */
export const LEVEL_DEPTH = 3;

/**
 * The floors of a normal run (1: the warehouse, 2: Informática, 3: Juguetería, 4: Oficinas, 5:
 * Atención al Cliente). Beating the boss of the last one wins the run (M11 3).
 */
export const LAST_LEVEL = 5;

/**
 * The Servicio Técnico (M12): the secret floor over the last one, for runs with the appointment.
 * A short line of rooms (generateWorkshop) with the five floors' enemies reconditioned.
 */
export const SERVICE_LEVEL = 6;

/** The top floor of this run: the Servicio Técnico's with the appointment, the fifth without it. */
export function topLevelOf(w: { service: boolean }): number {
  return w.service ? SERVICE_LEVEL : LAST_LEVEL;
}

/** Seconds from the last floor's boss falling to the run being won (the coupons burst out meanwhile). */
export const FINALE_DELAY = 3;

/** Whether this world is the last floor of a run: its boss leaves no lift, it ends the run. */
export function isLastFloor(w: World): boolean {
  return w.floor !== null && w.level >= topLevelOf(w);
}

/**
 * Whether beating this floor's boss wins the run: on the fifth floor always (M11 (3)), also with
 * the appointment, when the lift up to the Servicio Técnico comes up instead of the run ending.
 */
export function winsRun(w: World): boolean {
  return w.floor !== null && w.level >= LAST_LEVEL;
}

/**
 * The next floor of the same run, once this one is won (the toaster went down the lift): a new
 * floor one level up, seeded from this one, with the same toaster at its entrance: weapons (and
 * their ammo), items, active item, hearts, coupons and tickets. What it already carries is taken
 * out of the new floor's loot decks. Null on the last floor (the run ends there).
 */
export function nextFloor(w: World): World | null {
  if (!w.won || !w.floor || w.level >= topLevelOf(w)) return null;
  const p = w.player;
  const up = { service: w.service, unlocked: w.unlocked, locked: w.locked, ...visitorsLeft(w) };
  const n = createWorld({ seed: `${w.seed}:planta${w.level + 1}`, floor: true, level: w.level + 1, character: p.base.def.id, ...up });
  const q = n.player;
  n.player = { ...p, x: q.x, y: q.y, vx: 0, vy: 0, aim: q.aim, facing: q.facing, rollT: q.rollT, rollDirX: q.rollDirX, rollDirY: q.rollDirY, rollCooldown: 0, invulnerable: q.invulnerable };
  // What was on loan expires with the floor: the warranty and the special hearts.
  Object.assign(n.player, { shield: 0, surge: 0, turbo: false });
  const f = n.floor!;
  const owned = new Set([...p.arsenal.map((ws) => ws.base.id), ...p.items, ...(p.active ? [p.active.id] : [])]);
  f.weapons = f.weapons.filter((id) => !owned.has(id));
  f.items = f.items.filter((id) => !owned.has(id));
  f.actives = f.actives.filter((id) => !owned.has(id));
  n.docs = [...w.docs];
  // Contrato en Prácticas: the floor is over, and so is the contract (said on the new floor's first tick).
  n.player.items = [...p.items];
  n.player.mods = [...p.mods];
  for (const id of p.items) {
    if (!ITEMS[id]?.mod.perks?.trial) continue;
    n.player.items.splice(n.player.items.lastIndexOf(id), 1);
    removeModifier(n, id);
    n.trialEnded = [...(n.trialEnded ?? []), id];
  }
  return n;
}

/**
 * Lays out a floor and decides what every room is: a template of its kind (combat templates
 * are dealt from a shuffled deck, so a floor repeats one only when it runs out) with its slots
 * filled for the room's depth. Seeded by the world's seed.
 */
function planFloor(seed: string, level: number, weapons: string[], locked: readonly string[], forcedBoss?: string): FloorRun {
  // The Servicio Técnico (M12 (3a)) is a short line of rooms: no treasure, no shop, no secret.
  const workshop = level >= SERVICE_LEVEL;
  const layout = workshop ? generateWorkshop(seed) : generateFloor(seed);
  const rng = new Rng(`salas:${seed}`);
  // The boss, out of the floor's list with its own generator (M14 (j1)).
  const boss = forcedBoss ?? pickFloorBoss(seed, level);
  const decks = new Map<string, RoomTemplate[]>();
  const deal = (kind: NonNullable<RoomTemplate['kind']>): RoomTemplate => {
    let deck = decks.get(kind);
    if (!deck || deck.length === 0) {
      deck = rng.shuffle([...templatesOf(kind, level)]);
      if (deck.length === 0) throw new Error(`No templates for ${kind} rooms`);
      decks.set(kind, deck);
    }
    return deck.pop()!;
  };
  const rooms = layout.rooms.map((fr): FloorRoomState => {
    // Each floor up counts as LEVEL_DEPTH rooms deeper: more enemies per room.
    const depth = Math.max(1, fr.depth) + (level - 1) * LEVEL_DEPTH;
    // M14b (h11a1): the Regletas come from a generator of their own, so the rooms keep the rest.
    const hazard = { rng: new Rng(`regletas:${seed}:${fr.id}`), chance: REGLETA_CHANCE[level] ?? 0 };
    const shelf = { rng: new Rng(`estanterias:${seed}:${fr.id}`), chance: SHELF_CHANCE[level] ?? 0 };
    const spill = { rng: new Rng(`garrafas:${seed}:${fr.id}`), chance: SPILL_CHANCE[level] ?? 0 };
    const template = fillTemplate(deal(fr.kind), rng.fork(`sala${fr.id}`), { depth, pool: slotEnemiesOf(level), boss, vary: true, cap: budgetCapOf(level), hazard, shelf, spill });
    return { template, room: null, visited: false, cleared: fr.kind !== 'combat' && fr.kind !== 'boss', pickups: [] };
  });
  // Rewards: a seeded pick of combat rooms (the first ones get the tickets; each of the rest a
  // chest, now and then).
  const prize = new Rng(`premios:${seed}`);
  const combat = prize.shuffle(layout.rooms.filter((fr) => fr.kind === 'combat').map((fr) => fr.id));
  // Hearts with their own generator, so they do not move the tickets and chests around.
  const hearts = new Rng(`corazones:${seed}`);
  const shields = new Rng(`garantias:${seed}`);
  const specials = new Rng(`especiales:${seed}`);
  combat.forEach((id, i) => {
    // Nothing is given away in the workshop: no tickets (there is no shop) and no chests; spare
    // hearts and warranties, yes (parts it fits to whoever is still standing).
    if (workshop) prize.chance(CLEAR_CHEST_CHANCE);
    else if (i < FLOOR_TICKETS) rooms[id]!.reward = 'ticket';
    else if (i < FLOOR_TICKETS + FLOOR_CHESTS) rooms[id]!.reward = 'chest';
    else if (prize.chance(CLEAR_CHEST_CHANCE)) rooms[id]!.reward = 'chest';
    // Every die is rolled every time, so one chance does not move the other's rooms. The rarer
    // (and stronger) reward is decided first: surge, turbo, warranty, heart.
    const special = specials.next();
    const shield = shields.chance(CLEAR_SHIELD_CHANCE);
    const heart = hearts.chance(CLEAR_HEART_CHANCE);
    const surge = SPECIAL_HEARTS.sobretension.chance;
    if (!rooms[id]!.reward && special < surge) rooms[id]!.reward = 'surge';
    else if (!rooms[id]!.reward && special < surge + SPECIAL_HEARTS.turbo.chance) rooms[id]!.reward = 'turbo';
    else if (!rooms[id]!.reward && shield) rooms[id]!.reward = 'shield';
    else if (!rooms[id]!.reward && heart) rooms[id]!.reward = 'heart';
  });
  return { layout, current: layout.start, rooms, visit: null, boss, ...lootDecks(seed, level, weapons, locked) };
}

/**
 * The weapons floor `level` can hand out to `character`: the findable ones (weaponsUpTo) and the
 * starting weapons of the other unlocked characters (docs/DISENO.md, «Los cinco, en detalle»),
 * never the one it already carries, nor the `locked` ones (achievement rewards not earned yet).
 * With nobody unlocked and nothing locked, exactly weaponsUpTo(level).
 */
export function weaponPool(level: number, character: string, unlocked: readonly string[], locked: readonly string[] = []): string[] {
  const own = CHARACTERS[character]?.startWeapon;
  const starters = unlocked.map((id) => CHARACTERS[id]?.startWeapon).filter((id): id is string => !!id);
  return weaponsUpTo(level, starters).filter((id) => id !== own && !locked.includes(id));
}

/**
 * The weapons (weaponPool) and items floor `level` hands out, each in its own seeded order (see
 * itemsUpTo), without the `locked` items (the weapons come already without theirs).
 */
function lootDecks(seed: string, level: number, weapons: readonly string[], locked: readonly string[] = []): { weapons: string[]; items: string[]; actives: string[] } {
  const free = (id: string): boolean => !locked.includes(id);
  return {
    weapons: new Rng(`armas:${seed}`).shuffle([...weapons]),
    items: new Rng(`objetos:${seed}`).shuffle(itemsUpTo(level).filter(free)),
    actives: new Rng(`activos:${seed}`).shuffle(FINDABLE_ACTIVES.filter(free)),
  };
}

/** The built room of floor room `id` (built on first use), with openings for its normal doors. */
function floorRoomOf(f: FloorRun, id: number): Room {
  const st = f.rooms[id]!;
  st.room ??= buildRoom(st.template, f.layout.rooms[id]!.doors.filter((d) => !d.secret).map((d) => d.dir));
  return st.room;
}

/** On a floor, open doors are floor tiles the player can walk through; shut ones are wall. */
function setDoorTiles(w: World, open: boolean): void {
  if (!w.floor) return;
  const r = w.room;
  for (const d of r.doors) for (const c of doorCells(r.cols, r.rows, d.dir)) r.tiles[c.r * r.cols + c.c] = open ? 0 : 1;
}

/** Where the player stands after coming in through the `dir` wall: just inside the door, on clear floor. */
export function entrySpot(room: Room, dir: Dir): { x: number; y: number } {
  const a = doorApron(room.cols, room.rows, dir);
  const p = a[0]!;
  const q = a[1]!;
  return { x: ((p.c + q.c + 1) * TILE) / 2, y: ((p.r + q.r + 1) * TILE) / 2 + 4 };
}

/**
 * The player is far enough into an open door to leave through it: past the inner half of the
 * door's outer tile (north doors: into the top row of the back wall).
 */
export function leavingThrough(w: World): RoomDoor | null {
  if (!w.floor || w.doorsShut || w.over) return null;
  const p = w.player;
  for (const d of w.room.doors) {
    if (!pointInRect(p.x, p.y, d)) continue;
    if (d.dir === 'N' && p.y < d.y + TILE) return d;
    if (d.dir === 'S' && p.y > d.y + TILE / 2) return d;
    if (d.dir === 'W' && p.x < d.x + TILE / 2) return d;
    if (d.dir === 'E' && p.x > d.x + TILE / 2) return d;
  }
  return null;
}

/**
 * Moves the player into floor room `id` through its `via` wall: what was left in the old room
 * stays there (its coupons), bullets and attacks in the air vanish, and an uncleared combat room
 * brings its enemies and shuts its shutters.
 */
export function enterRoom(w: World, id: number, via: Dir): void {
  const f = w.floor;
  if (!f) throw new Error('enterRoom needs a floor');
  f.rooms[f.current]!.pickups = w.pickups;
  f.rooms[f.current]!.lift = w.lift;
  f.current = id;
  const st = f.rooms[id]!;
  const first = !st.visited;
  st.visited = true;
  w.room = floorRoomOf(f, id);
  // A recorded shot is not played back in the next room.
  delete w.player.echo;
  // Valoración de Cinco Estrellas and «Experiencia demostrable»: each room is rated on its own.
  w.player.starsHurt = false;
  w.player.meritHurt = false;
  if (f.visit) f.visit.hurt = false;
  w.bullets = [];
  w.emitters = [];
  w.frost = [];
  w.ink = [];
  w.conveyors = [];
  w.crates = [];
  w.clauses = [];
  w.steam = [];
  w.darts = [];
  w.swings = [];
  w.clocks = [];
  delete w.gas;
  layRoomBelts(w);
  w.enemies = [];
  w.dummies = [];
  w.pickups = st.pickups;
  st.pickups = [];
  w.lift = st.lift ?? null;
  st.lift = null;
  w.emptyT = 0;
  const p = w.player;
  const at = entrySpot(w.room, via);
  p.x = at.x;
  p.y = at.y;
  // Keep walking in the same direction, but a roll ends at the threshold.
  if (isRolling(p)) {
    p.rollT = -1;
    p.rollCooldown = p.def.rollCooldown;
  }
  p.vx *= 0.5;
  p.vy *= 0.5;
  if (!st.cleared && w.spawnsEnemies) {
    spawnRoomEnemies(w);
    // The boss waits at the far end: walking in from the north would put it in the toaster's face.
    if (w.room.kind === 'boss' && via === 'N') for (const en of w.enemies) if (en.def.boss) en.y = w.room.h - en.y;
  }
  if (w.enemies.length === 0) st.cleared = true;
  // On a floor nothing lies loose on a pedestal (nota del humano del 2026-10-30): the treasure
  // room keeps its chests, and the secret room one more.
  const kind = f.layout.rooms[id]!.kind;
  if (first && kind === 'treasure') stockChests(w, TREASURE_CHESTS);
  if (first && kind === 'secret') stockChests(w, 1);
  if (first && kind === 'secret') placeStoryDoc(w);
  if (first && kind === 'shop') stockShop(w, f);
  if (first && kind === 'rare') stockRare(w, f);
  w.doorsShut = !st.cleared;
  w.shutTick = w.tick;
  setDoorTiles(w, !w.doorsShut);
  w.events.push({ type: 'room', id, via });
  if (w.doorsShut) w.events.push({ type: 'doors', shut: true });
  startIntro(w);
}

/**
 * Fills the room's pedestals from the decks (taking what it puts out of them): the first one
 * gets the next weapon, the second the next passive item, the third the next active item, and
 * so on round; when a deck runs out the next one fills in.
 */
function stockPedestals(w: World, weapons: string[], items: string[], actives: string[]): void {
  const decks = [weapons, items, actives];
  let n = 0;
  for (const s of w.room.slots) {
    if (s.kind !== 'item') continue;
    const at = { x: s.x, y: s.y, vx: 0, vy: 0, age: PICKUP_DELAY, value: 1 };
    let d = -1;
    for (let k = 0; k < 3 && d < 0; k++) if (decks[(n + k) % 3]!.length > 0) d = (n + k) % 3;
    n++;
    if (d < 0) return;
    const id = decks[d]!.shift()!;
    if (d === 0) w.pickups.push({ id: w.nextId++, kind: 'arma', weapon: id, ...at });
    else if (d === 1) w.pickups.push({ id: w.nextId++, kind: 'objeto', item: id, ...at });
    else w.pickups.push({ id: w.nextId++, kind: 'activo', item: id, charge: ACTIVE_ITEMS[id]!.charges, ...at });
  }
}

/** Shut chests on the room's first `n` item slots (no drop, no thud: they were already there). */
function stockChests(w: World, n: number): void {
  const slots = w.room.slots.filter((s) => s.kind === 'item');
  // Two chests in a row of three slots go on the outer ones, with room to stand between them.
  const pick = n === 2 && slots.length >= 3 ? [slots[0]!, slots[slots.length - 1]!] : slots.slice(0, n);
  for (const s of pick) placeChest(w, s.x, s.y, false);
}

/**
 * The secret room of floor N keeps the story document of that floor (src/data/lore.ts, source
 * `{ secret: N }`) on the floor, two tiles in front of its pedestal (or in the middle of the room).
 * It is there every time: finding it again in another run files nothing new.
 */
function placeStoryDoc(w: World): void {
  const doc = LORE.find((l) => 'secret' in l.source && l.source.secret === w.level);
  if (!doc) return;
  const slot = w.room.slots.find((s) => s.kind === 'item');
  let x = slot ? slot.x : w.room.w / 2;
  let y = slot ? slot.y + 2 * TILE : w.room.h / 2;
  if (isWallAt(w.room, x, y)) {
    x = w.room.w / 2;
    y = w.room.h / 2;
  }
  w.pickups.push({ id: w.nextId++, kind: 'documento', doc: doc.id, x, y, vx: 0, vy: 0, age: PICKUP_DELAY, value: 1 });
}

/**
 * La Oficina de Financiación (M14 (r2)): on its shelves, left to right, a good weapon and a good
 * passive item (quality «buena», the first of each deck; if a deck has none, its next one), each
 * for one heart container (FINANCE_PRICE) instead of coupons. Taken out of the floor's decks, like
 * the shop's goods.
 */
function stockFinance(w: World, decks: { weapons: string[]; items: string[]; actives: string[] }): void {
  const shelves = w.room.slots.filter((s) => s.kind === 'shelf').sort((a, b) => a.x - b.x || a.y - b.y);
  const take = (deck: string[], good: (id: string) => boolean): string | undefined => {
    const at = deck.findIndex(good);
    return deck.splice(at < 0 ? 0 : at, 1)[0];
  };
  shelves.forEach((s, i) => {
    const at = { id: w.nextId++, x: s.x, y: s.y, vx: 0, vy: 0, age: PICKUP_DELAY, value: 1, price: FINANCE_PRICE, pay: 'vida' as const };
    if (i % 2 === 0) {
      const weapon = take(decks.weapons, (id) => WEAPONS[id]?.quality === 'buena');
      if (weapon) w.pickups.push({ ...at, kind: 'arma', weapon });
      return;
    }
    const item = take(decks.items, (id) => ITEMS[id]?.quality === 'buena');
    if (item) w.pickups.push({ ...at, kind: 'objeto', item });
  });
}

/** A rare room's shelves, by template: the Sorteo de Fidelización or the Oficina de Financiación. */
function stockRare(w: World, decks: { weapons: string[]; items: string[]; actives: string[] }): void {
  if (w.room.id === 'sorteo') stockRaffle(w);
  else stockFinance(w, decks);
}

/** El Sorteo de Fidelización (M14 (r2b)): a scratch card on every shelf, RAFFLE_PRICE coupons each. */
function stockRaffle(w: World): void {
  for (const s of w.room.slots) {
    if (s.kind !== 'shelf') continue;
    w.pickups.push({ id: w.nextId++, kind: 'rasca', value: 1, x: s.x, y: s.y, vx: 0, vy: 0, age: PICKUP_DELAY, price: RAFFLE_PRICE });
  }
}

/**
 * A scratch card bought is scratched there and then: a prize by RAFFLE_PRIZES' weights (the
 * world's generator, so a run is still the same run), dropped in front of its shelf.
 */
function scratch(w: World, k: Pickup): void {
  const total = RAFFLE_PRIZES.reduce((a, r) => a + r.weight, 0);
  let roll = w.rng.range(0, total);
  const prize = (RAFFLE_PRIZES.find((r) => (roll -= r.weight) < 0) ?? RAFFLE_PRIZES[0]!).prize;
  const x = k.x;
  const y = k.y + 18;
  if (prize === 'cupones') {
    for (let i = 0; i < RAFFLE_COUPONS; i++) {
      const a = ((i + w.rng.range(0.2, 0.8)) / RAFFLE_COUPONS) * Math.PI * 2;
      const sp = w.rng.range(50, 90);
      const at = freeSpot(w, x, y, PICKUP_RADIUS);
      w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
    }
  } else if (prize === 'ticket') dropTicket(w, x, y);
  else if (prize === 'corazon' || prize === 'garantia') dropHeart(w, x, y, prize);
  else if (prize === 'cofre') placeChest(w, x, y + 10, true, 'premium');
  w.events.push({ type: 'raffle', x: k.x, y: k.y, prize });
}

/** Whether the toaster can pay `k`'s price in life: it never leaves it with less than one heart. */
export function canFinance(p: Player, k: Pickup): boolean {
  return k.pay === 'vida' && p.def.maxHp - (k.price ?? 0) >= 2;
}

/**
 * Puts the goods on the shop's shelves, left to right as SHOP_SHELVES says: the next item of the
 * decks (passive, else active, else weapon), a spare heart and a ticket, each with its price.
 */
function stockShop(w: World, decks: { weapons: string[]; items: string[]; actives: string[] }): void {
  const shelves = w.room.slots.filter((s) => s.kind === 'shelf').sort((a, b) => a.x - b.x || a.y - b.y);
  shelves.forEach((s, i) => {
    const what = SHOP_SHELVES[i % SHOP_SHELVES.length]!;
    const at = { id: 0, x: s.x, y: s.y, vx: 0, vy: 0, age: PICKUP_DELAY, value: 1 };
    let k: Pickup | null = null;
    if (what === 'corazon') k = { ...at, kind: 'corazon', value: 2 };
    else if (what === 'ticket') k = { ...at, kind: 'ticket' };
    else if (decks.items.length > 0) k = { ...at, kind: 'objeto', item: decks.items.shift()! };
    else if (decks.actives.length > 0) {
      const item = decks.actives.shift()!;
      k = { ...at, kind: 'activo', item, charge: ACTIVE_ITEMS[item]!.charges };
    } else if (decks.weapons.length > 0) k = { ...at, kind: 'arma', weapon: decks.weapons.shift()! };
    if (!k) return;
    k.id = w.nextId++;
    k.price = SHOP_PRICES[k.kind as ShopGood];
    w.pickups.push(k);
  });
}

/**
 * The player picks up active item `id` with `charge` batteries (a new one comes full). The one
 * it carried is put down where it stands, keeping its batteries.
 */
export function giveActive(w: World, id: string, charge?: number): void {
  const def = ACTIVE_ITEMS[id];
  if (!def) throw new Error(`Unknown active item ${id}`);
  const p = w.player;
  const old = p.active;
  if (old) w.pickups.push({ id: w.nextId++, kind: 'activo', item: old.id, charge: old.charge, value: 1, x: p.x, y: p.y, vx: 0, vy: 0, age: PICKUP_DELAY, stepOff: true });
  p.active = { id, charge: Math.min(def.charges, charge ?? def.charges) };
}

/** Uses the active item if it is charged (and has something to do): its effect, and the batteries are spent. */
export function useActive(w: World): boolean {
  const p = w.player;
  const a = p.active;
  const def = a ? ACTIVE_ITEMS[a.id] : undefined;
  const effect = def?.effect;
  const pointless = !!effect && isPointless(w, effect);
  if (!a || !def || !effect || w.over || a.charge < def.charges || pointless) {
    const full = !!a && !!def && a.charge >= def.charges;
    w.events.push({ type: 'activeEmpty', item: a?.id ?? null, charge: a?.charge ?? 0, needs: def?.charges ?? 0, ...(full && pointless ? { pointless: effect.type } : {}) });
    return false;
  }
  a.charge = 0;
  if (def.singleUse) p.active = null;
  if (effect.type === 'clearFire') clearEnemyFire(w);
  else if (effect.type === 'hold') w.holdT = Math.max(w.holdT, effect.seconds);
  else if (effect.type === 'returnFire') returnFire(w, effect);
  else if (effect.type === 'swapGoods') swapGoods(w);
  else if (effect.type === 'sellGoods') sellGoods(w);
  else p.hp = Math.min(p.def.maxHp, p.hp + effect.amount);
  w.events.push({ type: 'active', item: a.id, effect: effect.type, x: p.x, y: p.y });
  return true;
}

/** Whether using `effect` now would be a waste (then the batteries stay in). */
function isPointless(w: World, effect: ActiveEffect): boolean {
  const p = w.player;
  if (effect.type === 'heal') return p.hp >= p.def.maxHp;
  if (effect.type === 'returnFire') return !w.bullets.some((b) => returnable(w, b, effect.radius));
  if (effect.type === 'swapGoods') return swaps(w).length === 0;
  if (effect.type === 'sellGoods') return !w.pickups.some(sellable);
  return false;
}

/** An enemy bullet near enough to be sent back. */
const returnable = (w: World, b: Bullet, radius: number): boolean =>
  b.owner === 'enemy' && !b.cut && Math.hypot(b.x - w.player.x, b.y - (w.player.y - PLAYER_HURT_Y)) < radius;

/** Seconds a returned bullet flies. */
const SENT_BACK_LIFE = 2;

/**
 * Devuélvase al Remitente: the enemy bullets round the toaster become its own, each straight back to
 * the enemy that fired it if it is still up, else to the nearest one, else the way it came. It is
 * not a shot: the weapon's items do nothing to it, only what multiplies the toaster's damage.
 */
function returnFire(w: World, effect: Extract<ActiveEffect, { type: 'returnFire' }>): void {
  const points: Array<{ x: number; y: number }> = [];
  const up = w.enemies.filter((en) => !isDead(en) && en.state !== 'gone' && en.state !== 'dying');
  const body = (en: Enemy): { x: number; y: number } => {
    const hb = dummyHurtBox(en);
    return { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
  };
  const damage = effect.damage * shotScale(w);
  w.bullets = w.bullets.map((b) => {
    if (!returnable(w, b, effect.radius)) return b;
    points.push({ x: b.x, y: b.y });
    let to = up.find((en) => en.id === b.from);
    if (!to) for (const en of up) if (!to || Math.hypot(en.x - b.x, en.y - b.y) < Math.hypot(to.x - b.x, to.y - b.y)) to = en;
    const at = to && body(to);
    const dir = at ? Math.atan2(at.y - b.y, at.x - b.x) : Math.atan2(b.y - (w.player.y - PLAYER_HURT_Y), b.x - w.player.x);
    const speed = Math.min(420, Math.max(180, Math.abs(b.speed) * effect.speed));
    return {
      id: w.nextId++, owner: 'player', x: b.x, y: b.y, vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed, r: 4, life: SENT_BACK_LIFE,
      damage, knockback: 40, color: 'red', age: 0, dir, speed, h: b.h, look: 'returned',
    } satisfies Bullet;
  });
  w.events.push({ type: 'returned', points });
}

/**
 * What Cambio sin Ticket can swap, and for what: each weapon, item and active item lying in the
 * room with the next thing of its kind and quality in the decks (one it does not carry already).
 */
function swaps(w: World): Array<{ k: Pickup; deck: string[]; at: number }> {
  const decks = decksOf(w);
  const p = w.player;
  const quality = (kind: PickupKind, id: string): string | undefined =>
    (kind === 'arma' ? WEAPONS[id] : kind === 'objeto' ? ITEMS[id] : ACTIVE_ITEMS[id])?.quality;
  const taken = new Set<string>();
  const out: Array<{ k: Pickup; deck: string[]; at: number }> = [];
  for (const k of w.pickups) {
    if (k.kind !== 'arma' && k.kind !== 'objeto' && k.kind !== 'activo') continue;
    const id = k.kind === 'arma' ? k.weapon! : k.item!;
    const deck = k.kind === 'arma' ? decks.weapons : k.kind === 'objeto' ? decks.items : decks.actives;
    const own = (o: string): boolean => (k.kind === 'arma' ? p.arsenal.some((ws) => ws.base.id === o) : k.kind === 'objeto' ? p.items.includes(o) : p.active?.id === o);
    const at = deck.findIndex((o) => o !== id && !taken.has(o) && !own(o) && quality(k.kind, o) === quality(k.kind, id));
    if (at < 0) continue;
    taken.add(deck[at]!);
    out.push({ k, deck, at });
  }
  return out;
}

/** Cambio sin Ticket: swaps all that can be swapped; what goes back goes to the bottom of its deck. */
function swapGoods(w: World): void {
  const points: Array<{ x: number; y: number }> = [];
  const news = swaps(w).map(({ k, deck, at }) => ({ k, deck, id: deck[at]! }));
  for (const { k, deck, id } of news) {
    deck.splice(deck.indexOf(id), 1);
    deck.push(k.kind === 'arma' ? k.weapon! : k.item!);
    if (k.kind === 'arma') k.weapon = id;
    else {
      // An active one comes as full as the one that goes.
      if (k.kind === 'activo') k.charge = Math.floor((ACTIVE_ITEMS[id]!.charges * (k.charge ?? 0)) / ACTIVE_ITEMS[k.item!]!.charges);
      k.item = id;
    }
    // Another thing altogether: it hops out like one just dropped.
    k.id = w.nextId++;
    k.age = 0;
    points.push({ x: k.x, y: k.y });
  }
  w.events.push({ type: 'swapped', points });
}

/** What Vendo por No Usar can sell: a weapon, an item or an active item lying there (the shop's are not the toaster's to sell). */
const sellable = (k: Pickup): boolean => (k.kind === 'arma' || k.kind === 'objeto' || k.kind === 'activo') && k.price === undefined;

/** Vendo por No Usar: all of it, for coupons that burst out where it lay; the goods go to the bottom of their decks. */
function sellGoods(w: World): void {
  const decks = decksOf(w);
  const goods = w.pickups.filter(sellable);
  w.pickups = w.pickups.filter((k) => !sellable(k));
  let coupons = 0;
  for (const k of goods) {
    const id = k.kind === 'arma' ? k.weapon! : k.item!;
    const [def, deck] = k.kind === 'arma' ? [WEAPONS[id]!, decks.weapons] : k.kind === 'objeto' ? [ITEMS[id]!, decks.items] : [ACTIVE_ITEMS[id]!, decks.actives];
    deck.push(id);
    const n = sellPrice(k.kind as 'arma' | 'objeto' | 'activo', def);
    coupons += n;
    const at = freeSpot(w, k.x, k.y, PICKUP_RADIUS);
    for (let i = 0; i < n; i++) {
      const a = ((i + w.rng.range(0.2, 0.8)) / n) * Math.PI * 2;
      const sp = w.rng.range(60, 110);
      w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
    }
  }
  w.events.push({ type: 'sold', points: goods.map((k) => ({ x: k.x, y: k.y })), coupons });
}

/** One battery into the active item (a combat room has been cleared). */
function chargeActive(w: World): void {
  const p = w.player;
  const a = p.active;
  const def = a ? ACTIVE_ITEMS[a.id] : undefined;
  if (!a || !def || a.charge >= def.charges) return;
  const perks = playerPerks(p);
  // Pausa del Café: cleared with full life, one more.
  const coffee = p.hp >= p.def.maxHp ? perks.fullHpCharge : 0;
  // Tecla Almohadilla: half as many again; the half battery waits for the next room.
  const gain = (1 + perks.charge + coffee) * perks.chargeMul + (a.rest ?? 0);
  const whole = Math.floor(gain + 1e-9);
  if (gain - whole > 1e-9) a.rest = gain - whole;
  else delete a.rest;
  a.charge = Math.min(def.charges, a.charge + whole);
  w.events.push({ type: 'battery', item: a.id, charge: a.charge, needs: def.charges });
}

/** The player picks up passive item `id`: it carries it (and its modifier) for the rest of the run. */
export function giveItem(w: World, id: string): void {
  const def = ITEMS[id];
  if (!def) throw new Error(`Unknown item ${id}`);
  w.player.items.push(id);
  addModifier(w, def.mod);
}

/** A fresh weapon state: full magazine, ready to fire. */
export function newWeapon(def: WeaponDef): WeaponState {
  return { def, base: def, ammo: def.magazine, cooldown: 0, reload: 0 };
}

/**
 * The player picks up weapon `id` and takes it in hand (with the modifiers it carries). A
 * weapon it already has just fills that one's magazine.
 */
export function giveWeapon(w: World, id: string): void {
  const def = WEAPONS[id];
  if (!def) throw new Error(`Unknown weapon ${id}`);
  const p = w.player;
  let i = p.arsenal.findIndex((ws) => ws.base.id === id);
  if (i < 0) {
    const ws = newWeapon(def);
    p.arsenal.push(ws);
    refreshSynergies(w);
    ws.ammo = ws.def.magazine;
    i = p.arsenal.length - 1;
  } else {
    const ws = p.arsenal[i]!;
    ws.ammo = ws.def.magazine;
    ws.reload = 0;
  }
  selectWeapon(w, i, true);
}

/** Takes weapon `slot` of the arsenal in hand. Whatever reload the old one was doing is lost. */
export function selectWeapon(w: World, slot: number, found = false): void {
  const p = w.player;
  const n = p.arsenal.length;
  const i = ((slot % n) + n) % n;
  if (i === p.slot && !found) return;
  p.weapon.reload = 0;
  delete p.weapon.press;
  delete p.weapon.spin;
  p.slot = i;
  p.weapon = p.arsenal[i]!;
  p.weapon.reload = 0;
  p.weapon.cooldown = Math.max(p.weapon.cooldown, SWAP_TIME);
  w.events.push({ type: 'swap', weapon: p.weapon.base.id, slot: i, count: n, found });
}

/** Rooms that lock their shutters until their enemies are gone. */
const fights = (room: Room): boolean => room.kind === 'combat' || room.kind === 'boss';

/** In a boss room with its boss still there, the boss makes its entrance. */
function startIntro(w: World): void {
  if (w.room.kind !== 'boss') return;
  const boss = w.enemies.find((en) => en.def.boss);
  if (!boss) return;
  w.intro = { boss: boss.id, t: 0, armed: false };
  w.hurtSinceIntro = false;
  w.events.push({ type: 'bossIntro', boss: boss.id, duration: BOSS_INTRO });
}

/**
 * During a boss's entrance only the clock runs: the player stops and looks at the boss, nothing
 * else moves. Pressing fire again (after BOSS_INTRO_SKIP s) skips the rest.
 */
function stepIntro(w: World, intro: BossIntro, input: Input): void {
  const boss = w.enemies.find((en) => en.id === intro.boss);
  intro.t += DT;
  if (!input.fire) intro.armed = true;
  const skipped = intro.armed && input.fire && intro.t >= BOSS_INTRO_SKIP;
  const p = w.player;
  updatePlayer(w, { ...NO_INPUT, aimX: boss ? boss.x : p.x + p.facing, aimY: boss ? boss.y - 30 : p.y - HAND_HEIGHT });
  if (boss) boss.facing = p.x >= boss.x ? 1 : -1;
  if (!boss || skipped || intro.t >= BOSS_INTRO) {
    w.intro = null;
    w.events.push({ type: 'bossIntroEnd', boss: intro.boss, skipped });
  }
}

/** Leaves through the door the player is walking into, if any. */
function updateExits(w: World): void {
  const d = leavingThrough(w);
  if (!d || !w.floor) return;
  const here = w.floor.layout.rooms[w.floor.current]!;
  const door = here.doors.find((x) => x.dir === d.dir && !x.secret);
  if (door) enterRoom(w, door.to, OPPOSITE[d.dir]);
}

/** Where the rest of a pack stands around its spawn point (px). */
const PACK_OFFSETS: readonly (readonly [number, number])[] = [[-22, 14], [22, 14], [0, 28], [-22, -14], [22, -14]];

/** Puts the room's enemies (and their escorts and packs) at their spawn points. */
function spawnRoomEnemies(w: World): void {
  for (const s0 of w.room.enemySpawns) {
    // The floor's toughness (FLOOR_TOUGHNESS): the pack and the copies share the tougher def.
    const s = { ...s0, def: toughened(s0.def, w.level) };
    const en = spawnEnemy(w.nextId++, s.def, s.x, s.y);
    w.enemies.push(en);
    // Packs: the rest of the group around the spawn point, each on clear floor.
    for (let i = 1; i < (s.def.pack ?? 1); i++) {
      const [ox, oy] = PACK_OFFSETS[(i - 1) % PACK_OFFSETS.length]!;
      const spot = freeSpot(w, s.x + ox, s.y + oy, s.def.footRadius);
      const mate = spawnEnemy(w.nextId++, s.def, spot.x, spot.y);
      mate.until += i * 0.45;
      w.enemies.push(mate);
      // Queue posts: the two of a pair are joined by their tape.
      if (s.def.brain.kind === 'queuer' && i === 1) pairUp(en, mate);
    }
    if (s.def.escort) {
      const edef = ENEMIES[s.def.escort];
      if (!edef) throw new Error(`Unknown escort ${s.def.escort}`);
      const at = freeSpot(w, s.x + 18, s.y - 4, edef.footRadius);
      const esc = spawnEnemy(w.nextId++, toughened(edef, w.level), at.x, at.y);
      esc.owner = en.id;
      w.enemies.push(esc);
    }
  }
}

/** Joins two queue posts with their tape (QueuerBrain); the second is the one with the chipped base. */
export function pairUp(a: Enemy, b: Enemy): void {
  a.mate = b.id;
  b.mate = a.id;
  b.alt = true;
}

/** A queue tape stretched between two posts (`a` has the lower id, and carries `tense`). */
export interface Tape {
  a: Enemy;
  b: Enemy;
}

/** The queue tapes standing: pairs of posts both alive and in one piece. */
export function tapesOf(w: World): Tape[] {
  const out: Tape[] = [];
  for (const a of w.enemies) {
    if (a.mate === undefined || a.mate < a.id || isDead(a) || a.state === 'dying') continue;
    const b = w.enemies.find((o) => o.id === a.mate);
    if (b && b.mate === a.id && !isDead(b) && b.state !== 'dying') out.push({ a, b });
  }
  return out;
}

/** Half the thickness of a queue tape (px): the player's feet keep this far from its line, and their own radius. */
export const TAPE_HALF = 1.5;
/** Seconds between two bumps into a tape that make a noise. */
const TAPE_BUMP_GAP = 0.45;

/**
 * Queue tapes do not let the player through (walking or rolling: QueuerBrain). The side of each
 * tape the player was on at the start of the tick (`ox`, `oy`) is the side it stays on: its feet
 * are put back `footRadius + TAPE_HALF` px from the line wherever they cross or touch it (the tape
 * sweeping over it pushes it too). Only along the tape: round the end of it, past a post, is free.
 * With the player in the middle of a tape and close, it is tense and pushes it away.
 */
export function holdTapes(w: World, ox: number, oy: number): void {
  const p = w.player;
  for (const { a, b } of tapesOf(w)) {
    const br = a.def.brain;
    if (br.kind !== 'queuer') continue;
    a.tense = false;
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey);
    if (len < 1) continue;
    const nx = -ey / len;
    const ny = ex / len;
    const side = (ox - a.x) * nx + (oy - a.y) * ny >= 0 ? 1 : -1;
    const along = ((p.x - a.x) * ex + (p.y - a.y) * ey) / len;
    if (along < 0 || along > len) continue;
    const d = ((p.x - a.x) * nx + (p.y - a.y) * ny) * side;
    const r = p.def.footRadius + TAPE_HALF;
    a.tense = d < r + br.squeeze;
    let out = d < r ? r - d : 0;
    if (out > 0.3 && w.tick - (w.tapeBumpTick ?? -1e9) > TAPE_BUMP_GAP / DT) {
      w.tapeBumpTick = w.tick;
      w.events.push({ type: 'tapeBump', x: p.x - nx * side * d, y: p.y - ny * side * d });
    }
    if (a.tense && !w.over) out += br.push * DT;
    if (out > 0) slide(w, p, p.def.footRadius, nx * side * out, ny * side * out);
  }
}

export function spawnEnemy(id: number, def: EnemyDef, x: number, y: number): Enemy {
  const b = def.brain;
  let state: EnemyState = 'walk';
  let until = 1;
  if (b.kind === 'turret') {
    state = b.startup ? 'off' : 'idle';
    until = b.startup ?? 1;
  } else if (b.kind === 'moth') {
    state = 'idle';
    until = b.interval[0];
  } else if (b.kind === 'chaser') {
    // Its first lunge comes sooner than the next ones.
    until = b.cooldown[0] * 0.5;
  } else if (b.kind === 'blinker') {
    state = 'idle';
    until = b.interval[0];
  } else if (b.kind === 'mimic') {
    // Lying in wait until someone comes close.
    state = 'lurk';
    until = Infinity;
  } else if (b.kind === 'relay') {
    state = 'idle';
    until = Infinity;
  } else if (b.kind === 'lootbox') {
    state = 'idle';
    until = b.open;
  } else if (b.kind === 'hopper' || b.kind === 'stamper' || b.kind === 'phone') {
    state = 'idle';
    until = b.rest[1];
  } else if (b.kind === 'blower') {
    state = 'idle';
    until = b.interval[0] * 0.6;
  } else if (b.kind === 'chatbot') {
    until = b.interval[0] * 0.6;
  } else if (b.kind === 'queuer') {
    // Their first volley a little sooner than the rest.
    until = b.interval * 0.6;
  } else if (b.kind === 'turner') {
    // Its first turn comes a little sooner than the rest (the room should learn the rule early).
    state = 'idle';
    until = b.interval[0] * 0.5;
  } else if (b.kind === 'lobber') {
    state = 'idle';
    until = b.interval[0] * 0.6;
  } else if (b.kind === 'copier') {
    // Its first copy comes a little sooner than the next ones.
    until = b.interval[0] * 0.6;
  } else if (b.kind === 'listener') {
    until = Infinity;
  } else if (b.kind === 'windup') {
    // It comes in winding itself up: a moment to see it before it sets off.
    state = 'jam';
    until = b.windup;
  }
  return { id, def, x, y, vx: 0, vy: 0, facing: -1, state, t: 0, until, dirX: 1, dirY: 0, hitT: 0, damageTaken: 0, contactCooldown: 0, moved: 0, owner: -1, phase: 0, lastHit: 0 };
}

/** Pixels above the ground an enemy is drawn (and hit) at: only flying ones are off the floor. */
export function enemyAltitude(en: Enemy): number {
  const b = en.def.brain;
  if (b.kind === 'hopper' || b.kind === 'phone') return en.state === 'charge' ? Math.sin(Math.PI * Math.min(1, en.t / en.until)) * b.hopHeight : 0;
  if (b.kind === 'stamper') {
    const k = Math.min(1, en.t / Math.max(en.until, 1e-6));
    if (en.state === 'charge') return Math.sin(Math.PI * k) * b.hopHeight;
    // Up to stamp: it rises fast and hangs; then it drops, faster and faster.
    if (en.state === 'warn') return b.slamHeight * (1 - (1 - k) * (1 - k));
    if (en.state === 'fire') return b.slamHeight * (1 - k * k);
    return 0;
  }
  return b.kind === 'moth' ? b.altitude : 0;
}

/** Brains whose own 'warn' state is a telegraph (the turret's comes from its emitter). */
// A ticket dispenser calling a turn fires nothing: its circle on the floor is the warning. The
// queue posts', the virtual assistant's and the reception phone's warnings come from their
// emitters, like the turret's.
const OWN_WARNING_EXCEPT: ReadonlySet<string> = new Set(['turret', 'turner', 'queuer', 'chatbot', 'phone']);
const warnsByItself = (en: Enemy): boolean => en.state === 'warn' && !OWN_WARNING_EXCEPT.has(en.def.brain.kind);

export const isRolling = (p: Player): boolean => p.rollT >= 0;

/** Whether the toaster's feet are on a low counter (PropDef.low: only rolling gets it there). */
export function onLowProp(w: World, p: { x: number; y: number; def: { footRadius: number } }): boolean {
  const feet = playerFeetBox(p, p.def.footRadius);
  return w.room.props.some((pr) => pr.def.low && overlaps(pr.box, feet));
}

/** Seconds a roll may carry on over a low counter before the toaster is put down beside it. */
const LOW_ROLL_EXTRA = 0.6;

/** Where the floating hand holding the gun is. */
export function gunPivot(p: Player): { x: number; y: number } {
  return { x: p.x + Math.cos(p.aim) * HAND_REACH, y: p.y - HAND_HEIGHT + Math.sin(p.aim) * HAND_REACH_Y };
}

export function playerFeetBox(p: { x: number; y: number }, r: number): Rect {
  return { x: p.x - r, y: p.y - 3, w: r * 2, h: 4 };
}

/** The Política rolled up (BossBrain.scroll), px. */
const SCROLL_HURT = { w: 52, h: 24 };

export function dummyHurtBox(d: Dummy | Enemy): Rect {
  // A hopping envelope (or stamp) is hit where it is drawn, up in the air.
  const up = 'brain' in d.def && (d.def.brain.kind === 'hopper' || d.def.brain.kind === 'phone' || d.def.brain.kind === 'stamper') ? enemyAltitude(d as Enemy) : 0;
  // Rolled up, the Política lies on the floor: it is hit where the roll is.
  if ('scroll' in d && d.scroll?.mode === 'roll') return { x: d.x - SCROLL_HURT.w / 2, y: d.y - SCROLL_HURT.h, ...SCROLL_HURT };
  return { x: d.x + d.def.hurt.x, y: d.y + d.def.hurt.y - up, w: d.def.hurt.w, h: d.def.hurt.h };
}

function solidsNear(w: World, box: Rect, overLow: boolean | 'all' = false): Rect[] {
  const out: Rect[] = [];
  const probe = { x: box.x - 4, y: box.y - 4, w: box.w + 8, h: box.h + 8 };
  wallRectsNear(w.room, probe, out);
  // ('all': something floating over the furniture, the Nube: only walls stop it.)
  if (overLow !== 'all') for (const pr of w.room.props) if (overlaps(pr.box, probe) && !(overLow && pr.def.low)) out.push(pr.box);
  for (const d of w.dummies) {
    const b = { x: d.x + d.def.box.x, y: d.y + d.def.box.y, w: d.def.box.w, h: d.def.box.h };
    if (overlaps(b, probe)) out.push(b);
  }
  return out;
}

/**
 * Moves a feet box of half-width `r`, sliding along whatever is solid. Zeroes the velocity on
 * the axis that hits something and says which axes did.
 */
export function slide(
  w: World,
  b: { x: number; y: number; vx: number; vy: number },
  r: number,
  dx: number,
  dy: number,
  overLow: boolean | 'all' = false,
): { hitX: boolean; hitY: boolean } {
  // A long step in one tick could jump over a thin wall into the next one (a rubber stamp gliding
  // down from on high, M11 (7)): in pieces no longer than the feet.
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / Math.max(2, r));
  if (n > 1) {
    let hitX = false;
    let hitY = false;
    for (let i = 0; i < n; i++) {
      const h = slideStep(w, b, r, hitX ? 0 : dx / n, hitY ? 0 : dy / n, overLow);
      hitX ||= h.hitX;
      hitY ||= h.hitY;
    }
    return { hitX, hitY };
  }
  return slideStep(w, b, r, dx, dy, overLow);
}

function slideStep(
  w: World,
  b: { x: number; y: number; vx: number; vy: number },
  r: number,
  dx: number,
  dy: number,
  overLow: boolean | 'all',
): { hitX: boolean; hitY: boolean } {
  const eps = 0.001;
  let hitX = false;
  let hitY = false;
  if (dx !== 0) {
    b.x += dx;
    const box = playerFeetBox(b, r);
    for (const s of solidsNear(w, box, overLow)) {
      if (!overlaps(playerFeetBox(b, r), s)) continue;
      b.x = dx > 0 ? s.x - r - eps : s.x + s.w + r + eps;
      b.vx = 0;
      hitX = true;
    }
  }
  if (dy !== 0) {
    b.y += dy;
    const box = playerFeetBox(b, r);
    for (const s of solidsNear(w, box, overLow)) {
      if (!overlaps(playerFeetBox(b, r), s)) continue;
      // feet box spans [y-3, y+1]
      b.y = dy > 0 ? s.y - 1 - eps : s.y + s.h + 3 + eps;
      b.vy = 0;
      hitY = true;
    }
  }
  return { hitX, hitY };
}

/**
 * Whether floor point (x, y) is in an air conditioner's cone of cold air: closer than `range` and
 * within `coneDeg` / 2 of where it blows (dirX, dirY).
 */
export function inWind(en: Enemy, b: BlowerBrain, x: number, y: number): boolean {
  const dx = x - en.x;
  const dy = y - en.y;
  const d = Math.hypot(dx, dy);
  if (d > b.range || d < 1) return d < 1;
  return (dx * en.dirX + dy * en.dirY) / d >= Math.cos(((b.coneDeg / 2) * Math.PI) / 180);
}

/** Air conditioners still blowing, with their brains. */
function blowers(w: World): Array<{ en: Enemy; b: BlowerBrain }> {
  const out: Array<{ en: Enemy; b: BlowerBrain }> = [];
  for (const en of w.enemies) if (en.def.brain.kind === 'blower' && !isDead(en) && en.state !== 'dying') out.push({ en, b: en.def.brain });
  return out;
}

/**
 * The cold air on the player at (x, y): px/s it is pushed along each axis. Cones do not add up
 * (two would push harder than the toaster walks, and pin it to a wall): their directions are
 * averaged and the push is that of the strongest.
 */
export function windOn(w: World, x: number, y: number): { x: number; y: number } {
  let wx = 0;
  let wy = 0;
  let most = 0;
  for (const { en, b } of blowers(w)) {
    if (!inWind(en, b, x, y)) continue;
    wx += en.dirX * b.push;
    wy += en.dirY * b.push;
    most = Math.max(most, b.push);
  }
  const l = Math.hypot(wx, wy);
  if (l <= most || l === 0) return { x: wx, y: wy };
  return { x: (wx / l) * most, y: (wy / l) * most };
}

/** A player bullet in a cone of cold air turns away from its middle; true if it turned. */
function windBend(w: World, b: Bullet, dt: number): boolean {
  let bent = false;
  const fy = b.y + b.h;
  for (const { en, b: br } of blowers(w)) {
    if (!inWind(en, br, b.x, fy)) continue;
    // Out of the cone: towards the side of its axis the bullet is on (nx, ny), whichever way it flies.
    const side = en.dirX * (fy - en.y) - en.dirY * (b.x - en.x) >= 0 ? 1 : -1;
    const nx = -en.dirY * side;
    const ny = en.dirX * side;
    const turn = Math.cos(b.dir) * ny - Math.sin(b.dir) * nx >= 0 ? 1 : -1;
    b.dir += (turn * br.bendDeg * Math.PI * dt) / 180;
    bent = true;
  }
  return bent;
}

/** A roll denied on ink: a lurch of this many times the walking speed, and this much longer to try again. */
const DENIED_LURCH = 1.4;
const DENIED_PAUSE = 0.25;

/** The square of ink under (x, y), if any (the newest). */
export function inkUnder(w: World, x: number, y: number): Ink | undefined {
  for (let i = w.ink.length - 1; i >= 0; i--) {
    const k = w.ink[i]!;
    if (Math.abs(x - k.x) <= k.w / 2 && Math.abs(y - k.y) <= k.h / 2) return k;
  }
  return undefined;
}

/** Stamps a square of ink at (x, y) for `source`, which keeps at most `max` of its own (the oldest goes). */
export function stampInk(w: World, x: number, y: number, ink: { w: number; h: number; life: number; max: number }, source: number): Ink {
  const own = w.ink.filter((k) => k.source === source);
  if (own.length >= ink.max) {
    const drop = new Set(own.slice(0, own.length - ink.max + 1));
    w.ink = w.ink.filter((k) => !drop.has(k));
  }
  const k: Ink = { id: w.nextId++, x, y, w: ink.w, h: ink.h, t: 0, life: ink.life, source };
  w.ink.push(k);
  return k;
}

function updateInk(w: World): void {
  for (const k of w.ink) k.t += DT;
  if (w.ink.some((k) => k.t >= k.life)) w.ink = w.ink.filter((k) => k.t < k.life);
}

function updatePlayer(w: World, input: Input): void {
  const p = w.player;
  const d = p.def;
  p.rollCooldown = Math.max(0, p.rollCooldown - DT);
  p.invulnerable = Math.max(0, p.invulnerable - DT);

  // Aim from the centre of the hand's orbit, so bullets go where the crosshair is.
  const ax = input.aimX - p.x;
  const ay = input.aimY - (p.y - HAND_HEIGHT);
  if (ax * ax + ay * ay > 4) p.aim = Math.atan2(ay, ax);
  p.facing = Math.cos(p.aim) >= 0 ? 1 : -1;

  let mx = Math.max(-1, Math.min(1, input.moveX));
  let my = Math.max(-1, Math.min(1, input.moveY));
  const ml = Math.hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }

  if (input.roll && !isRolling(p) && p.rollCooldown <= 0 && inkUnder(w, p.x, p.y)) {
    // «Solicitud denegada»: on ink the roll is a clumsy lurch, with no invulnerability.
    const dir = ml > 0.1 ? normalize(mx, my) : { x: Math.cos(p.aim), y: Math.sin(p.aim) };
    p.vx = dir.x * d.speed * DENIED_LURCH;
    p.vy = dir.y * d.speed * DENIED_LURCH;
    p.rollCooldown = d.rollCooldown + DENIED_PAUSE;
    w.events.push({ type: 'rollDenied', x: p.x, y: p.y, dirX: dir.x, dirY: dir.y });
  } else if (input.roll && !isRolling(p) && p.rollCooldown <= 0) {
    const dir = ml > 0.1 ? normalize(mx, my) : { x: Math.cos(p.aim), y: Math.sin(p.aim) };
    p.rollT = 0;
    p.rollDirX = dir.x;
    p.rollDirY = dir.y;
    p.invulnerable = d.rollIframes;
    p.bladeHits = [];
    p.tacksOut = 0;
    w.events.push({ type: 'roll', x: p.x, y: p.y, dirX: dir.x, dirY: dir.y });
    // Pósit de Urgente: the next shot is urgent.
    if (playerPerks(p).urgent > 1) p.urgent = true;
  }

  if (isRolling(p)) {
    const k = Math.min(1, p.rollT / d.rollTime);
    // Full speed for most of the roll, then a quick ease-out so the landing reads.
    const speed = d.rollSpeed * (k < 0.7 ? 1 : 1 - ((k - 0.7) / 0.3) * 0.65);
    p.vx = p.rollDirX * speed;
    p.vy = p.rollDirY * speed;
    p.rollT += DT;
    dropTacks(w);
    // Over a low counter (PropDef.low): the roll carries on, slowly, until the toaster is off it
    // (never landing on top); if it cannot get off that way, it is put down beside it.
    let carryOn = false;
    if (p.rollT >= d.rollTime && onLowProp(w, p)) {
      if (p.rollT < d.rollTime + LOW_ROLL_EXTRA) carryOn = true;
      else {
        const out = freeSpot(w, p.x, p.y, p.def.footRadius);
        p.x = out.x;
        p.y = out.y;
      }
    }
    if (p.rollT >= d.rollTime && !carryOn) {
      p.rollT = -1;
      p.rollCooldown = d.rollCooldown;
      // Keep part of the momentum so the exit is not a dead stop.
      p.vx *= 0.6;
      p.vy *= 0.6;
    }
  } else {
    // Frost on the floor slows walking down (rolling is how you get out of it).
    const k = frostSlow(w, p.x, p.y);
    const tx = mx * d.speed * k;
    const ty = my * d.speed * k;
    const dvx = tx - p.vx;
    const dvy = ty - p.vy;
    const dl = Math.hypot(dvx, dvy);
    // Silla con Ruedas: less grip, so it takes longer to get going, to turn and above all to stop.
    // Water on the floor (a puddle): hardly any.
    const grip = playerPerks(p).grip * (onWater(w, p.x, p.y) ? PUDDLE_GRIP : 1);
    const maxStep = (ml > 0.05 ? d.accel * Math.sqrt(grip) : d.friction * grip) * DT;
    if (dl <= maxStep) {
      p.vx = tx;
      p.vy = ty;
    } else {
      p.vx += (dvx / dl) * maxStep;
      p.vy += (dvy / dl) * maxStep;
    }
  }

  standStill(w, ml > 0.1 || isRolling(p));
  updateWeapon(w, input);

  const ox = p.x;
  const oy = p.y;
  // An air conditioner's cone pushes the toaster along (walking against it still gets somewhere).
  const wind = w.over ? { x: 0, y: 0 } : windOn(w, p.x, p.y);
  // A conveyor belt carries it along too (rolling or not; down, it lies still).
  const belt = w.over ? { x: 0, y: 0 } : conveyorPush(w, p.x, p.y);
  const wasOnLow = isRolling(p) && onLowProp(w, p);
  slide(w, p, p.def.footRadius, (p.vx + wind.x + belt.x) * DT, (p.vy + wind.y + belt.y) * DT, isRolling(p));
  if (isRolling(p) && !wasOnLow) {
    const feet = playerFeetBox(p, p.def.footRadius);
    const low = w.room.props.find((pr) => pr.def.low && overlaps(pr.box, feet));
    if (low) w.events.push({ type: 'vault', x: p.x, y: p.y, dirX: p.rollDirX, dirY: p.rollDirY, prop: low.def.id });
  }
  if (!isRolling(p)) {
    const dist = Math.hypot(p.x - ox, p.y - oy);
    p.walked += dist;
    // «Carga en movimiento»: what its own legs did (a conveyor or a gust carrying it does not count).
    if (ml > 0.1) chargeWalking(w, Math.min(dist, d.speed * DT));
  }
}

/** A fight is on: there are enemies standing in the room (the Móvil's ability only works then). */
function fightOn(w: World): boolean {
  return !w.over && w.enemies.some((e) => !isDead(e) && e.state !== 'gone' && e.state !== 'dying');
}

/**
 * «Batería al 1 %» (M13 (6), the Móvil Reacondicionado): in a fight, standing still (not walking
 * nor rolling) for `idleTime` s switches it off for `offTime` s; while off, the input does nothing
 * (it cannot move, roll, shoot, reload, change weapon, use its item nor talk). Returns the input
 * the tick plays with.
 */
function phoneBattery(w: World, input: Input): Input {
  const p = w.player;
  const ab = p.def.ability;
  if (ab?.kind !== 'phone') return input;
  if ((p.offT ?? 0) > 0) {
    p.offT = Math.max(0, p.offT! - DT);
    if (p.offT === 0) {
      p.stillT = 0;
      w.events.push({ type: 'phoneOff', on: true, x: p.x, y: p.y - PLAYER_HURT_Y });
    }
    return { ...NO_INPUT, aimX: input.aimX, aimY: input.aimY };
  }
  const moving = Math.hypot(input.moveX, input.moveY) > 0.1 || input.roll || isRolling(p);
  if (moving || !fightOn(w)) {
    p.stillT = 0;
    return input;
  }
  p.stillT = (p.stillT ?? 0) + DT;
  if (p.stillT < ab.idleTime - 1e-9) return input;
  p.stillT = 0;
  p.offT = ab.offTime;
  w.events.push({ type: 'phoneOff', on: false, x: p.x, y: p.y - PLAYER_HURT_Y });
  return { ...NO_INPUT, aimX: input.aimX, aimY: input.aimY };
}

/** Whether the Móvil is switched off right now («Batería al 1 %»). */
export function phoneIsOff(p: Player): boolean {
  return (p.offT ?? 0) > 0;
}

/**
 * «Carga en movimiento» (M13 (6)): in a fight, every `chargeEvery` px the Móvil walks put one
 * battery into its active item (the items that charge faster do nothing here: one is one).
 */
function chargeWalking(w: World, dist: number): void {
  const p = w.player;
  const ab = p.def.ability;
  if (ab?.kind !== 'phone' || dist <= 0 || !fightOn(w)) return;
  const a = p.active;
  const def = a ? ACTIVE_ITEMS[a.id] : undefined;
  if (!a || !def || def.singleUse || a.charge >= def.charges) {
    p.phoneWalk = 0;
    return;
  }
  p.phoneWalk = (p.phoneWalk ?? 0) + dist;
  if (p.phoneWalk < ab.chargeEvery) return;
  p.phoneWalk -= ab.chargeEvery;
  a.charge = Math.min(def.charges, a.charge + 1);
  w.events.push({ type: 'battery', item: a.id, charge: a.charge, needs: def.charges, walked: true });
}

/** The fields a bullet needs for the weapon's item behaviours. */
function shotBehaviour(b: BulletBehaviour | undefined): Partial<Bullet> {
  if (!b) return {};
  const out: Partial<Bullet> = {};
  if (b.pierce) out.pierce = b.pierce;
  if (b.bounce) out.bounce = b.bounce;
  if (b.homing) out.seek = b.homing;
  if (b.slow) out.slow = b.slow;
  if (b.stick) out.stick = b.stick;
  if (b.wave) out.wave = b.wave;
  if (b.tag) out.tag = b.tag;
  if (b.pop) out.pop = b.pop;
  if (b.arc) out.arc = b.arc;
  if (b.rise) out.rise = b.rise;
  if (b.pull) out.pull = b.pull;
  if (b.quench) out.quench = b.quench;
  if (b.owe) out.owe = b.owe;
  if (b.focus) out.focus = b.focus;
  if (b.far) out.far = b.far;
  if (b.cutoff) out.cutoff = b.cutoff;
  if (b.recall) {
    // It goes through everyone and never stays stuck: it has to come back.
    out.recall = b.recall;
    out.pierce = STUCK_PIERCE;
    delete out.stick;
  }
  return out;
}

/**
 * Recomputes the player's character and weapon from their base and its modifiers. A bigger
 * magazine comes with its rounds and ammo never passes it; more maximum life comes with that
 * life, less never leaves it at 0.
 */
export function refreshPlayer(p: Player): void {
  const oldMax = p.def.maxHp;
  const weapons = p.arsenal.includes(p.weapon) ? p.arsenal : [...p.arsenal, p.weapon];
  const syn = activeSynergies(p.mods, weapons.map((ws) => ws.base.id));
  p.synergies = syn.map((s) => s.id);
  const mods = [...p.mods, ...syn.filter((s) => !s.weapon).map((s) => s.mod)];
  p.def = moddedCharacter(p.base.def, mods);
  // A bigger magazine comes loaded (the extra rounds); a smaller one drops what no longer fits.
  for (const ws of weapons) {
    const oldMag = ws.def.magazine;
    ws.def = moddedWeapon(ws.base, [...mods, ...syn.filter((s) => s.weapon === ws.base.id).map((s) => s.mod)]);
    if (ws.def.magazine > oldMag) ws.ammo += ws.def.magazine - oldMag;
    ws.ammo = Math.min(ws.ammo, ws.def.magazine);
  }
  if (p.def.maxHp > oldMax) p.hp += p.def.maxHp - oldMax;
  p.hp = Math.max(Math.min(p.hp, p.def.maxHp), p.hp > 0 ? 1 : 0);
}

/** refreshPlayer, plus an event for every synergy that has just switched on or off. */
function refreshSynergies(w: World): void {
  const before = w.player.synergies;
  refreshPlayer(w.player);
  const now = w.player.synergies;
  for (const id of before) if (!now.includes(id)) w.events.push({ type: 'synergy', id, added: false });
  for (const id of now) {
    if (before.includes(id)) continue;
    w.events.push({ type: 'synergy', id, added: true });
    if (!w.synergiesSeen.includes(id)) w.synergiesSeen.push(id);
  }
}

/** What the player's items (and the synergies that change no weapon) do beyond stats and bullets. */
export function playerPerks(p: Player): Required<Perks> {
  return perksOf([...p.mods, ...p.synergies.map((id) => SYNERGIES[id]!).filter((s) => !s.weapon).map((s) => s.mod)]);
}

/**
 * Caja de Chinchetas: the roll under way leaves its tacks one by one, evenly along its way, points
 * up. Each is a stuck bullet of the toaster's on the floor: it hurts every enemy that walks over
 * it, once, and stays until its time is up.
 */
function dropTacks(w: World): void {
  const p = w.player;
  const t = playerPerks(p).tacks;
  const out = p.tacksOut ?? 0;
  if (out >= t.count || p.rollT < (p.def.rollTime * (out + 0.5)) / t.count) return;
  p.tacksOut = out + 1;
  // A little to each side by turns, so the trail is as wide as a foot.
  const side = out % 2 ? 4 : -4;
  const x = p.x - p.rollDirY * side;
  const y = p.y + p.rollDirX * side;
  if (isWallAt(w.room, x, y)) return;
  w.bullets.push({
    id: w.nextId++, owner: 'player', x, y: y - 2, vx: 0, vy: 0, r: TACK_RADIUS, life: t.time, damage: t.damage * shotScale(w), knockback: 0,
    color: 'red', age: 0, dir: 0, speed: 0, h: 2, pierce: STUCK_PIERCE, stuck: true, look: 'tack',
  });
  w.events.push({ type: 'tack', x, y });
}

/** A tack pricks from this far (px). */
const TACK_RADIUS = 6;

/** Flight mode: while rolling, the enemy bullets the toaster touches are cut. */
function rollCut(w: World): void {
  const p = w.player;
  if (!playerPerks(p).rollClear) return;
  for (const b of w.bullets) {
    if (b.owner !== 'enemy' || b.cut) continue;
    const rr = b.r + PLAYER_HURT_RADIUS + ROLL_CUT_REACH;
    if ((b.x - p.x) ** 2 + (b.y - (p.y - PLAYER_HURT_Y)) ** 2 < rr * rr) {
      b.cut = true;
      w.events.push({ type: 'bulletCut', x: b.x, y: b.y, color: b.color });
    }
  }
}

/** Whether a circle of radius `r` round (cx, cy) touches the rectangle. */
function circleTouches(cx: number, cy: number, r: number, b: Rect): boolean {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  return (nx - cx) ** 2 + (ny - cy) ** 2 < r * r;
}

/**
 * Giro de cuchillas (M13 (3), the Batidora de Vaso): while rolling, every enemy (and dummy) the
 * blades touch takes its `damage` once per roll and is thrown away from her, and the enemy
 * bullets she rolls through are cut. A shredder's mouth and a boss's roar do not stop it (it is
 * not a bullet), but a roaring boss takes nothing, as with bullets.
 */
function rollBlades(w: World): void {
  const p = w.player;
  const bl = p.def.ability;
  if (bl?.kind !== 'blades') return;
  const cx = p.x;
  const cy = p.y - PLAYER_HURT_Y;
  const hits = (p.bladeHits ??= []);
  for (const b of w.bullets) {
    if (b.owner !== 'enemy' || b.cut) continue;
    const rr = b.r + bl.reach;
    if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < rr * rr) {
      b.cut = true;
      w.events.push({ type: 'bulletCut', x: b.x, y: b.y, color: b.color });
    }
  }
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || hits.includes(en.id)) continue;
    const hb = dummyHurtBox(en);
    if (!circleTouches(cx, cy, bl.reach, hb)) continue;
    hits.push(en.id);
    const angle = Math.atan2(hb.y + hb.h / 2 - cy, hb.x + hb.w / 2 - cx);
    const damage = en.state === 'roar' ? 0 : bl.damage * takenScale(en) * markScale(en);
    en.hitT = damage > 0 ? 0.16 : 0.04;
    en.damageTaken += damage;
    en.lastHit = angle;
    const k = bl.knockback * en.def.knockbackScale;
    en.vx += Math.cos(angle) * k;
    en.vy += Math.sin(angle) * k;
    w.events.push({ type: 'blade', x: cx + Math.cos(angle) * bl.reach, y: cy + Math.sin(angle) * bl.reach, angle, damage, target: en.id });
  }
  for (const d of w.dummies) {
    if (hits.includes(d.id)) continue;
    const hb = dummyHurtBox(d);
    if (!circleTouches(cx, cy, bl.reach, hb)) continue;
    hits.push(d.id);
    const angle = Math.atan2(hb.y + hb.h / 2 - cy, hb.x + hb.w / 2 - cx);
    d.hitT = 0.16;
    d.damageTaken += bl.damage;
    d.leanV += Math.cos(angle) * bl.knockback * 0.06;
    w.events.push({ type: 'blade', x: cx + Math.cos(angle) * bl.reach, y: cy + Math.sin(angle) * bl.reach, angle, damage: bl.damage, target: d.id });
  }
}

/** Most puffs of steam on the floor at once: the oldest go first (a long walk leaves no more trail). */
const STEAM_MAX = 80;

/**
 * Suela caliente (M13 (4), the Plancha de Vapor): every `every` px she walks (on her feet, not
 * rolling, and not once she is down) a puff of steam is left where her soleplate was; puffs fade
 * after `life` s. An enemy whose feet are on one is scalded: `damage` at once and again every
 * `tick` s while it stays on the trail. A boss roaring between phases takes nothing (as with
 * bullets), nor anything off the floor (a moth, a remote car in mid-hop): it scalds feet.
 */
function updateSole(w: World, ox: number, oy: number): void {
  for (const s of w.steam) s.t += DT;
  if (w.steam.some((s) => s.t >= s.life)) w.steam = w.steam.filter((s) => s.t < s.life);
  const p = w.player;
  const ab = p.def.ability;
  if (ab?.kind === 'sole' && !isRolling(p) && !w.over && w.room.kind !== 'hub') {
    const d = Math.hypot(p.x - ox, p.y - oy);
    // A teleport (a new room, the lift) is not a walk.
    if (d < 20) {
      p.soleWalked = (p.soleWalked ?? 0) + d;
      while (p.soleWalked >= ab.every) {
        p.soleWalked -= ab.every;
        w.steam.push({ id: w.nextId++, x: p.x, y: p.y, r: ab.radius, t: 0, life: ab.life, damage: ab.damage, tick: ab.tick });
      }
      if (w.steam.length > STEAM_MAX) w.steam.splice(0, w.steam.length - STEAM_MAX);
    }
  }
  for (const en of w.enemies) if (en.scaldCd) en.scaldCd = Math.max(0, en.scaldCd - DT);
  for (const d of w.dummies) if (d.scaldCd) d.scaldCd = Math.max(0, d.scaldCd - DT);
  if (!w.steam.length) return;
  // Standing on several at once, only the worst of them counts.
  const onSteam = (x: number, y: number, foot: number): Steam | null =>
    w.steam.reduce<Steam | null>((best, s) => ((s.x - x) ** 2 + ((s.y - y) / 0.7) ** 2 < (s.r + foot) ** 2 && (!best || s.damage > best.damage) ? s : best), null);
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || (en.scaldCd ?? 0) > 0) continue;
    const s = enemyAltitude(en) > 2 ? null : onSteam(en.x, en.y, en.def.footRadius);
    if (!s) continue;
    const damage = en.state === 'roar' ? 0 : s.damage * takenScale(en);
    en.scaldCd = s.tick;
    if (damage <= 0) continue;
    en.hitT = Math.max(en.hitT, 0.08);
    en.damageTaken += damage;
    w.events.push({ type: 'scald', x: en.x, y: en.y, damage, target: en.id, ...(s.stink ? { stink: true } : {}) });
  }
  for (const d of w.dummies) {
    const s = (d.scaldCd ?? 0) > 0 ? null : onSteam(d.x, d.y, 6);
    if (!s) continue;
    d.scaldCd = s.tick;
    d.hitT = Math.max(d.hitT, 0.08);
    d.damageTaken += s.damage;
    w.events.push({ type: 'scald', x: d.x, y: d.y, damage: s.damage, target: d.id, ...(s.stink ? { stink: true } : {}) });
  }
}

/** Gives the player a modifier (picking up an item). */
export function addModifier(w: World, m: Modifier): void {
  w.player.mods.push(m);
  w.events.push({ type: 'mods', id: m.id, added: true });
  refreshSynergies(w);
}

/** Takes away the player's last modifier with this id, if it has one. */
export function removeModifier(w: World, id: string): boolean {
  const i = w.player.mods.map((m) => m.id).lastIndexOf(id);
  if (i < 0) return false;
  w.player.mods.splice(i, 1);
  w.events.push({ type: 'mods', id, added: false });
  refreshSynergies(w);
  return true;
}

/** What every bullet the toaster fires does on top of its weapon's damage: turbo, pet, mug and queue. */
export function shotScale(w: World): number {
  const p = w.player;
  return (p.turbo ? TURBO_DAMAGE : 1) * petScale(p) * fullHpScale(p) * queueScale(w) * meritScale(p) * walletScale(p) * faultScale(p);
}

/** Monedero Electrónico: the damage multiplier of the coupons it carries (1 without it, or broke). */
export function walletScale(p: Player): number {
  const wa = playerPerks(p).wallet;
  return 1 + Math.min(wa.max, wa.step * p.coupons);
}

/** Airbag de Segunda Mano: the blow throws everyone near away from the toaster, and leaves them dizzy. */
function airbag(w: World): void {
  const p = w.player;
  const ab = playerPerks(p).airbag;
  if (ab.radius <= 0) return;
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying') continue;
    const d = Math.hypot(en.x - p.x, en.y - p.y);
    if (d > ab.radius) continue;
    const dir = d > 0.01 ? normalize(en.x - p.x, en.y - p.y) : { x: p.facing, y: 0 };
    en.vx += dir.x * ab.push * en.def.knockbackScale;
    en.vy += dir.y * ab.push * en.def.knockbackScale;
    en.slowMul = (en.slowT ?? 0) > 0 ? Math.min(en.slowMul ?? 1, ab.slow.mul) : ab.slow.mul;
    en.slowT = Math.max(en.slowT ?? 0, ab.slow.time);
  }
  w.events.push({ type: 'airbag', x: p.x, y: p.y - PLAYER_HURT_Y, radius: ab.radius });
}

/** «Experiencia demostrable»: the damage its points add (1 without the ability). */
export function meritScale(p: Player): number {
  const ab = p.def.ability;
  return ab?.kind === 'merit' ? 1 + ab.step * (p.merit ?? 0) : 1;
}

/**
 * El Becario Eterno, at a combat room cleared: a point of experience if it went through it unhurt
 * (up to the ability's max; at the top nothing is said).
 */
function reviewIntern(w: World): void {
  const p = w.player;
  const ab = p.def.ability;
  const hurt = !!p.meritHurt;
  p.meritHurt = false;
  if (ab?.kind !== 'merit' || hurt || (p.merit ?? 0) >= ab.max) return;
  p.merit = (p.merit ?? 0) + 1;
  w.events.push({ type: 'merit', level: p.merit, max: ab.max, x: p.x, y: p.y - PLAYER_HURT_Y });
}

/** «Sin remunerar»: how many of an enemy's `n` coupons it actually leaves (the share owed is carried over). */
function payIntern(p: Player, n: number): number {
  const ab = p.def.ability;
  if (ab?.kind !== 'merit' || n <= 0) return n;
  const owed = (p.unpaid ?? 0) + n * ab.couponMul;
  const paid = Math.floor(owed + 1e-9);
  p.unpaid = owed - paid;
  return paid;
}

/** A reload starts: it will pop a slice of toast when it ends if it refills enough («Una de cada dos»). */
function primeToast(p: Player, ws: WeaponState): void {
  const ab = p.def.ability;
  p.toastPrimed = ab?.kind === 'toast' && ws.ammo <= ws.def.magazine * (1 - ab.minSpent);
}

/**
 * The Tostadora's «Una de cada dos»: a slice of toast pops out of the slots, towards where it
 * aims, and goes through every enemy in its way; every second one is burnt (more damage, and its
 * smoke wipes out the enemy bullets it touches). Items that make shots hit harder count.
 */
function popToast(w: World): void {
  const p = w.player;
  const ab = p.def.ability;
  if (ab?.kind !== 'toast') return;
  p.toasts = (p.toasts ?? 0) + 1;
  const burnt = p.toasts % 2 === 0;
  const pivot = gunPivot(p);
  w.bullets.push({
    id: w.nextId++,
    owner: 'player',
    x: pivot.x,
    y: pivot.y,
    vx: Math.cos(p.aim) * ab.speed,
    vy: Math.sin(p.aim) * ab.speed,
    r: ab.radius,
    life: ab.life,
    damage: ab.damage * (burnt ? ab.burntMul : 1) * shotScale(w),
    knockback: ab.knockback,
    color: 'red',
    age: 0,
    dir: p.aim,
    speed: ab.speed,
    h: HAND_HEIGHT,
    pierce: 99,
    toast: burnt ? 'burnt' : 'golden',
  });
  w.events.push({ type: 'toast', x: pivot.x, y: pivot.y, angle: p.aim, burnt });
}

/**
 * Contestador Automático: the recorder counts down to the next recording, and a recorded shot is
 * played back when its delay is up: the same pull of the trigger (every pellet), from where the
 * toaster is now, along the line it was fired on, at the echo's share of the damage. It costs no
 * ammo and it is never critical, urgent or limited.
 */
function updateEcho(w: World): void {
  const p = w.player;
  if (p.echoCd) p.echoCd = Math.max(0, p.echoCd - DT);
  if (!p.echo) return;
  p.echo.t -= DT;
  if (p.echo.t > 1e-9) return;
  const aim = p.echo.aim;
  // A shot let go before it was full is played back just as weak.
  const power = p.echo.power ?? 1;
  const far = p.echo.far ?? Infinity;
  delete p.echo;
  if (w.over || w.room.kind === 'hub') return;
  const def = p.weapon.def;
  const mul = playerPerks(p).echo.mul;
  const pivot = gunPivot(p);
  const mx = pivot.x + Math.cos(aim) * MUZZLE;
  const my = pivot.y + Math.sin(aim) * MUZZLE;
  for (let i = 0; i < def.pellets; i++) {
    const a = aim + ((w.rng.range(-1, 1) * def.spreadDeg) / 180) * Math.PI;
    w.bullets.push({
      id: w.nextId++,
      owner: 'player',
      x: mx,
      y: my,
      vx: Math.cos(a) * def.bulletSpeed,
      vy: Math.sin(a) * def.bulletSpeed,
      r: def.bulletRadius,
      life: def.bulletLife,
      damage: def.damage * mul * shotScale(w) * power,
      knockback: def.knockback * mul * power,
      color: 'red',
      age: 0,
      dir: a,
      speed: def.bulletSpeed,
      h: HAND_HEIGHT,
      weapon: def.id,
      ...shotBehaviour(def.bullets),
      echo: true,
    });
    if (def.lob) lobBullet(w, w.bullets[w.bullets.length - 1]!, far);
    if (def.cord) fanPeg(w.bullets[w.bullets.length - 1]!, def, i);
    if (def.snooze) w.bullets[w.bullets.length - 1]!.snooze = def.snooze;
    if (def.leash) throwYoyo(w, w.bullets[w.bullets.length - 1]!, i, def.pellets, w.bullets[w.bullets.length - 1]!.damage);
    if (def.ray) fireRay(w, w.bullets[w.bullets.length - 1]!);
    // Buzón Lleno: the playback goes through enemies too.
    const extra = playerPerks(p).echoPierce;
    if (extra > 0) {
      const b = w.bullets[w.bullets.length - 1]!;
      b.pierce = (b.pierce ?? 0) + extra;
    }
  }
  if (def.cord) tiePegs(w.bullets.slice(-def.pellets), def.cord.mul);
  if (def.swing) startSwing(w, w.bullets.splice(-def.pellets));
  w.events.push({ type: 'echo', played: true, x: mx, y: my, angle: aim, weapon: def.id });
}

function updateWeapon(w: World, input: Input): void {
  const p = w.player;
  if (input.swap && p.arsenal.length > 1) selectWeapon(w, p.slot + Math.sign(input.swap));
  const ws = p.weapon;
  const def = ws.def;
  ws.cooldown = Math.max(0, ws.cooldown - DT);
  if (p.rushT) p.rushT = Math.max(0, p.rushT - DT);
  updateQueue(w);
  updateEcho(w);
  earnInterest(w);
  if (def.leash) p.line = { on: input.fire, x: input.aimX, y: input.aimY };
  else delete p.line;
  if (def.spin) {
    const turning = input.fire && !isRolling(p) && ws.reload <= 0;
    ws.spin = Math.max(0, Math.min(1, (ws.spin ?? 0) + (turning ? DT / def.spin.up : -DT / def.spin.down)));
  }
  const standby = playerPerks(p).standby;
  if (standby.mul > 1 && w.room.kind !== 'hub') {
    const was = p.restT ?? 0;
    p.restT = was + DT;
    if (was < standby.time && p.restT >= standby.time) w.events.push({ type: 'rested', x: p.x, y: p.y - HAND_HEIGHT });
  }
  if (ws.reload > 0) {
    ws.reload -= DT;
    if (ws.reload <= 0) {
      ws.reload = 0;
      ws.ammo = def.magazine;
      // A full magazine again: the darts left on the floor were these.
      if (def.fetch) w.darts = w.darts.filter((d) => d.weapon !== ws.base.id);
      w.events.push({ type: 'reloadEnd' });
      if (p.toastPrimed) popToast(w);
      p.toastPrimed = false;
      // Pilas No Incluidas: a fresh magazine goes faster for a while.
      const rush = playerPerks(p).rush;
      if (rush.time > 0) {
        p.rushT = rush.time;
        w.events.push({ type: 'rush', x: p.x, y: p.y - PLAYER_HURT_Y, time: rush.time });
      }
    }
    return;
  }
  // Letting go of the trigger half way through a burst: the burst is over, and so it waits its pause.
  if (def.burst && ws.burstN && !input.fire) {
    ws.burstN = 0;
    ws.cooldown = Math.max(ws.cooldown, def.burst.pause);
  }
  if (input.reload && ws.ammo < def.magazine) {
    ws.burstN = 0;
    delete ws.press;
    ws.reload = def.reloadTime;
    primeToast(p, ws);
    w.events.push({ type: 'reloadStart', time: def.reloadTime });
    return;
  }
  // The yo-yo is out: the string wears out for as long as it is, and with none left it has to come back.
  if (def.leash && w.bullets.some((b) => b.leash && !b.echo && b.weapon === ws.base.id)) {
    if (!input.fire || ws.cooldown > 0) return;
    ws.cooldown = 1 / def.fireRate;
    if (--ws.ammo > 0) return;
    ws.ammo = 0;
    ws.reload = def.reloadTime;
    primeToast(p, ws);
    w.events.push({ type: 'reloadStart', time: def.reloadTime });
    return;
  }
  // With pressure, letting go is what fires (once there is any).
  if ((!input.fire && !ws.press) || isRolling(p) || ws.cooldown > 0) return;
  if (ws.ammo <= 0) {
    delete ws.press;
    ws.reload = def.reloadTime;
    primeToast(p, ws);
    w.events.push({ type: 'empty' }, { type: 'reloadStart', time: def.reloadTime });
    return;
  }
  let power = 1;
  if (def.pressure) {
    const full = pressTime(ws);
    if (input.fire) {
      const was = ws.press ?? 0;
      ws.press = was + DT;
      if (was === 0) w.events.push({ type: 'press', full: false, time: full });
      else if (was < full && ws.press >= full) w.events.push({ type: 'press', full: true, time: def.pressure.hold });
      if (ws.press < full + def.pressure.hold) return;
    }
    power = def.pressure.min + (1 - def.pressure.min) * Math.min(1, (ws.press ?? 0) / full);
    delete ws.press;
  }
  // The limited-edition sticker: the last bullet of the magazine (before it goes down).
  const lastOne = ws.ammo === 1 && def.bullets?.last ? def.bullets.last : undefined;
  ws.ammo--;
  const spin = def.spin ? def.spin.from + (1 - def.spin.from) * (ws.spin ?? 0) : 1;
  ws.cooldown = 1 / (def.fireRate * spin * ((p.rushT ?? 0) > 0 ? playerPerks(p).rush.mul : 1) * plantScale(p));
  // Bursts (the Etiquetadora): the last shot of one waits the pause on top.
  if (def.burst && (ws.burstN = (ws.burstN ?? 0) + 1) >= def.burst.shots) {
    ws.burstN = 0;
    ws.cooldown += def.burst.pause;
  }
  const pivot = gunPivot(p);
  const mx = pivot.x + Math.cos(p.aim) * MUZZLE;
  const my = pivot.y + Math.sin(p.aim) * MUZZLE;
  const crit = def.bullets?.crit;
  // Pósit de Urgente: the first shot after a roll (every pellet of it).
  const urgent = p.urgent ? playerPerks(p).urgent : 1;
  delete p.urgent;
  // Modo Reposo: the first shot after long enough without one (a reload counts as a rest).
  const rested = standby.mul > 1 && (p.restT ?? 0) >= standby.time;
  delete p.restT;
  // Hoja de Reclamaciones: this pull chases whoever hurt the toaster, while it is still there.
  const chase = complaintTarget(w);
  // Lobbed, it goes to the spot aimed at.
  const far = Math.hypot(input.aimX - mx, input.aimY - my);
  // The Tragaperras: what this pull pays (an item's extra bullets are extra coins).
  const prize = def.reels ? spinReels(def.reels, w.rng.range(0, 1)) : undefined;
  const pellets = prize ? prize.count + def.pellets - 1 : def.pellets;
  for (let i = 0; i < pellets; i++) {
    const a = p.aim + ((w.rng.range(-1, 1) * def.spreadDeg) / 180) * Math.PI + (prize ? fanAngle(i, pellets, prize.fanDeg) : 0);
    // A critical hit is decided when the bullet leaves the barrel (no roll without the item).
    const isCrit = !!crit && w.rng.chance(crit.chance);
    w.bullets.push({
      id: w.nextId++,
      owner: 'player',
      x: mx,
      y: my,
      vx: Math.cos(a) * def.bulletSpeed,
      vy: Math.sin(a) * def.bulletSpeed,
      r: def.bulletRadius,
      life: def.bulletLife,
      damage: (isCrit ? def.damage * crit.mul : def.damage) * shotScale(w) * power,
      knockback: def.knockback * power,
      color: 'red',
      age: 0,
      dir: a,
      speed: def.bulletSpeed,
      h: HAND_HEIGHT,
      weapon: def.id,
      ...shotBehaviour(def.bullets),
      ...(isCrit ? { crit: true } : {}),
      ...(chase ? { chase: chase.target, chaseTurn: playerPerks(p).complaint.turnDeg } : {}),
    });
    if (def.lob) lobBullet(w, w.bullets[w.bullets.length - 1]!, far);
    if (def.cord) fanPeg(w.bullets[w.bullets.length - 1]!, def, i);
    if (prize) payOut(w.bullets[w.bullets.length - 1]!, prize);
    // One round, one dart on the floor.
    if (def.fetch && i === 0) w.bullets[w.bullets.length - 1]!.fetch = def.fetch;
    if (def.pressure) {
      const b = w.bullets[w.bullets.length - 1]!;
      b.power = power;
      b.r *= 0.5 + 0.5 * power;
      if (power >= 1 && def.pressure.pierce) b.pierce = (b.pierce ?? 0) + def.pressure.pierce;
    }
    // One round, one disc back (not one for each extra bullet of the pull).
    // (Only the Videoclub's own: with Devolución Gratuita the bullets come back, but spent.)
    // (And the Dardos', M14 (v3): with it they go back to the hand instead of to the floor.)
    if (i === 0 && (ws.base.bullets?.recall || (def.fetch && def.bullets?.recall))) w.bullets[w.bullets.length - 1]!.refund = true;
    if (rested) {
      const b = w.bullets[w.bullets.length - 1]!;
      b.damage *= standby.mul;
      b.rested = true;
    }
    if (urgent > 1) {
      const b = w.bullets[w.bullets.length - 1]!;
      b.damage *= urgent;
      b.urgent = true;
    }
    if (lastOne) {
      const b = w.bullets[w.bullets.length - 1]!;
      b.damage *= lastOne.mul ?? 1;
      if (lastOne.pierce) b.pierce = (b.pierce ?? 0) + lastOne.pierce;
      b.limited = true;
    }
  }
  if (def.cord) tiePegs(w.bullets.slice(-pellets), def.cord.mul);
  // M14 (v4): with everything the items have added, the shots become what this weapon does.
  if (def.snooze) for (const b of w.bullets.slice(-pellets)) b.snooze = def.snooze;
  if (def.leash) w.bullets.slice(-pellets).forEach((b, i) => throwYoyo(w, b, i, pellets, def.damage * shotScale(w)));
  if (def.ray) for (const b of w.bullets.slice(-pellets)) fireRay(w, b);
  if (def.swing) startSwing(w, w.bullets.splice(-pellets));
  p.vx -= Math.cos(p.aim) * def.recoil * power;
  p.vy -= Math.sin(p.aim) * def.recoil * power;
  const how = { ...(lastOne ? { limited: true } : {}), ...(urgent > 1 ? { urgent: true } : {}), ...(def.pressure ? { power } : {}), ...(def.spin ? { spin: ws.spin ?? 0 } : {}) };
  w.events.push({ type: 'shot', x: mx, y: my, angle: p.aim, weapon: def.id, ...how, ...(prize ? { prize: prize.id } : {}) });
  if (chase && --chase.left <= 0) delete p.complaint;
  // Contestador Automático: when it is ready, this shot is recorded to be played back.
  const echo = playerPerks(p).echo;
  if (echo.every > 0 && (p.echoCd ?? 0) <= 0 && !p.echo) {
    p.echo = { t: echo.delay, aim: p.aim, ...(def.pressure ? { power } : {}), ...(def.lob ? { far } : {}) };
    p.echoCd = echo.every;
    w.events.push({ type: 'echo', played: false, x: mx, y: my, angle: p.aim, weapon: def.id });
  }
  if (ws.ammo === 0) {
    ws.reload = def.reloadTime;
    primeToast(p, ws);
    w.events.push({ type: 'reloadStart', time: def.reloadTime });
  }
}

/** Smallest angle between two directions (0 to π). */
function angleApart(a: number, b: number): number {
  const d = Math.abs(a - b) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
}

/** Whether a virtual assistant's shield is up and faces a bullet flying at `angle` (it comes from the opposite way). */
export function faqBlocks(en: Enemy, angle: number): boolean {
  const b = en.def.brain;
  if (b.kind !== 'chatbot' || !en.faq || isDead(en)) return false;
  return angleApart(angle + Math.PI, en.faq.dir) <= (b.shieldArc * Math.PI) / 360;
}

/**
 * A virtual assistant learns (ChatbotBrain): it keeps where its last `learn` hits came from, and
 * if they all came from within `sameDeg` of each other, up goes its shield facing them, for
 * `shield` s («Pregunta frecuente»). With the shield up it learns nothing new.
 */
export function learnHit(w: World, en: Enemy, angle: number): void {
  const b = en.def.brain;
  if (b.kind !== 'chatbot' || en.faq || isDead(en)) return;
  const heard = (en.heard ??= []);
  heard.push(angle + Math.PI);
  if (heard.length > b.learn) heard.shift();
  if (heard.length < b.learn) return;
  for (let i = 0; i < heard.length; i++) for (let j = i + 1; j < heard.length; j++) if (angleApart(heard[i]!, heard[j]!) > (b.sameDeg * Math.PI) / 180) return;
  const dir = Math.atan2(heard.reduce((s, a) => s + Math.sin(a), 0), heard.reduce((s, a) => s + Math.cos(a), 0));
  en.faq = { dir, t: 0, until: b.shield };
  en.heard = [];
  w.events.push({ type: 'faqUp', x: en.x, y: en.y - en.def.anchor.y / 2, dir, source: en.id });
}

/** Turns being called or just served: their circles stop enemy bullets (a window with its screen). */
function screeningTurns(w: World): TurnCircle[] {
  const out: TurnCircle[] = [];
  for (const en of w.enemies) if (en.turn && en.turn.state !== 'lost' && !isDead(en) && en.state !== 'dying') out.push(en.turn);
  return out;
}

/** Whether floor point (x, y) is inside one of `turns`. */
function inTurn(turns: readonly TurnCircle[], x: number, y: number): boolean {
  for (const c of turns) if ((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) <= c.r * c.r) return true;
  return false;
}

function updateBullets(w: World, held = false, enemyScale = 1): void {
  const keep: Bullet[] = [];
  const turns = screeningTurns(w);
  // Pieces of bullets that split this tick (Responder a Todos): they fly from the next one.
  const born: Bullet[] = [];
  for (const b of w.bullets) {
    if (b.cut) continue;
    // On hold, enemy bullets hang in the air (and hurt nobody) until the music stops.
    if (held && b.owner === 'enemy') {
      keep.push(b);
      continue;
    }
    // A boss on hold: its bullets go in slow motion (and still hurt).
    const dt = b.owner === 'enemy' ? DT * enemyScale : DT;
    b.life -= dt;
    // A lunch box in the air: over everything and everyone, until it lands.
    if (b.lob) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life > 0) keep.push(b);
      else splat(w, b, born);
      continue;
    }
    if (b.leash) {
      if (flyYoyo(w, b, born)) keep.push(b);
      continue;
    }
    if (b.life <= 0 && b.recall && !b.returning) turnBack(b);
    if (b.life <= 0) {
      if (b.pop) popBullet(w, b, born);
      if (b.fetch) dropDart(w, b);
      if (b.snooze) dropClock(w, b);
      w.events.push({ type: 'bulletFade', x: b.x, y: b.y });
      continue;
    }
    b.age += dt;
    if (b.far && !b.stuck) growFar(b, dt);
    if (b.sink) b.h = Math.max(HAND_HEIGHT, b.h - b.sink * dt);
    if (b.accel) b.speed = Math.min(b.maxSpeed ?? Infinity, Math.max(10, b.speed + b.accel * dt));
    // Curving in the air, or going up and coming back down (its speed goes through nought and below).
    if (b.curl) b.dir += b.curl * dt;
    if (b.ebb) b.speed = b.ebb.speed * (1 - b.age / b.ebb.at);
    // Homing: it turns towards the player (towards its body, not its feet) for a while.
    let homing = !!b.homing && b.age < b.homing.time && !w.over;
    if (homing) turnTowards(b, w.player.x, w.player.y - PLAYER_HURT_Y, b.homing!.turnDeg);
    // Hoja de Reclamaciones: straight for the enemy it chases, wherever it is (until it is down or hit).
    const chased = b.chase !== undefined && !b.stuck ? chaseTarget(w, b) : null;
    if (chased) {
      turnTowards(b, chased.x, chased.y, b.chaseTurn ?? 0);
      homing = true;
    }
    // A player bullet that seeks (an item): towards the nearest enemy in range it has not hit yet.
    else if (b.seek && !b.stuck && b.age - (b.seekFrom ?? 0) < b.seek.time) {
      const t = seekTarget(w, b);
      if (t) {
        turnTowards(b, t.x, t.y, b.seek.turnDeg);
        homing = true;
      }
    }
    // Cold air bends the player's bullets out of the cone.
    if (b.owner === 'player' && !b.stuck && windBend(w, b, dt)) homing = true;
    // A disc on its way back: straight for the hand, faster and faster, until it is caught.
    if (b.returning) {
      const hand = gunPivot(w.player);
      if (Math.hypot(hand.x - b.x, hand.y - b.y) < CATCH_REACH) {
        catchDisc(w, b);
        continue;
      }
      b.dir = Math.atan2(hand.y - b.y, hand.x - b.x);
      homing = true;
    }
    if (b.wave || b.accel || b.curl || b.ebb || homing) {
      const side = b.wave ? b.wave.amp * 2 * Math.PI * b.wave.freq * Math.cos(2 * Math.PI * b.wave.freq * b.age) : 0;
      b.vx = Math.cos(b.dir) * b.speed - Math.sin(b.dir) * side;
      b.vy = Math.sin(b.dir) * b.speed + Math.cos(b.dir) * side;
    }
    // «Escribiendo…»: it waits in mid-air, then sets off towards where the player is going to be.
    if (b.pause && !b.resumed && b.age >= b.pause.at) {
      if (b.age < b.pause.at + b.pause.wait) {
        b.vx = 0;
        b.vy = 0;
      } else {
        const p = w.player;
        const tx = b.note ? b.note.x : p.x + p.vx * b.pause.lead;
        const ty = b.note ? b.note.y - PLAYER_HURT_Y : p.y - PLAYER_HURT_Y + p.vy * b.pause.lead;
        b.dir = Math.atan2(ty - b.y, tx - b.x);
        b.vx = Math.cos(b.dir) * b.speed;
        b.vy = Math.sin(b.dir) * b.speed;
        b.resumed = true;
      }
    }
    // Two sub-steps keep fast bullets from skipping thin things; a beam takes as many as its whole way needs.
    let alive = true;
    const beam = !!b.ray && !b.stuck && !b.returning;
    const steps = beam ? Math.ceil((Math.abs(b.speed) * dt) / RAY_STEP) : 2;
    const h = dt / steps;
    if (beam) b.ray = [{ x: b.x, y: b.y }];
    for (let s = 0; s < steps && alive; s++) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      const angle = Math.atan2(b.vy, b.vx);
      const fy = b.y + b.h;
      const prop = isWallAt(w.room, b.x, fy) ? null : bulletProp(w, b.x, fy, b.vx, b.vy);
      if (!b.stuck && !b.returning && (prop || isWallAt(w.room, b.x, fy))) {
        // A prop that can blow up takes the hit (an enemy bullet counts for little); so does a tipped table.
        const hit = b.owner === 'player' ? b.damage : ENEMY_PROP_DAMAGE;
        if (prop?.def.hp && !(prop.def.crumble && b.owner !== 'player')) damageProp(w, prop, hit);
        else if (prop?.tipped) wearTable(w, prop, hit);
        else if (prop?.def.topple) pushShelf(w, prop, hit, b.vx, b.vy);
        if (b.bounce && b.bounce > 0) {
          bounceBullet(w, b, h);
          b.ray?.push({ x: b.x, y: b.y });
          if (b.rise && (b.rises ?? 0) < b.rise.max) {
            const n = b.rises ?? 0;
            b.damage *= (1 + b.rise.step * (n + 1)) / (1 + b.rise.step * n);
            b.rises = n + 1;
          }
          w.events.push({ type: 'bulletWall', x: b.x, y: b.y, angle, bounced: true });
          continue;
        }
        w.events.push({ type: 'bulletWall', x: b.x, y: b.y, angle });
        // Plastilina Mezclada: it stays stuck where it hit (just outside the wall).
        if (b.owner === 'player' && b.stick) {
          stickBullet(w, b, h);
          break;
        }
        if (b.owner === 'player' && (b.recall || b.pop)) {
          // Back to just outside what it hit: from there it comes back, or pops.
          b.x -= b.vx * h;
          b.y -= b.vy * h;
          if (b.recall) {
            turnBack(b);
            break;
          }
          popBullet(w, b, born);
        }
        alive = false;
        break;
      }
      if (b.owner === 'enemy' && turns.length > 0 && inTurn(turns, b.x, fy)) {
        // Into a turn's circle: stopped at the screen, as at a window.
        w.events.push({ type: 'bulletWall', x: b.x, y: b.y, angle });
        alive = false;
        break;
      }
      if (b.owner === 'enemy') {
        const p = w.player;
        const dx = b.x - p.x;
        const dy = b.y - (p.y - PLAYER_HURT_Y);
        const rr = b.r + PLAYER_HURT_RADIUS;
        if (dx * dx + dy * dy < rr * rr && canBeHurt(w)) {
          const d = normalize(b.vx, b.vy);
          hurtPlayer(w, b.damage, b.from ?? -1, d.x, d.y, { by: b.by ?? 'desconocido', how: 'bullet' });
          alive = false;
          break;
        }
      }
      if (b.owner === 'player') {
        for (const en of w.enemies) {
          if (b.tied || isDead(en) || en.state === 'gone' || b.hits?.includes(en.id)) continue;
          const hb = dummyHurtBox(en);
          if (b.x + b.r > hb.x && b.x - b.r < hb.x + hb.w && b.y + b.r > hb.y && b.y - b.r < hb.y + hb.h) {
            // A shredder swallows what comes at its front: no damage, no knockback, the bullet is gone.
            const side = shredSide(en, angle);
            if (side === 'front' && en.state !== 'dying') {
              shredBullet(w, en, b.x, b.y);
              delete b.fetch;
              delete b.snooze;
              alive = false;
              break;
            }
            // A virtual assistant's frequently asked questions stop what comes from their side.
            if (faqBlocks(en, angle)) {
              w.events.push({ type: 'faqBlock', x: b.x, y: b.y, angle });
              alive = false;
              break;
            }
            // A boss between phases shrugs bullets off (they still stop on it); a shredder's bin takes double.
            const back = side === 'back' && en.def.brain.kind === 'shredder' ? en.def.brain.backMul : 1;
            let damage = en.state === 'roar' ? 0 : b.damage * takenScale(en) * back * markScale(en) * escalateScale(w, b, en);
            if (b.focus && damage > 0) damage *= scanScale(w, b, en.id);
            if (b.cutoff && damage > 0) damage = cutOff(w, b, en, damage);
            en.hitT = damage > 0 ? 0.12 : 0.04;
            en.damageTaken += damage;
            en.lastHit = angle;
            if (b.slow && damage > 0) slowDown(en, b.slow);
            const k = b.knockback * en.def.knockbackScale;
            en.vx += Math.cos(angle) * k;
            en.vy += Math.sin(angle) * k;
            w.events.push({ type: 'hit', x: b.x, y: b.y, angle, damage, target: en.id, ...(b.crit && damage > 0 ? { crit: true } : {}) });
            if (damage > 0) replyAll(w, b, en, born);
            if (damage > 0) learnHit(w, en, angle);
            if (b.tag && damage > 0) stickLabel(w, b, en);
            if (b.arc && damage > 0) arcFrom(w, b, en);
            if (b.pull && damage > 0) pullTo(w, b.pull, en);
            if (b.owe && damage > 0) openPlan(b, en);
            if (b.snooze && damage > 0) {
              stickClock(w, b, en);
              delete b.snooze;
              alive = false;
              break;
            }
            if (pierces(b, en.id)) continue;
            if (b.pop) popBullet(w, b, born, en.id);
            alive = false;
            break;
          }
        }
        if (!alive) break;
        // Loyalty cards can be shot down: both bullets are lost. A burnt slice's smoke wipes out
        // every enemy bullet it touches, and flies on; so does the Extintor's powder, a few of them.
        for (const o of w.bullets) {
          const wipes = b.toast === 'burnt' || (b.quench ?? 0) > 0;
          if (o.owner !== 'enemy' || (!o.shootable && !wipes) || o.cut) continue;
          const dx = o.x - b.x;
          const dy = o.y - b.y;
          const rr = o.r + b.r + (wipes ? 2 : 1);
          if (dx * dx + dy * dy < rr * rr) {
            o.cut = true;
            w.events.push({ type: 'bulletCut', x: o.x, y: o.y, color: o.color });
            if (b.toast === 'burnt') continue;
            if (b.quench) {
              b.quench--;
              continue;
            }
            alive = false;
            break;
          }
        }
        if (!alive) break;
        sweepBricks(w, b.x, fy, b.r, angle);
        for (const d of w.dummies) {
          if (b.tied || b.hits?.includes(d.id)) continue;
          const hb = dummyHurtBox(d);
          if (b.x + b.r > hb.x && b.x - b.r < hb.x + hb.w && b.y + b.r > hb.y && b.y - b.r < hb.y + hb.h) {
            d.hitT = 0.12;
            const damage = b.damage * (b.focus ? scanScale(w, b, d.id) : 1);
            d.damageTaken += damage;
            d.leanV += Math.cos(angle) * b.knockback * 0.06;
            w.events.push({ type: 'hit', x: b.x, y: b.y, angle, damage, target: d.id, ...(b.crit ? { crit: true } : {}) });
            if (b.tag) stickLabel(w, b, d);
            if (b.arc) arcFrom(w, b, d);
            if (b.pull) pullTo(w, b.pull, d);
            if (b.owe) openPlan(b, d);
            if (b.snooze) {
              stickClock(w, b, d);
              delete b.snooze;
              alive = false;
              break;
            }
            if (pierces(b, d.id)) continue;
            if (b.pop) popBullet(w, b, born, d.id);
            alive = false;
            break;
          }
        }
      }
    }
    if (beam) showRay(w, b, !alive);
    if (alive) keep.push(b);
    else if (b.fetch) dropDart(w, b);
    else if (b.snooze) dropClock(w, b);
  }
  w.bullets = [...keep, ...born].filter((b) => !b.cut);
  sweepCords(w);
}

/** Radius (px) of a popped piece, how near the hand a disc is caught, and how it comes back: it
 * sets off at this speed and gains this much (px/s²), for this long at most (s). */
export const POP_RADIUS = 2.5;
const CATCH_REACH = 9;
const RETURN_START = 60;
const RETURN_ACCEL = 900;
const RETURN_LIFE = 4;

/** Seconds of trigger to fill weapon `ws`'s pressure: faster with whatever makes it fire faster. */
export function pressTime(ws: WeaponState): number {
  return ws.def.pressure ? (ws.def.pressure.time * ws.base.fireRate) / ws.def.fireRate : 0;
}

/** Videoclub a Domicilio: the disc turns round; from now on it goes for the hand and can hit everyone again. */
function turnBack(b: Bullet): void {
  b.returning = true;
  b.life = RETURN_LIFE;
  b.maxSpeed = b.speed * b.recall!.speed;
  b.speed = RETURN_START;
  b.accel = RETURN_ACCEL;
  b.pierce = STUCK_PIERCE;
  delete b.hits;
  delete b.seek;
  delete b.wave;
  delete b.chase;
}

/** The disc is back: one more round in the weapon that threw it, and no need to go on reloading it. */
export function catchDisc(w: World, b: Bullet): void {
  const ws = w.player.arsenal.find((o) => o.base.id === b.weapon);
  if (b.refund && ws && ws.ammo < ws.def.magazine) {
    ws.ammo++;
    if (ws.reload > 0) {
      ws.reload = 0;
      w.player.toastPrimed = false;
    }
  }
  w.events.push({ type: 'caught', x: b.x, y: b.y, weapon: b.weapon ?? '' });
}

/** Palomitera de Fiesta: the kernel pops into a ring of popcorn that spares whoever it hit. */
export function popBullet(w: World, b: Bullet, born: Bullet[], hit?: number): void {
  const pop = b.pop!;
  for (let i = 0; i < pop.count; i++) {
    const a = b.dir + (2 * Math.PI * (i + 0.5)) / pop.count;
    born.push({
      id: w.nextId++,
      owner: 'player',
      x: b.x,
      y: b.y,
      vx: Math.cos(a) * pop.speed,
      vy: Math.sin(a) * pop.speed,
      r: POP_RADIUS,
      life: pop.life,
      damage: b.damage * pop.mul,
      knockback: b.knockback * pop.mul,
      color: 'red',
      age: 0,
      dir: a,
      speed: pop.speed,
      h: b.h,
      weapon: b.weapon,
      piece: true,
      ...(hit !== undefined ? { hits: [hit] } : {}),
    });
  }
  w.events.push({ type: 'pop', x: b.x, y: b.y, count: pop.count });
}

/** Ladrón de Cinco Tomas: the current goes on from `first` to the nearest one it has not been through, jump by jump. */
export function arcFrom(w: World, b: Bullet, first: Enemy | Dummy): void {
  const arc = b.arc!;
  const points = [middleOf(first)];
  const been = new Set([first.id]);
  let damage = b.damage;
  for (let j = 0; j < arc.jumps; j++) {
    const from = points[points.length - 1]!;
    let next: Enemy | Dummy | null = null;
    let best = arc.range;
    for (const o of [...w.enemies.filter((en) => !isDead(en) && !['gone', 'dying', 'roar', 'lurk'].includes(en.state)), ...w.dummies]) {
      if (been.has(o.id)) continue;
      const m = middleOf(o);
      const d = Math.hypot(m.x - from.x, m.y - from.y);
      if (d < best) {
        best = d;
        next = o;
      }
    }
    if (!next) break;
    been.add(next.id);
    points.push(middleOf(next));
    damage *= arc.mul;
    next.hitT = 0.12;
    if ('state' in next) next.damageTaken = Math.min(next.def.hp, next.damageTaken + damage * takenScale(next) * markScale(next));
    else next.damageTaken += damage;
  }
  if (points.length > 1) w.events.push({ type: 'arc', points });
}

/** Glitter, starch: a hit that leaves `en` slower for a while (the strongest wins). */
export function slowDown(en: Enemy, slow: NonNullable<Bullet['slow']>): void {
  en.slowMul = (en.slowT ?? 0) > 0 ? Math.min(en.slowMul ?? 1, slow.mul) : slow.mul;
  en.slowT = Math.max(en.slowT ?? 0, slow.time);
  if (en.slowMul !== slow.mul) return;
  if (slow.look) en.slowLook = slow.look;
  else delete en.slowLook;
}

/** The middle of what can be hit of an enemy or a dummy. */
export function middleOf(o: Enemy | Dummy): { x: number; y: number } {
  const hb = dummyHurtBox(o);
  return { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
}

/** Closer to the magnet than this (px), nobody is dragged any more: they would end up on top of it. */
const PULL_NEAR = 16;

/** Imanes de Nevera: everyone round `to` is dragged towards it, harder the nearer they are. */
export function pullTo(w: World, pull: NonNullable<BulletBehaviour['pull']>, to: Enemy | Dummy): void {
  const c = middleOf(to);
  const from: { x: number; y: number }[] = [];
  for (const en of w.enemies) {
    if (en === to || isDead(en) || en.def.boss || en.def.knockbackScale <= 0 || ['gone', 'dying', 'roar', 'lurk'].includes(en.state)) continue;
    const m = middleOf(en);
    const d = Math.hypot(c.x - m.x, c.y - m.y);
    if (d > pull.range || d < PULL_NEAR) continue;
    const k = pull.force * (1 - (0.5 * d) / pull.range) * Math.min(1, en.def.knockbackScale);
    // (It takes the place of its own pace: several magnets in a row do not fling it across the room.)
    en.vx = ((c.x - m.x) / d) * k;
    en.vy = ((c.y - m.y) / d) * k;
    from.push(m);
  }
  if (from.length) w.events.push({ type: 'pull', x: c.x, y: c.y, from });
}

/** Datáfono sin Contacto: a hit opens a plan of instalments on `t`. */
export function openPlan(b: Bullet, t: Enemy | Dummy): void {
  const owe = b.owe!;
  (t.plans ??= []).push({ left: owe.times, damage: b.damage * owe.mul });
  // All of its plans are charged together, on the same day of the month.
  t.planT ??= owe.every;
  t.planEvery = owe.every;
}

/** Instalments still to be paid by an enemy (or a dummy), the longest plan's. */
export const instalmentsLeft = (t: { plans?: { left: number }[] }): number => t.plans?.reduce((n, p) => Math.max(n, p.left), 0) ?? 0;

/** Every tick: whoever owes pays when it is due, all of its plans at once. */
function chargePlans(w: World): void {
  for (const t of [...w.enemies, ...w.dummies]) {
    if (!t.plans) continue;
    const en = 'state' in t ? t : null;
    if (en && (isDead(en) || en.state === 'dying')) {
      delete t.plans;
      delete t.planT;
      continue;
    }
    t.planT = (t.planT ?? 0) - DT;
    // (Nobody collects from who cannot be hurt right now: it stays due.)
    if (t.planT > 1e-9 || (en && ['gone', 'roar', 'lurk'].includes(en.state))) continue;
    let damage = 0;
    for (const p of t.plans) {
      p.left--;
      damage += p.damage;
    }
    t.plans = t.plans.filter((p) => p.left > 0);
    if (t.plans.length) t.planT = t.planEvery ?? 0.5;
    else {
      delete t.plans;
      delete t.planT;
    }
    if (en) {
      damage *= takenScale(en) * markScale(en);
      en.damageTaken = Math.min(en.def.hp, en.damageTaken + damage);
    } else t.damageTaken += damage;
    t.hitT = Math.max(t.hitT, 0.08);
    const m = middleOf(t);
    w.events.push({ type: 'instalment', x: m.x, y: m.y, target: t.id, damage, left: instalmentsLeft(t), last: !!en && isDead(en) });
  }
}

/** Nothing lobbed lands closer to the hand than this (px). */
const LOB_MIN = 24;

/**
 * Táper Olvidado: the bullet just fired flies in an arc to the spot aimed at, `far` px away (as far
 * as it reaches at most), or to the last bit of floor before a wall.
 */
function lobBullet(w: World, b: Bullet, far: number): void {
  const ws = w.player.weapon;
  const reach = b.speed * b.life;
  let d = Math.max(LOB_MIN, Math.min(far, reach));
  const open = (at: number): boolean => {
    const [x, y] = [b.x + Math.cos(b.dir) * at, b.y + b.h + Math.sin(b.dir) * at];
    return !isWallAt(w.room, x, y) && !isWallAt(w.room, x, y - 6);
  };
  // Back from the aim until there is floor under it.
  while (d > 4 && !open(d)) d -= 4;
  const size = b.r / ws.base.bulletRadius;
  // A short throw goes up too: it never takes less than a third of the longest.
  const time = Math.max(d, reach / 3) / b.speed;
  const lob = ws.def.lob!;
  b.lob = { radius: lob.radius * size, cloud: { ...lob.cloud, r: lob.cloud.r * size, damage: (lob.cloud.damage * b.damage) / ws.base.damage }, time };
  b.life = time;
  b.speed = d / time;
  b.vx = Math.cos(b.dir) * b.speed;
  b.vy = Math.sin(b.dir) * b.speed;
}

/** The lunch box lands: it hurts everyone near, once, and leaves its cloud on the floor. */
function splat(w: World, b: Bullet, born: Bullet[]): void {
  const lob = b.lob!;
  const x = b.x;
  const y = b.y + b.h;
  let hit = 0;
  let first: Enemy | Dummy | null = null;
  for (const t of [...w.enemies, ...w.dummies]) {
    const en = 'state' in t ? t : null;
    if (en && (isDead(en) || ['gone', 'dying', 'lurk'].includes(en.state))) continue;
    const hb = dummyHurtBox(t);
    // Measured on the floor and at the body: whatever it splashes.
    const near = (cy: number): boolean => Math.hypot(t.x - x, cy - y) <= lob.radius + hb.w / 2;
    if (!near(t.y) && !near(hb.y + hb.h / 2)) continue;
    const angle = Math.atan2(t.y - y, t.x - x);
    const damage = en ? (en.state === 'roar' ? 0 : b.damage * takenScale(en) * markScale(en)) : b.damage;
    t.hitT = damage > 0 ? 0.12 : 0.04;
    t.damageTaken += damage;
    w.events.push({ type: 'hit', x: hb.x + hb.w / 2, y: hb.y + hb.h / 2, angle, damage, target: t.id, ...(b.crit && damage > 0 ? { crit: true } : {}) });
    if (damage <= 0) continue;
    hit++;
    first ??= t;
    if (en) {
      en.lastHit = angle;
      en.vx += Math.cos(angle) * b.knockback * en.def.knockbackScale;
      en.vy += Math.sin(angle) * b.knockback * en.def.knockbackScale;
      if (b.slow) slowDown(en, b.slow);
    }
    if (b.tag) stickLabel(w, b, t);
    if (b.owe) openPlan(b, t);
  }
  for (const pr of w.room.props.slice()) {
    if (pr.def.hp && Math.hypot(pr.x - x, pr.y + pr.def.box.y + pr.def.box.h / 2 - y) <= lob.radius + pr.def.box.w / 2) damageProp(w, pr, b.damage);
  }
  // What items add: the current jumps and the magnets pull from the first one splashed; it pops all round.
  if (first && b.arc) arcFrom(w, b, first);
  if (first && b.pull) pullTo(w, b.pull, first);
  if (b.pop) popBullet(w, b, born);
  const c = lob.cloud;
  w.steam.push({ id: w.nextId++, x, y, r: c.r, t: 0, life: c.life, damage: c.damage, tick: c.tick, stink: true });
  if (w.steam.length > STEAM_MAX) w.steam.splice(0, w.steam.length - STEAM_MAX);
  w.events.push({ type: 'splat', x, y, radius: lob.radius, hit });
}

/** Reply-all pieces fly for this long (s), at the bullet's speed, and are this size next to it. */
const REPLY_LIFE = 0.7;
const REPLY_SIZE = 0.65;
const REPLY_RAY_SPEED = 420;
/** Radians between reply-all pieces that go to the same enemy. */
const REPLY_FAN = 0.08;

/**
 * Responder a Todos: player bullet `b` has just hit `en`. With the perk's chance (always, for the
 * Pósit's urgent bullet with Cadena de Correos) it splits into the perk's `count` small bullets,
 * each with `mul` of its damage (already doubled if it was urgent), towards the nearest other
 * enemies (the nearest again, a little apart, if there are fewer); nobody else to reply to, no
 * split. The pieces go into `born` (they fly from the next tick) and never split again.
 */
function replyAll(w: World, b: Bullet, en: Enemy, born: Bullet[]): void {
  if (b.reply) return;
  const perks = playerPerks(w.player);
  const ra = perks.replyAll;
  if (ra.chance <= 0 || ra.count <= 0) return;
  const others = w.enemies
    .filter((o) => o !== en && !isDead(o) && o.state !== 'gone' && o.state !== 'lurk' && !b.hits?.includes(o.id))
    .map((o) => ({ o, d: Math.hypot(o.x - b.x, o.y - 16 - b.y) }))
    .sort((a, c) => a.d - c.d);
  if (others.length === 0) return;
  if (!(b.urgent && perks.chain) && !w.rng.chance(ra.chance)) return;
  // One piece per enemy, nearest first; with fewer enemies than pieces, the ones that go to the
  // same enemy fan out a little round it (REPLY_FAN apart), all still on it.
  const angles: number[] = [];
  const per = Math.ceil(ra.count / others.length);
  for (let i = 0; i < ra.count; i++) {
    const t = others[i % others.length]!.o;
    const k = Math.floor(i / others.length);
    const shared = Math.min(per, Math.floor((ra.count - 1 - (i % others.length)) / others.length) + 1);
    angles.push(Math.atan2(t.y - 16 - b.y, t.x - b.x) + (k - (shared - 1) / 2) * REPLY_FAN);
  }
  for (const a of angles) {
    const piece: Bullet = {
      ...b,
      id: w.nextId++,
      vx: Math.cos(a) * b.speed,
      vy: Math.sin(a) * b.speed,
      dir: a,
      r: Math.max(1.5, b.r * REPLY_SIZE),
      life: REPLY_LIFE,
      age: 0,
      damage: b.damage * ra.mul,
      knockback: b.knockback * ra.mul,
      hits: [...(b.hits ?? []), en.id],
      pierce: 0,
      bounce: 0,
      reply: true,
    };
    delete piece.limited;
    delete piece.seekFrom;
    delete piece.pop;
    delete piece.arc;
    delete piece.recall;
    delete piece.returning;
    delete piece.refund;
    delete piece.pull;
    delete piece.quench;
    delete piece.owe;
    delete piece.focus;
    delete piece.fetch;
    delete piece.cord;
    delete piece.tied;
    delete piece.snooze;
    if (b.ray) {
      // A beam splits into shots like anybody else's.
      delete piece.ray;
      [piece.speed, piece.vx, piece.vy] = [REPLY_RAY_SPEED, Math.cos(a) * REPLY_RAY_SPEED, Math.sin(a) * REPLY_RAY_SPEED];
    }
    born.push(piece);
  }
  w.events.push({ type: 'replyAll', x: b.x, y: b.y, angles, ...(b.urgent ? { urgent: true } : {}) });
}

/**
 * Plastilina Mezclada: the bullet stops just short of what it hit and stays there for its stick
 * time, going through every enemy that walks into it (each one once) with no push; with
 * Manualidades it slows them too.
 */
function stickBullet(w: World, b: Bullet, h: number): void {
  const st = b.stick!;
  b.x -= b.vx * h;
  b.y -= b.vy * h;
  b.vx = 0;
  b.vy = 0;
  b.speed = 0;
  delete b.wave;
  delete b.accel;
  delete b.seek;
  b.bounce = 0;
  b.knockback = 0;
  b.pierce = STUCK_PIERCE;
  b.life = st.time;
  b.stuck = true;
  if (st.slow && (!b.slow || st.slow.mul < b.slow.mul)) b.slow = { ...st.slow };
  w.events.push({ type: 'stick', x: b.x, y: b.y, slows: !!st.slow });
}

/** A stuck bullet goes through (nearly) everyone. */
const STUCK_PIERCE = 99;

/** What a good with list price `base` costs the toaster (Acreditación de Visitante: a share off, rounded, never free). */
export function shopPrice(p: Player, base: number): number {
  const off = playerPerks(p).discount;
  return off > 0 ? Math.max(1, Math.round(base * (1 - off))) : base;
}

/** Taza de Mejor Empleado: its damage multiplier while the toaster's life is full (1 otherwise). */
export function fullHpScale(p: Player): number {
  return p.hp >= p.def.maxHp ? playerPerks(p).fullHpDamage : 1;
}

/** Número de Turno: the steps the queue has moved on since the toaster came into this room. */
function queueSteps(w: World): number {
  const q = playerPerks(w.player).queue;
  if (q.step <= 0) return 0;
  const top = Math.round((q.max - q.start) / q.step);
  return Math.min(top, Math.floor(((w.tick - w.shutTick) * DT) / q.every + 1e-9));
}

/** Número de Turno: the damage multiplier of waiting in this room (1 without it). */
export function queueScale(w: World): number {
  const q = playerPerks(w.player).queue;
  if (q.step <= 0) return 1;
  return Math.min(q.max, q.start + q.step * queueSteps(w));
}

/** Número de Turno: each step the queue moves on is announced over the toaster. */
function updateQueue(w: World): void {
  const p = w.player;
  const q = playerPerks(p).queue;
  if (q.step <= 0) {
    delete p.queueLevel;
    return;
  }
  const n = queueSteps(w);
  if (n > (p.queueLevel ?? 0)) w.events.push({ type: 'queue', level: n, top: q.start + q.step * n >= q.max - 1e-9, x: p.x, y: p.y - PLAYER_HURT_Y });
  p.queueLevel = n;
}

/** Mascota Virtual: the damage multiplier its level gives (1 without it or hungry). */
export function petScale(p: Player): number {
  const pet = playerPerks(p).pet;
  return 1 + pet.step * Math.min(p.pet ?? 0, pet.max);
}

/**
 * Mascota Virtual, at a combat room cleared: fed if the toaster went through it unhurt (one more
 * level, up to its max). Either way the count starts again for the next room.
 */
function feedPet(w: World): void {
  const p = w.player;
  const pet = playerPerks(p).pet;
  const hurt = !!p.petHurt;
  p.petHurt = false;
  if (pet.max <= 0 || hurt || (p.pet ?? 0) >= pet.max) return;
  p.pet = (p.pet ?? 0) + 1;
  w.events.push({ type: 'pet', level: p.pet, max: pet.max, x: p.x, y: p.y - PLAYER_HURT_Y });
}

/**
 * Valoración de Cinco Estrellas, at a combat room cleared: a star if the toaster went through it
 * unhurt; with all of them, more maximum life (filled; at the top of the hearts, it heals instead)
 * and the count starts again.
 */
function rateService(w: World): void {
  const p = w.player;
  const st = playerPerks(p).stars;
  const hurt = !!p.starsHurt;
  p.starsHurt = false;
  if (st.need <= 0 || hurt) return;
  p.stars = (p.stars ?? 0) + 1;
  const paid = p.stars >= st.need;
  if (paid) {
    p.stars = 0;
    const before = p.def.maxHp;
    addModifier(w, { id: 'cinco-estrellas-corazon', stats: [{ stat: 'maxHp', add: st.hp }] });
    if (p.def.maxHp === before) p.hp = Math.min(p.def.maxHp, p.hp + st.hp);
  }
  w.events.push({ type: 'stars', stars: paid ? st.need : p.stars, need: st.need, x: p.x, y: p.y - PLAYER_HURT_Y, ...(paid ? { paid: true } : {}) });
}

/** Turns a bullet's direction towards (x, y), at most `turnDeg` degrees per second. */
function turnTowards(b: Bullet, x: number, y: number, turnDeg: number): void {
  let d = Math.atan2(y - b.y, x - b.x) - b.dir;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const max = (turnDeg * Math.PI * DT) / 180;
  b.dir += Math.max(-max, Math.min(max, d));
}

/** The body of the nearest enemy a seeking bullet can go for (in range, not hit yet), or null. */
export function seekTarget(w: World, b: Bullet): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bd = b.seek!.range;
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || b.hits?.includes(en.id)) continue;
    const hb = dummyHurtBox(en);
    const x = hb.x + hb.w / 2;
    const y = hb.y + hb.h / 2;
    const d = Math.hypot(x - b.x, y - b.y);
    if (d < bd) {
      bd = d;
      best = { x, y };
    }
  }
  return best;
}

/** Whether a wall or a prop that stops bullets (flying vx, vy) is at (x, y) (a bullet's shadow). */
function stopsBullet(w: World, x: number, y: number, vx: number, vy: number): boolean {
  return isWallAt(w.room, x, y) || !!bulletProp(w, x, y, vx, vy);
}

/** The prop that stops a bullet flying (vx, vy) at (x, y), or null. */
function bulletProp(w: World, x: number, y: number, vx: number, vy: number): PropInstance | null {
  return w.room.props.find((pr) => (pr.def.blocksBullets || (pr.tipped && coversFrom(pr.tipped, vx, vy))) && pointInRect(x, y, pr.box)) ?? null;
}

/** The unit vector a tipped table's top faces. */
export const TIP_FACING: Record<TipSide, { x: number; y: number }> = { N: { x: 0, y: -1 }, S: { x: 0, y: 1 }, E: { x: 1, y: 0 }, W: { x: -1, y: 0 } };

/**
 * Whether a table tipped to face `side` stops a bullet flying (vx, vy): it does when the bullet
 * comes at its top (against the way it faces), not when it flies off behind it.
 */
export function coversFrom(side: TipSide, vx: number, vy: number): boolean {
  const f = TIP_FACING[side];
  return vx * f.x + vy * f.y < 0;
}

/**
 * The way a table tips when the toaster at (px, py) pushes it: away from her, along the axis she
 * is farther off it on (its top then faces what is on the other side).
 *
 * M14b (h6): measured as the gap in pixels between her and the table's footprint, not in units of
 * its size: the table is shallow, so a toaster standing beside it with her feet a little lower
 * than its legs used to push it forwards. Beside it wins a close call (SIDE_BIAS): her body is
 * tall and her feet are always a bit below the table's.
 */
export function tipSide(pr: PropInstance, px: number, py: number): TipSide {
  const b = pr.box;
  const gx = Math.max(b.x - px, px - (b.x + b.w), 0);
  const gy = Math.max(b.y - py, py - (b.y + b.h), 0);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  if (gx === 0 && gy === 0) {
    // Inside the footprint (pushed right up against it): the way she is farther from the middle.
    if (Math.abs(cx - px) / b.w > Math.abs(cy - py) / b.h) return cx > px ? 'E' : 'W';
    return cy > py ? 'S' : 'N';
  }
  if (gx > 0 && gx + SIDE_BIAS >= gy) return cx > px ? 'E' : 'W';
  return cy > py ? 'S' : 'N';
}

/** Pixels a sideways push wins by when the toaster is about as far off the side as off the front. */
export const SIDE_BIAS = 4;

/** The interact button at a standing table: over it goes, its top away from the toaster. */
function tipTable(w: World, pr: PropInstance): void {
  if (!pr.def.tip || pr.tipped) return;
  pr.tipped = tipSide(pr, w.player.x, w.player.y - 2);
  w.events.push({ type: 'tip', x: pr.x, y: pr.y, side: pr.tipped });
}

/** A tipped table takes a bullet for the toaster; worn through, it breaks. */
function wearTable(w: World, pr: PropInstance, hit: number): void {
  if (!pr.def.tip || !pr.tipped) return;
  pr.damage = (pr.damage ?? 0) + hit;
  w.events.push({ type: 'tableHit', x: pr.x, y: pr.y, wear: pr.damage, hp: pr.def.tip.hp, side: pr.tipped });
  if (pr.damage >= pr.def.tip.hp) breakTable(w, pr);
}

function breakTable(w: World, pr: PropInstance): void {
  w.room.props = w.room.props.filter((o) => o !== pr);
  w.events.push({ type: 'tableBroke', x: pr.x, y: pr.y, side: pr.tipped });
}

/**
 * M14b (h11a2): where a shelf lies once it has gone over (relative to its feet), by the way it
 * fell: along the tile beside it (its top reaches well into that tile), or a heap where it stood.
 */
export const FALLEN_BOX: Record<FallSide, Rect> = {
  E: { x: -10, y: -14, w: 44, h: 12 },
  W: { x: -34, y: -14, w: 44, h: 12 },
  S: { x: -9, y: -14, w: 18, h: 34 },
  N: { x: -9, y: -36, w: 18, h: 34 },
  C: { x: -11, y: -13, w: 22, h: 11 },
};

/** How far round a fallen shelf (or its heap) still crushes: a few px over its footprint. */
export const CRUSH_PAD = 3;

/** The floor a shelf going over `side` comes down on: what it crushes, and what the shadow warns of. */
export function crushRect(pr: PropInstance, side: FallSide): Rect {
  const b = FALLEN_BOX[side];
  const pad = side === 'C' ? CRUSH_PAD + 6 : CRUSH_PAD;
  return { x: pr.x + b.x - pad, y: pr.y + b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
}

/** A shelf takes a hit (a bullet flying vx, vy): with enough, it goes over (away from the shot). */
function pushShelf(w: World, pr: PropInstance, hit: number, vx: number, vy: number): void {
  const t = pr.def.topple;
  if (!t || pr.fall) return;
  pr.damage = (pr.damage ?? 0) + hit;
  w.events.push({ type: 'shelfHit', x: pr.x, y: pr.y, wear: pr.damage, hp: t.hp });
  if (pr.damage >= t.hp) startFall(w, pr, vx, vy);
}

/** A shelf starts to go over, pushed (dx, dy): it picks its way down and wobbles, the landing shadowed. */
export function startFall(w: World, pr: PropInstance, dx: number, dy: number): void {
  const t = pr.def.topple;
  if (!t || pr.fall) return;
  pr.damage = t.hp;
  const side = fallSide(w, pr, dx, dy);
  pr.fall = { side, t: 0 };
  const c = crushRect(pr, side);
  w.events.push({ type: 'shelfWobble', x: pr.x, y: pr.y, side, warn: t.warn, area: c });
}

/**
 * Which way a shelf pushed (dx, dy) goes over: the way of the push (its stronger axis, then the
 * other one), else to a side, else back towards the push; never onto a wall, another prop, a
 * door's apron, or where it would cut the room in two. With nowhere to go, it comes down in a heap.
 */
export function fallSide(w: World, pr: PropInstance, dx: number, dy: number): FallSide {
  const h: TipSide = dx >= 0 ? 'E' : 'W';
  const v: TipSide = dy >= 0 ? 'S' : 'N';
  const flip: Record<TipSide, TipSide> = { N: 'S', S: 'N', E: 'W', W: 'E' };
  const order: TipSide[] = Math.abs(dx) >= Math.abs(dy) ? [h, v, flip[v], flip[h]] : [v, h, flip[h], flip[v]];
  for (const side of order) if (canFallTo(w, pr, side)) return side;
  return 'C';
}

/** Whether a shelf can lie the way of `side` (see fallSide). */
function canFallTo(w: World, pr: PropInstance, side: FallSide): boolean {
  const room = w.room;
  const b = FALLEN_BOX[side];
  const box = { x: pr.x + b.x, y: pr.y + b.y, w: b.w, h: b.h };
  // Only floor under it.
  const c0 = Math.floor(box.x / TILE);
  const c1 = Math.floor((box.x + box.w - 1) / TILE);
  const r0 = Math.floor(box.y / TILE);
  const r1 = Math.floor((box.y + box.h - 1) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (c < 0 || r < BACK_WALL_ROWS || c >= room.cols || r >= room.rows || room.tiles[r * room.cols + c] === 1) return false;
  // Nothing else in the way, and the doors' aprons kept clear.
  if (room.props.some((o) => o !== pr && overlaps(o.box, box))) return false;
  for (const d of room.doors) {
    for (const cell of [...doorApron(room.cols, room.rows, d.dir), ...doorCells(room.cols, room.rows, d.dir)]) {
      if (overlaps(box, { x: cell.c * TILE, y: cell.r * TILE, w: TILE, h: TILE })) return false;
    }
  }
  // The room stays in one piece (every door reachable from every other).
  const was = pr.box;
  pr.box = box;
  const ok = doorsConnected(w);
  pr.box = was;
  return ok;
}

/** Whether every door's apron of the room can be walked to from every other (tile by tile). */
function doorsConnected(w: World): boolean {
  const room = w.room;
  const goals = room.doors.map((d) => doorApron(room.cols, room.rows, d.dir)[0]!);
  if (goals.length < 2) return true;
  const r = w.player.def.footRadius;
  const free = (c: number, rr: number): boolean => room.tiles[rr * room.cols + c] === 0 && isClear(w, c * TILE + TILE / 2, rr * TILE + TILE / 2 + 2, r);
  const seen = new Uint8Array(room.cols * room.rows);
  const start = goals[0]!;
  const queue = [start.r * room.cols + start.c];
  seen[queue[0]!] = 1;
  for (let qi = 0; qi < queue.length; qi++) {
    const i = queue[qi]!;
    const c = i % room.cols;
    const rr = (i - c) / room.cols;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = rr + dr;
      if (nc < 0 || nr < 0 || nc >= room.cols || nr >= room.rows) continue;
      const j = nr * room.cols + nc;
      if (seen[j] || !free(nc, nr)) continue;
      seen[j] = 1;
      queue.push(j);
    }
  }
  return goals.every((g) => seen[g.r * room.cols + g.c] === 1);
}

/**
 * A shelf wobbling (M14b (h11a2)): when its time is up it comes down. Whatever is under it is
 * crushed (enemies and dummies take `damage`, the toaster `hurt` unless she is rolling: in the
 * air she is clear), and the shelf lies there as its `fallen` prop, low, pushing out whoever is
 * left inside its new footprint.
 */
function updateFall(w: World, pr: PropInstance): void {
  const t = pr.def.topple;
  const f = pr.fall;
  if (!t || !f) return;
  f.t += DT;
  if (f.t < t.warn) return;
  const area = crushRect(pr, f.side);
  const targets: Array<{ x: number; y: number }> = [];
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar' || en.def.brain.kind === 'moth') continue;
    if (!overlaps(playerFeetBox(en, en.def.footRadius), area)) continue;
    en.damageTaken = Math.min(en.def.hp, en.damageTaken + t.damage * takenScale(en));
    en.hitT = 0.12;
    targets.push({ x: en.x, y: en.y });
  }
  for (const d of w.dummies) {
    if (!overlaps(playerFeetBox(d, 5), area)) continue;
    d.hitT = 0.12;
    d.damageTaken += t.damage;
    targets.push({ x: d.x, y: d.y });
  }
  const p = w.player;
  let player = false;
  if (!isRolling(p) && overlaps(playerFeetBox(p, p.def.footRadius), area)) {
    const out = normalize(p.x - (area.x + area.w / 2), p.y - (area.y + area.h / 2));
    player = hurtPlayer(w, t.hurt, -1, out.x, out.y, { by: pr.def.id, how: 'contact' });
    if (player) targets.push({ x: p.x, y: p.y });
  }
  const fallen = PROPS[t.fallen]!;
  const b = FALLEN_BOX[f.side];
  pr.def = fallen;
  pr.fallen = f.side;
  pr.box = { x: pr.x + b.x, y: pr.y + b.y, w: b.w, h: b.h };
  delete pr.fall;
  delete pr.damage;
  shove(w, pr.box);
  w.events.push({ type: 'shelfFall', x: pr.x, y: pr.y, side: pr.fallen, area, targets, player });
}

/** Damage an enemy bullet does to a prop that can blow up (the player's bullets do their own). */
export const ENEMY_PROP_DAMAGE = 1;
/** Seconds a prop burns once lit before it goes up: shot, or caught by a blast next to it. */
export const BLAST_FUSE = 0.35;
export const CHAIN_FUSE = 0.15;

/** A prop that can blow up takes `damage`; with none left, it is lit. */
export function damageProp(w: World, pr: PropInstance, damage: number): void {
  if (!pr.def.hp || pr.fuse !== undefined) return;
  pr.damage = (pr.damage ?? 0) + damage;
  w.events.push({ type: 'propHit', x: pr.x, y: pr.y, damage: pr.damage, hp: pr.def.hp });
  if (pr.damage < pr.def.hp) return;
  if (pr.def.crumble) crumbleProp(w, pr, true);
  else if (pr.def.spill) spillProp(w, pr);
  else lightProp(w, pr, BLAST_FUSE);
}

/**
 * A prop that bursts into water (PropDef.spill, M14b (h11a3)): gone, and a puddle round its feet
 * that stays in the room (it carries a Regleta's zap).
 */
export function spillProp(w: World, pr: PropInstance): void {
  const spill = pr.def.spill;
  if (!spill || !w.room.props.includes(pr)) return;
  w.room.props = w.room.props.filter((o) => o !== pr);
  const puddle: Puddle = { x: pr.x, y: pr.y - 4, rx: spill.rx, ry: spill.ry };
  (w.room.puddles ??= []).push(puddle);
  w.events.push({ type: 'spill', x: pr.x, y: pr.y, puddle });
}

/** Grip of the toaster's feet on a puddle (a share of the usual): it takes long to turn and to stop. */
export const PUDDLE_GRIP = 0.14;
/** Most puddles that dry at once on the floor: one more, and the oldest goes. */
const MAX_WET = 6;
/** A drying puddle shrinks in steps over its last seconds: how long, and to what share of its size each. */
const DRY_TIME = 1.5;
const DRY_STEPS = [0.8, 0.6, 0.4] as const;

/** Whether (x, y) is on the water of any puddle. */
export const onWater = (w: World, x: number, y: number): boolean => (w.room.puddles ?? []).some((p) => inPuddle(w.room, p, x, y));

/** Leaves a puddle that dries after `life` s (the Fuente's, M14 (j5)). */
export function wetFloor(w: World, x: number, y: number, wet: { rx: number; ry: number; life: number }): void {
  const ps = (w.room.puddles ??= []);
  ps.push({ x, y, rx: wet.rx, ry: wet.ry, dry: { left: wet.life, rx: wet.rx, ry: wet.ry } });
  if (ps.filter((p) => p.dry).length > MAX_WET) ps.splice(ps.findIndex((p) => p.dry), 1);
}

/** Puddles that dry: smaller and smaller at the end, then gone. Each step is a new puddle, so the drawing notices. */
function dryPuddles(w: World): void {
  if (!w.room.puddles?.some((p) => p.dry)) return;
  w.room.puddles = w.room.puddles.flatMap((p) => {
    const d = p.dry;
    if (!d) return [p];
    d.left -= DT;
    if (d.left <= 0) return [];
    if (d.left >= DRY_TIME) return [p];
    const k = DRY_STEPS[Math.min(DRY_STEPS.length - 1, Math.floor((1 - d.left / DRY_TIME) * DRY_STEPS.length))]!;
    return p.rx === d.rx * k ? [p] : [{ ...p, rx: d.rx * k, ry: d.ry * k }];
  });
}

/**
 * The puddles a zap from (cx, cy) with `radius` gets into (M14b (h11a3)): those it reaches, and
 * those touching a puddle it got into (water carries it on). Their indices in room.puddles.
 */
export function wetPuddles(w: World, cx: number, cy: number, radius: number): number[] {
  const ps = w.room.puddles ?? [];
  const lit = new Set<number>();
  const queue: number[] = [];
  // Reached: the nearest point of its ellipse (sampled round the edge, or its middle) within reach.
  const reaches = (p: Puddle): boolean => {
    if (Math.hypot(p.x - cx, p.y - cy) <= radius) return true;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.hypot(p.x + Math.cos(a) * p.rx - cx, p.y + Math.sin(a) * p.ry - cy) <= radius) return true;
    }
    return false;
  };
  ps.forEach((p, i) => {
    if (reaches(p)) {
      lit.add(i);
      queue.push(i);
    }
  });
  // Two puddles touch when their ellipses overlap (along the line between their middles).
  const touch = (a: Puddle, b: Puddle): boolean => {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / d;
    const uy = (b.y - a.y) / d;
    const ra = 1 / Math.hypot(ux / a.rx, uy / a.ry);
    const rb = 1 / Math.hypot(ux / b.rx, uy / b.ry);
    return d <= ra + rb;
  };
  for (let qi = 0; qi < queue.length; qi++) {
    const a = ps[queue[qi]!]!;
    ps.forEach((b, j) => {
      if (!lit.has(j) && touch(a, b)) {
        lit.add(j);
        queue.push(j);
      }
    });
  }
  return [...lit].sort((a, b) => a - b);
}

/** A prop that breaks into nothing (PropDef.crumble): gone, shot to bits or its time up. */
export function crumbleProp(w: World, pr: PropInstance, shot: boolean): void {
  w.room.props = w.room.props.filter((o) => o !== pr);
  w.events.push({ type: 'propCrumble', x: pr.x, y: pr.y, prop: pr.def.id, shot });
}

function lightProp(w: World, pr: PropInstance, fuse: number): void {
  if (pr.fuse !== undefined) return;
  pr.fuse = fuse;
  w.events.push({ type: 'propLit', x: pr.x, y: pr.y, fuse });
}

/** Lit props burn down their fuse and blow up (M9b 13a). */
function updateProps(w: World): void {
  for (const pr of w.room.props.slice()) {
    // Temporary props (the Nube's folders) go when their time is up.
    if (pr.life !== undefined && (pr.life -= DT) <= 0) {
      crumbleProp(w, pr, false);
      continue;
    }
    if (pr.def.zap && pr.fuse === undefined) updateZap(w, pr, pr.def.zap);
    if (pr.fall) updateFall(w, pr);
    if (pr.fuse === undefined) continue;
    pr.fuse -= DT;
    if (pr.fuse <= 0) blowUp(w, pr);
  }
}

/** Where a zapping prop's current comes from: the middle of its box. */
export function zapCentre(pr: PropInstance): { x: number; y: number } {
  return { x: pr.x, y: pr.y + pr.def.box.y + pr.def.box.h / 2 };
}

/**
 * Seconds into its cycle a zapping prop starts at: its own, from where it stands (so two in a room
 * do not go off together), and never less than a second before its first warning.
 */
export function zapPhase(pr: PropInstance, zap: NonNullable<PropDef['zap']>): number {
  const spread = Math.max(0, zap.every - zap.warn - 1);
  return (((Math.round(pr.x) * 13 + Math.round(pr.y) * 7) % 97) / 97) * spread;
}

/**
 * The Regleta Sobrecargada (M14b (h11a1)): while the room has a fight it counts its cycle,
 * crackles `warn` s before the end and zaps everything within reach. With the room calm (cleared,
 * or the run over) it rests, and a warning that was under way is called off.
 */
function updateZap(w: World, pr: PropInstance, zap: NonNullable<PropDef['zap']>): void {
  pr.zapT ??= zapPhase(pr, zap);
  if (!w.doorsShut || w.over) {
    if (pr.zapT > zap.every - zap.warn) pr.zapT = 0;
    return;
  }
  const before = pr.zapT;
  pr.zapT += DT;
  const c = zapCentre(pr);
  if (before < zap.every - zap.warn && pr.zapT >= zap.every - zap.warn) {
    w.events.push({ type: 'zapWarn', x: pr.x, y: pr.y, cx: c.x, cy: c.y, radius: zap.radius, warn: zap.warn });
  }
  if (pr.zapT < zap.every) return;
  pr.zapT -= zap.every;
  // M14b (h11a3): water carries it: whatever has its feet in a puddle the zap gets into is zapped too.
  const wet = wetPuddles(w, c.x, c.y, zap.radius).map((i) => w.room.puddles![i]!);
  const inWet = (x: number, y: number): boolean => wet.some((p) => inPuddle(w.room, p, x, y));
  const reach = (x: number, y: number, fx: number, fy: number, extra = 0): boolean => Math.hypot(x - c.x, y - c.y) <= zap.radius + extra || inWet(fx, fy);
  const targets: Array<{ x: number; y: number }> = [];
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar') continue;
    const hb = dummyHurtBox(en);
    const hx = hb.x + hb.w / 2;
    const hy = hb.y + hb.h / 2;
    // Flying things (the moth) are off the floor: the water does not reach them.
    if (!reach(hx, hy, en.x, en.def.brain.kind === 'moth' ? -1e6 : en.y, Math.min(hb.w, hb.h) / 2)) continue;
    en.damageTaken = Math.min(en.def.hp, en.damageTaken + zap.damage * takenScale(en));
    en.hitT = 0.12;
    targets.push({ x: hx, y: hy });
  }
  for (const d of w.dummies) {
    const hb = dummyHurtBox(d);
    const hx = hb.x + hb.w / 2;
    const hy = hb.y + hb.h / 2;
    if (!reach(hx, hy, d.x, d.y, Math.min(hb.w, hb.h) / 2)) continue;
    d.hitT = 0.12;
    d.damageTaken += zap.damage;
    targets.push({ x: hx, y: hy });
  }
  const p = w.player;
  let player = false;
  // Rolling, the toaster is off the floor: the current does not reach it.
  if (!isRolling(p) && reach(p.x, p.y - PLAYER_HURT_Y, p.x, p.y, PLAYER_HURT_RADIUS)) {
    const d = normalize(p.x - c.x, p.y - PLAYER_HURT_Y - c.y);
    player = hurtPlayer(w, zap.hurt, -1, d.x, d.y, { by: 'regleta', how: 'contact' });
    if (player) targets.push({ x: p.x, y: p.y - PLAYER_HURT_Y });
  }
  w.events.push({ type: 'zap', x: pr.x, y: pr.y, cx: c.x, cy: c.y, radius: zap.radius, targets, player, puddles: wet });
}

/**
 * A prop blows up: it is gone, every enemy (and dummy) within the blast takes its damage, the
 * toaster gets hurt if it is too close, and the props that can blow up nearby are lit.
 */
function blowUp(w: World, pr: PropInstance): void {
  const blast = pr.def.blast!;
  w.room.props = w.room.props.filter((o) => o !== pr);
  const cx = pr.x;
  const cy = pr.y + pr.def.box.y + pr.def.box.h / 2;
  const near = (x: number, y: number, extra = 0): boolean => Math.hypot(x - cx, y - cy) <= blast.radius + extra;
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar') continue;
    const hb = dummyHurtBox(en);
    if (!near(hb.x + hb.w / 2, hb.y + hb.h / 2, Math.min(hb.w, hb.h) / 2)) continue;
    en.damageTaken = Math.min(en.def.hp, en.damageTaken + blast.damage * takenScale(en));
    en.hitT = 0.12;
  }
  for (const d of w.dummies) {
    const hb = dummyHurtBox(d);
    if (!near(hb.x + hb.w / 2, hb.y + hb.h / 2, Math.min(hb.w, hb.h) / 2)) continue;
    d.hitT = 0.12;
    d.damageTaken += blast.damage;
  }
  const p = w.player;
  if (near(p.x, p.y - PLAYER_HURT_Y, PLAYER_HURT_RADIUS)) {
    const d = normalize(p.x - cx, p.y - PLAYER_HURT_Y - cy);
    hurtPlayer(w, blast.hurt, -1, d.x, d.y, { by: pr.def.id === 'barril' ? 'bidon' : pr.def.id, how: 'contact' });
  }
  for (const o of w.room.props) if (o.def.hp && o.def.blast && near(o.x, o.y + o.def.box.y + o.def.box.h / 2)) lightProp(w, o, CHAIN_FUSE);
  // Water jugs next to it burst (M14b (h11a3)).
  for (const o of w.room.props.slice()) if (o.def.spill && near(o.x, o.y + o.def.box.y + o.def.box.h / 2)) spillProp(w, o);
  // Tables next to it (standing or tipped) are blown to bits.
  for (const o of w.room.props.slice()) if (o.def.tip && near(o.x, o.y + o.def.box.y + o.def.box.h / 2)) breakTable(w, o);
  // Shelves next to it go over, away from it (M14b (h11a2)).
  for (const o of w.room.props) if (o.def.topple && !o.fall && near(o.x, o.y + o.def.box.y + o.def.box.h / 2)) startFall(w, o, o.x - cx, o.y - 8 - cy);
  w.events.push({ type: 'blast', x: cx, y: cy, radius: blast.radius, prop: pr.def.id, floorY: pr.y });
}

/**
 * Bounces a bullet off what it just flew into: back to where it was, and its speed flipped on
 * the axis that was blocked (both, into a corner).
 */
function bounceBullet(w: World, b: Bullet, h = DT / 2): void {
  const px = b.x - b.vx * h;
  const py = b.y - b.vy * h;
  const blockedX = stopsBullet(w, b.x, py + b.h, b.vx, b.vy);
  const blockedY = stopsBullet(w, px, b.y + b.h, b.vx, b.vy);
  const flipX = blockedX || !blockedY;
  const flipY = blockedY || !blockedX;
  if (flipX) b.vx = -b.vx;
  if (flipY) b.vy = -b.vy;
  b.x = px;
  b.y = py;
  // A weaving bullet (Cable de Teléfono Rizado) mirrors the line it weaves along, not its sway.
  if (b.wave) {
    let dx = Math.cos(b.dir);
    let dy = Math.sin(b.dir);
    if (flipX) dx = -dx;
    if (flipY) dy = -dy;
    b.dir = Math.atan2(dy, dx);
  } else b.dir = Math.atan2(b.vy, b.vx);
  b.bounce!--;
  if (b.seek) b.seekFrom = b.age;
}

/** A bullet that pierces goes on through what it just hit (once per target), while it has pierce left. */
function pierces(b: Bullet, target: number): boolean {
  if (!b.pierce || b.pierce <= 0) return false;
  b.pierce--;
  (b.hits ??= []).push(target);
  if (b.seek) b.seekFrom = b.age;
  return true;
}

/** Starts firing a pattern from (x, y). `aim` is the angle towards the target. */
export function firePattern(w: World, def: PatternDef, x: number, y: number, aim: number, opts: FireOptions = {}): Emitter {
  const telegraph = Math.max(0, opts.telegraph ?? 0);
  const shots = expandPattern(def, aim, w.rng);
  // Enemy bullets fly faster on the higher floors (FLOOR_BULLET_SPEED).
  const fast = (opts.owner ?? 'enemy') === 'enemy' ? bulletSpeedOf(w.level) : 1;
  if (fast !== 1) {
    for (const s of shots) {
      s.speed *= fast;
      if (s.maxSpeed) s.maxSpeed *= fast;
    }
  }
  const e: Emitter = {
    x,
    y,
    t: -telegraph,
    next: 0,
    shots,
    owner: opts.owner ?? 'enemy',
    telegraph,
    height: opts.height ?? 0,
    aim,
    aimed: isAimed(def),
    color: shots[0]?.color ?? 'red',
  };
  if (opts.source !== undefined) e.source = opts.source;
  if (opts.by !== undefined) e.by = opts.by;
  if (opts.mark) e.mark = opts.mark;
  if (opts.stamp) e.stamp = opts.stamp;
  if (opts.lane !== undefined) e.lane = opts.lane;
  // A sweep shows where its arms start while it warns.
  if (def.kind === 'spiral' && def.preview) e.arms = shots.filter((s) => s.delay === 0).map((s) => s.angle);
  w.emitters.push(e);
  if (telegraph > 0) {
    const ev: SimEvent = { type: 'telegraph', x, y, time: telegraph, aim, aimed: e.aimed, color: e.color };
    if (e.source !== undefined) ev.source = e.source;
    w.events.push(ev);
  }
  return e;
}

/** How far into its warning an emitter is: 0 just started, 1 about to fire; -1 if it is not warning. */
export function telegraphProgress(e: Emitter): number {
  if (e.telegraph <= 0 || e.t >= 0) return -1;
  return 1 + e.t / e.telegraph;
}

/** The strongest warning coming from `source` right now (see telegraphProgress), or -1. */
export function sourceTelegraph(w: World, source: number): number {
  let best = -1;
  for (const e of w.emitters) if (e.source === source) best = Math.max(best, telegraphProgress(e));
  // (A boss syncing is not about to attack yet: its bar is the warning, drawn on its own.)
  for (const en of w.enemies) if (en.id === source && warnsByItself(en) && en.syncFrom === undefined) best = Math.max(best, Math.min(1, en.t / en.until));
  return best;
}

/** Something about to attack, for the renderer: where, how far into the warning, which way. */
export interface Warning {
  x: number;
  y: number;
  k: number;
  aim: number;
  aimed: boolean;
  color: BulletColor;
  /** Bullets will come out of (x, y): draw the closing ring. A charge has no ring but a long path. */
  bullets: boolean;
  source?: number;
  /** Length of the aimed line, when it reaches a point (a webcam's line of sight to the player). */
  reach?: number;
  /** A camera flash charging on the floor instead of the closing ring (Emitter.mark); or the square shadow of a stamp coming down (`size`). */
  mark?: 'flash' | 'stamp' | 'rain';
  size?: { w: number; h: number };
  /** A photocopier scanning this enemy: the line is the green of its light, and the enemy glows. */
  scan?: number;
  /** A sweep's arms (Emitter.arms): long dotted lines from (x, y) in these directions. */
  arms?: number[];
}

export function activeWarnings(w: World): Warning[] {
  const out: Warning[] = [];
  for (const e of w.emitters) {
    const k = telegraphProgress(e);
    if (k < 0) continue;
    const wn: Warning = { x: e.x, y: e.y, k, aim: e.aim, aimed: e.aimed, color: e.color, bullets: true };
    if (e.source !== undefined) wn.source = e.source;
    if (e.mark) wn.mark = e.mark;
    if (e.arms) wn.arms = e.arms;
    if (e.stamp) {
      wn.y += STAMP_LIFT;
      wn.size = { w: e.stamp.w, h: e.stamp.h };
    }
    if (e.lane !== undefined) wn.size = { w: RAIN_LANE_W, h: e.lane };
    out.push(wn);
  }
  for (const en of w.enemies) {
    if (!warnsByItself(en)) continue;
    const b = en.def.brain;
    if (b.kind === 'boss') {
      const a = b.phases[en.bossPhase ?? 0]?.attacks[en.attack ?? 0];
      // The voice menu warns with its zones on the floor (Enemy.menu), drawn on their own; the
      // Nube's sync bar is drawn over it (the bar is the warning).
      if (a?.kind === 'menu' || a?.kind === 'sync') continue;
      const at = a ? bossWarnSpot(en, b, a) : { x: en.x + b.muzzle.x * en.facing, y: en.y - b.muzzle.y };
      const k = Math.min(1, en.t / en.until);
      const color = a?.kind === 'spit' || a?.kind === 'runway' ? 'red' : a?.kind === 'frost' && a.sticker ? 'sticker' : 'ice';
      out.push({ x: at.x, y: at.y, k, aim: 0, aimed: false, color, bullets: true, source: en.id });
      // The catwalk: its whole lane, from where it turns onto it to the far end.
      if (a?.kind === 'runway' && en.runTo && en.runVia) {
        const v = en.runVia;
        out.push({ x: v.x, y: v.y, k, aim: Math.atan2(en.runTo.y - v.y, en.runTo.x - v.x), aimed: true, color: 'red', bullets: false, reach: Math.hypot(en.runTo.x - v.x, en.runTo.y - v.y) });
      }
      continue;
    }
    if (b.kind === 'watcher') {
      // Recording: the flash will come from the lens, and its line of sight follows the player.
      const lx = en.x;
      const ly = en.y - b.muzzleY;
      const reach = Math.max(0, Math.hypot(w.player.x - lx, w.player.y - HAND_HEIGHT - ly) - 8);
      out.push({ x: lx, y: ly, k: Math.min(1, en.t / en.until), aim: Math.atan2(w.player.y - HAND_HEIGHT - ly, w.player.x - lx), aimed: true, color: 'red', bullets: true, source: en.id, reach });
      continue;
    }
    if (b.kind === 'copier') {
      // Scanning: a green line from the glass to whoever it is copying (or aimed at the player, to print).
      const lx = en.x;
      const ly = en.y - b.muzzleY - 14;
      const k = Math.min(1, en.t / en.until);
      const tgt = w.enemies.find((o) => o.id === en.copyTarget && !isDead(o));
      if (tgt) {
        const ty = tgt.y - Math.max(6, -tgt.def.hurt.y / 2) - enemyAltitude(tgt);
        const reach = Math.max(0, Math.hypot(tgt.x - lx, ty - ly) - 8);
        out.push({ x: lx, y: ly, k, aim: Math.atan2(ty - ly, tgt.x - lx), aimed: true, color: 'red', bullets: false, source: en.id, reach, scan: tgt.id });
      } else {
        out.push({ x: en.x, y: en.y - b.muzzleY, k, aim: Math.atan2(w.player.y - HAND_HEIGHT - (en.y - b.muzzleY), w.player.x - en.x), aimed: true, color: 'red', bullets: true, source: en.id });
      }
      continue;
    }
    if (b.kind === 'blower') {
      // Frost coming along the air: the ring closes on its vent, the line shows where it blows.
      out.push({ x: en.x + en.dirX * 10, y: en.y - b.muzzleY, k: Math.min(1, en.t / en.until), aim: Math.atan2(en.dirY, en.dirX), aimed: true, color: 'ice', bullets: true, source: en.id });
      continue;
    }
    if (b.kind === 'stamper' && en.dest) {
      // Up in the air: a square shadow on the floor where it will stamp.
      out.push({ x: en.dest.x, y: en.dest.y, k: Math.min(1, en.t / en.until), aim: 0, aimed: false, color: 'red', bullets: false, source: en.id, mark: 'stamp', size: { w: b.ink.w, h: b.ink.h } });
      continue;
    }
    if (b.kind === 'listener') {
      // Full: the ring closes on its mesh, where the waves will come from.
      out.push({ x: en.x, y: en.y - b.muzzleY, k: Math.min(1, en.t / en.until), aim: 0, aimed: false, color: 'cyan', bullets: true, source: en.id });
      continue;
    }
    if (b.kind === 'lobber') {
      // The lid comes up: the pieces will fly out of the top of the bucket.
      out.push({ x: en.x, y: en.y - b.muzzleY, k: Math.min(1, en.t / en.until), aim: 0, aimed: false, color: 'red', bullets: true, source: en.id });
      continue;
    }
    if (b.kind === 'lagger' && en.dest) {
      // Where the frozen mouse will appear and click: a ring closing in on that spot.
      out.push({ x: en.dest.x, y: en.dest.y - b.muzzleY, k: Math.min(1, en.t / en.until), aim: 0, aimed: false, color: 'red', bullets: true, source: en.id });
      continue;
    }
    out.push({ x: en.x, y: en.y - 2 - enemyAltitude(en), k: Math.min(1, en.t / en.until), aim: Math.atan2(en.dirY, en.dirX), aimed: true, color: 'red', bullets: false, source: en.id });
  }
  return out;
}

export const ENEMY_BULLET_LIFE = 6;
/** 3.5 since the human's note of 2026-10-30 (it was 2.5): bigger bullets, harder to dodge. */
export const ENEMY_BULLET_RADIUS = 3.5;

function updateEmitters(w: World): void {
  const keep: Emitter[] = [];
  for (const e of w.emitters) {
    if (e.follow) {
      const f = e.follow;
      const en = w.enemies.find((o) => o.id === f.id && o.state !== 'dying');
      if (en) {
        e.x = en.x + f.dx;
        e.y = en.y + f.dy;
      }
    }
    if (e.stamp && e.next === 0 && e.shots.length > 0 && e.shots[0]!.delay <= e.t + 1e-9) stampDown(w, e, e.stamp);
    while (e.next < e.shots.length && e.shots[e.next]!.delay <= e.t + 1e-9) {
      const s = e.shots[e.next++]!;
      const b: Bullet = {
        id: w.nextId++,
        owner: e.owner,
        x: e.x,
        y: e.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.radius ?? ENEMY_BULLET_RADIUS,
        life: s.life ?? ENEMY_BULLET_LIFE,
        damage: 1,
        knockback: 0,
        color: s.color,
        age: 0,
        dir: s.angle,
        speed: s.speed,
        h: e.height,
      };
      if (s.wave) b.wave = s.wave;
      if (s.accel) b.accel = s.accel;
      if (s.maxSpeed) b.maxSpeed = s.maxSpeed;
      if (s.homing) b.homing = s.homing;
      if (s.pause) b.pause = s.pause;
      if (s.pause?.note) b.note = { x: w.player.x, y: w.player.y };
      if (s.shootable) b.shootable = true;
      if (s.bounce) b.bounce = s.bounce;
      if (s.curl) b.curl = (s.curl * Math.PI) / 180;
      if (s.ebb) b.ebb = { speed: s.speed, at: s.ebb };
      if (e.by) b.by = e.by;
      if (e.source !== undefined && e.owner === 'enemy') b.from = e.source;
      w.bullets.push(b);
    }
    e.t += DT;
    if (e.next < e.shots.length) keep.push(e);
  }
  w.emitters = keep;
}

/**
 * «Reestructuración» (BossPhase.restructure): every prop `id` of the room is given a new place in
 * its own quarter of the room (the quarter its middle is in now), snapped to the tiles like the
 * props of the templates, at least two tiles from where it was and with a tile of clear floor all
 * round it (walls, other props and the places already given to the rest), so no way through is
 * ever shut and nobody is ever walled in. A prop with nowhere new to go stays. Each one is marked
 * for `warn` s and then slides there in `time` s (updateSlides). Returns how many will move.
 */
export function restructureRoom(w: World, id: string, warn: number, time: number): number {
  const room = w.room;
  const parts = room.props.filter((pr) => pr.def.id === id && !pr.slide);
  const others = room.props.filter((pr) => pr.def.id !== id);
  const taken: Rect[] = [];
  const midX = room.w / 2;
  const midY = room.h / 2;
  let moved = 0;
  for (const pr of parts) {
    const def = pr.def;
    const left = pr.box.x + pr.box.w / 2 < midX;
    const top = pr.box.y + pr.box.h / 2 < midY;
    const spots: Array<{ x: number; y: number }> = [];
    for (let r = 2; r < room.rows - 1; r++) {
      for (let c = 1; c < room.cols - 1; c++) {
        const x = c * TILE + TILE / 2;
        const y = (r + 1) * TILE - 2;
        const box = { x: x + def.box.x, y: y + def.box.y, w: def.box.w, h: def.box.h };
        if (box.x + box.w / 2 < midX !== left || box.y + box.h / 2 < midY !== top) continue;
        // Its own quarter only, never across the middle: the corridors through the middle stay open.
        if (left ? box.x + box.w > midX - TILE : box.x < midX + TILE) continue;
        if (Math.abs(x - pr.x) + Math.abs(y - pr.y) < TILE * 2) continue;
        const pad = { x: box.x - TILE, y: box.y - TILE, w: box.w + TILE * 2, h: box.h + TILE * 2 };
        const walls: Rect[] = [];
        wallRectsNear(room, pad, walls);
        if (walls.some((b) => overlaps(b, pad))) continue;
        if (others.some((o) => overlaps(o.box, pad)) || taken.some((b) => overlaps(b, pad))) continue;
        // Not on a door's way in (the doors open again when the boss falls).
        if (room.doors.some((d) => overlaps({ x: d.x - TILE, y: d.y - TILE, w: d.w + TILE * 2, h: d.h + TILE * 2 }, pad))) continue;
        spots.push({ x, y });
      }
    }
    // The others' current places count too, so two never cross each other's way (each one stays in its quarter).
    if (spots.length === 0) {
      taken.push(pr.box);
      continue;
    }
    const to = w.rng.pick(spots);
    taken.push({ x: to.x + def.box.x, y: to.y + def.box.y, w: def.box.w, h: def.box.h });
    pr.slide = { fromX: pr.x, fromY: pr.y, toX: to.x, toY: to.y, t: 0, warn, time };
    moved++;
  }
  if (moved) w.events.push({ type: 'restructure', count: moved });
  return moved;
}

/**
 * Props on the move (PropInstance.slide): marked for a while, then sliding to their new place,
 * eased in and out. Whatever is in the way is pushed out of it (the toaster, enemies, things lying
 * on the floor), never crushed: out the nearest side, or to the nearest clear spot.
 */
function updateSlides(w: World): void {
  for (const pr of w.room.props) {
    const s = pr.slide;
    if (!s) continue;
    s.t += DT;
    if (s.t < s.warn) continue;
    const k0 = Math.min(1, (s.t - s.warn) / s.time);
    const k = k0 * k0 * (3 - 2 * k0);
    const nx = s.fromX + (s.toX - s.fromX) * k;
    const ny = s.fromY + (s.toY - s.fromY) * k;
    const dx = nx - pr.x;
    const dy = ny - pr.y;
    pr.x = nx;
    pr.y = ny;
    pr.box = { x: pr.box.x + dx, y: pr.box.y + dy, w: pr.box.w, h: pr.box.h };
    shove(w, pr.box);
    if (k0 >= 1) {
      // Exactly on its tile at the end (no drift from the sums).
      pr.x = s.toX;
      pr.y = s.toY;
      pr.box = { x: s.toX + pr.def.box.x, y: s.toY + pr.def.box.y, w: pr.def.box.w, h: pr.def.box.h };
      delete pr.slide;
      w.events.push({ type: 'slid', x: pr.x, y: pr.y });
    }
  }
}

/** Pushes out of `box` whoever stands in it (see updateSlides). */
function shove(w: World, box: Rect): void {
  const out = (x: number, y: number, r: number): { x: number; y: number } => {
    const feet = playerFeetBox({ x, y }, r);
    // The side it is least inside of.
    const options = [
      { x: box.x - r - 0.5, y, d: feet.x + feet.w - box.x },
      { x: box.x + box.w + r + 0.5, y, d: box.x + box.w - feet.x },
      { x, y: box.y - 1.5, d: feet.y + feet.h - box.y },
      { x, y: box.y + box.h + 3.5, d: box.y + box.h - feet.y },
    ].sort((a, b) => a.d - b.d);
    for (const o of options) if (isClear(w, o.x, o.y, r)) return o;
    return freeSpot(w, options[0]!.x, options[0]!.y, r);
  };
  const p = w.player;
  if (overlaps(playerFeetBox(p, p.def.footRadius), box)) {
    const to = out(p.x, p.y, p.def.footRadius);
    p.x = to.x;
    p.y = to.y;
  }
  for (const en of w.enemies) {
    if (isDead(en) || en.def.brain.kind === 'moth') continue;
    if (!overlaps(playerFeetBox(en, en.def.footRadius), box)) continue;
    const to = out(en.x, en.y, en.def.footRadius);
    en.x = to.x;
    en.y = to.y;
  }
  for (const k of w.pickups) {
    if (!pointInRect(k.x, k.y, box)) continue;
    const to = out(k.x, k.y, PICKUP_RADIUS);
    k.x = to.x;
    k.y = to.y;
  }
}

/** How far above the floor a stamp's ink splashes out (px): its emitter is this much over the square's centre. */
export const STAMP_LIFT = 2;
/** Width of the lane a column of the Nube's rain marks while it warns (BossRainAttack), px. */
export const RAIN_LANE_W = 14;

/** A stamp of an emitter (Emitter.stamp) comes down: the square of ink, and whoever is under it. */
function stampDown(w: World, e: Emitter, st: NonNullable<Emitter['stamp']>): void {
  const x = e.x;
  const y = e.y + STAMP_LIFT;
  const source = e.source ?? -1;
  stampInk(w, x, y, st, source);
  const p = w.player;
  const under = Math.abs(p.x - x) <= st.w / 2 && Math.abs(p.y - y) <= st.h / 2;
  let hit = false;
  if (under && !w.over) {
    const d = normalize(p.x - x, p.y - y);
    hit = hurtPlayer(w, st.damage, source, d.x, d.y, { by: e.by ?? 'desconocido', how: 'contact' });
  }
  w.events.push({ type: 'stamp', x, y, w: st.w, h: st.h, hit, source });
}

function updateDummies(w: World): void {
  for (const d of w.dummies) {
    d.hitT = Math.max(0, d.hitT - DT);
    peelLabels(d);
    // Damped spring back to upright.
    d.leanV += -d.lean * 140 * DT;
    d.leanV *= Math.pow(0.02, DT);
    d.lean += d.leanV * DT;
    d.lean = Math.max(-0.5, Math.min(0.5, d.lean));
  }
}

/** Throws a ball of frost (see Frost) from (x, y) at `h` px above the floor, to land at (tx, ty). */
export interface FrostOptions {
  r: number;
  life: number;
  slow: number;
  flight: number;
  shatter?: string;
  product?: number;
  /** With `product`: the sprite it is drawn with instead of an expired product (Frost.look). */
  look?: string;
  /** A splash of water: the puddle it leaves where it lands (Frost.puddle). */
  puddle?: { rx: number; ry: number; life: number };
  /** A label stuck on the floor instead of frost (Frost.sticker). */
  sticker?: string;
  brick?: number;
  damage?: number;
  source: number;
  by: string;
}

export function throwFrost(w: World, x: number, y: number, h: number, tx: number, ty: number, opts: FrostOptions): Frost {
  const f: Frost = { id: w.nextId++, x: tx, y: ty, r: opts.r, t: -opts.flight, life: opts.life, slow: opts.slow, fromX: x, fromY: y, fromH: h, flight: opts.flight, source: opts.source, by: opts.by };
  if (opts.shatter) f.shatter = opts.shatter;
  if (opts.product !== undefined) f.product = opts.product;
  if (opts.look) f.look = opts.look;
  if (opts.puddle) f.puddle = opts.puddle;
  if (opts.sticker) f.sticker = opts.sticker;
  if (opts.brick !== undefined) {
    f.brick = opts.brick;
    f.damage = opts.damage ?? 1;
  }
  w.frost.push(f);
  w.events.push({ type: 'frostThrow', x, y: y - h, tx, ty, flight: opts.flight, source: opts.source });
  return f;
}

/**
 * A patch of frost left on the floor at once, never thrown (the Nevera's trail, BossBrain.glide):
 * no flight, no landing.
 */
export function layFrost(w: World, x: number, y: number, r: number, life: number, slow: number, source: number, by: string): Frost {
  const f: Frost = { id: w.nextId++, x, y, r, t: 0, life, slow, fromX: x, fromY: y, fromH: 0, flight: 0, trail: true, source, by };
  w.frost.push(f);
  // Too long a trail: its oldest patch melts.
  if (w.frost.filter((o) => o.trail).length > MAX_TRAIL) w.frost.splice(w.frost.findIndex((o) => o.trail), 1);
  return f;
}

/** Whether (x, y) is inside a landed frost patch. */
export function inFrost(f: Frost, x: number, y: number): boolean {
  if (f.t < 0 || f.brick !== undefined) return false;
  const dx = (x - f.x) / f.r;
  const dy = (y - f.y) / (f.r * FROST_FLAT);
  return dx * dx + dy * dy <= 1;
}

/** How fast the player can walk at (x, y): 1 normally, less on frost (the strongest patch counts). */
export function frostSlow(w: World, x: number, y: number): number {
  let k = 1;
  for (const f of w.frost) if (inFrost(f, x, y)) k = Math.min(k, f.slow);
  return k;
}

function updateFrost(w: World): void {
  const keep: Frost[] = [];
  for (const f of w.frost) {
    const was = f.t;
    f.t += DT;
    if (was < 0 && f.t >= 0) {
      if (f.puddle) wetFloor(w, f.x, f.y, f.puddle);
      w.events.push(
        f.product !== undefined
          ? f.look
            ? { type: 'frostLand', x: f.x, y: f.y, r: f.r, product: f.product, look: f.look }
            : { type: 'frostLand', x: f.x, y: f.y, r: f.r, product: f.product }
          : f.brick !== undefined
            ? { type: 'frostLand', x: f.x, y: f.y, r: f.r, brick: f.brick }
            : f.sticker
              ? { type: 'frostLand', x: f.x, y: f.y, r: f.r, sticker: f.sticker }
              : { type: 'frostLand', x: f.x, y: f.y, r: f.r },
      );
      // It shatters into splinters, unless whoever threw it is gone already.
      const def = f.shatter ? PATTERNS[f.shatter] : undefined;
      if (def && !w.over && w.enemies.some((en) => en.id === f.source)) {
        firePattern(w, def, f.x, f.y - 3, Math.atan2(w.player.y - f.y, w.player.x - f.x), { by: f.by, height: 3 });
      }
    }
    if (f.t < f.life && !f.swept) keep.push(f);
  }
  // Too much frost: the oldest patches on the floor melt first (and the oldest pieces are tidied away).
  const landed = (brick: boolean) => (f: Frost): boolean => f.t >= 0 && !f.trail && (f.brick !== undefined) === brick;
  const trail = (f: Frost): boolean => !!f.trail;
  while (keep.filter(landed(false)).length > MAX_FROST) keep.splice(keep.findIndex(landed(false)), 1);
  while (keep.filter(trail).length > MAX_TRAIL) keep.splice(keep.findIndex(trail), 1);
  while (keep.filter(landed(true)).length > MAX_BRICKS) keep.splice(keep.findIndex(landed(true)), 1);
  w.frost = keep;
  stepOnBricks(w);
}

const onBrick = (f: Frost, x: number, y: number): boolean => Math.hypot(x - f.x, (y - f.y) / FROST_FLAT) <= BRICK_RADIUS + 2;

/** The building piece under the player's feet that would hurt, if any (landed, armed and not swept). */
export function brickUnder(w: World, x: number, y: number): Frost | undefined {
  return w.frost.find((f) => f.brick !== undefined && f.t >= 0 && f.armed && !f.swept && onBrick(f, x, y));
}

/**
 * Walking onto a building piece hurts (like stepping on one barefoot) and uses it up; rolling over
 * it does nothing. Only while the player can be hurt: during the blink it is not used up either.
 */
function stepOnBricks(w: World): void {
  const p = w.player;
  // Landing on the toaster's feet is not stepping on it: it arms once they are off it.
  for (const f of w.frost) if (f.brick !== undefined && f.t >= 0 && !f.armed && !onBrick(f, p.x, p.y)) f.armed = true;
  if (isRolling(p) || !canBeHurt(w)) return;
  const f = brickUnder(w, p.x, p.y);
  if (!f) return;
  f.swept = true;
  w.frost = w.frost.filter((o) => o !== f);
  w.events.push({ type: 'brickStep', x: f.x, y: f.y, brick: f.brick! });
  const d = normalize(p.vx, p.vy);
  hurtPlayer(w, f.damage ?? 1, f.source, -d.x, -d.y, { by: f.by, how: 'contact' });
}

/** A player bullet passing over building pieces on the floor sweeps them away (it flies on). */
function sweepBricks(w: World, x: number, floorY: number, r: number, angle: number): void {
  for (const f of w.frost) {
    if (f.brick === undefined || f.t < 0 || f.swept) continue;
    if (Math.hypot(x - f.x, (floorY - f.y) / FROST_FLAT) > BRICK_RADIUS + r) continue;
    f.swept = true;
    w.events.push({ type: 'brickSwept', x: f.x, y: f.y, brick: f.brick, angle });
  }
}

/** Rolling (its i-frames) and the blink after a hit protect the player. */
export const canBeHurt = (w: World): boolean => !w.over && !w.noDamage && w.player.invulnerable <= 0;

/**
 * Takes `damage` life from the player (1 = half a heart) if it can be hurt: blink time, nearby
 * enemy bullets cleared, and the run ends at 0. `dirX, dirY` is the direction of the blow.
 */
export function hurtPlayer(w: World, damage: number, source: number, dirX: number, dirY: number, cause: DownCause = { by: 'desconocido', how: 'contact' }): boolean {
  if (!canBeHurt(w) || damage <= 0) return false;
  const p = w.player;
  // «Era solo la caja»: some hits do nothing at all (but the toaster still gets its breather).
  const shrug = playerPerks(p).shrug;
  if (shrug > 0 && w.rng.chance(shrug)) {
    p.invulnerable = HURT_IFRAMES * playerPerks(p).hurtIframes;
    w.events.push({ type: 'shrug', x: p.x, y: p.y - PLAYER_HURT_Y });
    return true;
  }
  // The surge heart pays first, then the provisional warranty (what they cover is gone for good).
  const bySurge = Math.min(p.surge, damage);
  p.surge -= bySurge;
  const covered = bySurge + Math.min(p.shield, damage - bySurge);
  p.shield -= covered - bySurge;
  const wasFull = p.hp >= p.def.maxHp;
  p.hp = Math.max(0, p.hp - (damage - covered));
  p.invulnerable = HURT_IFRAMES * playerPerks(p).hurtIframes;
  if (wasFull && p.hp < p.def.maxHp && p.hp > 0 && playerPerks(p).fullHpDamage > 1) w.events.push({ type: 'mugLost', x: p.x, y: p.y - PLAYER_HURT_Y });
  const extra = covered > 0 ? { covered, shield: p.shield, ...(bySurge > 0 ? { surge: p.surge } : {}) } : {};
  w.events.push({ type: 'hurt', x: p.x, y: p.y - PLAYER_HURT_Y, damage, hp: p.hp, dirX, dirY, source, ...extra });
  w.hurtSinceIntro = true;
  w.hurtsBy[cause.by] = (w.hurtsBy[cause.by] ?? 0) + 1;
  recordCaller(w, source);
  fileComplaint(w, source);
  // Valoración de Cinco Estrellas: a hit wipes the stars (and this room will not give one).
  p.starsHurt = true;
  if ((p.stars ?? 0) > 0) {
    w.events.push({ type: 'stars', stars: 0, need: playerPerks(p).stars.need, x: p.x, y: p.y - PLAYER_HURT_Y, was: p.stars });
    p.stars = 0;
  }
  // «Experiencia demostrable»: a hit keeps only part of it («no se valora»), and this room gives none.
  p.meritHurt = true;
  const visit = w.floor?.visit;
  const harm = visit ? hurtOnErrand(visit) : null;
  if (visit && harm) w.events.push({ type: 'errand', id: visit.id, step: harm, rooms: visit.rooms, x: p.x, y: p.y - PLAYER_HURT_Y });
  const ab = p.def.ability;
  if (ab?.kind === 'merit' && (p.merit ?? 0) > 0) {
    const was = p.merit!;
    p.merit = Math.floor(was * ab.kept);
    w.events.push({ type: 'merit', level: p.merit, max: ab.max, x: p.x, y: p.y - PLAYER_HURT_Y, was });
  }
  // Mascota Virtual: a hit and it is back to square one (and this room will not feed it).
  p.petHurt = true;
  if ((p.pet ?? 0) > 0) {
    w.events.push({ type: 'pet', level: 0, max: playerPerks(p).pet.max, x: p.x, y: p.y - PLAYER_HURT_Y, was: p.pet });
    p.pet = 0;
  }
  if (bySurge > 0 && p.surge === 0) surgeShock(w);
  // Monedero Electrónico: every blow has its fee.
  const fee = Math.min(p.coupons, playerPerks(p).wallet.fee);
  if (fee > 0) {
    p.coupons -= fee;
    w.events.push({ type: 'walletFee', x: p.x, y: p.y - PLAYER_HURT_Y, paid: fee, left: p.coupons });
  }
  airbag(w);
  const clear = Math.max(HURT_CLEAR_RADIUS, playerPerks(p).airbag.radius);
  const keep: Bullet[] = [];
  for (const b of w.bullets) {
    if (b.owner === 'enemy' && Math.hypot(b.x - p.x, b.y - (p.y - PLAYER_HURT_Y)) < clear) w.events.push({ type: 'bulletFade', x: b.x, y: b.y });
    else keep.push(b);
  }
  w.bullets = keep;
  // Mando con Vibración: the blow shakes a ring of its own bullets out of the toaster.
  const ring = playerPerks(p).hurtRing;
  if (ring > 0 && p.hp > 0) hurtRing(w, ring);
  // A backup: once, instead of going down, the toaster is restored (and the backup is used up).
  const backup = p.hp <= 0 ? p.mods.find((m) => (m.perks?.revive ?? 0) > 0) : undefined;
  if (backup) {
    const at = p.items.lastIndexOf(backup.id);
    if (at >= 0) p.items.splice(at, 1);
    removeModifier(w, backup.id);
    p.hp = Math.min(p.def.maxHp, backup.perks!.revive!);
    p.invulnerable = REVIVE_IFRAMES;
    clearEnemyFire(w);
    w.events.push({ type: 'revive', item: backup.id, x: p.x, y: p.y - PLAYER_HURT_Y, hp: p.hp });
    return true;
  }
  if (p.hp <= 0) {
    w.over = true;
    p.rollT = -1;
    p.weapon.reload = 0;
    w.cause = cause;
    w.events.push({ type: 'down', x: p.x, y: p.y, source, cause });
  }
  return true;
}

/** How much of a hit an enemy takes: a run-down wind-up toy takes its `exposed` times. */
export function takenScale(en: Enemy): number {
  const b = en.def.brain;
  // A boss out of its box (BossPhase.taken); one gone quiet (BossPhase.mute), more.
  if (b.kind === 'boss') {
    const ph = b.phases[en.bossPhase ?? 0];
    return (ph?.taken ?? 1) * (ph?.mute && en.state === 'stun' ? ph.mute.taken : 1);
  }
  return isRunDown(en) && b.kind === 'windup' ? b.exposed : 1;
}

/** Llamada Grabada: what a marked enemy takes from the player's bullets (1 when unmarked). */
export function markScale(en: Enemy): number {
  return (en.markT ?? 0) > 0 ? (en.markMul ?? 1) : 1;
}

/**
 * Ticket de Incidencia: a chasing bullet that hits the enemy it chases while it is marked does the
 * mark once more, and the mark starts again (1 for any other bullet).
 */
export function escalateScale(w: World, b: Bullet, en: Enemy): number {
  if (b.chase !== en.id || (en.markT ?? 0) <= 0 || !playerPerks(w.player).escalate) return 1;
  en.markT = Math.max(en.markT ?? 0, playerPerks(w.player).recorded.time);
  return en.markMul ?? 1;
}

/** Etiquetadora: labels not added to for their time peel off (enemies and dummies, every tick). */
export function peelLabels(t: { tags?: number; tagT?: number }): void {
  if (!t.tagT) return;
  t.tagT = Math.max(0, t.tagT - DT);
  if (t.tagT === 0) delete t.tags;
}

/**
 * Etiquetadora: player bullet `b` has just hurt `target` (an enemy or a dummy) and leaves a label
 * on it. The `need`-th in a row goes off, «Rebajado»: `mul` times the bullet's damage to every
 * enemy and dummy within the radius of the target's middle (the target too), and the labels go.
 */
export function stickLabel(w: World, b: Bullet, target: Enemy | Dummy): void {
  const tag = b.tag!;
  const hb = dummyHurtBox(target);
  const cx = hb.x + hb.w / 2;
  const cy = hb.y + hb.h / 2;
  target.tags = (target.tags ?? 0) + 1;
  target.tagT = tag.time;
  w.events.push({ type: 'tag', target: target.id, count: target.tags, x: b.x, y: b.y });
  if (target.tags < tag.need) return;
  delete target.tags;
  delete target.tagT;
  const blast = b.damage * tag.mul;
  const near = (o: Enemy | Dummy): boolean => {
    const ob = dummyHurtBox(o);
    return Math.hypot(ob.x + ob.w / 2 - cx, ob.y + ob.h / 2 - cy) <= tag.radius + Math.min(ob.w, ob.h) / 2;
  };
  let hit = 0;
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar' || en.state === 'lurk') continue;
    if (en !== target && !near(en)) continue;
    // A shredder takes it whichever way it faces: the label is already stuck on it.
    en.damageTaken = Math.min(en.def.hp, en.damageTaken + blast * takenScale(en) * markScale(en));
    en.hitT = 0.12;
    hit++;
  }
  for (const d of w.dummies) {
    if (d !== target && !near(d)) continue;
    d.hitT = 0.12;
    d.damageTaken += blast;
    hit++;
  }
  w.events.push({ type: 'markdown', target: target.id, x: cx, y: cy, radius: tag.radius, hit });
}

/** Hoja de Reclamaciones: the complaint still open (its enemy is still standing), or nothing. */
function complaintTarget(w: World): { target: number; left: number } | null {
  const c = w.player.complaint;
  if (!c) return null;
  const en = w.enemies.find((o) => o.id === c.target);
  if (!en || isDead(en) || en.state === 'dying' || en.state === 'gone') {
    delete w.player.complaint;
    return null;
  }
  return c;
}

/** The body of the enemy a complaint bullet chases, if it is still standing and not hit by it yet. */
function chaseTarget(w: World, b: Bullet): { x: number; y: number } | null {
  if (b.hits?.includes(b.chase!)) return null;
  const en = w.enemies.find((o) => o.id === b.chase);
  if (!en || isDead(en) || en.state === 'gone') return null;
  const hb = dummyHurtBox(en);
  return { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
}

/** Hoja de Reclamaciones: the enemy `source` has hurt the toaster; the next pulls go after it. */
function fileComplaint(w: World, source: number): void {
  const c = playerPerks(w.player).complaint;
  if (c.shots <= 0 || source < 0) return;
  const en = w.enemies.find((o) => o.id === source);
  if (!en || isDead(en) || en.state === 'dying') return;
  w.player.complaint = { target: en.id, left: c.shots };
  w.events.push({ type: 'complaint', target: en.id, shots: c.shots, x: en.x, y: en.y });
}

/** Llamada Grabada: the enemy `source` (an instance id; -1 for none) has hurt the toaster and is marked. */
function recordCaller(w: World, source: number): void {
  const rec = playerPerks(w.player).recorded;
  if (rec.time <= 0 || source < 0) return;
  const en = w.enemies.find((o) => o.id === source);
  if (!en || isDead(en) || en.state === 'dying') return;
  en.markT = rec.time;
  en.markMul = rec.mul;
  w.events.push({ type: 'recorded', target: en.id, x: en.x, y: en.y, time: rec.time });
}

export const isDead = (en: Enemy): boolean => en.damageTaken >= en.def.hp;

/**
 * Every enemy bullet, pattern about to fire and ball in the air goes (the patches already on the
 * floor stay): a boss changes phase or falls, and the screen is cleared for it.
 */
export function clearEnemyFire(w: World): void {
  const points: Array<{ x: number; y: number; color: BulletColor }> = [];
  for (const b of w.bullets) if (b.owner === 'enemy') points.push({ x: b.x, y: b.y, color: b.color });
  w.bullets = w.bullets.filter((b) => b.owner !== 'enemy');
  w.emitters = [];
  for (const f of w.frost) if (f.t < 0) points.push({ x: f.x, y: f.y, color: f.product !== undefined || f.brick !== undefined ? 'red' : 'ice' });
  w.frost = w.frost.filter((f) => f.t >= 0);
  w.clauses = [];
  w.events.push({ type: 'fireCleared', points });
}

/**
 * Takes apart the enemies with no life left: event, loot, and out of the world. A boss first
 * comes apart for BOSS_DEATH s (state `dying`: bullets go through it and it hurts nobody).
 */
function reapEnemies(w: World): void {
  if (!w.enemies.some(isDead)) return;
  const keep: Enemy[] = [];
  for (const en of w.enemies) {
    if (!isDead(en)) {
      keep.push(en);
      continue;
    }
    if (en.def.boss && !(en.state === 'dying' && en.t >= en.until)) {
      if (en.state !== 'dying') {
        en.state = 'dying';
        en.t = 0;
        en.until = BOSS_DEATH;
        en.vx = 0;
        en.vy = 0;
        clearEnemyFire(w);
        // The helpers it called (BossPhase.summon) go down with it.
        for (const o of w.enemies) if (o.owner === en.id && o.def.brain.kind !== 'relay' && !isDead(o)) o.damageTaken = o.def.hp;
        // Its temporary props (the Nube's folders) go too.
        for (const pr of w.room.props.slice()) if (pr.life !== undefined) crumbleProp(w, pr, false);
        w.events.push({ type: 'bossDying', boss: en.id, x: en.x, y: en.y, duration: BOSS_DEATH, enemy: en.def.id });
        matureDeposit(w, en.x, en.y);
        if (!w.hurtSinceIntro && !w.flawless.includes(en.def.id)) w.flawless.push(en.def.id);
      }
      keep.push(en);
      continue;
    }
    w.kills++;
    w.killsBy[en.def.id] = (w.killsBy[en.def.id] ?? 0) + 1;
    // Whatever it was about to fire dies with it.
    w.emitters = w.emitters.filter((e) => e.source !== en.id);
    const alt = enemyAltitude(en);
    w.events.push({ type: 'death', x: en.x, y: en.y, alt, angle: en.lastHit, enemy: en.def.id, source: en.id });
    if (!en.def.boss && en.copyOf === undefined) leaveGas(w, en.x, en.y - alt - 8);
    // A virtual assistant asks for its rating on the way out: two slow buttons, SÍ and NO, at the player.
    const fb = en.def.brain;
    if (fb.kind === 'chatbot' && en.copyOf === undefined && !w.over) {
      const def = PATTERNS[fb.farewell];
      if (!def) throw new Error(`Unknown pattern ${fb.farewell}`);
      const y = en.y - fb.muzzleY;
      firePattern(w, def, en.x, y, Math.atan2(w.player.y - PLAYER_HURT_Y - y, w.player.x - en.x), { telegraph: 0.3, source: en.id, by: en.def.id, height: fb.muzzleY });
      w.events.push({ type: 'helpAsk', x: en.x, y, source: en.id });
    }
    // A photocopier's copies fade with it.
    if (en.def.brain.kind === 'copier') {
      for (const o of w.enemies) if (o.copyOf === en.id && !isDead(o) && o.fadeT === undefined) o.fadeT = en.def.brain.fade;
      if (w.enemies.some((o) => o.copyOf === en.id)) w.events.push({ type: 'tonerOut', x: en.x, y: en.y, source: en.id });
    }
    const copy = en.copyOf !== undefined;
    const [lo, hi] = en.def.loot.coupons;
    let n = copy ? 0 : w.rng.int(lo, hi);
    // Third-party cookies: now and then, one more coupon (no roll without the item).
    const extra = en.def.boss ? 0 : playerPerks(w.player).coupons;
    if (!copy && extra > 0 && w.rng.chance(extra)) n++;
    // El Becario Eterno, «Sin remunerar»: half of it (no dice: the share owed is carried over).
    n = payIntern(w.player, n);
    // Loot starts on clear floor: right under the enemy, or the nearest free spot if it flew
    // over a box or stood with its feet against a wall.
    const spot = n > 0 ? freeSpot(w, en.x, en.y, PICKUP_RADIUS) : { x: en.x, y: en.y };
    // A boss leaves the way down: the goods lift comes up where it stood, and its pile of
    // coupons bursts out all round, landing off the plate (not on top of the lift).
    if (en.def.boss && w.lift === null && !w.finale) {
      // On the last floor there is no way down: the run is over (updateLift ends it).
      let l: { x: number; y: number };
      if (isLastFloor(w)) {
        l = freeSpot(w, en.x, en.y, PICKUP_RADIUS);
        w.finale = { x: l.x, y: l.y, t: 0 };
      } else {
        openLift(w, en.x, en.y);
        l = w.lift!;
        checkSuggestion(w, true);
      }
      for (let i = 0; i < n; i++) {
        const a = ((i + w.rng.range(0.2, 0.8)) / n) * Math.PI * 2;
        const far = w.rng.range(LIFT_HALF.x + 14, LIFT_HALF.x + 32);
        const sp = Math.sqrt(2 * PICKUP_FRICTION * far);
        w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: l.x, y: l.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
      }
    } else for (let i = 0; i < n; i++) {
      // Scattered around, a bit more in the direction of the killing shot.
      const a = en.lastHit + w.rng.range(-1.6, 1.6);
      const sp = w.rng.range(50, 110);
      w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: spot.x, y: spot.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
    }
    // (A loot box whose boss fell first goes unopened: its owner is gone.)
    const table = en.selfOpened && en.def.selfSurprise ? en.def.selfSurprise : en.def.surprise;
    const orphan = en.owner !== undefined && en.def.brain.kind === 'lootbox' && !w.enemies.some((o) => o.id === en.owner && !isDead(o));
    if (table && !copy && !orphan) openSurprise(w, en, table, keep);
    for (let i = 0; i < (copy ? 0 : en.def.loot.hearts ?? 0); i++) {
      // Spare hearts roll out slowly towards the player, so they are easy to see.
      const a = Math.atan2(w.player.y - en.y, w.player.x - en.x) + w.rng.range(-0.5, 0.5);
      const sp = w.rng.range(40, 60);
      const at = freeSpot(w, en.x, en.y, PICKUP_RADIUS);
      w.pickups.push({ id: w.nextId++, kind: 'corazon', value: 2, x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
    }
  }
  w.enemies = keep;
}

/**
 * A surprise envelope breaks: one of its surprises (by weight) comes out. Spawned enemies pop out
 * sideways from where it was (into `keep`, the enemies that stay), each on clear floor; extra
 * coupons burst out all round.
 */
function openSurprise(w: World, en: Enemy, table: readonly SurpriseDef[], keep: Enemy[]): void {
  let r = w.rng.range(0, table.reduce((t, s) => t + s.weight, 0));
  const pick = table.find((s) => (r -= s.weight) < 0) ?? table[table.length - 1]!;
  const spawned: number[] = [];
  if (pick.spawn) {
    const def = ENEMIES[pick.spawn.id];
    if (!def) throw new Error(`Unknown enemy ${pick.spawn.id}`);
    for (let i = 0; i < pick.spawn.count; i++) {
      const a = en.lastHit + Math.PI / 2 + (i / pick.spawn.count) * Math.PI * 2 + w.rng.range(-0.4, 0.4);
      const at = freeSpot(w, en.x + Math.cos(a) * 6, en.y + Math.sin(a) * 4, def.footRadius);
      const kid = spawnEnemy(w.nextId++, def, at.x, at.y);
      // Out of a boss's loot box: the boss's, and it falls with it.
      if (en.owner !== undefined) kid.owner = en.owner;
      // Out it pops, sliding a little, and only then goes for you.
      kid.vx = Math.cos(a) * 160;
      kid.vy = Math.sin(a) * 100;
      if (def.brain.kind === 'chaser') {
        kid.state = 'brake';
        kid.until = 0.45;
      }
      keep.push(kid);
      spawned.push(kid.id);
    }
  }
  const n = pick.coupons ?? 0;
  for (let i = 0; i < n; i++) {
    const a = ((i + w.rng.range(0.2, 0.8)) / n) * Math.PI * 2;
    const sp = w.rng.range(70, 120);
    const at = freeSpot(w, en.x, en.y, PICKUP_RADIUS);
    w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
  }
  // Bullets out of it (the Consola's fake coupons), at the player.
  if (pick.pattern) {
    const def = PATTERNS[pick.pattern];
    if (!def) throw new Error(`Unknown pattern ${pick.pattern}`);
    const h = 8;
    firePattern(w, def, en.x, en.y - h, Math.atan2(w.player.y - HAND_HEIGHT - (en.y - h), w.player.x - en.x), { by: en.def.id, height: h });
  }
  const ev: SimEvent = { type: 'surprise', x: en.x, y: en.y, line: pick.line, spawned, coupons: n, enemy: en.def.id };
  if (en.selfOpened) ev.self = true;
  w.events.push(ev);
}

/** Raises the goods lift on clear floor as close to (x, y) as possible. */
function openLift(w: World, x: number, y: number): void {
  const r = Math.max(LIFT_HALF.x, LIFT_HALF.y);
  let at = { x, y };
  // Rings outward until the whole plate is on free floor.
  search: for (let d = 0; d <= 96; d += 6) {
    for (let i = 0; i < (d === 0 ? 1 : 16); i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (isClear(w, px, py, r)) {
        at = { x: px, y: py };
        break search;
      }
    }
  }
  // On the fifth floor with the appointment, it is the Servicio Técnico's, going up.
  const service = winsRun(w) && !isLastFloor(w);
  w.lift = { x: at.x, y: at.y, t: 0, ...(service ? { service: true as const } : {}) };
  w.events.push({ type: 'lift', x: at.x, y: at.y, ...(service ? { service: true as const } : {}) });
}

/** Whether (x, y) is on the lift's plate (well inside it). */
export function onLift(l: Lift, x: number, y: number): boolean {
  return Math.abs(x - l.x) < LIFT_HALF.x - 4 && Math.abs(y - l.y) < LIFT_HALF.y - 2;
}

function updateLift(w: World): void {
  const f = w.finale;
  if (f && !w.over && !w.won) {
    f.t += DT;
    if (f.t >= FINALE_DELAY) {
      const p = w.player;
      w.won = true;
      p.vx = 0;
      p.vy = 0;
      w.bullets = [];
      w.emitters = [];
      w.events.push({ type: 'floorDone', x: p.x, y: p.y, seconds: Math.round(w.tick * DT), kills: w.kills, coupons: p.coupons, final: true });
    }
  }
  const l = w.lift;
  if (!l || w.over) return;
  const was = l.t;
  l.t += DT;
  if (was < LIFT_READY && l.t >= LIFT_READY) w.events.push({ type: 'liftReady', x: l.x, y: l.y });
  const p = w.player;
  if (l.t >= LIFT_READY && !isRolling(p) && onLift(l, p.x, p.y)) {
    w.won = true;
    p.vx = 0;
    p.vy = 0;
    w.bullets = [];
    w.emitters = [];
    w.events.push({ type: 'floorDone', x: l.x, y: l.y, seconds: Math.round(w.tick * DT), kills: w.kills, coupons: p.coupons });
  }
}

function updatePickups(w: World): void {
  if (w.pickups.length === 0) return;
  const p = w.player;
  const keep: Pickup[] = [];
  for (const k of w.pickups) {
    k.age += DT;
    const dx = p.x - k.x;
    const dy = p.y - 2 - k.y;
    const d = Math.hypot(dx, dy);
    if (k.price !== undefined) {
      // For sale: it stays on its shelf until it is bought with the interact button (buy()).
      keep.push(k);
      continue;
    }
    // Weapons, items, actives, tickets and documents wait where they are until the toaster picks
    // them up with the interact button (grab(), M14b (h2)); only hearts are taken by walking over.
    if (GRAB_KINDS.has(k.kind)) {
      if (k.stepOff && d >= WEAPON_GRAB + 4) delete k.stepOff;
      const v = Math.hypot(k.vx, k.vy);
      if (v > 0) {
        const nv = Math.max(0, v - PICKUP_FRICTION * DT);
        k.vx *= nv / v;
        k.vy *= nv / v;
        slide(w, k, PICKUP_RADIUS, k.vx * DT, k.vy * DT);
      }
      keep.push(k);
      continue;
    }
    // Coupons fly to the toaster by themselves once the room is safe (M14b (h2), as in the Isaac):
    // from anywhere, over the furniture.
    if (k.kind === 'cupon' && w.floor && !w.doorsShut && k.age >= PICKUP_DELAY) {
      if (d < PICKUP_GRAB) {
        p.coupons += k.value;
        w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: k.value, total: p.coupons });
        continue;
      }
      const sp = Math.min(COUPON_FLY_MAX, COUPON_FLY + k.age * 60);
      k.flying = true;
      k.vx = (dx / d) * sp;
      k.vy = (dy / d) * sp;
      k.x += k.vx * DT;
      k.y += k.vy * DT;
      keep.push(k);
      continue;
    }
    const wanted = wantsPickup(w, k);
    if (wanted && k.age >= PICKUP_DELAY && d < PICKUP_GRAB) {
      if (k.kind === 'corazon') p.hp = Math.min(p.def.maxHp, p.hp + k.value);
      else if (k.kind === 'garantia') p.shield = Math.min(SHIELD_MAX, p.shield + k.value);
      else if (k.kind === 'sobretension') p.surge = Math.min(SURGE_VALUE, p.surge + k.value);
      else if (k.kind === 'turbo') {
        p.hp = Math.min(p.def.maxHp, p.hp + k.value);
        p.turbo = true;
      }
      else if (k.kind === 'ticket') p.tickets += k.value;
      else p.coupons += k.value;
      const total = k.kind === 'corazon' || k.kind === 'turbo' ? p.hp : k.kind === 'garantia' ? p.shield : k.kind === 'sobretension' ? p.surge : k.kind === 'ticket' ? p.tickets : p.coupons;
      w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: k.value, total });
      continue;
    }
    if (wanted && k.age >= PICKUP_DELAY && d < PICKUP_MAGNET) {
      // Pulled in faster the closer it gets; it slides round pillars and boxes instead of
      // flying through them.
      const sp = 90 + (1 - d / PICKUP_MAGNET) * 160;
      k.vx = (dx / d) * sp;
      k.vy = (dy / d) * sp;
      slide(w, k, PICKUP_RADIUS, k.vx * DT, k.vy * DT);
    } else {
      const v = Math.hypot(k.vx, k.vy);
      const nv = Math.max(0, v - PICKUP_FRICTION * DT);
      if (v > 0) {
        k.vx *= nv / v;
        k.vy *= nv / v;
      }
      slide(w, k, PICKUP_RADIUS, k.vx * DT, k.vy * DT);
    }
    keep.push(k);
  }
  w.pickups = keep;
}

/** Whether a feet box of radius `r` at (x, y) touches no wall or prop. */
export function isClear(w: World, x: number, y: number, r: number): boolean {
  const box = playerFeetBox({ x, y }, r);
  return !solidsNear(w, box).some((s) => overlaps(box, s));
}

/**
 * The nearest point to (x, y) where a feet box of radius `r` touches no wall or prop (rings of
 * 4 px). If there is none close enough, `fallback` (by default, (x, y) itself).
 */
export function freeSpot(w: World, x: number, y: number, r: number, fallback?: { x: number; y: number }): { x: number; y: number } {
  const clear = (px: number, py: number): boolean => !solidsNear(w, playerFeetBox({ x: px, y: py }, r)).some((s) => overlaps(playerFeetBox({ x: px, y: py }, r), s));
  if (clear(x, y)) return { x, y };
  // Rings of 4 px, farther and farther (a room's middle can be a block of shelving 6 tiles wide).
  for (let d = 4; d <= 240; d += 4) {
    const n = d <= 48 ? 16 : 32;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (clear(px, py)) return { x: px, y: py };
    }
  }
  return fallback ?? { x, y };
}

/** Rooms that restock bring all their enemies back a while after the last one falls. */
function updateRestock(w: World): void {
  if (!w.spawnsEnemies || w.room.restock <= 0 || w.room.enemySpawns.length === 0) return;
  if (w.enemies.length > 0) {
    w.emptyT = 0;
    return;
  }
  w.emptyT += DT;
  if (w.emptyT >= w.room.restock) {
    w.emptyT = 0;
    spawnRoomEnemies(w);
    w.events.push({ type: 'restock' });
    // Emptying the test room counts as clearing a room.
    chargeActive(w);
    feedPet(w);
    rateService(w);
    reviewIntern(w);
  }
}

/** A combat room's shutters roll up once its last enemy falls. */
function updateDoors(w: World): void {
  if (w.doorsShut && fights(w.room) && w.enemies.length === 0) {
    w.doorsShut = false;
    w.events.push({ type: 'doors', shut: false });
    chargeActive(w);
    feedPet(w);
    rateService(w);
    reviewIntern(w);
    punchOut(w);
    advanceErrand(w);
    // The turbo lasts until the next combat room is cleared (this one, if it was already on).
    if (w.player.turbo) {
      w.player.turbo = false;
      w.events.push({ type: 'turboEnd' });
    }
    if (w.floor) {
      const st = w.floor.rooms[w.floor.current]!;
      st.cleared = true;
      if (st.reward === 'ticket') dropTicket(w, ...roomMiddle(w));
      else if (st.reward === 'chest') prizeChest(w);
      else if (st.reward === 'heart') dropHeart(w, ...roomMiddle(w));
      else if (st.reward === 'shield') dropHeart(w, ...roomMiddle(w), 'garantia');
      else if (st.reward === 'turbo') dropHeart(w, ...roomMiddle(w), 'turbo');
      else if (st.reward === 'surge') dropHeart(w, ...roomMiddle(w), 'sobretension');
    }
    setDoorTiles(w, true);
  }
}

/**
 * The chest a cleared combat room leaves, unless the Código Promocional Caducado has it expire
 * (then nothing but the «caducado» stamp; the die is only rolled with the item).
 */
function prizeChest(w: World): void {
  const [x, y] = roomMiddle(w);
  const expired = playerPerks(w.player).expiredChests;
  if (expired > 0 && w.rng.chance(expired)) {
    w.events.push({ type: 'expired', x, y });
    return;
  }
  placeChest(w, x, y);
}

/** Tarjeta de Fichar: a combat room cleared fast enough leaves one more coupon in its middle. */
function punchOut(w: World): void {
  const limit = playerPerks(w.player).punchIn;
  if (limit <= 0) return;
  const secs = (w.tick - w.shutTick) * DT;
  if (secs >= limit) return;
  const [x, y] = roomMiddle(w);
  const at = freeSpot(w, x, y, PICKUP_RADIUS);
  const a = w.rng.range(0, Math.PI * 2);
  w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, age: 0 });
  w.events.push({ type: 'punch', x: at.x, y: at.y, secs });
}

/** The middle of the room's floor (below the back wall), where rewards turn up. */
function roomMiddle(w: World): [number, number] {
  const r = w.room;
  return [r.w / 2, (r.h + BACK_WALL_ROWS * TILE) / 2];
}

/** The hearts a cleared room can leave: the spare one, the warranty and the special ones. */
export type HeartKind = 'corazon' | 'garantia' | 'turbo' | 'sobretension';
const HEART_DROPS: Record<HeartKind, { value: number; reward: RoomReward }> = {
  corazon: { value: 2, reward: 'heart' },
  garantia: { value: SHIELD_VALUE, reward: 'shield' },
  turbo: { value: TURBO_HEAL, reward: 'turbo' },
  sobretension: { value: SURGE_VALUE, reward: 'surge' },
};

/** A spare heart (or a Garantía Provisional, or a special heart) pops out at (x, y) (or the nearest free floor): a cleared room's reward. */
export function dropHeart(w: World, x: number, y: number, kind: HeartKind = 'corazon'): void {
  const at = freeSpot(w, x, y, PICKUP_RADIUS);
  const a = w.rng.range(0, Math.PI * 2);
  const h = HEART_DROPS[kind];
  w.pickups.push({ id: w.nextId++, kind, value: h.value, x: at.x, y: at.y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, age: 0 });
  w.events.push({ type: 'reward', reward: h.reward, x: at.x, y: at.y });
}

/** Whether walking over `k` picks it up now (a heart is left alone when it would do nothing). */
export function wantsPickup(w: World, k: Pickup): boolean {
  const p = w.player;
  if (k.kind === 'corazon') return p.hp < p.def.maxHp;
  if (k.kind === 'garantia') return p.shield < SHIELD_MAX;
  if (k.kind === 'sobretension') return p.surge < SURGE_VALUE;
  if (k.kind === 'turbo') return p.hp < p.def.maxHp || !p.turbo;
  return true;
}

/**
 * The Corazón de Sobretensión broke: every enemy in the room (a boss between phases aside) takes
 * SURGE_DAMAGE at once. They come apart as if shot (reapEnemies).
 */
function surgeShock(w: World): void {
  const targets: { id: number; x: number; y: number }[] = [];
  for (const en of w.enemies) {
    if (isDead(en) || en.state === 'gone' || en.state === 'dying' || en.state === 'roar') continue;
    en.damageTaken = Math.min(en.def.hp, en.damageTaken + SURGE_DAMAGE * takenScale(en));
    en.hitT = 0.12;
    const hb = dummyHurtBox(en);
    targets.push({ id: en.id, x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 });
  }
  w.events.push({ type: 'surge', x: w.player.x, y: w.player.y - PLAYER_HURT_Y, targets });
}

/** A purchase ticket pops out at (x, y) (or the nearest free floor). */
export function dropTicket(w: World, x: number, y: number): void {
  const at = freeSpot(w, x, y, PICKUP_RADIUS);
  const a = w.rng.range(0, Math.PI * 2);
  w.pickups.push({ id: w.nextId++, kind: 'ticket', value: 1, x: at.x, y: at.y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, age: 0 });
  w.events.push({ type: 'reward', reward: 'ticket', x: at.x, y: at.y });
}

/**
 * A shut chest turns up as close to (x, y) as it fits: on clear floor, off the toaster and off
 * anything lying on the floor. Returns its prop.
 */
export function placeChest(w: World, x: number, y: number, drop = true, tier: ChestTier = w.rng.chance(PREMIUM_CHANCE) ? 'premium' : 'carton'): PropInstance {
  const def = PROPS.cofre!;
  const p = w.player;
  const fits = (cx: number, cy: number): boolean => {
    const box = { x: cx + def.box.x, y: cy + def.box.y, w: def.box.w, h: def.box.h };
    const pad = { x: box.x - 6, y: box.y - 6, w: box.w + 12, h: box.h + 12 };
    if (overlaps(pad, playerFeetBox(p, p.def.footRadius + 4))) return false;
    if (w.pickups.some((k) => pointInRect(k.x, k.y, pad))) return false;
    return !solidsNear(w, pad).some((s) => overlaps(pad, s));
  };
  // Snapped to a tile, like the props of the templates (the bot's paths go round whole tiles).
  const c0 = Math.floor(x / TILE);
  const r0 = Math.floor(y / TILE);
  let at = { x: c0 * TILE + TILE / 2, y: (r0 + 1) * TILE - 2 };
  search: for (let d = 0; d <= 5; d++) {
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
        const cx = (c0 + dc) * TILE + TILE / 2;
        const cy = (r0 + dr + 1) * TILE - 2;
        if (fits(cx, cy)) {
          at = { x: cx, y: cy };
          break search;
        }
      }
    }
  }
  const prop: PropInstance = { def, x: at.x, y: at.y, box: { x: at.x + def.box.x, y: at.y + def.box.y, w: def.box.w, h: def.box.h }, chest: { id: w.nextId++, open: false, tier } };
  w.room.props.push(prop);
  if (drop) w.events.push({ type: 'reward', reward: 'chest', x: at.x, y: at.y, tier });
  return prop;
}

/** How close (px) the toaster must be to a shelf of the shop to buy from it. */
export const SHOP_REACH = 16;

/** What the interact button would do right now, if anything (the closest thing in reach). */
export type Interactable =
  | { kind: 'chest'; prop: PropInstance }
  | { kind: 'tip'; prop: PropInstance }
  | { kind: 'shop'; pickup: Pickup }
  | { kind: 'grab'; pickup: Pickup }
  | { kind: 'station'; station: Station };

export function interactable(w: World): Interactable | null {
  const p = w.player;
  if (w.over || w.won || w.leftHub || isRolling(p)) return null;
  const feet = playerFeetBox(p, p.def.footRadius);
  for (const pr of w.room.props) {
    const c = pr.chest;
    if (!c || c.open) continue;
    const reach = { x: pr.box.x - CHEST_REACH, y: pr.box.y - CHEST_REACH, w: pr.box.w + CHEST_REACH * 2, h: pr.box.h + CHEST_REACH * 2 };
    if (overlaps(reach, feet)) return { kind: 'chest', prop: pr };
  }
  let table: PropInstance | null = null;
  let tableD = Infinity;
  for (const pr of w.room.props) {
    if (!pr.def.tip || pr.tipped) continue;
    const reach = { x: pr.box.x - TIP_REACH, y: pr.box.y - TIP_REACH, w: pr.box.w + TIP_REACH * 2, h: pr.box.h + TIP_REACH * 2 };
    const d = Math.hypot(pr.x - p.x, pr.y - p.y);
    if (overlaps(reach, feet) && d < tableD) {
      table = pr;
      tableD = d;
    }
  }
  let best: Pickup | null = null;
  let bestD = SHOP_REACH;
  for (const k of w.pickups) {
    if (k.price === undefined || k.age < PICKUP_DELAY) continue;
    const d = Math.hypot(p.x - k.x, p.y - 2 - k.y);
    if (d < bestD) {
      best = k;
      bestD = d;
    }
  }
  if (best) return { kind: 'shop', pickup: best };
  // Something on the floor to pick up (M14b (h2)): the closest in reach.
  let grabbed: Pickup | null = null;
  let grabD = GRAB_REACH;
  for (const k of w.pickups) {
    if (k.price !== undefined || !GRAB_KINDS.has(k.kind) || k.age < PICKUP_DELAY || k.stepOff) continue;
    const d = Math.hypot(p.x - k.x, p.y - 2 - k.y);
    if (d < grabD) {
      grabbed = k;
      grabD = d;
    }
  }
  if (grabbed) return { kind: 'grab', pickup: grabbed };
  if (table) return { kind: 'tip', prop: table };
  const st = nearStation(w);
  return st ? { kind: 'station', station: st } : null;
}

/** The interact button was pressed: it does what interactable() says. */
function interact(w: World): void {
  const it = interactable(w);
  if (!it) return;
  if (it.kind === 'chest') openChest(w, it.prop);
  else if (it.kind === 'tip') tipTable(w, it.prop);
  else if (it.kind === 'shop') buy(w, it.pickup);
  else if (it.kind === 'grab') pickUp(w, it.pickup);
  else if (w.floor?.visit) talkToVisitor(w, it.station);
  else w.events.push({ type: 'interact', station: it.station.kind });
}

/** Where a visitor stands: against the back wall of the entrance, beside the north door, on the first clear tile. */
function placeVisitor(room: Room, id: VisitorId): void {
  const def = PROPS[visitorDef(id)!.prop]!;
  const mid = Math.floor(room.cols / 2);
  const r = BACK_WALL_ROWS;
  for (const c of [mid + 3, mid - 4, mid + 4, mid - 5, mid + 2, mid - 3]) {
    const x = c * TILE + TILE / 2;
    const y = (r + 1) * TILE - 2;
    const top = r * TILE;
    const box = { x: x + def.box.x, y: top, w: def.box.w, h: y + def.box.y + def.box.h - top };
    // The tile itself and the one to stand on in front of it.
    const pad = { x: box.x - 4, y: top, w: box.w + 8, h: TILE * 2 };
    if (room.tiles[r * room.cols + c] || room.tiles[(r + 1) * room.cols + c] || room.props.some((o) => overlaps(o.box, pad))) continue;
    room.props.push({ def, x, y, box });
    room.stations.push({ kind: id, x, y });
    return;
  }
}

/** The visitors a run can still meet upstairs: not the ones whose errand it has just done. */
function visitorsLeft(w: World): { visitors?: VisitorPool } {
  const v = w.visitors;
  if (!v) return {};
  // (One that kept a commission has paid nothing yet: it can turn up again.)
  const met = w.floor?.visit?.state === 'hecho' && !w.floor.visit.late ? w.floor.visit.id : null;
  return { visitors: { fresh: v.fresh.filter((id) => id !== met), back: v.back.filter((id) => id !== met) } };
}

/** The interact button at the floor's visitor: it asks, it waits (or takes the ticket it asked for), or it says thanks. */
function talkToVisitor(w: World, st: Station): void {
  const v = w.floor!.visit!;
  let step: VisitStep = 'wait';
  if (v.state === 'hecho') step = 'done';
  else if (v.state === 'nuevo') {
    v.state = 'encargo';
    step = 'ask';
  } else if (visitorDef(v.id)!.errand.kind === 'ticket' && w.player.tickets > 0) {
    w.player.tickets--;
    v.state = 'hecho';
    step = 'done';
    payErrand(w, v, st.x, st.y + 6);
  } else if (visitorDef(v.id)!.errand.kind === 'plazo' && v.saved === undefined) {
    // The Cajero takes every coupon there is, or none.
    const coupons = w.player.coupons;
    step = deposit(v, coupons) ? 'taken' : 'poor';
    if (step === 'taken') {
      w.player.coupons = 0;
      w.events.push({ type: 'errand', id: v.id, step: 'ingreso', rooms: 0, coupons, x: st.x, y: st.y });
    }
  }
  w.events.push({ type: 'visit', x: st.x, y: st.y, id: v.id, step });
}

/** The floor's boss has fallen at (x, y): the Cajero gives back what it was left, with interest and its prize, or less its commission. */
function matureDeposit(w: World, x: number, y: number): void {
  const v = w.floor?.visit;
  const got = v ? mature(v) : null;
  if (!v || !got) return;
  for (let i = 0; i < got.back; i++) {
    const a = w.rng.range(0, Math.PI * 2);
    const sp = w.rng.range(30, 130);
    w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
  }
  if (got.inTime) payErrand(w, v, w.player.x, w.player.y);
  else w.events.push({ type: 'errand', id: v.id, step: 'tarde', rooms: 0, coupons: v.saved! - got.back, x: w.player.x, y: w.player.y });
}

/** A combat room was cleared: it counts for the visitor's errand or it does not. */
function advanceErrand(w: World): void {
  const v = w.floor?.visit;
  const res = v ? roomForErrand(v, (w.tick - w.shutTick) * DT) : null;
  if (!v || !res) return;
  if (res === 'hecho') payErrand(w, v, w.player.x, w.player.y);
  else w.events.push({ type: 'errand', id: v.id, step: res, rooms: v.rooms, x: w.player.x, y: w.player.y });
}

/** The errand is done: the prize is delivered next to (x, y), wherever the toaster is (nobody has to go back for it). */
function payErrand(w: World, v: Visit, x: number, y: number): void {
  const at = freeSpot(w, x, y + 18, 8);
  if (v.back) {
    for (let i = 0; i < VISITOR_TICKETS; i++) dropTicket(w, at.x, at.y);
  } else {
    w.helped.push(v.id);
    const def = visitorDef(v.id)!;
    const prize = def.pays === 'arma' ? { kind: 'arma' as const, weapon: def.reward } : { kind: 'objeto' as const, item: def.reward };
    w.pickups.push({ id: w.nextId++, ...prize, value: 1, x: at.x, y: at.y, vx: 0, vy: 0, age: 0 });
  }
  w.events.push({ type: 'errand', id: v.id, step: 'hecho', rooms: v.rooms, x: at.x, y: at.y });
}

/** Picks `k` up off the floor with the interact button (a weapon, an item, an active, a ticket, a document). */
function pickUp(w: World, k: Pickup): void {
  if (!w.pickups.includes(k)) return;
  w.pickups = w.pickups.filter((o) => o !== k);
  if (k.kind === 'documento') {
    if (k.doc && !w.docs.includes(k.doc)) w.docs.push(k.doc);
    w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: 1, total: w.docs.length, item: k.doc });
  } else grab(w, k);
}

/** Buys `k` off its shelf, if it can be paid (and is not a heart with all the life there). */
function buy(w: World, k: Pickup): void {
  const p = w.player;
  if (k.price === undefined) return;
  const good = k.kind;
  const item = k.item ?? k.weapon;
  if (k.pay === 'vida') {
    // Financed: a heart container goes for good (no discount here: the bank does not take coupons).
    const price = k.price;
    if (!canFinance(p, k)) {
      w.events.push({ type: 'shop', x: k.x, y: k.y, outcome: 'insolvent', good, price, left: p.def.maxHp, item, pay: 'vida' });
      return;
    }
    addModifier(w, { id: 'financiacion', stats: [{ stat: 'maxHp', add: -price }] });
    w.events.push({ type: 'shop', x: k.x, y: k.y, outcome: 'bought', good, price, left: p.def.maxHp, item, pay: 'vida' });
    delete k.price;
    delete k.pay;
    w.pickups = w.pickups.filter((o) => o !== k);
    grab(w, k);
    return;
  }
  const price = shopPrice(p, k.price);
  const refuse = good === 'corazon' && p.hp >= p.def.maxHp ? 'full' : p.coupons < price ? 'poor' : null;
  if (refuse) {
    w.events.push({ type: 'shop', x: k.x, y: k.y, outcome: refuse, good, price, left: p.coupons, item });
    return;
  }
  p.coupons -= price;
  w.events.push({ type: 'shop', x: k.x, y: k.y, outcome: 'bought', good, price, left: p.coupons, item });
  delete k.price;
  w.pickups = w.pickups.filter((o) => o !== k);
  grab(w, k);
}

/** Hands over something bought or picked up off the floor. */
function grab(w: World, k: Pickup): void {
  const p = w.player;
  if (k.kind === 'arma' && k.weapon) {
    giveWeapon(w, k.weapon);
    w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: 1, total: p.arsenal.length, weapon: k.weapon });
  } else if (k.kind === 'objeto' && k.item) {
    giveItem(w, k.item);
    w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: 1, total: p.items.length, item: k.item });
  } else if (k.kind === 'activo' && k.item) {
    giveActive(w, k.item, k.charge);
    w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: 1, total: p.active?.charge ?? 0, item: k.item });
  } else if (k.kind === 'rasca') {
    scratch(w, k);
  } else {
    if (k.kind === 'corazon') p.hp = Math.min(p.def.maxHp, p.hp + k.value);
    else if (k.kind === 'ticket') p.tickets += k.value;
    else p.coupons += k.value;
    w.events.push({ type: 'pickup', x: k.x, y: k.y, kind: k.kind, value: k.value, total: k.kind === 'corazon' ? p.hp : k.kind === 'ticket' ? p.tickets : p.coupons });
  }
}

/** The decks loot comes from: the floor's, or (a single room) the world's own. */
function decksOf(w: World): { weapons: string[]; items: string[]; actives: string[] } {
  if (w.floor) return w.floor;
  w.looseDecks ??= lootDecks(w.seed, w.level, weaponPool(w.level, w.player.base.def.id, w.unlocked, w.locked), w.locked);
  return w.looseDecks;
}

/**
 * A ring of `n` of the toaster's own bullets (its weapon's damage, a short reach) from where it
 * stands (Perks.hurtRing).
 */
function hurtRing(w: World, n: number): void {
  const p = w.player;
  const def = p.weapon.def;
  const y = p.y - HAND_HEIGHT;
  const off = w.rng.range(0, Math.PI * 2);
  w.pendingBullets ??= [];
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    w.pendingBullets.push({
      id: w.nextId++, owner: 'player', x: p.x, y, vx: Math.cos(a) * HURT_RING_SPEED, vy: Math.sin(a) * HURT_RING_SPEED,
      r: def.bulletRadius, life: HURT_RING_LIFE, damage: def.damage * (def.pressure?.min ?? 1), knockback: def.knockback, color: 'red', age: 0, dir: a,
      speed: HURT_RING_SPEED, h: HAND_HEIGHT, weapon: def.id,
    });
  }
  w.events.push({ type: 'hurtRing', x: p.x, y, count: n });
}

/** Speed (px/s) and life (s) of the Mando con Vibración's ring. */
const HURT_RING_SPEED = 230;
const HURT_RING_LIFE = 0.75;

/** Chests that can still be opened without a ticket on this floor (Llave Allen Sobrante). */
export function freeChestLeft(w: World): number {
  return Math.max(0, playerPerks(w.player).freeChests - ((w.floor ?? w).freeChests ?? 0));
}

/**
 * The interact button at a shut chest: with a ticket it opens (the ticket is spent, the next
 * passive item, else the next active item, else the next weapon comes out in front of it with a
 * few coupons). Without a ticket it only complains.
 */
function openChest(w: World, pr: PropInstance): void {
  const p = w.player;
  const c = pr.chest;
  if (!c || c.open) return;
  // The spare Allen key goes first (it is only good on this floor); then a ticket.
  const allen = freeChestLeft(w) > 0;
  if (!allen && p.tickets <= 0) {
    w.events.push({ type: 'chest', x: pr.x, y: pr.y, opened: false, tickets: 0 });
    return;
  }
  const keyring = w.floor ?? w;
  if (allen) keyring.freeChests = (keyring.freeChests ?? 0) + 1;
  else p.tickets--;
  c.open = true;
  const decks = decksOf(w);
  // Out in front (below) of the chest, or wherever there is room.
  const spot = freeSpot(w, pr.x, pr.y + 32, 8);
  const base = { x: spot.x, y: spot.y, vx: 0, vy: 0, age: 0, value: 1 };
  // Now that items only come out of chests (and the shop), a chest can hold any of the three:
  // mostly a passive item, sometimes a weapon or an active one. The cardboard one gives only
  // ordinary things; the premium one only things of quality «buena» (the first of each deck that
  // fits; if no deck has one, whatever is next).
  const good = c.tier === 'premium';
  const fits = (q: 'buena' | undefined): boolean => (q === 'buena') === good;
  const roll = w.rng.next();
  const order: Array<'objeto' | 'activo' | 'arma'> = good
    ? roll < 0.35 ? ['arma', 'objeto'] : ['objeto', 'arma']
    : roll < CHEST_WEAPON ? ['arma', 'objeto', 'activo'] : roll < CHEST_WEAPON + CHEST_ACTIVE ? ['activo', 'objeto', 'arma'] : ['objeto', 'activo', 'arma'];
  const take = (deck: string[], quality: (id: string) => 'buena' | undefined, strict: boolean): string | undefined => {
    const at = deck.findIndex((id) => !strict || fits(quality(id)));
    return at < 0 ? undefined : deck.splice(at, 1)[0];
  };
  let item: string | undefined;
  for (const strict of [true, false]) {
    for (const kind of order) {
      if (kind === 'objeto') item = take(decks.items, (id) => ITEMS[id]?.quality, strict);
      else if (kind === 'activo') item = take(decks.actives, (id) => ACTIVE_ITEMS[id]?.quality, strict);
      else item = take(decks.weapons, (id) => WEAPONS[id]?.quality, strict);
      if (!item) continue;
      if (kind === 'objeto') w.pickups.push({ id: w.nextId++, kind: 'objeto', item, ...base });
      else if (kind === 'activo') w.pickups.push({ id: w.nextId++, kind: 'activo', item, charge: ACTIVE_ITEMS[item]!.charges, ...base });
      else w.pickups.push({ id: w.nextId++, kind: 'arma', weapon: item, ...base });
      break;
    }
    if (item) break;
  }
  const out = freeSpot(w, pr.x, pr.y + 6, PICKUP_RADIUS);
  for (let i = 0; i < CHEST_COUPONS + (item ? 0 : 3); i++) {
    const a = Math.PI / 2 + w.rng.range(-1.2, 1.2);
    const sp = w.rng.range(50, 100);
    w.pickups.push({ id: w.nextId++, kind: 'cupon', value: 1, x: out.x, y: out.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
  }
  w.events.push({ type: 'chest', x: pr.x, y: pr.y, opened: true, tickets: p.tickets, item, tier: c.tier, ...(allen ? { allen: true } : {}) });
}

export function step(w: World, input: Input): void {
  w.events = [];
  if (w.trialEnded) {
    for (const item of w.trialEnded) w.events.push({ type: 'trialEnd', item, x: w.player.x, y: w.player.y - PLAYER_HURT_Y });
    delete w.trialEnded;
  }
  // Gone down the lift (or onto the hub's conveyor): nothing moves any more.
  if (w.won || w.leftHub) {
    w.tick++;
    return;
  }
  if (w.intro) {
    stepIntro(w, w.intro, input);
    w.tick++;
    return;
  }
  // The Mostrador is the one place in the building where nobody shoots.
  if (w.room.kind === 'hub') input = { ...input, fire: false, reload: false, useItem: false, debugPattern: undefined };
  // Once down, the toaster lies there: the room goes on without it.
  const ox = w.player.x;
  const oy = w.player.y;
  // The Móvil Reacondicionado: switched off, nothing it presses does anything.
  input = phoneBattery(w, input);
  updatePlayer(w, w.over ? { ...NO_INPUT, aimX: w.player.x + Math.cos(w.player.aim), aimY: w.player.y - HAND_HEIGHT + Math.sin(w.player.aim) } : input);
  // Queue tapes: the side the toaster was on is the side it stays on.
  holdTapes(w, ox, oy);
  if (input.useItem && !w.over) useActive(w);
  // On hold (Música de Espera) enemies, their bullets and their attacks stand still. A boss does
  // not: it (and everything in its room) goes in slow motion, its bullets at HOLD_BOSS_SCALE of
  // their speed and its own thinking every other tick.
  const onHold = w.holdT > 0;
  const slowed = onHold && w.enemies.some((e) => e.def.brain.kind === 'boss' && e.state !== 'dying');
  const held = onHold && !slowed;
  const paused = held || (slowed && w.tick % 2 === 1);
  if (onHold) {
    w.holdT = Math.max(0, w.holdT - DT);
    if (w.holdT === 0) w.events.push({ type: 'holdEnd' });
  }
  if (input.debugPattern && !w.over) {
    const def = PATTERNS[input.debugPattern];
    const d = w.dummies[0];
    if (def && d) {
      const y = d.y - 20;
      firePattern(w, def, d.x, y, Math.atan2(w.player.y - HAND_HEIGHT - y, w.player.x - d.x), { telegraph: ENEMY_TELEGRAPH, source: d.id, by: 'maniqui', height: 20 });
    }
  }
  if (!paused) updateEmitters(w);
  if (isRolling(w.player) && !w.over) rollCut(w);
  if (isRolling(w.player) && !w.over) rollBlades(w);
  updateSole(w, ox, oy);
  updateGadgets(w);
  updateSwings(w);
  updateBullets(w, held, slowed ? HOLD_BOSS_SCALE : 1);
  if (w.pendingBullets?.length) {
    w.bullets.push(...w.pendingBullets);
    w.pendingBullets = [];
  }
  chargePlans(w);
  updateDarts(w);
  updateClocks(w);
  updateProps(w);
  if (!paused) updateSlides(w);
  if (!paused) {
    updateFrost(w);
    dryPuddles(w);
  }
  if (!paused) updateInk(w);
  reapEnemies(w);
  updateDummies(w);
  if (!paused) updateEnemies(w);
  // Enemies that fell during their own update (a boss's relays when it reboots or goes down).
  reapEnemies(w);
  if (!paused) updateConveyors(w);
  if (!paused) {
    updateCrates(w);
    updateClauses(w);
  }
  if (input.interact && !w.over) interact(w);
  updatePickups(w);
  updateRestock(w);
  updateDoors(w);
  if (w.suggestion) checkSuggestion(w, false);
  // The Mochila's parcel: in the boss's room, as soon as it has finished introducing itself.
  if (w.floor?.visit && w.room.kind === 'boss' && !w.intro && !w.over && deliver(w.floor.visit)) payErrand(w, w.floor.visit, w.player.x, w.player.y);
  if (!w.intro && !w.over && !w.won && termLeft(w.floor?.visit)) w.floor!.visit!.savedT! += DT;
  updateLift(w);
  updateBelt(w);
  updateExits(w);
  settleOffLow(w);
  w.tick++;
}

/**
 * M14b (h7): a roll cut short on top of something low (the rollers of a belt bite, a crate lands, a
 * transfer, the end of the run) puts the toaster down beside it, never on it nor inside it.
 */
function settleOffLow(w: World): void {
  const p = w.player;
  if (isRolling(p) || !onLowProp(w, p)) return;
  const out = freeSpot(w, p.x, p.y, p.def.footRadius);
  p.x = out.x;
  p.y = out.y;
}

/** Problems that must never happen; the bot fails if this returns anything. */
export function checkInvariants(w: World): string[] {
  const errs: string[] = [];
  const p = w.player;
  for (const [k, v] of Object.entries({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, aim: p.aim })) {
    if (!Number.isFinite(v)) errs.push(`player.${k} is ${v}`);
  }
  if (p.x < 0 || p.y < 0 || p.x > w.room.w || p.y > w.room.h) errs.push(`player outside the room at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  const box = playerFeetBox(p, p.def.footRadius - 0.5);
  const walls: Rect[] = [];
  wallRectsNear(w.room, box, walls);
  if (walls.some((r) => overlaps(r, box))) errs.push(`player inside a wall at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  // Rolling over a low counter is the one way into a prop (PropDef.low).
  if (w.room.props.some((pr) => overlaps(pr.box, box) && !(pr.def.low && isRolling(p)))) errs.push(`player inside a prop at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  if (!Number.isInteger(p.hp) || p.hp < 0 || p.hp > p.def.maxHp) errs.push(`player hp out of range: ${p.hp}`);
  if (p.hp === 0 && !w.over) errs.push('player has no life but the run is not over');
  if (!Number.isInteger(p.shield) || p.shield < 0 || p.shield > SHIELD_MAX) errs.push(`player shield out of range: ${p.shield}`);
  if (!Number.isInteger(p.surge) || p.surge < 0 || p.surge > SURGE_VALUE) errs.push(`player surge out of range: ${p.surge}`);
  if (p.weapon.ammo < 0 || p.weapon.ammo > p.weapon.def.magazine) errs.push(`ammo out of range: ${p.weapon.ammo}`);
  if (w.bullets.length > 2000) errs.push(`too many bullets: ${w.bullets.length}`);
  for (const b of w.bullets) if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) errs.push(`bullet ${b.id} has invalid position`);
  for (const k of w.pickups) if (!Number.isFinite(k.x) || !Number.isFinite(k.y) || (!k.flying && isWallAt(w.room, k.x, k.y))) errs.push(`pickup ${k.id} lost at ${k.x},${k.y}`);
  if (w.pickups.length > 500) errs.push(`too many pickups: ${w.pickups.length}`);
  for (const en of w.enemies) {
    if (isDead(en) && !(en.state === 'dying' && en.t <= en.until + DT)) errs.push(`enemy ${en.id} is dead but still in the world`);
    if (en.state === 'dying' && !isDead(en)) errs.push(`enemy ${en.id} is coming apart with life left`);
    if (!Number.isFinite(en.x) || !Number.isFinite(en.y)) errs.push(`enemy ${en.id} has invalid position`);
    const eb = playerFeetBox(en, en.def.footRadius - 0.5);
    const ew: Rect[] = [];
    wallRectsNear(w.room, eb, ew);
    if (ew.some((r) => overlaps(r, eb))) errs.push(`enemy ${en.id} inside a wall at ${en.x.toFixed(1)},${en.y.toFixed(1)}`);
  }
  return errs;
}

/** Compact fingerprint of the state, to check determinism. */
export function worldHash(w: World): string {
  const p = w.player;
  const parts = [w.floor?.current ?? -1, w.tick, p.x.toFixed(3), p.y.toFixed(3), p.aim.toFixed(4), p.weapon.ammo, w.bullets.length, w.nextId, w.kills];
  parts.push(p.coupons, p.tickets, w.pickups.length, p.hp, p.shield, p.surge, p.turbo ? 1 : 0, w.room.props.length, p.pet ?? 0);
  for (const pr of w.room.props) if (pr.damage || pr.tipped || pr.fallen) parts.push(pr.damage ?? 0, pr.fuse ?? -1, pr.tipped ?? '-', pr.fallen ?? '-', pr.fall?.t.toFixed(3) ?? '-');
  for (const d of w.dummies) parts.push(d.damageTaken);
  for (const en of w.enemies) parts.push(en.x.toFixed(2), en.y.toFixed(2), en.state, en.damageTaken);
  for (const f of w.frost) parts.push(f.x.toFixed(2), f.y.toFixed(2), f.t.toFixed(3));
  for (const k of w.ink) parts.push(k.x.toFixed(2), k.y.toFixed(2), k.t.toFixed(3));
  for (const c of w.conveyors) parts.push(c.id, c.dirX, c.t.toFixed(3));
  for (const d of w.crates) parts.push(d.id, d.t.toFixed(3));
  for (const s of w.steam) parts.push(s.id, s.x.toFixed(2), s.t.toFixed(3));
  for (const c of w.clocks) parts.push(c.id, c.x.toFixed(2), c.t.toFixed(3));
  for (const s of w.swings) parts.push(s.id, s.t.toFixed(3));
  for (const d of w.darts) parts.push(d.id, d.x.toFixed(2), d.t.toFixed(3));
  if (w.lift) parts.push(w.lift.x.toFixed(2), w.lift.y.toFixed(2), w.won ? 'won' : 'lift');
  if (w.finale) parts.push(w.finale.t.toFixed(3), w.won ? 'won' : 'finale');
  return parts.join('|');
}
