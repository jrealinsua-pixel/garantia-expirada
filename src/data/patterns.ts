// Named bullet patterns used by enemies and bosses. Geometry: src/sim/patterns.ts.
import type { PatternDef } from '../sim/patterns.ts';

export const PATTERNS: Record<string, PatternDef> = {
  // Microondas Sin Seguro: two rings, the second offset so the gaps do not line up.
  'microondas-anillos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 12, speed: 70, color: 'red' } },
      { at: 0.35, pattern: { kind: 'ring', count: 18, speed: 55, offsetDeg: 10, color: 'red' } },
    ],
  },
  // Bombilla de Bajo Consumo: slow three-armed spiral of sparks.
  'bombilla-espiral': { kind: 'spiral', arms: 3, steps: 14, stepDeg: 13, interval: 0.09, speed: 65, color: 'cyan' },
  // Mando a Distancia: a short aimed burst of «infrared» (it is red, so you can see it).
  'mando-zapeo': { kind: 'burst', count: 3, interval: 0.1, jitterDeg: 3, speed: 115, color: 'red' },
  // La Nevera Suprema, phase 1. The ice dispenser: three fans of cubes, the middle one aimed and
  // the others turned a little, so there is always a gap to step into.
  'nevera-cubitos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 105, color: 'ice' }, turnDeg: -9 },
      { at: 0.3, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 105, color: 'ice' } },
      { at: 0.6, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 105, color: 'ice' }, turnDeg: 9 },
    ],
  },
  // «Granizo»: two slow rings of cubes that speed up, the second offset to close the gaps.
  'nevera-granizo': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 16, speed: 38, accel: 55, maxSpeed: 95, color: 'ice' } },
      { at: 0.45, pattern: { kind: 'ring', count: 16, speed: 38, accel: 55, maxSpeed: 95, offsetDeg: 11.25, color: 'ice' } },
    ],
  },
  // Phase 2, «Oferta irrechazable»: loyalty cards that follow you for a while (slower than you, and
  // they turn wide, so a sidestep or a roll shakes them off) and can be shot down.
  'nevera-tarjetas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 3, spreadDeg: 110, speed: 72, homing: { turnDeg: 75, time: 2.2 }, shootable: true, life: 4.5, color: 'card' } },
      { at: 0.55, pattern: { kind: 'fan', count: 2, spreadDeg: 150, speed: 72, homing: { turnDeg: 75, time: 2.2 }, shootable: true, life: 4.5, color: 'card' } },
    ],
  },
  // Impresora que se Atasca: a stream of invoices, fluttering from side to side as they fly.
  'impresora-facturas': { kind: 'burst', count: 6, interval: 0.13, jitterDeg: 5, speed: 112, wave: { amp: 6, freq: 1.6 }, color: 'invoice' },
  // Clearing the jam: two rings of crumpled paper, the second offset so the gaps close.
  'impresora-atasco': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 12, speed: 95, color: 'red' } },
      { at: 0.25, pattern: { kind: 'ring', count: 12, speed: 75, offsetDeg: 15, color: 'invoice' } },
    ],
  },
  // Cargador Falso: a shock all round it, short-lived sparks (you get out of reach or roll).
  'cargador-calambre': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 10, speed: 140, life: 0.45, color: 'cyan' } },
      { at: 0.12, pattern: { kind: 'ring', count: 10, speed: 110, life: 0.45, offsetDeg: 18, color: 'cyan' } },
    ],
  },
  // Ratón Inalámbrico sin Pilas: where it turns up, a click all round (a ring with a gap-free twin).
  'raton-clic': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 8, speed: 82, color: 'red' } },
      { at: 0.2, pattern: { kind: 'ring', count: 8, speed: 64, offsetDeg: 22.5, color: 'red' } },
    ],
  },
  // Webcam Siempre Encendida: the photo it takes once it has shared its screen, a tight aimed fan.
  'webcam-flash': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 40, speed: 130, color: 'red' } },
      { at: 0.15, pattern: { kind: 'fan', count: 4, spreadDeg: 30, speed: 105, color: 'red' } },
    ],
  },
  // Altavoz Inteligente: its answer, three sound waves one after another, each turned half a gap.
  'altavoz-respuesta': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 14, speed: 104, color: 'cyan' } },
      { at: 0.32, pattern: { kind: 'ring', count: 14, speed: 104, offsetDeg: 12.86, color: 'cyan' } },
      { at: 0.64, pattern: { kind: 'ring', count: 14, speed: 104, color: 'cyan' } },
    ],
  },
  // Sobre Sorpresa: short fans of gift-wrap confetti (they flutter and die out in a couple of metres).
  'sobre-confeti': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 70, speed: 120, accel: -90, life: 1.1, color: 'confetti' } },
      { at: 0.18, pattern: { kind: 'fan', count: 4, spreadDeg: 50, speed: 110, accel: -90, life: 1.1, color: 'confetti' } },
    ],
  },
  // Muñequito Dorado Ultrarraro: rings of golden confetti, the second one turned to fill the gaps.
  'dorado-anillos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 10, speed: 85, color: 'confetti' } },
      { at: 0.3, pattern: { kind: 'ring', count: 10, speed: 85, offsetDeg: 18, color: 'confetti' } },
    ],
  },
  // Robot de Cuerda: on every bounce, a fan of three nuts at you.
  // The shredder gives back what it was fed from the front: five strips of paper.
  // The photocopier with nobody to copy prints three sheets at you.
  // The air conditioner blows six frost flakes along its cold air.
  'climatizador-copos': { kind: 'fan', count: 6, spreadDeg: 36, speed: 95, accel: 40, maxSpeed: 140, color: 'ice' },
  // The DENEGADO stamp coming down: a short ring of eight drops of ink splashing out.
  'sello-gotas': { kind: 'ring', count: 8, speed: 95, life: 0.75, color: 'ink' },
  // The ticket dispenser (M11 (4a)): with no turn on, two loose tickets that glide slowly,
  // wobbling; a turn missed, a wide double fan of them (the second row slower, to close the gaps).
  'dispensador-tiques': { kind: 'fan', count: 2, spreadDeg: 40, speed: 58, wave: { amp: 5, freq: 1.1 }, life: 4.5, color: 'ticket' },
  'dispensador-abanico': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 9, spreadDeg: 110, speed: 112, color: 'ticket' } },
      { at: 0.14, pattern: { kind: 'fan', count: 8, spreadDeg: 98, speed: 88, color: 'ticket' } },
    ],
  },
  // The queue posts (M11 (4b)): a short ring of four steel balls, the tape drum's spare bearings.
  'poste-bolas': { kind: 'ring', count: 4, speed: 92, life: 1.5, aimed: true, color: 'steel' },
  // The virtual assistant (M11 (4c)): three speech bubbles that stop halfway («…») and set off again
  // towards where the toaster is going; and, when it breaks, its two «¿Le he ayudado?» buttons, slow.
  'asistente-bocadillos': { kind: 'fan', count: 3, spreadDeg: 34, speed: 118, pause: { at: 0.5, wait: 0.55, lead: 0.55 }, life: 4, color: 'bubble' },
  // The reception phone (M11 (4d)): three rings of the bell, each a small slow ring of six (the
  // middle one turned half a gap); its call, one fat ball that homes in a little; and the hold
  // music when there is nobody to pass you on to: a ring of slow notes that wave about.
  'telefono-timbres': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 6, speed: 64, aimed: true, life: 4, color: 'red' } },
      { at: 0.38, pattern: { kind: 'ring', count: 6, speed: 64, aimed: true, offsetDeg: 30, life: 4, color: 'red' } },
      { at: 0.76, pattern: { kind: 'ring', count: 6, speed: 64, aimed: true, life: 4, color: 'red' } },
    ],
  },
  'telefono-llamada': { kind: 'fan', count: 1, spreadDeg: 0, speed: 92, homing: { turnDeg: 70, time: 1.5 }, radius: 6, life: 4.5, color: 'call' },
  'telefono-espera': { kind: 'ring', count: 12, speed: 46, aimed: true, wave: { amp: 7, freq: 1.4 }, life: 5, color: 'note' },
  // La Centralita (M11 (5b)). Fans of plugs thrown with the cords, two or three in a row.
  'centralita-clavijas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 48, speed: 118, color: 'plug' }, turnDeg: -10 },
      { at: 0.26, pattern: { kind: 'fan', count: 5, spreadDeg: 48, speed: 118, color: 'plug' }, turnDeg: 10 },
    ],
  },
  'centralita-clavijas-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 6, spreadDeg: 60, speed: 124, color: 'plug' }, turnDeg: -14 },
      { at: 0.22, pattern: { kind: 'fan', count: 5, spreadDeg: 48, speed: 124, color: 'plug' } },
      { at: 0.44, pattern: { kind: 'fan', count: 6, spreadDeg: 60, speed: 124, color: 'plug' }, turnDeg: 14 },
    ],
  },
  // The hold music between menus: rings of notes that wave (the phone's, fuller), the second
  // one turned half a gap.
  'centralita-espera': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 14, speed: 54, aimed: true, wave: { amp: 8, freq: 1.3 }, life: 5.5, color: 'note' } },
      { at: 0.6, pattern: { kind: 'ring', count: 14, speed: 54, aimed: true, offsetDeg: 12.9, wave: { amp: 8, freq: 1.3 }, life: 5.5, color: 'note' } },
    ],
  },
  // Phase 3, «Se ha cortado la llamada» (M11 (5c)). The cords swung round: four arms of coils
  // that turn slowly (45° in 2.6 s... and on: 90° in all), shown beforehand as dotted lines; they
  // start aimed between the toaster and the next arm, so the gap it stands in comes round at it.
  // Walk round with the gap, or roll through an arm.
  'centralita-cables': { kind: 'spiral', arms: 4, steps: 30, stepDeg: 3.2, interval: 0.07, speed: 96, aimed: true, offsetDeg: 45, preview: true, life: 4, color: 'cord' },
  'centralita-cables-2': { kind: 'spiral', arms: 4, steps: 30, stepDeg: -3.2, interval: 0.07, speed: 96, aimed: true, offsetDeg: 45, preview: true, life: 4, color: 'cord' },
  // Tearing her plugs out as phase 3 starts: they fly off all round, two rings.
  'centralita-arranque': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 14, speed: 104, aimed: true, offsetDeg: 12.9, color: 'plug' } },
      { at: 0.2, pattern: { kind: 'ring', count: 14, speed: 82, aimed: true, color: 'plug' } },
    ],
  },
  // The voice menu's rain: what falls on each spot of a wrong zone, a short splash on the floor.
  'centralita-lluvia': { kind: 'ring', count: 4, speed: 42, life: 0.36, color: 'red' },
  // «Le paso con el departamento»: what waits in each one (1-4), from its far corner.
  // Reclamaciones: a wide fan of plugs, and another into the gaps.
  'depto-reclamaciones': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 7, spreadDeg: 70, speed: 105, color: 'plug' } },
      { at: 0.3, pattern: { kind: 'fan', count: 6, spreadDeg: 58, speed: 105, color: 'plug' } },
    ],
  },
  // Facturación: invoices, a burst of them, aimed and shaky.
  'depto-facturacion': { kind: 'burst', count: 8, interval: 0.09, jitterDeg: 14, speed: 120, color: 'invoice' },
  // Averías: a slow spiral of hold music (it will be a while).
  'depto-averias': { kind: 'spiral', arms: 3, steps: 10, stepDeg: 13, interval: 0.11, speed: 70, color: 'note' },
  // Bajas: a ring with one way out, then another with the way out somewhere else.
  'depto-bajas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 18, speed: 66, aimed: true, gaps: { widthDeg: 46, atDeg: [28] }, color: 'red' } },
      { at: 0.55, pattern: { kind: 'ring', count: 18, speed: 66, aimed: true, gaps: { widthDeg: 46, atDeg: [-28] }, color: 'red' } },
    ],
  },
  'asistente-botones': { kind: 'fan', count: 2, spreadDeg: 36, speed: 42, life: 4.5, color: 'help' },
  'fotocopiadora-folios': { kind: 'fan', count: 3, spreadDeg: 34, speed: 100, color: 'sheet' },
  'destructora-tiras': { kind: 'fan', count: 5, spreadDeg: 50, speed: 115, color: 'strip' },
  'robot-tuercas': { kind: 'fan', count: 3, spreadDeg: 30, speed: 105, color: 'nut' },
  // El Router del Wifi. «Cobertura total»: two rings of waves, each with a hole that has moved on a little.
  'router-cobertura': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 24, speed: 72, color: 'cyan', gaps: { widthDeg: 60, atDeg: [35] } } },
      { at: 0.45, pattern: { kind: 'ring', count: 24, speed: 72, color: 'cyan', gaps: { widthDeg: 60, atDeg: [65] } } },
    ],
  },
  // Packets from the antennas: three quick fans.
  'router-paquetes': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 125, color: 'red' } },
      { at: 0.2, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 125, color: 'red' }, turnDeg: 8 },
      { at: 0.4, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 125, color: 'red' }, turnDeg: -8 },
    ],
  },
  // «Actualización de firmware»: three faster rings with two holes moving apart, each its own way.
  'router-firmware': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 28, speed: 88, color: 'cyan', gaps: { widthDeg: 48, atDeg: [30, -30] } } },
      { at: 0.38, pattern: { kind: 'ring', count: 28, speed: 88, color: 'cyan', gaps: { widthDeg: 48, atDeg: [60, -60] } } },
      { at: 0.76, pattern: { kind: 'ring', count: 28, speed: 88, color: 'cyan', gaps: { widthDeg: 48, atDeg: [90, -90] } } },
    ],
  },
  'router-paquetes-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 7, spreadDeg: 60, speed: 140, color: 'red' } },
      { at: 0.18, pattern: { kind: 'fan', count: 7, spreadDeg: 60, speed: 140, color: 'red' }, turnDeg: 6 },
      { at: 0.36, pattern: { kind: 'fan', count: 7, spreadDeg: 60, speed: 140, color: 'red' }, turnDeg: -6 },
    ],
  },
  // A repeater passes the wave on: one thin ring, with a wide hole towards where you are not.
  'repetidor-onda': { kind: 'ring', count: 12, speed: 64, color: 'cyan', gaps: { widthDeg: 80, atDeg: [40] } },
  // A dropped connection bursts out of the floor: a short ring.
  'router-caida': { kind: 'ring', count: 8, speed: 72, life: 0.7, color: 'cyan' },
  // La Trituradora (M12 (4a)), phase 1, «Diagnóstico»: it answers with each fallen boss in turn,
  // refurbished (the same part with something bolted on). The Nevera's cubes, three fans and then
  // the hail closing behind them.
  'triturado-cubitos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 108, color: 'ice' }, turnDeg: -9 },
      { at: 0.28, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 108, color: 'ice' } },
      { at: 0.56, pattern: { kind: 'fan', count: 5, spreadDeg: 44, speed: 108, color: 'ice' }, turnDeg: 9 },
      { at: 0.95, pattern: { kind: 'ring', count: 14, speed: 36, accel: 55, maxSpeed: 92, offsetDeg: 12.9, color: 'ice' } },
    ],
  },
  // The Router's coverage: three rings with a hole that moves round each time (step with it).
  'triturado-cobertura': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 24, speed: 74, color: 'cyan', gaps: { widthDeg: 58, atDeg: [30] } } },
      { at: 0.42, pattern: { kind: 'ring', count: 24, speed: 74, color: 'cyan', gaps: { widthDeg: 58, atDeg: [60] } } },
      { at: 0.84, pattern: { kind: 'ring', count: 24, speed: 74, color: 'cyan', gaps: { widthDeg: 58, atDeg: [90] } } },
    ],
  },
  // The Muñeco's accessories, and a sale ring to finish (its hole the other way round).
  'triturado-accesorios': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 114, color: 'accessory' }, turnDeg: -10 },
      { at: 0.26, pattern: { kind: 'fan', count: 7, spreadDeg: 70, speed: 110, color: 'accessory' } },
      { at: 0.52, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 114, color: 'accessory' }, turnDeg: 10 },
      { at: 0.9, pattern: { kind: 'ring', count: 18, speed: 70, color: 'accessory', gaps: { widthDeg: 54, atDeg: [-40] } } },
    ],
  },
  // The Director's cards, sweeping one way and back (five fans).
  'triturado-tarjetas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 120, color: 'bizcard' }, turnDeg: -16 },
      { at: 0.18, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 120, color: 'bizcard' }, turnDeg: -6 },
      { at: 0.36, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 120, color: 'bizcard' }, turnDeg: 6 },
      { at: 0.54, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 120, color: 'bizcard' }, turnDeg: 16 },
    ],
  },
  // The Centralita's hold music: three waving rings of notes, each turned half a gap.
  'triturado-espera': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 14, speed: 54, aimed: true, wave: { amp: 8, freq: 1.3 }, life: 5.5, color: 'note' } },
      { at: 0.55, pattern: { kind: 'ring', count: 14, speed: 54, aimed: true, offsetDeg: 12.9, wave: { amp: 8, freq: 1.3 }, life: 5.5, color: 'note' } },
      { at: 1.1, pattern: { kind: 'ring', count: 14, speed: 54, aimed: true, wave: { amp: 8, freq: 1.3 }, life: 5.5, color: 'note' } },
    ],
  },
  // Phase 2, «Despiece» (M12 (4b)): what it has taken apart comes back out, in fans. Screws: four
  // quick narrow fans, sweeping across.
  'despiece-tornillos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 40, speed: 140, color: 'screw' }, turnDeg: -18 },
      { at: 0.17, pattern: { kind: 'fan', count: 5, spreadDeg: 40, speed: 140, color: 'screw' }, turnDeg: -6 },
      { at: 0.34, pattern: { kind: 'fan', count: 5, spreadDeg: 40, speed: 140, color: 'screw' }, turnDeg: 6 },
      { at: 0.51, pattern: { kind: 'fan', count: 5, spreadDeg: 40, speed: 140, color: 'screw' }, turnDeg: 18 },
    ],
  },
  // Springs: three wide fans that boing from side to side as they come, each one in the gaps of the last.
  'despiece-muelles': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 8, spreadDeg: 90, speed: 92, wave: { amp: 8, freq: 2.2 }, color: 'spring' } },
      { at: 0.4, pattern: { kind: 'fan', count: 7, spreadDeg: 78, speed: 92, wave: { amp: 8, freq: 2.2 }, color: 'spring' } },
      { at: 0.8, pattern: { kind: 'fan', count: 8, spreadDeg: 90, speed: 92, wave: { amp: 8, freq: 2.2 }, color: 'spring' } },
    ],
  },
  // Keys: a whole keyboard, very wide fans that set off slow and speed up, row after row.
  'despiece-teclas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 13, spreadDeg: 150, speed: 46, accel: 80, maxSpeed: 124, color: 'key' } },
      { at: 0.34, pattern: { kind: 'fan', count: 12, spreadDeg: 138, speed: 46, accel: 80, maxSpeed: 124, color: 'key' } },
      { at: 0.68, pattern: { kind: 'fan', count: 13, spreadDeg: 150, speed: 46, accel: 80, maxSpeed: 124, color: 'key' } },
    ],
  },
  // El Muñeco de Moda (M10 5b). «Lanzamiento»: the season's accessories, three fans of pink shoes
  // and handbags, the outer ones turned so there is a gap to step into.
  'muneco-accesorios': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 112, color: 'accessory' }, turnDeg: -10 },
      { at: 0.28, pattern: { kind: 'fan', count: 7, spreadDeg: 70, speed: 108, color: 'accessory' } },
      { at: 0.56, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 112, color: 'accessory' }, turnDeg: 10 },
    ],
  },
  // A camera flash left on the catwalk goes off: a short ring of sparks (the photo is never good).
  'muneco-flash': { kind: 'ring', count: 6, speed: 62, life: 0.95, color: 'red' },
  // «Rebajas»: rings of accessories with a hole, denser with every discount, the hole a bit further round each time.
  'muneco-rebaja-30': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 16, speed: 74, color: 'accessory', gaps: { widthDeg: 56, atDeg: [20] } } },
      { at: 0.42, pattern: { kind: 'ring', count: 16, speed: 74, color: 'accessory', gaps: { widthDeg: 56, atDeg: [50] } } },
    ],
  },
  'muneco-rebaja-50': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 20, speed: 80, color: 'accessory', gaps: { widthDeg: 50, atDeg: [20] } } },
      { at: 0.38, pattern: { kind: 'ring', count: 20, speed: 80, color: 'accessory', gaps: { widthDeg: 50, atDeg: [50] } } },
      { at: 0.76, pattern: { kind: 'ring', count: 20, speed: 80, color: 'accessory', gaps: { widthDeg: 50, atDeg: [80] } } },
    ],
  },
  'muneco-rebaja-70': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 26, speed: 86, color: 'accessory', gaps: { widthDeg: 46, atDeg: [20, -160] } } },
      { at: 0.34, pattern: { kind: 'ring', count: 26, speed: 86, color: 'accessory', gaps: { widthDeg: 46, atDeg: [50, -130] } } },
      { at: 0.68, pattern: { kind: 'ring', count: 26, speed: 86, color: 'accessory', gaps: { widthDeg: 46, atDeg: [80, -100] } } },
    ],
  },
  // In the sales the accessories come faster and wider.
  'muneco-accesorios-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 6, spreadDeg: 66, speed: 124, color: 'accessory' }, turnDeg: -8 },
      { at: 0.22, pattern: { kind: 'fan', count: 6, spreadDeg: 66, speed: 118, color: 'accessory' }, turnDeg: 8 },
      { at: 0.44, pattern: { kind: 'fan', count: 6, spreadDeg: 66, speed: 124, color: 'accessory' } },
    ],
  },
  // Phase 3, «Fin de existencias» (M10 5c): out of its box it spins on the spot and the sale
  // stickers peel off in spirals that bend a little towards you for their first moment (slower
  // than you, and they turn wide: a sidestep shakes them off). The second has two arms each way.
  'muneco-pegatinas': {
    kind: 'spiral', arms: 4, steps: 16, stepDeg: 13, interval: 0.085, speed: 78,
    homing: { turnDeg: 50, time: 0.9 }, color: 'sticker',
  },
  'muneco-pegatinas-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'spiral', arms: 2, steps: 16, stepDeg: 16, interval: 0.08, speed: 80, homing: { turnDeg: 45, time: 0.8 }, color: 'sticker' } },
      { at: 0, pattern: { kind: 'spiral', arms: 2, steps: 16, stepDeg: -16, interval: 0.08, speed: 80, offsetDeg: 90, homing: { turnDeg: 45, time: 0.8 }, color: 'sticker' } },
    ],
  },
  // Out of the box the accessories still come, fewer and quicker.
  'muneco-accesorios-3': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 60, speed: 132, color: 'accessory' }, turnDeg: -7 },
      { at: 0.2, pattern: { kind: 'fan', count: 5, spreadDeg: 60, speed: 132, color: 'accessory' }, turnDeg: 7 },
    ],
  },
  // El Director de Recursos Inhumanos (M10 planta 4 5b). «Somos una familia»: three fans of
  // business cards, each turned a little further round (they sweep across: step the other way).
  'director-tarjetas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 116, color: 'bizcard' }, turnDeg: -14 },
      { at: 0.22, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 116, color: 'bizcard' } },
      { at: 0.44, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 116, color: 'bizcard' }, turnDeg: 14 },
    ],
  },
  // A dismissal letter opens where it lands: a short ring of sheets (as the Nevera's yogurts, in
  // paper) that flutter down after a couple of steps: it keeps you off the spot, not the room.
  'director-folios': { kind: 'ring', count: 5, speed: 50, life: 1.4, color: 'sheet' },
  // «Reestructuración»: three rings of slides, each with two holes a little further round than the last.
  'director-diapositivas': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 22, speed: 78, color: 'slide', gaps: { widthDeg: 50, atDeg: [25, -155] } } },
      { at: 0.4, pattern: { kind: 'ring', count: 22, speed: 78, color: 'slide', gaps: { widthDeg: 50, atDeg: [55, -125] } } },
      { at: 0.8, pattern: { kind: 'ring', count: 22, speed: 78, color: 'slide', gaps: { widthDeg: 50, atDeg: [85, -95] } } },
    ],
  },
  // The cards again, four fans sweeping one way and back.
  'director-tarjetas-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 126, color: 'bizcard' }, turnDeg: -16 },
      { at: 0.18, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 126, color: 'bizcard' }, turnDeg: -5 },
      { at: 0.36, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 126, color: 'bizcard' }, turnDeg: 5 },
      { at: 0.54, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 126, color: 'bizcard' }, turnDeg: 16 },
    ],
  },
  // Phase 3, «Despido procedente»: the line of cuts. On his feet he turns on the spot and the
  // cuts stream out in a spiral of fourteen arms with a hole that starts on the toaster and turns
  // with them (about 30° a second, half the toaster's walk at two tiles): you follow the hole
  // round him. One each way.
  'director-recortes': {
    kind: 'spiral', arms: 14, steps: 12, stepDeg: 6.5, interval: 0.22, speed: 72, color: 'cut',
    gaps: { widthDeg: 80, atDeg: [0] },
  },
  'director-recortes-2': {
    kind: 'spiral', arms: 14, steps: 12, stepDeg: -6.5, interval: 0.22, speed: 72, color: 'cut',
    gaps: { widthDeg: 80, atDeg: [0] },
  },
  // Standing, the cards come in two quick fans, a little apart.
  'director-tarjetas-3': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 130, color: 'bizcard' }, turnDeg: -9 },
      { at: 0.2, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 130, color: 'bizcard' }, turnDeg: 9 },
    ],
  },
  // An expired product bursts where it lands.
  'caducado-reventon': { kind: 'ring', count: 6, speed: 50, color: 'red' },
  // La Lavadora Programa Eco (M14 (j2)), floor 1's second boss. «Prelavado»: two rings of big soap
  // bubbles that slow down to a drift and hang there, filling the room and hiding what comes behind
  // them; they pop if you shoot them (one shot each), so you clear yourself a way through.
  'lavadora-espuma': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 8, speed: 60, accel: -24, life: 5, radius: 6, shootable: true, color: 'foam' } },
      { at: 0.5, pattern: { kind: 'ring', count: 8, speed: 60, accel: -24, offsetDeg: 22.5, life: 5, radius: 6, shootable: true, color: 'foam' } },
    ],
  },
  // «Llenado»: a jet of water from the detergent drawer, aimed, a little wild.
  'lavadora-llenado': { kind: 'burst', count: 6, interval: 0.1, jitterDeg: 6, speed: 128, color: 'cyan' },
  // «Lavado»: a fan of odd socks that bounce off the walls twice before they give up (never in pairs).
  'lavadora-calcetines': { kind: 'fan', count: 5, spreadDeg: 76, speed: 96, bounce: 2, life: 5, color: 'sock' },
  // Two smaller fans, one to each side of you, that bounce once: the gap is in the middle, at first.
  'lavadora-calcetines-par': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 3, spreadDeg: 24, speed: 104, bounce: 1, life: 4.5, color: 'sock' }, turnDeg: -28 },
      { at: 0.35, pattern: { kind: 'fan', count: 3, spreadDeg: 24, speed: 104, bounce: 1, life: 4.5, color: 'sock' }, turnDeg: 28 },
    ],
  },
  // «Centrifugado»: four arms of water spun out fast, turning one way...
  'lavadora-centrifugado': { kind: 'spiral', arms: 4, steps: 16, stepDeg: 13, interval: 0.075, speed: 112, color: 'cyan' },
  // ...and «Desagüe»: two rings of drops, the second offset, that start slow and speed up.
  'lavadora-desague': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 14, speed: 40, accel: 70, maxSpeed: 110, color: 'cyan' } },
      { at: 0.4, pattern: { kind: 'ring', count: 14, speed: 40, accel: 70, maxSpeed: 110, offsetDeg: 12.86, color: 'cyan' } },
    ],
  },
  // La Nube de Almacenamiento (M14 (j3)). «Lluvia en columnas»: a stream of drops down each lane.
  'nube-lluvia': { kind: 'burst', count: 6, interval: 0.15, jitterDeg: 0, speed: 125, life: 4, color: 'drop' },
  'nube-lluvia-2': { kind: 'burst', count: 8, interval: 0.13, jitterDeg: 0, speed: 140, life: 4, color: 'drop' },
  // «Subiendo archivos»: files fluttering out at you, two fans, the second turned so they cross.
  'nube-archivos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 4, spreadDeg: 42, speed: 108, wave: { amp: 4, freq: 1.4 }, color: 'file' } },
      { at: 0.35, pattern: { kind: 'fan', count: 5, spreadDeg: 56, speed: 108, wave: { amp: 4, freq: 1.4 }, color: 'file' } },
    ],
  },
  'nube-archivos-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 110, wave: { amp: 4, freq: 1.4 }, color: 'file' }, turnDeg: -10 },
      { at: 0.28, pattern: { kind: 'fan', count: 5, spreadDeg: 50, speed: 110, wave: { amp: 4, freq: 1.4 }, color: 'file' }, turnDeg: 10 },
      { at: 0.56, pattern: { kind: 'fan', count: 6, spreadDeg: 64, speed: 110, wave: { amp: 4, freq: 1.4 }, color: 'file' } },
    ],
  },
  // «Sincronizando…» done: everything it held goes out at once, files and rain, in two offset rings.
  'nube-sincronizada': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 24, speed: 78, color: 'file' } },
      { at: 0.3, pattern: { kind: 'ring', count: 24, speed: 92, offsetDeg: 7.5, color: 'drop' } },
      { at: 0.6, pattern: { kind: 'ring', count: 24, speed: 78, offsetDeg: 3.75, color: 'file' } },
    ],
  },
  // La Consola Edición Coleccionista (M14 (j4)). «Edición Coleccionista»: two fans of cartridges,
  // the second wider and turned the other way, so there is always a gap to step into.
  'consola-cartuchos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 4, spreadDeg: 48, speed: 100, color: 'cartridge' }, turnDeg: -9 },
      { at: 0.34, pattern: { kind: 'fan', count: 5, spreadDeg: 62, speed: 96, color: 'cartridge' }, turnDeg: 9 },
    ],
  },
  // The controller's cable, whipped at you: two arms of red bullets sweeping across.
  'consola-mando': { kind: 'spiral', arms: 2, steps: 10, stepDeg: 11, interval: 0.085, speed: 80, aimed: true, offsetDeg: -60, preview: true, color: 'red' },
  // Out of a loot box shot open: «Cupones (no canjeables)», a fan of fake coupons, slow.
  'cupones-falsos': { kind: 'fan', count: 5, spreadDeg: 80, speed: 70, color: 'fakecoupon' },
  // «Pase de temporada». Temporada de botín: the cartridges, a little quicker.
  'consola-cartuchos-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 52, speed: 106, color: 'cartridge' }, turnDeg: -9 },
      { at: 0.3, pattern: { kind: 'fan', count: 5, spreadDeg: 62, speed: 100, color: 'cartridge' }, turnDeg: 9 },
    ],
  },
  // Temporada competitiva: the cable both ways at once, and quick aimed bursts (it plays to win).
  'consola-mando-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'spiral', arms: 1, steps: 13, stepDeg: 10, interval: 0.075, speed: 88, aimed: true, offsetDeg: -65, preview: true, color: 'red' } },
      { at: 0, pattern: { kind: 'spiral', arms: 1, steps: 13, stepDeg: -10, interval: 0.075, speed: 88, aimed: true, offsetDeg: 65, preview: true, color: 'red' } },
    ],
  },
  'consola-rafaga': { kind: 'burst', count: 5, interval: 0.11, jitterDeg: 8, speed: 128, color: 'cartridge' },
  // Temporada remasterizada: the same as ever, more of it. Rings of cartridges with a gap that moves round.
  'consola-remaster': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 15, speed: 70, color: 'cartridge', gaps: { widthDeg: 54, atDeg: [0] } } },
      { at: 0.45, pattern: { kind: 'ring', count: 15, speed: 70, color: 'cartridge', gaps: { widthDeg: 54, atDeg: [35] } } },
      { at: 0.9, pattern: { kind: 'ring', count: 15, speed: 70, color: 'cartridge', gaps: { widthDeg: 54, atDeg: [70] } } },
    ],
  },
  // La Fuente de Agua de Oficina (M14 (j5)). «Borbotón»: two rings of gulps that come up, hang in
  // the air and fall back into the bottle, the second in the gaps of the first: you are between
  // them twice, once each way.
  'fuente-borboton': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 13, speed: 176, ebb: 1.6, color: 'glug' } },
      { at: 0.55, pattern: { kind: 'ring', count: 13, speed: 150, ebb: 1.6, offsetDeg: 13.8, color: 'glug' } },
    ],
  },
  // Paper cone cups that fly in arcs: a fan that bends one way, then one that bends the other.
  'fuente-vasos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 76, speed: 108, curl: 26, color: 'cone' }, turnDeg: -18 },
      { at: 0.4, pattern: { kind: 'fan', count: 5, spreadDeg: 76, speed: 108, curl: -26, color: 'cone' }, turnDeg: 18 },
    ],
  },
  // «Cambio de garrafa»: three fans of cups, bending this way and that.
  'fuente-vasos-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 5, spreadDeg: 84, speed: 116, curl: 30, color: 'cone' }, turnDeg: -20 },
      { at: 0.3, pattern: { kind: 'fan', count: 5, spreadDeg: 84, speed: 116, curl: -30, color: 'cone' }, turnDeg: 20 },
      { at: 0.7, pattern: { kind: 'fan', count: 4, spreadDeg: 50, speed: 124, color: 'cone' } },
    ],
  },
  // Its two taps open at once: the cold one (blue) sweeps in from one side and the hot one (red, it
  // has never been hot) from the other; they cross in front of you.
  'fuente-grifos': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'spiral', arms: 1, steps: 13, stepDeg: 8, interval: 0.085, speed: 104, aimed: true, offsetDeg: -70, preview: true, color: 'drop' } },
      { at: 0.25, pattern: { kind: 'spiral', arms: 1, steps: 13, stepDeg: -8, interval: 0.085, speed: 104, aimed: true, offsetDeg: 70, preview: true, color: 'red' } },
    ],
  },
  // «Misma agua»: three rings of gulps, each further round.
  'fuente-borboton-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 13, speed: 190, ebb: 1.6, color: 'glug' } },
      { at: 0.5, pattern: { kind: 'ring', count: 13, speed: 168, ebb: 1.6, offsetDeg: 9.2, color: 'glug' } },
      { at: 1, pattern: { kind: 'ring', count: 13, speed: 146, ebb: 1.6, offsetDeg: 18.4, color: 'glug' } },
    ],
  },
  // A splash where it lands, before the puddle.
  'fuente-salpicadura': { kind: 'ring', count: 5, speed: 56, life: 1.1, color: 'drop' },
  // What was left in the empty bottle, at each knock.
  'garrafa-gotas': { kind: 'fan', count: 3, spreadDeg: 44, speed: 88, color: 'glug' },
  // La Política de Devoluciones (M14 (j6)). «Letra pequeña»: three rings of tiny slow letters with gaps
  // between their words, each ring turned so its words cover the gaps of the last.
  'politica-letra': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 45, speed: 56, radius: 2.4, life: 8, color: 'letter', gaps: { widthDeg: 26, atDeg: [0, 72, 144, 216, 288] } } },
      { at: 0.7, pattern: { kind: 'ring', count: 45, speed: 56, radius: 2.4, life: 8, color: 'letter', gaps: { widthDeg: 26, atDeg: [30, 102, 174, 246, 318] } } },
      { at: 1.4, pattern: { kind: 'ring', count: 45, speed: 56, radius: 2.4, life: 8, color: 'letter', gaps: { widthDeg: 26, atDeg: [0, 72, 144, 216, 288] } } },
    ],
  },
  // «Asteriscos»: they fan out wide, stop, and go where their note is: where you were.
  'politica-asteriscos': { kind: 'fan', count: 8, spreadDeg: 210, speed: 136, pause: { at: 0.6, wait: 0.45, lead: 0, note: true }, color: 'asterisk' },
  'politica-asteriscos-2': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'fan', count: 8, spreadDeg: 220, speed: 142, pause: { at: 0.6, wait: 0.4, lead: 0, note: true }, color: 'asterisk' } },
      { at: 0.55, pattern: { kind: 'fan', count: 6, spreadDeg: 160, speed: 142, pause: { at: 0.6, wait: 0.4, lead: 0, note: true }, color: 'asterisk' } },
    ],
  },
  // «Renglones»: lines of small print read at you, one under the other, each starting further to a side: between the second and the third.
  'politica-renglones': {
    kind: 'sequence',
    parts: [
      { at: 0, pattern: { kind: 'ring', count: 60, speed: 88, radius: 2.4, aimed: true, color: 'letter', gaps: { widthDeg: 284, atDeg: [180] } }, turnDeg: 0 },
      { at: 0.32, pattern: { kind: 'ring', count: 60, speed: 88, radius: 2.4, aimed: true, color: 'letter', gaps: { widthDeg: 284, atDeg: [180] } }, turnDeg: 34 },
      { at: 0.64, pattern: { kind: 'ring', count: 60, speed: 88, radius: 2.4, aimed: true, color: 'letter', gaps: { widthDeg: 284, atDeg: [180] } }, turnDeg: -34 },
    ],
  },
  // «Condiciones particulares»: the small print again, in a spiral nobody has read to the end.
  'politica-letra-2': { kind: 'spiral', arms: 7, steps: 22, stepDeg: 7, interval: 0.14, speed: 64, radius: 2.4, life: 8, color: 'letter' },
  // A frost ball shatters where it lands: a few slow splinters.
  'escarcha-esquirlas': { kind: 'ring', count: 6, speed: 52, offsetDeg: 30, color: 'ice' },
  // Generic aimed fan, for the weaker enemies.
  'abanico-3': { kind: 'fan', count: 3, spreadDeg: 30, speed: 90, color: 'red' },
  // Aimed burst with a little spread.
  'rafaga-5': { kind: 'burst', count: 5, interval: 0.12, jitterDeg: 6, speed: 120, color: 'red' },
  // Wavy ring: bullets snake as they travel.
  'onda-anillo': { kind: 'ring', count: 10, speed: 60, aimed: true, wave: { amp: 8, freq: 2 }, color: 'cyan' },
};
