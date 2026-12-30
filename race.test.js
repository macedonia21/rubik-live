import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTDOWN, INSPECTION, Race, ScrambleGuide, addTurn, clockText, flip } from './race.js';
import { SOLVED, Tracker, move, toPage } from './cube-model.js';
import { GanTracker, readMessage } from './gan.js';
import { FakeCube } from './fake-cube.js';
import { FakeGan } from './fake-gan.js';
import { parseMessage } from './giiker.js';

const SCRAMBLE = "R U2 F' L D2 B", TURNS = SCRAMBLE.split(' ').map(flip);
const back = turns => [...turns].reverse().map(m => m[1] === '2' ? m : m[1] ? m[0] : m + "'");
const player = (scramble = SCRAMBLE) => {
  let layout = SOLVED, now = 0; const race = new Race(scramble, SOLVED);
  const p = { race, at: t => { now = t; race.tick(t); }, turn(...ms) { for (const m of ms) { layout = move(layout, m); race.cube(layout, [m], now); } }, jump(...ms) { layout = ms.reduce(move, layout); race.cube(layout, [], now); } };
  return p;
};

test('the competition hold is the app hold turned upside down', () => {
  assert.equal(flip('R2'), 'L2'); assert.equal(flip("U'"), "D'"); assert.equal(flip('F'), 'F');
  for (const m of TURNS) assert.equal(flip(flip(m)), m);
});
test('turns of one face are joined, also across its opposite face', () => {
  const join = s => s.split(' ').reduce(addTurn, []).join(' ');
  assert.equal(join('R R'), 'R2'); assert.equal(join("R R'"), ''); assert.equal(join("R L R'"), 'L'); assert.equal(join('R U R'), 'R U R'); assert.equal(join('R2 L R'), "R' L");
});
test('guide: follows the scramble, double turns either way and in quarters', () => {
  const p = player(), g = p.race.guide;
  p.turn(TURNS[0]); assert.equal(g.done, 1);
  p.turn("D'"); assert.deepEqual([g.done, g.half, g.fix], [1, true, []]);
  p.turn("D'"); assert.deepEqual([g.done, g.half], [2, false]);
  p.turn(...TURNS.slice(2)); assert.ok(g.complete); assert.equal(p.race.stage, 'ready');
});
test('guide: opposite faces may be turned in either order', () => {
  const p = player('R L U'), g = p.race.guide;
  p.turn('R'); assert.deepEqual(g.fix, ["R'"]);
  p.turn('L'); assert.deepEqual([g.done, g.fix], [2, []]);
});
test('guide: a mistake shows the turns that undo it', () => {
  const p = player(), g = p.race.guide;
  p.turn(TURNS[0], 'F', 'U', 'U'); assert.deepEqual([g.done, g.fix], [1, ['U2', "F'"]]);
  p.turn('U2'); assert.deepEqual(g.fix, ["F'"]);
  p.turn("F'"); assert.deepEqual([g.done, g.fix], [1, []]);
  p.turn(...back(TURNS.slice(0, 1))); assert.equal(g.done, 0);
});
test('guide: turns missed by Bluetooth', () => {
  const p = player(), g = p.race.guide;
  p.jump(...TURNS.slice(0, 4)); assert.equal(g.done, 4);
  p.jump('F', "R'"); assert.deepEqual([g.done, g.fix], [4, ['R', "F'"]]);
  p.jump('R', "F'"); assert.deepEqual([g.done, g.fix], [4, []]);
  p.jump('F', 'R', 'U', 'B', 'L'); assert.equal(g.fix, null); assert.ok(!g.complete);
  p.jump("L'", "B'", "U'", "R'", "F'"); assert.deepEqual([g.done, g.fix], [4, []]);
});
test('a whole solve: the clock starts at the first turn', () => {
  const p = player(), r = p.race; p.turn(...TURNS);
  p.at(1000); r.ready(1000); assert.equal(r.stage, 'inspecting'); assert.equal(r.clock(2500), INSPECTION - 1500);
  const [first, ...rest] = back(TURNS); p.at(9000); p.turn(first); assert.equal(r.stage, 'solving');
  p.at(12345); assert.equal(r.clock(12345), 3345); p.turn(...rest);
  assert.equal(r.stage, 'finished'); assert.equal(r.time, 3345); assert.equal(r.turns.length, 6);
  assert.deepEqual(r.turns[0], [0, first]);
  p.at(20000); p.turn('U'); assert.equal(r.time, 3345); assert.equal(r.clock(20000), 3345);
});
test('the clock starts by itself after 15 seconds, exactly on time even in a sleeping tab', () => {
  const p = player(), r = p.race; p.turn(...TURNS); r.ready(0);
  p.at(60000); assert.equal(r.stage, 'solving'); assert.equal(r.clock(60000), 60000 - INSPECTION);
});
test('Ready needs the scrambled cube, and a turn during a room\'s countdown cancels it', () => {
  const q = player(); q.turn(...TURNS); q.at(1000); q.race.ready(1000, false); q.race.tick(99000); assert.equal(q.race.stage, 'inspecting'); // no limit: only a turn starts the clock
  q.at(100000); q.turn(back(TURNS)[0]); assert.deepEqual([q.race.stage, q.race.clock(100500)], ['solving', 500]);
  const p = player(), r = p.race; r.ready(0); assert.equal(r.stage, 'scrambling');
  p.turn(...TURNS); r.begin(0); assert.equal(r.stage, 'countdown'); assert.equal(r.clock(1500), COUNTDOWN - 1500); p.at(1000); p.turn('U');
  assert.equal(r.stage, 'scrambling'); assert.ok(r.early); assert.deepEqual(r.guide.fix, ["U'"]);
  p.turn('U'); assert.ok(r.early); p.turn('U2'); assert.equal(r.stage, 'ready'); assert.ok(!r.early);
});
test('giving up, and a cube that is not solved at the start', () => {
  const p = player(), r = p.race; p.turn(...TURNS); r.giveUp(0); assert.equal(r.stage, 'ready');
  r.ready(0); p.at(5000); r.giveUp(5000); assert.equal(r.stage, 'finished'); assert.equal(r.time, null);
  const next = new Race(SCRAMBLE, move(SOLVED, 'U')); assert.equal(next.stage, 'unsolved');
  next.cube(SOLVED, ["U'"], 1); assert.equal(next.stage, 'scrambling'); assert.equal(next.guide.done, 0);
});
test('a lost connection: the clock keeps running and the position after reconnecting counts', () => {
  const p = player(), r = p.race; p.turn(...TURNS); r.ready(0); p.at(4000); p.turn(back(TURNS)[0]);
  p.at(30000); p.jump(...back(TURNS).slice(1)); assert.equal(r.stage, 'finished'); assert.equal(r.time, 26000);
});
test('simulated Xiaomi and GAN cubes play a whole race', () => {
  const FROM_PAGE = Object.fromEntries([...'UDLRFB'].map(f => [toPage(f), f]));
  const xiaomi = new FakeCube(), xt = new Tracker(); xt.start(parseMessage(xiaomi.message()));
  const gan = new FakeGan('AB:12:34:56:78:F9'), gt = new GanTracker(), read = raw => readMessage(gan.cipher.decrypt(raw)); gt.start(read(gan.position()));
  const cubes = [[xt, m => { xiaomi.turn(FROM_PAGE[m[0]] + m.slice(1)); return [xt.update(parseMessage(xiaomi.message()))]; }],
    [gt, m => (m[1] === '2' ? [m[0], m[0]] : [m]).map(q => gt.update(read(gan.turn(q))))]];
  for (const [tracker, turn] of cubes) {
    const r = new Race(SCRAMBLE, tracker.layout), play = (m, now) => { for (const { moves } of turn(m)) r.cube(tracker.layout, moves, now); };
    TURNS.forEach(m => play(m, 0)); assert.equal(r.stage, 'ready');
    r.ready(0); back(TURNS).forEach((m, i) => play(m, 5000 + i * 100));
    assert.equal(r.stage, 'finished'); assert.equal(r.time, 500);
  }
});
test('times are cut to thousandths', () => {
  assert.equal(clockText(9999), '9.999'); assert.equal(clockText(83456.7), '1:23.456'); assert.equal(clockText(60005.7), '1:00.005'); assert.equal(clockText(0), '0.000');
});
