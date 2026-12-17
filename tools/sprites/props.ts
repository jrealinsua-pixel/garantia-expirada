// Props, bullets, effects and HUD pieces. Props and bullets are ports of tools/referencia/build2.py.
import { Canvas, hx, type RGBA } from '../../src/art/canvas.ts';
import { BURNT, CREAM, DSTEEL, GLOVE, GLOW2, GREEN, K, RED, STEEL, TOASTC, WHITE, YEL } from '../../src/art/lib.ts';
import { box, cube, hand, outline, type Ramp } from '../../src/art/lib.ts';

/** The floating front hand (3x3 plus outline). */
export function makeHand(): Canvas {
  const cv = new Canvas(5, 5);
  hand(cv, 1, 1);
  return outline(cv);
}

/** Lint casing ejected by the hair dryer: 3 frames of 4x4. */
export function makePelusa(): Canvas {
  const sheet = new Canvas(12, 4);
  const L = hx('#c9c4d8');
  const D = hx('#8d88a0');
  const frames = [
    ['.LL.', 'LDLL', '.LD.', '....'],
    ['..L.', '.LLD', 'LDL.', '.L..'],
    ['.L..', 'LLL.', '.DLL', '..L.'],
  ];
  frames.forEach((f, k) => f.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && sheet.set(k * 4 + i, j, ch === 'L' ? L : D))));
  return sheet;
}

/** Small spark/debris squares used by the particles: white, yellow, orange, grey. 4 frames of 2x2. */
export function makeSparks(): Canvas {
  const sheet = new Canvas(8, 2);
  [WHITE, YEL[1]!, GLOW2, STEEL[2]!].forEach((c, k) => sheet.rect(k * 2, 0, 2, 2, c));
  return sheet;
}

/** Crosshair 15x15 (the reference reticle, with an outline so it reads on any floor). */
export function makeCrosshair(): Canvas {
  const cv = new Canvas(15, 15);
  const c = 7;
  for (const d of [4, 5, 6, 7]) for (const [ox, oy] of [[d, 0], [-d, 0], [0, d], [0, -d]] as const) cv.set(c + ox, c + oy, WHITE);
  cv.set(c, c, RED[1]!);
  return outline(cv);
}

/** Screen vignette for 480x270: transparent centre, darker corners. */
export function makeVignette(w = 480, h = 270, strength = 0.5): Canvas {
  const cv = new Canvas(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const md = Math.hypot(cx, cy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy) / md;
      const a = Math.round(255 * strength * d ** 2.2);
      // Quantise to a few levels so the vignette stays in the no-smooth-gradients spirit.
      const q = Math.round(a / 16) * 16;
      if (q > 0) cv.put(x, y, [8, 6, 16, Math.min(255, q)]);
    }
  }
  return cv;
}

/** Scrap an enemy leaves when it comes apart: screw, nut, spring and a bent plate. 4 frames of 6x6. */
export function makeScrap(): Canvas {
  const sheet = new Canvas(24, 6);
  const frames: string[][] = [
    // screw: head and thread
    ['....', '.LL.', '.BB.', '..B.', '..D.', '....'],
    // nut with its hole
    ['....', '.LB.', 'LKB.', '.BD.', '....', '....'],
    // spring
    ['....', '.LB.', '..D.', '.LB.', '..D.', '....'],
    // bent plate
    ['....', 'LL..', 'BBB.', '.DDD', '....', '....'],
  ];
  const col: Record<string, RGBA> = { L: STEEL[0]!, B: STEEL[2]!, D: STEEL[3]!, K };
  frames.forEach((f, k) => {
    const cv = new Canvas(6, 6);
    f.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && cv.set(i + 1, j, col[ch]!)));
    sheet.blit(outline(cv), k * 6, 0);
  });
  return sheet;
}

/**
 * What the toaster comes apart into: a slice of toast, the burnt slice, the big spring of the
 * lever mechanism and the lever knob. 4 frames of 8x8.
 */
export function makeToasterBits(): Canvas {
  const sheet = new Canvas(32, 8);
  const slice = (T: Ramp): Canvas => {
    const cv = new Canvas(8, 8);
    cv.rect(1, 1, 5, 6, T[1]!);
    cv.rect(1, 1, 5, 1, T[3]!);
    cv.rect(1, 1, 1, 6, T[2]!);
    cv.rect(5, 1, 1, 6, T[3]!);
    cv.rect(1, 6, 5, 1, T[3]!);
    cv.set(2, 3, T[0]!);
    cv.set(3, 4, T[2]!);
    cv.set(4, 2, T[0]!);
    return outline(cv);
  };
  sheet.blit(slice(TOASTC), 0, 0);
  sheet.blit(slice(BURNT), 8, 0);
  // Spring: four coils, light on top, dark underneath.
  const sp = new Canvas(8, 8);
  for (const y of [1, 3, 5]) {
    sp.rect(2, y, 3, 1, STEEL[0]!);
    sp.set(5, y + 1, STEEL[2]!);
    sp.set(1, y + 1, STEEL[3]!);
  }
  sp.rect(2, 7, 3, 1, STEEL[2]!);
  sheet.blit(outline(sp), 16, 0);
  // Lever knob: the little black handle with a red dot (the toaster's own).
  const kn = new Canvas(8, 8);
  kn.rect(2, 3, 4, 3, hx('#3a3f5c'));
  kn.rect(2, 3, 4, 1, hx('#5a627c'));
  kn.set(3, 4, RED[1]!);
  kn.rect(1, 4, 1, 1, STEEL[2]!);
  sheet.blit(outline(kn), 24, 0);
  return sheet;
}

/**
 * The goods lift (montacargas) that appears where a boss fell and takes the toaster down to the
 * next floor. A raised steel plate seen from above in three-quarter view, with a worn
 * yellow-and-black hazard edge, a grid of treads and a big painted arrow pointing down, plus a
 * little control post on the back left. Two frames of 44 × 34: closed (red light, dull arrow)
 * and ready (green light, bright arrow).
 */
export function makeGoodsLift(): Canvas {
  const W = 44;
  const H = 34;
  const out = new Canvas(W * 2, H);
  for (let k = 0; k < 2; k++) {
    const cv = new Canvas(W, H);
    const x0 = 2;
    const y0 = 10;
    const pw = 40;
    const ph = 20;
    // Front face of the plate (it stands a little off the floor).
    cv.rect(x0, y0 + ph, pw, 3, hx('#2c3048'));
    cv.rect(x0, y0 + ph, pw, 1, hx('#434963'));
    // Hazard edge: diagonal stripes, worn.
    for (let y = y0; y < y0 + ph; y++) {
      for (let x = x0; x < x0 + pw; x++) {
        const edge = x < x0 + 3 || x >= x0 + pw - 3 || y < y0 + 3 || y >= y0 + ph - 3;
        if (!edge) continue;
        const stripe = Math.floor((x + y) / 3) % 2 === 0;
        cv.set(x, y, stripe ? hx('#d9a326') : hx('#1b1d2e'));
      }
    }
    for (const [x, y] of [[x0 + 5, y0], [x0 + 18, y0 + 1], [x0 + pw - 2, y0 + 9], [x0 + 27, y0 + ph - 1], [x0, y0 + 14]] as const) cv.set(x, y, hx('#6b5a3a'));
    // Steel treads inside.
    cv.rect(x0 + 3, y0 + 3, pw - 6, ph - 6, hx('#5d647e'));
    for (let y = y0 + 4; y < y0 + ph - 3; y += 3) for (let x = x0 + 4 + ((y >> 1) % 2); x < x0 + pw - 4; x += 3) cv.set(x, y, hx('#838ca6'));
    cv.rect(x0 + 3, y0 + 3, pw - 6, 1, hx('#838ca6'));
    cv.rect(x0 + 3, y0 + ph - 4, pw - 6, 1, hx('#434963'));
    // Painted arrow pointing down (towards the next floor).
    const arrow = ['..XXX..', '..XXX..', '..XXX..', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    const ac = k === 1 ? YEL[1]! : hx('#8f7a3c');
    const al = k === 1 ? YEL[0]! : hx('#a8915a');
    arrow.forEach((row, j) => [...row].forEach((ch, i) => ch === 'X' && cv.set(x0 + 17 + i, y0 + 6 + j, j === 0 || (j === 3 && i < 2) ? al : ac)));
    // Rivets in the corners of the treads.
    for (const [x, y] of [[x0 + 4, y0 + 4], [x0 + pw - 5, y0 + 4], [x0 + 4, y0 + ph - 5], [x0 + pw - 5, y0 + ph - 5]] as const) cv.set(x, y, hx('#b7bed0'));
    // Control post on the back left: a box on a pole with the pilot light and a down button.
    box(cv, x0 + 2, 0, 7, 8, STEEL);
    cv.rect(x0 + 4, 8, 3, 4, hx('#434963'));
    cv.rect(x0 + 4, 8, 1, 4, hx('#5d647e'));
    cv.rect(x0 + 3, 2, 5, 3, K);
    cv.rect(x0 + 4, 3, 3, 1, k === 1 ? GREEN : RED[1]!);
    cv.set(x0 + 4, 3, k === 1 ? hx('#a8e89a') : RED[0]!);
    cv.set(x0 + 5, 6, YEL[1]!);
    out.blit(outline(cv), k * W, 0);
  }
  return out;
}

/**
 * The Servicio Técnico's lift (M12 (2)), 44 × 44 a frame: the goods lift's plate with its hazard
 * edge in official green and white and a painted arrow pointing up, and behind it the window's
 * sign on two poles, a laminated board with the red header of the «Cita previa» notice. Frame 0
 * coming up (pilot red, arrow dull); frame 1 ready (pilot green, arrow lit). The plate is 10 px
 * lower than in `montacargas`, so its centre is at y 30.
 */
export function makeServiceLift(): Canvas {
  const W = 44;
  const H = 44;
  const out = new Canvas(W * 2, H);
  const OFF = hx('#e8ecef');
  const DARK = hx('#2f6b3c');
  for (let k = 0; k < 2; k++) {
    const cv = new Canvas(W, H);
    const x0 = 2;
    const y0 = 20;
    const pw = 40;
    const ph = 20;
    // The sign's poles first (the plate covers their feet).
    for (const px of [x0 + 6, x0 + pw - 7]) {
      cv.rect(px, 9, 2, y0 - 7, hx('#5d647e'));
      cv.rect(px, 9, 1, y0 - 7, hx('#838ca6'));
    }
    // The board: cream, red header, three lines of small print and a green tick box.
    const bx = x0 + 3;
    const bw = pw - 6;
    cv.rect(bx, 0, bw, 11, CREAM[1]!);
    cv.rect(bx, 0, bw, 1, CREAM[0]!);
    cv.rect(bx, 0, bw, 3, RED[1]!);
    cv.rect(bx, 0, bw, 1, RED[0]!);
    for (let i = 0; i < 4; i++) cv.rect(bx + 3 + i * 7, 1, 5, 1, CREAM[0]!);
    cv.rect(bx + 3, 5, 20, 1, CREAM[3]!);
    cv.rect(bx + 3, 7, 16, 1, CREAM[3]!);
    cv.rect(bx + 3, 9, 22, 1, CREAM[2]!);
    cv.rect(bx + bw - 7, 5, 4, 4, CREAM[3]!);
    cv.rect(bx + bw - 6, 6, 2, 2, k === 1 ? GREEN : CREAM[0]!);
    cv.rect(bx, 10, bw, 1, CREAM[2]!);
    // Front face of the plate.
    cv.rect(x0, y0 + ph, pw, 3, hx('#2c3048'));
    cv.rect(x0, y0 + ph, pw, 1, hx('#434963'));
    // Official edge: green and white diagonal stripes, a little worn.
    for (let y = y0; y < y0 + ph; y++) {
      for (let x = x0; x < x0 + pw; x++) {
        const edge = x < x0 + 3 || x >= x0 + pw - 3 || y < y0 + 3 || y >= y0 + ph - 3;
        if (!edge) continue;
        cv.set(x, y, Math.floor((x + y) / 3) % 2 === 0 ? (k === 1 ? GREEN : DARK) : OFF);
      }
    }
    for (const [x, y] of [[x0 + 7, y0], [x0 + 22, y0 + ph - 1], [x0 + pw - 1, y0 + 6]] as const) cv.set(x, y, hx('#8a9a8c'));
    cv.rect(x0 + 3, y0 + 3, pw - 6, ph - 6, hx('#5d647e'));
    for (let y = y0 + 4; y < y0 + ph - 3; y += 3) for (let x = x0 + 4 + ((y >> 1) % 2); x < x0 + pw - 4; x += 3) cv.set(x, y, hx('#838ca6'));
    cv.rect(x0 + 3, y0 + 3, pw - 6, 1, hx('#838ca6'));
    cv.rect(x0 + 3, y0 + ph - 4, pw - 6, 1, hx('#434963'));
    // Painted arrow pointing up (to the floor nobody gets to).
    const arrow = ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '..XXX..', '..XXX..', '..XXX..'];
    const ac = k === 1 ? YEL[1]! : hx('#8f7a3c');
    const al = k === 1 ? YEL[0]! : hx('#a8915a');
    arrow.forEach((row, j) => [...row].forEach((ch, i) => ch === 'X' && cv.set(x0 + 17 + i, y0 + 6 + j, j <= 1 || (j === 3 && i < 2) ? al : ac)));
    for (const [x, y] of [[x0 + 4, y0 + 4], [x0 + pw - 5, y0 + 4], [x0 + 4, y0 + ph - 5], [x0 + pw - 5, y0 + ph - 5]] as const) cv.set(x, y, hx('#b7bed0'));
    // The pilot light on the right pole: red while it comes up, green once it takes you.
    cv.rect(x0 + pw - 8, 13, 4, 3, K);
    cv.rect(x0 + pw - 7, 14, 2, 1, k === 1 ? GREEN : RED[1]!);
    out.blit(outline(cv), k * W, 0);
  }
  return out;
}

// ---------- Weapons found on the floor (M5) ----------

/**
 * The shopkeeper: a self-checkout till, 3 frames of 30x36 (idle with a smiley on its screen,
 * talking, and refusing with the screen gone red). Scanner on top, a card slot, a receipt
 * printer with a receipt far too long, the bagging shelf and the «call an assistant» lamp that
 * nobody answers.
 */
export function makeSelfCheckout(): Canvas {
  const sheet = new Canvas(90, 36);
  for (let k = 0; k < 3; k++) {
    const cv = new Canvas(30, 36);
    // The «call an assistant» lamp on its pole (lit when it refuses).
    cv.rect(25, 3, 1, 14, DSTEEL[2]!);
    cv.rect(24, 1, 3, 3, k === 2 ? RED[1]! : RED[3]!);
    cv.set(24, 1, k === 2 ? RED[0]! : RED[2]!);
    // The screen, tilted towards the customer, on a short neck.
    cv.rect(13, 13, 4, 3, DSTEEL[2]!);
    box(cv, 6, 1, 18, 13, DSTEEL);
    const scr = k === 2 ? RED[3]! : hx('#16303a');
    cv.rect(8, 3, 14, 9, scr);
    // Its face, in screen pixels.
    const lit = k === 2 ? RED[0]! : hx('#7ef0a0');
    if (k === 2) {
      // X X and a flat mouth: «unexpected item».
      for (const [x, y] of [[11, 5], [13, 7], [12, 6], [13, 5], [11, 7], [17, 5], [19, 7], [18, 6], [19, 5], [17, 7]] as const) cv.set(x, y, lit);
      cv.rect(12, 10, 7, 1, lit);
    } else {
      cv.rect(11, 5, 2, 2, lit);
      cv.rect(18, 5, 2, 2, lit);
      if (k === 0) {
        cv.set(11, 9, lit);
        cv.rect(12, 10, 7, 1, lit);
        cv.set(19, 9, lit);
      } else {
        cv.rect(13, 9, 5, 2, lit);
        cv.rect(14, 9, 3, 1, hx('#3aa86a'));
      }
    }
    // Scanlines and a glare in the corner.
    for (let y = 4; y < 12; y += 2) for (let x = 8; x < 22; x++) if ((x + y) % 7 === 0) cv.set(x, y, k === 2 ? RED[2]! : hx('#1f4450'));
    cv.set(9, 4, WHITE);
    cv.set(10, 4, k === 2 ? RED[0]! : hx('#2f6070'));
    // The body: white plastic, the scanner glass on top with its red line.
    cube(cv, 2, 15, 24, 20, 5, 5, CREAM, DSTEEL, STEEL);
    cv.rect(10, 16, 11, 2, GLOVE[3]!);
    cv.rect(10, 17, 11, 1, RED[1]!);
    // Card slot and coupon slot with their lights.
    cv.rect(9, 22, 6, 2, K);
    cv.rect(10, 22, 4, 1, GLOVE[1]!);
    cv.set(16, 22, k === 2 ? RED[1]! : GREEN);
    cv.rect(18, 22, 5, 2, YEL[2]!);
    cv.rect(19, 22, 3, 1, K);
    // The receipt printer and its receipt, down to the floor and curling.
    cv.rect(10, 26, 8, 2, GLOVE[2]!);
    cv.rect(11, 27, 6, 1, K);
    cv.rect(12, 28, 4, 6, WHITE);
    for (let y = 29; y < 34; y += 2) cv.rect(13, y, 2, 1, CREAM[2]!);
    cv.rect(11, 34, 7, 1, WHITE);
    cv.set(18, 34, CREAM[1]!);
    // Price sticker «-0 %» on the side, and a scuff.
    cv.rect(3, 23, 3, 4, YEL[1]!);
    cv.set(4, 24, RED[2]!);
    cv.set(4, 26, RED[2]!);
    cv.set(23, 31, CREAM[2]!);
    // Bagging shelf on the right, with a sad plastic bag.
    cv.rect(26, 21, 4, 1, STEEL[2]!);
    cv.rect(27, 17, 2, 4, WHITE);
    cv.set(27, 17, CREAM[1]!);
    cv.set(28, 16, WHITE);
    sheet.blit(outline(cv), k * 30, 0);
  }
  return sheet;
}

