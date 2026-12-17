// M14d (c2): playing with a gamepad. The texts name its buttons, the stick gets a little help and the
// shakes are felt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontText, textWidth } from '../src/art/font.ts';
import { slipHint } from '../src/data/stories.ts';
import {
  activeHint, archiveHint, boardHint, controlsHint, controlsRows, DEFAULT_KEY_WORDS, DOWN_HINT, giftHint, glossaryHint, hubHint, interactPrompt, itemKindActive, itemKindWeapon,
  KEYS_WAITING, keysWaiting, MENU_HINT, menuHint, reportHint, RUN_WIN_HINT, singleUseHint, suggestionHint, swapHint, WIN_HINT, WIN_HINT_NEXT, type KeyWords,
} from '../src/data/texts.ts';
import { assistAim, inSight } from '../src/render/aim.ts';
import { isPlaystation, padNames, padTouched, padWords, rumbleOf } from '../src/render/device.ts';
import { DEFAULT_SETTINGS, parseSettings } from '../src/render/settings.ts';
import { buildRoom } from '../src/sim/room.ts';
import { ROOMS } from '../src/data/rooms.ts';

/** Every text of the game that says what to press. */
const said = (k: KeyWords): string[] => [
  controlsHint(k), hubHint(k), swapHint(k), singleUseHint(k), activeHint(2, k), itemKindActive(k), itemKindWeapon(k), boardHint(k), archiveHint(k), giftHint(k),
  suggestionHint(k, true), suggestionHint(k, false), slipHint(k), interactPrompt(k, 'abrir'), menuHint(k), glossaryHint(k), keysWaiting(k),
  ...[DOWN_HINT, WIN_HINT, WIN_HINT_NEXT, RUN_WIN_HINT].map((h) => reportHint(h, k)),
];

test('M14d (c2): con el mando en la mano, ningún texto nombra el teclado ni el ratón', () => {
  for (const ps of [false, true]) {
    for (const t of said(padWords(ps))) assert.doesNotMatch(t, /\bEsc\b|\bIntro\b|WASD|[Ff]lechas|[Ee]spacio|rat[oó]n|\bclic\b|\bQ\b|\bF\b|\bE\b|\bR\b|rueda|undefined/, t);
  }
});

test('M14d (c2): con el teclado dicen lo mismo que antes', () => {
  const k = DEFAULT_KEY_WORDS;
  assert.equal(menuHint(k), MENU_HINT);
  assert.equal(keysWaiting(k), KEYS_WAITING);
  assert.equal(reportHint(DOWN_HINT, k), 'R o clic: pedir otra unidad · Esc: menú principal');
  assert.equal(reportHint(DOWN_HINT, padWords(false)), 'X: pedir otra unidad · B: menú principal');
});

test('M14d (c2): los botones se llaman como en el mando que hay', () => {
  for (const id of ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', '054c-05c4-Wireless Controller', 'PS4 Controller']) assert.ok(isPlaystation(id), id);
  for (const id of ['Xbox 360 Controller (XInput STANDARD GAMEPAD)', '8BitDo Pro 2', '']) assert.ok(!isPlaystation(id), id);
  assert.equal(padWords(true).interact.own, 'L1');
  for (const ps of [false, true]) {
    for (const [, , b] of controlsRows(DEFAULT_KEY_WORDS, padNames(ps))) assert.ok(textWidth(fontText(b)) <= 112, b);
    assert.ok(textWidth(fontText(menuHint(padWords(ps)))) <= 284);
    assert.ok(textWidth(fontText(glossaryHint(padWords(ps)))) <= 440);
    // (The report's form is 296 px wide, and 472 with the text at double size.)
    for (const h of [DOWN_HINT, WIN_HINT, WIN_HINT_NEXT, RUN_WIN_HINT]) assert.ok(textWidth(fontText(reportHint(h, padWords(ps)))) * 2 <= 456, h);
  }
});

const deg = (a: number): number => (a * 180) / Math.PI;
const aimed = (angle: number, ...targets: [number, number][]): number => {
  const p = assistAim(0, 0, (angle * Math.PI) / 180, targets.map(([x, y]) => ({ x, y })));
  return deg(Math.atan2(p.y, p.x));
};

test('M14d (c2): la ayuda acaba de apuntar, pero no apunta sola', () => {
  assert.ok(Math.abs(aimed(5, [100, 0])) < 1e-6, 'casi en línea: en el blanco');
  const half = aimed(11, [100, 0]);
  assert.ok(half > 1 && half < 11, `a medias: se inclina (${half})`);
  assert.equal(Math.round(aimed(20, [100, 0])), 20, 'lejos de la línea: ni caso');
  assert.equal(Math.round(aimed(180, [100, 0])), 180, 'a la espalda: ni caso');
  assert.equal(Math.round(aimed(3, [600, 0])), 3, 'demasiado lejos');
  // Of two, the one nearer to the line and not the one nearer to the toaster.
  assert.ok(Math.abs(aimed(8, [60, 0], [120, 120 * Math.tan((10 * Math.PI) / 180)]) - 10) < 0.01);
  // Across the cut at 180°.
  assert.ok(Math.abs(Math.abs(aimed(177, [-100, -1])) - 179.43) < 0.1);
  // No jumps: turning the stick slowly turns the aim slowly, and never back.
  let last = aimed(-25, [100, 0]);
  for (let a = -24.5; a <= 25; a += 0.5) {
    const now = aimed(a, [100, 0]);
    assert.ok(now >= last - 1e-9 && now - last < 1.6, `${a}°: de ${last} a ${now}`);
    last = now;
  }
});

test('M14d (c2): una pared en medio quita la ayuda; un mueble, no', () => {
  const room = buildRoom(ROOMS['sala-pruebas']!);
  const t = 24;
  const free = { x: room.w / 2, y: room.h / 2 };
  assert.ok(inSight(room, t, free, { x: free.x + 60, y: free.y }));
  const tiles = room.tiles.slice();
  tiles[Math.floor(free.y / t) * room.cols + Math.floor((free.x + 36) / t)] = 1;
  assert.ok(!inSight({ cols: room.cols, tiles }, t, free, { x: free.x + 80, y: free.y }));
});

test('M14d (c2): la vibración va con el temblor, y un mando quieto no manda', () => {
  const soft = rumbleOf(0.002);
  const hard = rumbleOf(0.018);
  assert.ok(soft.strong < 0.05 && soft.weak < 0.3 && hard.strong === 1 && hard.weak <= 1);
  assert.deepEqual(rumbleOf(5), rumbleOf(0.018));
  const b = (on: boolean): GamepadButton => ({ pressed: on, touched: on, value: on ? 1 : 0 });
  assert.ok(!padTouched({ buttons: [b(false)], axes: [0.05, -0.1, 0.02, 0] }), 'la holgura de los sticks no cuenta');
  assert.ok(padTouched({ buttons: [b(true)], axes: [] }));
  assert.ok(padTouched({ buttons: [], axes: [0, 0, 0.5, 0] }));
});

test('M14d (c2): las dos opciones se guardan y vienen encendidas', () => {
  assert.ok(DEFAULT_SETTINGS.rumble && DEFAULT_SETTINGS.aimAssist);
  const s = parseSettings('{"rumble":false,"aimAssist":false}');
  assert.deepEqual([s.rumble, s.aimAssist, parseSettings('{"rumble":"no"}').rumble], [false, false, true]);
});
