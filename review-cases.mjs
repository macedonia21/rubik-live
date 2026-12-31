// Reads the CFOP lessons from lessons.js for tests: every case and how the cube looks at its start
import { readFileSync } from 'node:fs';
import { PLACES, placeIndex } from './cube-model.js';
import { f2l, oll, pll } from './review.js';
const read = name => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to));
export const lessons = new Function('localStorage', between(read('cube-formulas.js'), '/* ---------- Cube model (stickers)', '/* The normal view')
  + between(read('lessons.js'), '/* ---------- Lessons ---------- */', '/* ---------- Case pictures') + ';return {CFOP,BEGINNER,solved,apply,inv,moves}')({ getItem: () => null });
const NORMAL = Object.fromEntries(PLACES.map(s => [s.face, s.n]));
/** The lessons' stickers -> a layout, with the centres of a cube turned as a whole taken into account */
export function layoutOf(state) {
  const side = Object.fromEntries(state.filter(t => t.p.filter(v => !v).length === 2).map(t => [t.c, PLACES.find(s => s.n.join() === t.n.map(v => v + 0).join()).face])), layout = [];
  for (const t of state) {
    const piece = state.filter(o => o.p.join() === t.p.join()).map(o => NORMAL[side[o.c]]), home = [0, 1, 2].map(i => piece.reduce((a, n) => a + n[i], 0));
    layout[placeIndex(t.p, t.n)] = placeIndex(home, NORMAL[side[t.c]]);
  }
  return layout;
}
export function lessonCases() {
  const { CFOP, apply, solved } = lessons, all = {};
  for (const [i, name, look] of [[1, 'F2L', f2l], [2, 'OLL', oll], [3, 'PLL', pll]]) all[name] = Object.fromEntries(CFOP[i].cases.filter(c => c.prep).map(c => [look(layoutOf(apply(solved(), c.setup))), c.name]));
  return all;
}
