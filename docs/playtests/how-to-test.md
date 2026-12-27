# How to play-test

The game must be running (`npm run dev`, http://localhost:5178). Each tester uses their own hidden browser, so nobody shares a screen.

## Start a session
Run this in the background from the project folder. Pick your own port.

    node tools/playtest/play.mjs <port> <screen> [normal|quick|calm] [moment]

- Screens: phone, phoneWide, small, tablet, tabletWide, laptop, desktop, tv, wide
- Moments (optional, jumps to a saved game; press a key, then "Continue"): bargain, market, terrace1, terrace2, terrace3, enemy1, enemy2, enemy3, failed, flood, choose. For three nights: market2, night2, foe2, choose2, dawn, dim, last
- "quick" halves waiting times. Use "normal" when you judge pacing or feel.

## Play
Wait about 6 seconds for "ready", then:

    curl -s "localhost:<port>/see"                       words and buttons on screen; >> marks the highlighted one
    curl -s "localhost:<port>/key?k=Enter"               Enter, Escape, ArrowUp/Down/Left/Right, q, e, r, i, p
    curl -s "localhost:<port>/press?t=Search"            tap the button containing these words
    curl -s "localhost:<port>/tap?x=100&y=200"           tap a point
    curl -s "localhost:<port>/pad?b=0"                   game controller: 0 cross, 1 circle, 2 square, 3 triangle, 4 L1, 5 R1, 9 options, 12-15 d-pad
    curl -s "localhost:<port>/wait?ms=2000"
    curl -s "localhost:<port>/shot?f=C:/full/path.jpg"   a picture; open it to really look
    curl -s "localhost:<port>/film?f=C:/full/path&n=10&gap=120&key=Enter"    pictures in a row, to judge movement
    curl -s "localhost:<port>/errors"
    curl -s "localhost:<port>/quit"                      always do this at the end

`python tools/playtest/sheet.py out.jpg 4 480 a.jpg b.jpg …` puts pictures on one page.
On touch screens, tapping a place only shows its card. The big button does it.

## Quick checks without a tester

    node tools/playtest/bot.mjs 60 3                      three bots play for 60 seconds; reports anything stuck or broken. Add one, three or late to pick the mode; late starts near the end of a night
    node tools/playtest/board-bot.mjs phone 1             plays whole three-night games, pressing only what a player can see
    node tools/playtest/board-odds.ts 100 R,RB,RBL       how often a careful computer player wins
    node tools/playtest/board-controls.mjs                checks the game with keyboard, touch and controller
    node tools/playtest/screens.mjs <folder> [screen…]    photographs every page and lists overlaps and cut-off text
    node tools/playtest/take.mjs <folder> phone enemy2 press:Fight wait:900 shot:hit      films or photographs one moment
    node tools/playtest/render-sound.mjs <folder> effects   records the real sounds; then: python tools/playtest/loudness.py <folder>
    node tools/playtest/plans.mjs 3000                    plays thousands of games with different plans, to see if one always wins. It uses every processor core (crowd.mjs)

To test a copy of the game on another port, set `GAME_URL` first.

## House rules
- Look at pictures, not only at the text. Players see pictures.
- Don't change any file in the project. Put pictures in the scratch folder you were given.
- Don't open or touch the Browser pane. It belongs to the person who owns the game.
- Don't send anything about the game to outside services.
- Don't open docs/world/brief.md. It holds an unfinished story secret.
- Quit your session when you finish. Use one browser at a time.

## Report
Plain words. For each problem: where, what happened, why it hurts, how bad (high, medium, low), and one suggested fix. Say what is good too, so it doesn't get lost. Don't pad: an honest "this is fine" helps.

## The new boards and the shut streets

- `node tools/playtest/road-odds.ts 400 R,RB,RBL` counts how often streets are shut or trapped.
- `node tools/playtest/carved-walk.mjs <screen> <folder> <rounds>` plays real steps on the new boards and photographs them.
- `node tools/playtest/load-time.mjs phone 4 20` measures loading and smoothness in the finished build. It slows the processor four times, which is harsher than a real phone, so compare with `FLAT=1` in front.
