// The desktop version (M15): a window with the same game as the web, its saves on disk and no
// way out to the internet. tools/escritorio.ts bundles this into escritorio/app/.
import { app, BrowserWindow, ipcMain, Menu, powerSaveBlocker, protocol, screen, session } from 'electron';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Disk } from './disk.ts';
import { contentType, fileFor, firstSize, isOurs, POLICY } from './files.ts';

const GAME = join(__dirname, 'juego');
const START = 'juego://garantia/index.html';
/** A game that dies once is opened again (the run is kept); one that keeps dying is closed. */
const MAX_REOPENED = 2;

app.setName('Garantía Expirada');
// A plain name for the folder of the saves, with no accents to trip over. (--user-data-dir: the tests' own.)
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', join(app.getPath('appData'), 'garantia-expirada'));
// One pixel of the page is one of the screen, so the game's are always whole. (A Mac's are handled by the system.)
if (process.platform !== 'darwin') app.commandLine.appendSwitch('force-device-scale-factor', '1');
// Chromium's own errands: the game has nothing to look up.
for (const s of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability']) app.commandLine.appendSwitch(s);
// And if it tried something new some day, no name is found and no proxy asked.
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('no-proxy-server');
// With no graphics card to speak of (an old office PC, a virtual machine), WebGL by software: the canvas
// Phaser would fall back to has no tints. It is marked unsafe for strangers' pages, and here there are none.
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
protocol.registerSchemesAsPrivileged([{ scheme: 'juego', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let win: BrowserWindow | null = null;

function open(disk: Disk): void {
  let full = false;
  try {
    full = (JSON.parse(disk.load('ventana') ?? '{}') as { completa?: unknown } | null)?.completa === true;
  } catch {
    // The default: a window.
  }
  const w = new BrowserWindow({
    ...firstSize(screen.getPrimaryDisplay().workAreaSize),
    useContentSize: true,
    minWidth: 480,
    minHeight: 300,
    title: 'Garantía Expirada',
    backgroundColor: '#0e0c16',
    show: false,
    fullscreen: full,
    autoHideMenuBar: true,
    // (Windows and macOS take it from the program itself.)
    ...(process.platform === 'linux' ? { icon: join(__dirname, 'icono.png') } : {}),
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: !app.isPackaged,
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: true,
    },
  });
  win = w;
  w.once('ready-to-show', () => w.show());
  w.on('closed', () => {
    win = null;
  });
  const changed = (on: boolean) => () => {
    disk.save('ventana', JSON.stringify({ completa: on }));
    w.webContents.send('pantalla', on);
  };
  w.on('enter-full-screen', changed(true));
  w.on('leave-full-screen', changed(false));
  // With a gamepad nobody touches the keyboard, and the screen would go to sleep in the middle of a boss.
  let awake: number | null = null;
  w.on('focus', () => {
    awake ??= powerSaveBlocker.start('prevent-display-sleep');
  });
  const rest = (): void => {
    if (awake !== null) powerSaveBlocker.stop(awake);
    awake = null;
  };
  w.on('blur', rest);
  w.on('closed', rest);
  w.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown' || k.isAutoRepeat) return;
    if (k.code !== 'F11' && !(k.alt && k.code === 'Enter')) return;
    e.preventDefault();
    w.setFullScreen(!w.isFullScreen());
  });
  w.webContents.on('will-navigate', (e) => e.preventDefault());
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  let reopened = 0;
  w.webContents.on('render-process-gone', (_e, d) => {
    if (d.reason === 'clean-exit') return;
    if (reopened++ < MAX_REOPENED) w.webContents.reload();
    else app.quit();
  });
  void w.loadURL(START);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(() => {
    const disk = new Disk(join(app.getPath('userData'), 'partidas'));
    // Only what a Mac expects to find (leaving with Cmd+Q); the others have no menu at all.
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }]) : null);
    session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: !isOurs(d.url) }));
    // (Its dictionaries come from a Google server.)
    session.defaultSession.setSpellCheckerEnabled(false);
    session.defaultSession.setPermissionRequestHandler((_wc, _what, done) => done(false));
    protocol.handle('juego', async (req) => {
      const file = fileFor(GAME, req.url);
      try {
        if (!file) throw new Error('fuera del juego');
        return new Response(new Uint8Array(await readFile(file)), { headers: { 'content-type': contentType(file), 'content-security-policy': POLICY } });
      } catch {
        return new Response('no encontrado', { status: 404 });
      }
    });
    ipcMain.on('leer', (e, key) => {
      e.returnValue = typeof key === 'string' ? disk.load(key) : null;
    });
    ipcMain.on('guardar', (e, key, text) => {
      e.returnValue = typeof key === 'string' && (text === null || typeof text === 'string') && disk.save(key, text);
    });
    ipcMain.on('pantalla-completa', (e) => {
      e.returnValue = win?.isFullScreen() ?? false;
    });
    ipcMain.on('poner-pantalla', (_e, on) => win?.setFullScreen(on === true));
    ipcMain.on('salir', () => app.quit());
    open(disk);
  });
}
