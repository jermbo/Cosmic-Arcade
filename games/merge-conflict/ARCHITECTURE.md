# How Merge Conflict works

The game is a company, kept as plain data, that rules change four times a second (once a second when the player is idle). Screens only show it. To change numbers or text, read [config/README.md](config/README.md) first.

## The layers

```mermaid
flowchart TD
  C["config/<br>numbers, words, looks"] --> K["src/catalog.ts<br>joins them by id"]
  K --> G["src/game/<br>the rules"]
  G --> S["src/state/<br>the running game"]
  S --> U["src/ui/<br>screens and art"]
  S -- events --> F["src/ui/feedback.ts"]
  F --> A["src/audio/<br>sound"]
  F --> P["src/ui/fx.ts<br>particles"]
```

A file reads only from its own layer or one above it in the picture. So you can change a screen without risk to the rules, and the tests and the simulation run the real rules with no browser.

## The company

`GameState` in [types.ts](src/game/types.ts) holds all of it: money, code, workers, features of each product, upgrades, managers, bugs, the open conflict, bonuses, mail and counts. It is what gets saved.

Rates are not stored. [rates.ts](src/game/rates.ts) works them out from the company each time, so a new number in config applies to a saved game at once.

## One moment of play

Every 250 ms, or every second once the player is idle, [session.svelte.ts](src/state/session.svelte.ts) calls `tick` in [tick.ts](src/game/tick.ts) for the time since the last run, in steps of at most 0.25 seconds. The clock uses `every` from `@arcade/app-life`, so it stops in the background. In this order, `tick`:

1. Runs down bonuses, the squash combo and the flow bar.
2. Adds code and money. Invoice products pay on their own timer.
3. Ages bugs, and adds one when it is due.
4. Lets testers and managers do their chores ([team.ts](src/game/team.ts)).
5. Starts or ends a merge conflict.

Each rule returns **events**, such as `bugSquashed`. The session then starts story beats, moves the tutorial on and sends the events to the feedback file, which plays sounds and throws particles.

## One tap, from finger to screen

1. The key in `CodeWindow.svelte` calls `session.tapKey()`.
2. `tapKey` in [actions.ts](src/game/actions.ts) adds code and returns a `tapped` event.
3. Svelte redraws what read the changed numbers.
4. `feedback.ts` hears the event, plays a note and floats "+7" over the key.

Every buy works the same way. An action that cannot happen changes nothing and returns no event.

## The economy

People write **code**. Code launches products and ships **features**. Features earn **money**. Money hires people.

| Number | How it comes about |
| ------ | ------------------ |
| Price of a hire | `baseCost × costGrowth` to the power of the number you have |
| Price of a feature | `featureCode × featureGrowth` to the power of the features so far, less one |
| Milestones | A worker kind or product doubles at 10, 25, 50, 100 and so on |
| Code each second | Each kind: count × base × milestones × upgrades. Then company upgrades, bonuses, the IPO bonus and Ghostmeet |
| Money each second | Each product: features × income × milestones × upgrades × job. Then designers, Cloudherd, company upgrades, bonuses, the IPO bonus, less bugs |
| One tap | Base, plus a share of the team's code each second, times upgrades, bonuses and flow |

Prices grow faster than output, so each thing slows down. Progress comes from the next milestone, upgrade, worker or product.

## Products have jobs

All six earn money. Five also have a rule in [jobs.ts](src/game/jobs.ts): Honkable pays in lumps, Quackmind calms bugs, Ghostmeet speeds up code, Sockchain's price swings and Cloudherd lifts the others. Snoozely just earns.

## Growth

A round has goals. When all are met, the player claims it: cash arrives, the round number goes up, and everything whose `unlock` names that round opens. The computer and office follow the same number.

The last step is the IPO ([ipo.ts](src/game/ipo.ts)). It makes a new company that keeps its name and gets shares. With the numbers now, shares are 12 times the square root of "earned ÷ goal", each worth 5% more code and money. In each later company the money goals are 1.6 times higher.

## Bugs, conflicts and managers

- **Bugs** start when the team has three people. Each live one slows income, to a limit of 50%. A squash pays seconds of income, more in a quick combo.
- **Conflicts** start at Seed. A card waits 45 seconds. Your side gives a bonus, cash, code or bugs.
- **Managers** each do one chore: ship features, squash bugs, hire cheap people or type. The shipping manager keeps enough code back for the next launch.

## Away time and saving

The game saves every 5 seconds, and when you hide or close it. A gap under 60 seconds plays at full speed. A longer one goes through [away.ts](src/game/away.ts): half the rate for at most 8 hours, then the report.

A save with another `SAVE_VERSION`, or with parts missing, is not read. The player starts fresh.

## The screen

[App.svelte](src/ui/App.svelte) draws the computer case and picks the title, desktop or IPO screen. [Desktop.svelte](src/ui/Desktop.svelte) picks one of four layouts by size. The office is SVG, and each bug on it is a real button.

## Testing

| Tool | What it covers |
| ---- | -------------- |
| `npm run check` | Types, config included |
| `npm test` | Rules, and config mistakes |
| `npm run sim` | Pace, with robot players |

## Weak spots

- `session.svelte.ts` does three jobs: the clock, saving and which window is open. Split it before it grows.
- No automatic test covers the session or the screens.
- The shipping manager picks features by a rough value. The simulation's robot uses the same guess, so a person can play better or worse than it.
- Room drawings and the founder's computer go by round number, not by round id.
