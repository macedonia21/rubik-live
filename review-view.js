// The window that shows the review of a solve: a 3D cube that plays its parts, a table of them, and the lesson of a case.
import { CubeView } from './cube-view.js?v=3';
import { clockText } from './race.js?v=6';

const STEP = 450; // milliseconds between turns while playing
const node = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
/** The lessons are plain scripts, loaded when the first case is opened */
const script = src => new Promise((done, failed) => document.head.append(node('script', { src, onload: done, onerror: failed })));
let lessons = null;
const loadLessons = () => lessons ??= script('cube-formulas.js').then(() => script('lessons.js')).catch(e => { lessons = null; throw e; });
const short = name => name.match(/\((F2L \d+)\)$/)?.[1] ?? name;

export class ReviewView {
  #box; #id; #cube = null; #review = null; #part = 0; #at = 0; #timer = 0; #reading = ''; #rows = [];
  /** box: the dialog */
  constructor(box) {
    this.#box = box; this.#id = name => box.querySelector(`[data-id=${name}]`);
    this.#id('play').onclick = () => { if (this.#timer) this.#stop(); else this.#play(); };
    this.#id('back').onclick = () => { this.#stop(); this.#go(-1); };
    this.#id('next').onclick = () => { this.#stop(); this.#go(1); };
    box.addEventListener('close', () => this.#stop());
  }
  /** Opens the window with a message, for example while the turns are loading */
  wait(text) { this.#stop(); this.#box.querySelector('h2').textContent = 'Xem lại ván giải'; this.#review = null; this.#id('text').textContent = text; this.#id('body').hidden = true; if (!this.#box.open) this.#box.showModal(); }
  show(review, ms, title = 'Xem lại ván giải') {
    this.#stop(); this.#box.querySelector('h2').textContent = title; this.#review = review;
    const { parts } = review, count = parts.reduce((a, p) => a + p.turns.length, 0), slowest = parts.filter(p => !p.skipped).reduce((a, p) => p.ms > a.ms ? p : a);
    this.#id('text').textContent = `${clockText(ms)} · ${count} nước xoay. Bấm một phần rồi bấm Phát để xem lại.`;
    this.#rows = parts.map((p, i) => {
      const name = node('button', { type: 'button', className: 'part', textContent: p.name, disabled: p.skipped, onclick: () => { this.#pick(i); this.#noLesson(); } }), first = node('td', {}, name);
      if (p.case) first.append(node('button', { type: 'button', className: 'case', textContent: short(p.case), title: 'Xem bài học', onclick: e => { this.#pick(i); this.#lesson(p.case, e.currentTarget); } }));
      const row = node('tr', {}, first, ...p.skipped ? [node('td', { colSpan: 3, textContent: 'Bỏ qua' })] : [clockText(p.ms), clockText(p.think), String(p.turns.length)].map(textContent => node('td', { textContent })));
      if (p === slowest) { row.className = 'slow'; row.title = 'Phần chậm nhất'; }
      return row;
    });
    this.#id('rows').replaceChildren(...this.#rows); this.#id('body').hidden = false;
    if (!this.#box.open) this.#box.showModal();
    if (!this.#cube) try { this.#cube = new CubeView(this.#id('cube')); } catch { this.#cube = false; this.#id('player').hidden = true; }
    if (this.#cube) { this.#cube.hold(review.bottom); this.#cube.home(); }
    this.#pick(parts.findIndex(p => !p.skipped)); this.#noLesson(); this.#id('rows').closest('div').scrollTop = 0; this.#id('play').focus();
  }
  #noLesson() {
    this.#reading = ''; this.#id('body').classList.remove('reading'); this.#rows.forEach(r => r.querySelector('.case')?.setAttribute('aria-pressed', false));
    this.#id('lesson').replaceChildren(node('p', { className: 'sub', textContent: 'Bấm tên tình huống trong bảng để xem bài học ở đây.' }));
  }
  /** Shows the lesson of a case beside the list, or in its place on a small screen */
  async #lesson(name, button) {
    this.#noLesson(); this.#reading = name; button.setAttribute('aria-pressed', true);
    const box = this.#id('lesson'), back = node('button', { type: 'button', className: 'toList', textContent: '‹ Các phần', onclick: () => { this.#noLesson(); button.focus(); } });
    this.#id('body').classList.add('reading');
    let html; try { await loadLessons(); html = window.caseLesson(name); } catch (e) { console.warn(e); html = '<h3>Không tải được bài học. Hãy kiểm tra mạng rồi bấm lại.</h3>'; }
    if (this.#reading !== name) return;
    box.innerHTML = html; box.prepend(back); box.scrollTop = 0; box.focus({ preventScroll: true });
  }
  #pick(i) { this.#stop(); this.#part = i; this.#at = 0; this.#draw(); }
  #draw(turn) {
    const part = this.#review.parts[this.#part], n = part.turns.length, playable = this.#review.parts.filter(p => !p.skipped);
    if (this.#cube) this.#cube.show(part.layouts[this.#at], turn ? [turn] : []);
    this.#rows.forEach((r, i) => { r.classList.toggle('on', i === this.#part); r.querySelector('.part').setAttribute('aria-pressed', i === this.#part); });
    this.#id('step').textContent = `${part.name} · ${this.#at}/${n}`;
    this.#id('back').disabled = part === playable[0] && !this.#at; this.#id('next').disabled = part === playable.at(-1) && this.#at === n;
    this.#id('play').textContent = this.#timer ? '❚❚ Dừng' : '▶ Phát';
  }
  // One turn on or back, into the next or the previous part at its end. -> false at the end of the solve
  #go(by) {
    const { parts } = this.#review; let part = parts[this.#part];
    if (by > 0 ? this.#at === part.turns.length : !this.#at) {
      let i = this.#part + by; while (parts[i]?.skipped) i += by;
      if (!parts[i]) return false;
      this.#part = i; part = parts[i]; this.#at = by > 0 ? 0 : part.turns.length;
    }
    const m = part.turns[by > 0 ? this.#at : this.#at - 1]; this.#at += by;
    this.#draw(by > 0 ? m : m[1] === '2' ? m : m[1] ? m[0] : m + "'"); return true;
  }
  // Plays to the end of the chosen part; at its end, the part after it
  #play() {
    const { parts } = this.#review;
    if (this.#at === parts[this.#part].turns.length && !this.#go(1)) this.#pick(parts.findIndex(p => !p.skipped));
    const part = this.#part;
    this.#timer = setInterval(() => { if (this.#at === parts[part].turns.length || this.#part !== part) this.#stop(); else this.#go(1); }, STEP);
    this.#draw();
  }
  #stop() { clearInterval(this.#timer); this.#timer = 0; if (this.#review) this.#id('play').textContent = '▶ Phát'; }
}
