// The visitors (M14 (p1), nota del humano del 2026-10-30): characters that now and then wait at a
// floor's entrance and ask for something. Do it and they pay with an item that until then was in no
// chest (visitorLocked) and, from the next visit on, they sit in the Mostrador's waiting room. Texts
// and conditions are data; src/sim/visitors.ts decides who comes and keeps the errand's count.
import type { DialogueLine, DialogueWhen } from './dialogues.ts';

/** What a visitor asks for, always to be done on the same floor. */
export type Errand =
  /** Clear this many combat rooms in a row without being hurt (a hit starts the count again). */
  | { kind: 'intacto'; rooms: number }
  /** Clear this many combat rooms, each within `seconds` of its shutters coming down. */
  | { kind: 'fichar'; rooms: number; seconds: number }
  /** Carry a parcel on its head into the boss's room; `hits` blows on the way and it is spoilt (there are more where it came from). */
  | { kind: 'reparto'; hits: number }
  /**
   * Leave every coupon it has (`min` at least) at the visitor's: beat the floor's boss within `seconds` of it
   * and they come back times `mul` (`max` more at most); later, the visitor keeps a share of them (`fee`, 0–1) and pays nothing.
   */
  | { kind: 'plazo'; min: number; seconds: number; mul: number; max: number; fee: number }
  /** Hand over a purchase ticket. */
  | { kind: 'ticket' };

export type VisitorId = 'buzon' | 'fichador' | 'regalo' | 'mochila' | 'cajero';

export interface VisitorDef {
  id: VisitorId;
  name: string;
  /** Prop (src/data/props.ts) and sprite sheet. */
  prop: string;
  /** Floors whose entrance it waits at. */
  levels: readonly [number, number];
  /** What must have happened before it turns up at all. */
  appears: DialogueWhen;
  errand: Errand;
  /** What it pays with the first time, out of every chest until then: a passive item, or (`pays`) a weapon. */
  reward: string;
  pays?: 'arma';
  /** Whether it goes on turning up once it lives in the Mostrador (then it pays with a ticket). */
  returns: boolean;
  /** What the interact button says it does, with the errand taken. */
  verb: string;
  /** The errand in two or three words, over its count on the screen. */
  short: string;
  /** What it says: the first time (the errand is taken), when it comes back, while it waits, and once it is done. */
  ask: readonly string[];
  askAgain: readonly string[];
  /** When what it asked for was spoilt on the way and the toaster comes back for another ('reparto'). */
  retry?: readonly string[];
  waiting: readonly string[];
  /** With what it asked for in its hands ('plazo'), without enough to take it, and when it was not in time. */
  taken?: readonly string[];
  poor?: readonly string[];
  late?: readonly string[];
  thanks: readonly string[];
  /** Floating over the toaster when the errand is done (and the prize turns up there). */
  done: string;
  /** In the Mostrador, like the others (src/data/dialogues.ts). */
  hub: { lines: readonly DialogueLine[]; again: readonly string[] };
}

/** How often a floor's entrance has a visitor with an errand never done, when there is any. */
export const VISITOR_CHANCE = 0.4;
/** The same, for the ones already in the Mostrador. */
export const VISITOR_RETURN_CHANCE = 0.15;
/** The Cajero's term: how long the toaster has to beat the boss once it has left its coupons (s). */
export const PLAZO_SECONDS = 300;
/** An errand of a visitor that comes back pays this many tickets. */
export const VISITOR_TICKETS = 1;

export const VISITORS: readonly VisitorDef[] = [
  {
    // A suggestion box nobody has ever opened. It wants one good opinion, and it will write it itself.
    id: 'buzon',
    name: 'Buzón de Sugerencias',
    prop: 'visita-buzon',
    levels: [1, 5],
    appears: { minRuns: 2 },
    errand: { kind: 'intacto', rooms: 3 },
    reward: 'carta-certificada',
    returns: true,
    verb: 'Hablar',
    short: 'Sin un rasguño',
    ask: [
      'Soy el Buzón de Sugerencias. Me abren una vez al año, para limpiarme.',
      'Necesito contar algo bueno de esta casa. Lo que sea.',
      'Limpie tres salas seguidas sin un rasguño y lo escribo yo mismo.',
    ],
    askAgain: ['La opinión de la otra vez no la leyó nadie. Hace falta otra.', 'Tres salas seguidas sin un rasguño. Ya conoce el impreso.'],
    waiting: [
      'Tres salas seguidas sin un rasguño. Un golpe y hay que empezar otra carta.',
      'No me meta un papel de caramelo. Es lo que hacen todos.',
      'Aquí sigo. Atornillado.',
    ],
    thanks: ['«Servicio impecable». Lo he firmado con su nombre.', 'La Dirección ha respondido: «Gracias por su opinión». Nada más.'],
    done: 'Opinión redactada. Puede recogerla.',
    hub: {
      lines: [
        { id: 'buzon-espera', pages: ['Me han trasladado aquí. Dicen que es un ascenso.', 'Es un sótano. Pero con moqueta, dicen.'] },
        { id: 'buzon-llave', pages: ['La llave que me abre la tiene el encargado.', 'El encargado se jubiló en 2014. Se la llevó de recuerdo.'] },
        {
          id: 'buzon-servicio',
          when: { minBosses: 3 },
          priority: 1,
          pages: ['Me han metido una carta del Servicio Técnico. Con remite.', 'Pregunta qué hacemos con lo que no tiene arreglo. Como si lo supiera.'],
        },
      ],
      again: ['Deje su sugerencia. Nadie la leerá, pero pesa.', 'Hoy he recibido dos chicles y una amenaza. Buen día.', 'Su opinión nos importa. A mí, por lo menos.'],
    },
  },
  {
    // A present returned so many times that only the wrapping is left of it. It wants its ticket.
    id: 'regalo',
    name: 'Regalo sin Ticket',
    prop: 'visita-regalo',
    levels: [2, 5],
    appears: { minBosses: 1 },
    errand: { kind: 'ticket' },
    reward: 'lazo-reutilizado',
    returns: false,
    verb: 'Dar un ticket',
    short: 'Un ticket',
    ask: [
      'Soy un regalo. Me han regalado seis veces. Nadie me ha abierto.',
      'Quiero devolverme. Sin ticket de compra no me dejan.',
      'Si le sobra uno, démelo. Con ticket tampoco me dejarán, pero me hace ilusión.',
    ],
    askAgain: [],
    waiting: [
      'Sin ticket no soy una devolución. Soy un paquete en un pasillo.',
      'Se los guardan para las cajas fuertes. Lo entiendo. Yo también soy una caja.',
      'No me agite. Lo hacen todos, y luego ponen esa cara.',
    ],
    thanks: ['Me han puesto en la cola de devoluciones. Soy el primero.', 'La cola no se mueve, pero soy el primero.'],
    done: 'Devolución iniciada. Quédese el lazo.',
    hub: {
      lines: [
        { id: 'regalo-plazo', pages: ['Con ticket y todo, me han dicho que el plazo eran catorce días.', 'Los catorce días de una Navidad de 2016.'] },
        { id: 'regalo-dentro', pages: ['Todos preguntan qué llevo dentro.', 'Yo antes también lo preguntaba.'] },
        {
          id: 'regalo-jugueteria',
          when: { minBosses: 3 },
          priority: 1,
          pages: ['En la Juguetería me envolvieron con prisa. Sonaba a piezas sueltas.', 'Piezas usadas. No lo ponga en la tarjeta.'],
        },
      ],
      again: ['No, no soy para usted. Ya lo he mirado.', 'Si pregunta alguien, soy una bufanda.', 'Sigo siendo el primero de la cola. Una racha.'],
    },
  },
  {
    // A time clock that has punched everybody's hours in for thirty years, its own never.
    id: 'fichador',
    name: 'Reloj de Fichar',
    prop: 'visita-fichador',
    levels: [2, 5],
    appears: { visitors: ['buzon'] },
    errand: { kind: 'fichar', rooms: 3, seconds: 15 },
    reward: 'horas-extra',
    returns: true,
    verb: 'Hablar',
    short: 'Menos de 15 s',
    ask: [
      'Llega tarde. No sé a qué, pero el reloj soy yo.',
      'El objetivo son tres salas limpias en menos de quince segundos cada una.',
      'Las horas extra se pagan. No con dinero, claro.',
    ],
    askAgain: ['Su productividad de la otra vez es ahora el mínimo exigible.', 'Tres salas, quince segundos cada una. Enhorabuena por el ascenso.'],
    waiting: [
      'Tres salas en menos de quince segundos. Hablar conmigo también cuenta como pausa.',
      'Le he descontado esta conversación.',
      'Cronometro desde que bajan las persianas. Respirar corre de su cuenta.',
    ],
    thanks: ['Jornada completa. Mañana, lo mismo en menos.', 'He redondeado a la baja. Es la costumbre de la casa.'],
    done: 'Jornada cumplida. Ha generado horas extra.',
    hub: {
      lines: [
        { id: 'fichador-baja', pages: ['Me han dado la baja por estrés. Treinta años contando minutos ajenos.', 'Aquí abajo no pasa el tiempo. Estoy en la gloria.'] },
        { id: 'fichador-doce', pages: ['¿Ve la máquina de turnos? Lleva en el 12 desde que la enchufaron.', 'Yo a eso lo llamo una profesional.'] },
        {
          id: 'fichador-director',
          when: { minBosses: 4 },
          priority: 1,
          pages: ['El Director de Recursos Inhumanos no fichó ni un solo día.', 'Salía en el informe como «presencia simbólica».'],
        },
      ],
      again: ['No tenga prisa. Se lo digo como reloj.', 'Son las mismas que antes, más un poco.', 'Estoy en mi descanso. Dura hasta la jubilación.'],
    },
  },
  {
    // A delivery rider's thermal bag. The rider left; the orders keep coming in, so it walks.
    id: 'mochila',
    name: 'Mochila de Reparto',
    prop: 'visita-mochila',
    levels: [3, 5],
    appears: { minBosses: 2 },
    errand: { kind: 'reparto', hits: 3 },
    reward: 'casco-talla-unica',
    returns: true,
    verb: 'Hablar',
    short: 'Pedido',
    ask: [
      'Soy autónoma. Significa que soy mi jefa y que aun así me exploto.',
      'Tengo un pedido para la jefatura de esta planta. El ascensor es solo para clientes.',
      'Llévelo a su despacho. Al tercer golpe ya no lo aceptan.',
    ],
    askAgain: [
      'Otro pedido para jefatura. Por la otra entrega me bajaron la tarifa.',
      'Mismo despacho, mismos tres golpes. Le espero aquí, sin cobrar la espera.',
    ],
    retry: ['Pedido devuelto. Me lo descuentan a mí, no se preocupe.', 'Tenga otro igual. Son todos iguales.'],
    waiting: [
      'Al despacho de jefatura. Con tres golpes lo devuelven.',
      'La aplicación dice que usted está a cuatro minutos. Siempre dice cuatro minutos.',
      'No lo abra. Yo tampoco quiero saberlo.',
    ],
    thanks: ['Entregado. Ha dejado propina: un casco.', 'Cinco estrellas. Se borran a medianoche.'],
    done: 'Pedido entregado. Firme donde no pone nada.',
    hub: {
      lines: [
        { id: 'mochila-app', pages: ['Me han desactivado la cuenta por estar parada.', 'Estaba parada porque me habían desactivado la cuenta.'] },
        { id: 'mochila-nadie', pages: ['Mi repartidor lo dejó en marzo. La aplicación no se ha enterado.', 'Sigue siendo el empleado del mes.'] },
        {
          id: 'mochila-centralita',
          when: { minBosses: 5 },
          priority: 1,
          pages: ['Una vez llevé un pedido al Servicio Técnico. No abrió nadie.', 'Lo dejé en la puerta. Al volver había otra puerta.'],
        },
      ],
      again: ['Estoy disponible. Es lo único que estoy.', 'Aquí el pedido mínimo es una conversación.', 'Hoy no llueve. Pagan menos.'],
    },
  },
  {
    // A cash machine from a branch that closed. It has nobody's money left to look after.
    id: 'cajero',
    name: 'Cajero Automático',
    prop: 'visita-cajero',
    levels: [3, 5],
    appears: { minBosses: 3 },
    errand: { kind: 'plazo', min: 5, seconds: PLAZO_SECONDS, mul: 1.5, max: 12, fee: 0.25 },
    reward: 'hucha',
    pays: 'arma',
    returns: true,
    verb: 'Ingresar los cupones',
    short: 'Plazo fijo',
    ask: [
      'Cerraron mi sucursal y me dejaron en la calle. Literalmente: soy de fachada.',
      'Déjeme todos sus cupones a plazo fijo. Si la jefatura cae a tiempo, la mitad más.',
      'Si se retrasa, hay comisión. Si no vuelve, también, pero ya no le importará.',
    ],
    askAgain: ['Tengo el mismo producto con otro nombre. Ahora se llama Plazo Amigo.', 'Todos sus cupones, mismo plazo. He quitado la letra pequeña: no cabía.'],
    waiting: [
      'Su dinero está trabajando. Más que usted, si sigue aquí.',
      'Los intereses tienen un tope de doce. Estaba en lo que no le enseñé.',
      'No puedo enseñarle sus cupones. Puedo enseñarle una gráfica.',
      'El plazo corre. Yo no: estoy atornillado a la acera.',
    ],
    taken: ['Ingreso aceptado. No los cuente: ya no son suyos, son una cifra.'],
    poor: ['Con menos de cinco cupones no abro cuenta. Abro una carpeta y la pierdo.', 'Importe insuficiente. Vuelva con más o vuelva con un aval.'],
    late: ['Plazo vencido. Le he cobrado la comisión por retraso y la de cobrarla.'],
    thanks: ['Plazo cumplido. Le regalo una hucha: antes dábamos sartenes.', 'Sus intereses están al caer. Literalmente: los suelto al suelo.'],
    done: 'Plazo vencido a su favor. Es la primera vez.',
    hub: {
      lines: [
        { id: 'cajero-sartenes', pages: ['Por abrir una cuenta dábamos una sartén.', 'Conocí a la sartén. Hoy tiene más patrimonio que el banco.'] },
        { id: 'cajero-pin', pages: ['Me preguntan si recuerdo su número secreto. Los recuerdo todos.', 'Casi todos son el año en que nacieron. El resto, uno dos tres cuatro.'] },
        {
          id: 'cajero-director',
          when: { minBosses: 5 },
          priority: 1,
          pages: ['El Director sacaba dinero de noche, con gafas de sol. Dentro.', 'Siempre a la misma cuenta: «Servicio Técnico, varios».'],
        },
      ],
      again: ['Operación no disponible. Como casi todas.', '¿Desea recibo? No hay papel, pero me gusta preguntar.', 'Retire su tarjeta. Es broma, me la he tragado.'],
    },
  },
];

export const visitorDef = (id: string): VisitorDef | undefined => VISITORS.find((v) => v.id === id);

/** The items of the visitors whose errand has never been done (`helped`: the ones that have): out of every loot deck. */
export function visitorLocked(helped: readonly string[]): string[] {
  return VISITORS.filter((v) => !helped.includes(v.id)).map((v) => v.reward);
}
