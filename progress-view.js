// The chart in the "Thành tích" window: every solve with the average of five, and the time each part takes.
import { ENOUGH, PARTS, compare, ticks } from './progress.js?v=1';
import { clockText } from './race.js?v=6';
import { averageOf5, proven } from './times.js?v=6';

const day = at => { const d = new Date(at); return `${d.getDate()}/${d.getMonth() + 1}`; };
const sec = ms => (ms / 1000).toFixed(1), short = s => s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const LEFT = 42, RIGHT = 10, BOTTOM = 22;

export class ProgressView {
  #q; #o; #times = []; #best = null; #parts = null; #problem = ''; #count = 50; #picked = null; #shown = [];
  /** o.review(time): opens its review. o.reviewable(time): whether there is one */
  constructor(root, ranges, o) {
    this.#o = o; const q = this.#q = id => root.querySelector(`[data-id=${id}]`), svg = q('plot');
    this.ranges = [...ranges.children];
    for (const b of this.ranges) b.onclick = () => { this.#count = +b.dataset.n; this.#draw(); };
    svg.onpointermove = svg.onpointerdown = e => {
      const r = svg.getBoundingClientRect(), n = this.#shown.length - 1; if (n < 1) return;
      this.#pick(Math.round((e.clientX - r.left - LEFT) / (r.width - LEFT - RIGHT) * n));
    };
    svg.onkeydown = e => {
      const i = this.#shown.indexOf(this.#picked), to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: this.#shown.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); this.#pick(to); }
    };
    q('open').onclick = () => o.review(this.#picked);
    new ResizeObserver(() => this.#draw()).observe(svg);
  }
  /** times: oldest first. best: the record or null */
  show(times, best) { this.#times = times.map((t, i) => ({ ...t, five: averageOf5(times.slice(Math.max(0, i - 4), i + 1)) })); this.#best = best; this.#draw(); }
  /** parts: { AT: [milliseconds for each part] }, null while they are being worked out. problem: why some are missing */
  setParts(parts, problem = '') { this.#parts = parts; this.#problem = problem; this.#drawParts(); }
  #pick(i) { const t = this.#shown[Math.max(0, Math.min(this.#shown.length - 1, i))]; if (t && t !== this.#picked) { this.#picked = t; this.#draw(); } }
  #draw() {
    const list = this.#shown = this.#count ? this.#times.slice(-this.#count) : this.#times, q = this.#q, few = list.length < 2;
    for (const b of this.ranges) b.setAttribute('aria-pressed', +b.dataset.n === this.#count);
    q('few').hidden = !few; q('solves').hidden = few; if (few) { this.#picked = null; this.#drawParts(); return; }
    this.#picked = list.find(t => t.at === this.#picked?.at) ?? list.at(-1);
    this.#drawPlot(list); this.#drawParts();
    const t = this.#picked, record = proven(t) && t.ms === this.#best;
    q('time').textContent = clockText(t.ms);
    q('about').textContent = [day(t.at), record && 'Kỷ lục', !proven(t) && 'khối thường', t.five && 'TB5 ' + clockText(t.five)].filter(Boolean).join(' · ');
    q('open').hidden = !this.#o.reviewable(t);
  }
  #drawPlot(list) {
    const svg = this.#q('plot'), W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const all = list.map(t => t.ms / 1000), marks = ticks(Math.min(...all), Math.max(...all)), low = marks[0], high = marks.at(-1), last = list.length - 1;
    const x = i => +(LEFT + (W - LEFT - RIGHT) * i / last).toFixed(1), y = s => +(H - BOTTOM - (H - BOTTOM - 10) * (s - low) / (high - low)).toFixed(1);
    this.#q('unit').textContent = high >= 60 ? 'phút:giây' : 'giây';
    let o = marks.map(s => `<line class="grid" x1="${LEFT - 6}" x2="${W}" y1="${y(s)}" y2="${y(s)}"/><text x="${LEFT - 12}" y="${y(s) + 4}" text-anchor="end">${short(s)}</text>`).join('');
    const days = last > 3 ? [0, last >> 1, last] : [0, last];
    o += days.map((i, k) => k && day(list[i].at) === day(list[days[k - 1]].at) ? '' : `<text x="${x(i)}" y="${H - 4}" text-anchor="${!i ? 'start' : i === last ? 'end' : 'middle'}">${day(list[i].at)}</text>`).join('');
    const at = list.indexOf(this.#picked), size = last < 60 ? 4 : last < 150 ? 3 : 2;
    o += `<line class="here" x1="${x(at)}" x2="${x(at)}" y1="6" y2="${H - BOTTOM}"/>`;
    const dot = (t, i) => { const top = proven(t) && t.ms === this.#best; return `<circle class="${top ? 'best' : proven(t) ? '' : 'plain'}${i === at ? ' on' : ''}" cx="${x(i)}" cy="${y(t.ms / 1000)}" r="${top || i === at ? 5.5 : size}"/>`; };
    o += list.map(dot).join('');
    const line = list.flatMap((t, i) => t.five ? [`${x(i)} ${y(t.five / 1000)}`] : []); if (line.length > 1) o += `<path d="M${line.join('L')}"/>`;
    svg.innerHTML = o + dot(this.#picked, at); // only numbers and dates
    svg.setAttribute('aria-label', `${list.length} lần giải, nhanh nhất ${clockText(Math.min(...list.map(t => t.ms)))}, chậm nhất ${clockText(Math.max(...list.map(t => t.ms)))}. Dùng phím mũi tên để xem từng lần.`);
  }
  #drawParts() {
    const q = this.#q, have = this.#shown.filter(t => this.#parts?.[t.at]).map(t => ({ ms: t.ms, parts: this.#parts[t.at] })), c = compare(have);
    q('bars').hidden = !c; q('noBars').hidden = !!c && !this.#problem;
    q('noBars').textContent = !this.#parts ? 'Đang tính từng phần…' : this.#problem || (c ? '' : `Cần ít nhất ${ENOUGH} lần giải bằng khối thông minh có lưu nước xoay để so sánh. Hiện có ${have.length}${this.#count && this.#times.length > this.#count ? ' trong khoảng đã chọn' : ''}.`);
    if (!c) return;
    const most = Math.max(...c.rows.flatMap(r => [r.now ?? 0, r.before ?? 0])) * 1.04 || 1;
    PARTS.forEach((name, k) => {
      const { now, before } = c.rows[k], li = q('rows').children[k], d = now == null || before == null ? null : Math.round(now / 100) - Math.round(before / 100);
      li.querySelector('i').style.width = `${(now ?? 0) / most * 100}%`;
      const u = li.querySelector('u'); u.hidden = before == null; u.style.left = `${(before ?? 0) / most * 100}%`;
      li.querySelector('.n').textContent = now == null ? '–' : sec(now);
      const s = li.querySelector('.d'); s.className = 'd' + (d < 0 ? ' ok' : d > 0 ? ' bad' : ''); s.textContent = d == null ? '' : `${d < 0 ? '▼ ' : d > 0 ? '▲ ' : ''}${(Math.abs(d) / 10).toFixed(1)}`;
      li.title = `${name}: ` + [before != null && `trước đó ${sec(before)} giây`, now != null && `gần đây ${sec(now)} giây`].filter(Boolean).join(', ') || name;
    });
    q('newer').textContent = `${c.newer} lần gần đây`; q('older').textContent = `${c.older} lần trước đó`;
    q('slowest').textContent = `${c.slowest.name} chiếm ${Math.round(c.slowest.share * 100)}% thời gian của bạn.`;
  }
}
