// A small 3D cube that follows a layout. Held as in competitions: white up, green front. Needs three.min.js loaded first.
import { PLACES, SOLVED, equal, move } from './cube-model.js';

const COLOUR = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };
const COLOURS = { Y: '#ffd500', W: '#f5f5f5', G: '#009b48', B: '#0051ba', O: '#ff5800', R: '#c41e3a' };
// The user's own sticker colours, chosen on the lesson page
try { const own = JSON.parse(localStorage.getItem('rubik3-colors')); for (const k in COLOURS) if (/^#[0-9a-f]{6}$/i.test(own?.[k])) COLOURS[k] = own[k]; } catch {}
const AXIS = { U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1] }; // axis, layer, direction
const HOME = { x: 0.38, y: -0.62 };

export class CubeView {
  layout = SOLVED; #queue = []; #anim = null; #turnTo = null; #drawing = false; #cubies = []; #stickers = [];
  constructor(box) {
    const T = window.THREE;
    this.box = box;
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    box.append(this.renderer.domElement);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
    const light = new T.DirectionalLight(0xffffff, 0.5); light.position.set(3, 6, 8); this.scene.add(new T.AmbientLight(0xffffff, 0.78), light);
    this.world = new T.Group(); this.world.rotation.set(HOME.x, HOME.y, 0); this.scene.add(this.world);
    this.held = new T.Group(); this.held.rotation.z = Math.PI; this.world.add(this.held); // the layouts have yellow up
    this.pivot = new T.Group(); this.held.add(this.pivot);
    const body = new T.BoxGeometry(0.97, 0.97, 0.97), black = new T.MeshLambertMaterial({ color: 0x101113 });
    const shape = new T.Shape(), h = 0.42, r = 0.09;
    shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r); shape.quadraticCurveTo(h, h, h - r, h);
    shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
    const tile = new T.ShapeGeometry(shape), pieces = new Map();
    PLACES.forEach(({ p, n }, i) => {
      let g = pieces.get(p.join());
      if (!g) { g = new T.Group(); g.userData.p = p; g.position.set(...p); g.add(new T.Mesh(body, black)); pieces.set(p.join(), g); this.held.add(g); this.#cubies.push(g); }
      const m = new T.Mesh(tile, new T.MeshLambertMaterial({ side: T.DoubleSide }));
      m.position.set(...n).multiplyScalar(0.49);
      if (n[0]) m.rotation.y = n[0] * Math.PI / 2; else if (n[1]) m.rotation.x = -n[1] * Math.PI / 2; else if (n[2] < 0) m.rotation.y = Math.PI;
      g.add(m); this.#stickers[i] = m;
    });
    this.#paint();
    new ResizeObserver(() => this.#size()).observe(box); this.#size(); this.#drag();
  }
  /** Shows the layout. moves: the turns that lead to it, played one by one; without them the cube is simply redrawn */
  show(layout, moves = []) {
    const last = this.#queue.at(-1)?.layout ?? this.#anim?.layout ?? this.layout;
    if (equal(last, layout) && !moves.length) return;
    let l = last; const steps = moves.map(m => ({ m, layout: l = move(l, m) }));
    // Turns that don't lead there, or too many waiting: jump
    if (!steps.length || !equal(l, layout) || this.#queue.length + steps.length > 6) { this.#queue = []; this.#rest(); this.layout = layout; this.#paint(); }
    else this.#queue.push(...steps);
    this.#draw();
  }
  /** Holds the cube with this face at the bottom */
  hold(face) {
    const T = window.THREE, down = PLACES.find(s => s.face === face).n;
    if (face === 'U') this.held.rotation.set(0, 0, Math.PI); else this.held.quaternion.setFromUnitVectors(new T.Vector3(...down), new T.Vector3(0, -1, 0));
    this.#draw();
  }
  /** Turns the view, not the cube: home is white up, green front; back shows the other side */
  home() { this.#look(HOME.y); }
  back() { this.#look(HOME.y + Math.PI); }
  #look(y) {
    const now = this.world.rotation.y; // the short way round, however far it was dragged
    this.#turnTo = { x: HOME.x, y: y + Math.round((now - y) / (2 * Math.PI)) * 2 * Math.PI }; this.#draw();
  }

  #paint() { this.layout.forEach((home, i) => this.#stickers[i].material.color.set(COLOURS[COLOUR[PLACES[home].face]])); }
  #size() {
    const { clientWidth: w, clientHeight: h } = this.box; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.position.z = 10.6 / Math.min(1, w / h); this.camera.updateProjectionMatrix(); this.#draw();
  }
  #rest() {
    this.#anim = null;
    for (const c of [...this.pivot.children]) { this.held.attach(c); c.position.set(...c.userData.p); c.rotation.set(0, 0, 0); }
    this.pivot.rotation.set(0, 0, 0);
  }
  // Draws only while something moves
  #draw() { if (!this.#drawing) { this.#drawing = true; requestAnimationFrame(t => this.#frame(t)); } }
  #frame(now) {
    this.#drawing = false;
    if (!this.#anim && this.#queue.length) {
      const job = this.#queue.shift(), [axis, layer, sign] = AXIS[job.m[0]], turns = job.m[1] === '2' ? 2 : job.m[1] ? -1 : 1;
      for (const c of this.#cubies) if (c.userData.p[axis] === layer) this.pivot.attach(c);
      this.#anim = { ...job, axis: 'xyz'[axis], angle: sign * turns * Math.PI / 2, start: now, time: this.#queue.length > 1 ? 60 : 130 };
    }
    if (this.#anim) {
      const a = this.#anim, k = Math.min(1, (now - a.start) / a.time);
      this.pivot.rotation[a.axis] = a.angle * k * (2 - k);
      if (k === 1) { this.#rest(); this.layout = a.layout; this.#paint(); }
    }
    if (this.#turnTo) {
      const r = this.world.rotation, { x, y } = this.#turnTo;
      r.x += (x - r.x) * 0.15; r.y += (y - r.y) * 0.15;
      if (Math.abs(x - r.x) + Math.abs(y - r.y) < 0.002) { r.x = x; r.y = y; this.#turnTo = null; }
    }
    this.renderer.render(this.scene, this.camera);
    if (this.#turnTo || this.#anim || this.#queue.length) this.#draw();
  }
  #drag() {
    let from = null; const box = this.box, r = this.world.rotation;
    box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; from = e; this.#turnTo = null; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', e => {
      if (!from || e.pointerId !== from.pointerId) return;
      r.y += (e.clientX - from.clientX) * 0.01; r.x = Math.max(-1.3, Math.min(1.3, r.x + (e.clientY - from.clientY) * 0.01)); from = e; this.#draw();
    });
    for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { from = null; });
    box.addEventListener('dblclick', e => { if (!e.target.closest('button')) this.home(); });
  }
}
