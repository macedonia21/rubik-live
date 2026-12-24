// Test helper: a simulated Xiaomi cube that produces real-format messages.
import { KEY } from './giiker.js';
import { SOLVED, CORNER_PLACES, EDGE_PLACES, TWIST, move, toPage } from './cube-model.js';

export function encodeLayout(layout) {
  const n = new Array(32).fill(0);
  CORNER_PLACES.forEach((places, i) => {
    const s = layout[places[0]], piece = CORNER_PLACES.findIndex(c => c.includes(s));
    const twist = (3 - CORNER_PLACES[piece].indexOf(s)) % 3;
    n[i] = piece + 1; n[i + 8] = (twist * TWIST[i] + 3) % 3 || 3;
  });
  EDGE_PLACES.forEach((places, i) => {
    const s = layout[places[0]], piece = EDGE_PLACES.findIndex(c => c.includes(s));
    n[i + 16] = piece + 1; n[28 + (i >> 2)] |= EDGE_PLACES[piece].indexOf(s) << (3 - i % 4);
  });
  return n;
}
export class FakeCube {
  layout = SOLVED; recent = [];
  turn(m) { this.layout = move(this.layout, toPage(m)); this.recent = [m, ...this.recent].slice(0, 4); }
  message() {
    const n = [...encodeLayout(this.layout)];
    for (let i = 0; i < 4; i++) {
      const m = this.recent[i];
      n.push(m ? ' BDLURF'.indexOf(m[0]) : 0, m ? (m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1) : 0);
    }
    return Uint8Array.from({ length: 20 }, (_, i) => n[2 * i] << 4 | n[2 * i + 1]);
  }
}
export function encrypt(plain, k1, k2) {
  const out = Uint8Array.from(plain);
  for (let i = 0; i < 18; i++) out[i] = plain[i] - KEY[i + k1] - KEY[i + k2];
  out[18] = 0xa7; out[19] = k1 << 4 | k2;
  return out;
}
