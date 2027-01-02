# Board Solver change log

Newest first. Times are UTC (the same as Accra).

## 0.75 · 2 Jan 2027: the swap check starts again when your words change
- **Fixed:** if you said a word was refused, or added one to your list, "Thinking of swapping?" kept its old numbers on the screen. It could go on saying a swap "beats UNIVERSE" after you'd said UNIVERSE was refused. It now clears, and your next tap uses the new word list.
- It also clears if the tile set changes, as when a Ladder target is read. Changing only a score keeps the result, because scores aren't part of it.
- **Checked** with two real boards with boosted letters. The result clears when boosts on the rack or the board arrive with a scan, and again on Undo. 0.73 kept the old numbers in all 4 cases, and 0.74 already cleared them.

## 0.74 · 2 Jan 2027: swapping the letter you tapped
- **Fixed:** with two of the same letter and one of them boosted, such as an E worth 15 and a plain E, tapping the boosted one in "Thinking of swapping?" worked out swapping the plain one. The numbers looked as if you'd kept the good E. On a test board, the average next turn went from 82 to 36 points for that swap.
- **Fixed:** "Pick the best letters to swap" could cross out the boosted letter when its numbers were for swapping the plain one. It now crosses out the one it means, which is always the copy worth less.
- **Added** the points on boosted letters in the swap check, so you can tell the two apart. Smart pick says them too when it suggests a swap: "the letters you'd keep: E(15)".
- **Fixed:** a new scan with the same letters but different boosts kept the old swap result on the screen. Tapping a letter and then Clear straight away ran a swap of nothing.
- **Checked** in Chrome in the old and new versions. With no boosted letters, 24 swap checks gave the same numbers as before. 16 Smart picks, 8 of them with boosted letters, are the same too.

## 0.73 · 2 Jan 2027: the right squares on 11 × 11 boards
- **Fixed:** after a Legendary Ladder game, "Clear board" and "Load example" went back to the Solo Challenge tiles but put TL on the four inner squares, where the game has DL. The app was working out the layout from the board it was about to replace. It now notes which game a board is from when you scan it.
- **Fixed:** "Use the standard layout" on a Ladder board gives the Ladder's own squares. It used to turn them into squares no game has, without the QL ones. Painting a QL on a Solo Challenge board by mistake no longer confuses it either.
- **Fixed:** the 11 × 11 board started with the same wrong TL squares on a new phone, before any scan. An empty board saved that way is put right when the app opens. One with letters on it is left as it is, so use "Use the standard layout" there.
- A normal Ladder scan no longer says "This board has its own bonus squares".
- **Checked** each of these in the old and new versions, with Undo and after closing the app. 72 pictures (31 of them 11 × 11) gave the same squares and moves as before. The Ladder's layout comes from one screenshot.

## 0.72 · 2 Jan 2027: updates still come through if registering fails
- **Fixed:** the "New version ready" button was only set up once sw.js had registered. On a phone that already had the app, a failed or stuck registration meant staying on the old version with no message. The page now listens from the start and asks the worker from your last visit.
- **Checked** in Chrome on a second visit with a newer version on the site, with registering working, failing and never answering. The button shows and loads the new version each time.

## 0.71 · 2 Jan 2027: the app icon doesn't wait for the offline file
- **Fixed:** the icon and the manifest were only added to the page once sw.js, the offline file, had loaded. On a slow connection, or if it failed, adding the site to a phone gave a plain bookmark. They're there from the start now.
- **Fixed:** if Chrome offers to install before sw.js is in, the offer is kept and the Install button shows as soon as it is.
- The install card still waits for sw.js, so a copy of the site without it never offers something it can't do. The wording is the same.
- **Checked** in Chrome with sw.js quick, 4 seconds late and missing, as an iPhone, an Android phone and a computer.

## 0.70 · 2 Jan 2027: code that's easier to change
Nothing changes in what the app does.
- The letter and number shapes moved out of scan.js into their own file, shapes.js, one shape per line. scan.js goes from 139 KB to 60 KB, and adding a shape is now a one-line change.
- The code is laid out with Prettier, one step per line. Before, whole functions sat on single lines, so a small change was hard to spot. That commit has layout only, and .git-blame-ignore-revs keeps it out of GitHub's blame view.
- **Checked:** before and after the layout change, all five files are the same program with the same comments. All 373 shapes are identical. The reader gave the same answers on 98 pictures and the solver on the 8 test boards, at the same speed. Updating an installed app works, and so does scanning offline.

## 0.69 · 2 Jan 2027: a proper card when the link is shared
- **Added** a description for search engines, and a title, text and logo for the card that shows when the link is pasted in a chat or a post. The two web addresses in it are written out in full, so they need changing if the site moves.
- The page's styles are all in its head now. They were spread over 6 places in the body, which browsers allow but HTML doesn't.
- The feedback email address is written in one place in app.js. It was in two, so changing one would have sent new words and problem reports to different places.
- The claude:search tag stays, with a comment. Claude uses it to describe the copy of the app on claude.ai.
- **Checked** on a phone and a wide screen, in light and dark: the same 175 style rules in the same order, and all 550 elements look the same as before.

## 0.68 · 2 Jan 2027: cut-off boards get a warning
- **Fixed:** if a picture had the top or bottom of the board cut off, the app suggested moves from the part it could see. It now says part of the board is cut off, as it already did for the sides.
- **Fixed:** squares that fell outside the picture were filled in as Mystery Tiles (?). They're left empty now.
- **Fixed** in the Android app: if the phone's list of screenshots can't be read, a picture you share to the app is still solved.
- **Fixed** on computers: if the browser can't save which Screenshots folder you chose, the app carries on and lets go of its storage. Some failures used to leave it waiting for good.
- The reader loads its digit shapes itself whenever it needs them, so it can't end up without its 7s.
- **Checked** on 74 screenshots, which read exactly as before, and on 90 made by cutting boards off. 44 of those had made-up ? squares before, and none do now.
- **Not solved:** on a Superscore or 11 × 11 board with the top or bottom cut off, the reader can misjudge where the board starts and give no warning. That happened on 16 of the 90.

## 0.67 · 2 Jan 2027: installing works on any address
- **Fixed:** installing, working offline and taking a shared screenshot, and the Paste button, only worked on a github.io address. On your own domain they would have been missing, with no message. Now the page asks for its offline file (sw.js) and sets these up if it loads.
- The copy on Claude still leaves these out, because a page shown inside another page can't be installed.
- **Checked** in Chrome on a made-up domain, on localhost, inside a frame and on a copy without sw.js. On the made-up domain it can be installed, opens offline and reads a shared screenshot. Before, none of those worked there.

## 0.66 · 2 Jan 2027: blanks are counted right
The scan kept at most 2 blanks on any board, but some games have more.
- **Fixed:** Legendary Ladder boards can now have 4 blanks. On one Ladder screenshot with 2 blanks on the rack, a blank L on the board was taken for an ordinary L.
- **Fixed:** Superscore has 3 blanks and 11 E's. The app had 2 blanks and 12 E's, because the count it came from had taken a blank for an E. On 13 Superscore boards, the most ever seen of each tile adds up to exactly 95, the whole set. Nine of those boards have 3 blanks.
- **Fixed:** the orange bubble with the last move's score can cover a tile's points, and the scan took that tile for a blank. On 30 of 447 boards an ordinary tile counted as 0 points because of it. A tile whose points are covered now counts as an ordinary letter. If it really is a blank, tap it and choose Blank tile.
- "Letters still to come" is right on these boards now. On one Superscore board it used to say there were too many D's. Now it says your opponent holds C, O and O.
- **Checked** on 447 screenshots: blanks changed on 40 boards, each changed tile was looked at, and no letter, rack or target changed. On 5 of those boards the best move scores 1 point more than the app said.
- **Not solved:** on a darkened screen the bubble has a different colour, so it isn't recognised there.

## 0.65 · 2 Jan 2027: 57 more words
- **Added** to the built-in list, so every copy of the app has them: ATRETIC, BANC, BARFIS, BEGEM, CATRIGGED, CAURI, CHEUGY, CHICALOTE, COLBY, COLBYS, DATINGS, DEP, DEVI, DIVULSED, DOMA, ERUVS, EXOME, FAM, FAV, FAVS, FIDDLINGS, FUBAR, GACH, GALED, GAUCHERS, GITCH, GORDITA, GOY, HORSIE, HOTLINERS, HOUSIEST, JARGONY, JIAOS, LOR, LOTTER, LUN, MES, MEWSES, OFFA, ONCET, PERC, RAVIER, REKNOT, SHAMBLY, SHHH, TEC, TRACHL, UNBURY, UNTRACKS, VAX, VOGS, VOLKS, WAGYU, WELP, YEET, YEETS, ZAIDA.
- **Checked** that the solver finds all 57 as moves.

## 0.64 · 2 Jan 2027: leftover debug code is gone from the screenshot reader
- Removed VDUMP, FLAMES, BARV and BARR from scan.js, and the lists that were only there to fill them. They collected number shapes while the reader was learning to read tile points. The app never turned them on, so boards are read exactly as before.
- To collect those shapes again, the code is in 0.63's scan.js.
- **Checked:** compiled with the switch off, the old file and the new one are the same program. They also gave identical answers on 74 pictures, 59 of them boards.

## 0.63 · 2 Jan 2027: the Android app can't start the popup twice
- The newest-screenshot popup has one start for the Android app and one for the website. If the app were ever loaded from the website's address, both would run: the page would listen twice for you coming back to it, and the website's install card and offline copy would turn up inside the app. Now only the app's own start runs. Nobody has seen this happen, because the app loads from its own address.

## 0.62 · 2 Jan 2027: easier to install from Chrome
Chrome only shows its one-tap install after you've used the page for a while (a tap and about 30 seconds), so on a first visit from Android the install card stayed hidden and there was nothing to tap.
- The card now shows on Android straight away, with where to find it: tap ⋮ at the top right of Chrome, then Add to home screen, then Install.
- Once Chrome allows it, the card switches to a one-tap Install button. If you tap "not now", it says where to find it later.
- The installed version updates itself. It opens from the copy on your phone, checks for a newer version, and shows "New version ready. Tap to update" when there is one. The Android test app doesn't update itself, so this is the one to keep.
- Checked in Chrome at Android phone size: no install problems reported, the steps show on first visit, and the button works.

## 0.61 · 2 Jan 2027: end-game results you can trust
With the bag empty, the search stopped looking at a move as soon as one reply made it worse than the best move so far. That's fine for choosing the pick, but the page still said "Every plan of theirs" and showed the unfinished margin as the result. So a move could be marked green and really lose.
- **Fixed:** the pick is shown first, then the other moves are finished in the background: first whether each one wins or loses, then by how much. A move only says "every plan" once every plan has been searched.
- If there isn't time to finish a move, it says so. "Win by 5+" and "Lose by 5+" mean at least 5. A move that could go either way gets no colour.
- **Fixed:** deeper in the search, the limits that decide which replies can be skipped didn't allow for the points just played, so some good replies were skipped by mistake. In 28 test end games, 134 of 685 margins were wrong before, from this and from stopping early. The pick was right every time.
- **Faster:** tighter limits, and positions that come up again in another order aren't searched twice. With few letters left, the pick takes about half as long.
- With 6 or fewer letters left between you, every spot is now tried for every word. With more, it's the best few spots for each set of letters, and the page says that.
- **Checked** against a search with no shortcuts: the same margin and plans for all 685 moves, and for another 1,596 with frozen squares or only a few turns left. Boosted tiles were checked too, on 266 moves.

## 0.60 · 2 Jan 2027: a fairer swap check, and your opponent's likely plurals
- **Fixed:** since 0.33, working out your opponent's moves was meant to allow about 5,500 likely plurals the word lists are missing. Only the end game did. Now the look-ahead before it does too, and so does the part that finds the squares they'd want most. What it tells you to play still uses only words it's sure of.
- **Fixed** in Swap check: ? squares counted as no bonus, so on a Superscore board both playing and swapping looked worth less than they are. They now count at their average, like in Smart pick. On one board it called playing and swapping nearly even, 124 to 120. It's now 179 to 122 for playing.
- When your best word lands on a ?, Swap check shows both numbers, for example "51, about 80 with its ? bonus".
- **Fixed:** Swap check no longer shows on your last move. It was still adding up a next turn you don't have.
- **Fixed** in Smart pick and Swap check: a ? square can boost the letters on your rack for later turns. That's no longer counted for a player who has no later turn.
- Frozen squares still make no difference in Swap check, because they only stop your opponent and it only looks at your own words.
- **Checked:** on the 8 test boards, Smart pick gives the same answers as 0.59 without the extra plurals, and the same picks with them. Swap check is unchanged on boards without ? squares. It was also tried on 6 Superscore screenshots.

## 0.59 · 2 Jan 2027: event boards scroll into view too
After you pick a screenshot from the popup, the page goes to the solved board. On event boards it stayed at the top.
- **Fixed:** it decided whether the scan had worked by checking that the message started with "Read". On Superscore, Solo Challenge and Legendary Ladder boards the message starts with a note, such as "4 of 5 moves left". The scan now says itself whether it read a board.
- **Fixed:** with a picture sent from Android's Share button on the website, the page scrolled down even when no board was found, past the message that says why. It now stays at the top.
- **Checked** on 9 screenshots: 8 boards, 7 of them event boards, go to the board, and a picture with no board stays at the top.

## 0.58 · 2 Jan 2027: the end game knows about ice and the last move
Once the bag is empty, Smart pick searches every plan to the end. That search didn't know two rules of the event games.
- **Fixed:** it ignored the moves left. It planned turns that would never happen and counted leftover letters, so on your last move it could pass up points. With Q U I T S on one board it picked QI for 11 when SUQ scored 26. Now it stops when the game does.
- **Fixed:** it ignored frozen squares and let your opponent play on them.
- **Fixed** in every look-ahead: if you play on a frozen square yourself, the freeze is cancelled. That's Zynga's rule for Tile Freeze, and the app assumed the ice stayed.
- On the very last turn, playing your last letter no longer adds the other player's leftover letters. The move is worth its points.
- **Checked** against a separate search of every reply: 110 small end games with and without ice, and with 1, 2, 3 or unlimited moves left, all the same. 0.57 was wrong on 30 of them. With nothing frozen and no move limit, all 8 test boards give the same answers as before.
- **Not known:** how many turns a freeze lasts. It's treated as staying until you play on it.

## 0.57 · 2 Jan 2027: each board size keeps its own game
- **Fixed:** the score, moves left and target were shared between the 15 × 15 and 11 × 11 boards. Going from a Legendary Ladder game to a 15 × 15 board took the Ladder's target along. Now each size keeps its own, and its letters and boosted letters too, so you can go back and forth between two games. They're still there after you close the app.
- A size with no game yet starts empty, but letters you've already typed come along, in case you typed them before choosing the size.
- Scanning or clearing a board on one size leaves the game on the other alone.

## 0.56 · 2 Jan 2027: a boost belongs to one tile
A Fire Tile or Powerful Tile raises the points of particular tiles. The list of moves knew which copy was boosted, but everything that looks further ahead gave the boost to the letter: every copy you held, every copy you drew later, and even after you'd swapped the boosted tile away. So Smart pick, the end game and the swap check could promise points you couldn't get.
- **Fixed:** every tile now carries its own points through the whole look-ahead. Play or swap the boosted tile and the boost goes with it. Other copies, and ones you draw, have their usual points.
- **Fixed** after "I played this": the boosts of the tiles you'd just played stayed with your hand. On one Fire Tile board, drawing A, I, D and E after VIAND got you DACOIT at the top, with points from tiles already on the board.
- **Fixed:** a boosted tile keeps its points on the board once it's played, so words built on it later are counted right. Undo puts it all back.
- When you swap one of two copies, it's assumed you keep the boosted one.
- **Checked** against a slow, separate calculation: 24 racks with boosted copies, duplicates and blanks, and 5 end games, all the same. Without boosts, Smart pick gives exactly the same answers as before on the 8 test boards.

## 0.55 · 2 Jan 2027: Undo puts everything back, and Clear really starts again
- **Fixed:** Undo only brought back the letters, scores, bonus squares and frozen squares. It lost the rest: boosted letters on the board and rack, moves left, the Ladder target, the board's layout, the yellow Confetti rings and the screenshot's own squares. After undoing a scan you could be looking at one game with another game's settings. Undo now keeps the whole game, for both board sizes, along with the letters marked as hard to read, the missing-letters warning and the "This is an example" note. Words you've added are left alone.
- **Fixed:** Clear board kept the Superscore layout, so a normal game typed in afterwards was counted with 95 tiles, not 104. Clear now goes back to the standard squares and tile set.
- **Fixed:** the example board could show the last game's boosted letters, frozen squares, moves left, target or "I could only read 5 of your 7 letters" warning. It now starts clean.
- **Checked:** 8 kinds of change on a Superscore board and a Legendary Ladder board, each undone and compared with how it was before, plus several changes undone one by one.

## 0.54 · 2 Jan 2027: a button back to the top
- **Added** a round arrow button at the bottom of the screen: in the middle on phones, so it doesn't cover the points, and on the right on wide screens. It shows up once you've scrolled down about a screen, and a tap takes you back to the top. It hides while you're typing so it doesn't cover the box.

## 0.53 · 1 Jan 2027: HOWF is out
- **Removed** HOWF and HOWFS from the list for everyone. The game turned HOWF down in a Letter dice game. It's noted in WORDS.md.

## 0.52 · 31 Dec 2026: green when a move wins the game, red when it loses
Once the bag is empty the app plays every move out to the end, but you had to read through the text to find out whether you'd win.
- **Added** a colour label with the final margin: green "Win by 7", red "Lose by 11", grey for a tie. It's on the Smart pick card, on the quick buttons under the board and on each move in the list, so you can see at a glance which words win. The label says win or lose in words too, for anyone who can't tell red from green.
- The win and lose parts inside the longer text are highlighted the same way. None of the text was taken out.
- The labels need both scores filled in. They only show when the bag is empty, because before that the result isn't known yet.
- **Checked** on 8 made-up end games: all 240 moves had the right colour, in dark and light mode.

## 0.51 · 31 Dec 2026: new words on your boards go straight into the dictionary
You're the only one using the app for now, so there's no need to send words in to be checked.
- **Changed:** when a board you scan has a word the list doesn't know, the message now says "Added to your dictionary", and it counts straight away. It no longer asks you to send the word. "Take it out" is there in case a letter was misread.
- A word with a letter the app couldn't read clearly is still outlined in red with an Add button. If 9 or more words look new at once, none go in by themselves, because that usually means the board was misread.
- **Added** 4 words from your boards to the built-in list, so every copy of the app has them: ZEDA, CREDS, BELLINGS and COMPAS.
- WORDS.md says this is how it works for now. The stricter rules start when the app is shared.

## 0.50 · 28 Dec 2026: the right letters for Superscore, and clearer reasons
Superscore games have 95 tiles. The app counted 104, the number in a normal game, so near the end it said 27 letters were left when there were 16.
- **Fixed:** Superscore boards now use their own tile set. It comes from a game's Tile Bag plus the board and rack, and 15 other Superscore boards add up to 95 as well. "Letters still to come", Smart pick, the swap check and the missing-letters warning all use it. Normal games stay at 104, Solo Challenge at 64 and Legendary Ladder at 66.
- **Changed:** when Smart pick isn't the highest score, the card now gives the biggest reason first: your next turn, their best answer, or the Mystery Tile it lands on. It used to name a small difference in their answer even when your next turn was the real reason.
- **Added:** when you're far enough ahead to win with either move, the card says so.
- **Checked** on 18 boards. The highest-scoring moves are the same on all of them. Smart pick changed on one, a Superscore board, from an 88-point move to a 100-point one.

## 0.49 · 28 Dec 2026: reads the extra points from a Fire Tile
On a Superscore board, a Mystery Tile gave a Fire Tile, which adds 5 points to three of your letters. The game shows the new value in a purple flame. Board Solver only knew the cream circle, so it kept the old values: VIAND came out as 116 points when it's worth 156.
- **Fixed:** the number in the flame is now read, on both tile designs I have screenshots of. "Letters worth more than usual" lists them, so you can check them against your game.
- If a letter is on fire but its number isn't clear, it counts as 5 more than usual, because that's what a Fire Tile adds.
- **Added** 4 words read from that board after they were played: EMERG, HELIOPAUSE, PHYTIN and TBH.
- **Checked:** the flames read correctly at four sizes on both designs (8 of 8). On 583 older screenshots, no letter value changed. The 8 test boards still give the right answers.
- **Not seen yet:** the badge for a Powerful Tile, which adds 10 to one letter.

## 0.48 · 26 Dec 2026: a warning when some of your letters weren't read
On a new tile design, the crystals, the app read only 5 of your 7 letters (T K R ? W, without H and N) and said nothing. So it suggested WRICK for 33 when WORTH for 61 was there.
- **Added** a red warning under "Your letters" when fewer than 7 were read while there are still letters in the bag: how many are missing, and to type them in. The scan message says it too. It goes away when all 7 are in.
- **Next:** the reader itself. The crystals' dark edges and the points number touch the letters and spoil their shape. A fix is ready on the `rack-fix` branch: it reads all 7 letters on 28 of 28 copies of that screenshot in different sizes and sharpness (this version: 4 of 28), with no change on the 18 real screenshots compared so far. It goes in once it's been compared on all your screenshots.

## 0.47 · 25 Dec 2026: the newest screenshot sometimes didn't pop up when you came back
- **Fixed** in the phone app: when you left the game, took a screenshot and came back, the popup sometimes didn't appear. Android can tell the app to look for a new screenshot a moment before the app's page counts as showing. The app then did nothing and didn't look again. Now it looks again as soon as the page is showing.
- The simulated phones caught it: "pops up when you come back" failed once for 0.44 and once for 0.46, and passed when run again. It looked like chance, but it was this.
- **Checked** by making the app look too early on purpose: 0.46 misses the popup and this version shows it. With nothing new, no popup appears, as before.

## 0.46 · 25 Dec 2026: Smart pick on Legendary Ladder
Your Tile Bag screenshot from a Ladder game gave the tile set that was missing. The Tile Bag (41 letters), the board (18) and your letters (7) make 66 tiles.
- **Added** the Ladder tile set: the same 64 tiles as Solo Challenge plus 2 more blanks, so 4 blanks. An earlier board of this kind also added up to 66. "Letters still to come" matches your Tile Bag screenshot letter by letter.
- **Added** Smart pick, "Letters still to come" and the swap check on Ladder boards. They were off there because the tile set wasn't known.
- **Added** a Ladder way of choosing. You win by reaching the target, so until you're there Smart pick counts your own points and not what the Legend scores. With 2 moves left it also says how often you reached the target when the game was played forward. Once you've reached it, Smart pick plays to beat the Legend, which gives a bonus.
- **Added** how far short of the target, or past it, your last move leaves you.
- **Changed** the target to be remembered when the app is closed and opened again.
- **Not yet:** Ladder abilities still aren't counted, because the board doesn't show the points they add.
- **Checked** 9 Ladder cases in a browser, and your other 15 boards sent for testing: the same moves and the same Smart picks as before.

## 0.45 · 25 Dec 2026: 26 new words from your videos, marked as not confirmed yet
You recorded two videos, scrolling through another helper app's suggestions. Every word could be read: 396 different words, and none was scrolled past too fast. Board Solver already knew 370 of them.
- **Added** the other 26: AMARONES, BROMELIA, DESTREAM, GRAMPSES, MATTERFUL, MEDRESES, MEISTERS, MESOSAUR, METRAZOL, MICROMESH, MINIMISER, MISNUMBER, MISRHYMED, MIXMASTER, PLEROMAS, REDGUMS, SCAMMERS, SCAMSTER, SEAMFREE, SEROMAS, SMOOGERS, SOMBRER, SOMBREST, STORMERS, SUPREMES and SURFMEN. I looked at each one in the video.
- **Added** a "not confirmed yet" mark on moves that use one of them. Another app suggesting a word doesn't prove the game takes it. The details and the Smart pick card say the game may refuse it, and "was refused" stops it being suggested again on that device.
- **Added** confirming: when one of these words is read clearly on a real board, the mark goes away and "Send new words" includes it, so it can be confirmed for everyone.
- **Checked** in a browser: a new word is suggested, marked, explained, refused and confirmed as it should be. The moves on the 4 real boards I compared are the same as before.

## 0.44 · 25 Dec 2026: words players send are kept apart by where they came from
You asked what happens when people send wrong words, by mistake or on purpose. Nothing a player sends goes into the list for everyone by itself. But the email called every word "learned from my boards", even ones typed in by hand, so you couldn't tell which had anything behind them.
- **Changed** the email into two lists: "Read from a board", and "Added by hand, not checked". It asks for the game screenshot that shows each word. The "Report a problem" email keeps them apart too.
- **Changed** the button from "Send the words it learned" to "Send new words", with how many there are, because it sends both kinds. Words the list already has are left out.
- **Added** a line under "Words your game accepts or refuses" that shows which of your words were read from your boards and which were added by hand. It also says they count on this device only.
- **Added** a move from one group to the other: when a word added by hand turns up clearly on a board you scan, it counts as read from a board.
- **Added** WORDS.md: the rules for adding a word to the list for everyone (a screenshot of a real board, looked at first), the words still waiting, and the words refused.
- Words saved by older versions start as "not checked", because the app didn't record where they came from. They move over when they turn up on a board you scan.
- **Checked** 10 cases in a browser, including typing a made-up word, learning one from a board, forgetting it and reopening the app. Moves are the same as before.

## 0.43 · 25 Dec 2026: Mystery Tiles count for what they're worth
- **Fixed** the reader itself, on top of 0.42's rule that a Superscore board has no Confetti Tiles. It also took ? squares for CT in slightly duller pictures. Both have many colours, but a ? is over half violet and a CT under a fifth, so that now decides it.
- **Fixed** in the same dull pictures, QL could be read as DL and TW as DW, which gave wrong points. When everything else matches the Superscore board, those are now settled by the board. A board with its own layout still keeps what the picture shows.
- **Added** what a Mystery Tile can give, from the game's own list: DL, TL, QL, DW, TW, QW, Points Plus (+10 to the move), Powerful Tile (+10 on one rack letter) and Fire Tile (+5 on three rack letters for 3 turns). A move that uses one now lists what it would score with each bonus, and its points are shown as the least it can score, such as 82+.
- **Changed** Smart pick to count what a Mystery Tile is worth on average, for you and your opponent. Before, it counted one as nothing. The game doesn't publish the odds, so each bonus is taken as equally likely, except QW, which is taken as a fifth as likely because players say it's rare. Once the bag is empty, and in Swap check, a ? still counts as no bonus.
- **Checked** the board that showed the problem in normal, duller and darker colours: all 12 Mystery Tiles and every other bonus square are right each time. All 583 saved screenshots read exactly as before, including the real Confetti Tiles, and the main app test passes.

## 0.42 · 25 Dec 2026: ? squares no longer called Confetti Tiles
You sent a screenshot of the app calling a ? square a Confetti Tile (CT). 0.41 said that didn't happen. It did, on the phone.
- **Why**: the reader tells a ? square by its middle colour. In a softer picture, like the copies used for testing, that comes out as a blurred purple it knows. In a crisper picture it comes out as the pure purple in the centre, which it didn't know, so it saw "many colours" and said CT. Sharpened copies of the same screenshot gave the same mistake on 11 or all 12 of the 12 ? squares.
- **Fixed**: a 15 by 15 board with QW or QL squares has ? squares and never Confetti Tiles, so a square of many colours there is now always a ? square. Moves on one say "on a ? square" and show the most it could add.
- Points and Smart pick are the same as before: neither square adds anything to the counted score, because a ? square's bonus isn't known until it's played on.
- Confetti Tiles on the pink 11 by 11 board work as before.

## 0.41 · 25 Dec 2026: ? squares are Mystery Tiles
You sent the game's own Mystery Tile help, which lists what a ? square can give: Powerful Tile (+10 on one rack letter), Fire Tile (+5 on 3 rack letters for 3 turns), Points Plus (+10 to the move), QW, QL, TW, TL, DW or DL.
- **Checked**: that's the list the app has used since 0.16, and the ? squares are read as ? squares, not as Confetti Tiles (CT). On your Superscore screenshot all 12 ? squares were read as ? squares, and LEGONGS (82 points) says it's on a ? square, counts it at the least it can add (Powerful and Fire Tiles add nothing to the move itself), and shows 190 if it turns out to be QW.
- **Fixed** the wrong wording when you tap a ? square: it said "question mark square, no bonus". It now says it's a Mystery Tile and lists the surprises it can give. Move details now call it "a ? square (a Mystery Tile)", the game's own name.
- Confetti Tiles (CT) are a different square, on the pink 11 by 11 board: no bonus themselves, but they add 2 bonus squares to the board.

## 0.40 · 25 Dec 2026: new words from boards go into the list for everyone
- **Added** 9 words the game accepted that the list didn't have: ATTED, BIGGY, DEPS, DOBE, GIF, LANCH, MIRINS, NUG and SHOOSH. I read all 583 screenshots sent so far and checked every word on every board. Only 12 were new, and I looked at each on its board: these 9 were really played. The other 3 (DETI, OIDS, WH) came from a zoomed-in screenshot taken in the middle of a move, so they're left out.
- **Added** a "Send the words it learned" button next to Report a problem. Board Solver already learns new words from your boards, but only on your phone. One tap emails them to wordwise.fb@gmail.com, so they can be added to the list for everyone. The button only shows when your phone has learned words the list doesn't have, and says how many.
- **Changed** when it learns a word from your board, the note now points to that button. (Learning itself is as 0.39 made it: word by word, whenever all of a word's letters were read clearly.)
- **Checked** the button appears with the right count and email, and hides words already in the list. Reading a board with no new words learns nothing.

## 0.39 · 25 Dec 2026: learning every new word a board shows you
You asked for every new word found on a board to be added to the word list. The app already learned words from your boards (since 0.4), because every word on a real board was accepted by the game. But it only did when every letter on the board was read clearly. One hard-to-read letter anywhere, outlined in red, and it learned nothing, even words nowhere near that letter.
- **Changed** learning to go word by word: every new word whose letters were all read clearly is learned, even when a letter elsewhere on the board was hard to read. A new word that uses a hard-to-read letter still waits for you: check the letter, then tap Add.
- **Kept** the guard against misread boards: if 9 or more clearly read words are new at once, the screenshot was almost certainly misread, so none are learned and they're listed for you to check instead.
- **Kept** "Forget it" next to "Learned from your board", for when a word was learned from a misread letter.
- **Added** the words learned from your boards to the problem report email ("Report a problem"), so they can be added to the word list everyone gets. Words learned on one phone or browser are kept there; they don't reach your other devices or other players by themselves.
- **Checked**: a board with two new words, one using a hard-to-read letter, learns only the clear one. Your REEDITS screenshot, with REEDITS hidden from the list for the test, learns REEDITS and lists it in the report email.

## 0.38 · 24 Dec 2026: where the pre-endgame should start, measured
You asked whether the pre-endgame could start earlier than 10 letters in the bag, without Smart pick thinking for longer. It doesn't think for longer either way: Smart pick always stops at its time limit. But playing every look-ahead to the end of the game takes longer per look-ahead, so it fits fewer of them in the same time, and the play-outs guess every move of the many turns still to come. So the question was where that stops paying off.
- **Tested** 229 positions with 11 to 30 letters in the bag. From each one, the same player finished the game twice, once with the pre-endgame starting at 10 and once starting at 30, against the same opponent and the same draws.
  - Starting with 11 to 20 in the bag: starting early was worse, about 3 to 4 points a game, and it turned 11 wins into losses against 3 losses into wins.
  - Starting with 21 to 30 in the bag: no clear difference either way.
  - Overall it won 5 fewer games (106.5 against 111.5).
- From the 0.37 test, at 10 or fewer it helps at every size (it never turned a win into a loss). So **10 stays**: it's where playing to the end starts paying off. With more letters to come, looking two turns ahead and valuing the letters you keep (measured over thousands of test games) judges better than playing out a long, guessed game.
- **Changed** nothing in how Smart pick plays. The 10 is now one named setting at the top of the solver (WBPRE), so it's easy to change if a later test says otherwise.

## 0.37 · 24 Dec 2026: the pre-endgame, the last 10 letters in the bag
You asked for the endgame maths to start before the bag is empty, while you can still block or set something up. The exact endgame search needs both sets of letters known, so it still starts when the bag is empty. Before that, your opponent holds 7 of the letters you can't see, and any 7 of them could be theirs.
- **Added** a pre-endgame mode when 10 or fewer letters are left in the bag. Smart pick used to play each look-ahead only two turns forward (their answer, then your next move) and guess the rest. Now each look-ahead plays the whole game out to the very end: who empties the bag, who gets stuck with which letters, who goes out and collects the other side's tiles.
- **Added** when only 1 or 2 letters are left in the bag, it no longer guesses your opponent's letters at random: it tries every way they can fall, every possible set of 7 they could hold and every order of the last letters in the bag, each once. With 2 in the bag that's up to 72 ways. The Smart pick card says so, and says if time ran out before it tried them all.
- **Tested** head-to-head: 269 positions with 1 to 10 letters in the bag, from test games on the classic board. From each one, the same player finished the game twice, once with the old Smart pick and once with the new, against the same opponent and the same draws. The new one scored about 1.3 points more per game (better in 25, worse in 12, the same in the rest), and won 5 games the old one lost, without losing any the old one won.
- **Tried and left out:** letting the play-outs choose moves more cleverly once the bag is empty (going out first, not getting stuck with heavy letters). It scored a bit more on average, but it turned 7 wins into losses as well as 6 losses into wins, so it's not in.
- **Checked** your screenshots with more than 10 letters in the bag: Smart pick works exactly as before (same picks, same numbers). Move-limited boards (Superscore, the pink board) keep their own handling of the last moves.

## 0.36 · 24 Dec 2026: Smart pick no longer gets stuck when your move ends the game
- **Fixed** Smart pick stayed on "Looking ahead… 0%" for good on some endgames. The search finished, but writing out the opponent's best plan crashed when the top move uses all your letters and ends the game, because then the opponent has no plan to describe.
- **Checked** on the board where it happened (blank G T D I S A, bag empty): Smart pick now shows HAGADIST for 51 across the top row, with the blank as the H, going out to win 443 to 370. It appears in about 10 seconds.

## 0.35 · 24 Dec 2026: does an open board swing more? Measured, and the win chances recalibrated
- **Tested** the tip "play tight when ahead, keep the board open when behind" over 24,000 test games on the classic board, both sides playing the look-ahead's own way. At each point the question was: does the rest of the game swing more on an open board?
  - How much the last two best moves scored: no effect. Boards where they scored big swung no more afterwards, even a little less, because the big spots get used up.
  - How many empty TW squares are reachable: no effect.
  - How much a random set of letters could score on the board right now: a small real effect. A board twice as open swings about 7% more over the rest of the game. In the last 30 tiles, the remaining swing is about 39 points on the most closed boards and about 44 on the most open.
- **Not added** to Smart pick: that 7% is worth about 1 to 2% win chance, and measuring it would mean extra look-ahead work for every move, making Smart pick slower. The look-ahead already counts what matters most here, your opponent's actual best reply on the board your move leaves.
- **Changed** how far a lead can still swing, which Smart pick uses for your win chances. Both sets of games showed the old figures were about 6% too wide, and up to 17% too wide early on (87 points with a full bag; now 72). The new figures predict results well on games they weren't fitted to: when they give 80%, the player won 80% of the time.
- **Checked** on your 13 screenshots: the same picks as before. The win chances move by 1 or 2 points (SENTRY 76% → 78%, ZEE 33% → 31%).

## 0.34 · 23 Dec 2026: defence, blocking moves and the squares you leave open
Checked against a list of defensive tips. Smart pick already did most of them: for every move it deals your opponent letters at random from the ones you can't see (so the S's and blanks still out are counted), finds their best answer, and weighs your points against theirs. When your score is known, it goes for the best chance of winning rather than the most points, so it plays tighter when you're ahead. What was missing:
- **Added** blocking moves to what Smart pick looks at. It used to look ahead only at the moves that scored the most or kept the best letters, so a low-scoring move that takes a dangerous square was never considered. Now it first finds the hot squares on the board as it is: bonus squares (TW, QW, DW, TL, QL) where your opponent's best move lands at least 1 time in 4 and scores more than their usual best. Your two best moves on each hot square are looked ahead at too, however few points they score, and the look-ahead decides whether giving up points to block is worth it. On 25 simulated midgames it added 20 such moves, and one became the pick.
- **Added** the reason to the Smart pick card when it picks a lower-scoring move that stops a big reply: "It takes the QW at row 13, column 1, where they could score about 69." If the reason is that the top-scoring move opens a square, it says so: "TOP would leave the TW at row 4, column 1 open: their best answer used it about 60% of the time."
- **Added** to each move's details which hot square it takes, and which bonus square it leaves for your opponent when their best answer used it at least 1 time in 3.
- **Not added:** holding V or C as blockers when ahead. The value of the letters you keep was measured over 4,400 simulated games, and V costs about 3 points over your next two turns. The look-ahead already sees when a V-heavy play closes a lane.
- **Checked** on your 13 Superscore screenshots: the same picks as before, and two now give the reason (JATI takes the QW at row 13, column 1, THIN takes the QL at row 7, column 1). Smart pick takes the same time as before (1.2 to 1.9 seconds on these boards).

## 0.33 · 23 Dec 2026: the endgame sees plurals the word list was missing
- **Fixed** Smart pick told you to play PROBE and expected SUPERB for 45 in reply. The opponent played BUSTIER for 73 and went out instead, by adding an S to FORCEOUT to make FORCEOUTS. FORCEOUT was in the word list but FORCEOUTS wasn't, so the solver didn't think BUSTIER could go there.
- **Added** FORCEOUTS to the words the game is known to accept.
- **Added** when it works out what your opponent might play, it now also allows likely plurals of the extra Words With Friends words that the lists have no plural for: about 5,500, like FORCEOUTS and ABUELOS (CH, SH, X and Z words take ES, and a Y after a consonant becomes IES). What it tells you to play still only uses words it's sure of, so you won't be told to play a word the game might reject.
- **Checked** the PROBE board again: it now expects BUSTIER for 73 after PROBE, as happened, and picks PRELIM instead, which blocks that spot. Every move loses that endgame, but PRELIM by about 51 instead of 85. The main app test gives the same results as before, apart from the small run-to-run differences the old version also shows. The second word list adds about 0.2 seconds and 4 MB.

## 0.32 · 21 Dec 2026: a boosted 10 is read as 10
- **Fixed** a boosted X worth 10 being read as 19. The digits in the cream circles were learnt from boosted tiles that never showed a 0, so the 0 was taken for a 9. Now a digit read as 6, 8 or 9 is checked for a 0's shape: one hole running most of its height. On your board (rack I V K R I X U) that made REDUX 46 instead of the 28 the game gave, because X sits on a DL: 19 × 2 is 18 more than 10 × 2.
- **Checked** on all 548 of your screenshots: this rack is the only one that reads differently.

## 0.31 · 20 Dec 2026: tile designs aren't boosted letters
- **Fixed** letters wrongly read as worth more than usual. Boosted letters on your rack have their points in a cream circle. The ice-cream tile design also has cream at that spot, so every letter on that rack was read as worth 1 more. On your board that made REMAP 45 points instead of the 33 the game gave (R, E, M and P each counted 1 too high, times the TW). Now a cream patch only counts as a boost when it holds a number, or when the tile's own number doesn't clearly read the usual value.
- **Fixed** the same mistake on a pink Solo Challenge rack (I E I E S D K): only the two E's and the second I are boosted, as the picture shows. Before, all seven were read as boosted.
- **Checked** on all 546 of your screenshots: those two racks are the only ones that read differently, and nothing else changed.

## 0.30 · 20 Dec 2026: Report a problem and Suggest an improvement
- **Added** a "Found a problem or have an idea?" box at the bottom of the page, like WordWise's. **Report a problem** opens an email to wordwise.fb@gmail.com with the details that help fix it already filled in: the board size, your letters, what the page and Smart pick said, your screen size and browser. It asks you to attach your screenshot. **Suggest an improvement** opens an email with its own subject line, so ideas are easy to tell apart from problems. There's also a button to copy the address.
- **Changed** the Android app so these links open your email app. Before, links to anything outside the app were silently ignored.

## 0.29 · 19 Dec 2026: your last move is simply the most points
- **Fixed** Smart pick on your last move in an event game (the pink board, Superscore). It assumed your opponent still had one more turn after yours, so it weighed their reply and could pick a lower-scoring word. On your board with 1 move left (rack Q G E V D U S) it picked VEX for 34 instead of QUE for 38. The game ends on your last move, so now nothing is counted after it: QUE for 38, ending the game 195 to 182.
- **Changed** the same thing for earlier moves: with N moves left, your opponent is now given N-1 more turns, not N, so the game ends on your move.
- **Changed** the Smart pick text on your last move: it says it's your last move, so the most points is best, and what the final score would be. Win chances are exact once the game is over, not estimated.

## 0.28 · 19 Dec 2026: bonus squares read by their label
- **Added** reading a bonus square's label (DL, TL, DW, TW, QL, QW) when its colour isn't one the app knows. That covers squares in a shade it hasn't seen and squares under a see-through highlight, where the letters show a little darker than white. D and Q can look alike in a label, so the square's colour settles those two.
- **Why:** on Superscore boards with their squares moved around, the lighter teal QL squares were left as unknown (7 on each of 3 test boards). They're all read now. On your real screenshots, a DL and a TW under a purple highlight are now read too. Everything else reads as before.
- This adds to 0.27, which finds a board with its bonus squares anywhere.

## 0.27 · 19 Dec 2026: any board layout, and Fix squares
- **Changed** how a screenshot finds the board. It used to match the coloured squares against the few layouts it knew (the usual 15 by 15, the 11 by 11 and Superscore). A board with its bonus squares anywhere else wasn't found at all, or could be placed wrong. Now it also finds the grid from the squares themselves: their spacing, where the lines fall (using the plain grey squares too, so it works even with only a few bonus squares showing), and which rows and columns look like a board. Then it reads every empty square's own colour, so DL, TL, DW, TW, QL, QW, CT and ? squares are read wherever they are.
  - When a known layout fits, nothing changes. When it doesn't, the grid wins and the message says "This board's bonus squares aren't in any layout I know, so I read each one from the picture."
  - On an 11 by 11 board with its own layout, the squares are no longer taken for ones added by Confetti Tiles.
  - A board found this way with several colours it doesn't know is also tried with the dimmed-screen correction, keeping whichever reads better.
- **Tested** on 100 of your real boards (83 of 15 by 15, 17 of 11 by 11) and 3 other screens from your screenshots folder. Every one reads exactly as before, and the new grid finder alone places every board right. Also tested on 140 boards made from your screenshots with their empty squares repainted into random layouts (2 to 50 bonus squares, any kind, anywhere). The old version found none of them. The new one reads every square right on 139. On the other, it read two grape-pattern tiles that the old version had missed on the original, which was the only difference.
- **Added** **Fix squares** under the board (it was only in Board size and bonus squares before). Pick what a square should be (DL, TL, DW, TW, QL, QW, CT, ?, None or Frozen), then tap squares on the board to change them, for example TW on a square read as DW. The picked one is outlined.
  - **Undo** now takes back each square change too.
  - **Back to the screenshot's squares** undoes all your changes. **Use the standard layout** is still there.

## 0.26 · 19 Dec 2026: Swap check
- **Added** **Thinking of swapping?** under the moves. Tap the letters you'd swap, or tap **Pick the best letters to swap**. It deals hundreds of random sets of new letters from the ones you can't see (the bag and your opponent's rack) and finds your best word with each on today's board. Then it shows:
  - how often your best word next turn would beat your best word now,
  - your average score next turn, and how often you could use all 7 letters for the 35-point bonus,
  - the kinds of words you'd likely play (how long they are) with examples,
  - this turn and the next added up: playing your best word now and drawing, against swapping and scoring nothing now.
- It's the same idea as guessing a word that tests several letters at once: instead of hoping for one lucky draw, it counts how many of the possible draws come out better.
- Your opponent's move in between isn't counted in Swap check. Smart pick still weighs that, and still says "swap" when that's best.
- It shows only when there are enough letters in the bag to swap. Example on one of your boards (rack D G C L N U G): swapping D C G beats CLUDGE (33) about 60% of the time next turn, but playing CLUDGE now comes out about 26 points ahead over the two turns.

## 0.25 · 18 Dec 2026: every endgame plan searched
- **Changed** the endgame when the bag is empty. Smart pick used to assume each side plays its single best-scoring move every turn. It now searches every plan: your opponent playing all their letters at once, one letter (or some of them) first, or passing, with your best replies in between, to the end of the game. Your move is the one that does best against their best plan. On your board the whole game is searched to the end in under a second. With more letters left (say 6 or 7 on each side), every plan is searched as many turns ahead as time allows (4 on a fast computer), then played out simply. Moves already worse than the best found are dropped early, which keeps it quick.
- **Added** to the details: every plan they could follow, each played to the end. On your board: if they play A and E together (AE 16, going out), E first (TOXINE 14, you UNI 6, they GAR 10 and go out) or A first, you win by 33 each time, so splitting their letters doesn't help them. Placed one row lower, OHU would lose a point to the split.

## 0.24 · 18 Dec 2026: the endgame explained
- **Added** a plain explanation when the bag is empty. Your opponent's letters are then known (everything not on the board or your rack), so Smart pick plays the rest of the game out move by move. The Smart pick card now says what they hold, their best reply to its move, whether that ends the game, and the final score. Example: "They hold A E. After OHU, their best reply is AE for 16, which uses all their letters and ends the game. You finish 445 to 412, winning by 33."
- **Added** to the move's details: each move in turn, including who goes out and what leftover points change hands, how many moves your opponent has left, and the next best plays played out the same way (CHUB: win by 32), so you can see what the pick gains.

## 0.23 · 18 Dec 2026: Legendary Ladder targets
- **Added** reading of Legendary Ladder's target bar ("172/365"). The scan message now says how many points you still need and in how many moves. Moves that would get you there say "reaches the target". The target is only trusted when the number before the / reads exactly as your score, which checks the bar's thin digits were read right. The bar's digit shapes come from your Ladder screenshot. It was found on none of your other 33 event screenshots.
- **Not yet:** Ladder abilities (word-length bonus, multi-word combo, Little Help and the rest) add points the board doesn't show, so they're not counted yet. Upgraded letters are counted, because they show on the tiles.

## 0.22 · 18 Dec 2026: new squares from Confetti Tiles
- **Added** the Solo Challenge layout. It's the usual 11 by 11 board with DL in place of the four inner TL squares, so pink boards no longer say "This board has its own bonus squares".
- **Added** a yellow ring on bonus squares a Confetti Tile has added, and a line in the scan message such as "2 bonus squares from Confetti Tiles". Whoever didn't play the Confetti Tile gets the first chance at them, so when your opponent sets them off, they're yours to use first. They come in pairs: 2 for each Confetti Tile played, on all your screenshots.

## 0.21 · 18 Dec 2026: Confetti Tiles
- **Added** what CT means: a Confetti Tile. Playing on one gives no bonus for the word, but it scatters 2 new bonus squares (DL, TL, DW or TW) onto the board, as your screenshots show. Moves that use one now say "on a Confetti Tile". Their details explain that your opponent gets the first chance at the new squares, and suggest a fresh screenshot after playing. The scan message calls them Confetti Tiles too.

## 0.20 · 18 Dec 2026: other 11 by 11 games
- **Changed** Smart pick to use the 64-tile set only on Solo Challenge boards. Other 11 by 11 games use a different set: the blue one with QL squares adds up to 66 tiles. On those, Smart pick and "Letters still to come" are off, and the message asks for a Tile Bag screenshot. The best moves by points still work as usual.
- **Fixed** the message on those boards saying "Smart pick goes for points" on your last move while Smart pick is off.

## 0.19 · 18 Dec 2026: Smart pick on 11 by 11 boards
- **Added** the 11 by 11 game's tile set: 64 tiles, from your Tile Bag screenshot at the start of a game plus the board and your rack. Blanks 2, A 5, B 2, C 2, D 2, E 7, F 2, G 2, H 2, I 4, J 1, K 2, L 2, M 2, N 2, O 4, P 2, Q 1, R 2, S 4, T 2, U 2, V 2, W 2, X 1, Y 2, Z 1. It fits all 23 of your 11 by 11 screenshots. The only list online (a "Fast Play" solver showing 52 tiles) didn't.
- **Added** Smart pick and "Letters still to come" on 11 by 11 boards. Smart pick deals your opponent likely racks from the letters still to come, finds their best reply, and stops when the 5 moves run out.

## 0.18 · 18 Dec 2026: 5 and 10 moves
- **Changed** the message to say "6 of 10 moves left" on Superscore and "3 of 5 moves left" on 11 by 11 boards, as each player gets 10 and 5 moves.
- **Added** a check: a count above 5 on an 11 by 11 board, or above 10 on Superscore, is treated as misread and left out.

## 0.17 · 18 Dec 2026: moves left in event games
- **Added** reading of the moves counter in event games ("5 Moves" on the pink board, "6 moves" on Superscore, the red "1 Move" on your last one). Pink games have 5 moves and Superscore 10. Read correctly on 33 of 34 of your event screenshots; the other was hidden by a speech bubble. Normal games never show one, and none was found on 110 of them.
- **Added** a "moves left" box beside the scores, for when the counter is hidden.
- **Changed** Smart pick in event games. It now knows the game ends when the moves run out, so it doesn't look past the end or value letters you'd still be holding then. On your last move it goes for points (while still watching your opponent's last reply, if they have one).

## 0.16 · 18 Dec 2026: ? squares counted properly
- **Fixed** how ? squares are counted. Zynga's help page lists what a ? square can give: DL, TL, DW, TW, QL or QW, Points Plus (+10 to the move), a Fire Tile (+5 on 3 of your rack letters for 3 turns) or a Powerful Tile (+10 on one rack letter). The last two add nothing to the move itself, so a ? square is now counted as no bonus, the least it can add, instead of DL. The move's details still show the best case.

## 0.15 · 18 Dec 2026: Superscore boards, ? squares and more dimmed screens
- **Added** the Superscore board (15 by 15, with QW, QL and ? squares in their own places). All 10 of your Superscore screenshots are now read, and every empty square matched the layout. Before, half of them weren't found at all.
- **Added** QW squares (magenta).
- **Added** ? squares. The game turns one into a random bonus when you play on it, anything from DL to QW. A move is counted with DL there, the least it can give. Moves that use one say "on a ? square", and their details show the score if it turns out to be QW. For example, PONDER scores 72 as a DL and 240 as a QW.
- **Added** reading of the dimmed screen at the end of a game (a lighter darkening than the CT one).
- **Fixed** a CT square under ice being read as a DW.
- **Checked** on 146 normal boards: every one was read exactly as before.

## 0.14 · 18 Dec 2026: big boosts, QL, ice and the green highlight
- **Fixed** big boosts on the rack, such as E 15, Z 17 and X 15. Boosts aren't always +1. The number in the cream circle is now read by its own reader: it finds the circle (joining it back up when two digits split it), keeps only the digits inside, and matches them against 59 circled digits from your screenshots. All 47 boosted rack tiles in your 18 example screenshots now read correctly.
- **Added** boosted blanks of any value (16 and 11 in one of your screenshots), not just 1.
- **Fixed** racks with two copies of a letter worth different amounts, such as E 15 and E 14. Each copy keeps its own value, and the solver puts the bigger one where it scores most. On that board EXPIATE is now 397 points (it was 330).
- **Added** reading of QL squares (teal).
- **Added** reading of ice. A frozen area is always a plus shape (cut off at the board's edge). The app finds it, marks those squares frozen, and reads the bonus under the ice too (TL, DL, DW, TW and a new TW from a CT). It found all 3 frozen areas in your screenshots.
- **Added** reading under the green highlight a power-up puts on the board. The squares under it used to be read wrongly.
- **Checked** on 146 normal boards: no false ice, no false highlight, no false boosts, and every square matched.

## 0.13 · 18 Dec 2026: boosted letters checked on your examples, and dimmed screens
- **Tested** on 8 screenshots of pink boards with boosted letters. Every boost the game made was +1 point (Z 10 to 11, K 5 to 6, R 1 to 2 and so on), and all of them are read now: 10 on the board and 18 in the rack.
- **Fixed** missing boosted rack letters. A boosted rack tile shows its points in a cream circle, and the circle itself is now the sign: 27–29% of the corner is cream on a boosted tile and 0% on a normal one.
- **Fixed** missing boosted board letters such as V 6. A board tile now counts as boosted when its number clearly looks more like "usual + 1" than its usual value. The app also learnt a real 6 from your V and K tiles (and a 9, which is the same shape turned over).
- **Checked** again on 398 normal boards: 0 of 25,749 board tiles and 0 of 2,292 rack tiles were taken for boosted.
- **Added** boosted blanks. A blank in a cream circle is worth 1 point, and moves using it count that point.
- **Added** reading of dimmed screenshots. While a CT is placing its new squares, the game darkens the whole screen. The app now takes the darkening off and reads the board, including the new squares (for example the TW that appeared under a CT).

## 0.12 · 18 Dec 2026: boosted letters, the pink board's own squares, CT and Frozen
- **Added** reading of the points printed on each tile, on the board and in your rack, so a letter worth more than usual (for example D boosted from 2) is scored at its real value. It was taught on 5,600 tile numbers from 70 of your boards. Tested on 398 other boards, it never once mistook a normal tile for a boosted one. A boosted tile shows its points in a small red badge on the board, and the message after a scan lists them.
- **Added** reading of the bonus squares from the picture, instead of assuming where they are. The pink 11 by 11 board has its own layout: for example, the third row has DL squares where the usual 11 by 11 board has TL. Those boards are now scored on the squares they really have. On 72 normal boards every empty square matched the usual layout.
- **Added** CT squares. They are read from the picture, shown on the board, and give no bonus.
- **Added** QL and QW (four times the letter or word) to the solver, and as choices under **Change bonus squares**. Their colours aren't known yet, so the scan says when a square has a colour it doesn't recognise.
- **Added** **Frozen** under **Change bonus squares**: tap squares your opponent can't play on. Smart pick then leaves those squares out of their answers. The scan can't spot ice yet.
- **Still to do**, once there are screenshots to learn from: the Superscore 15 by 15 board, QW squares, ice, and the 11 by 11 tile bag for Smart pick.

## 0.11 · 18 Dec 2026: slurs taken out of the new words
- **Removed** 13 slurs that came in with the word lists added in 0.10, such as TRANNY and PIKEY. The word list already left slurs out. WordWise now uses the same words.

## 0.10 · 18 Dec 2026: about 14,600 more Words With Friends words
- **Added** about 14,600 words that Words With Friends accepts beyond the ENABLE list it started from, such as CLICKBAIT, BREWSKI, BARISTA, WIFI, MEME and GRAPHENE. Zynga doesn't publish its full list, so they come from two free word lists kept by other players: [wwfred](https://github.com/gonsie/wwfred) and [WWF-Cracker](https://github.com/Emmennater/wwf-cracker). Words WWF-Cracker found the game refuses are left out. The app now knows 183,142 words.
- **Checked** the new list against 2,865 different words on 437 of your boards, all accepted by the game. All 2,865 are known now. Without the words learned from your boards it would know all but 47.
- **Found** better moves on your boards with the new words, for example WIFI for 36 instead of WAY for 30, and CLUDGE for 33 instead of CUDGEL for 31.
- If the game refuses a word the app suggests, tap "… was refused" under the move, and it won't be suggested again.

## 0.9 · 18 Dec 2026: 306 more words from 300 late-game boards
- **Tested** the 300 largest screenshots from 3–16 December, which are mostly boards near the end of a game. All 300 were read with no unclear tiles. Every single move that could be traced between two screenshots (16 of them) scored exactly what the game added.
- **Added** 306 words the game accepted on those boards that the word list didn't have, such as WEBINAR, EMOJI, GOTCHA, NOOB, WIKI, HANGRY and VAPE. There are 512 extra words now.
- **Fixed** Smart pick switching itself off when a board shows one more of a letter than the usual set of 104 tiles. That happened on 11 of the 300 boards, all read correctly.
- **Fixed** the Android app sometimes missing a new screenshot when you come back to it. It looked only once, straight away, before Android had always finished saving the picture. It now looks again after about 1 and 3 seconds, as the website does.
- **Added** a note when the scores are hidden, usually by a "Your move with…" banner or a phone notification. That happened on 26 of the 300. Type them in for the win chance, or wait a moment before taking the screenshot.

## 0.8 · 18 Dec 2026: tested on 164 of your screenshots
- **Tested** every Words With Friends screenshot from two days of play: 137 boards, 25 other game screens and 2 special cases. Every board, rack, blank and score is now read correctly. Where the same game appeared twice, every move's points matched the game's score change.
- **Fixed** scores misread at full phone size: bits of the avatar, back arrow or key icon were taken for digits. 319 was read as 4, 86 as 861 and 147 as 1471. Only shapes that match the game's own digits are kept now.
- **Added** about 100 words the game accepted on your boards that the word list didn't have, such as ZOUK, DROID, BENTO, OUTIE, TFW and EEW.
- **Added** a message when letters are placed on the board but not played yet. Before, those letters were read as part of the board. It asks you to tap Recall first.
- **Added** a message when the board is zoomed in and part of it is cut off.
- **Checked** that the dice "Roll" mode, Guess the Word and other screens are turned down as not being a board. The pink special-event board (11 by 11) reads correctly.

## 0.7 · 17 Dec 2026: an Android app, and scores read properly on phones
- **Added** an Android app (test version). Your newest screenshot pops up by itself when you open it, come back to it, or take a screenshot. One tap solves it. **Other screenshots** shows the rest, and Back or Close cancels. It asks Android for the newest few pictures instead of opening the folder, so a big folder can't freeze it. It has no internet access.
- **Fixed** scores with a 1 in them being misread on Android phones: 319 was read as 3, which made the win chance wrong. The scanner now carries the game's own digit shapes instead of relying on the device's fonts.
- **Fixed** the colours and the squashed board on phones with an old web browser part.
- **Tested** the app on simulated Android 11 and Android 15 phones, each with 3,000 screenshots, every time it's built. Not yet tested on a real phone. A 6 in a score is the one digit not yet seen in a real screenshot.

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
