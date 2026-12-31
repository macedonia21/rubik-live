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
- **Timer and online races:** [`race.html`](https://macedonia21.github.io/rubik-live/race.html) shows a scramble, gives 15 seconds to look and times the solve, with the spacebar or a smart cube. Two players with smart cubes can race in an online room. It needs a Google login, and saves your times to your account; open them any time from the menu under your name ("Thành tích"). Only solves with a connected smart cube can be a record ("Kỷ lục"), because the page follows every turn; times taken with the spacebar are saved, but there is no evidence for them. Like WCA competition scrambles, each one leads to a random cube state and is done with white on top and green in front. It is not the official WCA program, so don't use it for competitions.
- **Solve review:** after a solve with a smart cube, "Xem lại" splits it into Cross, four F2L pairs, OLL and PLL, with the time, the pause before the first turn and the number of turns of each part. The 3D cube plays any part again, and each F2L, OLL and PLL case opens its lesson beside it. The turns are saved to your account, so older solves can be reviewed too.
- **Race your shadow:** "Đấu tập" is an opponent that needs nobody else. It gets the same scramble, solves it by CFOP with the formulas from the lessons, and takes about the average of your last 12 solves, without the fastest and the slowest. With at least 10 CFOP solves on a smart cube it also splits its time between Cross, F2L, OLL and PLL as you do. It works with any 3x3, runs in the browser, and its solve can be reviewed afterwards. You need at least one saved solve first.
- **Progress chart:** "Biểu đồ" in the "Thành tích" window shows every solve with the average of five, and the average time for Cross, F2L, OLL and PLL in your recent solves against the ones before. The four parts need at least 10 smart-cube solves with saved turns (the newest 100 count); beginner-method solves count for Cross and F2L only.
- **Smart cube:** the 3D cube follows a connected Xiaomi/Giiker or GAN i Carry 4 cube in the "Khối của bạn" tab, and stays connected when you go between the lessons and the timer. Turns that a GAN cube loses over Bluetooth are worked out from its next position (up to 5 at a time). Other GAN models are untested.

## Run it locally

There is nothing to install or build. You need Python, or any other static file server:

```powershell
python -m http.server 8125 --bind 127.0.0.1
```

Then open <http://localhost:8125>. Opening `index.html` directly from disk shows the lessons, but the smart cube connection does not load.

Connecting a cube uses Web Bluetooth, so it needs Chrome or Edge, and an `https` or `localhost` address. A GAN cube also needs its MAC address, which the page asks for once; the "?" beside the field shows how to find it.

## Tests

With Node.js 22.7 or later:

```powershell
node --test
```

This checks the cube model, the reading of smart cube messages, the rules of timed solves and online rooms, the solve review, the progress chart's numbers, the shadow's solves, and that every formula does what its lesson says.

To test the connection in a browser without a real cube, open the local page and run this in the console. It uses a simulated Xiaomi/Giiker cube and prints a PASS or FAIL line for each check:

```js
(await import('/live-check.js')).run().then(console.log)
```

## Files

| File | Purpose |
|---|---|
| `index.html` | The main page, which shows the lessons |
| `scramble.html` | Sends old links to the race page |
| `lessons.js` | All lessons, and the pictures of their cases. The solve review shows them too |
| `cube-formulas.js` | The cube as stickers, its turns and the triggers in formulas, for the lessons |
| `cube-player.js`, `cube-player.css` | The 3D cube, move label and play buttons, used by the lessons |
| `race.html`, `race-page.js` | Timed solve with 15 seconds to look first (can be turned off when alone): any 3x3 with the spacebar, or a smart cube that starts and stops the clock |
| `account.js` | Signing in with Google, and saving names, times and the turns of smart-cube solves to the account. The race page asks everyone to sign in; the lessons don't load it |
| `review.js` | Splits a smart-cube solve into Cross, F2L, OLL and PLL, and names the cases |
| `cases.js` | How each CFOP case looks, made from the lessons; a test compares the two |
| `review-view.js` | The window that shows the review, plays the solve again and shows the lesson of a case |
| `review-cases.mjs` | Reads the CFOP cases and formulas from the lessons, for the tests |
| `room.js` | The online room for two smart-cube players: link, shared scramble and start, results |
| `firebase-config.js` | The Firebase project the rooms use (public values) |
| `database.rules.json` | Who may read and write rooms and accounts. Changes must be pasted into the Realtime Database's Rules tab |
| `fake-player.js` | A simulated player for trying a room alone; how to use it is at the top of the file |
| `shadow.js` | The shadow: solves a scramble by CFOP, at the player's pace |
| `formulas.js` | The lesson formulas with face turns only, made from the lessons; a test compares the two |
| `progress.js`, `progress-view.js` | The progress chart: the time of each part, and the drawing |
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
