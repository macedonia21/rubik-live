import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage } from './giiker.js';
import { move, equal, toPage, Tracker } from './cube-model.js';
import { FakeCube, encrypt } from './fake-cube.js';

const FACES = 'UDLRFB';
// Reported on the real cube: F' then F both show, but F on its own does not
test('a quarter turn either way is followed from any layout, plain or with any key', () => {
  let checked = 0;
  for (let r = 0; r < 60; r++) {
    const before = Array.from({ length: r % 25 }, () => FACES[Math.random() * 6 | 0] + ['', "'", '2'][Math.random() * 3 | 0]);
    for (const f of FACES) for (const seq of [[f], [f + "'", f], [f, f], [f, f + "'"]]) for (const k of [null, [r % 16, (r * 7) % 16]]) {
      const cube = new FakeCube(), t = new Tracker(); before.forEach(m => cube.turn(m));
      const send = () => parseMessage(k ? encrypt(cube.message(), ...k) : cube.message());
      t.start(send()); let expected = t.layout;
      for (const m of seq) {
        cube.turn(m); expected = move(expected, toPage(m));
        assert.deepEqual(t.update(send()), { moves: [toPage(m)], jumped: false });
        assert.ok(equal(t.layout, expected)); checked++;
      }
    }
  }
  console.log('turns checked:', checked);
});
