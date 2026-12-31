import test from 'node:test';
import assert from 'node:assert/strict';
import { Stopwatch, Times, dropOldTimes, oldTimes, readTimes, summary } from './times.js';

test('the timer starts on release and stops on the next press', () => {
  const w = new Stopwatch();
  w.release(5); assert.equal(w.stage, 'idle');
  w.press(100); assert.equal(w.stage, 'holding'); assert.equal(w.clock(900), 0);
  w.press(500); w.release(1000); assert.equal(w.clock(3500), 2500);
  w.press(13340); assert.deepEqual([w.stage, w.time], ['stopped', 12340]);
  w.release(13400); w.press(14000); w.release(14100); assert.deepEqual([w.stage, w.clock(20000)], ['stopped', 12340]);
});
test('time to look first: the second release starts the clock', () => {
  const w = new Stopwatch(15000);
  w.press(0); w.release(100); assert.deepEqual([w.stage, w.left(5100)], ['looking', 10000]);
  w.press(6000); w.letGo(); assert.equal(w.stage, 'looking');
  w.press(7000); assert.equal(w.left(8100), 7000); w.release(9000); assert.equal(w.clock(9500), 500);
  w.press(9600); assert.deepEqual([w.stage, w.time], ['stopped', 600]);
});
test('when the time to look runs out the clock starts by itself, even while holding', () => {
  for (const held of [false, true]) {
    const w = new Stopwatch(15000); w.press(0); w.release(0); if (held) w.press(14000);
    w.tick(14999); assert.notEqual(w.stage, 'running');
    if (held) w.release(15400); else w.press(15400); // too late to start it, and too early to stop it
    assert.deepEqual([w.stage, w.clock(16000)], ['running', 1000]);
    w.press(20000); assert.deepEqual([w.stage, w.time], ['stopped', 5000]);
  }
});
test('a press that is broken off does not start the timer', () => {
  const w = new Stopwatch(); w.press(1); w.letGo(); w.release(2); assert.equal(w.stage, 'idle');
  w.press(3); w.release(4); w.letGo(); assert.equal(w.stage, 'running');
});
test('personal best and average of five', () => {
  const of = (...ms) => summary(ms.map(ms => ({ ms, by: 'cube' })));
  assert.deepEqual(of(), { best: null, five: null });
  assert.deepEqual(of(30, 20, 40, 25), { best: 20, five: null });
  assert.deepEqual(of(5, 30, 20, 40, 25, 90), { best: 5, five: (25 + 30 + 40) / 3 });
  // a record needs a connected cube, alone or online
  assert.equal(summary([{ ms: 5, by: 'key' }, { ms: 30, by: 'room' }, { ms: 20, by: 'cube' }, { ms: 7 }]).best, 20); assert.equal(summary([{ ms: 5, by: 'key' }]).best, null);
});

const T = 1767000000000, browser = () => { const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: k => { delete kept[k]; } }; return kept; };
const ats = l => l.map(t => t.at - T);
test('each account has its own list, and a time stays unsent until the account has it', () => {
  browser(); const a = new Times('A'), b = new Times('B');
  a.add({ ms: 20.9, at: T + 2, scramble: 'R U', by: 'key' }); a.add({ ms: 10, at: T + 1 }); assert.deepEqual([ats(a.list()), b.list()], [[1, 2], []]);
  assert.deepEqual(a.unsent().added[1], { ms: 20, at: T + 2, scramble: 'R U', by: 'key', fresh: 1 });
  a.sent([T + 1], []); assert.deepEqual(ats(a.unsent().added), [2]); assert.deepEqual(ats(new Times('A').list()), [1, 2]);
  a.clear(); assert.deepEqual(a.list(), []);
});
test('the account decides, except for what it does not know yet', () => {
  browser(); const a = new Times('A'); a.add({ ms: 1, at: T + 1 }, { ms: 2, at: T + 2 }, { ms: 3, at: T + 3 }); a.sent([T + 1, T + 2], []);
  a.merge([{ ms: 2, at: T + 2 }, { ms: 9, at: T + 9 }]); assert.deepEqual(ats(a.list()), [2, 3, 9]); // 1 was removed on another device, 3 is not sent yet
  a.remove(T + 9); a.merge([{ ms: 2, at: T + 2 }, { ms: 9, at: T + 9 }]); assert.deepEqual(ats(a.list()), [2, 3]); assert.deepEqual(a.unsent().removed, [T + 9]);
  a.sent([], [T + 9]); assert.deepEqual(a.unsent().removed, []);
});
test('old times move in once, also when moved twice', () => {
  const kept = browser(), a = new Times('A'); kept['rubik3-times'] = JSON.stringify([{ ms: 5.5, at: T }, { ms: 6, at: T + 1, scramble: '<b>' }, null, { ms: 'x', at: T }, { ms: 5, at: 3 }]);
  assert.deepEqual(oldTimes(), [{ ms: 5, at: T }, { ms: 6, at: T + 1 }]);
  a.add(...oldTimes()); a.sent([T], []); a.add(...oldTimes()); assert.deepEqual([ats(a.list()), ats(a.unsent().added)], [[0, 1], [1]]);
  dropOldTimes(); assert.deepEqual(oldTimes(), []);
});
test('damaged data is ignored, and a browser that keeps nothing still works until the page closes', () => {
  const kept = browser(), a = new Times('A'); kept['rubik3-times-A'] = '{'; assert.deepEqual(a.list(), []);
  assert.deepEqual(readTimes({ [T]: { ms: 7, by: 'key' }, x: { ms: 1 }, [T + 1]: 5 }), [{ ms: 7, at: T, by: 'key' }]); assert.deepEqual(readTimes(null), []);
  globalThis.localStorage = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} };
  a.add({ ms: 1, at: T }); a.add({ ms: 2, at: T + 1 }); assert.deepEqual(ats(a.list()), [0, 1]);
  delete globalThis.localStorage;
});
