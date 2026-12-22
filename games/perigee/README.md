# Perigee

An endless runner in space with two worlds. Built with three.js, with Svelte for the menus.

| Command | What it does |
| ------- | ------------ |
| `npm run dev -w perigee` | Starts the game on port 4023. |
| `npm test -w perigee` | Bots play both worlds with no screen, to check the rules. |
| `npm run build -w perigee` | Tests, checks the types, and builds to `dist`. |
| `npm run icons -w perigee` | Draws the app icons again. |

## Where things are

- `src/core`: the rules, with no screen and no three.js. All numbers for a play test are in `tuning.ts`. Gear is in `gear.ts`, power-ups in `powers.ts`, goals in `goals.ts` and first-run tips in `coach.ts`.
- `src/engine`: the 3D side. `ring` and `temple` hold one world each. The colors of the zones are in their `look.ts`.
- `src/sound`: all sound is made in code. The songs are data in `songs.ts`.
- `src/app`: the session that joins it all, saving, controls and offline play.
- `src/ui`: the screens.

The decisions are in [the wiki](../../docs/initiatives/perigee/v1/README.md).

In dev, `perigee.skip(20)` in the console moves the run ahead by 20 seconds.
