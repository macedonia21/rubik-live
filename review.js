// Splits a solve with a smart cube into Cross, F2L, OLL and PLL, and names the cases from the lessons. No page or network needed.
import { PLACES, SOLVED, move, placeIndex } from './cube-model.js';
import { addTurn, flip } from './race.js?v=6';
import { CASES } from './cases.js';

const spin = { x: ([x, y, z]) => [x, z, -y], y: ([x, y, z]) => [-z, y, x], z: ([x, y, z]) => [y, -x, z] }; // the whole cube, a quarter turn
const placesAfter = how => PLACES.map(({ p, n }) => { for (const a of how) { p = spin[a](p); n = spin[a](n); } return placeIndex(p, n); });
/** The same cube held another way: the face on each side takes that side's name */
const held = (layout, to) => { const l = []; layout.forEach((home, i) => { l[to[i]] = to[home]; }); return l; };
const aroundY = [0, 1, 2, 3].map(n => placesAfter('y'.repeat(n))), AUF = ['', 'U', 'U2', "U'"], turned = (l, m) => m ? move(l, m) : l;
// One way of holding the cube for each face at the bottom
const HOLDS = ['', 'xx', 'x', 'xxx', 'z', 'zzz'].map(how => { const to = placesAfter(how); return { to, down: PLACES[to.findIndex(i => PLACES[i].face === 'D' && PLACES[i].p.filter(v => !v).length === 2)].face }; });

const where = f => PLACES.flatMap((s, i) => f(s) ? [i] : []), edge = p => p.filter(v => !v).length === 1;
const DOWN_EDGES = where(({ p }) => p[1] === -1 && edge(p));
const LOW = where(({ p }) => p[1] < 1), TOP = where(({ p }) => p[1] === 1), TOP_FACE = where(({ face }) => face === 'U'), TOP_SIDES = TOP.filter(i => PLACES[i].face !== 'U');
const SLOTS = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => where(({ p }) => p[1] < 1 && p[0] === x && p[2] === z));
const right = (layout, places) => places.every(i => PLACES[layout[i]].face === PLACES[i].face);
const face = (layout, i) => PLACES[layout[i]].face, least = list => list.reduce((a, b) => a < b ? a : b);

/** What makes a case the same case, however the top layer and the whole cube are turned */
export const oll = l => least(aroundY.map(to => { const h = held(l, to); return TOP.map(i => face(h, i) === 'U' ? 1 : 0).join(''); }));
export const pll = l => least(aroundY.flatMap(to => AUF.map(u => { const h = turned(held(l, to), u); return TOP_SIDES.map(i => face(h, i)).join(''); })));
/** slot: 0 to 3, as in SLOTS */
export const f2l = (l, slot = 0) => {
  const to = aroundY.find(t => SLOTS[slot].every(i => SLOTS[0].includes(t[i]))), h = held(l, to);
  return least(AUF.map(u => { const t = turned(h, u); return SLOTS[0].map(home => String.fromCharCode(65 + t.indexOf(home))).join(''); }));
};

/** bottom: the face the solver starts from, when known; otherwise it is worked out.
    scramble: as shown, "R U2 ...". turns: [[milliseconds since the start, turn in the page's faces]].
    -> { bottom, start, parts: [{ name, case, skipped, ms, think, turns, layouts }] }, or null when the turns don't solve the scramble.
    think: the pause before the part's first turn. turns: quarter turns of one face joined. layouts: the cube before the part and after each turn */
export function review(scramble, turns, bottom) {
  const start = scramble.trim().split(/\s+/).map(flip).reduce(move, SOLVED), all = [start];
  for (const [, m] of turns) all.push(move(all.at(-1), m));
  if (!turns.length || !right(all.at(-1), PLACES.map((_, i) => i))) return null;
  const first = (from, f) => { for (let i = from; i < all.length; i++) if (f(i)) return i; return all.length - 1; };
  let best = null;
  for (const { to, down } of HOLDS) {
    if (bottom && down !== bottom) continue;
    const l = all.map(a => held(a, to)), cross = i => right(l[i], DOWN_EDGES), slots = i => SLOTS.flatMap((s, k) => right(l[i], s) ? [k] : []);
    const c = first(0, cross), two = first(c, i => right(l[i], LOW));
    if (!best || two < best.two || two === best.two && c < best.c) best = { down, l, cross, slots, c, two };
  }
  const { down, l, cross, slots, c, two } = best, parts = [], end = all.length - 1;
  const add = (name, from, to, found) => {
    const skipped = from === to, began = from ? turns[from - 1][0] : 0, own = turns.slice(from, to), steps = own.map(t => t[1]).reduce(addTurn, []), layouts = [all[from]];
    for (const m of steps) layouts.push(move(layouts.at(-1), m));
    parts.push({ name, case: !skipped && found || null, skipped, ms: to ? turns[to - 1][0] - began : 0, think: own.length ? own[0][0] - began : 0, turns: steps, layouts });
  };
  add('Cross', 0, c);
  let at = c, done = new Set(slots(c));
  for (let k = 0; k < done.size; k++) add(`F2L: cặp ${k + 1}`, c, c);
  while (at < two) {
    const next = first(at + 1, i => i >= two || cross(i) && slots(i).length > done.size), now = slots(next), fresh = now.filter(s => !done.has(s));
    fresh.forEach((s, k) => add(`F2L: cặp ${done.size + k + 1}`, k ? next : at, next, CASES.F2L[f2l(l[at], s)]));
    done = new Set(now); at = next;
  }
  const top = first(two, i => right(l[i], LOW) && right(l[i], TOP_FACE));
  const placed = pll(l[top]) === pll(SOLVED); // only the top layer may still need a turn
  // The beginner steps turn the last corners at the very end, so there is no moment between OLL and PLL. They are also much longer
  const byLuck = end - top > 34 && l.slice(top).some(x => right(x, LOW) && !right(x, TOP_FACE)); // the top face was done, and then undone again
  if (placed && top - two > 24 || byLuck || end - two > 70) add('Lớp cuối', two, end);
  else {
    add('OLL', two, top, CASES.OLL[oll(l[two])]);
    if (placed) { add('PLL', top, top); if (top < end) add('Nước cuối', top, end); } // the top layer only needed a turn
    else add('PLL', top, end, CASES.PLL[pll(l[top])]);
  }
  return { bottom: down, start, parts };
}

const TURNS = /^[0-9]{1,8}[UDLRFB]['2]?( [0-9]{1,8}[UDLRFB]['2]?)*$/;
/** The turns as they are saved: "0R 312U' ...", milliseconds since the turn before, in the hold of the scramble. Null when too long to save */
export function packTurns(turns) {
  let before = 0; const text = turns.map(([t, m]) => { const ms = Math.max(0, Math.round(t) - before); before += ms; return ms + flip(m); }).join(' ');
  return text.length < 8000 && TURNS.test(text) ? text : null;
}
export function unpackTurns(text) {
  let t = 0; return TURNS.test(text) ? text.split(' ').map(s => { const [, ms, m] = s.match(/^(\d+)(.+)$/); return [t += +ms, flip(m)]; }) : [];
}
