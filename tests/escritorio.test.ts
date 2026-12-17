// M15: the desktop version's parts that need neither Electron nor a window: the saves on disk,
// what files the window may read, its first size, and what the game uses of it.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { Disk } from '../escritorio/src/disk.ts';
import { contentType, fileFor, firstSize, isOurs, POLICY } from '../escritorio/src/files.ts';
import { loadText, saveText, setFullscreen, type DesktopBridge } from '../src/render/platform.ts';
import { ICON, makeIcon } from '../tools/escritorio.ts';
import { ROOT } from '../tools/lib/deps.ts';

const RUN = 'garantia-expirada/partida';
const PROFILE = 'garantia-expirada/perfil';

function withDisk(f: (d: Disk, dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), 'garantia-test-'));
  try {
    f(new Disk(join(dir, 'partidas')), join(dir, 'partidas'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const g = globalThis as { __GE_ESCRITORIO__?: DesktopBridge };
afterEach(() => {
  delete g.__GE_ESCRITORIO__;
});

test('el disco guarda y devuelve lo mismo, y no deja restos a medias', () => {
  withDisk((d, dir) => {
    assert.equal(d.load(PROFILE), null);
    assert.equal(d.save(PROFILE, '{"a":"ñ«»"}'), true);
    assert.equal(d.load(PROFILE), '{"a":"ñ«»"}');
    assert.deepEqual(readdirSync(dir), ['perfil.json']);
  });
});

test('un archivo cortado a la mitad no borra el historial: vale la copia anterior, y no se pisa con el roto', () => {
  withDisk((d, dir) => {
    d.save(PROFILE, '{"n":1}');
    d.save(PROFILE, '{"n":2}');
    writeFileSync(join(dir, 'perfil.json'), '{"n":');
    assert.equal(d.load(PROFILE), '{"n":1}');
    d.save(PROFILE, '{"n":3}');
    assert.equal(d.load(PROFILE), '{"n":3}');
    assert.equal(readFileSync(join(dir, 'perfil.json.anterior'), 'utf8'), '{"n":1}');
  });
});

test('una partida acabada no resucita de su copia', () => {
  withDisk((d, dir) => {
    d.save(RUN, '{"level":1}');
    d.save(RUN, '{"level":2}');
    d.save(RUN, null);
    assert.equal(d.load(RUN), null);
    assert.deepEqual(readdirSync(dir), []);
  });
});

test('solo se guardan las cosas del juego, y sin disco no se cae', () => {
  withDisk((d, dir) => {
    for (const k of ['../fuera', '/etc/passwd', 'constructor', '']) {
      assert.equal(d.save(k, '{}'), false);
      assert.equal(d.load(k), null);
    }
    assert.equal(existsSync(dir), false);
  });
  withDisk((d, dir) => {
    writeFileSync(dir, 'un archivo donde iría la carpeta');
    assert.equal(d.save(PROFILE, '{}'), false);
    assert.equal(d.load(PROFILE), null);
  });
});

test('la ventana solo lee los archivos del juego', () => {
  const dir = join(ROOT, 'dist');
  assert.equal(fileFor(dir, 'juego://garantia/'), join(dir, 'index.html'));
  assert.equal(fileFor(dir, 'juego://garantia/assets/sprites.json?v=1'), join(dir, 'assets/sprites.json'));
  for (const bad of ['juego://garantia/%2e%2e/package.json', 'juego://garantia/..%2fpackage.json', 'juego://garantia/..%5cpackage.json', 'juego://garantia/%00', 'juego://garantia/%zz', 'nada']) {
    const f = fileFor(dir, bad);
    assert.ok(f === null || f.startsWith(dir), `${bad} → ${f}`);
  }
  assert.equal(contentType('game.js'), 'text/javascript; charset=utf-8');
  assert.equal(contentType('raro.xyz'), 'application/octet-stream');
});

test('nada de fuera: ni direcciones ni permisos para ellas', () => {
  for (const u of ['https://example.com/', 'http://localhost/', 'wss://x.y/', 'file:///etc/passwd', 'ftp://x']) assert.equal(isOurs(u), false, u);
  for (const u of ['juego://garantia/game.js', 'blob:juego://garantia/1', 'data:image/png;base64,']) assert.equal(isOurs(u), true, u);
  assert.doesNotMatch(POLICY, /https?:|unsafe-eval|\*/);
});

test('la ventana nace al mayor múltiplo entero que cabe en el escritorio', () => {
  assert.deepEqual(firstSize({ width: 1920, height: 1040 }), { width: 1440, height: 810 });
  assert.deepEqual(firstSize({ width: 1366, height: 728 }), { width: 960, height: 540 });
  assert.deepEqual(firstSize({ width: 3840, height: 2100 }), { width: 3360, height: 1890 });
  assert.deepEqual(firstSize({ width: 400, height: 200 }), { width: 480, height: 270 });
});

test('el juego guarda donde toca: en el disco si hay escritorio, y si falla sigue jugando', () => {
  const kept = new Map<string, string>();
  let full = false;
  g.__GE_ESCRITORIO__ = {
    load: (k) => kept.get(k) ?? null,
    save: (k, t) => (t === null ? kept.delete(k) : !!kept.set(k, t)),
    isFullscreen: () => full,
    setFullscreen: (on) => void (full = on),
    onFullscreen: () => undefined,
    quit: () => undefined,
  };
  saveText(RUN, '{}');
  assert.equal(loadText(RUN), '{}');
  saveText(RUN, null);
  assert.equal(loadText(RUN), null);
  // The browser's way is not touched: it would need a key or a click, and a gamepad is neither.
  setFullscreen({ startFullscreen: () => assert.fail('la del navegador') } as unknown as Phaser.Scale.ScaleManager, true);
  assert.equal(full, true);
  g.__GE_ESCRITORIO__.save = () => {
    throw new Error('disco lleno');
  };
  assert.doesNotThrow(() => saveText(RUN, '{}'));
});

test('el icono: cuadrado, con las esquinas al aire y la tostadora dentro', () => {
  const cv = makeIcon();
  assert.equal(cv.w, ICON);
  assert.equal(cv.h, ICON);
  for (const [x, y] of [[0, 0], [ICON - 1, 0], [0, ICON - 1], [ICON - 1, ICON - 1]] as const) assert.equal(cv.get(x, y)[3], 0);
  const colours = new Set(cv.p.flat().filter((c) => c[3] > 0).map((c) => c.join()));
  assert.ok(colours.size > 25, `solo ${colours.size} colores`);
});

test('en macOS el programa se llama como dice su ficha: con otro nombre no encuentra sus procesos y no arranca', () => {
  const b = (JSON.parse(readFileSync(join(ROOT, 'escritorio/package.json'), 'utf8')) as { build: Record<string, unknown> & { mac: object; win: object; linux: object } }).build;
  assert.ok(!('executableName' in b) && !('executableName' in b.mac));
  assert.ok('executableName' in b.win && 'executableName' in b.linux);
});
