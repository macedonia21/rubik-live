import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMULAS } from './formulas.js';
import { flip } from './race.js';
import { review } from './review.js';
import { lessonFormulas } from './review-cases.mjs';
import { USUAL, form, pace, rhythm, solve } from './shadow.js';

let seed = 5; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const scramble = () => { const out = []; let last = ''; while (out.length < 25) { const f = 'UDLRFB'[random() * 6 | 0]; if (f !== last) out.push(f + ['', '2', "'"][random() * 3 | 0]); last = f; } return out.join(' '); };
test('the formulas are the ones in the lessons', () => assert.deepEqual(FORMULAS, lessonFormulas()));
test('solves every scramble by CFOP, and the review sees the same cases', () => {
  for (let i = 0; i < 300; i++) {
    const s = scramble(), parts = solve(s, random); assert.ok(parts, s);
    const turns = pace(parts, { mean: 40000, spread: 2000 }, USUAL, random), r = review(s, turns, 'D'); assert.ok(r, s);
    const cases = l => l.filter(p => /^(OLL|PLL)$/.test(p.name) && p.turns.length).map(p => p.case); assert.deepEqual(cases(r.parts), cases(parts), s);
    assert.ok(turns.length < 100 && parts.every(p => p.turns.every(m => /^[UDLRFB]['2]?$/.test(flip(m)))));
    assert.ok(turns.every(([t], k) => !k ? t === 0 : t >= turns[k - 1][0]));
  }
});
test('a cube that is almost solved', () => { for (const s of ['R U', "U U2", 'R2 L2']) assert.ok(solve(s, random), s); });
test('ends near the average, not always at the same time', () => {
  const s = scramble(), ends = Array.from({ length: 300 }, () => pace(solve(s, random), { mean: 60000, spread: 5000 }, USUAL, random).at(-1)[0]), mean = ends.reduce((a, b) => a + b) / 300;
  assert.ok(Math.abs(mean - 60000) < 1000, mean); assert.ok(ends.every(e => e > 45000 && e < 75000)); assert.ok(new Set(ends).size > 250);
});
test('the average of the last 12; fewer for new players', () => {
  const t = (...l) => l.map(s => ({ ms: s * 1000 }));
  assert.equal(form([]), null); assert.deepEqual(form(t(30)), { n: 1, mean: 30000, spread: 0 }); assert.equal(form(t(30, 40)).mean, 35000);
  assert.equal(form(t(10, 30, 40, 50, 900)).mean, 40000);
  const f = form(t(500, 500, 1, ...Array(10).fill(20), 99)); assert.deepEqual([f.n, f.mean], [12, 20000]);
});
test("the player's own rhythm once ten solves show it", () => {
  assert.equal(rhythm(Array(9).fill([1, 1, 1, 1])), USUAL); assert.equal(rhythm(Array(20).fill([1, 1, null, null])), USUAL);
  const own = rhythm(Array(10).fill([10, 20, 30, 40])); assert.deepEqual(own, [.1, .2, .3, .4]);
  const s = scramble(), r = review(s, pace(solve(s, random), { mean: 100000, spread: 0 }, own, random), 'D'), ms = n => r.parts.filter(p => p.name.startsWith(n)).reduce((a, p) => a + p.ms, 0);
  assert.ok(ms('F2L') < ms('PLL') + ms('OLL'), 'slow last layer');
});
