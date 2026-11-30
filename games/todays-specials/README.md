# Today's Specials: the table helper

The helper for the tabletop RPG Today's Specials. One device on the table deals the cards,
runs the 30 second turns, holds the sketchbook and keeps the Menu and the chalkboard.
The rulebook is in `rules/`. The app shows it, the website reads it, and `print.html` prints it
as a zine.

```bash
npm run dev -w todays-specials
```

| Command                               | What it does                                        |
| ------------------------------------- | --------------------------------------------------- |
| `npm test -w todays-specials`         | Checks the cards, the rules, saves and the chalk    |
| `npm run tables -w todays-specials`   | Writes the card tables into the rulebook pages      |
| `npm run build -w todays-specials`    | Checks the tables, tests, type checks and builds    |
| `npm run icons -w todays-specials`    | Draws the app icons                                 |

## Where to change things

| What                         | File                    |
| ---------------------------- | ----------------------- |
| The words on any card        | `src/data/tables.json`, then `npm run tables` |
| The rules                    | `rules/*.md` (the tables come from `tables.json`) |
| The printed book             | `src/print/` (`pages.tsx` sets what is on each sheet) |
| The chalkboard lines         | `src/data/chalk.ts` (draft text) |
| Seconds per turn, crew size  | `src/core/session.ts`   |
| Marker colors and line sizes | `src/core/strokes.ts`   |
| The look                     | `src/style.css`         |

- `src/core/` holds the rules, with no screen code. The tests run it in Node.
- `src/app/` saves the data, draws posters and works offline.
- `src/ui/` holds the screens.

The save is in `localStorage` under `todays-specials:v2`, and the drawings are in IndexedDB.
Each restaurant is a game of its own. The screens work on the open one (`viewOf` in `src/core/book.ts`).
A save of another version starts fresh.
