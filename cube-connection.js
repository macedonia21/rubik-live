// Finds a smart cube over Bluetooth and follows it. Used by the lesson page (live.js) and the race page (race-page.js).
import { CUBE_SERVICE, CUBE_CHARACTERISTIC, parseMessage } from './giiker.js';
import { PLACES, SOLVED, Tracker } from './cube-model.js';
import { ASK_LAYOUT, GAN_COMMAND, GAN_COMPANIES, GAN_SERVICE, GAN_STATE, GanCipher, GanTracker, cleanMac, isGan, macFromAdvert, readMessage } from './gan.js?v=2';

const XIAOMI = 0x038f, MAC_KEY = 'rubik3-gan-mac';
const FILTERS = { filters: [{ manufacturerData: [{ companyIdentifier: XIAOMI }] }, { services: [CUBE_SERVICE] },
  { namePrefix: 'Gi' }, { namePrefix: 'Mi Smart' }, { namePrefix: 'Hi-' }, { namePrefix: 'GAN' }] };
const baseKey = d => isGan(d.name) ? 'rubik3-live-base-gan' : 'rubik3-live-base';
const bytes = v => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(' ');

function loadBase(d) {
  try { const b = JSON.parse(localStorage.getItem(baseKey(d))); if (Array.isArray(b) && b.length === 54 && new Set(b).size === 54 && b.every(v => SOLVED.includes(v))) return b; } catch {}
  return SOLVED;
}
function savedMacs() { try { return JSON.parse(localStorage.getItem(MAC_KEY)) || {}; } catch { return {}; } }
function saveMac(d, mac) { try { localStorage.setItem(MAC_KEY, JSON.stringify({ ...savedMacs(), [d.name]: mac || undefined })); } catch {} }

async function openGatt(d) {
  for (let i = 1; ; i++) {
    try { return await d.gatt.connect(); }
    catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 1000)); }
  }
}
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
function listen(d, ch, listener) {
  if (d.cubeListener) d.cubeListener.ch.removeEventListener('characteristicvaluechanged', d.cubeListener.listener);
  ch.addEventListener('characteristicvaluechanged', listener);
  d.cubeListener = { ch, listener };
}
// Listens to the cube -> its first position. Later messages go to `heard`.
async function openGan(d, server, mac, heard) {
  let service;
  try { service = await server.getPrimaryService(GAN_SERVICE); }
  catch (e) { if (e.name !== 'NotFoundError') throw e; throw new Error('Loại khối GAN này chưa được hỗ trợ. Trang hiện chỉ đọc được GAN i Carry 4.'); }
  const ch = await service.getCharacteristic(GAN_STATE), cipher = new GanCipher(mac);
  let first, waiting = new Promise(done => { first = done; });
  listen(d, ch, e => {
    const message = readMessage(cipher.decrypt(bytes(e.target.value)));
    if (!message) return;
    if (!first) heard(message);
    else if (message.layout) { first(message); first = null; }
  });
  await ch.startNotifications();
  // It sends its position every second anyway, so a refused request doesn't matter
  service.getCharacteristic(GAN_COMMAND).then(c => c.writeValue(cipher.encrypt(ASK_LAYOUT))).catch(() => {});
  return Promise.race([waiting, new Promise(done => setTimeout(done, 5000, null))]);
}

/** `on` holds what the page does with the news:
    status(kind, text)     a line for the user; kind is off, wait, ok or bad
    change()               connected or busy changed
    ready()                connected and the first position is known
    turn(moves, jumped, all)   page moves to play; jumped: turns were lost, so draw `layout` again; all: see GanTracker
    askMac(saved)          a GAN cube needs its MAC address: show a form and call giveMac()
    note(text)             a line for the diagnostic log */
export class CubeConnection {
  device = null; tracker = null; connected = false; busy = false;
  /** false when the cube's own position makes no sense, so only its turns can be followed */
  readable = false;
  /** the window that asks for the cube, and so keeps it; picked(device) tells it (keep-cube.js) */
  home = window; picked = () => {};
  #heard = new WeakSet();
  #on; #leaving = false; #waitingForMac = null; #polling = false; #lastState = ''; #lastHex = '';
  constructor(on) { this.#on = { note() {}, ...on }; }

  get layout() { return this.tracker.layout; }
  get solved() { return !!this.tracker && this.layout.every((home, i) => PLACES[home].face === PLACES[i].face); }
  /** The real cube looks like this now: correct the picture, and remember the correction */
  sync(layout) {
    this.tracker.setLayout(layout);
    try { localStorage.setItem(baseKey(this.device), JSON.stringify(this.tracker.base)); } catch {}
  }
  /** Hands the connected cube to another page */
  release() { this.connected = false; this.#on.change(); return this.device; }
  /** Goes on with a cube that another page of ours connected */
  async take(device) {
    if (!device) return;
    this.device = device; this.#hear(device);
    if (device.gatt.connected) await this.#connect(null, device); else { this.#on.change(); this.#on.status('off', 'Khối đã ngắt kết nối. Xoay khối rồi bấm “Kết nối lại”.'); }
  }
  #hear(d) {
    if (this.#heard.has(d)) return;
    this.#heard.add(d); d.addEventListener('gattserverdisconnected', () => { if (d === this.device) this.#lost(); });
  }
  disconnect() { this.#leaving = true; this.device.gatt.disconnect(); }
  /** Connects again to the last cube, or lets the user pick one. all: list every Bluetooth device */
  connect(all = false) { return this.#connect(all ? { acceptAllDevices: true } : this.device ? null : FILTERS); }
  /** -> false when the text isn't a MAC address */
  giveMac(text) {
    const mac = cleanMac(text), d = this.#waitingForMac;
    if (!mac) { this.#on.status('bad', 'Địa chỉ MAC phải có 12 ký tự 0–9 và A–F, ví dụ AB:12:34:56:78:9A.'); return false; }
    if (d) { saveMac(d, mac); this.#connect(null, d); }
    return true;
  }

  async #connect(options, chosen) {
    const { status, change } = this.#on;
    if (!window.isSecureContext) { status('bad', 'Trình duyệt chỉ cho dùng Bluetooth trên địa chỉ https hoặc localhost. Hãy mở trang bằng một trong hai địa chỉ đó.'); return; }
    if (!this.home.navigator.bluetooth) { status('bad', 'Trình duyệt này không hỗ trợ Bluetooth. Hãy mở trang bằng Chrome hoặc Edge.'); return; }
    this.busy = true; this.#leaving = false; this.#waitingForMac = null; change();
    let d = chosen || (options ? null : this.device);
    try {
      if (!d) {
        status('wait', 'Chọn khối Rubik trong cửa sổ của trình duyệt (thường hiện ngay dưới thanh địa chỉ)…');
        d = await this.home.navigator.bluetooth.requestDevice({ ...options, optionalServices: [CUBE_SERVICE, GAN_SERVICE],
          ...(canHearAdverts() && { optionalManufacturerData: GAN_COMPANIES }) }); // only needed to read a GAN cube's address from its announcements
        this.#hear(d); this.picked(d);
      }
      status('wait', 'Đang kết nối… Hãy xoay khối để khối không ngủ.');
      await (isGan(d.name) ? this.#openGan(d) : this.#openXiaomi(d));
    } catch (e) {
      this.connected = false;
      if (e.name === 'NotFoundError') status('off', 'Chưa chọn thiết bị. Nếu không thấy khối, hãy thử “Hiện mọi thiết bị”.');
      else { status('bad', 'Không kết nối được: ' + e.message); try { d?.gatt.disconnect(); } catch {} }
    } finally { this.busy = false; change(); }
  }
  async #openXiaomi(d) {
    const server = await openGatt(d);
    let ch;
    try { ch = await (await server.getPrimaryService(CUBE_SERVICE)).getCharacteristic(CUBE_CHARACTERISTIC); }
    catch (e) { if (e.name !== 'NotFoundError') throw e; throw new Error('Thiết bị này không phải khối Rubik Xiaomi/Giiker.'); }
    const t = new Tracker(loadBase(d));
    // Turns made while we are still reading the layout wait here
    let early = [];
    listen(d, ch, e => { const b = Uint8Array.from(bytes(e.target.value)); early ? early.push(b) : this.#xiaomiTurn(b); });
    await ch.startNotifications();
    const first = parseMessage(bytes(await ch.readValue()));
    early = []; // the layout just read already includes those turns
    if (!first) throw new Error('Khối gửi dữ liệu không đúng định dạng.');
    this.#stillThere(d);
    this.readable = t.start(first); this.#lastState = first.state.join(); this.#lastHex = '';
    this.#on.note('CONNECTED state ' + first.state.map(v => v.toString(16)).join('') + (first.encrypted ? ' scrambled' : ' plain') + (this.readable ? '' : ' UNREADABLE'));
    this.#start(d, t);
    const waiting = early; early = null; waiting.forEach(b => this.#xiaomiTurn(b));
    this.#on.status('ok', this.readable ? 'Đã kết nối. Xoay khối thật, khối 3D sẽ xoay theo.' : 'Đã kết nối, nhưng không đọc được vị trí các màu. Hãy đồng bộ bên dưới.');
  }
  // A GAN cube's messages can only be read with its MAC address
  async #openGan(d) {
    const mac = savedMacs()[d.name] || await announcedMac(d);
    if (!mac) { this.#askMac(d, 'Khối GAN cần địa chỉ MAC để đọc dữ liệu. Hãy nhập địa chỉ bên dưới.'); return; }
    const server = await openGatt(d), t = new GanTracker(loadBase(d));
    let early = [];
    const first = await openGan(d, server, mac, m => { early ? early.push(m) : this.#ganTurn(m); });
    this.#stillThere(d);
    if (!first) {
      d.gatt.disconnect();
      this.#askMac(d, 'Đã kết nối nhưng không đọc được dữ liệu. Địa chỉ MAC có thể sai: hãy kiểm tra rồi thử lại.');
      return;
    }
    saveMac(d, mac);
    this.readable = t.start(first);
    this.#on.note('CONNECTED ' + d.name);
    this.#start(d, t);
    const waiting = early; early = null; waiting.forEach(m => this.#ganTurn(m));
    this.#on.status('ok', 'Đã kết nối. Xoay khối thật, khối 3D sẽ xoay theo.');
  }
  #stillThere(d) { if (!d.gatt.connected) throw new Error('Khối đã ngắt kết nối. Hãy xoay khối rồi thử lại.'); }
  #start(d, tracker) { this.device = d; this.tracker = tracker; this.connected = true; this.#on.ready(); }
  #askMac(d, text) { this.#waitingForMac = d; this.#on.askMac(savedMacs()[d.name] || ''); this.#on.status('wait', text); }
  #lost() {
    if (!this.connected) return;
    this.connected = false; this.#on.change();
    this.#on.status(this.#leaving ? 'off' : 'bad', this.#leaving ? 'Đã ngắt kết nối.' : 'Khối đã ngắt kết nối (có thể đang ngủ). Xoay khối rồi bấm “Kết nối lại”.');
  }

  #ganTurn(message) {
    const { moves, jumped, all } = this.tracker.update(message);
    if (message.move || jumped) this.#on.note(`${message.move ? 'turn #' + message.serial + ' ' + message.move : 'position differs'} | screen ${jumped ? 'REDRAW ' + (all ? 'found ' + all.filter(t => !t[1]).map(t => t[0]).join(' ') : 'turns unknown') : moves.join(' ') || 'no change'}`);
    this.#on.turn(moves, jumped, all);
  }
  #xiaomiTurn(raw, source = 'event') {
    const message = parseMessage(raw);
    if (!message) { this.#on.note(source + ' UNREADABLE ' + hex(raw)); return; }
    const { moves, jumped } = this.tracker.update(message);
    this.#lastState = message.state.join();
    if (hex(raw) !== this.#lastHex) this.#on.note(source + ' ' + hex(raw) + ' | cube says ' + (message.recent.join(' ') || '-') + ' | screen ' + (jumped ? 'REDRAW' : moves.join(' ') || 'no change') + (this.tracker.usesMovesOnly ? ' | turns only' : ''));
    this.#lastHex = hex(raw);
    this.#on.turn(moves, jumped);
  }
  /** Asks a Xiaomi cube for its position, to find turns it never announced. A GAN cube sends its position every second by itself */
  async poll() {
    if (!this.connected || isGan(this.device.name) || this.#polling) return;
    this.#polling = true;
    try {
      const raw = Uint8Array.from(bytes(await this.device.cubeListener.ch.readValue()));
      const m = parseMessage(raw);
      // Reading also fires the normal event in Chrome, so give that a moment to be handled first
      await new Promise(r => setTimeout(r, 50));
      if (this.connected && m && m.state.join() !== this.#lastState) { this.#on.note('POLL found a turn that was never announced'); this.#xiaomiTurn(raw, 'poll'); }
    } catch (e) { this.#on.note('POLL failed: ' + e.message); }
    this.#polling = false;
  }
}
