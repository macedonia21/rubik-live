import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAVE_UP, newCode, outcome, readCode, readTurns, verified } from './room.js';
import { cleanName, inApp, shortName } from './account.js';
import { COUNTDOWN, INSPECTION, Race, flip } from './race.js';
import { SOLVED, move } from './cube-model.js';

test('room codes have no look-alike letters and fit the access rules', () => {
  const rule = new RegExp(/\$code\.matches\(\/(.+?)\/\)/.exec(readFileSync(new URL('./database.rules.json', import.meta.url), 'utf8'))[1]);
  for (let i = 0; i < 500; i++) { const c = newCode(); assert.match(c, rule); assert.equal(readCode(c), c); }
});
test('a code is found in a link or a sloppy copy', () => {
  assert.equal(readCode(' k7m 2qx '), 'K7M2QX'); assert.equal(readCode('https://x.y/race.html?room=k7m2qx&a=1#b'), 'K7M2QX');
  for (const bad of ['', 'K7M2Q', 'K7M2Q0', 'https://x.y/race.html']) assert.equal(readCode(bad), '');
});
test('names are trimmed and short', () => { assert.equal(cleanName('  Tuấn \n Anh '), 'Tuấn Anh'); assert.equal([...cleanName('🎉'.repeat(30))].length, 10); assert.equal(cleanName('Người chơi số một'), 'Người chơi số'); });
test('a Google name becomes a player name of whole words', () => {
  assert.equal(shortName('Nguyễn Trần Minh Khôi'), 'Nguyễn Trần'); assert.equal(shortName(' An '), 'An'); assert.equal(shortName(null), 'Người chơi'); assert.equal(shortName('Wolfeschlegelstein'), 'Wolfeschlegels');
});
test('browsers built into apps are recognised', () => {
  assert.ok(inApp('Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) Chrome/140 Mobile Zalo android/12')); assert.ok(inApp('Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/500]'));
  assert.ok(!inApp('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36 Edg/140.0')); assert.ok(!inApp('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/140 Mobile Safari/537.36'));
});
test('who won', () => {
  assert.equal(outcome(12340, 12341), 'win'); assert.equal(outcome(12341, 12341), 'tie'); assert.equal(outcome(5, null), null);
  assert.equal(outcome(GAVE_UP, 90000), 'lose'); assert.equal(outcome(90000, GAVE_UP), 'win'); assert.equal(outcome(GAVE_UP, GAVE_UP), 'none');
});
test('a solve is checked by replaying its turns', () => {
  const S = "R U2 F'", solve = ["F", 'U2', "R'"].map(flip), sent = solve.map((m, i) => `${i * 500} ${m}`);
  assert.equal(verified(S, readTurns(sent), 1000), true);
  assert.equal(verified(S, readTurns({ 0: sent[0], 1: sent[1], 2: sent[2] }), 1000), true);
  assert.equal(verified(S, readTurns(sent), 900), false); assert.equal(verified(S, readTurns(sent.slice(1)), 1000), false); assert.equal(verified(S, [], 1000), false);
  assert.equal(verified(S, readTurns([sent[1], sent[0], sent[2]]), 1000), false);
  assert.deepEqual(readTurns(['5 R', 'x', '9 U']), [{ ms: 5, m: 'R' }]); assert.deepEqual(readTurns(null), []); assert.deepEqual(readTurns({ 1: '5 R' }), []);
});
test('a shared start: begins in the past, and is taken back when the other player turns early', () => {
  const S = "R U2 F'", turns = S.split(' ').map(flip), race = new Race(S, SOLVED); let l = SOLVED;
  for (const m of turns) race.cube(l = move(l, m), [m], 10);
  race.begin(-500); assert.equal(race.clock(0), COUNTDOWN - 500);
  race.recall(100); assert.equal(race.stage, 'ready');
  race.begin(0); race.tick(COUNTDOWN); assert.equal(race.stage, 'inspecting');
  race.cube(l = move(l, 'U'), ['U'], COUNTDOWN + 50); assert.equal(race.stage, 'solving');
  race.recall(4000); assert.equal(race.stage, 'scrambling'); assert.deepEqual(race.guide.fix, ["U'"]); assert.deepEqual(race.turns, []);
  race.cube(l = move(l, "U'"), ["U'"], 5000); assert.equal(race.stage, 'ready');
  race.begin(6000); race.tick(6000 + COUNTDOWN + INSPECTION); assert.equal(race.stage, 'solving');
});
