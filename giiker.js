// Giiker / Xiaomi cube messages: 20 bytes, sometimes scrambled with a fixed key.
// Protocol details checked against cubing.js (github.com/cubing/cubing.js).
export const CUBE_SERVICE = '0000aadb-0000-1000-8000-00805f9b34fb';
export const CUBE_CHARACTERISTIC = '0000aadc-0000-1000-8000-00805f9b34fb';
export const KEY = [176, 81, 104, 224, 86, 137, 237, 119, 38, 26, 193, 161, 210, 126, 150, 81, 93, 13,
  236, 249, 89, 235, 88, 24, 113, 81, 214, 131, 130, 199, 2, 169, 39, 165, 171, 41];

const FACES = ' BDLURF';
const TURNS = { 1: '', 2: '2', 3: "'", 9: '2' };

// -> { state: 32 nibbles of layout, recent: latest turns, newest first } in the cube's own face letters
export function parseMessage(raw) {
  if (raw.length !== 20) return null;
  const encrypted = raw[18] === 0xa7;
  const b = Uint8Array.from(raw);
  if (encrypted) {
    const k1 = raw[19] >> 4, k2 = raw[19] & 15;
    for (let i = 0; i < 18; i++) b[i] = raw[i] + KEY[i + k1] + KEY[i + k2];
  }
  const n = [];
  for (const x of b) n.push(x >> 4, x & 15);
  const recent = [];
  // In scrambled messages the last two bytes hold the key, not turns
  for (let i = 32; i < (encrypted ? 36 : 40); i += 2) {
    const face = FACES[n[i]], turn = TURNS[n[i + 1]];
    if (!n[i] || !face || turn === undefined) break;
    recent.push(face + turn);
  }
  return { state: n.slice(0, 32), recent, encrypted };
}
