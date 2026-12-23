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

## Tune a mode

Change a number in `src/core/tuning.ts`, then run `npm run sim -w twentyfortyeight`. It prints how many moves a careful bot lasts in each mode (shortest / middle / longest) and its biggest tiles.

## The lab

Tap the 2048 logo on the title seven times, fast. The lab starts any mode close to the good part, and hands out Coins.

The look comes from the cozy kit (`games/cozy-kit`).
