// Solve times: the spacebar timer for any cube, and each account's list of times, kept in this browser until the account has them too.

/** Press and release start it, the next press stops it. With time to look, the first press and release start that countdown,
    the second the clock; when the time to look runs out, the clock starts by itself. Times are milliseconds from any steady clock */
export class Stopwatch {
  /** idle, holding (pressed, not yet released), looking, running or stopped */
  stage = 'idle'; time = 0;
  /** true once the time to look has begun */
  looked = false;
  #since = 0; #lookSince = 0; #late = false; #look;
  constructor(look = 0) { this.#look = look; }
  press(now) {
    this.tick(now);
    if (this.stage === 'idle' || this.stage === 'looking') this.stage = 'holding';
    else if (this.stage === 'running') {
      if (this.#late && now - this.#since < 1000) return; // meant to start the clock, which had just started by itself
      this.time = now - this.#since; this.stage = 'stopped';
    }
  }
  release(now) {
    this.tick(now);
    if (this.stage !== 'holding') return;
    if (this.#look && !this.looked) { this.looked = true; this.#lookSince = now; this.stage = 'looking'; }
    else { this.#since = now; this.stage = 'running'; }
  }
  /** the press ended some other way, for example the window lost focus */
  letGo() { if (this.stage === 'holding') this.stage = this.looked ? 'looking' : 'idle'; }
  /** starts the clock when the time to look is over, exactly at its end however late this is called */
  tick(now) {
    if (!this.looked || !['looking', 'holding'].includes(this.stage) || now - this.#lookSince < this.#look) return;
    this.#since = this.#lookSince + this.#look; this.#late = true; this.stage = 'running';
  }
  /** milliseconds left to look */
  left(now) { return this.#look - (now - this.#lookSince); }
  clock(now) { return this.stage === 'running' ? now - this.#since : this.time; }
}

/** best: the shortest time. five: average of the last five without the best and the worst, as in competitions; null when there are fewer */
export function summary(times) {
  const last = times.slice(-5).map(t => t.ms).sort((a, b) => a - b);
  return { best: times.length ? times.reduce((a, t) => Math.min(a, t.ms), Infinity) : null, five: last.length === 5 ? (last[1] + last[2] + last[3]) / 3 : null };
}

const OLD = 'rubik3-times'; // from before there were accounts
const SCRAMBLE = /^[UDLRFB]['2]?( [UDLRFB]['2]?)+$/;
const get = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const put = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };
/** A time as the access rules want it, or null when it is damaged */
function tidy(t) {
  const ms = Math.max(1, Math.floor(t?.ms)), at = Math.floor(t?.at);
  if (!(t?.ms > 0 && ms < 86400000 && at >= 1e12 && at < 1e13)) return null;
  return { ms, at, ...(typeof t.scramble === 'string' && t.scramble.length < 100 && SCRAMBLE.test(t.scramble) && { scramble: t.scramble }), ...(['key', 'cube', 'room'].includes(t.by) && { by: t.by }) };
}
const sorted = list => list.sort((a, b) => a.at - b.at);
/** The account's times as the database holds them, { AT: { ms, scramble, by } } -> list */
export const readTimes = all => Object.entries(all ?? {}).map(([at, t]) => tidy({ ...t, at: +at })).filter(Boolean);

/** One account's times in this browser: [{ ms, at, scramble, by }], oldest first. at: when it was solved, also used as its id.
    by: key (spacebar), cube (smart cube) or room (online race). fresh: 1 until the account has it */
export class Times {
  #key; #gone; #memory = null; // memory: used when the browser refuses to keep anything
  constructor(uid) { this.#key = `${OLD}-${uid}`; this.#gone = `rubik3-gone-${uid}`; }
  #read() { const m = this.#memory, list = m ? m.list : get(this.#key), gone = m ? m.gone : get(this.#gone); return { list: Array.isArray(list) ? list.filter(t => t?.ms > 0 && t.at > 0) : [], gone: Array.isArray(gone) ? gone : [] }; }
  #write(list, gone) { sorted(list); this.#memory = null; if (!put(this.#key, list) || !put(this.#gone, gone)) this.#memory = { list, gone }; }
  list() { return this.#read().list; }
  add(...more) {
    const { list, gone } = this.#read(), have = new Set(list.map(t => t.at));
    for (const t of more.map(tidy)) if (t && !have.has(t.at)) { have.add(t.at); list.push({ ...t, fresh: 1 }); }
    this.#write(list, gone.filter(at => !have.has(at)));
  }
  remove(at) { const { list, gone } = this.#read(); this.#write(list.filter(t => t.at !== at), [...new Set([...gone, at])]); }
  /** What the account doesn't know yet: times added here, and the ids of times removed here */
  unsent() { const { list, gone } = this.#read(); return { added: list.filter(t => t.fresh), removed: gone }; }
  /** The account now has these */
  sent(added, removed) {
    const { list, gone } = this.#read();
    this.#write(list.map(({ fresh, ...t }) => fresh && !added.includes(t.at) ? { ...t, fresh } : t), gone.filter(at => !removed.includes(at)));
  }
  /** Takes over the account's times. Only what it doesn't know yet stays as it is here */
  merge(remote) {
    const { list, gone } = this.#read(), fresh = list.filter(t => t.fresh), skip = new Set([...gone, ...fresh.map(t => t.at)]);
    this.#write([...remote.filter(t => !skip.has(t.at)), ...fresh], gone);
  }
  clear() { this.#memory = null; for (const k of [this.#key, this.#gone]) try { localStorage.removeItem(k); } catch {} }
}
/** Times kept in this browser before there were accounts */
export const oldTimes = () => { const l = get(OLD); return Array.isArray(l) ? l.map(tidy).filter(Boolean) : []; };
export const dropOldTimes = () => { try { localStorage.removeItem(OLD); } catch {} };
