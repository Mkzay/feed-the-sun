# Buttons on every screen

*29 December 2026. How the board is laid out on any screen, so nobody presses the wrong thing. The bigger phone redesign is still [for later](../later.md).*

## The rules

1. **The map and the buttons never share a spot.** Every screen has one part for the map and one for the buttons. Boxes may lie on the map only where there are no signs you need.
2. **The button you press most is always in the same place.** Last in its group, in amber, close to the thumb or the mouse. It doesn’t move when a friend moves, when the text changes, or when you go from keys to mouse.
3. **Every button is at least 44 dots high,** with 8 dots between two of them. On a TV they are bigger. Words are 12 dots or more on the smallest phones, and 23 or more on a TV.
4. **Every press shows at once.** The button goes down under the finger and gets an amber edge while it waits. If something is still moving, the press waits its turn. No press is lost, and a double click counts once.
5. **A button that has only just appeared doesn’t count for a fifth of a second.** You were going for what stood there before.
6. **A place you can’t see can’t be chosen.** The map can always be pulled far enough to bring every sign out from behind a box.
7. **Messages, dice and the clock stand over the map,** never over the buttons, the gems or your secret.

## Three layouts

| Layout | Which screens | Where things are |
|---|---|---|
| **Phone, upright** | Phones held upright | Map on top. Below it: the place, one big button, the other buttons in a row you can slide, and the hero cards |
| **Upright** | Tablets and iPads held upright, small and unfolded ones too | Map on top. Below it: the place on the left, the buttons in a column on the right, the hero cards underneath |
| **Column** | Everything wider than high: laptops, small windows, TVs, tablets and phones on their side | Map on the left. All the buttons in one column on the right. Hero cards bottom left |

`column()`, `fit()` and `room()` in `src/ui/board/board.ts` choose the layout and tell the map which part is free. The styles are `.column` and `.upright` in `src/styles/board.css`.

## Checking it

- `node tools/playtest/fit.mjs <screens> <folder> [heroes]` measures the size of buttons and words, what is cut off, and which places can be reached. The screens are listed in `browser.mjs`. `MARKET=1` looks at the Market.
- `node tools/playtest/press.mjs <my screen> <friend's screen>` presses real buttons in a shared game while a friend moves.

These run on this computer, with screens of the right size and pretend fingers. Real phones, tablets and controllers are still to be tried by hand.
