// The race page. Alone, any cube: scramble it as shown and time it with the spacebar.
// A smart cube: the page also checks the scramble, gives time to look, and starts and stops the clock itself.
// In an online room (room.js) two players with smart cubes get the same scramble and the same countdown.
import { CubeConnection } from './cube-connection.js';
import { SOLVED, move } from './cube-model.js';
import { CubeView } from './cube-view.js?v=2';
import { Race, addTurn, clockText, flip } from './race.js?v=3';
import { GAVE_UP, Room, cleanName, outcome, readCode, scrambled } from './room.js?v=3';
import { Stopwatch, addTime, loadTimes, removeTime, summary } from './times.js';

const $ = id => document.getElementById(id), now = () => performance.now();
let race = null, scramble = '', said = ['off', ''], askingMac = false, view = null;
let plain = true, watch = new Stopwatch(), latest = null; // plain: the spacebar timer. latest: the time just added to the list
const timing = () => plain && !conn.busy && !askingMac;
let room = null, pressed = false, entering = false; // pressed: Ready was pressed in this room and still counts
try {
  view = new CubeView($('cube')); const canvas = $('cube').querySelector('canvas'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Khối Rubik 3D');
  $('back').onclick = () => view.back(); $('home').onclick = () => view.home();
} catch { $('views').remove(); $('cube').textContent = 'Không hiện được khối 3D trên trình duyệt này.'; }

const conn = new CubeConnection({
  status(kind, text) {
    said = [kind, text];
    if (text === 'Đã ngắt kết nối.' && !room) usePlain(); else render();
  },
  change() { if (conn.busy) askingMac = false; follow(); render(); },
  askMac(saved) { askingMac = true; $('mac').value = saved; render(); $('mac').focus(); },
  ready() {
    plain = false;
    if (conn.readable) moved([]);
    if (race && (!race.guide.fix || race.stage === 'scrambling' && !race.guide.done)) restart(); else follow(); // not part-way through the scramble: it starts from a solved cube
    view?.show(conn.layout); render();
  },
  turn(moves, jumped) {
    if (!moves.length && !jumped) return;
    moved(moves); view?.show(conn.layout, moves);
    follow(); render();
  },
});

// The cube is somewhere new, after these turns, or with none after turns were missed
function moved(moves) {
  const before = race?.stage;
  race?.cube(conn.layout, moves, now());
  if (room && ['solving', 'finished'].includes(race?.stage) && before !== 'finished') room.turns(race.turns);
  if (race?.stage === 'finished' && before !== 'finished') { keep(race.time); room?.finish(race.time); }
}

/* ---------- Scrambles, one ahead so the next one is there at once ---------- */
const maker = new Worker('scramble-worker.js');
const make = () => new Promise((done, failed) => { maker.onmessage = e => done(e.data); maker.onerror = failed; maker.postMessage(''); });
let ahead = make();
async function newRace() {
  if (room) { room.next(await ahead); ahead = make(); ahead.catch(() => {}); return; }
  race = null; latest = null; watch = new Stopwatch(); render();
  let mine; try { mine = await ahead; } catch { said = ['bad', 'Không tạo được công thức xáo trộn. Hãy tải lại trang.']; render(); return; }
  if (room) return; // joined a room meanwhile: its race has begun. This scramble stays for later
  scramble = mine; ahead = make(); ahead.catch(() => {});
  restart();
}
function restart() {
  race = new Race(scramble, !plain && conn.tracker ? conn.layout : SOLVED);
  if (plain && !room) view?.show(race.guide.turns.reduce(move, SOLVED)); // what the cube should look like once scrambled
  render();
}
function usePlain() { plain = true; askingMac = false; said = ['off', '']; watch = new Stopwatch(); if (race?.stage === 'finished') newRace(); else if (race) restart(); else render(); }

/* ---------- The online room ---------- */
let game = 0; // the game number `race` belongs to
// Keeps this page's race and the room in step. Called after every turn and every change in the room
function follow() {
  if (!room?.game) return;
  if (room.game.n !== game) { game = room.game.n; scramble = room.game.scramble; pressed = false; latest = null; restart(); }
  if (!race) return;
  if (room.mine.time != null) { if (race.stage !== 'finished') race.end(room.mine.time === GAVE_UP ? null : room.mine.time, now()); return; }
  const began = room.startedAt, going = ['countdown', 'inspecting', 'solving'].includes(race.stage);
  const able = () => race.stage === 'ready' && conn.connected;
  // Came back, or came in, after the other player finished: this game can't start any more
  if (room.theirs?.time != null && !going && race.stage !== 'finished') { if (!calling) { pressed = false; calling = true; room.finish(GAVE_UP).finally(() => { calling = false; }); } return; }
  if (began != null) {
    if (race.stage === 'finished' || going) return;
    // Not on the scramble (any more): an early turn, a lost cube, or a page that was loaded again
    if (pressed && able()) race.begin(began); else if (!calling) { pressed = false; calling = true; room.cancelStart().finally(() => { calling = false; }); }
    return;
  }
  if (going) race.recall(now());
  if (pressed && !able() && race.stage !== 'finished') { pressed = false; room.ready(false); }
}
let calling = false;
// The opponent's cube, small, turn by turn as they come in
let rivalView = null, rival = { key: '', count: 0, layout: SOLVED };
function showRival() {
  const p = room?.theirs, on = !!p && room.game.startAt != null && !$('rival').dataset.broken;
  $('rival').hidden = !on; if (!on) { rival.key = ''; return; }
  if (!rivalView) try { rivalView = new CubeView($('rivalCube')); } catch { $('rival').dataset.broken = 1; $('rival').hidden = true; return; }
  put('rivalName', p.name);
  const key = `${room.code}/${room.game.n}/${p.uid}`;
  if (rival.key !== key || p.turns.length < rival.count) { rival = { key, count: 0, layout: scrambled(room.game.scramble) }; rivalView.home(); rivalView.show(rival.layout); }
  const more = p.turns.slice(rival.count).map(t => t.m); if (!more.length) return;
  rival.layout = more.reduce(move, rival.layout); rival.count = p.turns.length; rivalView.show(rival.layout, more);
}
const enter = async open => {
  entering = true; roomError(''); render();
  try {
    room = await open({ change() { if (room) { follow(); render(); } }, lost() { room = null; leftRoom('Chỗ của bạn trong phòng đã có người khác.'); } });
    plain = false; game = 0; latest = null; watch = new Stopwatch(); history.replaceState(null, '', room.link); $('rooms').close(); follow();
  } catch (e) {
    console.warn(e);
    roomError({ missing: 'Không có phòng này. Hãy kiểm tra lại mã phòng.', full: 'Phòng đã đủ hai người. Nếu bạn vừa đóng trang, hãy chờ một phút rồi thử lại.' }[e.code] ?? 'Không vào được phòng. Hãy kiểm tra mạng rồi thử lại.');
    if (!$('rooms').open) $('rooms').showModal();
  }
  entering = false; render();
};
function leftRoom(text = '') {
  history.replaceState(null, '', location.pathname); plain = !conn.connected; pressed = false; said = text ? ['bad', text] : conn.connected ? said : ['off', '']; newRace();
}
function roomError(text) { $('roomError').hidden = !text; $('roomError').textContent = text; }
function askRoom(code = '') {
  try { $('name').value ||= localStorage.getItem('rubik3-name') || ''; } catch {}
  $('code').value = code; roomError(''); $('rooms').showModal(); ($('name').value ? code ? $('join') : $('create') : $('name')).focus();
}
function myName() {
  const name = cleanName($('name').value);
  if (!name) { roomError('Hãy nhập tên của bạn.'); $('name').focus(); return ''; }
  try { localStorage.setItem('rubik3-name', name); } catch {}
  return name;
}
const STATE = { win: 'Bạn thắng!', lose: 'Bạn thua ván này.', tie: 'Hoà!', none: 'Cả hai đều bỏ cuộc.' };
const timeText = ms => ms === GAVE_UP ? 'bỏ cuộc' : clockText(ms);
function playerText(p) {
  if (!p) return 'chưa vào phòng';
  if (p.time != null) return timeText(p.time) + (p.unverified ? ' (chưa xác minh)' : '');
  if (!p.online) return 'mất kết nối';
  return room.game.startAt ? 'đang giải' : p.ready ? 'sẵn sàng' : 'đang chuẩn bị';
}
function renderRoom() {
  $('room').hidden = !room; showRival(); if (!room) return;
  put('score', room.theirs ? `Tỉ số ${room.mine.wins} – ${room.theirs.wins}` : null);
  put('roomCode', 'Phòng ' + room.code); put('roomNet', room.online ? null : 'Mất mạng, đang kết nối lại…');
  for (const [id, p, name] of [['me', room.mine, `${room.mine.name} (bạn)`], ['them', room.theirs, room.theirs?.name ?? 'Đối thủ']]) {
    put(id, `${name}: ${playerText(p)}`); $(id).className = p?.time != null ? 'done' : p?.ready ? 'ok' : ''; $(id).title = p?.unverified ? 'Trang không nhận đủ các nước xoay để kiểm tra lần giải này, thường do khối bị ngắt kết nối giữa chừng.' : '';
  }
}

/* ---------- Personal times ---------- */
function keep(ms) {
  const best = summary(loadTimes()).best;
  latest = { ms, at: Date.now(), scramble };
  latest.kept = addTime({ ...latest }); latest.record = best != null && ms < best;
}
function resultText() {
  if (!latest) return 'Đã xoá lần này.';
  if (!latest.kept) return 'Trình duyệt không cho lưu thời gian này.';
  const { best, five } = summary(loadTimes());
  return `Kỷ lục: ${clockText(best)}` + (five ? ` · Trung bình 5 lần gần nhất: ${clockText(five)}` : '');
}
function showTimes() {
  const times = loadTimes(), { best, five } = summary(times);
  $('timesSub').textContent = times.length ? `${times.length} lần giải · Kỷ lục ${clockText(best)}` + (five ? ` · Trung bình 5 lần gần nhất ${clockText(five)}` : '') : 'Chưa có lần giải nào.';
  $('list').replaceChildren(...times.reverse().map(t => {
    const li = document.createElement('li'), ms = document.createElement('b'), at = document.createElement('time'), x = document.createElement('button');
    ms.textContent = clockText(t.ms); if (t.ms === best) { ms.className = 'top1'; ms.title = 'Kỷ lục'; }
    at.textContent = new Date(t.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }); if (t.scramble) li.title = t.scramble;
    x.textContent = 'Xoá'; x.setAttribute('aria-label', 'Xoá ' + ms.textContent);
    x.onclick = () => { // asks once more, on the button itself
      if (!x.className) { x.className = 'sure'; x.textContent = 'Xoá thật?'; return; }
      removeTime(t.at); if (latest?.at === t.at) latest = null; showTimes(); render();
    };
    li.append(ms, at, x); return li;
  }));
}

/* ---------- What the page shows ---------- */
const HOLD = 'Giữ rồi thả để bắt đầu';
function put(id, text) { $(id).hidden = text == null; if (text != null && $(id).textContent !== text) $(id).textContent = text; }
function say(text, kind = '') { put('say', text); $('say').className = 'say ' + kind; }
function render() {
  const on = conn.connected && conn.readable, stage = race?.stage, byHand = timing(), running = byHand ? watch.stage === 'running' : ['inspecting', 'solving'].includes(stage), over = byHand ? watch.stage === 'stopped' : stage === 'finished';
  const show = { clock: false, fix: null, turns: false, sub: null, main: null, sync: false, skip: false, smart: false, plain: false };
  $('link').hidden = !conn.connected; $('link').disabled = running;
  const waiting = room && !room.theirs?.online && !over && !running, result = room && over ? outcome(room.mine.time, room.theirs?.time) : null;
  if (byHand) {
    if (!race) say(said[0] === 'bad' ? said[1] : 'Đang tạo công thức xáo trộn…', said[0] === 'bad' ? 'bad' : '');
    else if (watch.stage === 'holding') { say('Thả ra để bắt đầu.', 'ok'); show.clock = true; show.main = HOLD; }
    else if (running) { say('Giải đi!'); show.clock = true; show.sub = 'Bấm phím cách hoặc chạm vào màn hình để dừng.'; }
    else if (over) { say(latest?.record ? 'Kỷ lục mới!' : 'Xong!', 'ok'); show.clock = true; show.sub = resultText(); show.main = 'Ván mới'; }
    else {
      const failed = said[1] && said[0] !== 'ok';
      say(failed ? said[1] : 'Xáo trộn khối theo công thức này, cho tới khi giống khối 3D.', said[0] === 'bad' ? 'bad' : '');
      show.turns = show.skip = show.smart = true; show.main = HOLD;
      show.sub = 'Cầm khối: trắng ở trên, xanh lá ở trước. Giữ phím cách rồi thả ra để bắt đầu, bấm lần nữa để dừng.';
    }
  } else if (!conn.connected && !over) {
    show.plain = !conn.busy && !running && !room;
    const lost = conn.device && !conn.busy;
    say((room && said[0] === 'off' ? '' : said[1]) || 'Kết nối khối Rubik thông minh của bạn để bắt đầu.', said[0] === 'bad' ? 'bad' : '');
    if (running) { show.clock = true; show.sub = 'Đồng hồ vẫn chạy. Kết nối lại để tính tiếp.'; }
    else if (!said[1]) show.sub = 'Dùng được khối Xiaomi/Giiker và GAN i Carry 4. Tắt Bluetooth trên điện thoại trước khi kết nối.';
    show.main = conn.busy ? null : lost ? 'Kết nối lại' : 'Kết nối khối';
  } else if (conn.connected && !on) say('Trang không đọc được vị trí các mảnh trên khối này, nên không tính giờ được. Hãy dùng khối khác.', 'bad');
  else if (!race) say(said[0] === 'bad' ? said[1] : 'Đang tạo công thức xáo trộn…', said[0] === 'bad' ? 'bad' : '');
  else if (stage === 'unsolved') { say('Hãy giải xong khối của bạn trước.'); show.sub = 'Khối thật đã giải mà khối 3D bên dưới thì chưa? Bấm “Khối của tôi đã giải xong”.'; show.sync = true; }
  else if (stage === 'scrambling') {
    const g = race.guide; show.turns = true;
    if (!g.fix) { say('Trang bị lỡ vài nước xoay. Hãy giải xong khối rồi bấm nút bên dưới.', 'bad'); show.sync = true; show.turns = false; }
    else if (g.fix.length) { say(race.early ? 'Bạn xoay khi chưa hết đếm ngược. Hãy xoay lại:' : 'Chưa đúng. Hãy xoay lại:', 'bad'); show.fix = g.fix.map(flip).join(' '); show.sync = g.fix.length > 2; }
    else {
      say(race.early ? 'Bạn xoay khi chưa hết đếm ngược. Hãy xoay tiếp theo công thức.' : g.half ? 'Xoay mặt này thêm một lần nữa.' : g.done ? 'Xoay tiếp theo công thức.' : 'Xáo trộn khối theo công thức này.', race.early ? 'bad' : '');
      show.sub = 'Cầm khối: trắng ở trên, xanh lá ở trước.';
      if (!g.done && !g.half && !room) show.skip = true;
    }
  } else if (stage === 'ready' && pressed) { say(waiting ? 'Bạn đã sẵn sàng. Hãy gửi link phòng cho đối thủ.' : 'Bạn đã sẵn sàng. Chờ đối thủ…', 'ok'); show.sub = 'Đặt khối xuống và đừng xoay. Đếm ngược bắt đầu khi cả hai cùng sẵn sàng.'; }
  else if (stage === 'ready') { say('Khối đã xáo trộn đúng.', 'ok'); show.sub = 'Bấm Sẵn sàng, rồi đặt khối xuống. Bạn có 15 giây để quan sát trước khi giải.'; show.main = 'Sẵn sàng'; }
  else if (stage === 'countdown') { say('Chuẩn bị. Đừng xoay khối.'); show.clock = true; }
  else if (stage === 'inspecting') { say('Quan sát khối. Đồng hồ chạy khi bạn xoay nước đầu tiên.'); show.clock = true; }
  else if (stage === 'solving') { say('Giải đi!'); show.clock = true; }
  else if (room) {
    say(result ? STATE[result] : room.theirs?.online ? 'Chờ đối thủ giải xong…' : 'Đối thủ đã rời phòng.', result === 'win' ? 'ok' : '');
    show.clock = race.time != null; show.sub = race.time == null ? 'Bạn đã bỏ cuộc.' : latest ? resultText() : null;
    if (result || !room.theirs?.online) show.main = 'Đấu lại';
  }
  else if (race.time == null) { say('Bạn đã bỏ cuộc.'); show.main = 'Ván mới'; }
  else { say(latest?.record ? 'Kỷ lục mới!' : 'Xong!', 'ok'); show.clock = true; show.sub = `${race.turns.map(t => t[1]).reduce(addTurn, []).length} nước xoay · ${resultText()}`; show.main = 'Ván mới'; }

  renderRoom(); $('online').hidden = !!room || running || over || entering || watch.stage === 'holding' || askingMac || conn.busy;
  for (const id of ['create', 'join']) $(id).disabled = entering;
  $('macForm').hidden = !askingMac; if (askingMac) show.main = null;
  put('fix', show.fix); put('sub', show.sub); put('main', show.main);
  $('all').hidden = conn.connected || conn.busy || over || running || byHand && !said[1];
  $('smart').hidden = !show.smart; $('plain').hidden = !show.plain; $('drop').hidden = !over || !latest?.kept || !!room;
  const best = !running && watch.stage !== 'holding' && (byHand || over) ? summary(loadTimes()).best : null;
  put('stats', best == null ? null : over ? 'Thành tích' : 'Kỷ lục ' + clockText(best));
  if (view) $('views').hidden = byHand && running; // a tap anywhere stops the clock then
  document.body.classList.toggle('timing', byHand && running); $('main').classList.toggle('hold', show.main === HOLD);
  $('sync').hidden = !show.sync; $('skip').hidden = !show.skip; $('quit').hidden = !running;
  $('turns').hidden = !show.turns;
  if (show.turns) {
    const g = race.guide, list = $('turns');
    if (list.dataset.for !== scramble) { list.dataset.for = scramble; list.replaceChildren(...race.scramble.map(m => Object.assign(document.createElement('li'), { textContent: m }))); }
    list.classList.toggle('wrong', !!g.fix.length);
    [...list.children].forEach((li, i) => { li.className = i < g.done ? 'done' : i === g.done && !byHand ? 'now' : ''; });
  }
  $('clock').hidden = !show.clock; if (show.clock) tick();
}

/* ---------- The clock ---------- */
let frame = 0;
function tick() {
  cancelAnimationFrame(frame);
  if (!race || $('clock').hidden) return;
  if (timing()) {
    put('clock', clockText(watch.clock(now())));
    $('clock').className = 'clock' + (watch.stage === 'holding' ? ' hold' : '');
    if (watch.stage === 'running') frame = requestAnimationFrame(tick);
    return;
  }
  const before = race.stage, t = now(); race.tick(t);
  if (race.stage !== before) { follow(); render(); return; }
  const left = race.clock(t), down = race.stage === 'countdown' || race.stage === 'inspecting';
  put('clock', down ? String(Math.ceil(left / 1000)) : clockText(left));
  $('clock').className = 'clock' + (race.stage === 'inspecting' ? left < 5000 ? ' hurry' : ' look' : '');
  if (race.stage !== 'finished') frame = requestAnimationFrame(tick);
}

/* ---------- The spacebar timer. Holding the button works like holding the spacebar, for phones ---------- */
let stopped = -Infinity; // so that a double press on the way out doesn't also leave the result
function press(t) {
  if (!race) return;
  if (watch.stage === 'stopped') { if (t - stopped > 600) newRace(); return; }
  watch.press(t);
  if (watch.stage === 'stopped') { stopped = t; keep(watch.time); }
  render();
}
function release(t) { if (watch.stage === 'holding') { watch.release(t); render(); } }
function letGo() { if (watch.stage === 'holding') { watch.letGo(); render(); } }
const isSpace = e => e.code === 'Space' && timing() && !$('times').open && !$('rooms').open && !e.target.closest?.('input');
addEventListener('keydown', e => { if (isSpace(e)) { e.preventDefault(); if (!e.repeat) press(e.timeStamp); } });
addEventListener('keyup', e => { if (isSpace(e)) { e.preventDefault(); release(e.timeStamp); } });
addEventListener('blur', letGo);
addEventListener('pointerdown', e => {
  if (!timing() || !e.isPrimary || e.button) return;
  if (watch.stage === 'running' ? !e.target.closest('#quit') : watch.stage === 'idle' && e.target.closest('#main')) { e.preventDefault(); press(e.timeStamp); }
});
addEventListener('pointerup', e => { if (e.isPrimary) release(e.timeStamp); });
addEventListener('pointercancel', letGo);
$('main').oncontextmenu = e => { if (timing()) e.preventDefault(); };

$('stats').onclick = () => { showTimes(); $('times').showModal(); };
$('drop').onclick = () => { removeTime(latest.at); latest = null; render(); };
$('smart').onclick = () => conn.connect();
$('plain').onclick = usePlain;
$('main').onclick = () => {
  if (timing()) { if (watch.stage === 'stopped') press(now()); return; }
  if (race?.stage === 'finished') newRace();
  else if (!conn.connected) conn.connect();
  else if (race && room) { if (race.stage === 'ready') { pressed = true; room.ready(true).catch(() => { pressed = false; render(); }); follow(); render(); } }
  else if (race) { race.ready(now()); render(); }
};
$('all').onclick = () => conn.connect(true);
$('link').onclick = () => conn.disconnect();
$('macForm').onsubmit = e => { e.preventDefault(); conn.giveMac($('mac').value); };
$('sync').onclick = () => { conn.sync(SOLVED); view?.show(conn.layout); restart(); };
$('skip').onclick = newRace;
$('quit').onclick = () => { if (timing()) watch = new Stopwatch(); else { race.giveUp(now()); room?.finish(GAVE_UP); } render(); };

$('online').onclick = () => askRoom();
$('create').onclick = () => {
  const name = myName();
  if (name) enter(async on => { const s = await ahead; ahead = make(); ahead.catch(() => {}); return Room.create(name, s, on); });
};
$('roomForm').onsubmit = e => {
  e.preventDefault(); if (entering) return;
  if (!$('code').value.trim() && document.activeElement === $('name')) { $('create').click(); return; } // Enter in the name box
  const name = myName(), code = readCode($('code').value); if (!name) return;
  if (!code) { roomError('Mã phòng gồm 6 chữ và số, ví dụ K7M2QX.'); $('code').focus(); return; }
  enter(on => Room.join(code, name, on));
};
$('roomClose').onclick = () => $('rooms').close();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(room.link); $('copy').textContent = 'Đã chép'; }
  catch { prompt('Chép link này và gửi cho đối thủ:', room.link); return; } // no clipboard on a plain http address
  setTimeout(() => { $('copy').textContent = 'Chép link'; }, 2000);
};
$('leave').onclick = () => { if (['inspecting', 'solving'].includes(race?.stage)) room.finish(GAVE_UP); room.leave(); room = null; leftRoom(); };

newRace();
const invited = new URLSearchParams(location.search).get('room');
if (invited) {
  let name = ''; try { name = cleanName(localStorage.getItem('rubik3-name') || ''); } catch {}
  if (name && readCode(invited)) enter(on => Room.join(readCode(invited), name, on)); else askRoom(readCode(invited) || invited);
}
