# The checklist

*26 December 2026. Everything left to do, in one place. Tick things off here before starting something new. Details live in [the brainstorm](brainstorm.md).*

**Size:** small is one sitting. Medium is a few. Big is a project of its own.
**Who:** *Build* is code and rules. *Paint* is pictures made in Gemini. *Decide* is yours.

## Working today

- [x] One single-player game: one to three heroes, three rings, as many nights as it takes
- [x] Ring 1's chapter: clues, a hidden key, a boss, and a gate that stays open
- [x] Omens, steps on a path, and three gifts from each of three gods
- [x] The sun decides which rings are safe
- [x] The new opening, with pictures and a voice
- [x] Phone, tablet, computer and TV, with touch, mouse, keyboard or controller
- [x] The code on GitHub, private

## The order we're working in

*Decided 26 December 2026. First make the game itself good with Ring 1 and the Market. Then grow it.*

| Step | What | Where |
|---|---|---|
| **1. Ring 1** *(built. You play it next)* | Finds, small jobs, teamwork, a guided first night, less on a phone | A |
| **2. The Market and campaigns** *(next)* | Saved games, what gems are for, the guild hall, losing heroes for good | B |
| **3. Multiplayer** | Friends in one room, then far away. Built for today's three heroes, and the others join later | C |
| **4. Gods and heroes** | Six more shrines and six more heroes, nine of each | D |
| **5. Test it all together** | Every crew, every god, real phones and a real TV | E |
| **Then: a phone version of its own** | Every screen designed for phones, straight after part E | E |
| **6. Finish Ring 1's story** | The ending, hidden extras and leftover story | F |
| **7. Rings 2 and 3** | Each one a full chapter | F |
| **8. The graphics** | Better than still pictures, for Rings 1 to 3 | F |
| **9. Ring 4 and onwards** | One ring at a time, up to Ring 10 | F |

**Approved on 26 December:** [every choice in B, C and D](design/approval-b-to-d.md).

### How we work through it

1. **Go in this order: A, B, C, D, E, then F,** one item at a time.
2. **Anything new we find goes to the bottom of F.** That means bugs, problems and ideas.
3. **The only exception is when you say it must be fixed now.**

## A. Ring 1

**Making it fun to play again and again**

- [ ] **Play it.** You first, then someone new, without helping them. Whatever you find goes at the bottom of F, unless you say it must be fixed now · small
- [x] **More things to find than gems and clues.** The Famine Spoon, three people and three shortcuts. [The plan, and what changed](design/finds-plan.md). Their six paintings are still to come
- [x] **More small jobs.** Three new ones: lead somebody home, follow a trail, and choose who to help. Two different ones each night, out of six
- [x] **Use the other two teamwork moves more.** The button turns gold when it is a good moment to call or guard, and says why

**Easier to follow**

- [x] **A guided first night.** Six short lessons, each one finished by doing it. You can skip them
- [x] **Less on a small screen.** A place is now a short card, and "More" opens the rest

## B. The Market, and your campaigns

- [x] **More than one saved game.** "Single player" now opens a list. Each game shows its heroes, night, story so far and when you last played. There is no limit, and deleting one asks first
- [x] **A reason to visit besides gifts.** A chest at Home keeps up to 6 gems. Each god sells a small favour for gems, and a full chest buys back something you sold for good. A bright sun gives everyone 2 more health, and the boss is tougher. See [the plan](design/market-plan.md)
- [ ] **The guild hall,** where heroes rest, eat and show their scars between nights. You can go in, see everyone and choose who goes out. The painted room is still to come · Paint · small
- [x] **Change your heroes** between nights, in the guild hall. It's free, but a hero who stays home still owes
- [x] **Lost means lost.** *Your rule, 26 December.* Nobody can be bought back. The game names who would be gone, a round before it can happen

  | When the dark takes a ring | What happens to a hero there |
  |---|---|
  | The sun still lights that ring | The dark can't take it. A fallen hero is found in the morning |
  | Standing, with a gem | The gem lights their way, and they get out |
  | Standing, without a gem | They get out hurt, and lose what they carry. If that hit drops them, a friend must carry them, or they are lost |
  | Fallen, and a friend carries them out | Safe |
  | Fallen, and nobody carries them | **Gone for good** |

- [x] **Ranks and shards.** One rank for each gate you open, starting at Rank 9. A full chest becomes a shard inside a hero, for good. Ranks 8 and 7 work today, and Ranks 6 to 1 come with the rings that open them

## C. Multiplayer

- [x] **Invite codes for now.** *You decided this, 26 December.* Signing in can come later, to keep your campaigns on every device. Friends will still join with an invite code even then
- [x] **One hero for each player.** *You decided this, 26 December.* Playing two or three heroes is only for a campaign alone. If your hero is lost for good, you choose any hero nobody plays, or share a friend's
- [x] **Turns are taken by passing a lantern.** *You decided this, 26 December.* Only the hero holding it can act, and the big screen follows them. The crew chooses who goes next. You can pass it before your actions run out, and take it again later in the round. In the Market everyone chooses at once. The round ends when everyone is ready, and nobody waits for a player who has lost connection
- [x] **The lantern is built.** Take it, pass it early, or leave it for anyone. If the holder does nothing for 45 seconds, a friend can take it
- [x] **How far betrayal can go.** *You decided this, 26 December.* It is always on, with no switch, because the game is about free will. Saying yes to a deal is always a choice. Nobody can attack a friend or take their gems, and no deal asks you to lose somebody
- [x] **The connection.** Gemini built the rooms and codes, and made seven fixes. It is now in the main game, rebuilt around the lantern
- [x] **Safe for others to use.** The limit on new rooms counts by internet address too, wrong codes store nothing, and "still here" messages no longer use up the free allowance
- [x] **The server is live on your Cloudflare account,** on the free plan, since 27 December. Multiplayer is open in the live game as an early test
- [x] Shared rooms, joined to the real game screens. [How it works](tech/online.md)
- [x] **In one room:** the TV or main screen shows the board. Friends scan a QR code or type a five-letter code, then play on their own phones. Every roll shows on the big screen
- [x] **From far away:** join a friend's game with a code or a link
- [x] **Coming back** after losing the connection. The crew can move that hero while you're away, and the dark never takes them
- [x] **Betrayal is built:** a hidden goal each, gems kept back, a god who whispers to one player a night, and one page that shows it all when the chapter ends
- [ ] Up to nine players · Build · big, after the first shared room works

| Choice | Good | Bad |
|---|---|---|
| **Invite code only** | Nothing to sign up for. Friends join in seconds | Clear your browser or change phone, and your place is lost |
| **Invite code, and an optional sign-in** *(my pick)* | Start in seconds. Sign in later to keep your campaigns on every device | A little more to build |
| **Account first** | Safest, and simplest to understand | People leave before they have played |

*Settled on 26 December: invite codes first, and an optional sign-in later.*

## D. Gods and heroes

- [x] **Maren Keld, Bram Holst, Tamsin Orlo, Oswin Rell, Nora Senn and Simeon Varr** are painted. One optional touch-up is left, to the lamp in Maren's chest
- [ ] What the six new gods sell, and what they ask for · Decide, then Build · medium
- [ ] Open their shrines a few each night, so nine never feels like too many · Build · medium
- [ ] **Rivals.** Vessa and Ansel, Maren and Ilien, Bram and Tamsin, Oswin and Simeon. Buy a gift from one, and their rival's favour costs 1 more that night · Build · small
- [ ] Six more heroes. **The Prism, the Warden and the Gambit** are painted. **The Surety, the Lull and the Heir** are next, when Gemini's picture limit resets on 27 December · Paint · medium
- [ ] Their powers, tested one at a time · Build · big
- [ ] Six new relics, one for each new hero · Paint and Build · medium
- [ ] How each hero's look changes as they grow stronger · Paint · big

## E. Test it all together

- [ ] Every crew through the Market and Ring 1, with all nine gods and heroes, alone and with friends, and the numbers balanced again. Rings 2 and 3 get the same test when they are built · Build · medium
- [ ] A real iPhone, a real Android phone and a real TV · small
- [ ] Five people who have never seen it play it, and we watch · medium

- [ ] **A QR code that belongs to this game.** The code and the whole joining screen, in the game's own look: carved frame, its colours, and a lantern or the sun. Any phone must still scan it easily. *You asked for this on 27 December, after the current work* · Build · small

### Then: a phone version of its own

*You asked for this on 27 December, with the creative direction left to me. It starts once everything above is built.*

The phone gets its own layout and its own way of playing. It must never feel like the computer's screen made smaller, and nobody should feel they are missing out by not being on a computer.

- [ ] A plan for the whole phone experience: where thumbs reach, what one screen shows, and how you move around · Decide, then Build · medium
- [ ] The home page, saved games, choosing a crew, Settings and Rules · Build · medium
- [ ] The Market, the shrines, the chest and the guild hall · Build · big
- [ ] The map and everything you do on it: walking, searching, fighting, trading · Build · big
- [ ] The morning, the omens, playing with friends, and the endings · Build · medium
- [ ] Test on small, large and sideways phones, then on real ones · medium

## F. Other things to do

*Everything that isn't in A, B, C, D or E. The first four groups are in the order we'll do them.*

### After E: finish Ring 1's story

- [ ] **A proper end to the chapter.** *New.* The gate painting is on the card now. Next: a short moving scene before it · Build · medium
- [ ] **Hidden extras and leftover story in Ring 1** · Decide, then Build · medium

### Then Rings 2 and 3

- [ ] Rings 2 and 3 as full chapters, each with a bigger map, its own clues, key and boss · Paint and Build · big
- [ ] At least three kinds of enemy in Rings 2 and 3 · Paint and Build · big

### Then the graphics

*26 December: still paintings may not be enough. For later.*

- [ ] **Decide** which way to go · Decide, then Paint and Build · big

| Way | What you'd see | Cost |
|---|---|---|
| **Layered paintings** *(my pick, with the next one)* | Each map split into layers that move with depth, plus real light, fog and weather | Lowest. Keeps today's art, and should still suit phones |
| **Animated heroes and monsters** *(my pick)* | They breathe, walk, fight and fall, using a tool such as Spine or Rive | Medium. Every character must be cut into parts |
| **A full 3D world** that keeps the hand-carved look | A camera that moves through the rings. Closest to a PS5 game | Highest. Every place and character is modelled again, and phones may struggle |

- [x] **A small test first.** Gemini made it: Ring 1 in six layers with light, fog and flickering lamps, and a Ravener who stands, walks, attacks and gets hurt. It is on its own page, and is not in the game

### Then Ring 4 and onwards

- [ ] Rings 4 to 10: maps, enemies and bosses · Paint and Build · big
- [ ] Rare, huge things you can't fight, only avoid · Paint and Build · medium
- [ ] The **blazing** sun, which lights as far as Ring 4 · Build · small, after Ring 4
- [ ] The view of the whole world, with all ten rings · Paint and Build · medium
- [ ] The campaign: one story across all the rings · Decide, then Build · big
- [ ] The endings of the story · Build · big

*The mood for every monster comes from the Cthulhu mythos most of all, then Lord of the Mysteries, Shadow Slave and Tibetan spirits. They are our own creatures, never copies.*

### Any time

- [ ] **Recorded music and sound,** if you find some you like. Today's is made in code · You choose · medium
- [ ] A more expressive narrator, and voices for the gods · medium
- [ ] A full opening film · Paint · big
- [ ] **Decide:** is *The Godmarket* the final name?

### Found along the way

*New bugs, problems and ideas go here as we find them, newest last.*

- [ ] **Heroes cross the board too fast,** and setting the pace to Calm doesn't slow them down. Either the pace setting controls walking too *(my pick: one setting to understand)*, or walking gets its own speed setting · *You found this, 26 December* · small
- [ ] **Let me go back out.** After you pay your debts and feed the sun, the only button is to sleep until the next night. You should be able to choose to go out again · *You found this, 26 December* · Decide, then Build · medium
- [ ] **Waking an enemy is often good news.** Alone in Ring 1, an action spent fighting brings about 1.3 gems, and one spent searching brings 0.5 to 1. The story says you should dread them · *Found in testing, 26 December* · Decide, then Build · small
- [ ] **Six paintings for Ring 1's finds:** the Lamplighter, the Baker, the Porter and the three shortcuts. Signs on the map stand in for them today · Paint · medium
- [ ] **A beaten Hollow Guest stays on screen.** You beat it, but its picture was still showing. A simple win clears it properly on a phone and a laptop, so something else must happen first, perhaps another enemy moving on the same turn · *You found this, 26 December* · Build · small
- [ ] **Ambushes and traps while heroes cross the map.** Walking should have surprises: an enemy jumps out, or a trap goes off · *You asked for this, 26 December. For later* · Decide, then Build · medium

## Done

- [x] **No more water** around the Market and Ring 1. The dark lies outside the walls and in the dry canals, and a new painting shows Ring 1's gate standing open. Painted by Gemini. [Its report](../antigravity/reports/pictures.md)
- [x] **New music and sound, made by Gemini:** every tune now runs more than 3 minutes before it repeats, the opening has its own background sound, and the sounds you hear most have several versions. The boss, clues, key, gate and the three hard choices each have their own sound. [Its report](../antigravity/reports/sound.md)
- [x] **Three hard choices:** dig deeper where you found gems, listen to an enemy instead of fighting it, or burn a gem for 1 more action or a harder hit. Nine short enemy stories. [The plan](design/choices-plan.md)
- [x] **Three kinds of enemy in Ring 1:** one follows, one steals your gems, one slows you down. Nine paintings, and each place tells you which it might wake. [The plan](design/enemies-plan.md)
- [x] **A boss with new moves.** Somebody steps out of the line, and then it asks you for food
- [x] **A gate must be earned.** Find a hidden key, then beat a boss. Once open, it stays open for good
- [x] **The key moves every game,** and is never near where it was last time
- [x] **Clues,** each with a small story, that cross places off the map for you
- [x] **One clear goal at a time,** instead of a list of tasks
- [x] **Small jobs you can skip,** with the reward shown first
- [x] **No limit on nights.** Each ring is a chapter
- [x] **Never tell people to go home.** A full bag no longer stops you searching
- [x] **The moves left, in words and large,** and one line that always says what to do next
- [x] **Say it when a hero runs out** of actions
- [x] **Heroes take the shortest road,** at one steady pace. Five new roads join close places
- [x] **The hero's face** shows on the piece that moves on the map
- [x] **Teamwork:** call an enemy off a friend, stand guard, keep watch, set up each other's hits, and trade
- [x] **One enemy, not two:** noise near an awake enemy brings that one
- [x] **Fix gifts for crews.** Friends share the price, so the health comes back in the morning
- [x] First version online, and the link added to ShipYard
