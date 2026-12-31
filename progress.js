// What the progress chart shows, worked out from the saved times and turns.

export const PARTS = ['Cross', 'F2L', 'OLL', 'PLL'];
/** Fewer solves with parts than this say too little */
export const ENOUGH = 10;

/** One solve's review (review.js) -> milliseconds for each of PARTS. OLL and PLL are null when the last layer was one part, as in the beginner steps.
    A skipped part took no time; the last turn of the top layer belongs to PLL */
export function partTimes(parts) {
  const sum = f => parts.filter(p => f(p.name)).reduce((a, p) => a + p.ms, 0), whole = parts.some(p => p.name === 'Lớp cuối');
  return [sum(n => n === 'Cross'), sum(n => n.startsWith('F2L')), whole ? null : sum(n => n === 'OLL'), whole ? null : sum(n => n === 'PLL' || n === 'Nước cuối')];
}

const mean = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
/** solves: [{ ms, parts }], oldest first -> the newer half against the older one: { older, newer: how many solves,
    rows: [{ name, now, before }] in milliseconds, null when unknown, slowest: { name, share } }, or null when there are too few */
export function compare(solves) {
  if (solves.length < ENOUGH) return null;
  const half = solves.length >> 1, old = solves.slice(0, half), recent = solves.slice(half);
  const known = (list, k) => list.filter(s => s.parts[k] != null), at = (list, k) => mean(known(list, k).map(s => s.parts[k]));
  const rows = PARTS.map((name, k) => ({ name, now: at(recent, k), before: at(old, k) }));
  const k = rows.reduce((a, r, i) => (r.now ?? -1) > (rows[a].now ?? -1) ? i : a, 0);
  return { older: old.length, newer: recent.length, rows, slowest: { name: PARTS[k], share: rows[k].now / mean(known(recent, k).map(s => s.ms)) } };
}

const STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 1200, 3600, 7200, 21600];
/** Round numbers of seconds for the side of the chart, from just under the fastest to just over the slowest */
export function ticks(low, high) {
  for (const step of STEPS) {
    const from = Math.floor(low / step) * step, to = Math.max(from + step, Math.ceil(high / step) * step);
    if ((to - from) / step <= 5 || step === STEPS.at(-1)) return Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  }
}
