// An online room for two players, kept in Firebase Realtime Database. The rules in database.rules.json decide who may write what.
// rooms/CODE = { created, game: { n, scramble, startAt }, a: seat, b: seat },  seat = { uid, name, online, n, ready, time, turns, wins }
// Seat a made the room. ready, time and turns belong to game number n. time: milliseconds, or -1 for giving up.
// turns: the solve so far, each "milliseconds turn" in the app's hold, such as "1204 R'". wins: games won in this room.
import { SOLVED, equal, move } from './cube-model.js';
import { flip } from './race.js?v=3';
import { config, emulator } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no I, L, O, 0, 1
export const GAVE_UP = -1;
export const newCode = () => { // 31 letters: bytes from 248 up would make some more likely
  let s = ''; while (s.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && s.length < 6) s += LETTERS[b % 31];
  return s;
};
/** Finds the code in what someone typed or pasted: the code itself or the whole link. '' when there is none */
export function readCode(text) {
  const t = String(text).trim(), code = (/[?&]room=([^&#]*)/i.exec(t)?.[1] ?? t).toUpperCase().replace(/[\s-]/g, '');
  return code.length === 6 && [...code].every(c => LETTERS.includes(c)) ? code : '';
}
export function cleanName(text) { // the access rules allow 20 UTF-16 units, and an emoji can take two or more
  const letters = [...String(text).replace(/\s+/g, ' ').trim()].slice(0, 14);
  while (letters.join('').length > 20) letters.pop();
  return letters.join('').trim();
}
/** How a game ended for me: win, lose, tie, none (both gave up), or null while someone is still solving */
export function outcome(mine, theirs) {
  if (mine == null || theirs == null) return null;
  if (mine === GAVE_UP || theirs === GAVE_UP) return mine === theirs ? 'none' : mine === GAVE_UP ? 'lose' : 'win';
  return mine === theirs ? 'tie' : mine < theirs ? 'win' : 'lose';
}

/** The turns in order, up to the first one that is missing or damaged -> [{ ms, m }] */
export function readTurns(turns) {
  const list = [];
  for (let i = 0; turns?.[i] != null; i++) { const [, ms, m] = /^(\d+) ([UDLRFB]['2]?)$/.exec(turns[i]) ?? []; if (!m) break; list.push({ ms: +ms, m }); }
  return list;
}
export const scrambled = scramble => scramble.split(' ').map(flip).reduce(move, SOLVED);
/** Do these turns really solve this scramble, with the last one at this time? */
export const verified = (scramble, turns, time) => turns.length > 0 && turns.every((t, i) => !i || t.ms >= turns[i - 1].ms)
  && Math.max(1, turns.at(-1).ms) === time && equal(turns.reduce((l, t) => move(l, t.m), scrambled(scramble)), SOLVED);

const WINS = 'rubik3-room-wins'; // so that someone who closed the page and comes back keeps their score
const keptWins = place => { try { const w = JSON.parse(localStorage.getItem(WINS)); return w?.place === place && w.wins > 0 ? w.wins : null; } catch { return null; } };

let firebase = null; // one connection for the whole page
async function connect() {
  const [app, auth, db] = await Promise.all(['app', 'auth', 'database'].map(n => import(`${SDK}${n}.js`)));
  const project = app.initializeApp(config), database = db.getDatabase(project);
  // Kept per tab: a reload keeps the seat, and two windows on one computer are two players
  const who = auth.initializeAuth(project, { persistence: auth.browserSessionPersistence });
  if (emulator) { auth.connectAuthEmulator(who, emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(database, ...emulator.database); }
  await who.authStateReady();
  const { uid } = who.currentUser ?? (await auth.signInAnonymously(who)).user;
  return { ...db, database, uid };
}
const slow = (promise, ms = 15000) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(no, ms, Object.assign(new Error('timeout'), { code: 'timeout' })); })]).finally(() => clearTimeout(t)); };
const problem = code => Object.assign(new Error(code), { code });

/** `on` holds what the page does with the news:
    change()      something in the room changed: look at game, mine, theirs, online
    lost()        this seat was taken over, or the room can't be read any more */
export class Room {
  game = null; mine = null; theirs = null;
  /** false while this browser has no connection to Firebase */
  online = false;
  #on; #f; #seat; #offset = 0; #stop = []; #left = false; #startedFor = ''; #sent = 0; #rival = null; #scored = '';
  constructor(on) { this.#on = on; }
  get host() { return this.#seat === 'a'; }
  get link() { return `${location.origin}${location.pathname}?room=${this.code}`; }
  /** a seat's state in the current game: { name, online, wins, ready, time, turns, unverified }, or null when nobody sits there */
  #view(s) {
    if (!s) return null;
    const now = s.n === this.game.n, time = now ? s.time ?? null : null, turns = now ? readTurns(s.turns) : [];
    return { uid: s.uid, name: s.name, online: s.online, wins: s.wins ?? 0, ready: now && s.ready, time, turns, unverified: time > 0 && !verified(this.game.scramble, turns, time) };
  }
  #ref(path = '') { return this.#f.ref(this.#f.database, `rooms/${this.code}${path}`); }

  static async #open(on) {
    const room = new Room(on);
    firebase ??= connect(); firebase.catch(() => { firebase = null; });
    room.#f = await slow(firebase); return room;
  }
  static async create(name, scramble, on) {
    const room = await Room.#open(on), { set, serverTimestamp, uid } = room.#f;
    room.code = newCode(); room.#seat = 'a';
    await slow(set(room.#ref(), { created: serverTimestamp(), game: { n: 1, scramble }, a: { uid, name, online: true, n: 1, ready: false } }));
    return room.#enter();
  }
  /** Throws an error with code: missing (no such room), full, timeout, or one of Firebase's */
  static async join(code, name, on) {
    const room = await Room.#open(on), { get, update, uid } = room.#f; room.code = code;
    if (!(await slow(get(room.#ref('/created')))).exists()) throw problem('missing');
    // Back after a reload? Then this seat is still ours
    const before = await slow(get(room.#ref())).then(s => s.val(), () => null);
    const own = ['a', 'b'].find(s => before?.[s]?.uid === uid);
    for (const seat of own ? [own] : ['b', 'a']) {
      room.#seat = seat;
      // Who isn't in the room can't read the game number, so the seat first says 0: no game yet
      const n = own ? before.game.n : 0, time = own && before[own].n === n ? before[own].time ?? null : null;
      try { await slow(update(room.#ref('/' + seat), { uid, name, online: true, n, ready: false, time, ...(!own && { turns: null, wins: keptWins(code + seat) }) })); return room.#enter(); }
      catch (e) { if (e.code === 'timeout') throw e; }
    }
    throw problem('full');
  }
  async #enter() {
    const { onValue, onDisconnect, update, database, ref } = this.#f, seat = this.#ref('/' + this.#seat);
    const online = this.#ref(`/${this.#seat}/online`);
    this.#stop.push(onValue(ref(database, '.info/serverTimeOffset'), s => { this.#offset = s.val() || 0; }));
    this.#stop.push(onValue(ref(database, '.info/connected'), async s => {
      this.online = !!s.val(); this.#on.change();
      if (!this.online || this.#left) return;
      // The server marks this player as gone when the page closes or the network drops
      try { await onDisconnect(online).set(false); if (!this.#left) await update(seat, { online: true }); } catch {}
    }));
    await slow(new Promise((ok, no) => this.#stop.push(onValue(this.#ref(), s => { this.#read(s.val()); ok(); }, e => { no(e); this.#gone(); }))));
    return this;
  }
  #read(all) {
    if (!all?.game || this.#left) return;
    this.game = all.game; this.mine = this.#view(all[this.#seat]); this.theirs = this.#view(all[this.host ? 'b' : 'a']);
    if (all[this.#seat].uid !== this.#f.uid) { this.#gone(); return; }
    const rival = this.theirs, known = this.#rival; if (rival) this.#rival = rival;
    if (rival && known && rival.uid !== known.uid && rival.name !== known.name) { this.#once(); this.#win(0); } // someone new: the score starts again, with the next game
    this.#score(); this.#on.change(); this.#start();
  }
  // Each player adds their own wins, once per game, also when the page is loaded again
  #score() {
    if (outcome(this.mine?.time, this.theirs?.time) !== 'win') return;
    if (this.#once()) this.#win(this.mine.wins + 1);
  }
  #once() { // true only the first time in each game
    const id = `${this.code}/${this.game.n}`; let last = this.#scored;
    try { last = sessionStorage.getItem('rubik3-scored'); sessionStorage.setItem('rubik3-scored', id); } catch {}
    this.#scored = id; return last !== id;
  }
  #win(wins) {
    try { localStorage.setItem(WINS, JSON.stringify({ place: this.code + this.#seat, wins })); } catch {}
    this.#f.update(this.#ref('/' + this.#seat), { wins: Math.min(999, wins) }).catch(() => {});
  }
  #gone() { if (this.#left) return; this.#close(); this.#on.lost(); }
  #close() { this.#left = true; this.#stop.forEach(f => f()); this.#stop = []; }
  // Both are ready: the host asks the server to stamp the start
  #start() {
    const { set, serverTimestamp } = this.#f, both = [this.mine, this.theirs].every(p => p?.ready && p.online && p.time == null);
    if (!both || this.game.startAt) { this.#startedFor = ''; return; }
    if (!this.host || this.#startedFor) return;
    this.#startedFor = 'asked'; set(this.#ref('/game/startAt'), serverTimestamp()).catch(() => { this.#startedFor = ''; });
  }
  /** When the shared countdown began, on this page's performance.now() clock; null before that */
  get startedAt() {
    // A start of our own shows up first with this computer's guess of the time; the server's own time follows at once
    return this.game?.startAt ? performance.now() + this.game.startAt - (Date.now() + this.#offset) : null;
  }
  #mine(data) { return this.#f.update(this.#ref('/' + this.#seat), { n: this.game.n, ...data }); }
  ready(yes) { this.#sent = 0; return this.#mine({ ready: yes, time: null, turns: null }); }
  /** turns: the whole solve so far, [milliseconds, turn] each. Sends the ones the other player doesn't have yet */
  turns(turns) {
    const more = {}; for (; this.#sent < Math.min(turns.length, 1000); this.#sent++) more['turns/' + this.#sent] = `${Math.floor(turns[this.#sent][0])} ${turns[this.#sent][1]}`;
    if (Object.keys(more).length) this.#mine(more).catch(() => {});
  }
  /** A turn during the countdown: both go back. Too late for that counts as giving up */
  cancelStart() {
    const s = '/' + this.#seat; this.#sent = 0;
    return this.#f.update(this.#ref(), { [s + '/n']: this.game.n, [s + '/ready']: false, [s + '/turns']: null, '/game/startAt': null }).catch(() => this.finish(GAVE_UP));
  }
  finish(time) { return this.#mine({ ready: true, time: time === GAVE_UP ? time : Math.max(1, Math.floor(time)) }); }
  /** A rematch. When both ask at once, the first one counts */
  next(scramble) { return this.#f.set(this.#ref('/game'), { n: this.game.n + 1, scramble }).catch(() => {}); }
  leave() { const { update } = this.#f, seat = this.#ref('/' + this.#seat); this.#close(); return update(seat, { online: false, ready: false }).catch(() => {}); }
}
