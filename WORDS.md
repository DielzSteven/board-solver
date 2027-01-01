# How words get into the list for everyone

The game keeps its full list private, so Board Solver's list has gaps. Players can send words with **Send new words**. Some will be wrong, by mistake or on purpose, so these are the rules.

**For now (from 31 Dec 2026):** only the owner uses the app, and it hasn't been shared. So every new word on the owner's own boards goes straight in: on the phone when the board is scanned, and into `WBPLUS` when a screenshot is looked at here. Letters are still checked for misreads. The rules below start when the app is shared with other players.

1. **Nothing is added automatically.** A word a player adds counts only on that player's device. The button only sends an email.
2. **An email is not proof.** Anyone can change its text, including the part that says a word was read from a board.
3. **The proof is a screenshot of a real game with the word on the board**, after it was played. The game only keeps words it accepts. Look at the word on the picture before adding it: check for misread letters, and that it isn't a move still being placed.
4. **No screenshot, no word yet.** It goes in the "Not confirmed" table below and waits until it turns up on a real board. The one exception is a word another Words With Friends helper suggests: it goes in `WBMAYBE` in `solver.js`, where the app can suggest it but marks it "not confirmed yet". When it's seen on a board, move it to `WBPLUS`. If the game refuses it, take it out.
5. **An odd word needs a second board.** If it looks wrong and no dictionary has it, wait until it's seen in a game with different players, because a picture can be edited.
6. **A wrong word comes out for everyone in the next update**, and goes in the "Refused" table so it isn't added again.

Never write who sent a word, or any player's name, in this file. Screenshots stay out of this project.

Words added from boards are in `WBPLUS` in `solver.js`.

## Not confirmed

| Word | Why it waits |
|---|---|
| AMARONES, BROMELIA, DESTREAM, GRAMPSES, MATTERFUL, MEDRESES, MEISTERS, MESOSAUR, METRAZOL, MICROMESH, MINIMISER, MISNUMBER, MISRHYMED, MIXMASTER, PLEROMAS, REDGUMS, SCAMMERS, SCAMSTER, SEAMFREE, SEROMAS, SMOOGERS, SOMBRER, SOMBREST, STORMERS, SUPREMES, SURFMEN | Suggested by another helper app, 25 Dec 2026. In `WBMAYBE` |
| DETI, OIDS, WH | Read from a zoomed-in screenshot taken in the middle of a move, 25 Dec 2026 |

## Refused

| Word | Why |
|---|---|
| HOWF, HOWFS | The game turned HOWF down in a Letter dice game, 1 Jan 2027. HOWFS is its plural |
