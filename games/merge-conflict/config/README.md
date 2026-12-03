# Config

Everything about Merge Conflict that you can change without writing game code is in this folder.

| Folder | Holds | Change it to |
| ------ | ----- | ------------ |
| `progression/` | Numbers | Change the pace |
| `words/` | Text | Change what the player reads |
| `look/` | Colours and faces | Change how it looks |
| `ids.ts` | The name and order of each thing | Add or remove a thing |
| `shapes.ts` | What each file can say | Add a new kind of thing |

## Change the pace

| I want to change | Open |
| ---------------- | ---- |
| What each funding round asks for, and its cash | [progression/rounds.ts](progression/rounds.ts) |
| Worker prices, output, and when they open | [progression/workers.ts](progression/workers.ts) |
| Product launch and feature prices, income, job strength | [progression/products.ts](progression/products.ts) |
| Upgrade prices, effects, and when they show | [progression/upgrades.ts](progression/upgrades.ts) |
| Manager prices | [progression/managers.ts](progression/managers.ts) |
| What each side of a conflict does | [progression/conflicts.ts](progression/conflicts.ts) |
| Bug toughness and bounties | [progression/bugs.ts](progression/bugs.ts) |
| Company values of the other giants | [progression/giants.ts](progression/giants.ts) |
| Taps, milestones, bug timing, conflict timing, manager speed, away time, IPO bonus | [progression/pace.ts](progression/pace.ts) |

A worker, product or manager opens in the round that its `unlock` names. The unlock list in the game follows by itself.

## Change the words

| I want to change | Open |
| ---------------- | ---- |
| Buttons, headings, tutorial, short messages | [words/screens.ts](words/screens.ts) |
| Emails, chat lines, pop-ups, away notes, and when each happens | [words/story.ts](words/story.ts) |
| Merge conflicts: who, which file, both lines, the reply | [words/conflicts.ts](words/conflicts.ts) |
| Products: names, taglines, feature lines, reviews | [words/products.ts](words/products.ts) |
| Workers | [words/workers.ts](words/workers.ts) |
| Upgrades | [words/upgrades.ts](words/upgrades.ts) |
| Managers | [words/managers.ts](words/managers.ts) |
| Round names, pitches and extra unlock lines | [words/rounds.ts](words/rounds.ts) |
| People's names and roles | [words/people.ts](words/people.ts) |
| Company name ideas, company titles, giant names | [words/company.ts](words/company.ts) |
| Computer and office names | [words/computers.ts](words/computers.ts) |
| The code in the editor | [words/editor.ts](words/editor.ts) |
| Bug names (screen readers only) | [words/bugs.ts](words/bugs.ts) |

### Numbers inside a line

Write a `{placeholder}` where a line says a number. The game fills it from the numbers, so the line stays true after a change.

| Line in | Placeholders |
| ------- | ------------ |
| Upgrade `blurb` | `{mult}`, or `{percent}` for tap share, bug rate, all code, all income and away |
| Conflict `promise` | `{seconds}`, `{code}`, `{income}`, `{tap}`, `{bounty}`, `{cashSeconds}`, `{codeSeconds}` |
| Product `jobText` | `{seconds}` for an invoice job |
| Manager `blurb` | `{percent}` of cash, `{taps}` each second |

Story text is plain. A pop-up that says "100 bugs" does not change when you change its trigger.

## Change the look

| I want to change | Open |
| ---------------- | ---- |
| Colours, fonts, corners and the case of each computer | [look/computers.css](look/computers.css) |
| Faces, and who stands for each job | [look/people.ts](look/people.ts) |

Drawings are code in `src/ui/art/` and `src/ui/office/`. Sounds are in `src/audio/`. The name of the installed app is in `index.html` and `public/manifest.webmanifest`.

## After a change

Run these from `games/merge-conflict/`.

| Command | It catches |
| ------- | ---------- |
| `npm run check` | A wrong name, such as `'seriesb'`, or a missing entry |
| `npm test` | A wrong number or order, such as a goal that nobody can meet |
| `npm run sim` | Nothing. It prints when robot players reach each round |
| `npm run sim -- --calibrate` | Nothing. It claims each round at its `targetMinute` and prints what the company had |

To retune a round: set its `targetMinute`, run `--calibrate`, and set each goal a little under the number that it prints. Then run `npm run sim`.

## Add a thing

**An upgrade, a conflict or a story beat.** Add it to its file in `progression/` and `words/` (a story beat is in `words/story.ts` only). Give it a new id.

**A worker, product, manager, bug, person or giant.**

1. Add its id to [ids.ts](ids.ts). The order there is the order on screen.
2. Run `npm run check`. It lists each file that still needs an entry.
3. Fill each one. A product also needs a drawing in `src/ui/art/products/` and a line in `ProductIcon.svelte`.

For example, add `'toaster'` to `PRODUCT_IDS`. The check names `progression/products.ts`, `words/products.ts` and `ProductIcon.svelte`.

**A funding round.** Add its id to `ROUND_IDS` before `'ipo'`, then follow the check. Add a colour block to `computers.css`. The office draws the room by the round number, so a new round gets the nearest room. Raise `SAVE_VERSION`.

**A new kind of rule.** Add its shape to [shapes.ts](shapes.ts), then follow the check.

| New kind of | Files that need it |
| ----------- | ------------------ |
| Product job | `src/game/jobs.ts`, `src/ui/windows/job-status.ts` |
| Upgrade effect | `src/game/upgrades.ts`, `src/catalog.ts` |
| Round goal | `src/game/funding.ts`, `words/screens.ts` |
| Story trigger | `src/game/story.ts` |
| Silly office change | Draw it in `src/ui/office/Office.svelte`. The check does not remind you |

## Saved games

New numbers and words reach a saved company at once. A new worker or product makes an old save start fresh. After you reorder rounds or rename an id, raise `SAVE_VERSION` in `src/game/company.ts`.
