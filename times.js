// Solve times: the spacebar timer for any cube, and the list of times kept in this browser.

/** Press and release start it, the next press stops it. Times are milliseconds from any steady clock */
export class Stopwatch {
  /** idle, holding (pressed, not yet released), running or stopped */
  stage = 'idle'; time = 0; #since = 0;
  press(now) {
    if (this.stage === 'idle') this.stage = 'holding';
    else if (this.stage === 'running') { this.time = now - this.#since; this.stage = 'stopped'; }
  }
  release(now) { if (this.stage === 'holding') { this.#since = now; this.stage = 'running'; } }
  /** the press ended some other way, for example the window lost focus */
  letGo() { if (this.stage === 'holding') this.stage = 'idle'; }
  clock(now) { return this.stage === 'running' ? now - this.#since : this.time; }
}

/** best: the shortest time. five: average of the last five without the best and the worst, as in competitions; null when there are fewer */
export function summary(times) {
  const last = times.slice(-5).map(t => t.ms).sort((a, b) => a - b);
  return { best: times.length ? times.reduce((a, t) => Math.min(a, t.ms), Infinity) : null, five: last.length === 5 ? (last[1] + last[2] + last[3]) / 3 : null };
}

const KEY = 'rubik3-times';
/** -> [{ ms, at, scramble }], oldest first. at: when it was solved, also used as its id */
export function loadTimes() {
  try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(t => t?.ms > 0 && t.at > 0) : []; } catch { return []; }
}
const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
/** -> false when the browser refuses to keep it */
export const addTime = t => save([...loadTimes(), t]);
export const removeTime = at => save(loadTimes().filter(t => t.at !== at));
