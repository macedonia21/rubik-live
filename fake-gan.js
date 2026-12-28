// Test helper: a simulated GAN i Carry 4 that produces real-format messages.
import { CORNERS, EDGES, GAN_TO_PAGE, GanCipher } from './gan.js';
import { SOLVED, move } from './cube-model.js';

const PAGE_TO_GAN = Object.fromEntries(Object.entries(GAN_TO_PAGE).map(([g, p]) => [p, g]));
export function layoutMessage(layout) {
  const b = new Uint8Array(20); b[0] = 0xed; b[1] = 14; // the number after this is always 0 on this model
  const put = (at, n, v) => { for (let i = 0; i < n; i++) if (v >> n - 1 - i & 1) b[at + i >> 3] |= 128 >> (at + i & 7); };
  for (const [places, twists, idAt, idBits, turnAt, turnBits] of [[CORNERS, 3, 32, 3, 53, 2], [EDGES, 2, 69, 4, 113, 1]])
    places.slice(0, -1).forEach((at, i) => {
      const s = layout[at[0]], id = places.findIndex(p => p.includes(s));
      put(idAt + i * idBits, idBits, id); put(turnAt + i * turnBits, turnBits, (twists - places[id].indexOf(s)) % twists);
    });
  return b;
}
export class FakeGan {
  layout = SOLVED; serial = 250;
  constructor(mac) { this.cipher = new GanCipher(mac); }
  position() { return this.cipher.encrypt(layoutMessage(this.layout)); }
  /** m: a quarter turn in page faces -> its scrambled message */
  turn(m) {
    this.layout = move(this.layout, m); this.serial = this.serial + 1 & 65535;
    const b = new Uint8Array(20), face = { U: 2, R: 32, F: 8, D: 1, L: 16, B: 4 }[PAGE_TO_GAN[m[0]]];
    b.set([1, 7, 0, 0, 0, 0, this.serial & 255, this.serial >> 8, face | (m[1] ? 64 : 0)]);
    return this.cipher.encrypt(b);
  }
}
