# Feed the Sun

**The real sun is gone. One city is left, and it burns gemstones to make its own.** You lead a crew of heroes out past the light, find gems, and try to be home before the dark is. On the way there is the Godmarket, where the gods will sell you anything. They never ask for money.

**[Play it at feedthesun.pages.dev](https://feedthesun.pages.dev)**. It's free, it runs in the browser, and there is nothing to install.

![The city under its burning sun](public/og-preview.jpg)

## What it is

A story-driven digital board game, alone or with friends.

- **Alone:** lead one, two or three heroes
- **With friends:** one to eight friends, each on their own phone, tablet or computer. Join with a code. A TV can show the shared board. Everybody plays at the same time
- **Any screen:** from small phones to a TV, with touch, mouse, keyboard or controller

| | |
|---|---|
| ![Ring 1, a drowned harbour town, as a 3D paper board](docs/pictures/ring-1.jpg) | ![Ring 2, a town of healers between two rivers](docs/pictures/ring-2.jpg) |
| **Ring 1, the Bread Harbour.** Work out where the key is, and face the queue that never got its bread | **Ring 2, the Pale Ward.** The key walks with the Matron, the town falls asleep, and seven sleepers wait to be woken |
| ![The Market in the middle of the city](docs/pictures/market.jpg) | ![The nine heroes](docs/pictures/heroes.jpg) |
| **The Godmarket.** Nine gods, and every gift has a price you can't get back | **Nine heroes.** Each plays differently, and they help each other |

## What's in it now

- An animated opening with a narrator, a three-minute tutorial, and a film at the end of each ring
- Three rings with a full chapter each: a story, a hidden key, enemies, traps, a boss and a gate that stays open for good
- Nine heroes who change as they grow (with a full RPG-style Character Sheet in the Guild Hall), and nine gods with 27 gifts
- **Tactical Choices & Cursed/Blessed:** close-fight Press Through or Brace & Expose, Read the Street, round-based Cursed (2d6 low, hunted farther) and Blessed (2d6 high) states with free co-op Cleanse
- Shared games with chat, votes and secret goals (3 actions/round for 4–9 player crews). If you drop out, you can come back in
- Two looks: 3D boards of standing painted pieces, or flat painted maps (Settings, "Map look")

Rings 1, 2 and 3 are complete. Rings 4 to 9 are designed and reviewed, waiting next.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5178. To start straight in Ring 2, open http://localhost:5178/?ring=2 and press Continue.

For shared games on your own computer, start the server too, in a second window:

```
cd server
npm install
npm run dev
```

| To | Run |
|---|---|
| Test the rules | `npm test` |
| Test the shared games | `npm test` in `server/` |
| Make the finished version | `npm run build`. It goes to `dist/` |

## How it's made

TypeScript and [Vite](https://vite.dev), with [three.js](https://threejs.org) for the 3D boards and no interface framework. Shared games run on a small Cloudflare Worker with Durable Objects.

**The rules know nothing about the screen.** They take the state of a game and one action, and give back the new state and a list of what happened. The game in your browser and the server both use the same rules, so a shared game can't be cheated.

| Folder | What's inside |
|---|---|
| `src/engine/` | The rules, numbers and dice |
| `src/content/` | Names, story lines and explanations |
| `src/stage/` | The living pictures, and the 3D boards in `carved/` |
| `src/ui/` | Menus, films, tutorial, rules page and the board's screens |
| `src/audio/` | Music and sound effects, made in code |
| `src/platform/` | Touch, mouse, keys, controller, settings and saved games |
| `src/online/`, `server/` | Playing together |
| `public/` | The finished pictures and films the game loads |
| `art/source/` | The full-size paintings, clips and voice recordings |
| `tools/` | Cutting the art, making the films, and test players that play the real game |
| `tests/` | Tests of the rules |
| `docs/` | Rules, plans, art guide and feedback |

## Read more

| About | Go to |
|---|---|
| The rules in full | [docs/rules/big-board.md](docs/rules/big-board.md). They are also in the game, under Rules |
| How the code is put together | [docs/tech/architecture.md](docs/tech/architecture.md) and [playing together](docs/tech/online.md) |
| How it should feel, and look | [Creative direction](docs/design/creative-direction.md) and the [art bible](docs/art/art-bible.md) |
| Ring 2 & Ring 3, from idea to finished | [docs/design/ring-2-plan.md](docs/design/ring-2-plan.md) · [docs/design/ring-3-plan.md](docs/design/ring-3-plan.md) |
| Ring 4–9 & tactical reviews | [docs/design/power-rings-and-3d-review.md](docs/design/power-rings-and-3d-review.md) · [docs/design/tactical-choices-review.md](docs/design/tactical-choices-review.md) |
| Testing it | [docs/playtests/how-to-test.md](docs/playtests/how-to-test.md) |
| What comes next | [docs/later.md](docs/later.md) |
| Everything at once, for whoever builds Ring 3 | [docs/HANDOVER.md](docs/HANDOVER.md) |

## Credits

Made by [Mkzay](https://github.com/Mkzay). The paintings, film clips and film music were made with Google Gemini, and the narrator's voice with Google AI Studio. The music and sounds during play are made in code. Text is set in [Alegreya Sans](https://www.huertatipografica.com/en/fonts/alegreya-sans-ht), under the SIL Open Font License. The headings use the game's own typeface.
