// M14e, part of npm run e2e: the music in the real game. Each place plays its song (and it is
// heard: an analyser on the way out), the fight layer comes in with the enemies and goes with them,
// the boss's death brings silence, the jingle and the floor's song again, and making a song does
// not hold the game up. On its own: node tools/e2e-musica.ts
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, requirePackage } from './lib/deps.ts';
import { serve } from './lib/serve.ts';

/** What this needs of Playwright's page. */
interface Page {
  goto(url: string): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, opts?: { timeout: number; polling?: number }): Promise<unknown>;
  evaluate<T>(fn: string): Promise<T>;
  keyboard: { press(k: string): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

const W = 'window.__GE__.scene.world';
const S = 'window.__GE__.scene.sound2';

export async function music(page: Page, url: string): Promise<void> {
  const until = (cond: string, why: string, timeout = 9000): Promise<unknown> =>
    page.waitForFunction(cond, undefined, { timeout, polling: 16 }).catch(async () => {
      const now = await page.evaluate<string[]>(`(() => { const s = ${S}; return [s.playing && s.playing.name, s.wanted, [...s.songs.keys()].join(), s.ctx && s.ctx.state]; })()`);
      throw new Error(`${why} (suena, pedida, hechas y contexto: ${now.join(' · ')})`);
    });
  const on = async (query: string): Promise<void> => {
    await page.goto(`${url}?semilla=e2e-musica&${query}`);
    await until('window.__GE__ && window.__GE__.state().ready', 'No arranca', 20000);
    await page.evaluate(`(() => { ${W}.noDamage = true; })()`);
    // The first key lets the sound out.
    await page.keyboard.press('Shift');
  };
  /** The song that is on, and that something comes out of it. */
  const hears = async (song: string): Promise<void> => {
    await until(`${S}.playing && ${S}.playing.name === '${song}'`, `No suena «${song}»`, 15000);
    const level = await page.evaluate<number>(`(async () => {
      const s = ${S}; const a = s.ctx.createAnalyser(); a.fftSize = 2048; s.musicGain.connect(a);
      const d = new Float32Array(a.fftSize); let top = 0;
      for (let i = 0; i < 25; i++) { await new Promise((r) => setTimeout(r, 40)); a.getFloatTimeDomainData(d); for (const x of d) top = Math.max(top, Math.abs(x)); }
      return top;
    })()`);
    if (level < 0.03 || level > 1) throw new Error(`«${song}» sale a ${level.toFixed(3)}`);
  };
  const floors = ['planta', 'informatica', 'jugueteria', 'oficinas', 'atencion', 'taller'];
  for (let i = 0; i < floors.length; i++) {
    await on(`sala=sala-pruebas&planta=${i + 1}`);
    await hears(floors[i]!);
  }
  // With enemies, the second layer; without them, it goes away little by little.
  await on('sala=taller-expres&planta=2');
  await until(`${S}.playing && ${S}.playing.fight.gain.value > 0.95`, 'Con enemigos no entra la capa de pelea', 15000);
  const since = await page.evaluate<number>(`${S}.playing.since`);
  await page.evaluate(`(() => { ${W}.enemies = []; })()`);
  await until(`${S}.playing.fight.gain.value < 0.05`, 'Sin enemigos no se calma');
  if (since !== (await page.evaluate<number>(`${S}.playing.since`))) throw new Error('La canción ha vuelto a empezar al calmarse');
  // The boss: its song, angrier at half its life, and what comes after.
  await on('sala=jefe&planta=1');
  await hears('jefa');
  await until(`!${W}.intro`, 'La presentación no acaba', 20000);
  const BOSS = `${W}.enemies.find((e) => e.def.boss)`;
  await page.evaluate(`(() => { const b = ${BOSS}; b.damageTaken = b.def.hp * 0.6; })()`);
  await until(`${S}.playing && ${S}.playing.fight.gain.value > 0.95`, 'El jefe se enfada y la música no');
  await until(`${S}.songs.has('superada')`, 'La sintonía no se prepara', 15000);
  await page.evaluate(`(() => { const b = ${BOSS}; b.damageTaken = b.def.hp + 1; })()`);
  await until(`!${S}.playing`, 'La música no calla al caer el jefe');
  await until(`${S}.jingleUntil > ${S}.ctx.currentTime`, 'No suena la sintonía de planta superada', 15000);
  await hears('planta');
  console.log('Música: cada planta con la suya, la pelea se nota, el jefe calla y vuelve la de la planta.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  execSync('node tools/build.ts', { cwd: ROOT, stdio: 'inherit' });
  type Launched = { newPage(o: object): Promise<Page>; close(): Promise<void> };
  const { chromium } = requirePackage<{ chromium: { launch(o: object): Promise<Launched> } }>('playwright', 'Instálalo con «npm install -g playwright».');
  const { server, url } = await serve(join(ROOT, 'dist'));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    await music(await browser.newPage({ viewport: { width: 960, height: 540 } }), url);
  } finally {
    await browser.close();
    server.close();
  }
}
