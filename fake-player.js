// Test helper: a simulated Xiaomi cube with a player who follows the race page by itself. In the console of a race page:
//   (await import('./fake-player.js')).play()        solves in about 20 seconds; play(8) in about 8
import { FakeCube } from './fake-cube.js';
import { toPage } from './cube-model.js';
import { flip } from './race.js?v=5';

const wait = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), shown = id => !$(id).hidden;
const own = Object.fromEntries([...'UDLRFB'].map(f => [flip(toPage(f)), f])); // competition hold -> the cube's own faces
const undo = m => m[1] === '2' ? m : m[1] ? m[0] : m + "'";

export function fakeCube() {
  const cube = new FakeCube(), view = u => new DataView(u.buffer), ch = new EventTarget(), device = new EventTarget();
  Object.assign(ch, { readValue: async () => view(cube.message()), startNotifications: async () => ch });
  device.gatt = { connected: false, async connect() { this.connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => ch }) }; },
    disconnect() { this.connected = false; device.dispatchEvent(new Event('gattserverdisconnected')); } };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => device } });
  /** m: a turn as written in the scramble */
  return { device, turn(m) { cube.turn(own[m[0]] + m.slice(1)); if (device.gatt.connected) { ch.value = view(cube.message()); ch.dispatchEvent(new Event('characteristicvaluechanged')); } } };
}
export async function play(seconds = 20) {
  const cube = fakeCube();
  while (true) {
    await wait(300);
    if (!shown('link')) { if (shown('smart')) $('smart').click(); else if (shown('main') && $('main').textContent.startsWith('Kết nối')) $('main').click(); continue; }
    if (!shown('turns')) continue;
    const turns = [...document.querySelectorAll('#turns li')].map(l => l.textContent);
    for (const m of turns) { cube.turn(m); await wait(60); }
    while (!/^(Sẵn sàng|Bắt đầu|Giữ)/.test($('main').textContent) || !shown('main')) await wait(100);
    $('main').click();
    while (!shown('clock') || !/look|hold/.test($('clock').className)) await wait(100); // the 15 seconds to look
    await wait(1500);
    for (const m of turns.reverse()) { cube.turn(undo(m)); await wait(seconds * 1000 / turns.length); }
    while (!shown('turns')) await wait(200); // the next game
  }
}
