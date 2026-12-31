// The race page, for signed-in visitors (account.js). Alone, any cube: scramble it as shown and time it with the spacebar.
// A smart cube: the page also checks the scramble, gives time to look, and starts and stops the clock itself.
// In an online room (room.js) two players with smart cubes get the same scramble and the same countdown.
import { Account, cleanName, inApp } from './account.js?v=5';
import { CubeConnection } from './cube-connection.js?v=3';
import { SOLVED, move } from './cube-model.js';
import { CubeView } from './cube-view.js?v=3';
import { keepCube } from './keep-cube.js';
import { macHelp } from './mac-help.js?v=3';
import { partTimes } from './progress.js?v=1';
import { ProgressView } from './progress-view.js?v=1';
import { packTurns, review, unpackTurns } from './review.js?v=4';
import { ReviewView } from './review-view.js?v=4';
import { INSPECTION, Race, addTurn, clockText, flip } from './race.js?v=6';
import { GAVE_UP, Room, outcome, readCode, scrambled } from './room.js?v=7';
import { form, pace, prepare, rhythm, solve } from './shadow.js?v=1';
import { Stopwatch, dropOldTimes, oldTimes, proven, summary } from './times.js?v=6';

const $ = id => document.getElementById(id), now = () => performance.now();
let race = null, scramble = '', said = ['off', ''], askingMac = false, view = null;
let plain = true, watch = null, latest = null; // plain: the spacebar timer. latest: the time just added to the list
let look = true; try { look = localStorage.getItem('rubik3-look') !== '0'; } catch {} // 15 seconds to look before the clock, when alone
const newWatch = () => new Stopwatch(look ? INSPECTION : 0);
watch = newWatch();
const account = new Account(accountChanged), loadTimes = () => account.times?.list() ?? [];
const timing = () => account.uid && plain && !conn.busy && !askingMac;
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
  turn(moves, jumped, all) {
    if (!moves.length && !jumped) return;
    moved(moves, all); view?.show(conn.layout, moves);
    follow(); render();
  },
});

// The cube is somewhere new, after these turns, or with none after turns were missed
function moved(moves, all) {
  const before = race?.stage;
  race?.cube(conn.layout, moves, now(), all);
  if (room && ['solving', 'finished'].includes(race?.stage) && before !== 'finished') room.turns(race.turns, race.same);
  if (race?.stage === 'finished' && before !== 'finished') { stopped = now(); keep(race.time); room?.finish(race.time); }
}

/* ---------- Scrambles, one ahead so the next one is there at once ---------- */
const maker = new Worker('scramble-worker.js');
const make = () => new Promise((done, failed) => { maker.onmessage = e => done(e.data); maker.onerror = failed; maker.postMessage(''); });
let ahead = make();
async function newRace() {
  if (room) { room.next(await ahead); ahead = make(); ahead.catch(() => {}); return; }
  race = null; latest = null; watch = newWatch(); if (duel) { clearTimeout(duel.timer); duel.bot = null; } render();
  let mine; try { mine = await ahead; } catch { said = ['bad', 'Không tạo được công thức xáo trộn. Hãy tải lại trang.']; render(); return; }
  if (room) return; // joined a room meanwhile: its race has begun. This scramble stays for later
  scramble = mine; ahead = make(); ahead.catch(() => {});
  restart();
}
function restart() {
  race = new Race(scramble, !plain && conn.tracker ? conn.layout : SOLVED);
  if (duel && !room) newBot(); view?.hold('U');
  if (plain && !room) view?.show(race.guide.turns.reduce(move, SOLVED)); // what the cube should look like once scrambled
  render();
}
function usePlain() { plain = true; askingMac = false; said = ['off', '']; watch = newWatch(); if (race?.stage === 'finished') newRace(); else if (race) restart(); else render(); }

/* ---------- The player's shadow: an opponent at the player's own pace, for one player with any cube ---------- */
const SHADOW = 'Cái bóng của tôi';
let duel = null, noDuel = false; // duel: { won, lost, bot, timer }. bot: { turns, names, time, n, mean, i: turns done, layout, began }. noDuel: asked for, but there are no solves yet
/** The shadow's solve of this scramble. Its clock starts together with the player's */
function newBot() {
  clearTimeout(duel.timer); duel.bot = null;
  const f = form(loadTimes()), parts = f && solve(scramble); if (!parts) return;
  const kept = account.times.parts(), turns = pace(parts, f, rhythm(Object.keys(kept).sort().map(at => kept[at])));
  duel.bot = { ...f, turns, time: turns.at(-1)[0], names: parts.flatMap(p => p.turns.map(() => p.name)), i: 0, layout: scrambled(scramble), began: null };
}
const isOver = () => race?.stage === 'finished' || watch.stage === 'stopped';
const fresh = () => { if (race && !isOver()) restart(); else if (race) newRace(); else render(); }; // without a race its scramble is still on the way
function startDuel() {
  noDuel = !form(loadTimes()); if (noDuel) { render(); return; }
  prepare(); duel = { won: 0, lost: 0, bot: null, timer: 0 }; const mine = duel; fresh();
  // Its rhythm gets better when the parts of older solves are known
  partsOf(loadTimes()).then(() => { if (duel === mine && duel.bot?.began === null) { newBot(); render(); } });
}
function endDuel() { clearTimeout(duel.timer); duel = null; fresh(); }
const clockRuns = () => timing() ? watch.stage === 'running' : race?.stage === 'solving';
/** Plays the shadow's turns up to now; goes on when the player is done first */
function runBot() {
  const bot = duel?.bot; if (!bot || room) return;
  clearTimeout(duel.timer);
  if (bot.began === null) {
    if (!clockRuns()) return;
    const t = now(); bot.began = t - (timing() ? watch.clock(t) : race.clock(t)); bot.big = plain; // the page can't see a normal cube, so the big one plays the shadow
    if (!plain && !rivalView) try { rivalView = new CubeView($('rivalCube')); } catch { $('rival').dataset.broken = 1; }
    const v = bot.big ? view : rivalView; v?.hold('D'); if (!bot.big) { v?.home(); v?.show(bot.layout); showRival(); }
  }
  const t = now() - bot.began, name = bot.names[bot.i - 1], moves = [];
  while (bot.i < bot.turns.length && bot.turns[bot.i][0] <= t) { const m = bot.turns[bot.i++][1]; moves.push(m); bot.layout = move(bot.layout, m); }
  if (moves.length) (bot.big ? view : rivalView)?.show(bot.layout, moves);
  const done = bot.i === bot.turns.length; if (!done) duel.timer = setTimeout(runBot, 40);
  if (moves.length && (done || bot.names[bot.i - 1] !== name) && clockRuns()) put('sub', botText());
}
const botText = () => { const { i, turns, time, names } = duel.bot; return `${SHADOW} ` + (i === turns.length ? `đã giải xong: ${clockText(time)}` : `đang giải ${names[Math.max(0, i - 1)]}`); };
function renderDuel() {
  $('duel').hidden = !duel || !!room; if ($('duel').hidden) return;
  put('duelScore', `${account.name} ${duel.won} – ${duel.lost} ${SHADOW}`);
  put('duelMean', duel.bot ? `Trung bình ${duel.bot.n} lần gần nhất: ${clockText(duel.bot.mean)}` : null);
}

/* ---------- The online room ---------- */
let game = 0; // the game number `race` belongs to
// Keeps this page's race and the room in step. Called after every turn and every change in the room
function follow() {
  if (!room?.game) return;
  // The scramble too: when both press Rematch at once, only one new game counts, and it has the same number
  if (room.game.n !== game || room.game.scramble !== scramble) { game = room.game.n; scramble = room.game.scramble; pressed = false; latest = null; restart(); }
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
  if (duel && !room) { const { bot } = duel; $('rival').hidden = !bot || bot.began === null || bot.big || !!$('rival').dataset.broken; put('rivalName', SHADOW); rival.key = ''; return; }
  const p = room?.theirs, on = !!p && room.game.startAt != null && !$('rival').dataset.broken;
  $('rival').hidden = !on; if (!on) { rival.key = ''; return; }
  if (!rivalView) try { rivalView = new CubeView($('rivalCube')); } catch { $('rival').dataset.broken = 1; $('rival').hidden = true; return; }
  put('rivalName', p.name);
  const key = `${room.code}/${room.game.n}/${p.uid}`;
  if (rival.key !== key || p.turns.length < rival.count) { rival = { key, count: 0, layout: scrambled(room.game.scramble) }; rivalView.hold('U'); rivalView.home(); rivalView.show(rival.layout); }
  const more = p.turns.slice(rival.count).map(t => t.m); if (!more.length) return;
  rival.layout = more.reduce(move, rival.layout); rival.count = p.turns.length; rivalView.show(rival.layout, more);
}
// Which room this tab is in, so that loading the page again goes straight back to it
function inRoom(code) { try { sessionStorage.setItem('rubik3-room', code); } catch {} }
const wasInRoom = code => { try { return !!code && sessionStorage.getItem('rubik3-room') === code; } catch { return false; } };
const enter = async open => {
  entering = true; roomError(''); render();
  try {
    room = await open({ change() { if (room) { follow(); render(); } }, lost(self) { room = null; leftRoom(self ? 'Phòng này vừa được mở ở một cửa sổ khác bằng tài khoản của bạn.' : 'Chỗ của bạn trong phòng đã có người khác.'); } });
    clearTimeout(duel?.timer); duel = null; plain = false; game = 0; latest = null; watch = newWatch(); history.replaceState(null, '', room.link); $('rooms').close(); inRoom(room.code); follow();
  } catch (e) {
    console.warn(e);
    roomError({ missing: 'Không có phòng này. Hãy kiểm tra lại mã phòng.', full: 'Phòng đã đủ hai người. Nếu bạn vừa đóng trang, hãy chờ một phút rồi thử lại.' }[e.code] ?? 'Không vào được phòng. Hãy kiểm tra mạng rồi thử lại.');
    if (!$('rooms').open) $('rooms').showModal();
  }
  entering = false; render();
};
function leftRoom(text = '') {
  inRoom('');
  history.replaceState(null, '', location.pathname); plain = !conn.connected; pressed = false; said = text ? ['bad', text] : conn.connected ? said : ['off', '']; newRace();
}
function roomError(text) { $('roomError').hidden = !text; $('roomError').textContent = text; }
function askRoom(code = '') {
  $('name').value = account.name; $('code').value = code; roomError(''); $('rooms').showModal(); ($('name').value ? code ? $('join') : $('create') : $('name')).focus();
}
function myName() {
  const name = cleanName($('name').value);
  if (!name) { roomError('Hãy nhập tên của bạn.'); $('name').focus(); return ''; }
  account.rename(name); return name;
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
  if (!account.times) return; // signed out in another tab during the solve
  const best = summary(loadTimes()).best;
  latest = { ms: Math.max(1, Math.floor(ms)), at: Date.now(), scramble, by: room ? 'room' : timing() ? 'key' : 'cube' };
  account.times.add(latest); latest.record = proven(latest) && best != null && latest.ms < best; noDuel = false;
  if (duel?.bot && !room) { latest.duel = { won: latest.ms < duel.bot.time, by: Math.abs(latest.ms - duel.bot.time) }; if (latest.duel.by) duel[latest.duel.won ? 'won' : 'lost']++; }
  if (latest.by !== 'key' && race.turns.length) { latest.code = ` (Mã: ${conn.device?.name?.slice(0, 5) ?? '?'}-${race.unknown}-${race.turns.length})`; latest.turns = race.turns.map(([ms, m]) => [Math.round(ms), m]); const r = review(scramble, race.turns), text = r && packTurns(race.turns); if (text) { account.times.keepTurns(latest.at, text); account.times.keepParts({ ...account.times.parts(), [latest.at]: partTimes(r.parts) }); } }
  account.send();
}
function forget(at) {
  if (latest?.at === at && latest.duel?.by && duel) duel[latest.duel.won ? 'won' : 'lost']--;
  const { [at]: gone, ...parts } = account.times.parts(); account.times.keepParts(parts);
  account.times.remove(at); account.times.dropTurns(at); if (latest?.at === at) latest = null; account.send(); render();
}
function resultText() {
  if (!latest) return 'Đã xoá lần này.';
  const { five } = summary(loadTimes());
  const { duel: d } = latest;
  return [d?.by && `${d.won ? 'Nhanh' : 'Chậm'} hơn cái bóng ${clockText(d.by)} giây`, five && `Trung bình 5 lần gần nhất: ${clockText(five)}`, latest && !proven(latest) && 'Không tính kỷ lục vì chưa kết nối khối thông minh'].filter(Boolean).join(' · ') || null;
}
// The review of a solve: the one just finished, or an older one whose turns the account has
const REVIEWS = Date.UTC(2026, 11, 30, 16); // no turns were saved before this
const reviewer = new ReviewView($('reviewBox'));
function showReview(scramble, turns, ms, code = '') {
  const r = review(scramble, turns);
  if (r) reviewer.show(r, ms); else reviewer.wait('Khối đã gửi thiếu quá nhiều nước xoay của ván này, nên trang không chia được thành từng phần. Hãy để khối gần máy tính hơn khi giải.' + code);
}
let asked = 0; // only the newest request counts
async function reviewOld(t) {
  const mine = ++asked; reviewer.wait('Đang tải các nước xoay…'); let text = null, failed = false;
  try { text = await Promise.race([account.turns(t.at), new Promise((_, no) => setTimeout(no, 10000, new Error('slow')))]); } catch (e) { console.warn(e); failed = true; }
  if (mine !== asked || !$('reviewBox').open) return;
  if (text) showReview(t.scramble, unpackTurns(text), t.ms); else reviewer.wait(failed ? 'Không tải được các nước xoay. Hãy kiểm tra mạng rồi thử lại.' : 'Các nước xoay của ván này không được lưu, nên không xem lại được.');
}
const reviewable = t => !!t.scramble && ['cube', 'room'].includes(t.by) && t.at >= REVIEWS;
let shownTimes = '';
const timesKey = () => loadTimes().map(t => t.at).join();
function showTimes() {
  const times = loadTimes(), { best, five } = summary(times); shownTimes = timesKey();
  $('timesSub').textContent = times.length ? `${times.length} lần giải · ${best == null ? 'Chưa có kỷ lục' : 'Kỷ lục ' + clockText(best)}` + (five ? ` · Trung bình 5 lần gần nhất ${clockText(five)}` : '') : 'Chưa có lần giải nào.';
  $('list').replaceChildren(...times.reverse().map(t => {
    const li = document.createElement('li'), ms = document.createElement('b'), at = document.createElement('time'), x = document.createElement('button');
    ms.textContent = clockText(t.ms); if (proven(t) && t.ms === best) { ms.className = 'top1'; ms.title = 'Kỷ lục'; }
    at.textContent = new Date(t.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) + (proven(t) ? '' : ' · khối thường'); if (t.scramble) li.title = t.scramble;
    x.textContent = 'Xoá'; x.setAttribute('aria-label', 'Xoá ' + ms.textContent);
    x.onclick = () => { // asks once more, on the button itself
      if (!x.className) { x.className = 'sure'; x.textContent = 'Xoá thật?'; return; }
      forget(t.at); showTimes();
    };
    li.append(ms, at);
    if (reviewable(t)) li.append(Object.assign(document.createElement('button'), { textContent: 'Xem lại', onclick: () => reviewOld(t) }));
    li.append(x); return li;
  }));
  if (!$('chart').hidden) showChart();
}
const progress = new ProgressView($('chart'), $('range'), { review: reviewOld, reviewable });
function showView(chart) {
  $('chart').hidden = $('range').hidden = !chart; $('list').hidden = $('timesSub').hidden = chart; $('times').classList.toggle('wide', chart);
  $('asList').setAttribute('aria-pressed', !chart); $('asChart').setAttribute('aria-pressed', chart); if (chart) showChart();
}
let working = 0; // only the newest count matters
const without = new Set(); // solves whose turns nobody saved
/** The chart, and then the parts of the newest 100 solves with a smart cube: from this browser, or worked out from the saved turns */
async function showChart() {
  const mine = ++working, list = loadTimes(); progress.show(list, summary(list).best); progress.setParts(null);
  const { parts, failed } = await partsOf(list); if (mine === working) progress.setParts(parts, failed ? 'Không tải được một số ván giải. Hãy kiểm tra mạng rồi mở lại.' : '');
}
/** -> { parts: { AT: [ms, ms, ms, ms] }, failed: true when some could not be loaded } */
async function partsOf(list) {
  const { times } = account, kept = times?.parts() ?? {}, parts = {}, wanted = list.filter(reviewable).slice(-100), missing = [];
  for (const t of wanted) if (kept[t.at]) parts[t.at] = kept[t.at]; else if (!without.has(t.at)) missing.push(t);
  let failed = false; if (!missing.length) { times?.keepParts(parts); return { parts, failed }; }
  const late = new Promise((_, no) => setTimeout(no, 10000, new Error('slow'))); late.catch(() => {});
  const texts = await Promise.all(missing.map(t => Promise.race([account.turns(t.at), late]).catch(e => { if (!failed) console.warn(e); failed = true; })));
  for (const [i, t] of missing.entries()) {
    if (times !== account.times) return { parts: {}, failed };
    if (texts[i] === null) without.add(t.at); if (!texts[i]) continue;
    const r = review(t.scramble, unpackTurns(texts[i])); if (r) parts[t.at] = partTimes(r.parts); else without.add(t.at);
    if (i % 5 === 4) await new Promise(r => setTimeout(r)); // lets the page answer in between
  }
  if (times === account.times) times.keepParts({ ...times.parts(), ...parts });
  return { parts, failed };
}
$('asList').onclick = () => showView(false); $('asChart').onclick = () => showView(true);

/* ---------- The account ---------- */
const PROBLEM = {
  'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên (pop-up) cho trang này, rồi bấm lại.',
  'auth/popup-closed-by-user': 'Bạn chưa đăng nhập xong. Bấm lại nút Đăng nhập để thử lại.',
  'auth/network-request-failed': 'Không có mạng. Lần đăng nhập đầu tiên cần có mạng.',
  'auth/unauthorized-domain': 'Địa chỉ web này chưa được phép đăng nhập. Hãy mở trang bằng địa chỉ chính thức.',
  'auth/operation-not-allowed': 'Trang chưa bật đăng nhập bằng Google.',
};
const APP = 'Bạn đang mở trang bên trong một ứng dụng, nơi Google có thể không cho đăng nhập. Nếu không được, hãy mở link này bằng Chrome, Edge hoặc Safari.';
let signProblem = '', greeted = null, invited = new URLSearchParams(location.search).get('room');
function accountChanged() {
  if (!account.uid && greeted) { // signed out, here or in another tab
    greeted = null; clearTimeout(duel?.timer); duel = null; for (const d of document.querySelectorAll('dialog[open]')) d.close();
    if (room) { room.leave(); room = null; leftRoom(); }
    if (conn.connected) conn.disconnect(); usePlain(); latest = null;
  }
  if (account.uid && greeted !== account.uid) { greeted = account.uid; signProblem = ''; welcome(); }
  if ($('times').open && timesKey() !== shownTimes) showTimes();
  if ($('account').open) showAccount(); render();
}
// First the times from before there were accounts, then the room someone was invited to
function welcome() {
  let asked = true; try { asked = localStorage.getItem('rubik3-times-asked'); } catch {}
  const n = oldTimes().length; if (asked || !n) { answerInvite(); return; }
  $('oldText').textContent = `Trình duyệt này đang giữ ${n} lần giải từ trước khi có tài khoản. Chuyển chúng vào tài khoản của bạn?`; $('old').showModal();
}
function moveOld() { account.times.add(...oldTimes()); dropOldTimes(); account.send(); render(); }
function answerInvite() {
  if (!invited) return; const code = readCode(invited), text = invited; invited = null;
  if (wasInRoom(code)) enter(on => Room.join(account, code, account.name, on)); else askRoom(code || text);
}
$('old').onclose = () => { try { localStorage.setItem('rubik3-times-asked', '1'); } catch {} if ($('old').returnValue === 'move' && account.times) moveOld(); if (account.uid) answerInvite(); };
$('login').onclick = async () => {
  if (account.state === 'failed') { location.reload(); return; }
  signProblem = ''; render();
  try { await account.signIn(); } catch (e) { if (e.code === 'auth/cancelled-popup-request') return; console.warn(e); signProblem = PROBLEM[e.code] ?? 'Không đăng nhập được. Hãy thử lại.'; render(); }
};
function showAccount() {
  const times = loadTimes(), { best } = summary(times); $('bestTime').textContent = best == null ? 'Chưa có' : clockText(best); $('timesCount').textContent = times.length ? `${times.length} lần giải` : 'Chưa có';
  const { added, removed } = account.times.unsent(), n = added.length + removed.length, old = oldTimes().length;
  put('saved', !n ? 'Mọi thời gian đã được lưu vào tài khoản.' : `${n} thay đổi chưa được lưu vào tài khoản. ` + (account.refused ? 'Máy chủ đã từ chối. Hãy thử tải lại trang.' : 'Trang sẽ tự gửi khi có mạng.')); $('saved').className = n ? 'say bad' : 'sub';
  put('moveOld', old ? `Chuyển ${old} lần giải cũ vào tài khoản` : null);
}
function calm() { $('signOut').textContent = 'Đăng xuất'; $('signOut').className = ''; put('accountError', null); }
$('who').onclick = () => { $('myName').value = account.name; calm(); showAccount(); for (const id of ['accountForm', 'accountFoot', 'danger']) $(id).hidden = !!room; $('account').showModal(); };
$('accountForm').onsubmit = e => { e.preventDefault(); const name = cleanName($('myName').value); if (!name) { put('accountError', 'Hãy nhập tên của bạn.'); return; } account.rename(name); $('account').close(); };
$('myTimes').onclick = () => { $('account').close(); $('stats').onclick(); };
$('accountClose').onclick = () => $('account').close();
$('moveOld').onclick = () => { moveOld(); showAccount(); };
$('signOut').onclick = async () => {
  const { added, removed } = account.times.unsent(), n = added.length + removed.length;
  if (n && !$('signOut').className) { $('signOut').className = 'sure'; $('signOut').textContent = 'Vẫn đăng xuất?'; put('accountError', `${n} thay đổi chưa được lưu vào tài khoản và sẽ mất nếu bạn đăng xuất bây giờ.`); return; }
  try { await account.signOut(); } catch (e) { console.warn(e); put('accountError', 'Không đăng xuất được khi chưa có mạng.'); }
};
// Deleting can't be undone, so it has a window of its own, where the safe button comes first
$('erase').onclick = () => {
  const times = loadTimes(), n = times.length, { best } = summary(times);
  $('eraseTimes').textContent = n ? `${n} lần giải` + (best == null ? '' : `, kể cả kỷ lục ${clockText(best)}`) : 'Mọi thời gian đã lưu'; $('eraseName').textContent = `Tên “${account.name}”`;
  put('eraseError', null); $('eraseYes').disabled = false; $('eraseYes').textContent = 'Xoá vĩnh viễn'; $('account').close(); $('eraseBox').showModal();
};
$('eraseNo').onclick = () => $('eraseBox').close();
$('eraseYes').onclick = async () => {
  $('eraseYes').disabled = true; $('eraseYes').textContent = 'Đang xoá…'; put('eraseError', null);
  try { await account.remove(); } catch (e) { console.warn(e); if (account.uid) { $('eraseYes').disabled = false; $('eraseYes').textContent = 'Xoá vĩnh viễn'; put('eraseError', 'Chưa xoá được tài khoản. Hãy kiểm tra mạng rồi thử lại.'); } }
};

/* ---------- What the page shows ---------- */
const HOLD = 'Giữ rồi thả để bắt đầu', LOOK = 'Bắt đầu 15 giây quan sát';
function put(id, text) { $(id).hidden = text == null; if (text != null && $(id).textContent !== text) $(id).textContent = text; }
function say(text, kind = '') { put('say', text); $('say').className = 'say ' + kind; }
function render() {
  const inside = !!account.uid; document.body.classList.toggle('outside', !inside);
  put('login', inside || account.state === 'wait' ? null : account.state === 'failed' ? 'Tải lại trang' : 'Đăng nhập');
  if (!inside) {
    cancelAnimationFrame(frame); renderRoom();
    if (account.state === 'wait') say('Đang tải…'); else if (account.state === 'failed') say('Không tải được phần đăng nhập. Hãy kiểm tra mạng rồi tải lại trang.', 'bad');
    else say(signProblem || (invited ? 'Đăng nhập để vào phòng đấu.' : 'Đăng nhập để bấm giờ và đấu online.'), signProblem ? 'bad' : '');
    put('sub', account.state !== 'out' ? null : inApp(navigator.userAgent) ? APP : 'Thời gian của bạn được lưu vào tài khoản và xem được trên mọi thiết bị. Đối thủ chỉ thấy tên của bạn, không thấy email.');
    return;
  }
  const on = conn.connected && conn.readable, stage = race?.stage, byHand = timing(), running = byHand ? watch.stage === 'running' : ['inspecting', 'solving'].includes(stage), looking = byHand && watch.looked && ['looking', 'holding'].includes(watch.stage), over = byHand ? watch.stage === 'stopped' : stage === 'finished';
  const show = { clock: false, fix: null, turns: false, sub: null, main: null, sync: false, skip: false, smart: false, plain: false };
  $('link').hidden = !conn.connected; $('link').disabled = running;
  $('who').disabled = running || looking || stage === 'countdown' || entering; $('whoName').textContent = account.name; $('who').dataset.letter = [...account.name][0]?.toUpperCase() ?? '';
  const waiting = room && !room.theirs?.online && !over && !running, result = room && over ? outcome(room.mine.time, room.theirs?.time) : null;
  if (byHand) {
    if (!race) say(said[0] === 'bad' ? said[1] : 'Đang tạo công thức xáo trộn…', said[0] === 'bad' ? 'bad' : '');
    else if (watch.stage === 'holding') { say(look && !looking ? 'Thả ra để bắt đầu quan sát.' : 'Thả ra để bắt đầu.', 'ok'); show.clock = true; show.main = look && !looking ? LOOK : HOLD; }
    else if (looking) { say('Quan sát khối trong 15 giây.'); show.clock = true; show.sub = 'Giữ phím cách rồi thả ra để bắt đầu giải. Hết 15 giây, đồng hồ tự chạy.'; show.main = HOLD; }
    else if (running) { say('Giải đi!'); show.clock = true; show.sub = 'Bấm phím cách hoặc chạm vào màn hình để dừng.'; }
    else if (over) { say(latest?.record ? 'Kỷ lục mới!' : 'Xong!', 'ok'); show.clock = true; show.sub = resultText(); show.main = 'Ván mới'; }
    else {
      const failed = said[1] && said[0] !== 'ok';
      say(failed ? said[1] : 'Xáo trộn khối theo công thức này, cho tới khi giống khối 3D.', said[0] === 'bad' ? 'bad' : '');
      show.turns = show.skip = show.smart = true; show.main = look ? LOOK : HOLD;
      show.sub = 'Cầm khối: trắng ở trên, xanh lá ở trước. ' + (look ? 'Bấm phím cách để bắt đầu 15 giây quan sát.' : 'Giữ phím cách rồi thả ra để bắt đầu, bấm lần nữa để dừng.');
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
  } else if (stage === 'ready' && pressed) { say(waiting ? 'Bạn đã sẵn sàng. Hãy gửi link phòng cho đối thủ.' : 'Bạn đã sẵn sàng. Chờ đối thủ…', 'ok'); show.sub = 'Đặt khối xuống và đừng xoay. Khi cả hai cùng sẵn sàng: đếm ngược 3 giây, rồi 15 giây quan sát.'; }
  else if (stage === 'ready' && armed) { say(look ? 'Thả ra để bắt đầu quan sát.' : 'Thả ra, rồi xoay nước đầu tiên.', 'ok'); show.clock = true; show.main = look ? LOOK : HOLD; }
  else if (stage === 'ready') { say('Khối đã xáo trộn đúng.', 'ok'); show.sub = room ? 'Đặt khối xuống, rồi bấm Sẵn sàng hoặc phím cách. Bạn có 15 giây để quan sát trước khi giải.' : look ? 'Bấm phím cách để bắt đầu 15 giây quan sát. Đồng hồ chạy khi bạn xoay nước đầu tiên.' : 'Giữ phím cách rồi thả ra. Đồng hồ chạy khi bạn xoay nước đầu tiên.'; show.main = room ? 'Sẵn sàng' : look ? LOOK : HOLD; }
  else if (stage === 'countdown') { say('Chuẩn bị. Đừng xoay khối.'); show.clock = true; }
  else if (stage === 'inspecting' && race.limit === Infinity) { say('Xoay nước đầu tiên để bắt đầu.', 'ok'); show.clock = true; }
  else if (stage === 'inspecting') { say('Quan sát khối trong 15 giây.'); show.clock = true; show.sub = 'Đồng hồ chạy khi bạn xoay nước đầu tiên. Hết 15 giây, đồng hồ tự chạy.'; }
  else if (stage === 'solving') { say('Giải đi!'); show.clock = true; }
  else if (room) {
    say(result ? STATE[result] : room.theirs?.online ? 'Chờ đối thủ giải xong…' : 'Đối thủ đã rời phòng.', result === 'win' ? 'ok' : '');
    show.clock = race.time != null; show.sub = race.time == null ? 'Bạn đã bỏ cuộc.' : latest ? resultText() : null;
    if (result || !room.theirs?.online) show.main = 'Đấu lại';
  }
  else if (race.time == null) { say('Bạn đã bỏ cuộc.'); show.main = 'Ván mới'; }
  else { say(latest?.record ? 'Kỷ lục mới!' : 'Xong!', 'ok'); show.clock = true; show.sub = `${race.turns.map(t => t[1]).reduce(addTurn, []).length} nước xoay` + (resultText() ? ' · ' + resultText() : ''); show.main = 'Ván mới'; }

  renderRoom(); $('online').hidden = !!room || running || looking || over || entering || watch.stage === 'holding' || askingMac || conn.busy;
  for (const id of ['create', 'join']) $(id).disabled = entering;
  $('macForm').hidden = !askingMac; if (askingMac) show.main = null;
  if (noDuel && !running && !looking && !over) show.sub = 'Hãy giải ít nhất một lần trước. Cái bóng giải nhanh bằng trung bình của bạn, nên cần biết bạn giải mất bao lâu.';
  if (duel?.bot && !room) {
    if (clockRuns() && (byHand || conn.connected)) show.sub = botText();
    if (over && latest?.duel) { const { won, by } = latest.duel; say((latest.record ? 'Kỷ lục mới! ' : '') + (won ? 'Bạn thắng!' : by ? 'Cái bóng của tôi thắng.' : 'Hoà!'), won || latest.record ? 'ok' : ''); }
  }
  put('fix', show.fix); put('sub', show.sub); put('main', show.main);
  $('all').hidden = conn.connected || conn.busy || over || running || looking || byHand && !said[1];
  $('smart').hidden = !show.smart; $('plain').hidden = !show.plain; $('drop').hidden = !over || !latest || !!room;
  if (running || stage === 'countdown') for (const id of ['account', 'times', 'reviewBox', 'eraseBox']) if ($(id).open) $(id).close(); // the other player may start the game
  $('duelStart').hidden = !!room || !!duel || running || looking || over || entering || watch.stage === 'holding' || askingMac || conn.busy; $('duelEnd').hidden = running || looking;
  if (duel) $('online').hidden = true; $('reviewBot').hidden = !over || !latest?.duel; renderDuel(); runBot();
  $('review').hidden = !over || !latest?.turns;
  put('stats', over && !duel && loadTimes().length ? 'Thành tích' : null);
  if (view) $('views').hidden = byHand && running; // a tap anywhere stops the clock then
  document.body.classList.toggle('timing', byHand && running); $('main').classList.toggle('hold', [HOLD, LOOK].includes(show.main));
  $('look').hidden = !!room || running || looking || watch.stage === 'holding'; $('look').textContent = `Quan sát 15 giây: ${look ? 'bật' : 'tắt'}`; $('look').setAttribute('aria-pressed', look);
  $('sync').hidden = !show.sync; $('skip').hidden = !show.skip; $('quit').hidden = !running && !looking;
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
    const t = now(), before = watch.stage; watch.tick(t);
    if (watch.stage !== before) { render(); return; }
    const down = watch.looked && ['looking', 'holding'].includes(watch.stage), left = watch.left(t);
    put('clock', down ? String(Math.ceil(left / 1000)) : clockText(watch.clock(t)));
    $('clock').className = 'clock' + (watch.stage === 'holding' ? ' hold' : down ? left < 5000 ? ' hurry' : ' look' : '');
    if (down || watch.stage === 'running') frame = requestAnimationFrame(tick);
    return;
  }
  if (armed && race.stage === 'ready') { put('clock', look ? '15' : clockText(0)); $('clock').className = 'clock hold'; return; }
  const before = race.stage, t = now(); race.tick(t);
  if (race.stage !== before) { follow(); render(); return; }
  const left = race.clock(t), down = race.stage === 'countdown' || race.stage === 'inspecting';
  if (left === Infinity) { put('clock', clockText(0)); $('clock').className = 'clock hold'; return; } // the first turn starts it
  put('clock', down ? String(Math.ceil(left / 1000)) : clockText(left));
  $('clock').className = 'clock' + (race.stage === 'inspecting' ? left < 5000 ? ' hurry' : ' look' : '');
  if (race.stage !== 'finished') frame = requestAnimationFrame(tick);
}

/* ---------- The spacebar timer. Holding the button works like holding the spacebar, for phones ---------- */
let stopped = -Infinity; // so that a double press on the way out, or a press out of habit when a smart cube has stopped the clock, doesn't also leave the result
let armed = false; // alone with a scrambled smart cube: the button or the spacebar is being held
const canArm = () => !timing() && !room && conn.connected && race?.stage === 'ready';
function press(t) {
  if (!race) return;
  if (watch.stage === 'stopped') { if (t - stopped > 600) newRace(); return; }
  watch.press(t);
  if (watch.stage === 'stopped') { stopped = t; keep(watch.time); }
  render();
}
function release(t) { if (armed) { armed = false; if (canArm()) race.ready(now(), look); render(); return; } if (watch.stage === 'holding') { watch.release(t); render(); } }
function letGo() { if (armed) { armed = false; render(); } if (watch.stage === 'holding') { watch.letGo(); render(); } }
// With a smart cube the spacebar is held the same way before a solve; otherwise it presses the yellow button, whichever button was clicked last
const isSpace = e => e.code === 'Space' && account.uid && !document.querySelector('dialog[open]') && !e.target.closest?.('input');
addEventListener('keydown', e => {
  if (!isSpace(e)) return;
  e.preventDefault(); if (e.repeat) return;
  if (timing()) press(e.timeStamp); else if (canArm()) { armed = true; render(); } else if (!$('main').hidden && !(race?.stage === 'finished' && now() - stopped < 1500)) $('main').click();
});
addEventListener('keyup', e => { if (isSpace(e)) { e.preventDefault(); release(e.timeStamp); } });
addEventListener('blur', letGo);
addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return;
  if (canArm() && e.target.closest('#main')) { e.preventDefault(); armed = true; render(); return; }
  if (!timing()) return;
  if (watch.stage === 'running' ? !e.target.closest('#quit') : ['idle', 'looking'].includes(watch.stage) && e.target.closest('#main')) { e.preventDefault(); press(e.timeStamp); }
});
addEventListener('pointerup', e => { if (e.isPrimary) release(e.timeStamp); });
addEventListener('pointercancel', letGo);
$('main').oncontextmenu = e => { if (timing() || armed) e.preventDefault(); };

$('review').onclick = () => { asked++; showReview(latest.scramble, latest.turns, latest.ms, latest.code); };
$('reviewBot').onclick = () => { asked++; const { turns, time } = duel.bot; reviewer.show(review(latest.scramble, turns, 'D'), time, 'Cái bóng của tôi đã giải thế này'); };
$('duelStart').onclick = startDuel; $('duelEnd').onclick = endDuel;
$('stats').onclick = () => { showTimes(); $('times').showModal(); };
$('drop').onclick = () => forget(latest.at);
$('smart').onclick = () => conn.connect();
$('look').onclick = () => { look = !look; try { localStorage.setItem('rubik3-look', look ? '1' : '0'); } catch {} if (watch.stage === 'idle') watch = newWatch(); render(); };
$('plain').onclick = usePlain;
$('main').onclick = e => {
  if (timing()) { if (watch.stage === 'stopped') press(now()); return; }
  if (race?.stage === 'finished') newRace();
  else if (!conn.connected) conn.connect();
  else if (race && room) { if (race.stage === 'ready') { pressed = true; room.ready(true).catch(() => { pressed = false; render(); }); follow(); render(); } }
  else if (race && !e.detail) { race.ready(now(), look); render(); } // Enter; a pointer has already been released above
};
$('all').onclick = () => conn.connect(true);
$('link').onclick = () => conn.disconnect();
macHelp(document.querySelector('label[for=mac]'));
$('macForm').onsubmit = e => { e.preventDefault(); conn.giveMac($('mac').value); };
$('sync').onclick = () => { conn.sync(SOLVED); view?.show(conn.layout); restart(); };
$('skip').onclick = newRace;
$('quit').onclick = () => { if (timing()) { watch = newWatch(); if (duel) restart(); } else { race.giveUp(now()); room?.finish(GAVE_UP); } render(); };

$('online').onclick = () => askRoom();
$('create').onclick = () => {
  const name = myName();
  if (name) enter(async on => { const s = await ahead; ahead = make(); ahead.catch(() => {}); return Room.create(account, name, s, on); });
};
$('roomForm').onsubmit = e => {
  e.preventDefault(); if (entering) return;
  if (!$('code').value.trim() && document.activeElement === $('name')) { $('create').click(); return; } // Enter in the name box
  const name = myName(), code = readCode($('code').value); if (!name) return;
  if (!code) { roomError('Mã phòng gồm 6 chữ và số, ví dụ K7M2QX.'); $('code').focus(); return; }
  enter(on => Room.join(account, code, name, on));
};
$('roomClose').onclick = () => $('rooms').close();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(room.link); $('copy').textContent = 'Đã chép'; }
  catch { prompt('Chép link này và gửi cho đối thủ:', room.link); return; } // no clipboard on a plain http address
  setTimeout(() => { $('copy').textContent = 'Chép link'; }, 2000);
};
$('leave').onclick = () => { if (['inspecting', 'solving'].includes(race?.stage)) room.finish(GAVE_UP); room.leave(); room = null; leftRoom(); };

newRace();
account.start(); render();
keepCube(conn, document.querySelector('header a'), () => { if (room) $('leave').click(); else if (!$('quit').hidden) $('quit').click(); });
