// The player's record (src/sim/profile.ts), kept in the browser between games. If storage is
// missing or fails, the game goes on with an empty record that lasts until the page is closed.
import { parseCheckpoint, type Checkpoint } from '../sim/checkpoint.ts';
import type { DailyResult } from '../sim/daily.ts';
import { emptyProfile, parseProfile, recordDailyRun, recordEnding, recordFloor, recordRun, seenAchievements, type FloorResult, type Profile, type RunResult } from '../sim/profile.ts';

const KEY = 'garantia-expirada/perfil';
let current: Profile | null = null;

export function profile(): Profile {
  if (!current) {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch {
      raw = null;
    }
    current = raw ? parseProfile(raw) : emptyProfile();
  }
  return current;
}

/** Adds a finished run to the record and saves it. */
export function saveRun(r: RunResult): Profile {
  current = recordRun(profile(), r);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

/** Adds a floor cleared mid-run to the record and saves it. */
export function saveFloor(f: FloorResult): Profile {
  current = recordFloor(profile(), f);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

/** Puts another character on display on the tablón (M13 (1)) and saves it. */
export function saveChosen(id: string): Profile {
  current = { ...profile(), chosen: id };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

/** The true ending was seen (M12 (5)): counts it, with the Trituradora and the workshop floor, and saves it. */
export function saveEnding(f?: FloorResult): Profile {
  current = recordEnding(profile(), f);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

/** One more attempt at the challenge of day `key` (M14 (r1)): keeps the best one, and saves it. */
export function saveDaily(key: string, r: DailyResult): Profile {
  current = recordDailyRun(profile(), key, r);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

/** The earned achievements have been seen on the glossary's «Méritos» tab (M14 (l2)), and saves it. */
export function saveSeenAchievements(): Profile {
  current = seenAchievements(profile());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
  return current;
}

const RUN_KEY = 'garantia-expirada/partida';
/** The run under way (M14d (c1)); undefined: not read yet. */
let run: Checkpoint | null | undefined;

/** The run that can be gone on with, at the entrance of the floor it was on, or null. */
export function savedRun(): Checkpoint | null {
  if (run === undefined) {
    try {
      run = parseCheckpoint(window.localStorage.getItem(RUN_KEY));
    } catch {
      run = null;
    }
  }
  return run;
}

/** Keeps the run as it stands at the entrance of a floor (over any other); null: it is over, nothing to keep. */
export function keepRun(c: Checkpoint | null): void {
  run = c;
  try {
    if (c) window.localStorage.setItem(RUN_KEY, JSON.stringify(c));
    else window.localStorage.removeItem(RUN_KEY);
  } catch {
    // Private mode or blocked storage: kept in memory only.
  }
}
