// Cube layouts as permutations of the 54 sticker places: layout[place] = the home place of the sticker there.
// Page frame: yellow up (+y), green front (+z), orange right (+x), as in the lessons.
const NORMAL = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
const TURN = { U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
// The real cube's own face letters -> the page's face letters (measured by centre colour)
export const CUBE_TO_PAGE = { U: 'R', R: 'D', D: 'L', L: 'U', F: 'F', B: 'B' };

export const PLACES = [];
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++)
  for (const face in NORMAL) {
    const n = NORMAL[face];
    if (x * n[0] + y * n[1] + z * n[2] === 1) PLACES.push({ p: [x, y, z], n, face });
  }
const key = (p, n) => p.map(v => v + 0).join() + '|' + n.map(v => v + 0).join();
const INDEX = new Map(PLACES.map((s, i) => [key(s.p, s.n), i]));
export const placeIndex = (p, n) => INDEX.get(key(p, n));

export const SOLVED = PLACES.map((_, i) => i);
export const compose = (a, b) => b.map(i => a[i]);          // do a, then b
export const inverse = a => { const r = []; a.forEach((v, i) => { r[v] = i; }); return r; };
export const equal = (a, b) => a.every((v, i) => v === b[i]);

function rotate([x, y, z], axis, q) {
  for (let i = 0; i < (q + 4) % 4; i++) {
    if (axis === 0) [y, z] = [-z, y]; else if (axis === 1) [x, z] = [z, -x]; else [x, y] = [-y, x];
  }
  return [x, y, z];
}
const MOVES = {};
for (const f in TURN) for (const [suffix, times] of [['', 1], ['2', 2], ["'", -1]]) {
  const [axis, layer, sign] = TURN[f], m = [];
  PLACES.forEach((s, i) => {
    const to = s.p[axis] === layer ? placeIndex(rotate(s.p, axis, sign * times), rotate(s.n, axis, sign * times)) : i;
    m[to] = i;
  });
  MOVES[f + suffix] = m;
}
export const move = (layout, m) => compose(layout, MOVES[m]);
export const toPage = m => CUBE_TO_PAGE[m[0]] + m.slice(1);

// Order in which the cube lists its pieces. Letters are the cube's own faces; orientation counts from the first.
const CORNERS = ['FRD', 'FUR', 'FLU', 'FDL', 'BDR', 'BRU', 'BUL', 'BLD'];
const EDGES = ['FD', 'FR', 'FU', 'FL', 'DR', 'UR', 'UL', 'DL', 'BD', 'BR', 'BU', 'BL'];
export const TWIST = [-1, 1, -1, 1, 1, -1, 1, -1];
function stickersOf(piece) {
  const normals = [...piece].map(f => NORMAL[CUBE_TO_PAGE[f]]);
  const p = [0, 1, 2].map(i => normals.reduce((a, n) => a + n[i], 0));
  return normals.map(n => placeIndex(p, n));
}
export const CORNER_PLACES = CORNERS.map(stickersOf), EDGE_PLACES = EDGES.map(stickersOf);

// 32 nibbles from the cube -> layout, or null if they don't describe one
export function decodeLayout(n) {
  const layout = [...SOLVED];
  for (let i = 0; i < 8; i++) {
    const piece = CORNER_PLACES[n[i] - 1], twist = (3 + n[i + 8] * TWIST[i]) % 3;
    if (!piece) return null;
    for (let k = 0; k < 3; k++) layout[CORNER_PLACES[i][(k + twist + 3) % 3]] = piece[k];
  }
  for (let i = 0; i < 12; i++) {
    const piece = EDGE_PLACES[n[i + 16] - 1], flip = n[28 + (i >> 2)] >> (3 - i % 4) & 1;
    if (!piece) return null;
    for (let k = 0; k < 2; k++) layout[EDGE_PLACES[i][(k + flip) % 2]] = piece[k];
  }
  return new Set(layout).size === 54 ? layout : null;
}

// Follows the real cube. `base` corrects a cube whose own idea of "solved" is wrong.
export class Tracker {
  constructor(base = SOLVED) { this.base = base; this.own = SOLVED; this.reported = null; this.confirmed = false; this.usesMovesOnly = false; }
  get layout() { return compose(this.base, this.own); }
  start(message) {
    const l = decodeLayout(message.state);
    this.reported = l; this.own = l || SOLVED;
    this.confirmed = false; this.usesMovesOnly = !l;
    return !!l;
  }
  // -> { moves: page moves to play, jumped: true when turns were lost and the layout must be redrawn }
  update(message) {
    const l = decodeLayout(message.state), turns = message.recent.map(toPage);
    if (l && this.reported) {
      for (let k = 0; k <= turns.length; k++) {
        const moves = turns.slice(0, k).reverse();
        if (!equal(moves.reduce(move, this.reported), l)) continue;
        this.reported = l;
        if (k) this.confirmed = true;
        this.own = moves.reduce(move, this.own);
        return { moves, jumped: false };
      }
      this.reported = l;
      if (this.confirmed && !this.usesMovesOnly) { this.own = l; return { moves: [], jumped: true }; }
    }
    // The layout can't be trusted: follow the newest turn alone
    this.usesMovesOnly = true;
    const moves = turns.slice(0, 1);
    this.own = moves.reduce(move, this.own);
    return { moves, jumped: false };
  }
  setLayout(layout) { this.base = compose(layout, inverse(this.own)); }
}
