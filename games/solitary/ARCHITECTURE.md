# Solitary — architecture

## Layers

```
main.ts
  └─ App          title screen, dialogs, navigation
       └─ GameView   HUD, input, session wiring
            └─ Board     layout, DOM cards, motion
```

| Layer | Folder / file | Responsibility |
|-------|----------------|----------------|
| Pure game | `core/`, `rules/` | Cards, state, legal moves, hints. No DOM, no settings. |
| Game run | `game/session.ts` | One deal: undo stack, timer, save, auto-move. No DOM. |
| Layout math | `ui/layout.ts` | Card size and each pile’s `{ x, y }` on the table. |
| Table DOM | `ui/board.ts` | Card elements, `cardPosition()`, render motion, highlights. |
| Play screen | `ui/game-view.ts` | Pointer + keyboard → `Session.move()`. |
| Shell | `ui/app.ts` | Title, pause, win, settings, history. |

## Klonk (`src/klonk/`)

Klonk is a roguelike run of Klondike tables. It sits on top of the classic layers: a `KlonkTable` wraps a `Session` with `KlonkRules`. The plan is in `docs/initiatives/solitary/klonk/`.

| File | One job |
| --- | --- |
| `data/*.ts` | Content and numbers as data: Charms, Tricks, upgrades, bosses, packs, targets |
| `rules.ts` | `KlonkRules`: Klondike with the twists of upgrades, bosses and Tricks |
| `scoring.ts` | The streak: what a card home, a flip and a clear add. Pure |
| `run.ts` | The run state, the pay of a table, and moving from table to shop |
| `shop.ts` | The packs on offer, what a pack holds, buying, taking and selling. Pure |
| `table.ts` | One table in play: passes, the streak, Tricks, the end of a table. No DOM |
| `snapshots.ts` | What undo (the Rewind Trick) puts back besides the cards |
| `save.ts` | The saved run and the bests |
| `tutorial.ts` | The rigged tutorial deal and its coach steps |
| `dev.ts` | Play-test console commands (`klonk.help()`) |
| `ui/klonk-screen.ts` | The flow of a run: table, shop, curtains, the end of a table, pause |
| `ui/klonk-view.ts` | The table screen: input, and feedback as cards score |
| `ui/klonk-hud.ts` | The HUD bars: goal, pass, Coins, deck, streak, slots |
| `ui/shop-view.ts` | The shop screen |
| `ui/klonk-dialogs.ts`, `ui/item-dialogs.ts` | The dialogs of a run, and of one Charm or Trick |
| `ui/coach-bubble.ts`, `ui/tutorial-coach.ts` | The tutorial bubble, and which step it is on |
| `ui/stock-tag.ts`, `ui/deck-view.ts`, `ui/curtain.ts` | The empty-stock label, the deck sheet, the screen change |
| `ui/html.ts` | Shared: `esc`, `wait`, `plural`, `actionDialog` |

Game logic stays out of `ui/`: a view calls `table.ts`, `run.ts` or `shop.ts` and draws the result.

## Key types

- **`State`** — `piles['t0']`, `piles['stock']`, etc. Each pile is face-up/down slots with card ids.
- **`CardRef`** — `{ pile, index }` — which card in the state (not a screen coordinate).
- **`Layout`** — `piles[id]` = top-left of that pile in **table pixels**. Stacked cards add offset in `Board.cardPosition()`.
- **`RenderMode`** — `'instant' \| 'animate' \| 'deal'` — how cards move when state changes.

## Pile ids

| Pattern | Meaning |
|---------|---------|
| `stock`, `waste` | Klondike / Spider stock |
| `f0` … `f7` | Foundations |
| `t0` … `t9` | Tableau columns |
| `c0` … `c3` | FreeCell cells |

## Battery

A still table does no work (see `docs/standards/performance.md`).

- `ui/motion.ts` runs frames only while a card moves. A held card whose pointer rests stops the loop.
- Pointer moves are handled once a frame (`ui/game-pointer.ts`).
- The HUD clock ticks once a second with `every` from `@arcade/app-life`, and writes only when the text changes. The session counts time from timestamps.
- `audio/sfx.ts` lets the sound engine rest after a quiet spell (`restWhenQuiet`).
- Endless CSS loops use only `transform` and `opacity`: glows sit on a `::after` and pulse with `glow-pulse` (`styles/base.css`). Battery saver (`[data-battery-saver]`, in Settings) stops them.

## Tests

`npm test` — bot plays via hints; checks no cards are lost. Rules-only; UI is not covered.

## Naming conventions (for contributors)

- No single-letter variables except loop indices and `x` / `y` in geometry.
- `CardRef` for a card in a pile; `Point` / `cardPosition()` for screen placement.
- `updateHighlights()` on the board (targets, hint, focus ring) — not “decorate”.
- `Rules.cardLabel(id)` — short text like `A♠` for speech and HUD.