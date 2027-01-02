# To be done later

*Brought up to date 1 January 2027. Rings 1, 2 and 3 are complete.*

# First: Ring 1

## 2. New monsters and things to do

*Gemini has finished the designs: the Table Setter, the Scrap Collector and the Long Table, plus three small things to do: light the cold oven, deliver lost letters, and ring the watchman's bell. They are in Gemini's own folder, not in the game yet.*

- [ ] Choose which of Gemini's Ring 1 designs to build. *You handed this to me*
- [ ] Paint and build them
- [ ] The Long Table: rare and huge. You can't fight it, only avoid it

# Then: everything else

## 3. Rings 2 and 3

- [x] Ring 2's monsters and boss: chosen, painted and built
- [x] Small: in a small window (780 wide), the Pause button is partly off screen on the last page of a shared game *(fixed 2 January 2027: `.bd-need` pins Pause right when the goal hides and `bared`/`dawn` panels leave room for the top bar with Chat beside Pause)*
- [x] Ring 3's monsters and boss: The Empty Ruler, The Bookmark, The Redacted, and The Unread Index — painted, cut, and wired
- [x] **Ring 2 as a full chapter.** Live since 30 December: the healers' town with 34 places and its 3D board, the key that walks with the Matron, the Soft Sleep, the ward lamps, the dangers, seven sleepers to wake, three enemies, the boss and the film at the end. [The plan](design/ring-2-plan.md)
- [ ] Ring 2 tested on every screen, alone and with friends. *Your agents do this, and you give me the feedback*
- [x] **Ring 3 as a full chapter.** Live on `main` (`e991f21`): the Blank Archives with 41 custom-painted places, 3 custom filler houses, 3 Fading Vaults, Reading Lamps, Pinning, 8 Lost Name Cards, 3 night people, 5 small jobs, 3 shortcuts, 4 monsters, the Kept Name reward, and the ending film *"A name on the card"* (shared TV + 2-phone ending verified 2 January 2027 via `RING=3 tools/playtest/ending-together.mjs`). [The plan](design/ring-3-plan.md)
- [x] **Guild Hall RPG Character Sheet, Tier 1 Tactical Choices, Cursed & Blessed, and 3 actions/round for 4–9 players.** All built and tested
- [ ] **3 small ground props from `archive-23` (`bookcart`, `paperstack`, `ironpost`)** remain aliased to Ring 1/2 props until image-gen quota resets *(last checked 2 Jan 2027 08:06 UTC: resets in ~2h43m)*
- [ ] **Optional painted stills for the Ring 3 ending film (`film-3-drawers.png`, `film-3-snow.png`, `film-3-beyond.png`)** once image-gen quota resets *(script path bug in `ending_3.py` fixed 2 Jan 2027 so stills drop right in)*
- [ ] **Enceladus voice lines for Ring 3 ending film** (`art/source/film/voice/end3-1.wav` .. `end3-4.wav` from Google AI Studio, then run `python tools/film/ending_3.py game`; film plays cleanly with music + captions + SFX today)
- [ ] **Less of the same.** *From the feedback, 28 December.* The long walk from Ring 1 to Ring 2, and searching and digging again and again with bad rolls
- [x] Traps, ambushes and monsters balance check for Rings 2 and 3 *(2 Jan 2027 simulations pass targets with 0 stuck: Ring 3 `R` 88% / `RBL` 93% / `RBLP` 100%, Ring 2 `R` 98% / `RBL` 100% — tune further only if live playtests ask for it)*

## 4. The storyline

- [ ] One story across all the rings
- [ ] The endings of the story

## 5. The bigger world

- [ ] Rings 4 to 10: maps, enemies and bosses. Ring 4 has the first giant, fought by all the heroes at once. *See [power-rings-and-3d-review.md](design/power-rings-and-3d-review.md) for the Ring 4–9 design review*
- [ ] Rare, huge things you can't fight, only avoid, in the farther rings
- [ ] The blazing sun, which lights as far as Ring 4
- [ ] The view of the whole world, with all ten rings
- [ ] Gemini's ideas from other board games, for the campaigns of Rings 2 to 6
- [ ] **Accounts and save slots.** Add sign-in, and with it save slots. Signed in: 3 for single player and 5 for multiplayer. Not signed in: 1 for single player and 2 for multiplayer. *Agreed 28 December. Not now: the slots come together with sign-in*. *Asked 29 December:* no outside database is needed. Cloudflare’s own, D1, can hold accounts and slots beside the game server. Suggested: a “Sign in with Google” button, so no passwords are stored. Agree on how accounts work before building

## 6. Voices

- [ ] Voices for the gods. *The narrator of the opening now comes from Google AI Studio, and the gods could too*

## The mood for the monsters

The Cthulhu mythos most of all, then Lord of the Mysteries, Shadow Slave and Tibetan spirits. They are our own creatures, never copies.

**Your two rules, 30 December:**

- **The farther from the Market, the more the darkness has changed them.** Ring 1 looks almost human. Ring 2 is still human in shape, with clear monster features. Ring 3 is more monster than person. From Ring 4 on they are grotesque, and each ring goes further
- **Ring 4 brings the first giant:** one huge monster that all the heroes have to fight together, at the same time

## Done, or not needed

- [x] **1. The story of Ring 1.** *You asked for this, 30 December.*
  - **A proper end:** when the boss falls, a short film plays, 46 seconds, with its own music and the same narrator. The queue leaves one by one, nine windows light up in the Bread Harbour, and the gate opens. It plays alone, with friends and on the TV, can be skipped, and can be watched again from the gate's page
  - **Hidden extras:** the nine people in the bread queue each left something small behind in Ring 1. Look at it, for free, and that person has a name again. Each has its own small painting. Known names are used in the boss fight, and in the film as each window lights up. They are remembered on your device
  - The Lamplighter and the Porter have something new to say once the gate is open
- [x] **7. A legacy look in Settings.** *You asked for this, 30 December.* “Map look: New or Legacy”, in the menu and during a game. Each player chooses for their own screen. From now on, every new ring and enemy has to work in both looks
- [x] **The phone view.** *You marked it done, 30 December.* Buttons that fit every phone came with round 7. Ring 1's map on a phone stays as it is: you tested it, and it looked perfect
- [x] **Recorded music and sound in the game.** *You marked it done, 30 December.* The game keeps the music and sounds it has
- **Taken off the list, 30 December:** the tests of Ring 1 with new people. *You decided it doesn't need to be here*
