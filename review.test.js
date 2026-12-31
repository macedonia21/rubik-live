import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, SOLVED, move } from './cube-model.js';
import { Race, flip } from './race.js';
import { GanTracker, readMessage } from './gan.js';
import { FakeGan } from './fake-gan.js';
import { CASES } from './cases.js';
import { oll, packTurns, pll, review, unpackTurns } from './review.js';
import { layoutOf, lessonCases, lessons } from './review-cases.mjs';

const { CFOP, BEGINNER, solved, apply, inv, moves } = lessons, seq = c => c.segs.map(s => s[0]).join(' ');
let seed = 7; const random = n => { seed = seed * 48271 % 2147483647; return seed % n; }, pick = list => list[random(list.length)];
const lists = [1, 2, 3].map(i => CFOP[i].cases.filter(c => c.prep));

/** What a smart cube reports for a formula with whole-cube, wide and middle turns: turns of its six faces, wherever they are then */
function reported(formula) {
  const s = solved(), out = [], home = Object.fromEntries(s.filter(t => t.p.filter(v => !v).length === 2).map(t => [t.c, PLACES.find(p => p.n.join() === t.n.map(v => v + 0).join()).face]));
  const WIDE = { r: 'L', l: 'R', u: 'D', d: 'U', f: 'B', b: 'F' }, MIDDLE = { M: ['R', "L'"], E: ['U', "D'"], S: ["F'", 'B'] };
  for (const m of moves(formula)) {
    const now = {}; for (const t of s) if (t.p.filter(v => !v).length === 2) now[PLACES.find(p => p.n.join() === t.n.map(v => v + 0).join()).face] = home[t.c];
    const b = m[0], end = m.slice(1).replace('w', ''), wide = m.includes('w') ? b.toLowerCase() : b;
    if (WIDE[wide]) out.push(now[WIDE[wide]] + end); else if (MIDDLE[b]) for (const q of MIDDLE[b]) out.push(now[q[0]] + (end === '2' ? '2' : (end === "'") !== q.endsWith("'") ? "'" : ''));
    else if ('UDLRFB'.includes(b)) out.push(now[b] + end);
    apply(s, m);
  }
  return out;
}
const undo = turns => [...turns].reverse().map(m => m[1] === '2' ? m : m[1] ? m[0] : m + "'");
const quarters = turns => turns.flatMap(m => m[1] === '2' ? [m[0], m[0]] : [m]); // a cube announces a half turn as two
/** -> what review() gets when this formula solves the cube, half a second a turn */
const play = formula => { const turns = reported(formula); return [undo(turns).map(flip).join(' '), quarters(turns).map((m, i) => [i * 500, m])]; };

test('the case list still matches the lessons', () => {
  assert.deepEqual(CASES, lessonCases());
  assert.deepEqual(Object.values(CASES).map(c => Object.keys(c).length), [41, 57, 21]);
});
test('a case is the same however the cube is held and the top is turned', () => {
  for (const [i, look, names] of [[2, oll, CASES.OLL], [3, pll, CASES.PLL]]) for (const c of CFOP[i].cases.filter(c => c.prep)) for (const y of ['', 'y', 'y2', "y'"]) for (const u of ['', 'U', 'U2', "U'"])
    assert.equal(names[look(layoutOf(apply(apply(apply(solved(), c.setup), y), u)))], c.name);
});
test('whole solves, with any colour at the bottom: every part and case', () => {
  let named = 0;
  for (let n = 0; n < 120; n++) {
    const pairs = [0, 1, 2, 3].map(() => pick(lists[0])), o = pick(lists[1]), p = pick(lists[2]), hold = ['', 'x2', 'x', "x'", 'z', "z'"][n % 6];
    const [scramble, turns] = play([hold, "R F2 L' B R2 F", ...pairs.map(c => seq(c) + ' y'), seq(o), pick(['', 'U', 'U2', "U'"]), seq(p), pick(['', 'U', 'U2', "U'"])].join(' '));
    const r = review(scramble, turns); assert.ok(r); const [last, before] = [r.parts.at(-1), r.parts.at(-2)];
    assert.deepEqual([before.name, before.case, last.name, last.case], ['OLL', o.name, 'PLL', p.name]);
    assert.equal(r.parts.length, 7); assert.equal(r.parts.reduce((a, x) => a + x.ms, 0), turns.at(-1)[0]);
    named += r.parts.slice(1, 5).filter((x, i) => x.case === pairs[i].name).length;
    for (const [i, x] of r.parts.entries()) assert.deepEqual(x.layouts.at(-1), (r.parts[i + 1]?.layouts ?? [SOLVED])[0]);
  }
  assert.ok(named > 0.9 * 480, `${named} of 480 pairs named`);
});
test('parts that are skipped', () => {
  const name = r => r.parts.map(p => p.skipped ? '-' : p.case ?? p.name);
  assert.deepEqual(name(review(...play(seq(lists[2][0])))), ['-', '-', '-', '-', '-', '-', 'T-perm']);
  const r = review(...play(seq(lists[1][0]) + ' U')); assert.equal(r.parts[5].case, lists[1][0].name);
  // PLL skipped, but the top layer still needs a turn: a part of its own, so no turn is missing from the table or the playback
  assert.deepEqual(r.parts.slice(6).map(p => [p.name, p.skipped, p.turns.length]), [['PLL', true, 0], ['Nước cuối', false, 1]]); assert.deepEqual(r.parts.at(-1).layouts.at(-1), SOLVED);
});
test('the beginner steps: the last layer is one part', () => {
  for (let n = 0; n < 40; n++) {
    const steps = BEGINNER.slice(3).map(s => seq(pick(s.cases))).join(' '), r = review(...play("R U R' U' " + steps));
    assert.equal(r.parts.at(-1).name, 'Lớp cuối', steps); assert.equal(r.parts.at(-1).case, null);
  }
});
test('pauses and joined turns', () => {
  const r = review("R' U'", [[0, 'D'], [900, 'L']].map(([t, m]) => [t, m]));
  assert.ok(r); assert.equal(r.parts.reduce((a, p) => a + p.turns.length, 0), 2);
  assert.equal(review("R' U'", [[0, 'D']]), null); assert.equal(review("R' U'", []), null); // turns are missing
});
test('saved turns come back the same', () => {
  const turns = [[0, 'D'], [312.4, "L'"], [950.6, 'F'], [951, 'F']];
  assert.equal(packTurns(turns), "0U 312R' 639F 0F"); assert.deepEqual(unpackTurns(packTurns(turns)), [[0, 'D'], [312, "L'"], [951, 'F'], [951, 'F']]);
  assert.equal(packTurns(Array(4000).fill([5, 'R'])), null); assert.deepEqual(unpackTurns('nonsense'), []);
});
test('a real solve with turns that the GAN cube never delivered', () => {
  for (let n = 0; n < 60; n++) {
    const [long, turns] = play(['R F2 L\' B R2 F', ...[0, 1, 2, 3].map(() => seq(pick(lists[0])) + ' y'), seq(pick(lists[1])), seq(pick(lists[2]))].join(' '));
    const cube = new FakeGan('AB:12:34:56:78:F9'), t = new GanTracker(), read = raw => readMessage(cube.cipher.decrypt(raw)); t.start(read(cube.position()));
    const race = new Race(long, t.layout, 0); let now = 0;
    const hear = raw => { const { moves, jumped, all } = t.update(read(raw)); if (moves.length || jumped) race.cube(t.layout, moves, now, all); };
    for (const m of quarters(long.split(' ').map(flip))) { now += 100; hear(cube.turn(m)); } hear(cube.position());
    assert.equal(race.stage, 'ready'); race.ready(now);
    const start = now + 2000, end = n % 3; let dropped = 0, next = start + 700, wait = 0; // n % 3: the last turns are lost too
    turns.forEach(([, m], i) => {
      now = start + i * 200; while (next < now) { hear(cube.position()); next += 1000; }
      const message = cube.turn(m); if (wait-- <= 0 && random(12) === 0 && i < turns.length - 3 || i >= turns.length - end) { dropped++; wait = 5; } else hear(message);
    });
    for (let k = 0; k < 3; k++) { now = next; hear(cube.position()); next += 1000; }
    assert.equal(race.stage, 'finished', `${n}`); const r = review(long, race.turns); assert.ok(r, `solve ${n}, ${dropped} lost`);
    assert.equal(race.turns.length, turns.length); assert.ok(race.turns.every((x, i) => !i || x[0] >= race.turns[i - 1][0]));
    if (!end) assert.ok(Math.abs(race.time - turns.length * 200) <= 400, `${race.time}`); // not late, although the news was
    assert.equal(race.time, race.turns.at(-1)[0]);
  }
});
