// The player's shadow, an opponent that needs nobody else: it solves the scramble by CFOP with the lessons' formulas,
// at about the player's own average and with the player's own rhythm. No page or network needed.
import { PLACES, SOLVED, move, placeIndex } from './cube-model.js';
import { addTurn, flip } from './race.js?v=6';
import { CASES } from './cases.js';
import { f2l, oll, pll } from './review.js?v=4';
import { FORMULAS } from './formulas.js?v=1';

const Y = { F: 'R', R: 'B', B: 'L', L: 'F', U: 'U', D: 'D' }, AUF = ['', 'U', 'U2', "U'"], TURNS = [...'UDLRFB'].flatMap(f => [f, f + '2', f + "'"]);
/** A formula meant for the front right, k quarter turns further round */
const around = (f, k) => f.split(' ').map(m => { let a = m[0]; for (let i = 0; i < k; i++) a = Y[a]; return a + m.slice(1); });
const run = (l, ms) => ms.reduce(move, l);

/* The cross: every place the four white edges can be, and how far each is from done. Made once */
const DOWN = PLACES.flatMap((s, i) => s.face === 'D' && s.p.filter(v => !v).length === 1 ? [i] : []);
const EDGE = PLACES.flatMap((s, i) => s.p.filter(v => !v).length === 1 ? [i] : []), at = Object.fromEntries(EDGE.map((p, i) => [p, i]));
const STEP = TURNS.map(m => { const l = move(SOLVED, m), to = []; l.forEach((home, place) => { if (home in at) to[at[home]] = at[place]; }); return to; });
let far = null;
export function prepare() {
  if (far) return; far = new Int8Array(24 ** 4).fill(-1);
  const start = DOWN.reduce((a, p) => a * 24 + at[p], 0); let ring = [start]; far[start] = 0;
  for (let d = 1; ring.length; d++) { const next = []; for (const s of ring) { const a = s / 13824 | 0, b = (s / 576 | 0) % 24, c = (s / 24 | 0) % 24, e = s % 24; for (const t of STEP) { const n = ((t[a] * 24 + t[b]) * 24 + t[c]) * 24 + t[e]; if (far[n] < 0) { far[n] = d; next.push(n); } } } ring = next; }
}
function cross(l, random) {
  prepare(); const out = []; let s = DOWN.reduce((a, home) => a * 24 + at[l.indexOf(home)], 0);
  while (far[s]) { const e = [s / 13824 | 0, (s / 576 | 0) % 24, (s / 24 | 0) % 24, s % 24], good = STEP.flatMap((t, i) => { const n = e.reduce((a, x) => a * 24 + t[x], 0); return far[n] === far[s] - 1 ? [[i, n]] : []; }), [i, n] = good[random() * good.length | 0]; out.push(TURNS[i]); s = n; }
  return out;
}

const SLOT = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => PLACES.flatMap(({ p }, i) => p[1] < 1 && p[0] === x && p[2] === z ? [i] : []));
const right = (l, places) => places.every(i => PLACES[l[i]].face === PLACES[i].face), TOP = PLACES.flatMap((s, i) => s.face === 'U' ? [i] : []);
/** scramble: as shown -> [{ name, case, turns }], turns in the page's faces as review.js has them. Null if it can't, which no test has seen */
export function solve(scramble, random = Math.random) {
  let l = scramble.trim().split(/\s+/).map(flip).reduce(move, SOLVED); const parts = [];
  const add = (name, found, turns) => { l = run(l, turns); parts.push({ name, case: found, turns: turns.filter(Boolean).reduce(addTurn, []) }); };
  add('Cross', null, cross(l, random));
  // Each time the pair with the shortest formula, as people do when they look for an easy one
  for (let pair = 1; pair <= 4; pair++) {
    const open = SLOT.flatMap((s, k) => right(l, s) ? [] : [k]); if (!open.length) break;
    let best = null, tried = [[]];
    const kick = open.flatMap(k => AUF.map(u => [...(u ? [u] : []), ...around("R U R'", k)]));
    for (let depth = 0; !best && depth < 4; depth++, tried = best ? [] : tried.flatMap(b => kick.map(x => [...b, ...x]))) for (const before of tried) {
      const here = run(l, before);
      for (const k of open) { const name = CASES.F2L[f2l(here, k)]; if (!name) continue;
        for (const u of AUF) { const ms = [...before, ...(u ? [u] : []), ...around(FORMULAS.F2L[name], k)]; if (best && ms.length >= best.ms.length) continue;
          const after = run(l, ms); if (right(after, SLOT[k]) && right(after, DOWN) && SLOT.every((s, j) => open.includes(j) || right(after, s))) best = { ms, name }; } }
    } // deeper only when the pieces of every open pair are stuck in each other's slots
    if (!best) return null; add(`F2L: cặp ${pair}`, best.name, best.ms);
  }
  // The last layer: the right case, from whichever side and after whichever turn of the top layer it works
  const last = (name, look, done) => {
    if (done(l)) return true;
    const found = look(l), formula = FORMULAS[name][found]; if (!formula) return false;
    for (const k of [0, 1, 2, 3]) for (const u of AUF) { const ms = [...(u ? [u] : []), ...around(formula, k)]; if (done(run(l, ms))) { add(name, found, ms); return true; } }
    return false;
  };
  if (!last('OLL', x => CASES.OLL[oll(x)], x => right(x, TOP))) return null;
  const end = x => AUF.find(u => right(u ? move(x, u) : x, SOLVED));
  if (end(l) === undefined && !last('PLL', x => CASES.PLL[pll(x)], x => end(x) !== undefined)) return null;
  const u = end(l); if (u) { if (parts.at(-1).name === 'PLL') { parts.at(-1).turns = [...parts.at(-1).turns, u].reduce(addTurn, []); l = move(l, u); } else add('Nước cuối', null, [u]); }
  return right(l, SOLVED) ? parts : null;
}

/** The usual share of a solve for Cross, F2L, OLL and PLL, until the player's own is known */
export const USUAL = [.14, .5, .16, .2];
/** solves: what each part took, four numbers each (progress.js), newest last -> the player's own shares, or the usual ones when there are too few */
export function rhythm(solves) {
  const known = solves.filter(p => p.every(ms => ms != null)).slice(-50); if (known.length < 10) return USUAL;
  const sums = USUAL.map((_, k) => known.reduce((a, p) => a + p[k], 0)), all = sums.reduce((a, b) => a + b, 0); return sums.map(s => s / all);
}
/** times: oldest first -> { n: how many count, at most 12, mean, spread }, without the fastest and the slowest from five on. Null when there are none */
export function form(times) {
  const l = times.slice(-12).map(t => t.ms).sort((a, b) => a - b), some = l.length >= 5 ? l.slice(1, -1) : l; if (!l.length) return null;
  const mean = some.reduce((a, b) => a + b, 0) / some.length; return { n: l.length, mean, spread: Math.sqrt(some.reduce((a, b) => a + (b - mean) ** 2, 0) / some.length) };
}
/** parts: from solve() -> [[milliseconds since the start, turn]]. It ends near the mean: a little earlier or later each time, more so when the player's times differ more */
export function pace(parts, { mean, spread }, share = USUAL, random = Math.random) {
  const bell = (random() + random() + random() + random() - 2) / .577, end = mean + bell * Math.min(Math.max(spread, mean * .03), mean * .08) * .7;
  const group = p => p.name === 'Cross' ? 0 : p.name.startsWith('F2L') ? 1 : p.name === 'OLL' ? 2 : 3, size = [0, 0, 0, 0];
  for (const p of parts) size[group(p)] += p.turns.length + 4; // a part is a look at the case, worth some turns, and its turns
  const gaps = parts.flatMap((p, i) => {
    const all = Math.max(.01, share[group(p)]) * (p.turns.length + 4) / size[group(p)], think = i ? .35 : 0, weight = p.turns.map(() => .7 + .6 * random()), sum = weight.reduce((a, b) => a + b, 0);
    return p.turns.map((m, k) => [all * (1 - think) * weight[k] / sum + (k ? 0 : all * think), m]);
  });
  const whole = gaps.slice(1).reduce((a, g) => a + g[0], 0); let t = 0; // the clock starts with the first turn
  return gaps.map(([g, m], i) => [Math.round(i ? t += g / whole * end : 0), m]);
}
