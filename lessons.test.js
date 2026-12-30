// Every lesson example must start with the earlier steps done and finish its own step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const between = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to); assert.ok(a >= 0 && b > a, from); return text.slice(a, b); };
const code = between(read('cube-player.js'), '/* ---------- Cube model (stickers)', '/* ---------- Player ---------- */')
  + between(read('index.html'), '/* ---------- Lessons ---------- */', '/* ---------- Legend');
const { STEPS, BEGINNER, TWO, CFOP, PLL, OLL, F2L, splitTriggers, topMap, solved, apply, inv, moves, randomScramble } = new Function('localStorage',
  code + ';return {STEPS,BEGINNER,TWO,CFOP,PLL,OLL,F2L,splitTriggers,topMap,solved,apply,inv,moves,randomScramble}')({ getItem: () => null });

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

// 2x2: the corners of the same model. It has no centres, so its sides are compared with each other
const corners = () => solved().filter(t => t.p.every(v => v));
const oneColour = (s, f) => ['1,0,0', '-1,0,0', '0,0,1', '0,0,-1', '0,1,0', '0,-1,0'].every(n =>
  new Set(s.filter(t => f(t) && t.n.map(v => v + 0).join() === n).map(t => t.c)).size <= 1);
const white2 = s => oneColour(s, t => t.p[1] === -1) && s.filter(t => t.n[1] === -1).every(t => t.c === 'W');
const sides = (s, x, y, z) => s.filter(t => t.p.join() === [x, y, z].join() && !'YW'.includes(t.c)).map(t => t.c).sort().join();
const fitting = s => [['FR', 1, 1], ['BR', 1, -1], ['BL', -1, -1], ['FL', -1, 1]].filter(([, x, z]) => sides(s, x, 1, z) === sides(s, x, -1, z)).map(c => c[0]).join();
const start2 = (step, c) => c.setup != null ? apply(corners(), c.setup) : apply(apply(corners(), step.Y), inv(sequence(c)));
test('2x2 examples: each starts with the earlier steps done, finishes its own step, and turns single faces only', () => {
  const goals = [white2, s => white2(s) && fitting(s) === 'FR,BR,BL,FL', s => oneColour(s, () => true)];
  TWO.forEach((step, i) => step.cases.forEach(c => {
    const s = start2(step, c), name = `${step.id} "${c.name}"`;
    assert.equal(s.length, 24);
    if (i) assert.ok(goals[i - 1](s), name + ' starts before the previous step is done');
    assert.ok(!goals[i](s), name + ' starts already finished');
    apply(s, sequence(c));
    assert.ok(goals[i](s), name + ' does not finish its step');
    for (const m of moves(sequence(c))) assert.match(m, /^[UDLRFB]['2]?$/, name);
  }));
});
test('2x2 step 1: the white sticker faces the way the text says before each insert', () => {
  const facing = { Sexy: '1,0,0', SexyT: '0,0,1', 'Sexy Sexy Sexy': '0,1,0' };
  const white = s => s.find(t => t.c === 'W' && t.p.join() === '1,1,1')?.n.map(v => v + 0).join();
  const [side, front, up, twisted, swapped, whole] = TWO[0].cases;
  assert.equal(white(start2(TWO[0], side)), facing.Sexy);
  assert.equal(white(start2(TWO[0], front)), facing.SexyT);
  assert.equal(white(start2(TWO[0], up)), '0,1,0');
  const t = start2(TWO[0], twisted);
  assert.ok(t.some(x => x.c === 'W' && x.p.join() === '1,-1,1' && x.n[1] === 0));
  const s = start2(TWO[0], whole), down = () => s.filter(x => x.c === 'W' && x.p[1] === -1);
  assert.deepEqual(down().map(x => [...x.p, ...x.n].map(v => v + 0).join()), ['1,-1,-1,0,-1,0']);
  for (const [mv] of whole.segs) {
    if (facing[mv]) { assert.equal(white(s), facing[mv], mv); assert.ok(!down().some(x => x.p.join() === '1,-1,1')); }
    apply(s, mv);
  }
});
test('2x2 step 2: the corners in place before each move are the ones the text names', () => {
  const said = [['FR'], ['FR', 'FR'], ['BL,FL', 'FR'], ['BR', null, null], ['BR,FL', '', 'FR']];
  TWO[1].cases.forEach((c, i) => {
    const s = start2(TWO[1], c);
    c.segs.forEach(([mv], k) => { if (said[i][k] != null) assert.equal(fitting(s), said[i][k], `${c.name}, part ${k + 1}`); apply(s, mv); });
  });
  const s = start2(TWO[1], TWO[1].cases[4]);
  for (let k = 0; k < 4; k++) { assert.notEqual(fitting(s).length, 2); apply(s, 'U'); }
});
test('2x2 step 1: a full white face with its two front corners swapped', () => {
  const c = TWO[0].cases[4], s = start2(TWO[0], c), home = (x, z) => s.find(t => t.c === 'W' && t.p.join() === [x, -1, z].join()).h.join();
  assert.ok(s.filter(t => t.n[1] === -1).every(t => t.c === 'W'));
  assert.deepEqual([home(1, 1), home(-1, 1), home(1, -1), home(-1, -1)], ['-1,-1,1', '1,-1,1', '1,-1,-1', '-1,-1,-1']);
  const white = () => s.find(t => t.c === 'W' && t.p.join() === '1,1,1').n.map(v => v + 0).join();
  apply(s, 'Sexy D'); assert.equal(white(), '0,0,1');
  apply(s, "SexyT D'"); assert.equal(white(), '1,0,0');
});
test('2x2 step 3 works when step 2 ends without its last U', () => {
  for (const c of TWO[2].cases) for (const off of ['', 'U', 'U2', "U'"]) {
    const s = apply(apply(corners(), c.setup), off);
    for (let k = 0; k < 4; k++) {
      for (let n = 0; n < 6 && s.find(t => t.p.join() === '1,1,1' && t.n[1] === 1).c !== 'Y'; n++) apply(s, 'SexyD');
      apply(s, 'U');
    }
    assert.ok(['', 'U', 'U', 'U'].some(u => oneColour(apply(s, u), () => true)), c.name + ' ' + off);
  }
});

test('plain random scrambles have 20 face turns and none that cancel out', () => {
  for (let i = 0; i < 2000; i++) {
    const s = randomScramble(20).split(' '), axis = m => 'UD RL FB'.split(' ').findIndex(a => a.includes(m[0]));
    assert.equal(s.length, 20);
    s.forEach((m, k) => {
      assert.match(m, /^[UDLRFB]['2]?$/);
      if (k) assert.notEqual(m[0], s[k - 1][0]);
      if (k > 1 && axis(m) === axis(s[k - 1])) assert.notEqual(m[0], s[k - 2][0]);
    });
  }
});

test('WCA scrambles are face turns only, 22 at most, and lead to the random state that was picked', () => {
  let sent = [];
  const self = { postMessage: m => sent.push(m) }; self.self = self;
  vm.runInNewContext(readFileSync(new URL('./scramble-worker.js', import.meta.url), 'utf8'), self);
  const { Cube } = self, picked = [], random = Cube.random;
  Cube.random = () => { const c = random(); picked.push(c.asString()); return c; };
  for (let i = 0; i < 20; i++) self.onmessage();
  sent.forEach((m, i) => {
    const turns = m.split(' ');
    assert.ok(turns.length >= 2 && turns.length <= 22, m);
    turns.forEach(x => assert.match(x, /^[UDLRFB]['2]?$/));
    assert.equal(new Cube().move(m).asString(), picked[i]);
    // the page's own cube, held with white on top, shows the same colours on the front and top
    const s = apply(apply(solved(), 'z2'), m), colour = { U: 'W', R: 'R', F: 'G', D: 'Y', L: 'O', B: 'B' };
    const at = (p, n) => s.find(q => q.p.join() === p.join() && q.n.join() === n.join()).c;
    const top = [], front = [];
    for (let a = -1; a <= 1; a++) for (let x = -1; x <= 1; x++) { top.push(at([x, 1, a], [0, 1, 0])); front.push(at([x, -a, 1], [0, 0, 1])); }
    assert.equal([...picked[i].slice(0, 9)].map(f => colour[f]).join(''), top.join(''));
    assert.equal([...picked[i].slice(18, 27)].map(f => colour[f]).join(''), front.join(''));
  });
  assert.equal(new Set(sent).size, 20);
});
