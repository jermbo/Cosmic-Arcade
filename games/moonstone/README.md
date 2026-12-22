# Moonstone

A cozy space match-3. Swap two stones to line up three or more.

| Folder | Job |
| ------ | --- |
| `src/core` | The rules, with no screen code. `game.ts` takes a swap and returns the new game and the steps to show. |
| `src/app` | Saves, sound, the clock and the PWA setup. |
| `src/feel` | The places (`places.ts`: sound, motion and backdrop together), and the choices they are made of. Add an entry and the lab shows it. `stone-synth.ts` draws the stone sounds. |
| `src/fx` | The light: `light-canvas.ts` (one canvas for all light), `powers.ts` (comet, supernova, moonstone), `breaking.ts` (stones that break along their facets), and `portal-gl.ts` with `flight.ts` (the flight to the next room). |
| `src/feel/rooms.ts`, `src/rooms.css`, `src/ui/RoomCarving.svelte` | The rooms: name, light and pitch, colors, and the carving in the wall. |
| `src/lab` | The lab: try and mix sounds and motion. The Lab button shows on the title in dev; elsewhere, tap the logo 7 times. |
| `src/ui` | Svelte screens. `stage.svelte.ts` plays the steps; `sparks.ts` draws the bursts on a canvas. |
| `scripts` | `test-rules.ts` checks the rules and plays bot games. `make-icons.ts` draws the app icons. |

Tune the game in `src/core/tuning.ts`: points, the moon, the clock and the coins.

The base look comes from the cozy kit (`games/cozy-kit`). `src/stone.css` turns it to stone: the colors, the pieces, the moon and the cut slabs.
