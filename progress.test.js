import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, partTimes, ticks } from './progress.js';
import { Times, averageOf5 } from './times.js';

const p = (name, ms) => ({ name, ms });
test('a review becomes four times that add up to the whole solve', () => {
  const f2l = [1, 2, 3, 4].map(k => p(`F2L: cặp ${k}`, k * 1000));
  assert.deepEqual(partTimes([p('Cross', 5000), ...f2l, p('OLL', 3000), p('PLL', 4000)]), [5000, 10000, 3000, 4000]);
  assert.deepEqual(partTimes([p('Cross', 5000), ...f2l, p('OLL', 3000), p('PLL', 0), p('Nước cuối', 300)]), [5000, 10000, 3000, 300]);
  assert.deepEqual(partTimes([p('Cross', 5000), ...f2l, p('Lớp cuối', 40000)]), [5000, 10000, null, null]);
});
test('the newer half against the older half', () => {
  const s = (...parts) => ({ ms: parts.reduce((a, b) => a + b, 0), parts });
  assert.equal(compare(Array(9).fill(s(1, 2, 3, 4))), null);
  const c = compare([...Array(5).fill(s(10, 40, 20, 20)), ...Array(6).fill(s(10, 30, 25, 15))]);
  assert.deepEqual([c.older, c.newer, c.slowest], [5, 6, { name: 'F2L', share: 30 / 80 }]);
  assert.deepEqual(c.rows.map(r => [r.name, r.now, r.before]), [['Cross', 10, 10], ['F2L', 30, 40], ['OLL', 25, 20], ['PLL', 15, 20]]);
});
test('solves without OLL and PLL count for Cross and F2L only', () => {
  const basic = { ms: 100, parts: [20, 50, null, null] }, full = { ms: 60, parts: [10, 30, 10, 10] };
  assert.deepEqual(compare(Array(10).fill(basic)).rows.map(r => r.now), [20, 50, null, null]);
  assert.equal(compare(Array(10).fill(basic)).slowest.share, .5);
  assert.deepEqual(compare([...Array(5).fill(basic), basic, ...Array(4).fill(full)]).rows.map(r => [r.now, r.before]), [[12, 20], [34, 50], [10, null], [10, null]]);
});
test('the side of the chart has a few round numbers around all times', () => {
  assert.deepEqual(ticks(52.7, 84), [50, 60, 70, 80, 90]);
  for (const [a, b] of [[.4, .5], [9.9, 10.1], [30, 30], [12, 3000], [55, 86000]]) {
    const t = ticks(a, b); assert.ok(t[0] <= a && t.at(-1) >= b && t.length >= 2 && t.length <= 7, `${a} ${b}: ${t}`);
  }
});
test('average of five; the kept parts go away with the account', () => {
  assert.equal(averageOf5([1, 2, 3, 4].map(ms => ({ ms }))), null);
  assert.equal(averageOf5([9, 1, 5, 4, 3].map(ms => ({ ms }))), 4);
  const m = new Map(); globalThis.localStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
  const t = new Times('me'); assert.deepEqual(t.parts(), {});
  t.keepParts({ 1: [1, 2, 3, 4] }); assert.deepEqual(new Times('me').parts(), { 1: [1, 2, 3, 4] }); assert.deepEqual(new Times('you').parts(), {});
  t.clear(); assert.deepEqual(t.parts(), {});
});
