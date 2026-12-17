import type { ActiveItemDef, PassiveItemDef } from './types.ts';

/**
 * Passive items (floor 1, then floor 2's, which carry `level: 2`). Each one is just a modifier (src/sim/mods.ts): stat changes and
 * bullet behaviours. Damage changes by percentages (M9b (7): items raise stats less than they did,
 * and nothing adds whole points of damage any more: +1 was +50 % on the Secador and +100 % on a staple).
 * Almost every item gives something and takes something, so a build is a set of trade-offs.
 */
export const ITEMS: Record<string, PassiveItemDef> = {
  pila: {
    id: 'pila',
    name: 'Pila Casi Agotada',
    description: 'Dura lo que un contrato temporal. Después, nada.',
    sprite: 'objeto-pila',
    // Fires faster, but the magazine runs out sooner.
    mod: { id: 'pila', stats: [{ stat: 'fireRate', mul: 1.2 }, { stat: 'magazine', mul: 0.7 }] },
  },
  manual: {
    id: 'manual',
    name: 'Manual en Chino',
    description: 'Nadie sabe por qué funciona. Tampoco el fabricante.',
    sprite: 'objeto-manual',
    // Bullets bounce off walls twice.
    mod: { id: 'manual', stats: [{ stat: 'bulletLife', mul: 1.3 }], bullets: { bounce: 2 } },
  },
  garantia: {
    id: 'garantia',
    quality: 'buena',
    name: 'Garantía Extendida',
    description: 'Cubre todo excepto lo que te pase. La letra pequeña no se puede leer: forma parte del servicio.',
    sprite: 'objeto-garantia',
    // One more heart (it comes full).
    mod: { id: 'garantia', stats: [{ stat: 'maxHp', add: 2 }] },
  },
  regleta: {
    id: 'regleta',
    name: 'Regleta Sin Tierra',
    description: 'Seis enchufes y un solo contrato de luz. Lo que salte después no está cubierto.',
    sprite: 'objeto-regleta',
    // One more bullet per shot, more spread, a little slower.
    mod: { id: 'regleta', stats: [{ stat: 'pellets', add: 1 }, { stat: 'spreadDeg', add: 6 }, { stat: 'fireRate', mul: 0.55 }] },
  },
  tarjeta: {
    id: 'tarjeta',
    name: 'Tarjeta de Socio',
    description: 'Te sigue a todas partes. Como los correos de la tienda.',
    sprite: 'objeto-tarjeta',
    // Bullets turn towards the nearest enemy for a moment; slightly slower bullets.
    mod: { id: 'tarjeta', stats: [{ stat: 'bulletSpeed', mul: 0.9 }], bullets: { homing: { turnDeg: 220, time: 0.7, range: 110 } } },
  },
  etiqueta: {
    id: 'etiqueta',
    name: 'Etiqueta A+++',
    description: 'Eficiencia energética certificada por el propio fabricante.',
    sprite: 'objeto-etiqueta',
    // Walks faster and rolls again sooner.
    mod: { id: 'etiqueta', stats: [{ stat: 'speed', mul: 1.1 }, { stat: 'rollCooldown', mul: 0.85 }] },
  },
  alargador: {
    id: 'alargador',
    name: 'Alargador de Tres Metros',
    description: 'Llega a todas partes. Sobre todo a los tobillos.',
    sprite: 'objeto-alargador',
    // Bullets fly faster and further.
    mod: { id: 'alargador', stats: [{ stat: 'bulletLife', mul: 1.25 }, { stat: 'bulletSpeed', mul: 1.1 }] },
  },
  broca: {
    id: 'broca',
    quality: 'buena',
    name: 'Broca del Ocho',
    description: 'Para colgar un cuadro. Ya puestos, para todo lo demás.',
    sprite: 'objeto-broca',
    // Bullets go through one enemy; less knockback (they do not stop to push).
    mod: { id: 'broca', stats: [{ stat: 'knockback', mul: 0.6 }], bullets: { pierce: 1 } },
  },
  cinta: {
    id: 'cinta',
    name: 'Cinta Americana',
    description: 'Lo arregla todo durante una semana.',
    sprite: 'objeto-cinta',
    // Reloads faster.
    mod: { id: 'cinta', stats: [{ stat: 'reloadTime', mul: 0.75 }] },
  },
  resistencia: {
    id: 'resistencia',
    quality: 'buena',
    name: 'Resistencia de Recambio',
    description: 'Pieza no original. Calienta más de lo que pone en la caja.',
    sprite: 'objeto-resistencia',
    // A quarter more damage and bigger bullets, but fires slower and kicks harder (about +10 % per second).
    mod: { id: 'resistencia', stats: [{ stat: 'damage', mul: 1.3 }, { stat: 'bulletRadius', add: 1 }, { stat: 'fireRate', mul: 0.85 }, { stat: 'recoil', mul: 1.4 }] },
  },
  // ---- Floor 2 (Informática): only found from floor 2 on ----
  hinchada: {
    id: 'hinchada',
    name: 'Batería Hinchada',
    description: 'Rinde un 20 % más. Hasta que revienta. Eso no viene en la ficha técnica.',
    sprite: 'objeto-hinchada',
    // More punch, one heart less (M9b: items that take hearts away, not only give them).
    mod: { id: 'hinchada', stats: [{ stat: 'damage', mul: 1.25 }, { stat: 'maxHp', add: -2 }] },
  },
  usb: {
    id: 'usb',
    name: 'Pendrive de 2 GB',
    description: 'Cabe todo lo que no necesitas. Copiarlo tarda una tarde.',
    sprite: 'objeto-usb',
    level: 2,
    // A much longer magazine, but a slower reload.
    mod: { id: 'usb', stats: [{ stat: 'magazine', mul: 1.4 }, { stat: 'reloadTime', mul: 1.3 }] },
  },
  antivirus: {
    id: 'antivirus',
    name: 'Antivirus Gratuito',
    description: 'Te protege de todo menos de sí mismo. Gasta la mitad del procesador.',
    sprite: 'objeto-antivirus',
    level: 2,
    // One more heart, but everything else runs slower: walking and rolling again.
    mod: { id: 'antivirus', stats: [{ stat: 'maxHp', add: 2 }, { stat: 'speed', mul: 0.9 }, { stat: 'rollCooldown', mul: 1.3 }] },
  },
  permanencia: {
    id: 'permanencia',
    name: 'Contrato de Permanencia',
    description: 'Dieciocho meses de compromiso. El primero, gratis. Los otros diecisiete se cobran en salud.',
    sprite: 'objeto-permanencia',
    level: 2,
    // Much quicker on your feet and rolls, one heart less.
    mod: { id: 'permanencia', stats: [{ stat: 'speed', mul: 1.12 }, { stat: 'rollCooldown', mul: 0.7 }, { stat: 'maxHp', add: -2 }] },
  },
  hdmi: {
    id: 'hdmi',
    quality: 'buena',
    name: 'Cable HDMI Dorado',
    description: 'Mejora la imagen un 0 %. Lo pone en la caja, en letras doradas.',
    sprite: 'objeto-hdmi',
    level: 2,
    // Only good: faster bullets and half the spread.
    mod: { id: 'hdmi', stats: [{ stat: 'bulletSpeed', mul: 1.15 }, { stat: 'spreadDeg', mul: 0.6 }] },
  },
  ventilador: {
    id: 'ventilador',
    name: 'Ventilador de Portátil',
    description: 'Suena como un avión y enfría como una vela.',
    sprite: 'objeto-ventilador',
    level: 2,
    // Fires faster, but sprays wider and the bullets die sooner.
    mod: { id: 'ventilador', stats: [{ stat: 'fireRate', mul: 1.15 }, { stat: 'spreadDeg', add: 5 }, { stat: 'bulletLife', mul: 0.85 }] },
  },
  actualizacion: {
    id: 'actualizacion',
    quality: 'buena',
    name: 'Actualización Obligatoria',
    description: 'Reinicie para aplicar los cambios. Sí, ahora.',
    sprite: 'objeto-actualizacion',
    level: 2,
    // A quarter more damage, but every reload is a restart and the magazine shrinks.
    mod: { id: 'actualizacion', stats: [{ stat: 'damage', mul: 1.25 }, { stat: 'reloadTime', mul: 1.6 }, { stat: 'magazine', mul: 0.8 }] },
  },
  raton: {
    id: 'raton',
    quality: 'buena',
    name: 'Ratón Gaming RGB',
    description: 'Dieciséis millones de colores y un clic que a veces cuenta doble.',
    sprite: 'objeto-raton',
    level: 2,
    // One bullet in seven deals double damage. Only good.
    mod: { id: 'raton', bullets: { crit: { chance: 0.15, mul: 2 } } },
  },
  bateria: {
    id: 'bateria',
    name: 'Batería Externa',
    description: 'Carga cualquier cosa menos el móvil. Pesa como un ladrillo.',
    sprite: 'objeto-bateria',
    level: 2,
    // One more battery for the active item per room cleared, but it slows the toaster down.
    mod: { id: 'bateria', stats: [{ stat: 'speed', mul: 0.92 }], perks: { charge: 1 } },
  },
  cookies: {
    id: 'cookies',
    name: 'Cookies de Terceros',
    description: 'Aceptaste todas. Ahora cada enemigo te deja un regalito, y a ellos tus datos.',
    sprite: 'objeto-cookies',
    level: 2,
    // Half the enemies killed drop one more coupon. Only good (for you).
    mod: { id: 'cookies', perks: { coupons: 0.5 } },
  },
  avion: {
    id: 'avion',
    name: 'Modo Avión',
    description: 'Corta todas las conexiones. También las que vienen hacia ti.',
    sprite: 'objeto-avion',
    level: 2,
    // Rolling cuts the enemy bullets it touches, but the roll takes longer to come back.
    mod: { id: 'avion', stats: [{ stat: 'rollCooldown', mul: 1.25 }], perks: { rollClear: true } },
  },
  copia: {
    id: 'copia',
    quality: 'buena',
    name: 'Copia de Seguridad',
    description: 'Restaura el sistema tal y como estaba el martes. Funciona una vez, como todo.',
    sprite: 'objeto-copia',
    level: 2,
    // Once, instead of going down, the toaster gets a heart back; then the backup is gone.
    mod: { id: 'copia', perks: { revive: 2 } },
  },
  // Floor 3, la Juguetería (M10 6a): rarer, and most of them change how you play, not just the numbers.
  'pilas-no-incluidas': {
    id: 'pilas-no-incluidas',
    name: 'Pilas No Incluidas',
    description: 'Funciona de maravilla. Con otras pilas.',
    sprite: 'objeto-pilas-no',
    level: 3,
    // A fresh magazine goes much faster for a moment; the rest of the time, a bit slower.
    mod: { id: 'pilas-no-incluidas', stats: [{ stat: 'fireRate', mul: 0.9 }], perks: { rush: { mul: 1.4, time: 3 } } },
  },
  muelle: {
    id: 'muelle',
    name: 'Muelle de Juguete',
    description: 'Salta. No se sabe hacia dónde.',
    sprite: 'objeto-muelle',
    level: 3,
    // A longer roll and bullets that bounce once, but they go wherever they like.
    mod: { id: 'muelle', stats: [{ stat: 'rollSpeed', mul: 1.3 }, { stat: 'spreadDeg', add: 4 }], bullets: { bounce: 1 } },
  },
  purpurina: {
    id: 'purpurina',
    name: 'Bote de Purpurina',
    description: 'Se queda para siempre. En todo.',
    sprite: 'objeto-purpurina',
    level: 3,
    // Whatever it hits goes slower for two seconds; the bullets come out a little smaller.
    mod: { id: 'purpurina', stats: [{ stat: 'bulletRadius', mul: 0.85 }], bullets: { slow: { mul: 0.8, time: 2 } } },
  },
  'menu-infantil': {
    id: 'menu-infantil',
    name: 'Juguete del Menú Infantil',
    description: 'Venía con la comida. Duró menos que la comida.',
    sprite: 'objeto-menu-infantil',
    level: 3,
    // Quicker on your feet and on the trigger, one heart less.
    mod: { id: 'menu-infantil', stats: [{ stat: 'speed', mul: 1.15 }, { stat: 'fireRate', mul: 1.12 }, { stat: 'maxHp', add: -2 }] },
  },
  'caja-vacia': {
    id: 'caja-vacia',
    quality: 'buena',
    name: 'Caja de Cartón Vacía',
    description: 'El niño jugó con la caja. El juguete sigue sin abrir.',
    sprite: 'objeto-caja-vacia',
    level: 3,
    // Only good: one hit in five does nothing at all («Era solo la caja»).
    mod: { id: 'caja-vacia', perks: { shrug: 0.2 } },
  },
  pegatina: {
    id: 'pegatina',
    name: 'Pegatina de Edición Limitada',
    description: 'Solo se han fabricado diez millones.',
    sprite: 'objeto-pegatina',
    level: 3,
    // The last bullet of every magazine hits three times as hard (M10 6b1).
    mod: { id: 'pegatina', bullets: { last: { mul: 3 } } },
  },
  'llave-allen': {
    id: 'llave-allen',
    name: 'Llave Allen Sobrante',
    description: 'Siempre sobra una pieza. Esta es la tuya.',
    sprite: 'objeto-llave-allen',
    level: 3,
    // Once per floor, a chest opens without a ticket.
    mod: { id: 'llave-allen', perks: { freeChests: 1 } },
  },
  'mando-vibracion': {
    id: 'mando-vibracion',
    name: 'Mando con Vibración',
    description: 'Para notar cada golpe en la muñeca.',
    sprite: 'objeto-mando-vibracion',
    level: 3,
    // Every hit taken shakes out a ring of ten of its own bullets.
    mod: { id: 'mando-vibracion', perks: { hurtRing: 10 } },
  },
  plastilina: {
    id: 'plastilina',
    name: 'Plastilina Mezclada',
    description: 'Era de cuatro colores. Ahora es de uno, y no tiene nombre.',
    sprite: 'objeto-plastilina',
    level: 3,
    // Bullets that hit a wall or a prop stay stuck there 1.5 s and hurt whoever walks into them;
    // they fly ×0.85 slower (M10 6b2).
    mod: { id: 'plastilina', stats: [{ stat: 'bulletSpeed', mul: 0.85 }], bullets: { stick: { time: 1.5 } } },
  },
  'mascota-virtual': {
    id: 'mascota-virtual',
    quality: 'buena',
    name: 'Mascota Virtual',
    description: 'Había que darle de comer cada cinco minutos.',
    sprite: 'objeto-mascota-virtual',
    level: 3,
    // Only good, but fragile: each combat room cleared unhurt is ×1.1 damage more, up to ×1.3; a
    // hit and it starts again (M10 6b2).
    mod: { id: 'mascota-virtual', perks: { pet: { step: 0.1, max: 3 } } },
  },
  // Floor 4, las Oficinas (M10 planta 4 6a): work, streaks, deadlines and rewards that do not make up for it.
  'taza-empleado': {
    id: 'taza-empleado',
    name: 'Taza de Mejor Empleado',
    description: 'Te la dieron el año que no hubo subida.',
    sprite: 'objeto-taza-empleado',
    level: 4,
    // ×1.2 damage, but only while the life is full: the first hit and it is just a mug again.
    mod: { id: 'taza-empleado', perks: { fullHpDamage: 1.2 } },
  },
  'corbata-lunes': {
    id: 'corbata-lunes',
    name: 'Corbata de Lunes',
    description: 'Aprieta lo justo para recordar quién manda.',
    sprite: 'objeto-corbata-lunes',
    level: 4,
    // More damage, a little slower on your feet.
    mod: { id: 'corbata-lunes', stats: [{ stat: 'damage', mul: 1.2 }, { stat: 'speed', mul: 0.92 }] },
  },
  'cafe-maquina': {
    id: 'cafe-maquina',
    name: 'Café de Máquina',
    description: 'Sabe a vaso. Pero despierta.',
    sprite: 'objeto-cafe-maquina',
    level: 4,
    // Faster trigger and reload, but the hand shakes (+5° of spread).
    mod: { id: 'cafe-maquina', stats: [{ stat: 'fireRate', mul: 1.15 }, { stat: 'reloadTime', mul: 0.85 }, { stat: 'spreadDeg', add: 5 }] },
  },
  'silla-ruedas': {
    id: 'silla-ruedas',
    name: 'Silla con Ruedas',
    description: 'Ergonómica para otra espalda.',
    sprite: 'objeto-silla-ruedas',
    level: 4,
    // Faster, but it slides: it takes a long time to stop and to turn (rolling still stops dead).
    mod: { id: 'silla-ruedas', stats: [{ stat: 'speed', mul: 1.15 }], perks: { grip: 0.3 } },
  },
  'bola-antiestres': {
    id: 'bola-antiestres',
    name: 'Bola Antiestrés',
    description: 'Llevas tres. Ninguna ha funcionado.',
    sprite: 'objeto-bola-antiestres',
    level: 4,
    // After a hit, twice the breather; the trigger finger is a bit slower.
    mod: { id: 'bola-antiestres', stats: [{ stat: 'fireRate', mul: 0.9 }], perks: { hurtIframes: 2 } },
  },
  'tarjeta-fichar': {
    id: 'tarjeta-fichar',
    name: 'Tarjeta de Fichar',
    description: 'Apunta cuándo entras. Cuándo sales, no tanto.',
    sprite: 'objeto-tarjeta-fichar',
    level: 4,
    // A combat room cleared in under 25 s (from the shutters coming down) drops one more coupon (M10 planta 4 6b1).
    mod: { id: 'tarjeta-fichar', perks: { punchIn: 25 } },
  },
  'contrato-practicas': {
    id: 'contrato-practicas',
    name: 'Contrato en Prácticas',
    description: 'Seis meses de prueba. Renovables hasta la jubilación.',
    sprite: 'objeto-contrato-practicas',
    level: 4,
    // A bit of everything, for this floor only: going up the lift ends it and it leaves the inventory.
    mod: { id: 'contrato-practicas', stats: [{ stat: 'damage', mul: 1.1 }, { stat: 'fireRate', mul: 1.1 }, { stat: 'speed', mul: 1.1 }], perks: { trial: true } },
  },
  acreditacion: {
    id: 'acreditacion',
    quality: 'buena',
    name: 'Acreditación de Visitante',
    description: 'Abre todas las puertas menos la que buscas.',
    sprite: 'objeto-acreditacion',
    level: 4,
    // Only good: the shop charges a quarter less (rounded).
    mod: { id: 'acreditacion', perks: { discount: 0.25 } },
  },
  // M10 planta 4 (6b2).
  'posit-urgente': {
    id: 'posit-urgente',
    name: 'Pósit de Urgente',
    description: 'Pone «Urgente». Nadie recuerda de qué.',
    sprite: 'objeto-posit-urgente',
    level: 4,
    // After each roll, the next shot does double damage (a yellow bullet).
    mod: { id: 'posit-urgente', perks: { urgent: 2 } },
  },
  'responder-todos': {
    id: 'responder-todos',
    name: 'Responder a Todos',
    description: 'Una pregunta. Cuarenta respuestas. Ninguna tuya.',
    sprite: 'objeto-responder-todos',
    level: 4,
    // A quarter of the bullets that hit split in two small ones (half the damage) towards other enemies.
    mod: { id: 'responder-todos', perks: { replyAll: { chance: 0.25, count: 2, mul: 0.5 } } },
  },
  // Floor 5, Atención al Cliente (M11 6a): waiting, forms, menus and promises that someone will call back.
  'formulario-linea': {
    id: 'formulario-linea',
    name: 'Formulario en Línea',
    description: 'Todos los campos son obligatorios. Otra vez.',
    sprite: 'objeto-formulario-linea',
    level: 5,
    // A bigger magazine, and a longer wait to fill it in again.
    mod: { id: 'formulario-linea', stats: [{ stat: 'magazine', mul: 1.4 }, { stat: 'reloadTime', mul: 1.25 }] },
  },
  'tecla-almohadilla': {
    id: 'tecla-almohadilla',
    name: 'Tecla Almohadilla',
    description: 'Para volver al menú principal, pulse almohadilla.',
    sprite: 'objeto-tecla-almohadilla',
    level: 5,
    // The active item charges half as fast again (a battery and a half per room; the half waits).
    mod: { id: 'tecla-almohadilla', perks: { chargeMul: 1.5 } },
  },
  'tiempo-espera': {
    id: 'tiempo-espera',
    name: 'Tiempo de Espera Estimado',
    description: 'Menos de un minuto. Desde hace una hora.',
    sprite: 'objeto-tiempo-espera',
    level: 5,
    // Rolls come back sooner; walking, a little slower.
    mod: { id: 'tiempo-espera', stats: [{ stat: 'rollCooldown', mul: 0.75 }, { stat: 'speed', mul: 0.95 }] },
  },
  'codigo-caducado': {
    id: 'codigo-caducado',
    name: 'Código Promocional Caducado',
    description: 'Válido hasta ayer, como todos.',
    sprite: 'objeto-codigo-caducado',
    level: 5,
    // One kill in four drops one more coupon; three prize chests in ten have expired.
    mod: { id: 'codigo-caducado', perks: { coupons: 0.25, expiredChests: 0.3 } },
  },
  'cable-rizado': {
    id: 'cable-rizado',
    name: 'Cable de Teléfono Rizado',
    description: 'Se enreda solo. Nunca se desenreda.',
    sprite: 'objeto-cable-rizado',
    level: 5,
    // The bullets corkscrew (they weave 5 px either way, three times a second) and hit harder; they reach less far.
    mod: { id: 'cable-rizado', stats: [{ stat: 'damage', mul: 1.15 }, { stat: 'bulletLife', mul: 0.9 }], bullets: { wave: { amp: 5, freq: 3 } } },
  },
  'numero-turno': {
    id: 'numero-turno',
    name: 'Número de Turno',
    description: 'Van por el 12. Tú tienes el 87.',
    sprite: 'objeto-numero-turno',
    level: 5,
    // ×0.9 damage on coming into a room, and 5 % more for every 5 s in it, up to ×1.25 (35 s of waiting).
    mod: { id: 'numero-turno', perks: { queue: { start: 0.9, step: 0.05, every: 5, max: 1.25 } } },
  },
  contestador: {
    id: 'contestador',
    name: 'Contestador Automático',
    description: 'Deje su mensaje después de la señal. Nadie lo escuchará.',
    sprite: 'objeto-contestador',
    level: 5,
    // Every 4 s the next shot is recorded, and played back half a second later at 0.6 of the damage.
    mod: { id: 'contestador', perks: { echo: { every: 4, delay: 0.5, mul: 0.6 } } },
  },
  'llamada-grabada': {
    id: 'llamada-grabada',
    name: 'Llamada Grabada',
    description: 'Esta llamada podrá ser grabada con fines de calidad.',
    sprite: 'objeto-llamada-grabada',
    level: 5,
    // Only good, so only the premium chest (and the shop) has it.
    quality: 'buena',
    // The enemy that hurts the toaster is marked for 6 s and takes ×1.5 from its bullets.
    mod: { id: 'llamada-grabada', perks: { recorded: { time: 6, mul: 1.5 } } },
  },
  // M11 (6b2).
  'hoja-reclamaciones': {
    id: 'hoja-reclamaciones',
    name: 'Hoja de Reclamaciones',
    description: 'Por triplicado. La copia rosa no la lee nadie.',
    sprite: 'objeto-hoja-reclamaciones',
    level: 5,
    // After a hit from an enemy, the next three pulls of the trigger chase it down.
    mod: { id: 'hoja-reclamaciones', perks: { complaint: { shots: 3, turnDeg: 540 } } },
  },
  'cinco-estrellas': {
    id: 'cinco-estrellas',
    name: 'Valoración de Cinco Estrellas',
    description: 'Obligatoria para cobrar.',
    sprite: 'objeto-cinco-estrellas',
    level: 5,
    // Only good: a heart that has to be earned, five clean rooms in a row.
    quality: 'buena',
    // A star per combat room cleared unhurt; five of them, one more heart (and the count starts again).
    mod: { id: 'cinco-estrellas', perks: { stars: { need: 5, hp: 2 } } },
  },
  // ---- M14 (l4): only exist as the reward of a hard achievement (src/data/logros.ts) ----
  // Until earned, lockedContent keeps them out of every deck; once earned, from floor 1 on.
  'bolsa-tela': {
    id: 'bolsa-tela',
    name: 'Bolsa de Tela Reutilizable',
    description: 'La compraste para no pagar la de plástico. Ya tienes cuarenta en casa.',
    sprite: 'objeto-bolsa-tela',
    // Cliente habitual (25 runs): carries more of everything, a little slower to empty.
    mod: { id: 'bolsa-tela', stats: [{ stat: 'magazine', mul: 1.3 }, { stat: 'reloadTime', mul: 1.1 }], perks: { coupons: 0.15 } },
  },
  'poliza-riesgo': {
    id: 'poliza-riesgo',
    name: 'Póliza a Todo Riesgo',
    description: 'Cubre todos los riesgos menos los que corres. Cuota mensual, de por vida.',
    sprite: 'objeto-poliza-riesgo',
    // Siniestro total (50 downs): for whoever goes down a lot. A heart and some hits shrugged off;
    // the paperwork weighs (walks slower).
    mod: { id: 'poliza-riesgo', stats: [{ stat: 'maxHp', add: 2 }, { stat: 'speed', mul: 0.9 }], perks: { shrug: 0.1 } },
  },
  'contenedor-amarillo': {
    id: 'contenedor-amarillo',
    name: 'Contenedor Amarillo',
    description: 'Separas los envases con mimo. Luego el camión lo mezcla todo.',
    sprite: 'objeto-contenedor-amarillo',
    // Punto limpio (1000 kills): bullets go through one enemy and bounce once, but fly slower (full of packaging).
    mod: { id: 'contenedor-amarillo', stats: [{ stat: 'bulletSpeed', mul: 0.85 }], bullets: { pierce: 1, bounce: 1 } },
  },
  'oferta-tres-dos': {
    id: 'oferta-tres-dos',
    name: 'Oferta Tres por Dos',
    description: 'Te llevas tres y pagas dos. La tercera viene en la próxima factura.',
    sprite: 'objeto-oferta-tres-dos',
    // Pack ahorro (8 synergies): two more bullets per shot, each one half as strong and more spread
    // (one and a half times the damage if all three land, so only up close).
    mod: { id: 'oferta-tres-dos', stats: [{ stat: 'pellets', add: 2 }, { stat: 'spreadDeg', add: 14 }, { stat: 'damage', mul: 0.5 }] },
  },
  'plastico-protector': {
    id: 'plastico-protector',
    name: 'Plástico Protector',
    description: 'Nadie lo quita nunca. Por eso, por debajo, todo sigue como nuevo.',
    sprite: 'objeto-plastico-protector',
    // Estado: como nuevo (4 bosses unhurt): rolls cut bullets and the blink after a hit lasts longer; rolls again later.
    mod: { id: 'plastico-protector', stats: [{ stat: 'rollCooldown', mul: 1.2 }], perks: { rollClear: true, hurtIframes: 1.5 } },
  },
  // ---- M14 (p1): what the visitors pay with (src/data/visitors.ts). Out of every deck until their errand is done once ----
  'carta-certificada': {
    id: 'carta-certificada',
    quality: 'buena',
    name: 'Carta Certificada',
    description: 'Llega siempre a su destino. Que la lean ya es otro departamento.',
    sprite: 'objeto-carta-certificada',
    // Goes through one enemy and reaches further, at the pace of registered post.
    mod: { id: 'carta-certificada', stats: [{ stat: 'bulletLife', mul: 1.25 }, { stat: 'bulletSpeed', mul: 0.85 }], bullets: { pierce: 1 } },
  },
  'lazo-reutilizado': {
    id: 'lazo-reutilizado',
    quality: 'buena',
    name: 'Lazo Reutilizado',
    description: 'Ha pasado por seis cumpleaños. El regalo, también.',
    sprite: 'objeto-lazo-reutilizado',
    // One more heart, and a hit gives a little longer to get away.
    mod: { id: 'lazo-reutilizado', stats: [{ stat: 'maxHp', add: 2 }], perks: { hurtIframes: 1.25 } },
  },
  'horas-extra': {
    id: 'horas-extra',
    quality: 'buena',
    name: 'Horas Extra',
    description: 'Voluntarias, obligatorias y sin pagar. Se cobran en salud.',
    sprite: 'objeto-horas-extra',
    // Everything faster and harder, for one heart.
    mod: { id: 'horas-extra', stats: [{ stat: 'damage', mul: 1.15 }, { stat: 'fireRate', mul: 1.15 }, { stat: 'speed', mul: 1.05 }, { stat: 'maxHp', add: -2 }] },
  },
  'casco-talla-unica': {
    id: 'casco-talla-unica',
    quality: 'buena',
    name: 'Casco de Talla Única',
    description: 'Homologado para una cabeza. No especifica cuál.',
    sprite: 'objeto-casco-talla-unica',
    // Some blows land on the helmet; it slips down over the eyes.
    mod: { id: 'casco-talla-unica', stats: [{ stat: 'spreadDeg', add: 4 }], perks: { shrug: 0.16 } },
  },
  // ---- M14 (v5a): the rules of the new weapons (v1), in small, for any weapon. With the weapon they
  // come from they add up (more popcorn, one more jump, more bounces): no synergy screen needed. ----
  'palomitas-microondas': {
    id: 'palomitas-microondas',
    name: 'Palomitas de Microondas',
    description: 'Tres minutos a máxima potencia. La mitad, sin abrir; la otra mitad, en el techo.',
    sprite: 'objeto-palomitas-microondas',
    // Every bullet ends in three little ones; it flies a bit less and hits a bit less.
    mod: {
      id: 'palomitas-microondas', stats: [{ stat: 'damage', mul: 0.92 }, { stat: 'bulletLife', mul: 0.9 }],
      bullets: { pop: { count: 3, mul: 0.3, life: 0.28, speed: 170 } },
    },
  },
  'enganche-farola': {
    id: 'enganche-farola',
    name: 'Enganche a la Farola',
    description: 'La luz la paga el ayuntamiento. El ayuntamiento todavía no lo sabe.',
    sprite: 'objeto-enganche-farola',
    level: 2,
    // What it hits passes half the damage on to whoever is next to it; the fuses suffer.
    mod: { id: 'enganche-farola', stats: [{ stat: 'fireRate', mul: 0.92 }], bullets: { arc: { jumps: 1, range: 65, mul: 0.5 } } },
  },
  'canica-perdida': {
    id: 'canica-perdida',
    name: 'Canica Perdida',
    description: 'Llevaba debajo del sofá desde 1997. Ha vuelto con ganas.',
    sprite: 'objeto-canica-perdida',
    level: 3,
    // One bounce more, and each bounce hits harder: the manual's best friend.
    mod: { id: 'canica-perdida', stats: [{ stat: 'bulletSpeed', mul: 0.92 }], bullets: { bounce: 1, rise: { step: 0.3, max: 2 } } },
  },
  'modo-reposo': {
    id: 'modo-reposo',
    name: 'Modo Reposo',
    description: 'La lucecita roja gasta más que el aparato. Pero qué descansado se queda.',
    sprite: 'objeto-modo-reposo',
    level: 4,
    // Patience (or a reload) pays: the next pull of the trigger nearly doubles.
    mod: { id: 'modo-reposo', stats: [{ stat: 'fireRate', mul: 0.93 }], perks: { standby: { time: 1.4, mul: 1.8 } } },
  },
  'devolucion-gratuita': {
    id: 'devolucion-gratuita',
    quality: 'buena',
    name: 'Devolución Gratuita',
    description: 'Gratuita para la empresa. Usted ponga la caja, el celo, la impresora y la mañana.',
    sprite: 'objeto-devolucion-gratuita',
    level: 5,
    // Every bullet goes through everyone and comes back; each hit is worth much less.
    mod: { id: 'devolucion-gratuita', stats: [{ stat: 'damage', mul: 0.65 }, { stat: 'bulletLife', mul: 0.8 }], bullets: { recall: { speed: 1.1 } } },
  },
  // ---- M14 (v5b): three that play with what the others do not: the roll, the blow and the purse ----
  'caja-chinchetas': {
    id: 'caja-chinchetas',
    name: 'Caja de Chinchetas',
    description: 'Cien unidades. Noventa y nueve aparecen enseguida.',
    sprite: 'objeto-caja-chinchetas',
    level: 2,
    // Every roll leaves a trail of tacks, points up; a pocketful of them does not help to reload.
    mod: { id: 'caja-chinchetas', stats: [{ stat: 'reloadTime', mul: 1.12 }], perks: { tacks: { count: 4, damage: 1.5, time: 5 } } },
  },
  'airbag-segunda-mano': {
    id: 'airbag-segunda-mano',
    name: 'Airbag de Segunda Mano',
    description: 'Ya saltó una vez. Lo volvieron a doblar y le pasaron un paño.',
    sprite: 'objeto-airbag-segunda-mano',
    level: 3,
    // The blow still hurts, but it clears the surroundings: everyone away, and dizzy. It is bulky.
    mod: { id: 'airbag-segunda-mano', stats: [{ stat: 'speed', mul: 0.95 }], perks: { airbag: { radius: 100, push: 320, slow: { mul: 0.5, time: 2.5 } } } },
  },
  'monedero-electronico': {
    id: 'monedero-electronico',
    name: 'Monedero Electrónico',
    description: 'El dinero está ahí. Tocarlo lleva comisión, y no tocarlo también.',
    sprite: 'objeto-monedero-electronico',
    level: 4,
    // The coupons not spent are damage; every blow is charged a fee.
    mod: { id: 'monedero-electronico', perks: { wallet: { step: 0.01, max: 0.25, fee: 2 } } },
  },
  // ---- M14 (v6): what the toaster carries around it (src/sim/gadgets.ts), one per floor ----
  'piloto-averia': {
    id: 'piloto-averia',
    name: 'Piloto de Avería',
    description: 'Se encendió el primer día. Al tercero ya le habías cogido cariño.',
    sprite: 'objeto-piloto-averia',
    // The worse it gets, the harder it hits; in good health, a little less.
    mod: { id: 'piloto-averia', perks: { fault: { step: 0.12, max: 0.36, full: 0.95 } } },
  },
  'patas-antideslizantes': {
    id: 'patas-antideslizantes',
    name: 'Patas Antideslizantes',
    description: 'Cuatro tacos de goma. Van de maravilla si no te mueves.',
    sprite: 'objeto-patas-antideslizantes',
    level: 2,
    // Feet down, it fires much faster; walking, they stick to the floor.
    mod: { id: 'patas-antideslizantes', stats: [{ stat: 'speed', mul: 0.94 }], perks: { plant: { time: 0.4, mul: 1.35 } } },
  },
  'bombona-camping': {
    id: 'bombona-camping',
    name: 'Bombona de Camping',
    description: 'Úsese en un lugar ventilado. El lugar, después, lo estará.',
    sprite: 'objeto-bombona-camping',
    level: 3,
    // Whoever falls takes the ones next to them along; a gas cylinder is no good for rolling.
    mod: { id: 'bombona-camping', stats: [{ stat: 'rollCooldown', mul: 1.15 }], perks: { gas: { radius: 46, damage: 2.5 } } },
  },
  'dron-reparto': {
    id: 'dron-reparto',
    name: 'Dron de Reparto',
    description: 'Deja el paquete donde mejor le viene. Suele ser la frente de alguien.',
    sprite: 'objeto-dron-reparto',
    level: 4,
    // Somebody else shoots too, without aiming; the toaster's own bullets do a little less.
    mod: { id: 'dron-reparto', stats: [{ stat: 'damage', mul: 0.92 }], perks: { drone: { every: 1.5, damage: 1 } } },
  },
  'satelite-averiado': {
    id: 'satelite-averiado',
    name: 'Satélite Fuera de Servicio',
    description: 'Da vueltas desde 1987. Nadie encuentra el mando para bajarlo.',
    sprite: 'objeto-satelite-averiado',
    level: 5,
    // It stops a bullet now and then; everything orbiting weighs.
    mod: { id: 'satelite-averiado', stats: [{ stat: 'speed', mul: 0.95 }], perks: { orbit: { rest: 1.5 } } },
  },
};

/** Passive items a floor can hand out (seeded shuffle, see planFloor in src/sim/world.ts). */
export const FINDABLE_ITEMS: readonly string[] = Object.keys(ITEMS);

/** The passive items floor `level` can hand out: its own and those of the floors below. */
export function itemsUpTo(level: number): string[] {
  return FINDABLE_ITEMS.filter((id) => (ITEMS[id]!.level ?? 1) <= level);
}

/**
 * Active items (Q). Each one needs a number of batteries (one per combat room cleared); the
 * more it does, the more it needs.
 */
export const ACTIVE_ITEMS: Record<string, ActiveItemDef> = {
  encuesta: {
    id: 'encuesta',
    name: 'Encuesta de Satisfacción',
    description: 'Su opinión es muy importante para nosotros. Por eso nadie la lee.',
    sprite: 'objeto-encuesta',
    charges: 2,
    effect: { type: 'clearFire' },
  },
  espera: {
    id: 'espera',
    name: 'Música de Espera',
    description: 'Todos nuestros enemigos están ocupados. Su ataque será atendido en breve.',
    sprite: 'objeto-espera',
    charges: 3,
    effect: { type: 'hold', seconds: 3.5 },
  },
  pegamento: {
    id: 'pegamento',
    name: 'Pegamento Exprés',
    description: 'Pega cualquier cosa a cualquier cosa. Sobre todo los dedos. Un solo tubo: después se seca.',
    sprite: 'objeto-pegamento',
    // M9b (7): one use and it is gone (it used to refill in two rooms: a heart every two rooms).
    charges: 1,
    singleUse: true,
    effect: { type: 'heal', amount: 2 },
  },
  // M14 (v5b).
  remitente: {
    id: 'remitente',
    name: 'Devuélvase al Remitente',
    description: 'Destinatario desconocido, ausente o harto. Marque la casilla que corresponda.',
    sprite: 'objeto-remitente',
    charges: 3,
    effect: { type: 'returnFire', radius: 130, damage: 1.2, speed: 1.6 },
  },
  cambio: {
    id: 'cambio',
    name: 'Cambio sin Ticket',
    description: 'Por otro artículo de igual valor. El valor lo decidimos nosotros.',
    sprite: 'objeto-cambio',
    charges: 4,
    effect: { type: 'swapGoods' },
  },
  // M14 (v6).
  vendo: {
    id: 'vendo',
    name: 'Vendo por No Usar',
    description: 'Como nuevo. Solo se ha sacado para la foto. Sigue disponible.',
    sprite: 'objeto-vendo',
    charges: 2,
    effect: { type: 'sellGoods' },
  },
};

/** Active items a floor can hand out (seeded shuffle). */
export const FINDABLE_ACTIVES: readonly string[] = Object.keys(ACTIVE_ITEMS);
