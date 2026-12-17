// Short texts the game shows. All visible text follows the humour guide in docs/DISENO.md.

/** Over a boss's name in its entrance card. */
export const BOSS_CARD_SUBTITLE = 'Jefa de planta · Almacén de devoluciones';
/** Bottom corner of the entrance card, once it can be skipped. */
export const BOSS_CARD_SKIP = 'Disparar: saltar';

/** Over the phase name when a boss changes phase (n is the phase, from 1). */
export const bossPhaseLabel = (n: number): string => `Fase ${n} · Hemos actualizado nuestras condiciones`;

/** Stamped over a boss when it finally comes apart, and the line under it. */
export const BOSS_DOWN_STAMP = 'Liquidación total';
export const BOSS_DOWN_LINE = 'La Dirección ha cesado su actividad. Nadie responderá a su reclamación.';

/** Shown when the test room brings its enemies back. */
export const RESTOCK_LINE = 'Reposición de stock';

/** Shown when the last enemy of a combat room falls and the shutters roll up. */
export const DOORS_OPEN_LINES: readonly string[] = [
  'Trámite completado · Valore nuestra atención',
  'Puertas desbloqueadas · Gracias por su paciencia',
  'Su reclamación ha sido archivada',
  'Sala despejada · Encuesta de satisfacción enviada',
];

/** Over the mixer when its slider jams on the red notch. */
export const TURBO_LINE = 'Turbo';
/** Over a critical hit (the gaming mouse). */
export const CRIT_LINE = 'Doble clic';
/** When the backup brings the toaster back. */
export const REVIVE_LINE = 'Restaurando copia del martes';
/** Mascota Virtual (M10 6b2): fed after a clean room (with its level), and dead of a hit. */
export const petFedLine = (level: number, max: number): string => (level >= max ? 'Mascota feliz (de momento)' : `Mascota alimentada ${level}/${max}`);
export const PET_DEAD_LINE = 'Tu mascota ha muerto. Otra vez';
/** Caja de Cartón Vacía (M10 6a): over the toaster when a hit does nothing. */
export const SHRUG_LINE = 'Era solo la caja';
/** Taza de Mejor Empleado (M10 planta 4 6a): over the toaster when the first hit takes its bonus away. */
export const MUG_LOST_LINE = 'Empleado del mes: otro';
/** Contrato en Prácticas (M10 planta 4 6b1): on the next floor, when the contract ends. */
export const TRIAL_END_LINE = 'Contrato no renovado';
/** Tarjeta de Fichar (M10 planta 4 6b1): the time stamped when a room is cleared fast enough. */
/** Código Promocional Caducado (M11 6a): where the prize chest should have turned up. */
export const EXPIRED_LINE = 'Promoción caducada';
/** Llamada Grabada (M11 6b1): over the enemy that hurt the toaster, now marked. */
export const RECORDED_LINE = 'Llamada grabada';
/** Etiquetadora: the third label on the same enemy goes off (one of these, at random). */
export const MARKDOWN_LINES: readonly string[] = ['Rebajado', 'Rebajado -30 %', 'Rebajado -50 %', 'Rebajado -70 %', 'Rebajado: sin devolución'];
/** Datáfono sin Contacto (M14 (v2)): over the enemy that falls paying an instalment (one of these, at random). */
export const REPOSSESSED_LINES: readonly string[] = ['Embargado', 'Pagado el último plazo', 'Impago', 'Saldo insuficiente'];
/** Lector de Códigos (M14 (v3)): the price over whoever keeps going through the scanner, «n» hits after the first. */
export const scanPrice = (n: number): string => `${1 + n * 2},99 €`;
export const SCAN_TOP_LINE = 'Error en caja';
/** Tragaperras de Bar: the jackpot. */
export const JACKPOT_LINE = 'Premio sujeto a retención';
/** Teléfono de Góndola (M14 (v4)): over whoever it hangs up on (one of these, at random). */
export const HUNG_UP_LINES: readonly string[] = ['Ha colgado', 'Tu, tu, tu...', 'Llamada finalizada', 'Le atenderá otro compañero'];
/** Hoja de Reclamaciones (M11 6b2): over the enemy that hurt the toaster, the complaint filed. */
export const COMPLAINT_LINE = 'Reclamación presentada';
/** Valoración de Cinco Estrellas (M11 6b2): a star earned, the heart they pay, or the stars wiped by a hit. */
export const starsLine = (stars: number, need: number): string => `Valoración: ${stars} de ${need}`;
export const STARS_PAID_LINE = 'Cinco estrellas: +1 corazón';
export const STARS_LOST_LINE = 'Valoración retirada';
/** El Becario Eterno, «Experiencia demostrable» (M13 (5)): a point earned (+4 % each), or half of it lost to a hit. */
export const meritLine = (level: number, max: number): string => (level >= max ? 'Experiencia: no hay más que aprender' : `Experiencia demostrable: ${level}`);
export const MERIT_LOST_LINE = 'No se valora';
/** The Móvil Reacondicionado, «Batería al 1 %» (M13 (6)): switched off by standing still, and back on. */
export const PHONE_OFF_LINE = 'Batería: 1 %';
export const PHONE_ON_LINE = 'Reiniciado. 17 actualizaciones pendientes';
/** Número de Turno (M11 6b1): over the toaster each time the queue moves on (it never gets to the 87). */
export const queueLine = (level: number, top: boolean): string => (top ? 'Siguiente, por favor' : `Van por el ${12 + level}`);
export const punchLine = (secs: number): string => `Fichado: 0:${String(Math.floor(secs)).padStart(2, '0')}`;
/** Over a printer when it jams. */
export const JAM_LINE = 'Atasco de papel';
/** Over a fake charger when it jumps up. */
export const REVEAL_LINE = 'No homologado';

/** Over a wind-up robot when it runs down. */
export const WIND_DOWN_LINE = 'Cuerda agotada';
/** Over a shredder about to lunge. */
export const SHRED_JAM_LINE = 'Atasco';
/** Over a photocopier's copy as it comes out, and over the photocopier when it breaks (its copies fade). */
export const COPY_LINE = 'Copia no compulsada';
export const TONER_OUT_LINE = 'Sin tóner';
/** Over the toaster when it tries to roll on a stamp's ink (and over the stamp when it stamps). */
export const ROLL_DENIED_LINE = 'Solicitud denegada';
export const STAMP_LINE = 'Denegado';
/** Over an air conditioner when it starts blowing its frost (the display never changes). */
export const AC_LINE = 'A 17 grados';
/** A ticket dispenser's turn (M11 (4a)): the number, always three digits, as on its screen. */
export const turnNumber = (n: number): string => String(n).padStart(3, '0');
/** Over the circle when it is called, and when the toaster gets there in time or does not. */
export const turnCallLine = (n: number, desk: number): string => `Turno ${turnNumber(n)}, ventanilla ${desk}`;
export const TURN_SERVED_LINE = 'Atendido';
export const TURN_LOST_LINE = 'Turno perdido';
/** Bumping into the queue posts' tape (M11 (4b)), and the tape snapping back when one breaks. */
export const TAPE_BUMP_LINE = 'No se cuele';
export const TAPE_SNAP_LINE = 'Cola disuelta';
/** The virtual assistant (M11 (4c)): typing, its shield going up, and when it breaks. */
export const TYPING_LINE = 'Escribiendo...';
export const FAQ_LINE = 'Pregunta frecuente';
/** A virtual assistant evading the question (its first sidestep). */
export const SIDESTEP_LINE = 'Reformule su pregunta';
/** A forklift putting it in reverse. */
export const REVERSE_LINE = 'Vehículo en maniobra';
/** The Router hopping to one of its repeaters (its first hop, BossBrain.handoff). */
export const HANDOFF_LINE = 'Cambiando de punto de acceso...';
/** The Muñeco striking its first pose on its catwalk (BossBrain.catwalk). */
export const POSE_LINE = 'Posando para el catálogo';
/** The Director kicking off in his chair for the first time (BossBrain.chair). */
export const CHAIR_LINE = 'Mantenga la distancia de seguridad';
/** The Fuente spilling some of its water for the first time (BossBrain.slosh), and its empty bottle about to roll. */
export const SPILL_LINE = 'Suelo mojado. Avisado queda.';
export const BOTTLE_LINE = 'Envase retornable';
/** The Política de Devoluciones laying its clauses (M14 (j6)): one at random, over its head. */
export const CLAUSE_LINES: readonly string[] = [
  'Cláusula 7: esta zona no admite devoluciones',
  'Cláusula 12: queda prohibido estar aquí',
  'Cláusula 14.b: véase la cláusula 14.b',
  'Cláusula 22: el suelo es propiedad de la empresa',
];
/** Rolling itself up for the first time (BossBrain.scroll). */
export const SCROLL_LINE = 'Documento en trámite';
/** The Centralita plugging her cord into the wall for the first time (BossBrain.cord). */
export const CORD_LINE = 'Un momento, le conecto';
/** The Trituradora marking its first run on its tracks (BossBrain.treads). */
export const TREAD_LINE = 'Recogida a domicilio';
/** The Consola lagging (BossBrain.lag): its first snap to its ghost, and its first rubber-band back. */
export const LAG_LINE = 'Conexión inestable';
export const LAG_BACK_LINE = 'Reconectando...';
export const HELP_ASK_LINE = '¿Le he ayudado?';
/** The reception phone (M11 (4d)): passing you on to a colleague, or, with nobody left, putting you on hold. */
export const TRANSFER_LINE = 'Le paso con un compañero';
export const HOLD_LINE = 'No cuelgue, por favor';
/** La Centralita (M11 5b): the departments of her room (BossPhase.transfer), 1-4, as painted on the floor. */
export const DEPARTMENT_NAMES: readonly string[] = ['Reclamaciones', 'Facturación', 'Averías', 'Bajas'];
/** Her voice menu reading itself out while the zones light up. */
export const MENU_INTRO_LINES: readonly string[] = [
  'Escuche atentamente las siguientes opciones',
  'Nuestro menú ha cambiado',
  'Para continuar en español, no haga nada',
  'Por su seguridad, esta llamada podrá ser grabada',
];
/** And the option she picks (`n` is the zone to press). */
export const menuOptionLine = (n: number, k: number): string =>
  [
    `Para reclamaciones, pulse ${n}`,
    `Para hablar con un operador, pulse ${n}`,
    `Si su producto no funciona, pulse ${n}`,
    `Para darse de baja, pulse ${n}`,
    `Para escuchar de nuevo este menú, pulse ${n}`,
    `Para todo lo demás, pulse ${n}`,
  ][k % 6]!;
/** The bell before she puts you through, and where you end up (`dept` 1-4). */
export const DEPT_MARK_LINE = 'Un momento, le transfiero';

/** Over the Centralita while she is quiet (BossPhase.mute, M11 (5c)): the busy tone, written down. */
export const MUTE_LINE = 'Pi. Pi. Pi.';
export const deptTransferLine = (dept: number): string => `Departamento de ${DEPARTMENT_NAMES[dept - 1] ?? 'Otros'}. Espere.`;

/** Over a remote-control car when its batteries give out. */
export const STALL_LINE = 'Pilas no incluidas';

/** Over the toaster when it steps on a building piece. */
export const BRICK_LINE = 'Pieza pisada';

/** Over a webcam when it starts recording, when it loses you, and when it tells the others. */
export const REC_LINE = 'Grabando';
export const REC_LOST_LINE = 'Conexión perdida';
export const ALERT_LINE = 'Compartiendo pantalla';

/** What the smart speaker answers when it is full (in turn), and what it asks when nobody talks to it. */
export const SPEAKER_LINES = ['Perdona, no te he entendido', 'Vale. Añadido a tu cesta', 'Esto es lo que he encontrado'] as const;
export const SPEAKER_BORED_LINE = '¿Sigues ahí?';

/** Title of the sick-leave report (parte de baja) shown instead of «game over». */
export const DOWN_TITLE = 'Parte de baja';
export const DOWN_HINT = 'R o clic: pedir otra unidad';
/** Red stamp slammed onto the report. */
export const DOWN_STAMP = 'Dado de baja';
export const DOWN_UNIT = 'Tostadora Reacondicionada';

/**
 * Cause of the breakdown, by what dealt the last blow (enemy id, or 'maniqui') and how.
 * Read as «Causa: …». Missing entries fall back to DOWN_CAUSE_DEFAULT.
 */
export const DOWN_CAUSES: Record<string, { bullet?: string; contact?: string }> = {
  aspirador: { contact: 'Atropello por aspirador en oferta' },
  bidon: { contact: 'Bidón de aceite usado sin etiquetar' },
  regleta: { contact: 'Regleta con catorce aparatos y un solo enchufe' },
  estanteria: { contact: 'Caída de stock sobre el personal' },
  microondas: { bullet: 'Exposición prolongada a microondas', contact: 'Golpe con microondas sin seguro' },
  bombilla: { bullet: 'Sobretensión de un mando intermedio', contact: 'Roce con un mando intermedio' },
  polilla: { contact: 'Ataque de polilla leal a la empresa' },
  batidora: { contact: 'Batido a velocidad turbo' },
  mando: { bullet: 'Zapeo a quemarropa', contact: 'Cambio de canal no solicitado' },
  impresora: { bullet: 'Factura impagada', contact: 'Atasco de papel con daños personales' },
  cargador: { bullet: 'Calambre de un cargador no homologado', contact: 'Cargador no homologado' },
  'raton-inalambrico': { bullet: 'Doble clic accidental', contact: 'Ratón que apareció de repente' },
  webcam: { bullet: 'Foto subida sin consentimiento', contact: 'Videollamada sorpresa' },
  altavoz: { bullet: 'Respuesta a una pregunta que nadie hizo', contact: 'Asistencia por voz a domicilio' },
  'robot-cuerda': { bullet: 'Tuerca suelta de un juguete de segunda mano', contact: 'Atropello por juguete sin frenos' },
  'coche-teledirigido': { contact: 'Atropello por un coche sin carné' },
  destructora: { bullet: 'Papeleo devuelto sin leer', contact: 'Triturado por error' },
  climatizador: { bullet: 'Resfriado de oficina', contact: 'Arrollado por un climatizador' },
  'dispensador-turnos': { bullet: 'Corte con tique de turno, ya caducado', contact: 'Atendido por orden de llegada' },
  'telefono-recepcion': { bullet: 'Llamada perdida, de las que no se devuelven', contact: 'Transferido a otro departamento' },
  'asistente-virtual': { bullet: 'Respuesta automática que no respondía a nada', contact: 'Atropellado por la ayuda' },
  'poste-cola': { bullet: 'Rodamiento perdido de una cola', contact: 'Reconducido a la cola por un poste' },
  sello: { bullet: 'Mancha de tinta indeleble', contact: 'Denegado, con sello y fecha' },
  fotocopiadora: { bullet: 'Corte con folio, por duplicado', contact: 'Atropello por fotocopiadora averiada' },
  'sobre-sorpresa': { bullet: 'Confeti de papel de regalo en el ojo', contact: 'Sobre abierto con los dientes' },
  'munequito-repetido': { contact: 'Mordisco de un repetido' },
  'munequito-dorado': { bullet: 'Fiebre del coleccionista', contact: 'Edición limitada en la cara' },
  'cubo-piezas': { contact: 'Pieza pisada descalzo de madrugada' },
  'router-wifi': { bullet: 'Exceso de cobertura', contact: 'Reinicio forzoso' },
  'muneco-moda': { bullet: 'Tacón de la temporada pasada', contact: 'Atropello en plena pasarela' },
  'director-rrhh': { bullet: 'Despido por carta certificada', contact: 'Atropellado por una silla ergonómica' },
  centralita: { bullet: 'Llamada finalizada por el sistema', contact: 'Arrollado por un cuadro de clavijas' },
  trituradora: { bullet: 'Diagnosticado sin solución', contact: 'Recogido para reacondicionar' },
  carretilla: { contact: 'Ensartado por una carretilla fuera de servicio' },
  // The workshop's own belts (M12 (3b3)), into their rollers.
  cinta: { contact: 'Procesado en cadena sin cita previa' },
  'fuente-agua': { bullet: 'Hidratación corporativa, en la cara', contact: 'Arrollado en una conversación de pasillo' },
  'garrafa-vacia': { bullet: 'Última gota de una garrafa', contact: 'Atropellado por un envase retornable' },
  'politica-devoluciones': { bullet: 'Letra pequeña, leída demasiado cerca', contact: 'Arrollado por un contrato' },
  clausula: { contact: 'Cláusula sin leer, pisada' },
  'silla-director': { contact: 'Atropello por silla de dirección sin director' },
  repetidor: { bullet: 'Señal repetida', contact: 'Tropiezo con un repetidor' },
  'consola-coleccionista': { bullet: 'Cartucho de edición limitada', contact: 'Atropellado por contenido exclusivo' },
  'caja-botin': { bullet: 'Cupón no canjeable', contact: 'Tropiezo con una caja de botín sin abrir' },
  'nube-almacenamiento': { bullet: 'Sincronizado sin su consentimiento', contact: 'Absorbido por la nube (sin opción de descarga)' },
  'lavadora-eco': { bullet: 'Calcetín desparejado a 1400 revoluciones', contact: 'Arrollado por un electrodoméstico de clase A+++' },
  'nevera-suprema': { bullet: 'Congelación por orden de la Dirección', contact: 'Portazo de la Dirección' },
  maniqui: { bullet: 'Disparo de un maniquí de exposición' },
};
export const DOWN_CAUSE_DEFAULT = 'Daños por mal uso';

/** Second line under the cause: why nobody is going to pay for it. */
export const DOWN_COVERAGE: readonly string[] = [
  'No cubierto por la garantía.',
  'Excluido en la cláusula 14.b.',
  'Uso doméstico no autorizado.',
  'El aparato se usó. Eso anula la garantía.',
  'Daño estético: no afecta al funcionamiento.',
];

/** «Recomendación del fabricante»: a different joke each time. */
export const DOWN_ADVICE: readonly string[] = [
  'Compre el modelo nuevo. Es igual, pero cuesta más.',
  'Repararla cuesta más que una nueva. Lo diseñamos así.',
  'Llame a atención al cliente. Su llamada es muy importante.',
  'Lleve el aparato al punto limpio. Está a 40 km.',
  'La garantía venció ayer. Siempre vence ayer.',
  'Las piezas de recambio llegan en 6 a 8 semanas. Si llegan.',
  'Suscríbase a Tostadora Plus y averíese sin anuncios.',
  'Desenchufe, espere diez segundos y compre otra.',
  'Valore su experiencia del 1 al 10. Solo se admite el 10.',
  'Su unidad será sustituida por otra idéntica de peor calidad.',
];

/** Seconds as a clock: 44 → «0:44», 125 → «2:05». */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Label of the row of icons (weapons and items) at the foot of the reports. */
export const REPORT_GEAR = 'Equipaje';
/** Under the reports, next to the main hint. */
export const REPORT_MENU_HINT = 'Esc: menú principal';
/** The same hints (DOWN_HINT, WIN_HINT…) as `k` has them: with a gamepad, its buttons. */
export const reportHint = (hint: string, k: KeyWords): string => {
  const back = k.pad ? REPORT_MENU_HINT.replace('Esc', k.pad.back) : REPORT_MENU_HINT;
  return `${k.pad ? hint.replace('R o clic', k.pad.again) : hint} · ${back}`;
};

/** The cause line for a report, from what took the player down. */
export function downCause(by: string, how: 'bullet' | 'contact'): string {
  return DOWN_CAUSES[by]?.[how] ?? DOWN_CAUSE_DEFAULT;
}

export interface DownReportInfo {
  by: string;
  how: 'bullet' | 'contact';
  room: string;
  seconds: number;
  kills: number;
  coupons: number;
  /** Who hit it on this floor (hurtLine), if it is to be told. */
  hurts?: string;
}

/** Label of the line with who hit it (M14f (f2)), and what there is no name for. */
export const REPORT_HURTS = 'Golpes';
const HURTS_REST = 'Otros';
/** What hits without being an enemy. */
const HURT_NAMES: Record<string, string> = { regleta: 'Regleta', cinta: 'Cinta', clausula: 'Cláusula', maniqui: 'Maniquí' };

/**
 * «Bombilla 3 · Polilla 1 · Otros 2»: who hit it and how many times, the worst first, as many as `fits`
 * says there is room for. `name` gives an enemy's name, if it is one; here only its first word is used
 * (the surnames are for the glossary).
 */
export function hurtLine(hurts: Readonly<Record<string, number>>, name: (id: string) => string | undefined, fits: (text: string) => boolean): string {
  const by = new Map<string, number>();
  let total = 0;
  for (const [id, n] of Object.entries(hurts)) {
    total += n;
    const who = name(id)?.replace(/^(El|La|Los|Las) /, '').split(' ')[0] ?? HURT_NAMES[id];
    if (who) by.set(who, (by.get(who) ?? 0) + n);
  }
  const named = [...by].map(([who, n]) => ({ who, n })).sort((a, b) => b.n - a.n);
  for (let k = named.length; k >= 0; k--) {
    const rest = total - named.slice(0, k).reduce((sum, h) => sum + h.n, 0);
    const parts = [...named.slice(0, k).map((h) => `${h.who} ${h.n}`), ...(rest > 0 ? [`${HURTS_REST} ${rest}`] : [])];
    const line = parts.join(' · ');
    if (k === 0 || fits(line)) return line;
  }
  return '';
}

/**
 * The lines of the sick-leave report, top to bottom. `pick(n)` chooses an index in [0, n): the
 * coverage excuse and the manufacturer's advice change every time.
 */
export function downReport(info: DownReportInfo, pick: (n: number) => number, who: DownWording = TOASTER_WORDING): { label: string; text: string }[] {
  return [
    { label: 'Unidad', text: who.unit },
    { label: 'Causa', text: downCause(info.by, info.how) },
    { label: '', text: who.coverage[pick(who.coverage.length)]! },
    ...(info.hurts ? [{ label: REPORT_HURTS, text: info.hurts }] : []),
    { label: 'Sala', text: info.room },
    { label: who.lifeLabel, text: `${clock(info.seconds)} · Bajas: ${info.kills} · Cupones: ${info.coupons}` },
    { label: 'Recomendación del fabricante', text: who.advice[pick(who.advice.length)]! },
  ];
}

/** How a character's sick-leave report is worded (M13 (7c): each one's is in src/data/bajas.ts). */
export interface DownWording {
  unit: string;
  lifeLabel: string;
  coverage: readonly string[];
  advice: readonly string[];
}

const TOASTER_WORDING: DownWording = { unit: DOWN_UNIT, lifeLabel: 'Vida útil', coverage: DOWN_COVERAGE, advice: DOWN_ADVICE };

/** Over the goods lift when it is ready to go down after the boss. */
export const liftLine = (level: number): string => `Montacargas a la planta ${level} · Carga máxima: una tostadora`;
/** Over the Servicio Técnico's lift (M12 (2)) when it is ready to go up, with the appointment. */
export const SERVICE_LIFT_LINE = 'Servicio Técnico Oficial · Solo con cita previa';
/** Over the fallen Centralita with the appointment: the run is won, and there is more. */
export const SERVICE_WON_LINE = 'Incidencia cerrada. Su cita le espera arriba.';
/** Floats up when the toaster picks up a spare heart. */
export const HEART_LINE = 'Recambio original';
/** Over the toaster when it picks up a Garantía Provisional (M9b 12a). */
export const SHIELD_LINE = 'Garantía provisional · 30 días';
/** When the provisional warranty takes a hit, and when it is used up. */
export const SHIELD_HIT_LINE = 'Cubierto. Esta vez.';
export const SHIELD_GONE_LINE = 'Garantía agotada';
/** The special hearts (M9b 12b): the surge heart half gone, and broken (the shock); the turbo over. */
export const SURGE_HIT_LINE = 'Chisporrotea';
export const SURGE_LINE = 'Subida de tensión · daños no cubiertos';
export const TURBO_END_LINE = 'Fin del modo turbo';

/** The report shown when the floor is done (the toaster went down the lift). */
export const WIN_TITLE = 'Incidencia resuelta';
export const WIN_STAMP = 'Planta superada';
export const WIN_HINT = 'R o clic: empezar otra jornada';
/** The hint when there is another floor upstairs. */
export const WIN_HINT_NEXT = 'R o clic: siguiente planta';

/** «Siguiente: …» when there is a next floor, by its number. */
export const FLOOR_NAMES: Record<number, string> = {
  2: 'Planta 2: Informática. Cobertura limitada.',
  3: 'Planta 3: Juguetería. Edad recomendada: ninguna.',
  4: 'Planta 4: Oficinas. Horario flexible: siempre.',
  5: 'Planta 5: Atención al Cliente. Espere su turno.',
  6: 'Servicio Técnico Oficial. Solo con cita previa.',
};
/** Neutral on purpose: the boss of a floor may be the Nevera (she), the Router (he) or whoever comes next. */
export const WIN_RESULT = 'Jefatura de planta dada de baja';

/** «Siguiente: …» on the last floor there is (nothing upstairs yet). */
export const WIN_NEXT: readonly string[] = [
  'En obras. Disculpe las molestias.',
  'Pendiente de licitación.',
  'Cerrada por inventario.',
  'Disponible próximamente. Sin fecha.',
];

/**
 * The whole run won: the last floor's boss has fallen (M11 3). The same form, closing the
 * incident that opened when the toaster was thrown away.
 */
export const RUN_WIN_TITLE = 'Su incidencia ha sido cerrada';
export const RUN_WIN_STAMP = 'Incidencia cerrada';
export const RUN_WIN_HINT = 'R o clic: volver al Mostrador';
export const RUN_WIN_RESULT = 'Garantía restablecida. Sin efectos retroactivos';
/** «Resolución»: how the company closes it (a different one each time; none of them helps). */
export const RUN_WIN_RESOLUTION: readonly string[] = [
  'Su producto será reacondicionado y vendido otra vez.',
  'Se ha resuelto su incidencia. No nos consta cuál era.',
  'Caso cerrado por satisfacción presunta del cliente.',
  'Le enviaremos una encuesta. No cambiará nada.',
  'Su reclamación se archivará en la extensión 0.',
];

/** «Nota de la empresa»: a different joke each time. */
export const WIN_NOTES: readonly string[] = [
  'Su esfuerzo ha sido registrado y no será recompensado.',
  'Enhorabuena: ha ascendido a becario sin sueldo.',
  'Esta victoria no incluye garantía.',
  'Recuerde valorar a su jefatura de planta con cinco estrellas.',
  'Recoja su premio en la planta 7, ventanilla 3, de 9:00 a 9:05.',
  'La Dirección ha sido sustituida por otra idéntica. Gracias.',
];

export interface WinReportInfo {
  room: string;
  seconds: number;
  kills: number;
  coupons: number;
  /** The floor that comes next, if there is one (its number). */
  next?: number;
  /** The floor's best time so far (M14 (p3)). */
  record?: boolean;
  /** «Unidad»: who won it (M13 (7c)); the toaster if not said. */
  unit?: string;
}

/** The lines of the floor-done report, top to bottom (same layout as the sick-leave report). */
export function winReport(info: WinReportInfo, pick: (n: number) => number): { label: string; text: string }[] {
  return [
    { label: 'Unidad', text: info.unit ?? DOWN_UNIT },
    { label: 'Resultado', text: WIN_RESULT },
    { label: 'Sala', text: info.room },
    { label: 'Jornada', text: `${clock(info.seconds)}${info.record ? ` (${TIMES_RECORD})` : ''} · Bajas: ${info.kills} · Cupones: ${info.coupons}` },
    { label: 'Siguiente', text: (info.next !== undefined ? FLOOR_NAMES[info.next] : undefined) ?? WIN_NEXT[pick(WIN_NEXT.length)]! },
    { label: 'Nota de la empresa', text: WIN_NOTES[pick(WIN_NOTES.length)]! },
  ];
}

/** The lines of the run-won report (the last floor's boss has fallen), same layout as the others. */
export function runWinReport(info: WinReportInfo & { floors: number; totalSeconds: number; totalKills: number }, pick: (n: number) => number): { label: string; text: string }[] {
  return [
    { label: 'Unidad', text: info.unit ?? DOWN_UNIT },
    { label: 'Resultado', text: RUN_WIN_RESULT },
    { label: 'Sala', text: info.room },
    { label: 'Expediente', text: `${info.floors} plantas · ${clock(info.totalSeconds)} · Bajas: ${info.totalKills} · Cupones: ${info.coupons}` },
    { label: 'Resolución', text: RUN_WIN_RESOLUTION[pick(RUN_WIN_RESOLUTION.length)]! },
    { label: 'Nota de la empresa', text: WIN_NOTES[pick(WIN_NOTES.length)]! },
  ];
}

/**
 * How the texts name the keys (Opciones › Teclas can change them): each action's own key, and
 * all of its keys («WASD o flechas»). src/render/keymap.ts writes these from the options.
 */
export interface KeyWords {
  move: { own: string; all: string };
  roll: { own: string; all: string };
  reload: { own: string; all: string };
  swap: { own: string; all: string };
  use: { own: string; all: string };
  interact: { own: string; all: string };
  /** Playing with a gamepad (M14d (c2)): the rest of its buttons (with the keyboard, they are always the same). */
  pad?: PadWords;
}
export interface PadWords {
  aim: string;
  fire: string;
  /** After a report: go on. */
  again: string;
  /** In the menus: accept and go back (after a report, to the title). */
  confirm: string;
  back: string;
}
export const DEFAULT_KEY_WORDS: KeyWords = {
  move: { own: 'WASD', all: 'WASD o flechas' },
  roll: { own: 'Espacio', all: 'Espacio o mayúsculas' },
  reload: { own: 'R', all: 'R' },
  swap: { own: 'E', all: 'E' },
  use: { own: 'Q', all: 'Q' },
  interact: { own: 'F', all: 'F' },
};

/** The line of controls under the first room (and the test room's extra keys). */
export const controlsHint = (k: KeyWords): string =>
  `${k.move.own} mover · ${k.pad ? k.pad.aim : 'ratón'} apuntar · ${k.pad ? k.pad.fire : 'clic'} disparar · ${k.roll.own} rodar · ${k.reload.own} recargar`;
export const CONTROLS_HINT = controlsHint(DEFAULT_KEY_WORDS);
/** In the Mostrador nothing is shot: how to move, and where the run starts. */
export const hubHint = (k: KeyWords): string => `${k.move.own} mover · ${k.interact.own} hablar · la cinta de «Mercancía devuelta» empieza la partida`;
export const TEST_ROOM_HINT = '1-5 balas enemigas';
/** Instead of the ammo count while reloading. */
export const RELOADING = 'Recargando';

/** How to change weapon, shown the first time the toaster carries more than one. */
export const swapHint = (k: KeyWords): string => `${k.swap.own}${k.pad ? '' : ' o rueda del ratón'}: cambiar de arma`;
export const SWAP_HINT = swapHint(DEFAULT_KEY_WORDS);
/** Over a weapon just found (one at random). */
export const WEAPON_FOUND_LINES: readonly string[] = [
  'Sin ticket, sin garantía, sin preguntas',
  'Encontrado en Objetos Perdidos',
  'Producto de exposición',
  'Devuelto sin usar (casi)',
];

/** Active items: a line under its description when one is picked up (`n` batteries it needs). */
/** The hint of an active item that is used once and gone. */
export const singleUseHint = (k: KeyWords = DEFAULT_KEY_WORDS): string => `${k.use.own}: usar · un solo uso`;
export const activeHint = (n: number, k: KeyWords = DEFAULT_KEY_WORDS): string => `${k.use.own}: usar · necesita ${n} pila${n === 1 ? '' : 's'} (una por sala limpia)`;
/** Over the toaster when an active item is used, by effect. */
export const ACTIVE_LINES: Record<string, string> = {
  clearFire: 'Encuesta enviada. Gracias por su tiempo.',
  hold: 'Sala en espera. Por orden de llegada.',
  heal: 'Reparado. Sin garantía.',
  returnFire: 'Rehusado. Devuélvase.',
  swapGoods: 'Cambio aceptado. No se admiten cambios.',
  sellGoods: 'Vendido. Han regateado.',
};
/** Q with the batteries in but nothing for it to do (full life, no bullets near, nothing to swap), by effect. */
export const POINTLESS_LINES: Record<string, string> = {
  heal: 'No hay nada que pegar',
  returnFire: 'No hay nada que devolver',
  swapGoods: 'No hay nada que cambiar',
  sellGoods: 'No hay nada que vender',
};
/** Monedero Electrónico: what a blow costs. */
export const walletFeeLine = (n: number): string => `Comisión: -${n} ${n === 1 ? 'cupón' : 'cupones'}`;
/** Piloto de Avería: a heart less, and how much more it hits now. */
export const faultLine = (bonus: number): string => `Avería: daño +${Math.round(bonus * 100)} %`;
/** Q without enough batteries. */
export const NO_CHARGE_LINE = 'Sin batería';

/** Before the synergy's name, over the toaster and as the heading of the synergy box, when a synergy switches on. */
export const SYNERGY_LINE = 'Sinergia corporativa:';

/** Tickets and chests (M5). */
export const TICKET_LINE = 'Ticket de compra · válido 14 días';
export const CHEST_NAME = 'Caja Fuerte de Devoluciones';
/** The rare one, with only good things in it (nota del humano del 2026-10-30). */
export const CHEST_NAME_PREMIUM = 'Caja Fuerte Premium · Solo Clientes Oro';
export const CHEST_LOCKED_LINES: readonly string[] = [
  'Sin ticket no hay devolución',
  'Presente el ticket de compra',
  'Sin justificante no consta la compra',
  'Vuelva con el ticket. Y con paciencia',
];
/** Llave Allen Sobrante (M10 6b1): a chest opened without a ticket. */
export const ALLEN_LINE = 'Sobraba una pieza';
export const CHEST_OPEN_LINES: readonly string[] = [
  'Devolución aceptada',
  'Reembolso en especie',
  'Abierto por el cliente: no admite cambios',
  'Ticket sellado y archivado',
];

/** Second line of the description window: what kind of thing was picked up. */
export const ITEM_KIND_PASSIVE = 'Objeto pasivo · se queda contigo';
export const itemKindActive = (k: KeyWords): string => `Objeto activo · se usa con ${k.use.own}`;
export const itemKindWeapon = (k: KeyWords): string => `Arma · ${k.swap.own}${k.pad ? '' : ' o rueda'} para cambiar`;
export const ITEM_KIND_ACTIVE = itemKindActive(DEFAULT_KEY_WORDS);
export const ITEM_KIND_WEAPON = itemKindWeapon(DEFAULT_KEY_WORDS);

/** The pause menu (Esc, P or Start). */
export const PAUSE_TITLE = 'En pausa';
/** Under the title: a different one each time. */
export const PAUSE_LINES: readonly string[] = [
  'Su partida está en espera. No cuelgue.',
  'Pausa de cinco minutos. Le quedan cuatro.',
  'Descanso no remunerado.',
  'La Dirección ha detenido la producción para revisar sus márgenes.',
];
export const PAUSE_MENU = {
  resume: 'Continuar',
  options: 'Opciones',
  controls: 'Controles',
  newUnit: 'Pedir otra unidad',
  back: 'Volver',
} as const;
export const OPTIONS_TITLE = 'Opciones';
export const OPTION_LABELS = {
  volume: 'Volumen de efectos',
  music: 'Volumen de música',
  fullscreen: 'Pantalla completa',
  rumble: 'Vibración del mando',
  aimAssist: 'Ayuda de puntería (mando)',
  rings: 'Aro en las balas enemigas',
  shake: 'Temblor de cámara',
  flashes: 'Destellos suaves',
  bigText: 'Texto grande',
  keys: 'Cambiar teclas',
} as const;
/** Opciones › Teclas: which key does what. */
export const KEYS_TITLE = 'Teclas';
export const KEYS_SUB = 'Cambio de titularidad de las teclas. Sin coste adicional.';
export const KEYS_WAITING = 'Pulse la tecla nueva. Esc: cancelar.';
export const keysWaiting = (k: KeyWords): string => (k.pad ? KEYS_WAITING.replace('Esc', k.pad.back) : KEYS_WAITING);
export const KEYS_RESERVED = 'Esa tecla es de la pausa. Elija otra.';
export const KEYS_RESET = 'Restablecer de fábrica';
export const KEYS_NONE = 'Sin tecla';
export const KEYS_ACTIONS = {
  up: 'Arriba',
  down: 'Abajo',
  left: 'Izquierda',
  right: 'Derecha',
  roll: 'Rodar',
  reload: 'Recargar',
  swap: 'Cambiar de arma',
  use: 'Objeto activo',
  interact: 'Interactuar',
} as const;
export const CONFIRM_TITLE = '¿Pedir otra unidad?';
export const CONFIRM_TEXT = 'La unidad actual irá al punto limpio. Lo que lleva, también.';
export const CONFIRM_MENU = { yes: 'Sí, al punto limpio', no: 'No, que aguante' } as const;
export const CONTROLS_TITLE = 'Controles';
export interface PadButtons {
  a: string;
  b: string;
  x: string;
  y: string;
  lb: string;
  rb: string;
  lt: string;
  rt: string;
  start: string;
}
export const PAD_BUTTONS: PadButtons = { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', start: 'Start' };
export const CONTROLS_HEADERS = ['Teclado y ratón', 'Mando'] as const;
/** Action, keyboard and mouse, pad (`b`: what its buttons are called). */
export const controlsRows = (k: KeyWords, b: PadButtons = PAD_BUTTONS): readonly (readonly [string, string, string])[] => [
  ['Mover', k.move.all, 'Stick izquierdo'],
  ['Apuntar', 'Ratón', 'Stick derecho'],
  ['Disparar', 'Clic izquierdo', `${b.rt} o ${b.rb}`],
  ['Rodar', k.roll.all, `${b.a} o ${b.lt}`],
  ['Recargar', k.reload.all, b.x],
  ['Cambiar de arma', `${k.swap.all} o rueda`, b.y],
  ['Objeto activo', k.use.all, b.b],
  ['Hablar, comprar, abrir', k.interact.all, b.lb],
  ['Pausa', 'Esc o P', b.start],
];
export const CONTROLS_ROWS = controlsRows(DEFAULT_KEY_WORDS);
export const MENU_HINT = 'Flechas o WASD: elegir · Intro o espacio: aceptar · Esc: volver';
export const menuHint = (k: KeyWords): string => (k.pad ? `Cruceta: elegir · ${k.pad.confirm}: aceptar · ${k.pad.back}: volver` : MENU_HINT);
export const QUIT_TITLE = '¿Salir al menú principal?';
export const QUIT_TEXT = 'Esta partida se perderá. Como su garantía.';
/** Leaving a run that is kept (M14d (c1)): it waits at the entrance of this floor. */
export const quitKeptText = (level: number): string => `Tu expediente te esperará a la entrada de la planta ${level}.`;
/** Leaving the Mostrador, where there is nothing to lose. */
export const QUIT_HUB_TEXT = 'Aún no has reclamado nada. Nadie te echará de menos.';
export const QUIT_MENU = { yes: 'Sí, salir', no: 'No, sigo' } as const;
export const PAUSE_QUIT = 'Salir al menú principal';

/** The title screen. */
export const TITLE = 'Garantía Expirada';
export const TITLE_TAGLINE = 'Te vendieron una tostadora «para toda la vida». Duró hasta el martes.';
export const TITLE_MENU = {
  start: 'Presentar reclamación',
  practice: 'Sala de pruebas',
  options: 'Opciones',
  controls: 'Controles',
  credits: 'Créditos',
  /** Only in the desktop version (M15). */
  exit: 'Desenchufar y salir',
} as const;
/** Going on with the run that was left halfway (M14d (c1)), first on the title's menu when there is one. */
export const resumeLabel = (level: number): string => `Retomar expediente · Planta ${level}`;
/** Said at the entrance of the floor it goes on from. */
export const RESUME_LINE = 'Expediente retomado · Le atendemos por donde lo dejó';
/** A new run while another one is waiting. */
export const RESTART_TITLE = '¿Otra reclamación?';
export const restartText = (level: number): string => `Al pisar la cinta, tu expediente de la planta ${level} irá a la trituradora.`;
export const RESTART_MENU = { yes: 'Sí, empezar de cero', no: 'No, retomo el otro' } as const;
export const TITLE_FOOTER = 'Megamarket Outlet · Almacén de devoluciones';
export const CREDITS_TITLE = 'Créditos';
/** Who made it (the engine's line is added by the title screen: data files may not name it). Every outside resource is listed in CREDITOS.md. */
export const CREDITS_LINES: readonly string[] = [
  'Programación, arte, sonido y textos: Claude (Anthropic)',
  'Idea, partidas de prueba y notas al margen: j',
  'Todo lo demás se ha hecho a mano, en código, dentro del proyecto.',
  'Ningún electrodoméstico fue reparado durante el desarrollo.',
];

/** The inventory, in the pause menu. */
export const INVENTORY_MENU = 'Inventario';
export const INVENTORY_TITLE = 'Inventario';
export const INVENTORY_SUB = 'Lo que llevas encima. Sin ticket regalo.';
export const INVENTORY_EMPTY = 'Nada. Como la garantía.';
export const INVENTORY_WEAPON = 'Arma en mano';
export const INVENTORY_ITEMS = 'Objetos';
export const INVENTORY_SYNERGIES = 'Sinergias';
export const INVENTORY_NO_SYNERGY = 'Ninguna encendida';
/** Before the value an item changed: what it was without items. */
export const INVENTORY_BEFORE = 'antes';
export const inventoryBatteries = (charge: number, needs: number): string => `Pilas: ${charge} de ${needs}`;

/** The glossary (M14), in the pause menu and on the title: what has been taken apart and carried. */
export const GLOSSARY_MENU = 'Glosario';
/** The menu line when there are achievements not seen yet. */
export const glossaryMenuLabel = (news: boolean): string => (news ? `${GLOSSARY_MENU} · ¡Mérito nuevo!` : GLOSSARY_MENU);
export const GLOSSARY_TITLE = 'Catálogo de siniestros';
export const GLOSSARY_SUB = 'Fichas técnicas de todo lo que has desmontado o empuñado.';
export const GLOSSARY_TABS = { enemies: 'Enemigos', weapons: 'Armas', merits: 'Méritos' } as const;
export const GLOSSARY_UNKNOWN = 'Sin catalogar';
export const GLOSSARY_UNKNOWN_ENEMY = 'Desmonta uno y se abre su ficha. El catálogo no se rellena solo: eso sería automatizar un puesto.';
export const GLOSSARY_UNKNOWN_BOSS = 'Jefe de planta. Se cataloga cuando deja de serlo.';
export const GLOSSARY_UNKNOWN_WEAPON = 'Termina una planta o una partida con ella encima y queda fichada.';
/** The line under a known enemy: how many have been taken apart (a boss: how many times beaten). */
export const glossaryCount = (n: number, boss: boolean): string =>
  boss ? (n === 1 ? 'Derrotado una vez' : n > 1 ? `Derrotado ${n} veces` : 'Te ha derrotado, de momento') : n > 0 ? `Desmontados: ${n}` : 'Te ha desmontado, de momento';
export const GLOSSARY_HINT = 'Arriba y abajo: elegir · Izquierda y derecha: cambiar de pestaña · Esc: volver';
export const glossaryHint = (k: KeyWords): string => (k.pad ? GLOSSARY_HINT.replace('Esc', k.pad.back) : GLOSSARY_HINT);
/** The achievements' tab (M14 (l2)): how far along one is, and what an unearned one says under it. */
export const meritProgress = (done: number, needed: number, earned: boolean): string =>
  earned ? 'Conseguido' : needed > 1 ? `Llevas ${done} de ${needed}` : 'Sin conseguir';
export const MERIT_PENDING = 'Sin conseguir. El chiste viene con el mérito, como las pilas: no incluido.';
export const MERIT_NEW = 'Nuevo';
/** The notice that comes up in a run when one is earned. */
export const MERIT_TOAST = 'Mérito conseguido';
/**
 * What an achievement lets into the loot (M14 (l3)): on its card in the tab (before and after
 * earning it) and as the notice's third line.
 */
export const meritReward = (name: string, earned: boolean): string =>
  earned ? `Desbloqueado: ${name}. Ya sale en cofres y tiendas.` : `Premio: ${name}. Hasta entonces, agotado en todos los cofres.`;
export const meritToastReward = (name: string): string => `Nuevo en los cofres: ${name}`;
export const glossaryTab = (label: string, known: number, total: number): string => `${label} (${known}/${total})`;

/** The title screen's record of past runs (src/sim/profile.ts). */
export const HISTORY_MENU = 'Historial';
export const HISTORY_TITLE = 'Historial de reclamaciones';
export const HISTORY_SUB = 'Guardado en este navegador. No en la nube: no nos fiamos.';
export const HISTORY_SUB_DISK = 'Guardado en este ordenador. No en la nube: no nos fiamos.';
export const HISTORY_EMPTY = 'Sin reclamaciones. Todavía.';

export interface HistoryInfo {
  runs: number;
  downs: number;
  floorsCleared: number;
  bestFloorSeconds: number | null;
  bossesBeaten: number;
  kills: number;
  coupons: number;
  longestRun: number;
  found: number;
  findable: number;
  weapons: number;
  findableWeapons: number;
  /** The cause line of the most frequent breakdown (downCause) and how many times, if any. */
  cause: { text: string; times: number } | null;
}

/** The lines of the record, top to bottom. */
export function historyLines(h: HistoryInfo): { label: string; text: string }[] {
  return [
    { label: 'Reclamaciones presentadas', text: String(h.runs) },
    { label: 'Unidades dadas de baja', text: String(h.downs) },
    { label: 'Plantas superadas', text: h.bestFloorSeconds === null ? String(h.floorsCleared) : `${h.floorsCleared} · la más rápida en ${clock(h.bestFloorSeconds)}` },
    { label: 'Jefas de planta liquidadas', text: String(h.bossesBeaten) },
    { label: 'Electrodomésticos desmontados', text: String(h.kills) },
    { label: 'Cupones reunidos', text: String(h.coupons) },
    { label: 'Vida útil más larga', text: clock(h.longestRun) },
    { label: 'Objetos descubiertos', text: `${h.found} de ${h.findable}` },
    { label: 'Armas descubiertas', text: `${h.weapons} de ${h.findableWeapons}` },
    { label: 'Causa de baja más habitual', text: h.cause ? `${h.cause.text} (${h.cause.times})` : 'Ninguna (aún)' },
  ];
}

/** The daily challenge (M14 (r1), src/sim/daily.ts): its screen on the title. */
export const DAILY_MENU = 'Reto del día';
export const DAILY_TITLE = 'Boletín de ofertas del día';
export const DAILY_SUB = 'La misma partida para todo el mundo. Las mismas excusas también.';
export const DAILY_START = 'Aprovechar la oferta';
/** The kind line of the gift's card when the challenge starts. */
export const DAILY_GIFT_KIND = 'Regalo del día · ya en la bolsa';
export const DAILY_FOOT = 'Oferta válida hasta las 23:59 o fin de existencias.';
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** «AAAA-MM-DD» and its day of the week (0 Sunday) → «jueves 12 de noviembre». */
export function dailyDate(key: string, weekday: number): string {
  const [, m, d] = key.split('-').map(Number) as [number, number, number];
  return `${WEEKDAYS[weekday]} ${d} de ${MONTHS[m - 1]}`;
}

export interface DailyInfo {
  key: string;
  /** 0 Sunday … 6 Saturday (src/sim/daily.ts, dayOfWeek). */
  weekday: number;
  number: number;
  character: string;
  gift: string;
  best: { level: number; won: boolean; seconds: number; kills: number; tries: number } | null;
  streak: number;
}

/** The lines of the day's bulletin, top to bottom. */
export function dailyLines(i: DailyInfo): { label: string; text: string }[] {
  const b = i.best;
  return [
    { label: `Boletín núm. ${i.number}`, text: dailyDate(i.key, i.weekday) },
    { label: 'Producto', text: `${i.character} (no se admiten cambios)` },
    { label: 'Regalo del día', text: `${i.gift} (sin garantía)` },
    { label: 'Intentos hoy', text: b ? String(b.tries) : 'Ninguno. Aún.' },
    {
      label: 'Mejor intento',
      text: !b ? 'Sin estrenar' : b.won ? `Incidencia cerrada en ${clock(b.seconds)}` : `Planta ${b.level} · ${b.kills} desmontados · ${clock(b.seconds)}`,
    },
    { label: 'Días seguidos', text: i.streak === 1 ? '1 (es un comienzo)' : String(i.streak) },
  ];
}

/** The line the sick-leave report adds in a daily challenge: this attempt and the day's best. */
export function dailyReportLine(r: { tries: number; level: number; won: boolean }): { label: string; text: string } {
  return { label: 'Reto del día', text: `Intento ${r.tries} · Lo mejor de hoy: ${r.won ? 'incidencia cerrada' : `planta ${r.level}`}` };
}

// The tablón «Productos en Exposición» of the Mostrador (src/render/board.ts).
export const BOARD_TITLE = 'Productos en Exposición';
/** An unlocked character that cannot be played yet (they arrive in a later version). */
export const BOARD_RESTOCK = 'Reposición pronto';
/** Next to the character on display, once there are several to pick (M13 (1)). */
export const BOARD_SHOWN = 'En exposición';
/** The tablón's foot while there are several to pick: how to put another on display. */
export const boardHint = (k: KeyWords): string => `${k.interact.own}: cambiar el producto en exposición`;
export const BOARD_FOOT = 'Unidades limitadas. Condiciones sujetas a cambios sin previo aviso.';

// The archivador «Reclamaciones sin Resolver» of the Mostrador (src/render/archivo.ts).
export const ARCHIVE_TITLE = 'Reclamaciones sin Resolver';
/** Nothing found yet: the open drawer says so. */
export const ARCHIVE_EMPTY = 'Cajón vacío. Su reclamación será atendida por riguroso orden de llegada.';
/** Next to a document found in the last run. */
export const ARCHIVE_NEW = 'Nuevo';
export const archivePage = (i: number, n: number): string => `Hoja ${i} de ${n}`;
/**
 * Under the toaster when the interact button would do something (nota del humano del
 * 2026-10-30): the key and what it does there.
 */
export const INTERACT_VERBS = {
  chest: 'Abrir',
  tip: 'Volcar',
  shop: 'Comprar',
  grab: 'Coger',
  caja: 'Hablar',
  telefono: 'Descolgar',
  turnos: 'Coger número',
  chatarrero: 'Hablar',
  tablon: 'Mirar',
  archivador: 'Abrir cajón',
  cita: 'Leer la letra pequeña',
  buzon: 'Hablar',
  regalo: 'Hablar',
  fichador: 'Hablar',
  mochila: 'Hablar',
  cajero: 'Hablar',
} as const;
export const interactPrompt = (k: KeyWords, verb: string): string => `${k.interact.own}: ${verb}`;
export const archiveHint = (k: KeyWords): string => `${k.interact.own}: pasar hoja`;
/** Over a story document picked up in a secret room (it goes to the archivador). */
export const docFoundLine = (kind: string): string => `${kind}: al archivador`;
// A visitor's errand (M14 (p1)), over the toaster: a room counts, a hit undoes the ones it had, a room that did not count.
export const errandCount = (n: number, of: number): string => `Encargo: ${n} de ${of}`;
export const ERRAND_LOST = 'Encargo: vuelta a empezar';
export const ERRAND_MISSED = 'Esta sala no cuenta';
// The Mochila's parcel: it took a blow, or the last one (there is another waiting at the entrance).
export const PARCEL_DENTED = 'Pedido abollado';
// What the Cajero keeps of the deposit when the boss falls too late.
export const depositLate = (kept: number): string => `Fuera de plazo. Comisión: ${kept} ${kept === 1 ? 'cupón' : 'cupones'}`;
export const PARCEL_LOST = 'Pedido devuelto. Hay otro en la entrada';

// The Sala de Espera's panels (M14 (p3), src/render/espera.ts).
/** The Reloj de Fichar: the best time of each floor. */
export const TIMES_TITLE = 'Registro de jornada';
export const TIMES_FLOORS: readonly string[] = ['Almacén', 'Informática', 'Juguetería', 'Oficinas', 'Atención al Cliente', 'Servicio Técnico'];
export const TIMES_EMPTY = 'Sin fichar';
export const TIMES_TOTAL = 'Jornada completa';
export const TIMES_HINT = 'Cada marca suya es el nuevo mínimo.';
/** Added to the floor's time in its report, when it beats the best one (with the Reloj in the waiting room). */
export const TIMES_RECORD = 'su mejor marca';
/** The Regalo sin Ticket: an item to start with, for the first ticket. */
export const GIFT_PANEL_TITLE = 'Envoltorio a elegir';
export const GIFT_PANEL_NOTE = 'Un objeto para empezar, a cambio de su primer ticket.';
export const GIFT_PANEL_NONE = 'Ninguno elegido';
/** The same in short, with big text. */
export const GIFT_PANEL_COST = 'Por su primer ticket';
export const GIFT_TAKEN = 'Elegido';
export const giftHint = (k: KeyWords): string => `${k.interact.own}: cambiar`;
/** Kind of the item in its card, as the run starts. */
export const GIFT_KIND = 'Cambiado por su ticket · ya en la bolsa';
/** The Buzón de Sugerencias: something to do on the next run's first floor. */
export const suggestionTitle = (runs: number): string => `Sugerencia núm. ${runs + 1}`;
export const suggestionDoneCount = (n: number, of: number): string => `Atendidas: ${n}/${of}`;
export const PRIZE_LABEL = 'Compensación';
export const prizeText = (p: { tickets: number } | { coupons: number }): string =>
  'tickets' in p ? (p.tickets === 1 ? 'un ticket' : `${p.tickets} tickets`) : `${p.coupons} cupones`;
export const SUGGESTION_TAKEN = 'Aceptada';
export const suggestionHint = (k: KeyWords, taken: boolean): string => `${k.interact.own}: ${taken ? 'devolver' : 'aceptar'}`;
/** Over the toaster when it is settled. */
export const SUGGESTION_DONE = 'Sugerencia atendida. No siente precedente.';
export const SUGGESTION_LOST = 'Sugerencia archivada sin leer';
/** What the interact button does at each one in the waiting room, once it has said its piece. */
export const WAITING_VERBS = { buzon: 'Leer la sugerencia', regalo: 'Elegir envoltorio', fichador: 'Ver las marcas' } as const;
export type WaitingId = keyof typeof WAITING_VERBS;
/** Whether a visitor has a panel in the waiting room (the rest only talk). */
export const hasPanel = (id: string): id is WaitingId => id in WAITING_VERBS;
