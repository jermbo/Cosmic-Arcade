# 2048

Slide and join number tiles up to 2048 and past it. Classic, and five modes with a twist: Orders, Grow, Frost, Twins and Wild.

| Folder | Job |
| ------ | --- |
| `src/core` | The rules, with no screen code. `game.ts` takes an action and returns the new game and what happened. `board.ts` slides one board. `orders.ts`, `frost.ts` and `powers.ts` hold the special part of a mode. |
| `src/core/modes.ts` | The modes as data: names, words, starting boards. |
| `src/core/tuning.ts` | Every number that changes how a mode feels. |
| `src/app` | Saves, sound, the shop, tile colors (`tiles.ts`) and the PWA setup. |
| `src/ui` | Svelte screens. `stage.svelte.ts` plays each change: tiles travel first, then the new state pops in. `swipe.ts` reads the finger. |
| `src/styles` | `board.css` (tiles and how they move), `play.css`, `menus.css`. |
| `scripts` | `test-rules.ts` checks the rules. `sim.ts` lets a bot play every mode. `make-icons.ts` draws the app icons. |

## The powers in Wild

A join that makes 64 or more earns one power. The hand holds three, and four once the game has made a 512 (the new power can go straight into the new slot). A big join with a full hand earns nothing. Powers come from a shuffled bag with one of each, so you see all four before one repeats.

| Power | What it does | Can be used on |
| ----- | ------------ | -------------- |
| Wild | Replaces a tile with a star. The star joins with the next number it meets and doubles it. Two stars don't join. | Any number |
| Bubble | Removes one tile. No points. | Any tile, a star too |
| Swap | Two tiles trade places, from anywhere on the board. Tap one, then the other. No points. | Two tiles that are different |
| Magnet | Joins 2, 4 or 8 equal tiles into the one you tap, from anywhere on the board. Leftover tiles stay. Scores the new tile. | A number with a match on the board |

- Using a power is not a move, so no new tile comes in.
- A join made with a star can earn a power. A magnet join can't, but it can open the fourth slot.
- An undo brings a used power back.
- The game goes on while a power in the hand can still be used.

The rules are in `src/core/powers.ts`, the words the player sees are in `POWER_WORDS` in `src/core/modes.ts`, and the numbers are in `POWERS` in `src/core/tuning.ts`.

## Tune a mode

Change a number in `src/core/tuning.ts`, then run `npm run sim -w twentyfortyeight`. It prints how many moves a careful bot lasts in each mode (shortest / middle / longest) and its biggest tiles.

## The lab

Tap the 2048 logo on the title seven times, fast. The lab starts any mode close to the good part, and hands out Coins.

The look comes from the cozy kit (`games/cozy-kit`).
