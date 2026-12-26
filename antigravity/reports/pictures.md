# Job 2 Report: Pictures

Branch: `gemini/pictures` (worktree at `../Godmarket-gemini`, started from `main` at `fe64339`).

All five new paintings were approved by the creator before being put into the game. No old master file was overwritten or deleted. The two gate paintings are saved as new masters only and are **not** connected to the game (Claude will connect them).

## 1. What was made and which files changed

**New master paintings (`art/source/full/`, old masters kept)**
- `art/source/full/map-ring-1-dark.png` (`1680×944`) — Ring 1 without water. Outer ocean waves replaced by solid dark sky/sea of darkness with sparse woodcut scratches and creeping tendrils along the outer wall. Canals drained into dry carved stone channels with flat black darkness inside; puddles turned into dry cracked stone hollows; stranded boats stay dry in their exact spots.
- `art/source/full/map-market-dark.png` (`1680×944`) — Wide Market without water. City interior, sun, stalls, and all 9 shrines (blank violet oval, red toothed doorway, etc.) are pixel-locked to the original master. Outer water and concentric ripple rings replaced by flat darkness around the stranded outer houses.
- `art/source/full/map-market-tall-dark.png` (`944×1680`) — Tall phone Market without water. City interior pixel-locked to the original master. Outer ripple rings, blue water flanking the bottom road, the faint top-left ripple curve around `x=156, y=463`, the thin dark-blue strip outside the upper walls, and the top sky brightness band are all cleaned up.
- `art/source/full/gate-opens.png` (`1680×944`) — Ring 1's great outer gate standing wide open for the first time, seen from behind three small cloaked travellers holding tiny glowing amber gems, looking down a dry dark road into the sea of darkness.
- `art/source/full/gate-opens-tall.png` (`944×1680`) — Tall phone version of the open-gate scene, faded seamlessly into pure `#050505` at top and bottom.

**Updated files**
- `tools/art-prep/levels.py` — pointed `map-0`, `map-0-tall`, and `map-1` at the three new `-dark` masters, and updated `canal` mask detection inside `whole()` to `(blue > 9) | (lum < 26)` so the drained black-bottomed stone channels remain properly marked in `map-1-sea.webp`.
- `public/art/map-0.webp` (`2800×1573`), `public/art/map-0-sea.webp` (`1000×562`)
- `public/art/map-0-tall.webp` (`3285×1848`), `public/art/map-0-tall-sea.webp` (`1000×563`)
- `public/art/map-1.webp` (`2800×1573`), `public/art/map-1-sea.webp` (`1000×562`)
- `antigravity/reports/pictures.md` — this report.

`map-2*`, `map-3*`, `src/`, `tests/`, and all other files were left untouched.

## 2. How to try it

```powershell
cd "c:\Users\USER\Documents\Github\Shipped Projects\Godmarket-gemini"
npx vite --port 5180
```

(Ports 5178 and 5179 were left alone.)

1. Open <http://localhost:5180>, start a single-player game, and look at **The Market** (`map-0` wide, `map-0-tall` on narrow phone view).
2. Click **Set out** to enter **Ring 1** (`map-1`).
3. Test at phone (`390×844`), laptop (`1366×768`), and TV (`1920×1080`) sizes in browser DevTools to see every button on its building.
4. Open `art/source/full/gate-opens.png` and `art/source/full/gate-opens-tall.png` directly to view the two new gate masters (not wired into the game yet).

## 3. What was tested, and what couldn't be

**Tested**
- **Alignment / zero-movement checks against original masters:**
  - `map-ring-1-dark.png`: `dx=0, dy=0` across all 6 checked regions (city+sun `0.937`, left half `0.824`, right half `0.797`, centre gate `0.794`, lighthouse `0.953`, observatory `0.921`). Visually verified with 50/50 overlay and all 27 landmark pins + both gates.
  - `map-market-dark.png`: city centre `dx=0, dy=0` (`0.903`), outer left `dx=0, dy=+1` (`0.847`), outer right `dx=0, dy=0` (`0.821`). Visually verified with 50/50 overlay.
  - `map-market-tall-dark.png`: city centre `dx=0, dy=+1` (`0.938`), bottom road `dx=0, dy=+1` (`0.909`). Verified top sky rows `0–280` are uniform `[2, 2, 2]` (`0.000` max row jump), bottom road flanks have `left=2, right=0` blue pixels, upper dark-blue rim pixels dropped from `22,238` to `144`, and the curve around `x=156, y=463` is gone.
- **Output dimensions & `-sea` masks:** all 6 rebuilt `.webp` files match their original dimensions exactly, and all 3 `-sea.webp` masks were visually inspected (city protected, outer darkness excluded, dry black-bottomed canals separated in `map-1-sea.webp`).
- **Live browser checks at `http://localhost:5180`:** captured both **The Market** and **Ring 1** at phone (`390×844`), laptop (`1366×768`), and TV (`1920×1080`) with `0` console/page errors and `0` failed requests. Every visible shrine, gate, and landmark button sits squarely on its building.
- **Repo checks:** `npx tsc --noEmit`, `npm test` (**117 / 117**), and `npm run build` all run and pass.

**Couldn't be tested**
- `gate-opens.png` and `gate-opens-tall.png` are not wired into the game yet, so they were checked as standalone images only.
- Live checks were run in headless Chromium on desktop rather than a physical phone or TV screen.
- I left `map-2` and `map-3` untouched because Job 2 only asked for the Market and Ring 1.

## 4. Anything weak, unfinished, or needing a decision

- On both `gate-opens` pictures, because the travellers hold their glowing gems raised in front of them, their shadows fall back toward the viewer (lit by their gems) rather than forward along the road. You approved both as they are.
- `map-market-tall-dark.png` had two tiny cleanups done directly in Python after the image tool hit a temporary HTTP 503 capacity error; the final zoomed crops are clean with zero clipping.
- A few very faint traces (about 144 pixels) of cool tone remain along house/wall ink borders on the tall Market, invisible at normal screen size.

## 5. Anything needed from files I wasn't allowed to change

- Claude to connect `art/source/full/gate-opens.png` and `art/source/full/gate-opens-tall.png` (and prep `.webp` versions in `public/art/`) for the Ring 1 gate-opening ending.
- Optional later cleanup in `src/ui/board/` and `src/content/`: a few Ring 1 place lines and map-hover sounds (`water`, `ripple`, `gull`) still mention water from before the sea became darkness.
