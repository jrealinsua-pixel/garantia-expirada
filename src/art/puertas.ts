// M14c (a8h): the doorways of every floor in the new style (docs/ESTILO_ARTE.md): the passage seen
// through the opening (walls, a step of floor fading into the dark), the steel threshold, and the
// frame, each floor with its own. The room painter (src/art/room.ts) draws them; the shutter that
// comes down over them is a sprite (tools/sprites/persianas-nuevo.ts).
import { Canvas, type RGBA } from './canvas.ts';
import { INK, MATERIALS, mix, type Ramp6 } from './paleta.ts';

const AC = MATERIALS.acero;
const MO = MATERIALS.mostaza;

/** How far the frame comes out of the opening on each side, in px. */
export const FRAME = 4;

interface DoorStyle {
  /** The floor and the walls of the passage. */
  floor: Ramp6;
  wall: Ramp6;
  /** The frame's material and its tone for the face (0 the lightest). */
  frame: Ramp6;
  tone: number;
  /** What the frame has of its own at `i` px along the bar (null: plain). Only across the two middle rows. */
  mark(i: number, len: number): RGBA | null;
}

const BLOCKS: readonly Ramp6[] = [MATERIALS.granate, MO, MATERIALS.azul, MATERIALS.maquinaria];

const STYLES: Readonly<Record<number, DoorStyle>> = {
  // The warehouse: steel with hazard stripes, for the forklifts that never look.
  1: { floor: MATERIALS.suelo, wall: MATERIALS.muro, frame: AC, tone: 4, mark: (i) => (i % 8 < 4 ? MO[3]! : INK) },
  // Informática: sheet metal and a strip of LEDs, one dead.
  2: { floor: MATERIALS.tecnico, wall: MATERIALS.armario, frame: MATERIALS.armario, tone: 2, mark: (i) => (i % 6 > 2 ? null : i % 30 < 6 ? MATERIALS.verde[5]! : MATERIALS.verde[2]!) },
  // The Juguetería: building blocks, one on top of the other.
  3: { floor: MATERIALS.ciruela, wall: MATERIALS.ciruela, frame: MATERIALS.ciruela, tone: 2, mark: (i) => BLOCKS[(i >> 3) % 4]![i % 8 === 0 ? 5 : i % 8 === 1 ? 2 : 3]! },
  // The Oficinas: the wood veneer of management, only round the doors.
  4: { floor: MATERIALS.moqueta, wall: MATERIALS.pladur, frame: MATERIALS.teca, tone: 3, mark: () => null },
  // Atención al Cliente: steel and the blue line.
  5: { floor: MATERIALS.linoleo, wall: MATERIALS.servicio, frame: AC, tone: 3, mark: () => MATERIALS.azul[3]! },
  // The workshop: hammered green, bolted.
  6: { floor: MATERIALS.baldosa, wall: MATERIALS.nave, frame: MATERIALS.maquinaria, tone: 3, mark: (i) => (i % 12 === 6 ? AC[1]! : i % 12 === 7 ? INK : null) },
};
const styleOf = (level: number): DoorStyle => STYLES[Math.max(1, Math.min(6, level))]!;

/** A bar of the frame, from (x, y), `len` long and `w` thick, its light on the top or left edge, ink outside. */
function bar(S: Canvas, st: DoorStyle, x: number, y: number, len: number, w: number, vertical: boolean): void {
  const R = st.frame;
  for (let i = 0; i < len; i++) {
    const m = st.mark(i, len);
    for (let k = 0; k < w; k++) {
      const c = k === 0 ? R[st.tone - 2]! : k === w - 1 ? R[Math.min(R.length - 1, st.tone + 2)]! : (m ?? R[st.tone + (k === w - 2 ? 1 : 0)]!);
      if (vertical) S.put(x + k, y + i, c);
      else S.put(x + i, y + k, c);
    }
  }
}

/** How dark the passage is, `d` from 0 (the threshold) to 1 (the far end): in steps, like the lamps' light. */
const fade = (d: number): number => [0.08, 0.28, 0.48, 0.67, 0.84][Math.min(4, Math.floor(d * 5))]!;

/** The floor of the passage at `d`, with its joints. */
const ground = (st: DoorStyle, d: number, joint: boolean): RGBA => mix(st.floor[joint ? 5 : 4]!, INK, fade(d));

export interface Opening {
  dir: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The passage through an opening: nothing in it is lighter than the room's floor, so it still reads as the way out. */
export function passage(S: Canvas, d: Opening, level: number): void {
  const st = styleOf(level);
  const { x, y, w, h } = d;
  if (d.dir === 'N') {
    // Seen from the front: side walls closing in, the floor between them, the dark at the end.
    const deep = 10;
    const far = h - 14;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const side = Math.min(i, w - 1 - i);
        // Where the floor meets the side walls, row by row.
        const t = (j - far) / (h - far);
        const edge = j < far ? deep : Math.round(deep * (1 - t));
        let c: RGBA;
        if (side < edge) c = mix(st.wall[i < w / 2 ? 5 : 4]!, INK, fade(side / deep) + (j < 4 ? 0.06 : 0));
        else if (j < far) c = mix(st.wall[6]!, INK, 0.82);
        else c = ground(st, 1 - t, j === far + 4 || j === far + 9);
        S.put(x + i, y + j, c);
      }
    }
    S.rect(x, y + h - 4, w, 1, AC[2]!);
    S.rect(x, y + h - 3, w, 2, AC[4]!);
    for (let i = 3; i < w; i += 7) S.rect(x + i, y + h - 2, 3, 1, AC[5]!);
    S.rect(x, y + h - 1, w, 1, INK);
    return;
  }
  if (d.dir === 'S') {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const side = Math.min(i, w - 1 - i);
        S.put(x + i, y + j, side < 2 ? mix(st.wall[6]!, INK, 0.6) : ground(st, j / h, j % 12 === 11 || (i + (Math.floor(j / 12) % 2) * 12) % 24 === 12));
      }
    }
    S.rect(x, y, w, 1, AC[2]!);
    S.rect(x, y + 1, w, 2, AC[4]!);
    for (let i = 3; i < w; i += 7) S.rect(x + i, y + 1, 3, 1, AC[5]!);
    return;
  }
  // East and west: from above, the face of the wall on the far side, then the floor going out.
  const face = 9;
  const west = d.dir === 'W';
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const out = west ? w - 1 - i : i;
      const dd = out / w;
      const c = j < face ? mix(st.wall[j < 2 ? 3 : 5]!, INK, Math.min(0.92, fade(dd) + 0.1)) : j === face ? INK : ground(st, dd, (j - face) % 12 === 0 || out % 12 === 11);
      S.put(x + i, y + j, c);
    }
  }
  const sx = west ? x + w - 3 : x;
  S.rect(sx, y + face + 1, 3, h - face - 1, AC[4]!);
  S.rect(west ? sx + 2 : sx, y + face + 1, 1, h - face - 1, AC[2]!);
  for (let j = face + 4; j < h - 2; j += 7) S.rect(sx + 1, y + j, 1, 3, AC[5]!);
}

/** The frame round an opening. The north one has its lintel; the others, the two ends of the wall they cut. */
export function frame(S: Canvas, d: Opening, level: number): void {
  const st = styleOf(level);
  const { x, y, w, h } = d;
  if (d.dir === 'N') {
    S.rect(x - FRAME - 1, y - 6, w + 2 * FRAME + 2, h + 6, INK);
    passage(S, d, level);
    bar(S, st, x - FRAME, y, h, FRAME, true);
    bar(S, st, x + w, y, h, FRAME, true);
    bar(S, st, x - FRAME, y - 5, w + 2 * FRAME, 5, false);
    S.rect(x, y, w, 1, INK);
    S.rect(x - FRAME - 1, y + h - 1, w + 2 * FRAME + 2, 1, INK);
    return;
  }
  if (d.dir === 'S') {
    S.rect(x - FRAME - 1, y, w + 2 * FRAME + 2, h, INK);
    passage(S, d, level);
    bar(S, st, x - FRAME, y, h, FRAME, true);
    bar(S, st, x + w, y, h, FRAME, true);
    return;
  }
  S.rect(x, y - FRAME - 1, w, h + 2 * FRAME + 2, INK);
  passage(S, d, level);
  bar(S, st, x, y - FRAME, w, FRAME, false);
  bar(S, st, x, y + h, w, FRAME, false);
}
