// The only thing the game sees of the computer: see DesktopBridge in src/render/platform.ts.
import { contextBridge, ipcRenderer } from 'electron';

let told: ((on: boolean) => void) | null = null;
ipcRenderer.on('pantalla', (_e, on) => told?.(on === true));

contextBridge.exposeInMainWorld('__GE_ESCRITORIO__', {
  load: (key: string) => ipcRenderer.sendSync('leer', key),
  save: (key: string, text: string | null) => ipcRenderer.sendSync('guardar', key, text),
  isFullscreen: () => ipcRenderer.sendSync('pantalla-completa') === true,
  setFullscreen: (on: boolean) => ipcRenderer.send('poner-pantalla', on),
  onFullscreen: (f: (on: boolean) => void) => {
    told = f;
  },
  quit: () => ipcRenderer.send('salir'),
});
