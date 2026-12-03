# Merge Conflict

An idle game about a software startup that grows into a tech giant, on an invented computer called KettleOS. Svelte, TypeScript and Vite. The plan is in [version 1](../../docs/initiatives/merge-conflict/v1/README.md).

## Commands

Run them from the root of the repo.

| Command | What it does |
| ------- | ------------ |
| `npm run dev -w merge-conflict` | Starts the game on port 4021 |
| `npm run sim -w merge-conflict` | Robot players play two companies and print the pace |
| `npm test -w merge-conflict` | Checks the rules |
| `npm run check -w merge-conflict` | Checks the types |
| `npm run build -w merge-conflict` | Tests, checks and builds |
| `npm run icons -w merge-conflict` | Draws the app icons again |

## Where to look

| To | Open |
| -- | ---- |
| Change a number, a line of text or a colour | [config/README.md](config/README.md) |
| Learn how the game works | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Change the look of the screens | [design-rules.md](design-rules.md) |

### The pace now

The simulation claims each round as soon as its goals are met. With the numbers of version 1.0.0:

| Moment | First company |
| ------ | ------------- |
| Seed | 2 to 3 minutes |
| Series A | 7 to 10 minutes |
| Series B | 15 to 20 minutes |
| Series C | 28 to 36 minutes |
| IPO | 53 to 63 minutes |

The second company reaches its IPO in 39 to 42 minutes. A person is less quick than a robot, so expect a play test to take a little longer.

## Saved data

| Key in the browser | Holds |
| ------------------ | ----- |
| `merge-conflict-save` | The company and the time of the save |
| `merge-conflict-records` | The best results |
| `merge-conflict-settings` | Sound and screen settings |

When the shape of a company changes, raise `SAVE_VERSION` in `src/game/company.ts`. The game does not read an older save. The player starts fresh.

## Offline

The build writes `sw.js` with the list of files to keep (`vite.config.ts`). The dev server has no service worker. Install and offline use need the built game on `https` or on `localhost`.
