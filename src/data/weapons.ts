import type { WeaponDef } from './types.ts';

/**
 * The toaster's arsenal (M7: real differences, measured with `node tools/armas.ts`). The Secador
 * hits hard per bullet, reaches furthest and is the most accurate, but deals the least per second;
 * the Grapadora is a hose of weak staples (highest rate, long magazine, long reload, mid range);
 * the Plancha does 8 per pull from close up and nothing from afar (tiny magazine).
 * M9b (7): every base damage went down a fifth (2 → 1.6, 1 → 0.8): the human found the weapons
 * too strong. Damage numbers are no longer drawn, so they need not be whole.
 */
export const WEAPONS: Record<string, WeaponDef> = {
  secador: {
    id: 'secador',
    name: 'Secador Mágnum 2200 W',
    description: 'Dispara aire caliente a presión. Despeina, quema y no cubre daños por mal uso.',
    fireRate: 2.6,
    magazine: 10,
    reloadTime: 1.2,
    spreadDeg: 3,
    bulletSpeed: 320,
    bulletLife: 1.1,
    damage: 1.6,
    bulletRadius: 3,
    recoil: 30,
    knockback: 60,
    pellets: 1,
    look: { sprite: 'arma-secador', bullet: 'bala-jugador', turn: true, sound: 'disparo', shake: 0.003 },
  },
  grapadora: {
    id: 'grapadora',
    name: 'Grapadora Táctica',
    description: 'Munición: grapas de la empresa. Ya se descontarán de tu nómina.',
    fireRate: 11,
    magazine: 33,
    reloadTime: 2.2,
    spreadDeg: 7,
    bulletSpeed: 400,
    bulletLife: 0.55,
    damage: 0.8,
    bulletRadius: 2,
    recoil: 14,
    knockback: 25,
    pellets: 1,
    look: { sprite: 'arma-grapadora', bullet: 'bala-grapa', turn: true, sound: 'grapa', shake: 0.0015 },
  },
  plancha: {
    id: 'plancha',
    quality: 'buena',
    name: 'Plancha de Vapor Turbo',
    description: 'Vapor a tres bares. Quita las arrugas, la pintura y las ganas de reclamar. No planchar la ropa puesta.',
    fireRate: 1.3,
    magazine: 4,
    reloadTime: 1.7,
    spreadDeg: 18,
    bulletSpeed: 280,
    bulletLife: 0.36,
    damage: 1.6,
    bulletRadius: 3,
    recoil: 95,
    knockback: 120,
    pellets: 5,
    look: { sprite: 'arma-plancha', bullet: 'bala-vapor', flash: 'vapor', sound: 'vapor', shake: 0.006, swell: { from: 0.75, to: 1.35, fade: 0.45 } },
  },
  /**
   * M11 (6c2), Atención al Cliente: an arc of sound waves from close up that goes through every
   * enemy in front and shoves them all back. Wins at going through and pushing; loses on reach
   * (about the iron's, half the stapler's), damage per hit (the lowest) and rate (the slowest).
   */
  megafono: {
    id: 'megafono',
    level: 5,
    name: 'Megáfono de Reclamaciones',
    description: 'Para que le oigan en la ventanilla del fondo. No le van a atender antes, pero le van a oír.',
    fireRate: 1.25,
    magazine: 6,
    reloadTime: 1.5,
    spreadDeg: 26,
    bulletSpeed: 220,
    bulletLife: 0.48,
    damage: 0.7,
    bulletRadius: 4,
    recoil: 60,
    knockback: 140,
    pellets: 7,
    bullets: { pierce: 99 },
    look: { sprite: 'arma-megafono', bullet: 'bala-onda', turn: true, sound: 'megafono', shake: 0.005, swell: { from: 0.9, to: 1.8, fade: 0.6 } },
  },
  /**
   * M11 (6c1), Atención al Cliente: bursts of three sticky price labels. Every label that hurts
   * stays stuck on the enemy and the third one in a row on the same one, «Rebajado», goes off
   * round it. Wins on piling damage onto one (the only one that blows up); loses on damage per
   * label (half the dryer's), the shortest magazine in seconds and spreading over many (labels on
   * different enemies never add up).
   */
  etiquetadora: {
    id: 'etiquetadora',
    level: 5,
    name: 'Etiquetadora de Precios',
    description: 'Tres etiquetas y el precio baja solo. Ningún artículo rebajado admite devolución.',
    fireRate: 8,
    burst: { shots: 3, pause: 0.32 },
    magazine: 9,
    reloadTime: 1.3,
    spreadDeg: 4,
    bulletSpeed: 300,
    bulletLife: 0.75,
    damage: 0.85,
    bulletRadius: 2,
    recoil: 10,
    knockback: 15,
    pellets: 1,
    bullets: { tag: { need: 3, mul: 3.5, radius: 26, time: 3 } },
    look: { sprite: 'arma-etiquetadora', bullet: 'bala-etiqueta', turn: true, sound: 'etiqueta', shake: 0.0015 },
  },
  /**
   * M13 (3): the Batidora de Vaso's starting weapon. Bursts of frozen orange juice cubes, two a
   * pull: the most bullets in the air of all, but they melt before they get anywhere (about the
   * iron's reach), and they spread the widest of all.
   */
  picahielos: {
    id: 'picahielos',
    name: 'Picahielos Turbo',
    description: 'Cubitos de zumo de naranja, de dos en dos. Del zumo, solo el color: el resto es «sabor natural».',
    fireRate: 8,
    magazine: 17,
    reloadTime: 2,
    spreadDeg: 28,
    bulletSpeed: 300,
    bulletLife: 0.34,
    damage: 0.75,
    bulletRadius: 2,
    recoil: 12,
    knockback: 20,
    pellets: 2,
    look: { sprite: 'arma-picahielos', bullet: 'bala-cubito-zumo', sound: 'picahielos', shake: 0.0012 },
  },
  /**
   * M13 (4): the Plancha de Vapor's starting weapon. Short sprays of starch, two drops a pull,
   * that leave whatever they hit stiff (at three quarters of its pace for a second). Wins at slowing (no other
   * weapon does); loses on damage per second (the weakest of all, even under the Secador): her
   * damage is in the steam.
   */
  almidon: {
    id: 'almidon',
    // Once the Plancha is unlocked, others can find it from floor 3 up (weaponPool).
    level: 3,
    name: 'Pulverizador de Almidón',
    description: 'Almidón aroma «Brisa de Limón». Deja tieso a cualquiera. No huele a limón ni a brisa.',
    fireRate: 3.5,
    magazine: 10,
    reloadTime: 2,
    spreadDeg: 16,
    bulletSpeed: 240,
    bulletLife: 0.43,
    damage: 0.75,
    bulletRadius: 3,
    recoil: 18,
    knockback: 15,
    pellets: 2,
    bullets: { slow: { mul: 0.75, time: 1, look: 'starch' } },
    look: { sprite: 'arma-almidon', bullet: 'bala-almidon', flash: 'vapor', sound: 'almidon', shake: 0.001, swell: { from: 0.8, to: 1.25, fade: 0.35 } },
  },
  /**
   * M13 (6): the Móvil Reacondicionado's starting weapon. Notifications nobody asked for: slow
   * little bubbles that chase the nearest enemy for two seconds. The only one that seeks, and the
   * slowest bullets of all (they take their time getting there, and can be outrun).
   */
  notificaciones: {
    id: 'notificaciones',
    // Once the Móvil is unlocked, others can find it from floor 2 up (weaponPool).
    level: 2,
    name: 'Notificaciones Push',
    description: 'Llegan aunque las desactives. Te encuentran aunque te escondas. «¿Permitir?» no era una pregunta.',
    fireRate: 3.2,
    magazine: 14,
    reloadTime: 1.5,
    spreadDeg: 12,
    bulletSpeed: 150,
    bulletLife: 2.2,
    // 1 a bubble and 12 a magazine: the bot won floor 1 18 % of the time (the toaster, 32 %), with
    // rooms 5 s slower; slow bullets that chase lose time getting there (tools/medir-personajes.ts).
    damage: 1.4,
    bulletRadius: 3,
    recoil: 10,
    knockback: 20,
    pellets: 1,
    bullets: { homing: { turnDeg: 260, time: 2.2, range: 150 } },
    look: { sprite: 'arma-notificaciones', bullet: 'bala-notificacion', sound: 'notificacion', shake: 0.001 },
  },
  /**
   * M14 (l4b): only the reward of «Fin de la garantía» (the true ending): the Servicio Técnico's
   * own tool. Slow drops of molten tin; the ones that miss stay stuck where they land, a few
   * seconds, and burn whatever walks into them. Wins at holding a doorway; loses on bullet speed
   * (slow drops) and reach.
   */
  soldador: {
    id: 'soldador',
    name: 'Soldador de Estaño',
    description: 'La herramienta del técnico. Las gotas que fallan se quedan donde caen, como las piezas que sobran.',
    fireRate: 2.7,
    magazine: 10,
    reloadTime: 1.4,
    spreadDeg: 5,
    bulletSpeed: 230,
    bulletLife: 0.95,
    damage: 1.7,
    bulletRadius: 2,
    recoil: 8,
    knockback: 4,
    pellets: 1,
    bullets: { stick: { time: 3 } },
    look: { sprite: 'arma-soldador', bullet: 'bala-estano', sound: 'soldador', shake: 0.0015 },
  },
  /**
   * M14 (l4b): only the reward of «Toda la gama» (winning with all five products). Fast infrared
   * pulses that go through one enemy, and one in five hits «the right channel» for three times
   * the damage. Wins on bullet speed (the fastest) and critical hits (the only one); loses on
   * push (light does not shove).
   */
  mando: {
    id: 'mando',
    name: 'Mando Universal',
    description: 'Controla todos los aparatos de la casa. A veces, incluso el que apuntabas.',
    fireRate: 5,
    magazine: 20,
    reloadTime: 1.2,
    spreadDeg: 4,
    bulletSpeed: 500,
    bulletLife: 0.55,
    damage: 0.9,
    bulletRadius: 1.5,
    recoil: 6,
    knockback: 6,
    pellets: 1,
    bullets: { pierce: 1, crit: { chance: 0.2, mul: 3 } },
    look: { sprite: 'arma-mando', bullet: 'bala-infrarrojo', turn: true, sound: 'mando', shake: 0.001 },
  },
  /**
   * M14 (v1), floor 1: kernels that pop where they end into a ring of popcorn. The popcorn spares
   * whoever the kernel hit: it wins against a crowd (and behind cover), and loses one on one (the
   * kernel alone is little more than the dryer's).
   */
  palomitera: {
    id: 'palomitera',
    name: 'Palomitera de Fiesta',
    description: 'Entra un grano y sale una sesión doble. El cubo grande cuesta más que la película.',
    fireRate: 2,
    magazine: 8,
    reloadTime: 1.6,
    spreadDeg: 8,
    bulletSpeed: 240,
    bulletLife: 0.62,
    damage: 2.4,
    bulletRadius: 2.5,
    recoil: 35,
    knockback: 35,
    pellets: 1,
    bullets: { pop: { count: 6, mul: 0.35, life: 0.32, speed: 190 } },
    look: { sprite: 'arma-palomitera', bullet: 'bala-maiz', sound: 'palomitera', shake: 0.002 },
  },
  /**
   * M14 (v1), floor 2: discs that go through everyone and come back, hurting twice. Three of them:
   * stand where they come back and there is no reloading. Wins at going there and back; loses on
   * magazine (the shortest of all in discs) and on damage per hit.
   */
  videoclub: {
    id: 'videoclub',
    level: 2,
    name: 'Videoclub a Domicilio',
    description: 'Los discos vuelven solos, dentro de plazo. El recargo por demora lo paga el que está en medio.',
    fireRate: 2.5,
    magazine: 3,
    reloadTime: 1,
    spreadDeg: 3,
    bulletSpeed: 300,
    bulletLife: 0.46,
    damage: 1.2,
    bulletRadius: 4,
    recoil: 18,
    knockback: 30,
    pellets: 1,
    bullets: { recall: { speed: 1.2 } },
    look: { sprite: 'arma-videoclub', bullet: 'bala-disco', sound: 'disco', shake: 0.0015 },
  },
  /**
   * M14 (v1), floor 2: a multi-plug with bare wires. Its sparks jump from whoever they hit to two
   * more. Wins on enemies that stand together, wherever they are; loses on push (none to speak of)
   * and against a single one.
   */
  ladron: {
    id: 'ladron',
    level: 2,
    name: 'Ladrón de Cinco Tomas',
    description: 'Donde enchufa uno, se quedan sin luz todos. Se llama ladrón por algo.',
    fireRate: 4,
    magazine: 12,
    reloadTime: 1.5,
    spreadDeg: 6,
    bulletSpeed: 420,
    bulletLife: 0.52,
    damage: 1.25,
    bulletRadius: 2,
    recoil: 8,
    knockback: 5,
    pellets: 1,
    bullets: { arc: { jumps: 2, range: 80, mul: 0.6 } },
    look: { sprite: 'arma-ladron', bullet: 'bala-chispazo', turn: true, sound: 'chispazo', shake: 0.0015 },
  },
  /**
   * M14 (v1), floor 3: gumballs that bounce three times, each time harder. Wins on bounces (round
   * corners and behind cover) and on how far they get; loses on aim once they start bouncing and on
   * damage if they do not.
   */
  chicles: {
    id: 'chicles',
    level: 3,
    name: 'Máquina de Chicles',
    description: 'Rebotan en todo menos en el bolsillo. El regalo de la bola dorada lleva agotado desde 1994.',
    fireRate: 3,
    magazine: 12,
    reloadTime: 1.8,
    spreadDeg: 7,
    bulletSpeed: 260,
    bulletLife: 1.6,
    damage: 1.6,
    bulletRadius: 3.5,
    recoil: 20,
    knockback: 45,
    pellets: 1,
    bullets: { bounce: 3, rise: { step: 0.35, max: 3 } },
    look: { sprite: 'arma-chicles', bullet: 'bala-chicle', sound: 'chicle', shake: 0.0018 },
  },
  /**
   * M14 (v1), floor 4: hold the trigger to build up pressure, let go to fire. Wins on damage of one
   * bullet (by far); loses on rate and on magazine, and a hurried shot is worth a quarter.
   */
  cafetera: {
    id: 'cafetera',
    level: 4,
    name: 'Cafetera de 19 Bares',
    description: 'Mantenga pulsado y no mire la válvula. El manual recomienda usarla desde otra habitación.',
    fireRate: 3,
    pressure: { time: 0.75, min: 0.25, hold: 0.6, pierce: 2 },
    magazine: 5,
    reloadTime: 1.6,
    spreadDeg: 3,
    bulletSpeed: 400,
    bulletLife: 0.75,
    damage: 5.8,
    bulletRadius: 4,
    recoil: 110,
    knockback: 130,
    pellets: 1,
    look: { sprite: 'arma-cafetera', bullet: 'bala-cafe', turn: true, flash: 'vapor', sound: 'cafetera', shake: 0.005 },
  },
  /**
   * M14 (v2), floor 1: a battery pepper mill that has to get going: at first a grain now and then, at
   * full speed the highest rate of all. Wins for whoever holds the trigger down (and has a long magazine to
   * do it); loses on the first second, on damage per grain (the lowest) and on the longest reload.
   */
  molinillo: {
    id: 'molinillo',
    name: 'Molinillo a Pilas',
    description: 'Lleva seis pilas y una linterna que nadie pidió. Tarda en arrancar, como todos a primera hora.',
    fireRate: 13,
    spin: { from: 0.25, up: 1, down: 0.8 },
    magazine: 42,
    reloadTime: 2.6,
    spreadDeg: 11,
    bulletSpeed: 350,
    bulletLife: 0.62,
    damage: 0.56,
    bulletRadius: 1.8,
    recoil: 11,
    knockback: 12,
    pellets: 1,
    look: { sprite: 'arma-molinillo', bullet: 'bala-pimienta', turn: true, sound: 'molinillo', shake: 0.0012 },
  },
  /**
   * M14 (v2), floor 2: souvenir magnets. Whoever they hit drags the others towards it: it gathers a
   * crowd for whatever comes next. Wins on putting them together (the only one that pulls instead of
   * pushing); loses on push and, against a single enemy, has nothing to add.
   */
  imanes: {
    id: 'imanes',
    level: 2,
    name: 'Imanes de Nevera',
    description: 'Recuerdo de una playa y de tres pizzerías. Todo acaba pegado en la misma puerta.',
    fireRate: 2.8,
    magazine: 9,
    reloadTime: 1.3,
    spreadDeg: 4,
    bulletSpeed: 290,
    bulletLife: 0.85,
    damage: 1.65,
    bulletRadius: 3.5,
    recoil: 22,
    knockback: 0,
    pellets: 1,
    bullets: { pull: { range: 110, force: 260 } },
    look: { sprite: 'arma-imanes', bullet: 'bala-iman', sound: 'iman', shake: 0.0018 },
  },
  /**
   * M14 (v2), floor 3: short blasts of powder that put out the enemy bullets in their way. Wins as a
   * shield (the only one that does it by shooting); loses on reach (about the iron's) and on accuracy.
   */
  extintor: {
    id: 'extintor',
    level: 3,
    name: 'Extintor Caducado',
    description: 'Última revisión: 2009. Apaga lo que le echen, menos las llamadas de la aseguradora.',
    fireRate: 4,
    magazine: 12,
    reloadTime: 2,
    spreadDeg: 22,
    bulletSpeed: 230,
    bulletLife: 0.5,
    damage: 0.95,
    bulletRadius: 5,
    recoil: 45,
    knockback: 45,
    pellets: 2,
    bullets: { quench: 2 },
    look: { sprite: 'arma-extintor', bullet: 'bala-polvo', flash: 'vapor', sound: 'extintor', shake: 0.002, swell: { from: 0.7, to: 1.4, fade: 0.5 } },
  },
  /**
   * M14 (v2), floor 4 (Oficinas Centrales): somebody's lunch from the shared fridge. It flies over
   * everything to the spot aimed at, bursts and leaves a cloud that goes on hurting. Wins behind
   * cover and on ground nobody should tread; loses on speed (it can be walked out of) and on rate.
   */
  taper: {
    id: 'taper',
    level: 4,
    name: 'Táper Olvidado',
    description: 'Nevera de la oficina, balda del fondo. Lleva nombre, fecha y, desde hace poco, vida propia.',
    // (With 2.9, 0.45 and 24 px the bot cleared rooms in half the time of any other weapon.)
    fireRate: 1.3,
    lob: { radius: 20, cloud: { r: 22, life: 2.4, damage: 0.42, tick: 0.4 } },
    magazine: 4,
    reloadTime: 1.9,
    spreadDeg: 4,
    bulletSpeed: 235,
    bulletLife: 0.92,
    damage: 2.35,
    bulletRadius: 4,
    recoil: 30,
    knockback: 40,
    pellets: 1,
    look: { sprite: 'arma-taper', bullet: 'bala-taper', sound: 'taper', shake: 0.0015 },
  },
  /**
   * M14 (v2), floor 5 (Atención al Cliente): every hit is charged on the spot and again in four
   * instalments. Wins on hit and hide (what is charged keeps coming, whoever it is and wherever it goes); loses on
   * damage per hit and on getting anyone off your back now.
   */
  datafono: {
    id: 'datafono',
    level: 5,
    name: 'Datáfono sin Contacto',
    description: 'Cuatro cómodos plazos, sin intereses para quien cobra. Acerque la tarjeta. Más.',
    fireRate: 3,
    magazine: 10,
    reloadTime: 1.4,
    spreadDeg: 4,
    bulletSpeed: 340,
    bulletLife: 0.75,
    damage: 0.75,
    bulletRadius: 3,
    recoil: 12,
    knockback: 15,
    pellets: 1,
    bullets: { owe: { times: 4, every: 0.5, mul: 0.3 } },
    look: { sprite: 'arma-datafono', bullet: 'bala-recibo', turn: true, sound: 'datafono', shake: 0.0012 },
  },
  /**
   * M14 (v3), floor 1: two pegs that open out with a line between them, the washing still on it. The line
   * goes through everyone it sweeps. Wins against a row of them; loses in a room full of furniture (a peg
   * that stops takes the line down) and on reach.
   */
  tendedero: {
    id: 'tendedero',
    name: 'Tendedero Extensible',
    description: 'Dos pinzas y la colada por medio. La comunidad solo prohíbe la fachada.',
    fireRate: 2,
    cord: { fanDeg: 30, mul: 2.5 },
    magazine: 8,
    reloadTime: 1.6,
    spreadDeg: 3,
    bulletSpeed: 250,
    bulletLife: 0.86,
    damage: 0.95,
    bulletRadius: 2.5,
    recoil: 25,
    knockback: 45,
    pellets: 2,
    look: { sprite: 'arma-tendedero', bullet: 'bala-pinza', turn: true, sound: 'tendedero', shake: 0.0018 },
  },
  /**
   * M14 (v3), floor 2: a barcode scanner. The same item again and again goes up in price: every hit in a
   * row does more. Wins on whoever lasts (the bosses); loses against a crowd, where the count never climbs,
   * and whenever it has to stop.
   */
  lector: {
    id: 'lector',
    level: 2,
    name: 'Lector de Códigos',
    description: 'Cada vez que lo pasa, el precio sube. Error en caja. Siempre a favor de la caja.',
    fireRate: 6,
    magazine: 18,
    reloadTime: 1.5,
    spreadDeg: 3,
    bulletSpeed: 440,
    bulletLife: 0.6,
    damage: 0.66,
    bulletRadius: 2,
    recoil: 5,
    knockback: 8,
    pellets: 1,
    bullets: { focus: { step: 0.15, max: 10, time: 1.4 } },
    look: { sprite: 'arma-lector', bullet: 'bala-codigo', turn: true, sound: 'lector', shake: 0.0009 },
  },
  /**
   * M14 (v3), floor 3 (the toy shop): sucker darts that stay on the floor and have to be picked up. Wins
   * for whoever dares to go and get them (there is no reloading then); loses for whoever does not: six
   * darts and the second longest reload.
   */
  dardos: {
    id: 'dardos',
    level: 3,
    name: 'Dardos de Ventosa',
    description: 'Incluye seis dardos. Los seis están debajo del sofá. A partir de 3 años.',
    fireRate: 2.8,
    fetch: { time: 8, reach: 15 },
    magazine: 6,
    reloadTime: 2.1,
    spreadDeg: 4,
    bulletSpeed: 350,
    bulletLife: 0.66,
    damage: 2.3,
    bulletRadius: 2.5,
    recoil: 22,
    knockback: 55,
    pellets: 1,
    look: { sprite: 'arma-dardos', bullet: 'bala-dardo', turn: true, sound: 'dardo', shake: 0.0016 },
  },
  /**
   * M14 (v3), floor 4 (the offices): capsules from the pneumatic post that hit harder the further they
   * have flown. Wins from the other end of the room; loses on anyone who has got close.
   */
  tubo: {
    id: 'tubo',
    level: 4,
    name: 'Tubo Neumático',
    description: 'Correo interno de 1974. Cuanto más lejos va, más urgente es. Al de al lado, por favor, se le habla.',
    fireRate: 2.2,
    magazine: 7,
    reloadTime: 1.5,
    spreadDeg: 3,
    bulletSpeed: 390,
    bulletLife: 1,
    damage: 1.4,
    bulletRadius: 3.5,
    recoil: 40,
    knockback: 50,
    pellets: 1,
    bullets: { far: { mul: 2.8, over: 260 } },
    look: { sprite: 'arma-tubo', bullet: 'bala-capsula', turn: true, flash: 'vapor', sound: 'tubo', shake: 0.0022 },
  },
  /**
   * M14 (v3): only the reward of «Don de gentes» (helping three visitors). Every pull is a spin: nearly
   * half pay one coin, the rest three, a fat one that goes through, or the jackpot all round. Wins on
   * luck (and on the jackpot in a crowd); loses on never knowing what is coming.
   */
  tragaperras: {
    id: 'tragaperras',
    name: 'Tragaperras de Bar',
    description: 'La casa siempre gana. Por una vez, la casa la lleva usted en la mano.',
    fireRate: 2.6,
    reels: [
      { id: 'nada', weight: 46, count: 1, fanDeg: 0, mul: 1 },
      { id: 'cerezas', weight: 30, count: 3, fanDeg: 9, mul: 0.8 },
      { id: 'campana', weight: 17, count: 1, fanDeg: 0, mul: 2.8, pierce: 3, size: 1.8 },
      { id: 'siete', weight: 7, count: 14, fanDeg: 360, mul: 1.3 },
    ],
    magazine: 10,
    reloadTime: 1.5,
    spreadDeg: 4,
    bulletSpeed: 310,
    bulletLife: 0.8,
    damage: 1.2,
    bulletRadius: 3,
    recoil: 20,
    knockback: 35,
    pellets: 1,
    look: { sprite: 'arma-tragaperras', bullet: 'bala-moneda', sound: 'tragaperras', shake: 0.0018 },
  },
  /**
   * M14 (v4), floor 1: an electric fly swatter. It fires nothing: it swings, in front, and what comes
   * flying goes back where it came from. Wins on damage per second and on turning their own bullets
   * against them; loses on reach (the shortest of all, by far): you have to be there.
   */
  raqueta: {
    id: 'raqueta',
    name: 'Raqueta Matamoscas',
    description: 'Tres mil voltios y ninguna homologación. Devuelve todo menos el dinero.',
    fireRate: 2.4,
    swing: { reach: 50, arcDeg: 130, time: 0.12, bat: 1.1 },
    magazine: 9,
    reloadTime: 1.1,
    spreadDeg: 3,
    bulletSpeed: 250,
    bulletLife: 0.2,
    damage: 2.7,
    bulletRadius: 4,
    recoil: -55,
    knockback: 120,
    pellets: 1,
    look: { sprite: 'arma-raqueta', bullet: 'bala-voltio', sound: 'raqueta', shake: 0.002 },
  },
  /**
   * M14 (v4), floor 2: travel alarm clocks that stay on whoever they hit, or where they land, until the
   * weapon reloads: then they all ring, and go off. Wins on one big bang when it suits (on a group, on a
   * doorway); loses on the wait, and on damage until then.
   */
  despertador: {
    id: 'despertador',
    level: 2,
    name: 'Despertador con Repetición',
    description: 'Cinco minutos más. Y cinco más. Suenan todos a la vez, al recargar, como en casa.',
    fireRate: 2.7,
    snooze: { radius: 30, mul: 2.4, time: 12 },
    magazine: 6,
    reloadTime: 1.6,
    spreadDeg: 5,
    bulletSpeed: 270,
    bulletLife: 0.8,
    damage: 0.75,
    bulletRadius: 3.5,
    recoil: 16,
    knockback: 20,
    pellets: 1,
    look: { sprite: 'arma-despertador', bullet: 'bala-despertador', sound: 'despertador', shake: 0.0012 },
  },
  /**
   * M14 (v4), floor 3 (the toy shop): a yo-yo. It stays out for as long as the trigger is held, goes
   * wherever it is aimed and hits whoever it touches, over and over. Wins for whoever can aim with one hand and
   * dodge with the other (everyone in its way, round corners); loses on reach and on push.
   */
  yoyo: {
    id: 'yoyo',
    level: 3,
    name: 'Yoyó de Campeonato',
    description: 'Subcampeón provincial, 1989. El hilo es el original. Los nudos, también.',
    fireRate: 4,
    leash: { rate: 1 },
    magazine: 16,
    reloadTime: 1.4,
    spreadDeg: 3,
    bulletSpeed: 330,
    bulletLife: 0.42,
    damage: 1.35,
    bulletRadius: 5,
    recoil: 0,
    knockback: 12,
    pellets: 1,
    look: { sprite: 'arma-yoyo', bullet: 'bala-yoyo', sound: 'yoyo', shake: 0.0008 },
  },
  /**
   * M14 (v4), floor 4 (the offices): the meeting room's laser pointer. A beam: it is there as soon as it is
   * fired, and it comes off the first wall. Wins on speed (there is nothing to lead) and round corners; loses
   * on damage per second and on push (none).
   */
  puntero: {
    id: 'puntero',
    level: 4,
    name: 'Puntero Láser de Reunión',
    description: 'Siguiente diapositiva, siguiente, siguiente... Esto podría haber sido un correo.',
    fireRate: 10,
    ray: true,
    magazine: 30,
    reloadTime: 1.6,
    spreadDeg: 3,
    bulletSpeed: 850,
    bulletLife: 0.4,
    damage: 0.56,
    bulletRadius: 1.5,
    recoil: 2,
    knockback: 4,
    pellets: 1,
    bullets: { bounce: 1 },
    look: { sprite: 'arma-puntero', bullet: 'bala-puntero', sound: 'puntero', shake: 0.0005 },
  },
  /**
   * M14 (v4), floor 5 (Atención al Cliente): the handset off the wall. Whoever is nearly done is hung up on:
   * a hit that would leave it with less than three tenths of its life is the last. Wins on finishing
   * off (the only one that does); loses on everything that comes before.
   */
  telefono: {
    id: 'telefono',
    level: 5,
    name: 'Teléfono de Góndola',
    description: 'Cuando la conversación se alarga, cuelga. Usted no, él.',
    fireRate: 3.2,
    magazine: 11,
    reloadTime: 1.5,
    spreadDeg: 4,
    bulletSpeed: 330,
    bulletLife: 0.78,
    damage: 1.25,
    bulletRadius: 3,
    recoil: 14,
    knockback: 30,
    pellets: 1,
    bullets: { cutoff: { below: 0.3, boss: 1.5 } },
    look: { sprite: 'arma-telefono', bullet: 'bala-tono', turn: true, sound: 'telefono', shake: 0.0014 },
  },
  /**
   * M14 (p5): only what the Cajero Automático pays. A piggy bank whose rounds earn interest: the fuller it is,
   * the faster it fills by itself, even put away. Wins for whoever fires in bursts and never breaks it open;
   * loses for whoever does: the second longest reload.
   */
  hucha: {
    id: 'hucha',
    level: 3,
    name: 'Hucha de Cerdito',
    description: 'Si no la toca, engorda. El único producto del banco que da intereses de verdad.',
    fireRate: 6,
    interest: { rate: 0.12 },
    magazine: 28,
    reloadTime: 2.5,
    spreadDeg: 6,
    bulletSpeed: 330,
    bulletLife: 0.8,
    damage: 0.95,
    bulletRadius: 2.5,
    recoil: 12,
    knockback: 20,
    pellets: 1,
    look: { sprite: 'arma-hucha', bullet: 'bala-centimo', sound: 'hucha', shake: 0.0013 },
  },
};

/** Weapons the toaster can find, in the order a floor hands them out (seeded shuffle). */
export const FINDABLE_WEAPONS: readonly string[] = [
  'grapadora', 'plancha', 'megafono', 'etiquetadora', 'soldador', 'mando', 'palomitera', 'videoclub', 'ladron', 'chicles', 'cafetera',
  'molinillo', 'imanes', 'extintor', 'taper', 'datafono',
  'tendedero', 'lector', 'dardos', 'tubo', 'tragaperras',
  'raqueta', 'despertador', 'yoyo', 'puntero', 'telefono', 'hucha',
];

/**
 * The findable weapons floor `level` can hand out: its own and the lower floors' (like itemsUpTo).
 * `extra` adds more (the starting weapons of unlocked characters, see weaponPool in
 * src/sim/world.ts) after them, once each and by the same floor rule.
 */
export function weaponsUpTo(level: number, extra: readonly string[] = []): string[] {
  const ids = [...FINDABLE_WEAPONS, ...extra.filter((id, i) => !FINDABLE_WEAPONS.includes(id) && extra.indexOf(id) === i && WEAPONS[id])];
  return ids.filter((id) => (WEAPONS[id]!.level ?? 1) <= level);
}
