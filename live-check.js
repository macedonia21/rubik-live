// Browser self-test with a simulated cube. In the page console: (await import('/live-check.js')).run()
import { FakeCube } from './fake-cube.js';
import * as M from './cube-model.js';
export async function run() {
  const V = window.RubikView, $ = i => document.getElementById(i), w = ms => new Promise(r => setTimeout(r, ms)), res = [];
  localStorage.removeItem('rubik3-live-base');
  const cube = new FakeCube(), dv = u => new DataView(u.buffer), ch = new EventTarget(), d = new EventTarget(); let asked = 0;
  Object.assign(ch, { readValue: async () => { const v = dv(cube.message()); if ($('diag').open && !window.__quiet) { ch.value = v; } return v; }, startNotifications: async () => ch });
  d.gatt = { connected: false, async connect() { this.connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => ch }) }; },
    disconnect() { this.connected = false; d.dispatchEvent(new Event('gattserverdisconnected')); } };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => { asked++; return d; } } });
  const send = () => { ch.value = dv(cube.message()); ch.dispatchEvent(new Event('characteristicvaluechanged')); };
  const T = m => { cube.turn(m); send(); };
  const idle = async () => { for (let i = 0; i < 100 && V.waiting(); i++) await w(100); };
  const COL = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' }, z = a => a.map(v => v + 0).join();
  const sig = s => s.map(t => z(t.p) + '|' + z(t.n) + t.c).sort().join(' ');
  const want = (l, rots = []) => { const s = l.map((h, i) => ({ p: [...M.PLACES[i].p], n: [...M.PLACES[i].n], c: COL[M.PLACES[h].face], h: [0, 0, 0] })); rots.forEach(m => V.turn(s, m)); return sig(s); };
  const ck = (n, ok) => res.push((ok ? 'PASS ' : 'FAIL ') + n), shown = i => getComputedStyle($(i)).display !== 'none';
  const rnd = () => 'UDLRFB'[Math.random() * 6 | 0] + ['', "'", '2'][Math.random() * 3 | 0], same = (l, r) => sig(V.state()) === want(l, r);
  document.querySelector('#methods [data-id=beginner]').click();
  const tab = id => document.querySelector(`#tabs [data-id="${id}"]`).click();
  for (let i = 0; i < 15; i++) cube.turn(rnd());
  $('liveTop').click(); await w(300);
  ck('connects, opens cube tab, right layout', V.isMine() && /Đã kết nối/.test($('liveStatus').textContent) && same(cube.layout) && !shown('liveSolved'));
  for (let i = 0; i < 5; i++) { T(rnd()); await idle(); } ck('slow turns', same(cube.layout));
  for (let i = 0; i < 40; i++) T(rnd()); await idle(); ck('burst of 40 turns', same(cube.layout));
  for (let i = 0; i < 9; i++) cube.turn(rnd()); send(); await idle(); ck('lost messages', same(cube.layout));
  document.querySelector('#pad [data-m=y]').click(); T('R'); T("F'"); await idle(); ck('turns while rotated by y', same(cube.layout, ['y']));
  document.querySelector('#pad [data-m=z2]').click(); await idle(); T('U'); await idle(); ck('turns after y z2', same(cube.layout, ['y', 'z2']));
  ck('on-screen face buttons locked', document.querySelector('#pad [data-m=R]').disabled && !document.querySelector('#pad [data-m=y]').disabled);
  tab(2); T('L'); T('D2'); ck('lesson tab untouched', !V.isMine()); tab('m'); await idle(); ck('turns made on another tab', same(cube.layout, ['y', 'z2']));
  $('liveSync').click(); ck('resync as solved, upright', shown('liveSolved') && same(M.SOLVED));
  T('R'); await idle(); ck('turn after resync', !shown('liveSolved') && same(M.move(M.SOLVED, M.toPage('R'))));
  d.gatt.disconnect(); ck('sleep notice', /ngủ/.test($('liveStatus').textContent) && $('liveConnect').textContent === 'Kết nối lại' && !document.querySelector('#pad [data-m=R]').disabled);
  cube.turn('F'); $('liveConnect').click(); await w(300); ck('reconnects without picker, keeps sync', asked === 1 && same(['R', 'F'].map(M.toPage).reduce(M.move, M.SOLVED)));
  T('U'); T("U'"); await idle(); ck('one listener after reconnect', same(['R', 'F'].map(M.toPage).reduce(M.move, M.SOLVED)));
  document.querySelector('#pad [data-m=y]').click(); await idle();
  const target = ['U', 'R', 'B'].map(M.toPage).reduce(M.move, M.SOLVED); $('mClear').click();
  $('mCheck').click(); ck('unfinished painting is refused', $('mMsg').className.includes('bad'));
  for (const b of [...document.querySelectorAll('#net button')].filter(b => !b.classList.contains('ctr')).map(b => ({ ...b.dataset }))) {
    const f = b.f, r = +b.r, c = +b.c, pn = { U: [[c - 1, 1, r - 1], [0, 1, 0]], F: [[c - 1, 1 - r, 1], [0, 0, 1]], R: [[1, 1 - r, 1 - c], [1, 0, 0]], B: [[1 - c, 1 - r, -1], [0, 0, -1]], L: [[-1, 1 - r, c - 1], [-1, 0, 0]], D: [[c - 1, -1, 1 - r], [0, -1, 0]] }[f];
    document.querySelector(`#pal button[data-c="${COL[M.PLACES[target[M.placeIndex(...pn)]].face]}"]`).click();
    document.querySelector(`#net button[data-f=${f}][data-r="${r}"][data-c="${c}"]`).click();
  }
  $('mCheck').click(); ck('paint and check', $('mMsg').className.includes('ok') && same(target));
  T('L2'); await idle(); ck('turn after painting', same(M.move(target, M.toPage('L2'))));
  $('diag').open = true; const at = M.move(target, M.toPage('L2'));
  T('F'); cube.turn('F'); await w(1600); await idle();
  ck('diagnostic finds an unannounced turn', /POLL found/.test($('diagLog').textContent) && same(['F', 'F'].map(M.toPage).reduce(M.move, at)));
  await w(1200); ck('no turn is counted twice', same(['F', 'F'].map(M.toPage).reduce(M.move, at)));
  window.__diag = $('diagLog').textContent; $('diag').open = false; $('diagLog').textContent = '';
  $('liveConnect').click(); ck('disconnect button', /Đã ngắt/.test($('liveStatus').textContent));
  localStorage.removeItem('rubik3-live-base');
  return res.join('\n');
}
