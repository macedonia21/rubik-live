# Giải Rubik 3x3

A web page for learning to solve the 3x3 Rubik's cube on an animated 3D cube. It can also connect to a Xiaomi/Giiker or GAN i Carry 4 smart cube over Bluetooth, so the 3D cube follows the turns you make by hand.

**Open it: <https://macedonia21.github.io/rubik-live/>**

The page is in Vietnamese. For how to use it, see the [Vietnamese user guide](HuongDanSuDung.md).

## What it does

- **Beginner method:** 7 steps that only turn single faces.
- **2x2 cube (first sample):** pick 2x2 in the page title for a 3-step method that reuses the 3x3 formulas.
- **CFOP:** Cross, F2L (41 cases), OLL (57) and PLL (21). A small set of basic formulas in each of F2L, OLL and PLL is enough to solve every case in that step.
- **Practice from a solved cube:** setup moves for each F2L, OLL and PLL case.
- **Your own cube:** paint the 3D cube to match yours, check that it is valid, and turn it on screen. The page does not work out a solution for it.
- **Timer and online races:** [`race.html`](https://macedonia21.github.io/rubik-live/race.html) shows a scramble, gives 15 seconds to look and times the solve, with the spacebar or a smart cube. Two players with smart cubes can race in an online room. It needs a Google login, and saves your times to your account. Like WCA competition scrambles, each one leads to a random cube state and is done with white on top and green in front. It is not the official WCA program, so don't use it for competitions.
- **Smart cube:** the 3D cube follows a connected Xiaomi/Giiker or GAN i Carry 4 cube in the "Khối của bạn" tab. Other GAN models are untested.

## Run it locally

There is nothing to install or build. You need Python, or any other static file server:

```powershell
python -m http.server 8125 --bind 127.0.0.1
```

Then open <http://localhost:8125>. Opening `index.html` directly from disk shows the lessons, but the smart cube connection does not load.

Connecting a cube uses Web Bluetooth, so it needs Chrome or Edge, and an `https` or `localhost` address. A GAN cube also needs its MAC address, which the page asks for once.

## Tests

With Node.js 22.7 or later:

```powershell
node --test
```

This checks the cube model, the reading of smart cube messages, and that every formula does what its lesson says.

To test the connection in a browser without a real cube, open the local page and run this in the console. It uses a simulated Xiaomi/Giiker cube and prints a PASS or FAIL line for each check:

```js
(await import('/live-check.js')).run().then(console.log)
```

## Files

| File | Purpose |
|---|---|
| `index.html` | The main page and its lessons |
| `scramble.html` | Sends old links to the race page |
| `cube-player.js`, `cube-player.css` | The 3D cube, move label and play buttons, used by the lessons |
| `race.html`, `race-page.js` | Timed solve with 15 seconds to look first (can be turned off when alone): any 3x3 with the spacebar, or a smart cube that starts and stops the clock (one player so far) |
| `account.js` | Signing in with Google, and saving names and times to the account. The race page asks everyone to sign in; the lessons don't load it |
| `room.js` | The online room for two smart-cube players: link, shared scramble and start, results |
| `firebase-config.js` | The Firebase project the rooms use (public values) |
| `database.rules.json` | Who may read and write rooms and accounts. Changes must be pasted into the Realtime Database's Rules tab |
| `fake-player.js` | A simulated player for trying a room alone; how to use it is at the top of the file |
| `times.js` | The spacebar timer and each account's times, kept in the browser until the account has them too |
| `race.js` | The rules of a timed solve: scramble check, countdown, clock |
| `cube-view.js` | The 3D cube on the race page |
| `three.min.js` | [Three.js](https://threejs.org) r128 (MIT license) |
| `cube-connection.js` | Finds a smart cube over Bluetooth and follows it |
| `keep-cube.js` | Keeps the cube connected between the lesson page and the race page: the second page opens in a frame over the first |
| `mac-help.js` | The "?" that explains how to find a GAN cube's MAC address |
| `live.js` | Keeps the lesson page's 3D cube in step with the smart cube |
| `giiker.js` | Reads Xiaomi/Giiker messages |
| `gan.js` | Reads GAN i Carry 4 messages, based on [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) (MIT license) |
| `scramble-worker.js` | Makes the scrambles, using the [cubejs](https://github.com/ldez/cubejs) solver (MIT license, included in the file) |
| `cube-model.js` | Cube layouts, turns and tracking |
| `fake-cube.js`, `fake-gan.js` | Simulated smart cubes for the tests |
| `live-check.js` | Connection test that runs in the browser |
| `*.test.js` | Node tests |

## Publishing

GitHub Pages serves the `main` branch, so every push to `main` updates the live page.
