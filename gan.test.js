import test from 'node:test';
import assert from 'node:assert/strict';
import { createCipheriv } from 'node:crypto';
import { GanCipher, GanTracker, cleanMac, isGan, macFromAdvert, readMessage } from './gan.js';
import { FakeGan, layoutMessage } from './fake-gan.js';
import { SOLVED, equal, move } from './cube-model.js';

const MAC = 'AB:12:34:56:78:F9';
const TURNS = [...'UDLRFB'].flatMap(f => [f, f + "'"]);
let seed = 7; const pick = a => a[(seed = seed * 48271 % 2147483647) % a.length];
const setup = () => { const cube = new FakeGan(MAC), t = new GanTracker(), read = raw => readMessage(cube.cipher.decrypt(raw)); t.start(read(cube.position())); return { cube, t, read }; };

test('the cipher is AES-128-CBC with the MAC mixed into the key', () => {
  const salt = [0xf9, 0x78, 0x56, 0x34, 0x12, 0xab], salted = a => Buffer.from(a.map((v, i) => i < 6 ? (v + salt[i]) % 255 : v));
  const key = salted([1, 2, 66, 40, 49, 145, 22, 7, 32, 5, 24, 84, 66, 17, 18, 83]), iv = salted([17, 3, 50, 40, 33, 1, 118, 39, 32, 149, 120, 20, 50, 18, 2, 67]);
  const plain = Buffer.from('00112233445566778899aabbccddeeff', 'hex'), aes = createCipheriv('aes-128-cbc', key, iv).setAutoPadding(false);
  assert.deepEqual(Buffer.from(new GanCipher(MAC).encrypt(plain)), Buffer.concat([aes.update(plain), aes.final()]));
  const long = Uint8Array.from({ length: 20 }, (_, i) => i * 13 & 255), c = new GanCipher(MAC);
  assert.deepEqual(c.decrypt(c.encrypt(long)), long);
});
test('a known i Carry 4 layout message is the solved cube', () => {
  assert.ok(equal(readMessage(layoutMessage(SOLVED)).layout, SOLVED));
  assert.equal(readMessage(Uint8Array.from({ length: 20 }, () => 0xef)), null);
});
test('MAC addresses: typed forms and the announced form', () => {
  for (const s of [MAC, 'ab-12-34-56-78-f9', ' ab12345678F9 ']) assert.equal(cleanMac(s), MAC);
  for (const s of ['', 'AB:12:34', 'GG:12:34:56:78:F9', null]) assert.equal(cleanMac(s), null);
  const v = new DataView(Uint8Array.from([0, 0, 0, 0xf9, 0x78, 0x56, 0x34, 0x12, 0xab]).buffer);
  assert.equal(macFromAdvert(new Map([[0x0301, v]])), MAC);
  assert.equal(macFromAdvert(new Map([[0x004c, v]])), null);
  assert.ok(isGan('GANic4_D48A') && !isGan('Gi123') && !isGan(undefined));
});
test('follows 600 turns, past the 255 -> 0 turn number, with positions in between', () => {
  const { cube, t, read } = setup();
  for (let i = 0; i < 600; i++) {
    const m = pick(TURNS); assert.deepEqual(t.update(read(cube.turn(m))), { moves: [m], jumped: false });
    if (i % 3 === 0) assert.deepEqual(t.update(read(cube.position())), { moves: [], jumped: false });
    assert.ok(equal(t.layout, cube.layout));
  }
});
test('a lost turn message is put right by the next position', () => {
  const { cube, t, read } = setup();
  t.update(read(cube.turn('R'))); cube.turn('U'); t.update(read(cube.turn('F')));
  assert.equal(t.update(read(cube.position())).jumped, true); assert.ok(equal(t.layout, cube.layout));
});
test('a lost last turn is put right once the cube repeats its position', () => {
  const { cube, t, read } = setup();
  t.update(read(cube.turn('R'))); cube.turn('U');
  assert.equal(t.update(read(cube.position())).jumped, false);
  assert.equal(t.update(read(cube.position())).jumped, true); assert.ok(equal(t.layout, cube.layout));
});
test('a position that arrives just before its turn does not count the turn twice', () => {
  const { cube, t, read } = setup();
  const turn = cube.turn('R'); t.update(read(cube.position()));
  assert.deepEqual(t.update(read(turn)), { moves: ['R'], jumped: false });
  assert.deepEqual(t.update(read(turn)).moves, []);
  assert.equal(t.update(read(cube.position())).jumped, false); assert.ok(equal(t.layout, cube.layout));
});
test('telling the page the cube is solved keeps later turns right', () => {
  const { cube, t, read } = setup();
  t.update(read(cube.turn('R'))); t.setLayout(SOLVED); assert.ok(equal(t.layout, SOLVED));
  t.update(read(cube.turn('U'))); t.update(read(cube.position())); assert.ok(equal(t.layout, move(SOLVED, 'U')));
});
test('lost turns are worked out, wherever they were', () => {
  for (let n = 0; n < 150; n++) {
    const { cube, t, read } = setup(), all = Array.from({ length: 1 + n % 8 }, () => pick(TURNS)), lost = new Set(), start = cube.layout;
    for (let k = 0; k < 1 + n % 3; k++) lost.add(pick(all.map((_, i) => i)));
    t.update(read(cube.turn('U'))); t.update(read(cube.position())); const from = cube.layout; assert.ok(start);
    all.forEach((m, i) => { const message = cube.turn(m); if (!lost.has(i)) t.update(read(message)); });
    let r = t.update(read(cube.position())); if (!r.jumped) r = t.update(read(cube.position()));
    assert.ok(equal(t.layout, cube.layout)); if (!r.jumped) { assert.ok(equal(all.filter((_, i) => !lost.has(i)).reduce(move, from), cube.layout)); continue; }
    assert.ok(r.all, all.join(' ')); assert.ok(equal(r.all.map(x => x[0]).reduce(move, from), cube.layout));
    assert.deepEqual(r.all.filter(x => x[1]).map(x => x[0]), all.filter((_, i) => !lost.has(i)));
  }
});
test('a position one turn ahead, right after a lost turn', () => {
  const { cube, t, read } = setup();
  t.update(read(cube.turn('R'))); cube.turn('U'); t.update(read(cube.turn('F'))); const late = cube.turn('L');
  t.update(read(cube.position())); t.update(read(late)); assert.deepEqual(t.update(read(cube.position())).all?.map(x => x.join()), ['R,true', 'U,false', 'F,true', 'L,true']);
  assert.ok(equal(t.layout, cube.layout));
});
