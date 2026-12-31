// Connects the real cube and keeps the page's 3D cube in step with it.
import { CubeConnection } from './cube-connection.js?v=3';
import { keepCube } from './keep-cube.js';
import { macHelp } from './mac-help.js?v=3';
import { PLACES, SOLVED, placeIndex } from './cube-model.js';

const V = window.RubikView, $ = id => document.getElementById(id);
const COLOUR = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };          // page face -> sticker colour
const FACE_OF = { Y: 'U', W: 'D', G: 'F', B: 'B', O: 'R', R: 'L' };
let painting = false, missed = false;

const conn = new CubeConnection({
  status, note,
  change() { if (conn.busy) $('ganForm').hidden = true; if (!conn.connected) painting = false; controls(); showSolved(); },
  ready() { if (V.isMine()) redraw(); else { missed = true; showSolved(); } }, // a lesson keeps its own picture
  turn: show,
  askMac(saved) { $('ganForm').hidden = false; $('ganMac').value = saved; $('ganMac').focus(); },
});
const connect = all => { V.openMine(); conn.connect(all); };

const isCentre = t => t.p.filter(v => v === 0).length === 2;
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
  const s = stickersOf(conn.layout);
  if (!upright) undo(uprightMoves(V.predicted())).forEach(m => V.turn(s, m));
  painting = false; missed = false;
  V.setState(s); showSolved();
}
function showSolved() {
  $('liveSolved').hidden = !conn.connected || painting || !conn.solved;
}
function status(kind, text) { $('liveDot').className = 'dot ' + kind; $('liveStatus').textContent = text; }
function controls() {
  $('liveConnect').disabled = conn.busy; $('liveAll').disabled = conn.busy || conn.connected;
  $('liveConnect').textContent = conn.connected ? 'Ngắt kết nối' : conn.device ? 'Kết nối lại' : 'Kết nối khối thật';
  $('liveTop').textContent = conn.connected ? '● Đã kết nối' : 'Kết nối khối thật';
  $('liveSync').hidden = !conn.connected;
  // On-screen face turns would put the picture out of step with the real cube
  document.querySelectorAll('#pad button').forEach(b => { b.disabled = conn.connected && !/^[xyz]/.test(b.dataset.m || ''); });
}

// Diagnostic: records what the cube sends, and asks for its position every second while open
function note(text) {
  if (!$('diag').open) return;
  $('diagLog').textContent += new Date().toLocaleTimeString('en-GB') + '  ' + text + '\n';
  $('diagLog').scrollTop = $('diagLog').scrollHeight;
}
setInterval(() => { if ($('diag').open) conn.poll(); }, 1000);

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

$('liveConnect').onclick = () => {
  if (conn.connected) conn.disconnect(); else connect();
};
macHelp(document.querySelector('label[for=ganMac]'));
$('ganForm').onsubmit = e => {
  e.preventDefault();
  conn.giveMac($('ganMac').value);
};
$('liveAll').onclick = () => connect(true);
$('liveTop').onclick = () => { if (conn.connected) V.openMine(), returned(); else connect(); };
$('liveSync').onclick = () => {
  conn.sync(SOLVED); redraw(true);
  V.message(true, 'Đã đồng bộ: khối 3D bắt đầu từ trạng thái đã giải.');
};

// These run after the page's own handlers for the same buttons
function returned() { if (conn.connected && V.isMine() && (missed || !painting)) redraw(); }
$('tabs').addEventListener('click', returned);
$('cubeType').addEventListener('change', returned);
$('mSolved').addEventListener('click', () => { if (conn.connected) $('liveSync').click(); });
$('mClear').addEventListener('click', () => {
  if (!conn.connected) return;
  const s = V.copy(V.state()); uprightMoves(s).forEach(m => V.turn(s, m)); V.setState(s);
  painting = true; showSolved();
  V.message(true, 'Đã xoá. Cầm khối với tâm vàng ở trên, tâm xanh lá ở trước, rồi tô từng ô.');
});
$('net').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (conn.connected && b && !b.classList.contains('ctr')) { painting = true; showSolved(); }
});
// Checking a painted cube also makes it the new starting point
$('mCheck').onclick = () => {
  if (!conn.connected) { V.check(); return; }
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
  conn.sync(layout); redraw();
  V.message(true, 'Khối hợp lệ. Đã đồng bộ khối 3D với khối thật.');
};
controls();
keepCube(conn, document.querySelector('.pagelink'));
$('diagMark').onclick = () => note('---- ' + ($('diagMark').dataset.n = +($('diagMark').dataset.n || 0) + 1) + ' ----');
$('diagCopy').onclick = async () => {
  await navigator.clipboard.writeText($('diagLog').textContent);
  $('diagCopy').textContent = 'Đã chép'; setTimeout(() => { $('diagCopy').textContent = 'Chép nhật ký'; }, 1500);
};
