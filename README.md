# Board Solver

Reads a screenshot of a Words With Friends board and shows the strongest moves. Runs in the browser. Screenshots never leave the device.

| File | What it does |
|---|---|
| `index.html` | The page and its styles |
| `app.js` | The board, the list of moves, saving, installing and shared screenshots |
| `scan.js` | Reads the board (with its bonus squares wherever they are), blank tiles, your letters and the scores from a screenshot |
| `shapes.js` | What letters and numbers look like in the game, one shape per line. `scan.js` compares with these |
| `shots.js` | Brings up the newest screenshot: in the Android app by itself, on a computer from the folder you choose |
| `solver.js` | Finds and scores moves, and looks ahead for the strategic value |
| `dict.json` | Word lists: ENABLE (public domain), then about 14,600 words Words With Friends added later, gathered from [wwfred](https://github.com/gonsie/wwfred) and [WWF-Cracker](https://github.com/Emmennater/wwf-cracker). Words seen on real boards are listed in `solver.js` |
| `WORDS.md` | The rules for adding words players send, and the words still waiting |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing, offline use and receiving shared screenshots |
| `android/` | The Android app: shows the same files from inside the app, and gives them the newest screenshots |
| `.github/workflows/android.yml` | Builds the app, tries it on simulated phones, and puts a build that passes under Releases |

## Android app

Download: https://github.com/DielzSteven/board-solver/releases/latest/download/board-solver.apk

This is a test version that isn't on the Play Store. It has no internet permission, so it can't send anything anywhere, and it can't update itself: install the newer file over the old one.

`android/beta-key.jks` is a throwaway signing key for this test version only, and it's public on purpose, so only install the app from this page. A Play Store version needs a different app id and a private key that is never put in this repository.

The pictures in `android/test/` are real boards with names, photos and messages painted out.

The code is laid out by [Prettier](https://prettier.io). Run `npx prettier --write .` before a commit, so a change shows up as just the lines you changed.

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

Not connected with Zynga or Words With Friends.
