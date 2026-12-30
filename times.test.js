import test from 'node:test';
import assert from 'node:assert/strict';
import { Stopwatch, addTime, loadTimes, removeTime, summary } from './times.js';

test('the timer starts on release and stops on the next press', () => {
  const w = new Stopwatch();
  w.release(5); assert.equal(w.stage, 'idle');
  w.press(100); assert.equal(w.stage, 'holding'); assert.equal(w.clock(900), 0);
  w.press(500); w.release(1000); assert.equal(w.clock(3500), 2500);
  w.press(13340); assert.deepEqual([w.stage, w.time], ['stopped', 12340]);
  w.release(13400); w.press(14000); w.release(14100); assert.deepEqual([w.stage, w.clock(20000)], ['stopped', 12340]);
});
test('a press that is broken off does not start the timer', () => {
  const w = new Stopwatch(); w.press(1); w.letGo(); w.release(2); assert.equal(w.stage, 'idle');
  w.press(3); w.release(4); w.letGo(); assert.equal(w.stage, 'running');
});
test('personal best and average of five', () => {
  const of = (...ms) => summary(ms.map(ms => ({ ms })));
  assert.deepEqual(of(), { best: null, five: null });
  assert.deepEqual(of(30, 20, 40, 25), { best: 20, five: null });
  assert.deepEqual(of(5, 30, 20, 40, 25, 90), { best: 5, five: (25 + 30 + 40) / 3 });
});
test('times are kept, removed one by one, and damaged data is ignored', () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  addTime({ ms: 10, at: 1 }); addTime({ ms: 20, at: 2 }); removeTime(1);
  assert.deepEqual(loadTimes(), [{ ms: 20, at: 2 }]);
  kept['rubik3-times'] = '[null,{"ms":"x"},{"ms":5,"at":3}]'; assert.deepEqual(loadTimes(), [{ ms: 5, at: 3 }]);
  kept['rubik3-times'] = '{'; assert.deepEqual(loadTimes(), []);
  globalThis.localStorage = { getItem: () => null, setItem() { throw new Error('full'); } }; assert.equal(addTime({ ms: 1, at: 1 }), false);
  delete globalThis.localStorage;
});
