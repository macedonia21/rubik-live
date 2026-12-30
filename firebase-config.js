// The Firebase project that links the two players. These values are public by design:
// what a visitor may read and write is decided by database.rules.json, pasted into the database's Rules tab.
export const config = {
  apiKey: 'AIzaSyBJ5jtTWuU8iWDORMuPGOmOlosUizkaadM',
  authDomain: 'rubik-live-3x3-online.firebaseapp.com',
  databaseURL: 'https://rubik-live-3x3-online-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'rubik-live-3x3-online',
  storageBucket: 'rubik-live-3x3-online.firebasestorage.app',
  messagingSenderId: '527571078952',
  appId: '1:527571078952:web:c8261d1b45a059bd314a1d',
};
/** For tests: { auth: 'http://127.0.0.1:9099', database: ['127.0.0.1', 9000] } uses the Firebase emulators instead */
export const emulator = null;
