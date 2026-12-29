# The new address: feedthesun.pages.dev

*28 December 2026. The backup name is feed-the-sun.pages.dev. Part 1 is done. Part 2 starts when the user says “the move is live”.*

You are giving the browser game "Feed the Sun" a second web address on Cloudflare. The game stays live at https://godmarket.pages.dev the whole time.

## House rules

- **Free plan only.** Don't add a card, buy a domain or accept new terms. Stop and ask first.
- **Don't change any game file,** and don't push to GitHub.
- **Don't rename, delete, redirect or edit** the existing Pages project `godmarket` or the Worker `godmarket-online`.
- Never print a token, key or account number.
- If a step fails, copy the last lines of the error and stop.

## Part 1: done, 29 December 2026

1. In Cloudflare, create a **new** Pages project, connected to GitHub (not a direct upload).

   | Setting | Value |
   |---|---|
   | Project name | `feedthesun` |
   | Repository | `Mkzay/godmarket`, kept private |
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `npm run build` |
   | Output folder | `dist` |
   | Environment variable | `NODE_VERSION` = `22` |

2. The address must be exactly `https://feedthesun.pages.dev`. If Cloudflare adds extra letters, that name is taken: remove only the project you just made, and use `feed-the-sun` instead. If that is taken too, stop and ask.
3. Check the new address:
   - The deployment says Success, from the newest commit on `main`.
   - The title screen opens with pictures, and the console shows no errors.
   - A new single-player game starts.
   - Multiplayer, "In one room", shows a five-letter code. Its link must start with the new address.
   - `https://godmarket.pages.dev` still opens and works as before.

**Don't set up any redirect, now or later:** no `_redirects` file, Redirect Rule or Bulk Redirect. Saved games live in each player's browser and belong to the old address. A Cloudflare redirect would skip the old page, and players would lose sight of their saves.

## Part 2: only when the user says "the move is live"

The game itself will then carry the saves across: the old page packs them up, opens the new address, and the new page unpacks them. Test it:

1. The old address now sends everyone on at once, so first hold it back. In a clean browser profile, open the developer tools and block requests to `feedthesun.pages.dev/manifest.webmanifest` (Network, then “Block request URL”). Open the old address. It should stay and work as before, because it never sends anybody to an address that doesn’t answer. Make two single-player games, play a round in each, and change one setting.
2. Remove the block and open the old address again. It should take you to the new one by itself.
3. Check that both games are there at the same night and round, the setting is kept, and nothing private is left in the address bar.
4. Open the old address again. Nothing should be doubled or overwritten.
5. Open `https://godmarket.pages.dev/?join=ABCDE`. It should arrive at the new address with the code still filled in.
6. Repeat steps 1 to 4 in a second browser, Safari or Firefox if you have one. If you can’t block a request there, skip steps 1 to 4 and only do step 5.

## Report back

- The exact new address, and the commit it was built from
- The result of each check, with "worked" or what went wrong
- Anything you did that isn't on this list

## What Claude builds in the game

- Every save is in `localStorage`, under names that start with `godmarket.`. Those names stay the same at the new address.
- On the old address, the page packs those entries into the part of the link after `#`, which browsers never send to a server, and opens the new address. It keeps `?join=` codes.
- On the new address, the page unpacks them before the game starts, never replaces a newer save, and clears the link at once.
- The old address keeps its copy, so nothing can be lost if the move fails. It only sends people on once the new address answers.
- The page's own address tags in `index.html` change to the new address.
- The game server needs no change: it accepts players from any address.
