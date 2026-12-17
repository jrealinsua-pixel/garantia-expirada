// npm run sprites: draws every sprite by code and exports them to public/assets/.
// public/assets/sprites.json lists each sheet and its frame size; the game loads from it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Canvas, hx, scaled } from '../../src/art/canvas.ts';
import { FACE_H, FACE_W } from '../../src/art/hub.ts';
import { buildRoom } from '../../src/sim/room.ts';
import { HUB, ROOMS } from '../../src/data/rooms.ts';
import { paintRoom } from '../../src/art/room.ts';
import { GUNS } from './armas-nuevo.ts';
import * as V2 from './armas-v2.ts';
import * as V3 from './armas-v3.ts';
import * as BL from './balas-nuevo.ts';
import * as BE from './balas-enemigas-nuevo.ts';
import * as FX from './efectos-nuevo.ts';
import * as CA from './cacharros.ts';
import { ITEM_GRIDS, makeItem } from './items.ts';
import * as UI from './interfaz-nuevo.ts';
import * as SH from './persianas-nuevo.ts';
import * as P from './props.ts';
import * as PN from './props-nuevo.ts';
import * as SJ from './salas-jefe.ts';
import * as BT from './botin-nuevo.ts';
import * as CO from './consola.ts';
import * as MN from './muneco-nuevo.ts';
import * as DR from './director.ts';
import * as DN from './director-nuevo.ts';
import * as CT from './centralita.ts';
import * as CL from './clientela.ts';
import * as TRN from './trituradora-nuevo.ts';
import * as FN from './final-nuevo.ts';
import { makeMeritSeal } from './meritos.ts';
import { makeStuckLabels } from './etiquetadora.ts';
import * as H from './mostrador-nuevo.ts';
import * as VS from './visitas.ts';
import * as MQ from './maquinas-nuevo.ts';
import * as BV from './batidora-vaso.ts';
import * as MV from './movil.ts';
import { BECARIO_H, BECARIO_W, makeBecarioHand, makeBecarioSheet } from './becario.ts';
import * as PV from './plancha-vapor.ts';
import * as DS from './despiece.ts';
import * as ES from './estanteria.ts';
import { ALTAVOZ_H, ALTAVOZ_W, makeAltavozFrames } from './altavoz.ts';
import * as P2 from './planta2-nuevo.ts';
import * as P3 from './planta3-nuevo.ts';
import * as P4 from './planta4-nuevo.ts';
import * as P5 from './planta5-nuevo.ts';
import * as TN from './taller-nuevo.ts';
import * as P1 from './planta1-nuevo.ts';
import * as RC from './recepcion-nuevo.ts';
import * as NV from './nevera-nuevo.ts';
import * as LN from './lavadora-nuevo.ts';
import * as RT from './router-nuevo.ts';
import * as NN from './nube-nuevo.ts';
import * as CN from './consola-nuevo.ts';
import * as FA from './fuente.ts';
import * as PO from './politica.ts';
import * as CTN from './centralita-nuevo.ts';
import { encodePng } from './png.ts';
import { TOASTER_H, TOASTER_W, makeToasterHand, makeToasterSheet } from './tostadora.ts';
import { incomingSheets } from './entrada.ts';
import { ROOT } from '../lib/deps.ts';

export interface SheetInfo {
  file: string;
  frameW: number;
  frameH: number;
  frames: number;
}

function strip(frames: Canvas[]): Canvas {
  const w = frames[0]!.w;
  const h = frames[0]!.h;
  const out = new Canvas(w * frames.length, h);
  frames.forEach((f, i) => out.blit(f, i * w, 0));
  return out;
}

export function allSheets(): Record<string, { canvas: Canvas; frameW: number; frameH: number }> {
  const one = (c: Canvas) => ({ canvas: c, frameW: c.w, frameH: c.h });
  const two = (c: Canvas) => ({ canvas: c, frameW: c.w / BL.BULLET_FRAMES, frameH: c.h });
  const sheets: Record<string, { canvas: Canvas; frameW: number; frameH: number }> = {
    // M14c (a4a): the toaster in the new style (tools/sprites/tostadora.ts) and its glove.
    tostadora: { canvas: strip(makeToasterSheet()), frameW: TOASTER_W, frameH: TOASTER_H },
    'mano-tostadora': one(makeToasterHand()),
    // M13 (3): the Batidora de Vaso, the same eight frames as the toaster (CharacterLook).
    'batidora-vaso': { canvas: strip(BV.makeBlenderSheet()), frameW: BV.BLENDER_W, frameH: BV.BLENDER_H },
    'mano-batidora': one(BV.makeBlenderHand()),
    'giro-cuchillas': { canvas: strip(BV.makeWhirlFrames()), frameW: BV.WHIRL_SIZE, frameH: BV.WHIRL_SIZE },
    // The playable characters (M13): the same eight frames as the toaster (CharacterLook).
    becario: { canvas: strip(makeBecarioSheet()), frameW: BECARIO_W, frameH: BECARIO_H },
    'mano-becario': one(makeBecarioHand()),
    // M13 (4): the Plancha de Vapor, her starch spray and the steam her soleplate leaves.
    'plancha-vapor': { canvas: strip(PV.makeIronSheet()), frameW: PV.IRON_W, frameH: PV.IRON_H },
    'mano-plancha': one(PV.makeIronHand()),
    'vapor-suela': { canvas: strip(PV.makeSteamFrames()), frameW: PV.STEAM_W, frameH: PV.STEAM_H },
    movil: { canvas: strip(MV.makePhoneSheet()), frameW: MV.PHONE_W, frameH: MV.PHONE_H },
    'movil-apagado': one(MV.makePhoneOff()),
    'mano-movil': one(MV.makePhoneHand()),
    'bateria-baja': one(MV.makeLowBattery()),
    // M13 (7c): what flies off each character when it goes down (the toaster's is `despiece`).
    'despiece-batidora': { canvas: DS.makeBlenderBits(), frameW: 8, frameH: 8 },
    'despiece-plancha': { canvas: DS.makeIronBits(), frameW: 8, frameH: 8 },
    'despiece-becario': { canvas: DS.makeInternBits(), frameW: 8, frameH: 8 },
    'despiece-movil': { canvas: DS.makePhoneBits(), frameW: 8, frameH: 8 },
    // Frame 0 of every enemy sheet is its approved (or first) sprite; the order of the rest is in
    // the enemy's `anim` (src/data/enemies.ts).
    // M14c (a5a): the new style (tools/sprites/planta1-nuevo.ts); the old ones stay in art/referencia/.
    aspirador: { canvas: strip(P1.makeAspiradorNuevoFrames()), frameW: P1.ASPIRADOR_W, frameH: P1.ASPIRADOR_H },
    microondas: { canvas: strip(P1.makeMicroondasNuevoFrames()), frameW: P1.MICROONDAS_W, frameH: P1.MICROONDAS_H },
    bombilla: { canvas: strip(P1.makeBombillaNuevaFrames()), frameW: P1.BOMBILLA_W, frameH: P1.BOMBILLA_H },
    polilla: { canvas: strip(P1.makePolillaNueva()), frameW: P1.POLILLA_W, frameH: P1.POLILLA_H },
    batidora: { canvas: strip(P1.makeBatidoraNuevaFrames()), frameW: P1.BATIDORA_W, frameH: P1.BATIDORA_H },
    mando: { canvas: strip(P1.makeMandoNuevoFrames()), frameW: P1.MANDO_W, frameH: P1.MANDO_H },
    impresora: { canvas: strip(P2.makeImpresoraNuevaFrames()), frameW: P2.IMPRESORA_W, frameH: P2.IMPRESORA_H },
    cargador: { canvas: strip(P2.makeCargadorNuevoFrames()), frameW: P2.CARGADOR_W, frameH: P2.CARGADOR_H },
    'raton-inalambrico': { canvas: strip(P2.makeRatonNuevoFrames()), frameW: P2.RATON_W, frameH: P2.RATON_H },
    webcam: { canvas: strip(P2.makeWebcamNuevaFrames()), frameW: P2.WEBCAM_W, frameH: P2.WEBCAM_H },
    // M14 (v7b): 0-5 as usual with its ring dark, the same for each of its four marks, 30-31 answering.
    altavoz: { canvas: strip(makeAltavozFrames()), frameW: ALTAVOZ_W, frameH: ALTAVOZ_H },
    // Floor 3 (Juguetería), M14c (a6a) in the new style (tools/sprites/planta3-nuevo.ts):
    // 0-1 standing, 2-5 marching, 6 run down, 7-8 winding itself up.
    'robot-cuerda': { canvas: strip(P3.makeRobotNuevoFrames()), frameW: P3.ROBOT_W, frameH: P3.ROBOT_H },
    // 0-1 idling, 2-3 driving, 4 revving to ram, 5 overturned, 6 batteries out.
    'coche-teledirigido': { canvas: strip(P3.makeCocheNuevoFrames()), frameW: P3.COCHE_W, frameH: P3.COCHE_H },
    // The workshop's own (M12 (3c)): taller.ts names the frames (FORK_FRAMES).
    // M14c (a6f2): in the new style (taller-nuevo.ts); same frames (TL.FORK_FRAMES).
    carretilla: { canvas: strip(TN.makeCarretillaNuevaFrames()), frameW: TN.FORK_W, frameH: TN.FORK_H },
    // 0-1 standing, 2-5 waddling, 6 lid up (about to throw); and the pieces it throws (4 kinds).
    // M14c (a6b): the bucket and the envelope in the new style (planta3-nuevo.ts); (a6b2) the pieces
    // and the figurines too.
    'cubo-piezas': { canvas: strip(P3.makeCuboNuevoFrames()), frameW: P3.CUBO_W, frameH: P3.CUBO_H },
    pieza: { canvas: strip(P3.makePiezasNuevas()), frameW: P3.PIEZA_W, frameH: P3.PIEZA_H },
    // 0-1 standing, 2 crouching, 3 in the air, 4 about to spit; and what comes out of it.
    'sobre-sorpresa': { canvas: strip(P3.makeSobreNuevoFrames()), frameW: P3.SOBRE_W, frameH: P3.SOBRE_H },
    // Floor 4 (Oficinas): seven frames a side (side, front, back): 0-1 humming, 2-5 shuffling, 6 blades red.
    // M14c (a6c1): in the new style (planta4-nuevo.ts).
    destructora: { canvas: strip(P4.makeDestructoraNuevaFrames()), frameW: P4.SHRED_W, frameH: P4.SHRED_H },
    // 0-1 humming, 2-5 shuffling, 6-8 lid up and the green light crossing the glass, 9 a copy coming out.
    // M14c (a6c2): in the new style (planta4-nuevo.ts).
    fotocopiadora: { canvas: strip(P4.makeFotocopiadoraNuevaFrames()), frameW: P4.COPIER_W, frameH: P4.COPIER_H },
    // 0-1 standing, 2 crouching, 3 in the air, 4 coming down to stamp, 5 just stamped.
    // M14c (a6d): in the new style (planta4-nuevo.ts).
    sello: { canvas: strip(P4.makeSelloNuevoFrames()), frameW: P4.STAMP_W, frameH: P4.STAMP_H },
    // 0-1 humming, 2-5 dragging itself along, 6 rime on the vent (about to blow).
    // M14c (a6d): in the new style (planta4-nuevo.ts).
    climatizador: { canvas: strip(P4.makeClimatizadorNuevoFrames()), frameW: P4.AC_W, frameH: P4.AC_H },
    // What comes out of the envelope (M14c (a6b2), planta3-nuevo.ts): 0-1 standing, 2-5 running, 6 biting.
    'munequito-repetido': { canvas: strip(P3.makeMunequitoNuevoFrames(false)), frameW: P3.MUNE_W, frameH: P3.MUNE_H },
    'munequito-dorado': { canvas: strip(P3.makeMunequitoNuevoFrames(true)), frameW: P3.MUNE_W, frameH: P3.MUNE_H },
    // M14c (a7a): La Nevera Suprema in the new style (tools/sprites/nevera-nuevo.ts, NEVERA_FRAMES),
    // and the debris it sheds as it comes apart (GameScene's dying boss looks for despiece-<sprite>).
    'nevera-suprema': { canvas: strip(NV.makeNeveraNuevaFrames()), frameW: NV.NEVERA_W, frameH: NV.NEVERA_H },
    'despiece-nevera-suprema': { canvas: strip(NV.makeNeveraBits()), frameW: NV.NEVERA_BIT, frameH: NV.NEVERA_BIT },
    // Floor 1's second boss (M14 (j2)): seven frames per program (rest, breathing, walking, weighing the
    // load), Prelavado 0-6, Lavado 7-13, Centrifugado 14-20; its soap bubbles and odd socks.
    // M14c (a7b): La Lavadora Eco in the new style (tools/sprites/lavadora-nuevo.ts) and its debris.
    'lavadora-eco': { canvas: strip(LN.makeLavadoraNuevaFrames()), frameW: LN.LAVADORA_W, frameH: LN.LAVADORA_H },
    'despiece-lavadora-eco': { canvas: strip(LN.makeLavadoraBits()), frameW: LN.LAVADORA_BIT, frameH: LN.LAVADORA_BIT },
    // Floor 2's second boss (M14 (j3)): six frames per phase (floating 0-3, holding its breath,
    // the error), «Subiendo archivos» 0-5 and «Almacenamiento lleno» 6-11; its folders, rain and files.
    'nube-almacenamiento': { canvas: strip(NN.makeNubeNuevaFrames()), frameW: NN.NUBE_W, frameH: NN.NUBE_H },
    // M14c (a7d): the new Nube (tools/sprites/nube-nuevo.ts, NUBE_FRAMES) and its debris.
    'despiece-nube-almacenamiento': { canvas: strip(NN.makeNubeBits()), frameW: NN.NUBE_BIT, frameH: NN.NUBE_BIT },
    'carpeta-nube': one(SJ.makeFolder()),
    // M14 (j4): La Consola Edición Coleccionista, its loot boxes, cartridges and fake coupons.
    'consola-coleccionista': { canvas: strip(CN.makeConsolaNuevaFrames()), frameW: CN.CONSOLA_W, frameH: CN.CONSOLA_H },
    // M14c (a7f): the new Consola (tools/sprites/consola-nuevo.ts, CONSOLA_FRAMES) and its debris.
    'despiece-consola-coleccionista': { canvas: strip(CN.makeConsolaBits()), frameW: CN.CONSOLA_BIT, frameH: CN.CONSOLA_BIT },
    'caja-botin': { canvas: strip(SJ.makeLootFrames()), frameW: CO.CAJA_W, frameH: CO.CAJA_H },
    // M14c (a7c): Floor 2's boss in the new style (tools/sprites/router-nuevo.ts, ROUTER_FRAMES), its
    // debris, and its repeater (0-1 on, the LED blinks; 2 unplugged).
    'router-wifi': { canvas: strip(RT.makeRouterNuevoFrames()), frameW: RT.ROUTER_W, frameH: RT.ROUTER_H },
    'despiece-router-wifi': { canvas: strip(RT.makeRouterBits()), frameW: RT.ROUTER_BIT, frameH: RT.ROUTER_BIT },
    repetidor: { canvas: strip(RT.makeRepetidorNuevoFrames()), frameW: RT.REPETIDOR_W, frameH: RT.REPETIDOR_H },
    // M14c (a7e): Floor 3's boss in the new style (tools/sprites/muneco-nuevo.ts, MUNECO_FRAMES):
    // 0-9 boxed (with its poses and the markdown), 10-21 out of the box; and its debris.
    'muneco-moda': { canvas: strip(MN.makeMunecoNuevoFrames()), frameW: MN.MUNECO_W, frameH: MN.MUNECO_H },
    'despiece-muneco-moda': { canvas: strip(MN.makeMunecoBits()), frameW: MN.MUNECO_BIT, frameH: MN.MUNECO_BIT },
    // The tag on its box (muneco-nuevo.ts TAG_ANCHOR): full price, −30 %, −50 %, −70 %.
    'etiqueta-rebaja': { canvas: strip(MN.makeTagNuevoFrames()), frameW: MN.TAG_W, frameH: MN.TAG_H },
    // The box it breaks out of in phase 3, left in the room as an obstacle.
    'caja-muneco': one(MN.makeBrokenBoxNuevo()),
    // M14c (a7g): Floor 4's boss in the new style (tools/sprites/director-nuevo.ts, DIRECTOR_FRAMES):
    // 0-11 in his chair (with a pose per attack), 12-23 on his feet; and his debris.
    'director-rrhh': { canvas: strip(DN.makeDirectorNuevoFrames()), frameW: DN.DIRECTOR_W, frameH: DN.DIRECTOR_H },
    'despiece-director-rrhh': { canvas: strip(DN.makeDirectorBits()), frameW: DN.DIRECTOR_BIT, frameH: DN.DIRECTOR_BIT },
    // His chair on its own in phase 3: 0 still, 1-2 rolling, 3 about to ram, 4 still (tag stirring), 5-6 rolling.
    'silla-director': { canvas: strip(DN.makeChairNuevoFrames()), frameW: DN.CHAIR_W, frameH: DN.CHAIR_H },
    // The Sala de Juntas: a partition that slides (0) and where it is going (1); the long table.
    'mampara-movil': { canvas: strip(SJ.makeGlassFrames()), frameW: DR.PARTITION_W, frameH: DR.PARTITION_H },
    'mesa-juntas': one(SJ.makeJuntaTable()),
    // M14 (j5): Floor 4's second boss (tools/sprites/fuente.ts, FUENTE_FRAMES), its empty bottle and its debris.
    'fuente-agua': { canvas: strip(FA.makeFuenteFrames()), frameW: FA.FUENTE_W, frameH: FA.FUENTE_H },
    'garrafa-vacia': { canvas: strip(FA.makeGarrafaVaciaFrames()), frameW: FA.GARRAFA_W, frameH: FA.GARRAFA_H },
    'despiece-fuente-agua': { canvas: strip(FA.makeFuenteBits()), frameW: FA.FUENTE_BIT, frameH: FA.FUENTE_BIT },
    // Its note, unmirrored (EnemyAnim.badge); and the Política's title, as first drafted and amended.
    'nota-fuente': one(FA.makeNota()),
    'titulo-politica': { canvas: strip([PO.makeTitulo(false), PO.makeTitulo(true)]), frameW: PO.TITULO.w, frameH: PO.TITULO.h },
    // M14 (j6): Floor 5's second boss (tools/sprites/politica.ts, POLITICA_FRAMES) and its debris.
    'politica-devoluciones': { canvas: strip(PO.makePoliticaFrames()), frameW: PO.POLITICA_W, frameH: PO.POLITICA_H },
    'despiece-politica-devoluciones': { canvas: strip(PO.makePoliticaBits()), frameW: PO.POLITICA_BIT, frameH: PO.POLITICA_BIT },
    // Floor 5's boss (M11 5a): centralita.ts CENTRALITA_FRAMES names each frame.
    // M14c (a7h): the new Centralita (tools/sprites/centralita-nuevo.ts, CENTRALITA_FRAMES) and her debris.
    centralita: { canvas: strip(CTN.makeCentralitaNuevaFrames()), frameW: CTN.CENTRALITA_W, frameH: CTN.CENTRALITA_H },
    'despiece-centralita': { canvas: strip(CTN.makeCentralitaBits()), frameW: CTN.CENTRALITA_BIT, frameH: CTN.CENTRALITA_BIT },
    'placa-centralita': { canvas: CTN.makeCentralitaPlate(), frameW: CTN.CENTRALITA_PLATE.w, frameH: CTN.CENTRALITA_PLATE.h },
    // The final boss (M12 (4a)) in the new style (M14c (a7i)): trituradora-nuevo.ts TRITURADORA_FRAMES names each frame.
    trituradora: { canvas: strip(TRN.makeTrituradoraNuevaFrames()), frameW: TRN.TRITURADORA_W, frameH: TRN.TRITURADORA_H },
    'despiece-trituradora': { canvas: strip(TRN.makeTrituradoraBits()), frameW: TRN.TRITURADORA_BIT, frameH: TRN.TRITURADORA_BIT },
    // Its phase 2, «Despiece» (M12 (4b)): the belt over the
    // floor and the intake rollers at its end.
    'cinta-despiece': one(SJ.makeDespieceBelt()),
    'rodillos-despiece': { canvas: SJ.makeIntakeSheet(), frameW: 16, frameH: 24 },
    // «Control de calidad» (M12 (4c)): the «APTO» label on the floor and the stacks of crates.
    'etiqueta-apto': one(SJ.makeAptoSticker()),
    // Her «EN SERVICIO» plate, drawn unflipped over the body so it reads both ways (EnemyAnim.badge).
    'placa-servicio': one(TRN.makeServicePlate()),
    'etiqueta-apto-vuelo': { canvas: SJ.makeAptoFlying(), frameW: 14, frameH: 9 },
    'pila-cajas': one(SJ.makeCrates()),
    // Her room's low counters: one frame per department (CT.DEPARTMENTS), and the vertical one.
    'mostrador-bajo': { canvas: strip(SJ.makeDeptCounters()), frameW: CT.LOW_COUNTER_W, frameH: CT.LOW_COUNTER_H },
    'mostrador-bajo-v': one(SJ.makeDeptDivider()),
    // The voice menu's zones on the floor: 0-2 «Pulse 1-3» waiting, 3-5 the same with bullets coming.
    'zona-menu': { canvas: strip(SJ.makeZoneFrames()), frameW: CT.ZONE_W, frameH: CT.ZONE_H },
    // Floor 5's enemies (M11 4s): clientela.ts names each sheet's frames (DISP_FRAMES, POST_FRAMES, AV_FRAMES, PHONE_FRAMES).
    // M14c (a6e): the dispenser, the posts and their belt in the new style (planta5-nuevo.ts).
    'dispensador-turnos': { canvas: strip(P5.makeDispensadorNuevoFrames()), frameW: P5.DISP_W, frameH: P5.DISP_H },
    // The turn circle on the floor (0 called, 1 attended, 2 lost).
    'circulo-turno': { canvas: strip(CL.makeTurnCircleFrames()), frameW: CL.TURN_SIZE, frameH: CL.TURN_SIZE },
    // 0-7 the clean post, 8-15 the one with the chipped foot (the same frames).
    'poste-cola': { canvas: strip([...P5.makePosteNuevoFrames(false), ...P5.makePosteNuevoFrames(true)]), frameW: P5.POST_W, frameH: P5.POST_H },
    'cinta-poste': { canvas: strip(P5.makeBeltNuevo()), frameW: P5.BELT_W, frameH: P5.BELT_H },
    // M14c (a6f1): the new style (recepcion-nuevo.ts); the old makers stay in clientela.ts.
    'asistente-virtual': { canvas: strip(RC.makeAsistenteNuevoFrames()), frameW: RC.AV_W, frameH: RC.AV_H },
    // The FAQ shield (0 up, 1 fading).
    'escudo-faq': { canvas: strip(CL.makeFaqShieldFrames()), frameW: CL.FAQ_W, frameH: CL.FAQ_H },
    'telefono-recepcion': { canvas: strip(RC.makeTelefonoNuevoFrames()), frameW: RC.PHONE_W, frameH: RC.PHONE_H },
    maniqui: one(BT.makeMannequin()),
    // M14c (a13): the ten weapons in the new style (armas-nuevo.ts).
    ...Object.fromEntries(Object.entries(GUNS).map(([k, make]) => [k, one(make())])),
    // M14 (l2): the achievements' seal.
    'sello-merito': one(makeMeritSeal()),
    'etiqueta-pegada': { canvas: makeStuckLabels(), frameW: 7, frameH: 6 },
    mano: one(P.makeHand()),
    // M14c (a9b): what stands in the way of a fight, in the new style (props-nuevo.ts): the box
    // (three of them), the drum (0 whole, 1 shot and leaking), the trolley and the table (0 and 5
    // standing, tipped to face 1 N, 2 S, 3 E, 4 W, and 6–9 the same four shot to pieces) of each floor.
    ...Object.fromEntries(
      ([1, 2, 3, 4, 5, 6] as const).flatMap((n) => {
        const k = n === 1 ? '' : `-${n}`;
        return [
          [`caja${k}`, { canvas: strip(PN.makeBoxFrames(n)), frameW: PN.BOX_W, frameH: PN.BOX_H }],
          [`barril${k}`, { canvas: strip(PN.makeDrumFrames(n)), frameW: PN.DRUM_W, frameH: PN.DRUM_H }],
          [`carrito${k}`, one(PN.makeCart(n))],
          [`mesa${k}`, { canvas: strip(PN.makeTableFrames(n)), frameW: PN.TABLE_W, frameH: PN.TABLE_H }],
        ];
      }),
    ),
    // The same on every floor: the Regleta Sobrecargada (0 live, 1 resting), the Garrafa de agua (0
    // full, 1 shot once) and the Estantería Inestable, standing (0 whole, 1 battered) and lying.
    regleta: { canvas: strip(PN.makeRegletaFrames()), frameW: 24, frameH: 18 },
    garrafa: { canvas: strip(PN.makeJugFrames()), frameW: 18, frameH: 24 },
    estanteria: { canvas: strip(ES.makeShelfFrames()), frameW: ES.SHELF_W, frameH: ES.SHELF_H },
    'estanteria-caida-lado': one(ES.makeShelfFallenSide()),
    'estanteria-caida-frente': one(ES.makeShelfFallenFront()),
    'estanteria-caida-espalda': one(ES.makeShelfFallenBack()),
    'estanteria-monton': one(ES.makeShelfHeap()),
    // M14c (a10c): the other enemy bullets, what is lobbed, and what lies on the floor.
    ...Object.fromEntries(Object.entries(BE.ENEMY_SHOT_SHEETS).map(([k, [make, frameW, frameH]]) => [k, { canvas: make(), frameW, frameH }])),
    // M14c (a10b): the weapons' bullets and the plain enemy ones, two frames each (balas-nuevo.ts).
    'bala-jugador': two(BL.makeHotAir()),
    'bala-grapa': two(BL.makeHotStaple()),
    'bala-vapor': two(BL.makeHotSteam()),
    'bala-onda': two(BL.makeWave()),
    'bala-etiqueta': two(BL.makePriceLabel()),
    'bala-cubito-zumo': two(BL.makeJuice()),
    'bala-almidon': two(BL.makeStarch()),
    'bala-notificacion': two(BL.makeNotice()),
    'bala-estano': two(BL.makeTin()),
    'bala-infrarrojo': two(BL.makeInfrared()),
    'bala-maiz': two(BL.makeKernel()),
    'bala-palomita': two(BL.makePopcorn()),
    'bala-disco': two(BL.makeDisc()),
    'bala-chispazo': two(BL.makeSpark()),
    'bala-chicle': two(BL.makeGumball()),
    'bala-cafe': two(BL.makeCoffee()),
    'bala-devuelta': two(BL.makeReturned()),
    chincheta: two(BL.makeTack()),
    'bala-paquete': two(BL.makeParcel()),
    dron: { canvas: CA.makeDrone(), frameW: CA.DRONE_W, frameH: CA.DRONE_H },
    satelite: { canvas: CA.makeSatellite(), frameW: CA.SAT_W, frameH: CA.SAT_H },
    'bala-pimienta': two(BL.makePepper()),
    'bala-iman': two(BL.makeMagnet()),
    'bala-polvo': two(BL.makePowder()),
    'bala-taper': two(BL.makeLunchBox()),
    'bala-recibo': two(BL.makeReceipt()),
    'bala-pinza': two(BL.makePeg()),
    'bala-codigo': two(BL.makeBarcode()),
    'bala-dardo': two(BL.makeDart()),
    'bala-capsula': two(BL.makeCapsule()),
    'bala-moneda': two(BL.makeCoin()),
    'bala-voltio': two(BL.makeVolt()),
    'bala-despertador': two(BL.makeClock()),
    'bala-yoyo': two(BL.makeYoyoDisc()),
    'bala-puntero': two(BL.makeDot()),
    'bala-tono': two(BL.makeTone()),
    'bala-centimo': two(BL.makeCent()),
    'reloj-espera': { canvas: BL.makeWaitingClock(), frameW: BL.CLOCK_W, frameH: BL.CLOCK_H },
    'dardo-suelo': { canvas: BL.makeFloorDart(), frameW: BL.DART_W, frameH: BL.DART_H },
    colada: { canvas: V3.makeWashing(), frameW: V3.WASH_W, frameH: V3.WASH_H },
    rodillos: { canvas: strip(V3.makeReels()), frameW: V3.REEL_W, frameH: V3.REEL_H },
    'nube-taper': { canvas: strip(V2.makeStink()), frameW: V2.STINK_W, frameH: V2.STINK_H },
    'recibo-plazos': { canvas: strip(V2.makeDue()), frameW: V2.DUE_W, frameH: V2.DUE_H },
    'bala-roja': two(BL.makeRedBall()),
    'bala-cian': two(BL.makeCyanBall()),
    'bala-cubito': two(BL.makeIce()),
    // M14c (a10a): the effects in the new style (efectos-nuevo.ts).
    fogonazo: { canvas: FX.makeFlashes(), frameW: FX.FLASH_W, frameH: FX.FLASH_H },
    impacto: { canvas: FX.makeHitStar(), frameW: FX.HIT_SIZE, frameH: FX.HIT_SIZE },
    'impacto-critico': { canvas: FX.makeCritStar(), frameW: FX.CRIT_SIZE, frameH: FX.CRIT_SIZE },
    'impacto-pared': { canvas: FX.makeWallStar(), frameW: FX.WALL_SIZE, frameH: FX.WALL_SIZE },
    explosion: { canvas: FX.makeBoom(), frameW: FX.BOOM_SIZE, frameH: FX.BOOM_SIZE },
    cortocircuito: { canvas: FX.makeShortBoom(), frameW: FX.SHORT_SIZE, frameH: FX.SHORT_SIZE },
    baja: { canvas: FX.makeBreak(), frameW: FX.BREAK_SIZE, frameH: FX.BREAK_SIZE },
    quemadura: one(FX.makeScorch()),
    pelusa: { canvas: P.makePelusa(), frameW: 4, frameH: 4 },
    chispas: { canvas: P.makeSparks(), frameW: 2, frameH: 2 },
    polvo: { canvas: FX.makeDust(), frameW: FX.DUST_SIZE, frameH: FX.DUST_SIZE },
    mira: one(P.makeCrosshair()),
    corazones: { canvas: UI.makeHearts(), frameW: UI.HEART_W, frameH: UI.HEART_H },
    municion: { canvas: UI.makeAmmoPip(), frameW: 4, frameH: 6 },
    vineta: one(P.makeVignette()),
    cupon: { canvas: UI.makeCoupon(), frameW: 12, frameH: 9 },
    chatarra: { canvas: P.makeScrap(), frameW: 6, frameH: 6 },
    ranura: one(UI.makeSlot()),
    despiece: { canvas: P.makeToasterBits(), frameW: 8, frameH: 8 },
    // Door shutters: in the back wall (north), the front wall (south) and the side walls.
    'persiana-n': { canvas: SH.makeShutterFrames(48, 33), frameW: 48, frameH: 33 },
    'persiana-s': { canvas: SH.makeShutterFrames(48, 24), frameW: 48, frameH: 24 },
    'persiana-v': { canvas: SH.makeShutterFrames(24, 48), frameW: 24, frameH: 48 },
    'persiana-n-2': { canvas: SH.makeShutterFrames(48, 33, 2), frameW: 48, frameH: 33 },
    'persiana-s-2': { canvas: SH.makeShutterFrames(48, 24, 2), frameW: 48, frameH: 24 },
    'persiana-v-2': { canvas: SH.makeShutterFrames(24, 48, 2), frameW: 24, frameH: 48 },
    'persiana-n-3': { canvas: SH.makeShutterFrames(48, 33, 3), frameW: 48, frameH: 33 },
    'persiana-s-3': { canvas: SH.makeShutterFrames(48, 24, 3), frameW: 48, frameH: 24 },
    'persiana-v-3': { canvas: SH.makeShutterFrames(24, 48, 3), frameW: 24, frameH: 48 },
    'persiana-n-4': { canvas: SH.makeShutterFrames(48, 33, 4), frameW: 48, frameH: 33 },
    'persiana-s-4': { canvas: SH.makeShutterFrames(48, 24, 4), frameW: 48, frameH: 24 },
    'persiana-v-4': { canvas: SH.makeShutterFrames(24, 48, 4), frameW: 24, frameH: 48 },
    'persiana-n-5': { canvas: SH.makeShutterFrames(48, 33, 5), frameW: 48, frameH: 33 },
    'persiana-s-5': { canvas: SH.makeShutterFrames(48, 24, 5), frameW: 48, frameH: 24 },
    'persiana-v-5': { canvas: SH.makeShutterFrames(24, 48, 5), frameW: 24, frameH: 48 },
    'persiana-n-6': { canvas: SH.makeShutterFrames(48, 33, 6), frameW: 48, frameH: 33 },
    'persiana-s-6': { canvas: SH.makeShutterFrames(48, 24, 6), frameW: 48, frameH: 24 },
    'persiana-v-6': { canvas: SH.makeShutterFrames(24, 48, 6), frameW: 24, frameH: 48 },
    // M14c (a9c): the machines in the new style (maquinas-nuevo.ts).
    montacargas: { canvas: MQ.makeGoodsLiftNuevo(), frameW: MQ.LIFT_W, frameH: MQ.LIFT_H },
    'montacargas-servicio': { canvas: MQ.makeServiceLiftNuevo(), frameW: MQ.LIFT_W, frameH: MQ.SERVICE_LIFT_H },
    'corazon-suelo': { canvas: UI.makeSpareHeart(), frameW: 13, frameH: 12 },
    'garantia-provisional': { canvas: UI.makeShieldPickup(), frameW: 13, frameH: 12 },
    'garantias-hud': { canvas: UI.makeShieldHearts(), frameW: UI.HEART_W, frameH: UI.HEART_H },
    'corazon-turbo': { canvas: UI.makeTurboHeart(), frameW: 13, frameH: 12 },
    'corazon-sobretension': { canvas: UI.makeSurgeHeart(), frameW: 13, frameH: 12 },
    'turbo-hud': { canvas: UI.makeTurboHud(), frameW: UI.HEART_W, frameH: UI.HEART_H },
    'sobretension-hud': { canvas: UI.makeSurgeHud(), frameW: UI.HEART_W, frameH: UI.HEART_H },
    cofre: { canvas: BT.makeChestSheet(), frameW: BT.CHEST_W, frameH: BT.CHEST_H },
    'cofre-premium': { canvas: BT.makeChestSheet(true), frameW: BT.CHEST_W, frameH: BT.CHEST_H },
    ticket: { canvas: UI.makeTicket(), frameW: 9, frameH: 11 },
    rasca: one(BT.makeScratch()),
    documento: one(BT.makeDocument()),
    autocobro: { canvas: MQ.makeSelfCheckoutNuevo(), frameW: MQ.CHECKOUT_W, frameH: MQ.CHECKOUT_H },
    expositor: one(BT.makeStand()),
    // The Mostrador de Devoluciones (the hub), M14c (a9c) in the new style: mostrador-nuevo.ts.
    mostrador: { canvas: H.makeCounterNuevo(), frameW: H.COUNTER_W, frameH: H.COUNTER_H },
    'caja-devoluciones': { canvas: H.makeReturnsTillNuevo(), frameW: H.TILL_W, frameH: H.TILL_H },
    poste: one(H.makePostNuevo()),
    'cinta-cola': one(H.makeQueueTapeNuevo()),
    turnos: { canvas: H.makeTicketMachineNuevo(), frameW: H.TURNS_W, frameH: H.TURNS_H },
    archivador: one(H.makeFilingCabinetNuevo()),
    chatarrero: { canvas: H.makeScrapDealerNuevo(), frameW: H.DEALER_W, frameH: H.DEALER_H },
    // The visitors at a floor's entrance (M14 (p1)).
    'visita-buzon': { canvas: strip(VS.makeBuzon()), frameW: VS.BUZON_W, frameH: VS.BUZON_H },
    'visita-cajero': { canvas: strip(VS.makeCajero()), frameW: VS.CAJERO_W, frameH: VS.CAJERO_H },
    'visita-mochila': { canvas: strip(VS.makeMochila()), frameW: VS.MOCHILA_W, frameH: VS.MOCHILA_H },
    pedido: { canvas: strip(VS.makePedido()), frameW: VS.PEDIDO_W, frameH: VS.PEDIDO_H },
    'visita-regalo': { canvas: strip(VS.makeRegalo()), frameW: VS.REGALO_W, frameH: VS.REGALO_H },
    'visita-fichador': { canvas: strip(VS.makeFichador()), frameW: VS.FICHADOR_W, frameH: VS.FICHADOR_H },
    // The seats of the waiting room (M14 (p2)): Atención al Cliente's, all three of them.
    'banco-espera': { canvas: strip([0, 1, 2].map((v) => PN.makeChairs(v).outline())), frameW: PN.BOX_W, frameH: PN.BOX_H },
    tablon: one(H.makeBoardNuevo()),
    'fichas-tablon': { canvas: H.makeBoardFacesNuevo(), frameW: FACE_W, frameH: FACE_H },
    telefono: { canvas: H.makeWallPhoneNuevo(), frameW: H.WALLPHONE_W, frameH: H.WALLPHONE_H },
    'cita-previa': one(H.makeAppointmentNoticeNuevo()),
    'cita-marcas': one(H.makeNoticeTicksNuevo()),
    'cita-sello': one(H.makeGrantedStampNuevo()),
    'cinta-almacen': { canvas: H.makeConveyorNuevo(), frameW: 48, frameH: 24 },
    cortinas: { canvas: H.makeStripCurtainNuevo(), frameW: 48, frameH: 33 },
    'cartel-mercancia': one(H.makeReturnedGoodsSignNuevo()),
    // The true ending (M12 (5)): final.ts BOX_FRAMES names the box's frames.
    'final-caja': { canvas: strip(FN.makeEndingBox()), frameW: FN.BOX_W, frameH: FN.BOX_H },
    'final-pegatina': one(FN.makeEndingSticker()),
    'final-guante': { canvas: strip(FN.makeEndingGlove()), frameW: 34, frameH: 24 },
    'final-ducha': one(FN.makeEndingSprayBar()),
    'final-estanteria': one(FN.makeEndingShelf()),
  };
  for (const n of Object.keys(ITEM_GRIDS)) sheets['objeto-' + n] = one(makeItem(n));
  // M14c (a3): sprites made outside (art/entrada/), already in the palette; they only replace a
  // sheet drawn by code if their JSON says «reemplaza».
  Object.assign(sheets, incomingSheets(new Set(Object.keys(sheets))));
  return sheets;
}

function main(): void {
  const out = join(ROOT, 'public/assets');
  mkdirSync(out, { recursive: true });
  const manifest: Record<string, SheetInfo> = {};
  for (const [key, s] of Object.entries(allSheets())) {
    const file = `${key}.png`;
    writeFileSync(join(out, file), encodePng(s.canvas));
    manifest[key] = { file, frameW: s.frameW, frameH: s.frameH, frames: Math.floor(s.canvas.w / s.frameW) };
  }
  writeFileSync(join(out, 'sprites.json'), JSON.stringify(manifest, null, 2) + '\n');

  // Previews for checking by eye (not committed): capturas/sprites-*.png
  mkdirSync(join(ROOT, 'capturas'), { recursive: true });
  const sheets = allSheets();
  const sheet = new Canvas(400, 100, hx('#1a1e2b'));
  let x = 4;
  for (const k of ['tostadora', 'maniqui', 'aspirador', 'microondas', 'bombilla', 'polilla', 'batidora', 'mando']) {
    const c = sheets[k]!.canvas;
    sheet.blit(c, x, 96 - c.h);
    x += c.w + 4;
  }
  x = 4;
  const row = ['caja', 'barril', 'carrito', 'bala-jugador', 'bala-roja', 'bala-cubito', 'bola-escarcha', 'escarcha', 'fogonazo'];
  const row2 = ['pelusa', 'polvo', 'mira', 'corazones', 'municion', 'mano', 'arma-secador', 'arma-grapadora', 'arma-plancha', 'bala-grapa', 'bala-vapor'];
  for (const k of [...row, ...row2, 'cupon', 'chatarra', 'despiece', 'montacargas', 'montacargas-servicio', 'corazon-suelo',
    'garantia-provisional', 'garantias-hud', 'corazon-turbo', 'corazon-sobretension', 'turbo-hud', 'sobretension-hud', 'cofre', 'cofre-premium', 'ticket', 'rasca', 'autocobro', 'expositor']) {
    const c = sheets[k]!.canvas;
    sheet.blit(c, x, 4);
    x += c.w + 3;
  }
  writeFileSync(join(ROOT, 'capturas/sprites-hoja.png'), encodePng(scaled(sheet, 3)));
  const room = buildRoom(ROOMS['sala-pruebas']!);
  writeFileSync(join(ROOT, 'capturas/sprites-sala.png'), encodePng(paintRoom(room, 'preview').canvas));
  writeFileSync(join(ROOT, 'capturas/sprites-mostrador.png'), encodePng(scaled(H.previewHub(buildRoom(HUB), sheets, paintRoom), 2)));
  console.log(`${Object.keys(manifest).length} hojas de sprites en public/assets/.`);
}

if (import.meta.main) main();
