// Props, bullets, effects and HUD pieces. Props and bullets are ports of tools/referencia/build2.py.
import { Canvas, hx, type RGBA } from '../../src/art/canvas.ts';
import { BURNT, GLOW2, K, RED, STEEL, TOASTC, WHITE, YEL } from '../../src/art/lib.ts';
import { hand, outline, type Ramp } from '../../src/art/lib.ts';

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
