// GAN i Carry 4 messages (GAN's 4th-generation protocol): 20 bytes, AES-scrambled with a key that depends on the cube's MAC address.
// Protocol details from gan-web-bluetooth, MIT License, Copyright (c) Andy Fedotov (github.com/afedotov/gan-web-bluetooth).
import { PLACES, SOLVED, compose, equal, inverse, move, placeIndex } from './cube-model.js';

export const GAN_SERVICE = '00000010-0000-fff7-fff6-fff5fff4fff0';
export const GAN_COMMAND = '0000fff5-0000-1000-8000-00805f9b34fb';
export const GAN_STATE = '0000fff6-0000-1000-8000-00805f9b34fb';
// Company numbers a GAN cube may use when it announces itself
export const GAN_COMPANIES = Array.from({ length: 256 }, (_, i) => i << 8 | 1);
export const ASK_LAYOUT = Uint8Array.from({ length: 20 }, (_, i) => [0xdd, 4, 0, 0xed][i] || 0);
export const isGan = name => /^GAN/i.test(name || '');

/* ---------- AES-128 (the browser's own version only accepts padded messages, and these have no padding) ---------- */
const SBOX = [], UNSBOX = [], dbl = a => (a << 1 ^ (a >> 7) * 0x11b) & 255;
const mul = (a, b) => { let r = 0; for (; b; b >>= 1, a = dbl(a)) if (b & 1) r ^= a; return r; };
for (let i = 0; i < 256; i++) {
  let inv = 0; for (let j = 1; i && j < 256; j++) if (mul(i, j) === 1) { inv = j; break; }
  let s = 0x63; for (let k = 0; k < 5; k++) s ^= (inv << k | inv >> 8 - k) & 255;
  SBOX[i] = s; UNSBOX[s] = i;
}
function expandKey(key) {
  const w = [...key];
  for (let i = 16, rc = 1; i < 176; i += 4) {
    let t = w.slice(i - 4, i);
    if (i % 16 === 0) { t = [t[1], t[2], t[3], t[0]].map(v => SBOX[v]); t[0] ^= rc; rc = dbl(rc); }
    for (let k = 0; k < 4; k++) w.push(w[i - 16 + k] ^ t[k]);
  }
  return w;
}
const addKey = (s, w, r) => s.map((v, i) => v ^ w[r * 16 + i]);
const mix = (s, m) => s.map((_, i) => { const c = i & 12; return [0, 1, 2, 3].reduce((a, k) => a ^ mul(s[c + k], m[(k - i % 4 + 4) % 4]), 0); });
export function encryptBlock(block, w) {
  let s = addKey([...block], w, 0);
  for (let r = 1; r <= 10; r++) {
    s = s.map((_, i) => SBOX[s[(i + 4 * (i % 4)) % 16]]);
    if (r < 10) s = mix(s, [2, 3, 1, 1]);
    s = addKey(s, w, r);
  }
  return s;
}
export function decryptBlock(block, w) {
  let s = addKey([...block], w, 10);
  for (let r = 9; r >= 0; r--) {
    s = s.map((_, i) => UNSBOX[s[(i - 4 * (i % 4) + 16) % 16]]);
    s = addKey(s, w, r);
    if (r) s = mix(s, [14, 11, 13, 9]);
  }
  return s;
}

const KEY = [1, 2, 66, 40, 49, 145, 22, 7, 32, 5, 24, 84, 66, 17, 18, 83];
const IV = [17, 3, 50, 40, 33, 1, 118, 39, 32, 149, 120, 20, 50, 18, 2, 67];
/** "AB:12:34:..." in any common form -> "AB:12:34:56:78:9A", or null */
export function cleanMac(text) {
  const hex = (text || '').trim().replace(/[\s:.-]/g, '').toUpperCase();
  return /^[0-9A-F]{12}$/.test(hex) ? hex.match(/../g).join(':') : null;
}
/** The MAC address a cube announces: the last six of its first nine bytes, back to front */
export function macFromAdvert(manufacturerData) {
  for (const id of GAN_COMPANIES) {
    const v = manufacturerData.get(id);
    if (v && v.byteLength >= 9) return cleanMac([8, 7, 6, 5, 4, 3].map(i => v.getUint8(i).toString(16).padStart(2, '0')).join(''));
  }
  return null;
}
export class GanCipher {
  constructor(mac) {
    const salt = mac.split(':').map(h => parseInt(h, 16)).reverse(), salted = a => a.map((v, i) => i < 6 ? (v + salt[i]) % 255 : v);
    this.w = expandKey(salted(KEY)); this.iv = salted(IV);
  }
  #at(out, i, f) { out.set(f(out.slice(i, i + 16)), i); }
  // The two 16-byte blocks overlap: one at the start of the message, one at its end
  encrypt(raw) {
    const out = Uint8Array.from(raw), f = b => encryptBlock([...b].map((v, i) => v ^ this.iv[i]), this.w);
    this.#at(out, 0, f); if (out.length > 16) this.#at(out, out.length - 16, f);
    return out;
  }
  decrypt(raw) {
    const out = Uint8Array.from(raw), f = b => decryptBlock(b, this.w).map((v, i) => v ^ this.iv[i]);
    if (out.length > 16) this.#at(out, out.length - 16, f); this.#at(out, 0, f);
    return out;
  }
}

/* ---------- Messages ---------- */
// GAN's own faces (white up, green front, red right) -> the page's faces (yellow up, green front, orange right)
export const GAN_TO_PAGE = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'F', B: 'B' };
const NORMAL = Object.fromEntries(PLACES.map(s => [s.face, s.n]));
const stickersOf = piece => {
  const n = [...piece].map(f => NORMAL[GAN_TO_PAGE[f]]), p = [0, 1, 2].map(i => n.reduce((a, v) => a + v[i], 0));
  return n.map(v => placeIndex(p, v));
};
export const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'].map(stickersOf);
export const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'].map(stickersOf);
const FACE = { 2: 'U', 32: 'R', 8: 'F', 1: 'D', 16: 'L', 4: 'B' };

function readLayout(b) {
  const bits = (at, n) => { let v = 0; for (let i = at; i < at + n; i++) v = v << 1 | b[i >> 3] >> 7 - (i & 7) & 1; return v; };
  const layout = [...SOLVED];
  for (const [places, n, twists, idAt, idBits, turnAt, turnBits] of [[CORNERS, 8, 3, 32, 3, 53, 2], [EDGES, 12, 2, 69, 4, 113, 1]]) {
    const id = [], turn = [];
    for (let i = 0; i < n - 1; i++) { id.push(bits(idAt + i * idBits, idBits)); turn.push(bits(turnAt + i * turnBits, turnBits)); }
    // The cube leaves out the last piece, because the others decide it
    id.push(n * (n - 1) / 2 - id.reduce((a, v) => a + v)); turn.push((twists - turn.reduce((a, v) => a + v) % twists) % twists);
    for (let i = 0; i < n; i++) {
      if (!places[id[i]] || turn[i] >= twists) return null;
      for (let k = 0; k < twists; k++) layout[places[i][(k + turn[i]) % twists]] = places[id[i]][k];
    }
  }
  return new Set(layout).size === 54 ? layout : null;
}
/** Decrypted message -> { layout }, { move, serial } in page faces, or null for anything else (battery, model name...) */
export function readMessage(b) {
  if (b.length < 16) return null;
  if (b[0] === 0xed) { const layout = readLayout(b); return layout && { layout }; }
  if (b[0] !== 1 || !FACE[b[8] & 63] || b[8] >> 6 > 1) return null;
  return { move: GAN_TO_PAGE[FACE[b[8] & 63]] + (b[8] >> 6 ? "'" : ''), serial: b[6] };
}

const QUARTERS = [...'UDLRFB'].flatMap(f => [f, f + "'"]), MOST_LOST = 5; // more would take too long to work out
/** Which turns were lost? steps: the turns that did arrive, each { gap: turns lost just before it, move }; `end` more were lost after them.
    -> every turn from one layout to the other as [turn, did it arrive], or null */
export function findLost(from, steps, end, to) {
  const list = steps.flatMap(s => [...Array(s.gap).fill(null), s.move]).concat(Array(end).fill(null)), found = [];
  const last = list.lastIndexOf(null); if (last < 0) return null;
  const goal = list.slice(last + 1).reduceRight((l, m) => move(l, m[1] ? m[0] : m + "'"), to); // how the cube was just after the last lost turn
  const search = (l, i) => {
    if (list[i]) { found[i] = [list[i], true]; return search(move(l, list[i]), i + 1); }
    for (const m of QUARTERS) {
      const next = move(l, m); found[i] = [m, false];
      if (i === last ? equal(next, goal) : search(next, i + 1)) return true;
    }
    return false;
  };
  return search(from, 0) ? [...found.slice(0, last + 1), ...list.slice(last + 1).map(m => [m, true])] : null;
}

/** Follows the cube. Same interface as Tracker in cube-model.js.
    The i Carry 4 announces each turn once and its whole layout every second. Its layout messages always carry the number 0,
    so they can't be matched to turns by number, and can be one turn ahead. A layout that disagrees is believed when it fits the
    turn numbers that were skipped, or when the cube repeats it with no turn in between.
    After lost turns update() also gives `all`: every turn since the last layout that agreed, as findLost() does. */
export class GanTracker {
  usesMovesOnly = false;
  constructor(base = SOLVED) { this.base = base; this.start({ layout: SOLVED }); }
  get layout() { return compose(this.base, this.own); }
  start(message) { this.serial = null; this.#agree(message.layout); return true; }
  #agree(layout) { this.own = this.sure = layout; this.steps = []; this.doubt = null; }
  update(message) {
    const nothing = { moves: [], jumped: false };
    if (message.move) {
      if (message.serial === this.serial) return nothing;
      this.steps.push({ gap: this.serial === null ? 0 : message.serial - this.serial - 1 & 255, move: message.move });
      this.serial = message.serial; this.doubt = null;
      this.own = move(this.own, message.move);
      return { moves: [message.move], jumped: false };
    }
    const l = message.layout, lost = this.steps.reduce((a, s) => a + s.gap, 0), repeated = this.doubt && equal(this.doubt, l);
    if (equal(l, this.own)) { this.#agree(l); return nothing; }
    let all = null;
    if (lost && lost <= MOST_LOST) all = findLost(this.sure, this.steps, 0, l);
    if (!all && !repeated && lost <= MOST_LOST) { this.doubt = l; return nothing; }
    for (let end = 1; !all && lost + end <= MOST_LOST; end++) all = findLost(this.sure, this.steps, end, l);
    this.#agree(l);
    return { moves: [], jumped: true, all };
  }
  setLayout(layout) { this.base = compose(layout, inverse(this.own)); }
}
