// Every lesson example must start with the earlier steps done and finish its own step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('/* ---------- Cube model (stickers)'), page.indexOf('/* ---------- Mask ---------- */'));
const { STEPS, BEGINNER, CFOP, PLL, OLL, F2L, splitTriggers, topMap, solved, apply, inv, moves } = new Function('localStorage',
  code + ';return {STEPS,BEGINNER,CFOP,PLL,OLL,F2L,splitTriggers,topMap,solved,apply,inv,moves}')({ getItem: () => null });

const centre = (s, n) => s.find(t => t.p.join() === n.join()).c;
const right = (s, f) => s.filter(f).every(t => t.c === centre(s, t.n));
const cross = s => right(s, t => t.p[1] === -1 && t.p.includes(0));
const layer1 = s => right(s, t => t.p[1] === -1);
const layers2 = s => right(s, t => t.p[1] <= 0);
const yellowCross = s => layers2(s) && s.filter(t => t.n[1] === 1 && t.p.includes(0)).every(t => t.c === 'Y');
const yellowFace = s => layers2(s) && s.filter(t => t.n[1] === 1).every(t => t.c === 'Y');
const edgesPlaced = s => yellowCross(s) && right(s, t => t.p[1] < 1 || t.p.includes(0));
const placed = s => edgesPlaced(s) && [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([x, z]) => {
  const has = s.filter(t => t.p.join() === [x, 1, z].join()).map(t => t.c).sort().join();
  return has === [centre(s, [x, 0, 0]), centre(s, [0, 1, 0]), centre(s, [0, 0, z])].sort().join();
});
const done = s => right(s, () => true);
const sequence = c => c.segs.map(x => x[0]).join(' ');
const start = (step, c) => c.setup != null ? apply(solved(), c.setup) : apply(apply(solved(), step.Y), inv(sequence(c)));

function check(step, goals, stage, c) {
  const s = start(step, c);
  if (stage) assert.ok(goals[stage - 1](s), `${step.id} "${c.name}" starts before the previous step is done`);
  assert.ok(!goals[stage](s), `${step.id} "${c.name}" starts already finished`);
  apply(s, sequence(c));
  assert.ok(goals[stage](s), `${step.id} "${c.name}" does not finish its step`);
}

test('beginner examples', () => {
  const goals = [cross, layer1, layers2, yellowCross, edgesPlaced, placed, done];
  BEGINNER.forEach((step, i) => step.cases.forEach(c => check(step, goals, i, c)));
});
test('beginner steps turn single faces only: no whole-cube, middle-layer or wide moves', () => {
  for (const step of BEGINNER) for (const c of step.cases) for (const m of moves(sequence(c))) assert.match(m, /^[UDLRFB]['2]?$/, `${step.id} "${c.name}"`);
});
test('CFOP examples', () => {
  const goals = [cross, layers2, yellowFace, done];
  CFOP.forEach((step, i) => step.cases.forEach(c => check(step, goals, i, c)));
});
test('the first CFOP examples form one full solve', () => {
  const look = s => s.map(t => [t.p.map(v => v + 0), t.n.map(v => v + 0), t.c].join()).sort().join(' ');
  const example = step => step.cases.find(c => /^(Sune|Ví dụ: đủ)/.test(c.name)) || step.cases[0];
  CFOP.slice(1).forEach((step, i) => {
    const before = CFOP[i], c = example(before);
    assert.equal(look(start(step, example(step))), look(apply(start(before, c), sequence(c))));
  });
});
test('step ids are unique', () => assert.equal(new Set(STEPS.map(s => s.id)).size, STEPS.length));

test('PLL: 21 different cases, each fixing only the top layer', () => {
  const turns = ['', 'U', 'U2', "U'"], seen = new Set();
  for (const { n, f } of PLL) {
    const s = apply(solved(), inv(f));
    assert.ok(layers2(s) && yellowFace(s), n + ' disturbs more than the top layer');
    // same case whichever way it is held and however the layer is turned
    const looks = turns.flatMap(a => turns.map(b => topMap(apply(solved(), [a, inv(f), b].join(' '))).join('')));
    seen.add(looks.sort()[0]);
  }
  assert.equal(PLL.length, 21);
  assert.equal(seen.size, 21);
});
test('PLL: every advanced case is solved by fundamental formulas and U turns', () => {
  const basic = PLL.filter(p => !p.as).map(p => p.n);
  assert.deepEqual(basic, ['T', 'Y', 'Ua', 'Ub', 'H', 'Z']);
  for (const p of PLL.filter(p => p.as)) {
    assert.ok(p.as.split(' ').every(k => basic.includes(k) || /^U['2]?$/.test(k)), p.n);
    const c = CFOP[3].cases.find(c => c.name === p.n + '-perm');
    assert.ok(done(apply(apply(solved(), c.setup), c.alt.map(x => x[0]).join(' '))), p.n + ' replacement does not solve it');
  }
});

// Where the yellow stickers of the top layer face, the same however the cube is held
const yellows = s => s.filter(t => t.p[1] === 1 && t.c === 'Y').map(t => [...t.p, ...t.n].map(v => v + 0).join()).sort().join(' ');
test('OLL: 57 different cases, each keeping the two lower layers', () => {
  const seen = new Set();
  for (const { n, f } of OLL) {
    const s = apply(solved(), inv(f));
    assert.ok(layers2(s), n + ' disturbs the lower layers');
    seen.add(['', 'y', 'y2', "y'"].map(y => yellows(apply(apply(solved(), inv(f)), y))).sort()[0]);
  }
  assert.deepEqual(OLL.map(o => o.n).sort((a, b) => a - b), Array.from({ length: 57 }, (_, i) => i + 1));
  assert.equal(seen.size, 57);
});
test('OLL: every advanced case is solved by the 9 fundamental formulas and U turns', () => {
  const basic = OLL.filter(o => !o.as).map(o => String(o.n));
  assert.equal(basic.length, 9);
  for (const o of OLL.filter(o => o.as)) {
    assert.ok(o.as.split(' ').every(k => basic.includes(k) || /^U['2]?$/.test(k)), 'OLL ' + o.n);
    const c = CFOP[2].cases.find(c => c.name === 'OLL ' + o.n);
    assert.ok(yellowFace(apply(apply(solved(), c.setup), c.alt.map(x => x[0]).join(' '))), 'OLL ' + o.n + ' replacement fails');
  }
});

// Where the green/orange corner and edge are, the same however the top layer is turned
const pair = s => s.filter(t => t.h[0] === 1 && t.h[2] === 1 && t.h[1] < 1).map(t => [...t.h, t.c, ...t.p, ...t.n].map(v => v + 0 || v).join()).sort().join(' ');
test('F2L: 41 different cases, each touching only the front-right slot', () => {
  const seen = new Set();
  for (const { n, f } of F2L) {
    const s = apply(solved(), inv(f));
    assert.ok(cross(s) && right(s, t => t.p[1] < 1 && !(t.p[0] === 1 && t.p[2] === 1)), 'F2L ' + n + ' disturbs solved pieces');
    assert.ok(!layers2(s), 'F2L ' + n + ' starts solved');
    seen.add(['', 'U', 'U2', "U'"].map(u => pair(apply(apply(solved(), inv(f)), u))).sort()[0]);
  }
  assert.deepEqual(F2L.map(o => o.n), Array.from({ length: 41 }, (_, i) => i + 1));
  assert.equal(seen.size, 41);
});
test('F2L: every advanced case is solved by the 4 basic inserts and U turns', () => {
  assert.deepEqual(F2L.filter(o => !o.as).map(o => o.n), [1, 2, 3, 4]);
  for (const o of F2L.filter(o => o.as)) {
    assert.ok(o.as.split(' ').every(k => /^([1-4]|U['2]?)$/.test(k)), 'F2L ' + o.n);
    const c = CFOP[1].cases.find(c => c.name === 'F2L ' + o.n);
    assert.ok(layers2(apply(apply(solved(), c.setup), c.alt.map(x => x[0]).join(' '))), 'F2L ' + o.n + ' replacement fails');
  }
});

test('colouring triggers never changes a formula', () => {
  for (const o of [...F2L, ...OLL, ...PLL]) for (const f2l of [true, false])
    assert.equal(splitTriggers(o.f, f2l).flatMap(g => g.moves).join(' '), o.f);
  const names = (f, f2l) => splitTriggers(f, f2l).map(g => g.name || g.moves[0]).join(' + ');
  assert.equal(names("R U R' U' R' F R F'"), 'Sexy + Sledgehammer');
  assert.equal(names("r U R' U' r' F R F'"), 'Sexy (r) + Sledgehammer (r)');
  assert.equal(names("F R' F' R U R U' R'"), 'Hedgeslammer + Sexy ngược');
  assert.equal(names("R U R' U R U2 R'"), 'Sune');
  assert.equal(names("R U R' U' R U R'", true), 'Sexy + Đưa vào khe');
  assert.equal(names("U' F' U F U R U' R'", true), 'Sexy trái ngược + Sexy ngược');
});

test('setup steps turn a solved cube into the case shown, and the formula then works', () => {
  const all = s => s.map(t => [t.p.map(v => v + 0), t.n.map(v => v + 0), t.c].join()).sort().join(' ');
  const low = s => all(s.filter(t => t.h[1] < 1));           // F2L: every piece of the lower two layers
  const gold = s => low(s) + yellows(s);                     // OLL: those and the yellow stickers
  for (const [i, look, goal, count] of [[1, low, layers2, 41], [2, gold, yellowFace, 57], [3, all, done, 21]]) {
    const cases = CFOP[i].cases.filter(c => c.prep);
    assert.equal(cases.length, count);
    for (const c of cases) {
      const made = () => apply(solved(), c.prep[0]);
      assert.equal(look(made()), look(apply(solved(), c.setup)), c.name);
      for (const segs of [c.segs, c.alt].filter(Boolean)) assert.ok(goal(apply(made(), segs.map(x => x[0]).join(' '))), c.name + ' fails after its setup');
      // practising again without solving the whole cube first
      if (i < 3) assert.ok(goal(apply(apply(apply(made(), c.segs[0][0]), c.prep[0]), c.segs[0][0])), c.name + ' cannot be repeated');
    }
  }
});
