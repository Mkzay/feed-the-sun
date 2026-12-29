# Looks and speed: what I found, and what I would fix

*Checked 29 December 2026 on four screen sizes: phone, tablet, desktop and TV. No gameplay testing.*

**All eleven are fixed, 29 December.** The text below says how things were before.

These are screen sizes on your laptop, not real devices. The slow phone was made by slowing the laptop down four times, so its numbers are a guess at a cheap phone. The real phone and the real TV are still a check of their own.

![What the check found](look/looks-check.jpg)

## Fix first

### 1. "Click to start" does nothing

**You were right, and I found the cause.** The moment the first screen says "Click", the game starts working out where every house and tree of Ring 1 may stand. That takes 5 to 7 seconds on your laptop without a break, and the game can't hear a click in that time.

| Screen | First screen shows after | Then it hangs for |
|---|---|---|
| Laptop or desktop | 6 to 15 seconds | 6 to 11 seconds |
| Phone, four times slower | 10 to 21 seconds | 20 seconds or more |

On the slow phone, one tap did nothing for over 15 seconds. The same hang comes back every time the page loads. On a busy computer the houses of Ring 1 also stand up late: the box to play is already there while half the town is still missing.

**The fix:**
- Work out the places of the houses and trees once, when I build the game, and send the answer along. The map stays exactly the same
- Load the big pictures in small pieces, so the game can still hear you
- Remember a click that comes early, so no click is ever lost

**Done when:** a click on the first screen always works within a second, on all four screens.

### 2. The first screen says "Click" while it's still black

"Click or press any key" shows before the logo and the city do. You see dark waves and one line of text. It has the same cause as number 1.

**The fix:** the logo and the city come first, then the line.

### 3. The heroes walk about twice as fast as they should

This is the running you noticed. At normal pace a hero should cover 3 times their own height in a second. Measured, it is about **5 to 6 on a computer** and **3 to 5.5 on a phone**, with short bursts above 9. The legs can't move faster than 2.3, so the feet slide over the ground.

**Why:** the speed is worked out from the wide view. Then the view moves in close, and the same speed is suddenly twice as fast for the hero on the screen. A long walk is also squeezed into 7 seconds.

**The picture also stutters during a walk.** It drops from about 60 pictures a second to between 14 and 28 on your laptop. I don't know the cause yet; the moving view, the shadows and the moving light are the first things to look at.

**The fix:**
- Work out the speed from the close view, and let the legs match the ground
- Aim for 2.2 body lengths a second at normal pace. That is a calm, clear walk
- Find what makes the walk stutter, and aim for at least 40 pictures a second on your laptop
- A long walk would then take too long to watch, so the view follows the first steps and the last steps, and skips the middle

### 4. On a tablet, three heroes don't fit

With three heroes, their cards lie on top of each other and the third runs off the right edge. With one or two heroes it's fine.

**The fix:** the cards share the width evenly.

## Then these, they're smaller

| | What is wrong | Where | Fix |
|---|---|---|---|
| 5 | The text about a character is cut off in the middle of a line | Characters page on tablet, desktop and TV | Give the text more room and the portraits less |
| 6 | "The Ravener" touches the "At the start" button | Characters page on desktop and TV | Move the buttons down |
| 7 | The heroes are hard to see: pale on bright stone, and their badges cover the sign "The Sun" | Market, on desktop and TV | A darker patch and a stronger edge under them. The badges move off the sign |
| 8 | The gate's sign is half hidden behind the box at the bottom | Market, on desktop and TV | Move the box, or the view, a little |
| 9 | "Back", "Previous" and "Next" are hard to read on the bright picture | Rules page on desktop and TV | A dark strip behind them |
| 10 | The hero's card shows only the top of a head | Tutorial, on a phone | Show the face, as on the other cards |
| 11 | When the dark has the gate, the boss is only a tangle of red lines on black | Ring 1, on desktop and TV | Show one calm dark shape, or only the boss's sign |

## What is fine

- **The smaller heroes and enemies** look right when they stand still: smaller than the houses, sharp, and easy to tell apart on Ring 1
- **The map runs smoothly when nothing walks,** also on the TV size: about 60 pictures a second
- **After the first screen, the menu opens fast:** within 0.7 seconds of a click
- **The blocky map** didn't come back in any picture
- The other menus, the morning pages, the boss and the dark all looked right on every screen

## The order I would work in

1. Numbers 1 and 2 together, because they have one cause. You will notice this the most
2. Number 3, the walking
3. Numbers 4 to 11
4. The same check again on all four screens, then publish it all at once
