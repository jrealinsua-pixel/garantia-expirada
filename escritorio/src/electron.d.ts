// The small part of Electron's API this uses. Its own types come with the package, which is only
// installed to build the installers (escritorio/node_modules), not for `npm run check`.
declare module 'electron' {
  export interface Rect { x: number; y: number; width: number; height: number }
  export interface KeyInput { type: string; key: string; code: string; alt: boolean; isAutoRepeat: boolean }
  export interface Preventable { preventDefault(): void }
  export interface SyncEvent { returnValue: unknown; sender: WebContents }
  export interface WebContents {
    send(channel: string, ...args: unknown[]): void;
    reload(): void;
    on(event: 'before-input-event', f: (e: Preventable, input: KeyInput) => void): void;
    on(event: 'will-navigate', f: (e: Preventable) => void): void;
    on(event: 'render-process-gone', f: (e: unknown, d: { reason: string }) => void): void;
    setWindowOpenHandler(f: () => { action: 'deny' }): void;
  }
  export class BrowserWindow {
    constructor(o: object);
    readonly webContents: WebContents;
    loadURL(url: string): Promise<void>;
    show(): void;
    focus(): void;
    restore(): void;
    isMinimized(): boolean;
    isFullScreen(): boolean;
    setFullScreen(on: boolean): void;
    on(event: 'enter-full-screen' | 'leave-full-screen' | 'focus' | 'blur' | 'closed', f: () => void): void;
    once(event: 'ready-to-show', f: () => void): void;
  }
  export const app: {
    readonly isPackaged: boolean;
    readonly commandLine: { appendSwitch(name: string, value?: string): void; hasSwitch(name: string): boolean };
    getPath(name: 'appData' | 'userData'): string;
    setPath(name: 'userData', dir: string): void;
    setName(name: string): void;
    requestSingleInstanceLock(): boolean;
    whenReady(): Promise<void>;
    quit(): void;
    on(event: 'window-all-closed' | 'second-instance' | 'activate', f: () => void): void;
  };
  export const ipcMain: { on(channel: string, f: (e: SyncEvent, ...args: unknown[]) => void): void };
  export const ipcRenderer: {
    sendSync(channel: string, ...args: unknown[]): unknown;
    send(channel: string, ...args: unknown[]): void;
    on(channel: string, f: (e: unknown, ...args: unknown[]) => void): void;
  };
  export const contextBridge: { exposeInMainWorld(name: string, api: object): void };
  export const Menu: { setApplicationMenu(m: unknown): void; buildFromTemplate(t: object[]): unknown };
  export const powerSaveBlocker: { start(kind: 'prevent-display-sleep'): number; stop(id: number): void };
  export const protocol: {
    registerSchemesAsPrivileged(s: object[]): void;
    handle(scheme: string, f: (req: Request) => Promise<Response>): void;
  };
  export const screen: { getPrimaryDisplay(): { workAreaSize: { width: number; height: number } } };
  export const session: {
    readonly defaultSession: {
      webRequest: { onBeforeRequest(f: (d: { url: string }, done: (r: { cancel: boolean }) => void) => void): void };
      setSpellCheckerEnabled(on: boolean): void;
      setPermissionRequestHandler(f: (wc: unknown, permission: string, done: (ok: boolean) => void) => void): void;
    };
  };
}
