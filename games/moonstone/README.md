# Moonstone

A cozy space match-3. Swap two charms to line up three or more.

| Folder | Job |
| ------ | --- |
| `src/core` | The rules, with no screen code. `game.ts` takes a swap and returns the new game and the steps to show. |
| `src/app` | Saves, sound, the clock and the PWA setup. |
| `src/ui` | Svelte screens. `stage.svelte.ts` plays the steps; `sparks.ts` draws the bursts on a canvas. |
| `scripts` | `test-rules.ts` checks the rules and plays bot games. `make-icons.ts` draws the app icons. |

Tune the game in `src/core/tuning.ts`: points, the moon, the clock and the coins.

The look comes from the cozy kit (`games/cozy-kit`).
