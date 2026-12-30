// The rules of a timed solve, without any page or network: it is given the cube's layouts and the time, and says what comes next.
import { SOLVED, equal, move } from './cube-model.js';

export const COUNTDOWN = 3000, INSPECTION = 15000;

// Scrambles hold the cube as in competitions (white up, green front, red right); the app's layouts have yellow up
const TO_PAGE = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'F', B: 'B' };
/** One turn from the competition hold to the app's hold, or back */
export const flip = m => TO_PAGE[m[0]] + m.slice(1);
const OPPOSITE = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' }, SUFFIX = ['', '', '2', "'"];
const quarters = m => m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1;
const undo = turns => turns.map(m => m[0] + SUFFIX[4 - quarters(m)]).reverse();

/** Adds a turn to a list and joins turns of the same face: R, R -> R2, and R, L, R' -> L */
export function addTurn(turns, m) {
  const last = turns.length - 1, i = turns[last]?.[0] === m[0] ? last : turns[last]?.[0] === OPPOSITE[m[0]] && turns[last - 1]?.[0] === m[0] ? last - 1 : -1;
  if (i < 0) return [...turns, m];
  const q = (quarters(turns[i]) + quarters(m)) % 4;
  return q ? turns.with(i, m[0] + SUFFIX[q]) : turns.toSpliced(i, 1);
}

const EVERY = [...'UDLRFB'].flatMap(f => SUFFIX.slice(1).map(s => f + s));

/** Compares the cube with a scramble that starts from the solved cube. All turns are in the app's hold. */
export class ScrambleGuide {
  /** how many turns are done; half: one quarter of a double turn is done; fix: turns that put a mistake right, null if unknown */
  done = 0; half = false; fix = [];
  #after = [SOLVED]; #extra = [];
  constructor(turns) { this.turns = turns; for (const m of turns) this.#after.push(move(this.#after.at(-1), m)); }
  get complete() { return this.done === this.turns.length && !this.fix?.length && !this.half; }
  update(layout, moves) {
    this.half = false;
    const at = this.#after.findLastIndex(l => equal(l, layout));
    if (at >= 0) { this.done = at; this.#extra = []; this.fix = []; return; }
    this.#extra = moves.reduce(addTurn, this.#extra);
    // After missed turns the list no longer explains the cube, so look for a short way back
    if (!equal(this.#extra.reduce(move, this.#after[this.done]), layout)) this.#search(layout);
    const next = this.turns[this.done], extra = this.#extra;
    this.half = !!extra && extra.length === 1 && next?.[1] === '2' && extra[0][0] === next[0];
    this.fix = this.half ? [] : extra && undo(extra);
    this.#extra ??= [];
  }
  #search(layout) {
    this.#extra = null;
    for (const depth of [1, 2]) for (let k = this.turns.length; k >= 0; k--) for (const a of EVERY) {
      const one = move(this.#after[k], a);
      if (depth === 1) { if (equal(one, layout)) { this.done = k; this.#extra = [a]; return; } continue; }
      for (const b of EVERY) if (b[0] !== a[0] && equal(move(one, b), layout)) { this.done = k; this.#extra = [a, b]; return; }
    }
  }
}

/** One player's solve. `stage` goes through:
    unsolved    the cube must be solved before it can be scrambled
    scrambling  follow `guide`
    ready       the cube matches the scramble: waiting for ready()
    countdown   3 seconds, hands off. Only in a room, where both players must start together
    inspecting  up to 15 seconds to look; the first turn starts the clock. Alone it can be without a limit
    solving     the clock runs
    finished    `time` in milliseconds, or null after giveUp()
    Times are milliseconds from any steady clock. */
export class Race {
  stage = 'unsolved'; guide = null; time = null;
  /** a turn during the countdown sent the player back; true until the cube matches the scramble again */
  early = false;
  /** the solve itself: [milliseconds since the start, turn] */
  turns = [];
  /** when the current stage started */
  since = 0;
  /** milliseconds to look */
  limit = INSPECTION;
  #layout;
  /** scramble: turns in the competition hold, "R U2 F' ..." */
  constructor(scramble, layout) {
    this.scramble = scramble.trim().split(/\s+/); this.guide = new ScrambleGuide(this.scramble.map(flip));
    this.cube(layout, [], 0);
  }
  #go(stage, now) { this.stage = stage; this.since = now; }
  /** The cube now has this layout, after these turns (none when the turns were missed) */
  cube(layout, moves, now) {
    const same = this.#layout && equal(layout, this.#layout);
    if (same && !moves.length) return;
    this.#layout = layout;
    if (this.stage === 'finished') return;
    this.tick(now);
    if (this.stage === 'unsolved') { if (equal(layout, SOLVED)) this.#go('scrambling', now); return; }
    if (['scrambling', 'ready', 'countdown'].includes(this.stage)) {
      this.early ||= this.stage === 'countdown';
      this.guide.update(layout, moves);
      if (this.guide.complete) this.early = false;
      this.#go(this.guide.complete ? 'ready' : 'scrambling', now);
      return;
    }
    if (this.stage === 'inspecting') this.#go('solving', now);
    for (const m of moves) this.turns.push([now - this.since, m]);
    if (equal(layout, SOLVED)) { this.time = now - this.since; this.#go('finished', now); }
  }
  /** Alone: the time to look begins at once. Without a limit the clock just waits for the first turn */
  ready(now, limit = true) { if (this.stage === 'ready') { this.early = false; this.limit = limit ? INSPECTION : Infinity; this.#go('inspecting', now); } }
  /** In a room: the shared countdown began at this time, which may be a moment ago */
  begin(at) { if (this.stage === 'ready') { this.early = false; this.limit = INSPECTION; this.#go('countdown', at); } }
  /** In a room: the other player turned during the countdown, so the start doesn't count. Returns to where the cube is */
  recall(now) {
    if (!['countdown', 'inspecting', 'solving'].includes(this.stage)) return;
    this.guide.update(this.#layout, this.turns.map(t => t[1])); this.turns = [];
    this.#go(this.guide.complete ? 'ready' : 'scrambling', now);
  }
  /** In a room: this game is already over for this player, for example after the page was loaded again */
  end(time, now) { this.time = time; this.#go('finished', now); }
  giveUp(now) { if (['inspecting', 'solving'].includes(this.stage)) { this.time = null; this.#go('finished', now); } }
  /** Moves on when a stage has run out of time. Each stage starts exactly where the last one ended, however late this is called */
  tick(now) {
    if (this.stage === 'countdown' && now - this.since >= COUNTDOWN) this.#go('inspecting', this.since + COUNTDOWN);
    if (this.stage === 'inspecting' && now - this.since >= this.limit) this.#go('solving', this.since + this.limit);
  }
  /** Milliseconds left to wait or look, or milliseconds solved so far */
  clock(now) {
    const t = now - this.since;
    return { countdown: COUNTDOWN - t, inspecting: this.limit - t, solving: t, finished: this.time }[this.stage] ?? 0;
  }
}

/** 83456.7 -> "1:23.456". Cut off, not rounded, as in competitions */
export function clockText(ms) {
  const s = Math.floor(ms / 1000), part = String(Math.floor(ms % 1000)).padStart(3, '0'), m = Math.floor(s / 60);
  return (m ? m + ':' + String(s % 60).padStart(2, '0') : s) + '.' + part;
}
