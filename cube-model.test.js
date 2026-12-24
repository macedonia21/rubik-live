import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage } from './giiker.js';
import { SOLVED, compose, inverse, equal, move, decodeLayout, toPage, Tracker, PLACES } from './cube-model.js';
import { FakeCube, encrypt } from './fake-cube.js';

const FACES = 'UDLRFB';
const random = n => Array.from({ length: n }, () => FACES[Math.random() * 6 | 0] + ['', "'", '2'][Math.random() * 3 | 0]);
const solvedState = [...'1234567833333333123456789abc0000'].map(c => parseInt(c, 16));

test('moves behave like a real cube', () => {
  for (const f of FACES) assert.ok(equal([f, f, f, f].reduce(move, SOLVED), SOLVED));
  let l = SOLVED; for (let i = 0; i < 6; i++) l = ['R', 'U', "R'", "U'"].reduce(move, l);
  assert.ok(equal(l, SOLVED));
  l = SOLVED; for (let i = 0; i < 105; i++) l = ['R', 'U'].reduce(move, l);
  assert.ok(equal(l, SOLVED));
});
test('a clockwise turn of green sends yellow-side stickers to the orange side', () => {
  const l = move(SOLVED, 'F'), at = PLACES.findIndex(s => s.face === 'R' && s.p.join() === '1,0,1');
  assert.equal(PLACES[l[at]].face, 'U');
});
test('solved state decodes to solved', () => assert.ok(equal(decodeLayout(solvedState), SOLVED)));
test('nonsense state is rejected', () => assert.equal(decodeLayout(solvedState.map(() => 1)), null));
test('follows every turn, plain and scrambled', () => {
  for (const enc of [false, true]) {
    const cube = new FakeCube(), t = new Tracker(); let expected = SOLVED;
    assert.ok(t.start(parseMessage(cube.message())));
    for (const m of random(300)) {
      cube.turn(m); expected = move(expected, toPage(m));
      const msg = cube.message(), r = t.update(parseMessage(enc ? encrypt(msg, 5, 12) : msg));
      assert.deepEqual(r, { moves: [toPage(m)], jumped: false });
      assert.ok(equal(t.layout, expected));
    }
  }
});
test('repeated message plays nothing', () => {
  const cube = new FakeCube(), t = new Tracker(); cube.turn('R'); t.start(parseMessage(cube.message()));
  assert.deepEqual(t.update(parseMessage(cube.message())).moves, []);
});
test('recovers turns from lost messages, and jumps after too many', () => {
  const cube = new FakeCube(), t = new Tracker(); t.start(parseMessage(cube.message()));
  for (const m of ['R', 'U', "F'"]) cube.turn(m);
  assert.deepEqual(t.update(parseMessage(cube.message())).moves, ['R', 'U', "F'"].map(toPage));
  for (const m of ['R', 'U', 'F', 'L', 'D', 'B', 'R']) cube.turn(m);
  assert.equal(t.update(parseMessage(cube.message())).jumped, true);
  assert.ok(equal(t.layout, cube.layout));
});
test('resync works from any wrong starting point, and survives reconnecting', () => {
  const cube = new FakeCube(); for (const m of random(20)) cube.turn(m);
  const t = new Tracker(); t.start(parseMessage(cube.message()));
  t.setLayout(SOLVED); assert.ok(equal(t.layout, SOLVED));
  cube.turn('R'); t.update(parseMessage(cube.message())); assert.ok(equal(t.layout, move(SOLVED, toPage('R'))));
  const again = new Tracker(t.base); again.start(parseMessage(cube.message()));
  assert.ok(equal(again.layout, t.layout));
});
test('falls back to turns alone if the layout never makes sense', () => {
  const t = new Tracker(); t.start({ state: solvedState, recent: [] });
  const bad = decodeLayout(solvedState) && [...solvedState]; [bad[0], bad[1], bad[2]] = [bad[1], bad[2], bad[0]];
  assert.deepEqual(t.update({ state: bad, recent: ['R'] }).moves, [toPage('R')]);
  assert.ok(equal(t.layout, move(SOLVED, toPage('R'))));
});
test('inverse undoes compose', () => {
  const l = random(15).map(toPage).reduce(move, SOLVED);
  assert.ok(equal(compose(l, inverse(l)), SOLVED));
});
