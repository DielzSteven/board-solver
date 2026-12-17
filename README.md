# Board Solver

Reads a screenshot of a Words With Friends board and shows the strongest moves. Runs in the browser. Screenshots never leave the device.

| File | What it does |
|---|---|
| `index.html` | The page and its styles |
| `app.js` | The board, the list of moves, saving, installing and shared screenshots |
| `scan.js` | Reads the board, blank tiles, your letters and the scores from a screenshot |
| `shots.js` | Brings up the newest screenshot from the folder you choose |
| `solver.js` | Finds and scores moves, and looks ahead for the strategic value |
| `dict.json` | Word list (ENABLE, public domain). Newer words are listed in `solver.js` |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing, offline use and receiving shared screenshots |

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

Not connected with Zynga or Words With Friends.
