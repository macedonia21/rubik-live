// Connects the real cube and keeps the page's 3D cube in step with it.
import { CUBE_SERVICE, CUBE_CHARACTERISTIC, parseMessage } from './giiker.js';
import { PLACES, SOLVED, Tracker, placeIndex } from './cube-model.js';
import { ASK_LAYOUT, GAN_COMMAND, GAN_COMPANIES, GAN_SERVICE, GAN_STATE, GanCipher, GanTracker, cleanMac, isGan, macFromAdvert, readMessage } from './gan.js';

const V = window.RubikView, $ = id => document.getElementById(id);
const XIAOMI = 0x038f, MAC_KEY = 'rubik3-gan-mac';
const baseKey = d => isGan(d.name) ? 'rubik3-live-base-gan' : 'rubik3-live-base';
const COLOUR = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };          // page face -> sticker colour
const FACE_OF = { Y: 'U', W: 'D', G: 'F', B: 'B', O: 'R', R: 'L' };
let device = null, tracker = null, connected = false, busy = false, painting = false, missed = false, leaving = false;

const isCentre = t => t.p.filter(v => v === 0).length === 2;
function loadBase(d) {
  try { const b = JSON.parse(localStorage.getItem(baseKey(d))); if (Array.isArray(b) && b.length === 54 && new Set(b).size === 54 && b.every(v => SOLVED.includes(v))) return b; } catch {}
  return SOLVED;
}
function saveBase() { try { localStorage.setItem(baseKey(device), JSON.stringify(tracker.base)); } catch {} }

const stickersOf = layout => layout.map((home, i) => ({ p: [...PLACES[i].p], n: [...PLACES[i].n], c: COLOUR[PLACES[home].face], h: [...PLACES[home].p] }));

// Whole-cube turns that bring yellow back on top and green to the front
function uprightMoves(state) {
  const ok = s => ['Y0,1,0', 'G0,0,1'].every(w => s.some(t => isCentre(t) && t.c + t.n.map(v => v + 0).join() === w));
  let level = [[]];
  for (let depth = 0; depth < 4; depth++) {
    const next = [];
    for (const seq of level) {
      const s = V.copy(state); seq.forEach(m => V.turn(s, m));
      if (ok(s)) return seq;
      for (const m of ['x', 'y', 'z', "x'", "y'", "z'"]) next.push([...seq, m]);
    }
    level = next;
  }
  return [];
}
const undo = seq => [...seq].reverse().map(V.invert);

// Redraw from the tracked layout, keeping the way the user is holding the cube
function redraw(upright = false) {
  const s = stickersOf(tracker.layout);
  if (!upright) undo(uprightMoves(V.predicted())).forEach(m => V.turn(s, m));
  painting = false; missed = false;
  V.setState(s); showSolved();
}
function showSolved() {
  const done = tracker && !painting && tracker.layout.every((home, i) => PLACES[home].face === PLACES[i].face);
  $('liveSolved').hidden = !connected || !done;
}
function status(kind, text) { $('liveDot').className = 'dot ' + kind; $('liveStatus').textContent = text; }
function controls() {
  $('liveConnect').disabled = busy; $('liveAll').disabled = busy || connected;
  $('liveConnect').textContent = connected ? 'Ngắt kết nối' : device ? 'Kết nối lại' : 'Kết nối khối thật';
  $('liveTop').textContent = connected ? '● Đã kết nối' : 'Kết nối khối thật';
  $('liveSync').hidden = !connected;
  // On-screen face turns would put the picture out of step with the real cube
  document.querySelectorAll('#pad button').forEach(b => { b.disabled = connected && !/^[xyz]/.test(b.dataset.m || ''); });
}

// Diagnostic: records what the cube sends, and asks for its position every second while open
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(' ');
function note(text) {
  if (!$('diag').open) return;
  $('diagLog').textContent += new Date().toLocaleTimeString('en-GB') + '  ' + text + '\n';
  $('diagLog').scrollTop = $('diagLog').scrollHeight;
}
let polling = false;
setInterval(async () => {
  if (!connected || isGan(device.name) || !$('diag').open || polling) return; // a GAN cube sends its position every second by itself
  polling = true;
  const ch = device.cubeListener.ch;
  try {
    const raw = Uint8Array.from(bytes(await ch.readValue()));
    const m = parseMessage(raw);
    // Reading also fires the normal event in Chrome, so give that a moment to be handled first
    await new Promise(r => setTimeout(r, 50));
    if (connected && m && m.state.join() !== lastState) { note('POLL found a turn that was never announced'); onTurn(raw, 'poll'); }
  } catch (e) { note('POLL failed: ' + e.message); }
  polling = false;
}, 1000);
let lastState = '', lastHex = '';

function onGanTurn(message) {
  const { moves, jumped } = tracker.update(message);
  if (message.move || jumped) note(`${message.move ? 'turn #' + message.serial + ' ' + message.move : 'position differs'} | screen ${jumped ? 'REDRAW' : moves.join(' ') || 'no change'}`);
  show(moves, jumped);
}

function onTurn(raw, source = 'event') {
  const message = parseMessage(raw);
  if (!message) { note(source + ' UNREADABLE ' + hex(raw)); return; }
  const { moves, jumped } = tracker.update(message);
  lastState = message.state.join();
  if (hex(raw) !== lastHex) note(source + ' ' + hex(raw) + ' | cube says ' + (message.recent.join(' ') || '-') + ' | screen ' + (jumped ? 'REDRAW' : moves.join(' ') || 'no change') + (tracker.usesMovesOnly ? ' | turns only' : ''));
  lastHex = hex(raw);
  show(moves, jumped);
}
function show(moves, jumped) {
  if (!V.isMine()) { if (moves.length || jumped) missed = true; return; }
  if (jumped) {
    if (painting) V.message(false, 'Mất tín hiệu vài nước xoay. Hãy tô lại từ đầu.');
    redraw(); return;
  }
  if (!moves.length) return;
  // Too far behind (for example the window was hidden): catch up at once
  if (!painting && V.waiting() + moves.length > 8) { redraw(); return; }
  for (const m of moves) {
    // Turn the face with that centre colour, wherever it is on screen now
    const centre = V.predicted().find(t => isCentre(t) && t.c === COLOUR[m[0]]);
    const face = FACE_OF_NORMAL[centre.n.map(v => v + 0).join()];
    V.play(face + m.slice(1), V.waiting() > 2 ? 60 : 150);
  }
  showSolved();
}
const FACE_OF_NORMAL = Object.fromEntries(PLACES.map(s => [s.n.join(), s.face]));

async function openGatt(d) {
  for (let i = 1; ; i++) {
    try { return await d.gatt.connect(); }
    catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 1000)); }
  }
}
const bytes = v => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);

/* ---------- GAN: its messages can only be read with the cube's MAC address ---------- */
let waitingForMac = null;
function savedMacs() { try { return JSON.parse(localStorage.getItem(MAC_KEY)) || {}; } catch { return {}; } }
function saveMac(d, mac) { try { localStorage.setItem(MAC_KEY, JSON.stringify({ ...savedMacs(), [d.name]: mac || undefined })); } catch {} }
// Chrome only tells pages the address when its experimental web features are on
const canHearAdverts = () => typeof window.BluetoothDevice?.prototype.watchAdvertisements === 'function';
function announcedMac(d) {
  if (!canHearAdverts()) return null;
  return new Promise(done => {
    const stop = new AbortController(), end = mac => { clearTimeout(timer); d.removeEventListener('advertisementreceived', heard); stop.abort(); done(mac); };
    const heard = e => end(macFromAdvert(e.manufacturerData)), timer = setTimeout(end, 6000, null);
    d.addEventListener('advertisementreceived', heard);
    d.watchAdvertisements({ signal: stop.signal }).catch(() => end(null));
  });
}
function askMac(d, text) {
  waitingForMac = d; $('ganForm').hidden = false; $('ganMac').value = savedMacs()[d.name] || ''; $('ganMac').focus();
  status('wait', text);
}
// Listens to the cube -> its first position. Later messages go to `heard`.
async function openGan(d, server, mac, heard) {
  let service;
  try { service = await server.getPrimaryService(GAN_SERVICE); }
  catch (e) { if (e.name !== 'NotFoundError') throw e; throw new Error('Loại khối GAN này chưa được hỗ trợ. Trang hiện chỉ đọc được GAN i Carry 4.'); }
  const ch = await service.getCharacteristic(GAN_STATE), cipher = new GanCipher(mac);
  let first, waiting = new Promise(done => { first = done; });
  const listener = e => {
    const message = readMessage(cipher.decrypt(bytes(e.target.value)));
    if (!message) return;
    if (!first) heard(message);
    else if (message.layout) { first(message); first = null; }
  };
  if (d.cubeListener) d.cubeListener.ch.removeEventListener('characteristicvaluechanged', d.cubeListener.listener);
  ch.addEventListener('characteristicvaluechanged', listener);
  d.cubeListener = { ch, listener };
  await ch.startNotifications();
  // It sends its position every second anyway, so a refused request doesn't matter
  service.getCharacteristic(GAN_COMMAND).then(c => c.writeValue(cipher.encrypt(ASK_LAYOUT))).catch(() => {});
  return Promise.race([waiting, new Promise(done => setTimeout(done, 5000, null))]);
}

async function connect(options, chosen) {
  V.openMine();
  if (!window.isSecureContext) { status('bad', 'Trình duyệt chỉ cho dùng Bluetooth trên địa chỉ https hoặc localhost. Hãy mở trang bằng một trong hai địa chỉ đó.'); return; }
  if (!navigator.bluetooth) { status('bad', 'Trình duyệt này không hỗ trợ Bluetooth. Hãy mở trang bằng Chrome hoặc Edge.'); return; }
  busy = true; leaving = false; controls();
  let d = chosen || (options ? null : device);
  waitingForMac = null; $('ganForm').hidden = true;
  try {
    if (!d) {
      status('wait', 'Chọn khối Rubik trong cửa sổ của trình duyệt (thường hiện ngay dưới thanh địa chỉ)…');
      d = await navigator.bluetooth.requestDevice({ ...options, optionalServices: [CUBE_SERVICE, GAN_SERVICE],
        ...(canHearAdverts() && { optionalManufacturerData: GAN_COMPANIES }) }); // only needed to read a GAN cube's address from its announcements
      d.addEventListener('gattserverdisconnected', () => { if (d === device) lost(); });
    }
    status('wait', 'Đang kết nối… Hãy xoay khối để khối không ngủ.');
    if (isGan(d.name)) { await connectGan(d); return; }
    const server = await openGatt(d);
    let ch;
    try { ch = await (await server.getPrimaryService(CUBE_SERVICE)).getCharacteristic(CUBE_CHARACTERISTIC); }
    catch (e) { if (e.name !== 'NotFoundError') throw e; throw new Error('Thiết bị này không phải khối Rubik Xiaomi/Giiker.'); }
    const t = new Tracker(loadBase(d));
    // Turns made while we are still reading the layout wait here
    let early = [];
    const listener = e => { const b = Uint8Array.from(bytes(e.target.value)); early ? early.push(b) : onTurn(b); };
    if (d.cubeListener) d.cubeListener.ch.removeEventListener('characteristicvaluechanged', d.cubeListener.listener);
    ch.addEventListener('characteristicvaluechanged', listener);
    d.cubeListener = { ch, listener };
    await ch.startNotifications();
    const first = parseMessage(bytes(await ch.readValue()));
    early = []; // the layout just read already includes those turns
    if (!first) throw new Error('Khối gửi dữ liệu không đúng định dạng.');
    if (!d.gatt.connected) throw new Error('Khối đã ngắt kết nối. Hãy xoay khối rồi thử lại.');
    device = d; tracker = t; connected = true;
    const readable = t.start(first); lastState = first.state.join(); lastHex = '';
    note('CONNECTED state ' + first.state.map(v => v.toString(16)).join('') + (first.encrypted ? ' scrambled' : ' plain') + (readable ? '' : ' UNREADABLE'));
    redraw();
    const waiting = early; early = null; waiting.forEach(onTurn);
    status('ok', readable ? 'Đã kết nối. Xoay khối thật, khối 3D sẽ xoay theo.' : 'Đã kết nối, nhưng không đọc được vị trí các màu. Hãy đồng bộ bên dưới.');
  } catch (e) {
    connected = false;
    if (e.name === 'NotFoundError') status('off', 'Chưa chọn thiết bị. Nếu không thấy khối, hãy thử “Hiện mọi thiết bị”.');
    else { status('bad', 'Không kết nối được: ' + e.message); try { d?.gatt.disconnect(); } catch {} }
  } finally { busy = false; controls(); showSolved(); }
}
async function connectGan(d) {
  const mac = savedMacs()[d.name] || await announcedMac(d);
  if (!mac) { askMac(d, 'Khối GAN cần địa chỉ MAC để đọc dữ liệu. Hãy nhập địa chỉ bên dưới.'); return; }
  const server = await openGatt(d), t = new GanTracker(loadBase(d));
  let early = [];
  const first = await openGan(d, server, mac, m => { early ? early.push(m) : onGanTurn(m); });
  if (!d.gatt.connected) throw new Error('Khối đã ngắt kết nối. Hãy xoay khối rồi thử lại.');
  if (!first) {
    d.gatt.disconnect();
    askMac(d, 'Đã kết nối nhưng không đọc được dữ liệu. Địa chỉ MAC có thể sai: hãy kiểm tra rồi thử lại.');
    return;
  }
  saveMac(d, mac);
  device = d; tracker = t; connected = true; t.start(first);
  note('CONNECTED ' + d.name);
  redraw();
  const waiting = early; early = null; waiting.forEach(onGanTurn);
  status('ok', 'Đã kết nối. Xoay khối thật, khối 3D sẽ xoay theo.');
}
function lost() {
  if (!connected) return;
  connected = false; painting = false; controls(); showSolved();
  status(leaving ? 'off' : 'bad', leaving ? 'Đã ngắt kết nối.' : 'Khối đã ngắt kết nối (có thể đang ngủ). Xoay khối rồi bấm “Kết nối lại”.');
}
const FILTERS = { filters: [{ manufacturerData: [{ companyIdentifier: XIAOMI }] }, { services: [CUBE_SERVICE] },
  { namePrefix: 'Gi' }, { namePrefix: 'Mi Smart' }, { namePrefix: 'Hi-' }, { namePrefix: 'GAN' }] };

$('liveConnect').onclick = () => {
  if (connected) { leaving = true; device.gatt.disconnect(); }
  else connect(device ? null : FILTERS);
};
$('ganForm').onsubmit = e => {
  e.preventDefault();
  const mac = cleanMac($('ganMac').value), d = waitingForMac;
  if (!mac) { status('bad', 'Địa chỉ MAC phải có 12 ký tự 0–9 và A–F, ví dụ AB:12:34:56:78:9A.'); return; }
  if (d) { saveMac(d, mac); connect(null, d); }
};
$('liveAll').onclick = () => connect({ acceptAllDevices: true });
$('liveTop').onclick = () => { if (connected) V.openMine(), returned(); else connect(device ? null : FILTERS); };
$('liveSync').onclick = () => {
  tracker.setLayout(SOLVED); saveBase(); redraw(true);
  V.message(true, 'Đã đồng bộ: khối 3D bắt đầu từ trạng thái đã giải.');
};

// These run after the page's own handlers for the same buttons
function returned() { if (connected && V.isMine() && (missed || !painting)) redraw(); }
$('tabs').addEventListener('click', returned);
$('cubeType').addEventListener('change', returned);
$('mSolved').addEventListener('click', () => { if (connected) $('liveSync').click(); });
$('mClear').addEventListener('click', () => {
  if (!connected) return;
  const s = V.copy(V.state()); uprightMoves(s).forEach(m => V.turn(s, m)); V.setState(s);
  painting = true; showSolved();
  V.message(true, 'Đã xoá. Cầm khối với tâm vàng ở trên, tâm xanh lá ở trước, rồi tô từng ô.');
});
$('net').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (connected && b && !b.classList.contains('ctr')) { painting = true; showSolved(); }
});
// Checking a painted cube also makes it the new starting point
$('mCheck').onclick = () => {
  if (!connected) { V.check(); return; }
  V.settle();
  const s = V.copy(V.state()); uprightMoves(s).forEach(m => V.turn(s, m)); V.setState(s);
  if (!V.check()) return;
  const layout = [];
  const byPlace = new Map(V.state().map(t => [placeIndex(t.p, t.n), t]));
  for (const [i, t] of byPlace) {
    const face = FACE_OF[t.c];
    layout[i] = PLACES.findIndex(s => s.face === face && s.p.join() === t.h.map(v => v + 0).join());
  }
  if (new Set(layout).size !== 54 || layout.includes(-1)) { V.message(false, 'Không đọc được khối đã tô. Hãy kiểm tra lại.'); return; }
  tracker.setLayout(layout); saveBase(); redraw();
  V.message(true, 'Khối hợp lệ. Đã đồng bộ khối 3D với khối thật.');
};
controls();
$('diagMark').onclick = () => note('---- ' + ($('diagMark').dataset.n = +($('diagMark').dataset.n || 0) + 1) + ' ----');
$('diagCopy').onclick = async () => {
  await navigator.clipboard.writeText($('diagLog').textContent);
  $('diagCopy').textContent = 'Đã chép'; setTimeout(() => { $('diagCopy').textContent = 'Chép nhật ký'; }, 1500);
};
