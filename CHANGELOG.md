# Board Solver change log

Newest first. Times are UTC (the same as Accra).

## 0.6 · 17 Dec 2026: fixes "Chrome isn't responding"
- **Removed** the newest-screenshot popup on Android. Chrome has a known fault there: it stops responding when a page reads a folder with many files. It still works on computers.
- **Changed** the app to point to the quickest way on Android: Send, then Board Solver.
- **Changed** a shared screenshot to skip solving the previous board first, limited how long the Smart pick can think, and made the update check lighter.

## 0.5 · 17 Dec 2026: your newest screenshot pops up by itself
- **Added** a popup with the newest screenshot when the app is opened or returned to. Choose the Screenshots folder once. Needs Chrome 132 or later on Android, or Chrome or Edge on a computer.
- **Added** a grid of other recent screenshots, and a choice to solve the newest one without asking.
- **Changed** reading to start while the popup is showing, so the answer is ready sooner.
- **Changed** opening: the app starts from the copy on the device, then offers an update when there is one.

## 0.4 · 17 Dec 2026: fewer taps, steadier advice
- **Added** a row of the best moves right under the board, with the Smart pick shown on the board by itself.
- **Added** learning new words from a clearly read board.
- **Fixed** the Smart pick overstating small differences. It now looks three times harder, and takes the highest score when nothing is clearly better.

## 0.3 · 16 Dec 2026: share a screenshot straight from the game
- **Added** installing on a phone or computer, and use without internet.
- **Added** sharing on Android: screenshot the game, tap Share, choose Board Solver, and it reads the board at once.
- **Added** a Paste screenshot button, for iPhones and anywhere else a picture can be copied.

## 0.2 · 16 Dec 2026: strategy
- **Added** a strategic value for the strongest moves, with reasons, and sorting by it.
- **Added** swap advice, and a chance of winning from the two scores.
- **Added** reading both scores from the screenshot.
- **Tested** over 310 simulated games against always playing the highest score: won 73%.

## 0.1 · 16 Dec 2026: first version
- Reads the board, blank tiles and your letters from a screenshot, or lets you type them in.
- Finds every move for the word list, with bonus squares counted, on 15 × 15 and 11 × 11 boards.
- Shows the letters still to come.
