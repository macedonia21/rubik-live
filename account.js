// The Google account a visitor signs in with, and the times saved to it. Only the race page loads this, and Firebase with it.
// users/ID = { name, times: { AT: { ms, scramble, by } }, solves: { AT: turns } }. database.rules.json lets only the owner read and write it.
import { Times, readTimes } from './times.js?v=5';
import { config, emulator } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', KEEP = 'rubik3-account', NEWEST = 1000;
export function cleanName(text) { // the access rules allow 20 UTF-16 units, and an emoji can take two or more
  const letters = [...String(text).replace(/\s+/g, ' ').trim()].slice(0, 14);
  while (letters.join('').length > 20) letters.pop();
  return letters.join('').trim();
}
/** A Google name as a player name: as many whole words as fit */
export function shortName(text) {
  const words = String(text ?? '').trim().split(/\s+/); let name = words[0];
  for (const w of words.slice(1)) { if ([...name + ' ' + w].length > 14) break; name += ' ' + w; }
  return cleanName(name) || 'Người chơi';
}
/** Browsers built into apps, where Google may refuse to sign anyone in */
export const inApp = agent => /FBAN|FBAV|FB_IAB|Instagram|Zalo|\bLine\/|Messenger|TikTok|; wv\)/i.test(agent);

/** state: wait (not known yet), out, in, or failed (Firebase can't be reached and nobody was signed in here).
    An account that was in use in this browser counts as signed in at once, also without a network. on(): something changed */
export class Account {
  state = 'wait'; uid = null; name = ''; times = null;
  /** true when the last attempt to save to the account was refused */
  refused = false;
  #on; #f = null; #known; #flying = new Set(); #stop = []; #opened = null;
  constructor(on) { this.#on = on; }
  start() {
    let kept = null; try { kept = JSON.parse(localStorage.getItem(KEEP)); } catch {}
    if (typeof kept?.uid === 'string') this.#open(kept.uid, String(kept.name ?? ''));
    addEventListener('online', () => { if (this.#f) this.send(); else this.#load(); });
    // Another tab signs out: leave now, while this tab may still tell a room about it
    addEventListener('storage', e => { if (e.key === KEEP && e.newValue == null && this.uid) this.#shut(); });
    this.#load();
  }
  #load() {
    this.#known = this.#firebase(); this.#known.catch(e => { console.warn(e); this.#known = null; if (this.state === 'wait') { this.state = 'failed'; this.#on(); } });
  }
  async #firebase() {
    const [app, auth, db] = await Promise.all(['app', 'auth', 'database'].map(n => import(`${SDK}${n}.js`)));
    const project = app.initializeApp(config), database = db.getDatabase(project);
    const who = auth.initializeAuth(project, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence], popupRedirectResolver: auth.browserPopupRedirectResolver });
    if (emulator) { auth.connectAuthEmulator(who, emulator.auth, { disableWarnings: true }); db.connectDatabaseEmulator(database, ...emulator.database); }
    who.languageCode = 'vi'; await who.authStateReady();
    this.#f = { ...db, database, auth, who };
    // Also runs when another tab of this browser signs in or out
    auth.onAuthStateChanged(who, user => { if (user) this.#open(user.uid, this.uid === user.uid ? this.name : shortName(user.displayName), true); else this.#shut(); });
  }
  #open(uid, name, sure = false) {
    if (uid !== this.uid) { this.#quiet(); this.uid = uid; this.times = new Times(uid); this.name = name; this.refused = false; }
    this.state = 'in'; this.#keep();
    if (sure && this.#opened !== uid) { this.#opened = uid; this.#listen(); }
    this.#on();
  }
  #shut() {
    // Another tab signed out and cleared the times; news from the server may have put them back here since
    try { if (!localStorage.getItem(KEEP)) this.times?.clear(); } catch {}
    this.#quiet(); this.uid = null; this.times = null; this.name = ''; this.state = 'out';
    try { localStorage.removeItem(KEEP); } catch {}
    this.#on();
  }
  #quiet() { this.#stop.forEach(f => f()); this.#stop = []; this.#opened = null; this.#flying.clear(); }
  #keep() { try { localStorage.setItem(KEEP, JSON.stringify({ uid: this.uid, name: this.name })); } catch {} }
  #ref(path = '') { return this.#f.ref(this.#f.database, `users/${this.uid}${path}`); }

  #listen() {
    const { onValue, query, limitToLast, limitToFirst, orderByChild } = this.#f, times = this.times, all = this.#ref('/times');
    let newest = null, best = null;
    const got = () => { if (newest && best && times === this.times) { times.merge(readTimes({ ...best, ...newest })); this.#on(); } };
    const no = e => { console.warn(e); this.refused = true; this.#on(); };
    this.#stop.push(
      onValue(query(all, limitToLast(NEWEST)), s => { newest = s.val() ?? {}; got(); }, no),
      onValue(query(all, orderByChild('ms'), limitToFirst(1)), s => { best = s.val() ?? {}; got(); }, no),
      onValue(this.#ref('/name'), s => {
        if (!s.exists()) { this.#f.set(this.#ref('/name'), this.name).catch(() => {}); return; }
        if (s.val() !== this.name) { this.name = s.val(); this.#keep(); this.#on(); }
      }, no));
    this.send();
  }
  /** Sends what the account doesn't have yet. Without a network Firebase waits; after a reload this starts again */
  async send() {
    if (!this.#f || this.#opened !== this.uid || !this.uid) return;
    this.#sendTurns();
    const times = this.times, flying = this.#flying, { added, removed } = times.unsent(), data = {};
    const add = added.filter(t => !flying.has(t.at)), drop = removed.filter(at => !flying.has(at));
    for (const { at, ms, scramble, by } of add) data[at] = { ms, ...(scramble && { scramble }), ...(by && { by }) };
    for (const at of drop) data[at] = null;
    const ids = Object.keys(data).map(Number); if (!ids.length) return;
    ids.forEach(at => flying.add(at));
    const { uid } = this; let ok = true;
    try { await this.#f.update(this.#ref('/times'), data); times.sent(add.map(t => t.at), drop); for (const at of drop) this.#f.remove(this.#f.ref(this.#f.database, `users/${uid}/solves/${at}`)).catch(() => {}); } catch (e) { console.warn(e); ok = false; }
    if (times !== this.times) return;
    ids.forEach(at => flying.delete(at)); this.refused = !ok; this.#on();
    if (ok) this.send(); // for example a time removed while it was on its way
  }

  #sending = new Set();
  // Apart from the times: when these are refused, the times are still saved
  #sendTurns() {
    const { times } = this;
    for (const [at, text] of Object.entries(times.waiting())) {
      if (this.#sending.has(at)) continue; this.#sending.add(at);
      this.#f.set(this.#ref('/solves/' + at), text).then(() => times.dropTurns(at), e => console.warn(e)).finally(() => this.#sending.delete(at));
    }
  }
  /** The turns of the solve with this id, as review.js packed them; null when they were never saved */
  async turns(at) {
    const here = this.times.waiting()[at]; if (here) return here;
    if (!this.#f) await this.#known; return (await this.#f.get(this.#ref('/solves/' + at))).val();
  }

  /** Opens Google's window. Call it straight from a click, or the browser blocks the window. Throws Firebase's error */
  async signIn() {
    const { auth, who } = this.#f ?? (() => { throw Object.assign(new Error('not loaded'), { code: 'auth/network-request-failed' }); })();
    const google = new auth.GoogleAuthProvider(); google.setCustomParameters({ prompt: 'select_account' });
    await auth.signInWithPopup(who, google);
  }
  /** Also takes this account's times out of this browser, sent or not */
  async signOut() {
    if (!this.#f) throw new Error('not loaded');
    const { times } = this; this.#quiet(); times.clear(); try { localStorage.removeItem(KEEP); } catch {}
    await new Promise(r => setTimeout(r, 300)); await this.#f.auth.signOut(this.#f.who); // the pause lets other tabs leave their room first
  }
  /** Removes the times, the name and the Firebase user. Firebase wants a recent sign-in for that, so it may ask for one first */
  async remove() {
    if (!this.#f?.who.currentUser) throw new Error('not loaded');
    const { auth, who, remove } = this.#f, user = who.currentUser, { times } = this;
    if (Date.now() - Date.parse(user.metadata.lastSignInTime) > 240000) await auth.reauthenticateWithPopup(user, new auth.GoogleAuthProvider());
    this.#quiet();
    try { await remove(this.#ref()); } catch (e) { this.#open(user.uid, this.name, true); throw e; }
    times.clear(); await auth.deleteUser(user);
  }
  rename(name) {
    if (name === this.name) return;
    this.name = name; this.#keep(); this.#f?.set(this.#ref('/name'), name).catch(e => console.warn(e)); this.#on();
  }
  /** For the online room: Firebase's database, once it is certain who is signed in */
  async database() {
    if (!this.#known) this.#load();
    await this.#known; if (!this.uid || this.#opened !== this.uid) throw new Error('signed out');
    return { ...this.#f, uid: this.uid };
  }
}
