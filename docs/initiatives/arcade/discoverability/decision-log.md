---
name: Discoverability decisions
description: "The decision log of discoverability: how a visitor finds the installable games, and how the list of games sorts and filters."
altitude: initiative
tags:
  - arcade
  - pwa
---

[Wiki](../../../README.md) / [Discoverability](README.md) / Decisions

# Decision log: discoverability

Today a visitor cannot see which games install to the home screen of a phone, and the list of games has one fixed order. This page records each decision about the marks, the sort and the filters, and the reason for it.

## The state of today

### The list of games

| Fact | Value | Where |
| --- | --- | --- |
| Pages that list games | The home page (a row of strips) and `/games/` (a list of cards) | `src/pages/index.astro`, `src/pages/games/index.astro` |
| Order | A to Z by title, in both places. No other order. | `loadGameCatalog` in `src/games/catalog.ts` |
| Number on a card | The place of the game in the A-to-Z order. The game page shows it too. | `catalog.ts`, `GameListItem.astro`, `games/[slug].astro` |
| Sort or filter controls | None | |
| Search | None | |
| Meta on a card | Number, status, kind, engine | `GameListItem.astro` |
| Facts on a game page | Kind, status, engine, platforms, inputs | `games/[slug].astro` |
| The `date` field | In every entry, "for catalog sort order", but no page sorts by it | `content.config.ts`, `game-entry.md` |
| The `tags` field | In every entry, free text. No page shows it. | `content.config.ts` |

### The games, as of 2026-12-14

15 entries: 14 video games and 1 tabletop game (Today's Specials).

| Fact | Count | Games |
| --- | --- | --- |
| Tag `pwa` | 10 | Bobble, Flippity, Hueway, Idle Orbit, Kerplunk, Merge Conflict, Mozzi, Solitary, Today's Specials, Wordkin |
| Build ships `manifest.webmanifest` and `sw.js` | The same 10 | `games/<folder>/dist/` |
| Platforms `desktop` only | 1 | Exit 0 |
| Platforms `desktop, mobile` | 14 | All others |
| Status `playable` | 9 | |
| Status `prototype` | 6 | Crystal Siege, Exit 0, Nulldrift, Planet Hop, Solitary, Wordkin |
| Status `idea` or `released` | 0 | |
| Tag `daily` | 3 | Hueway, Mozzi, Wordkin |

### Versions

Each game project has a `version` in its `package.json`. The site already reads that file (`scripts/game-projects.js`), but not the version.

| Version | Games (entry title, status) |
| --- | --- |
| 2.x | Kerplunk 2.1.1 (playable), Mozzi 2.0.0 (playable) |
| 1.0.0 | Bobble, Flippity, Hueway, Merge Conflict, Today's Specials (all playable); Wordkin (**prototype**) |
| 0.9.0-beta | Idle Orbit (**playable**) |
| 0.1.0 | Crash Report (**playable**); Exit 0, Planet Hop, Solitary (prototype) |
| 0.0.0 | Nulldrift, Crystal Siege (prototype) |

- In 3 games the hand-set `status` disagrees with the rule "below 1.0.0 is a prototype": Wordkin, Idle Orbit, Crash Report.
- Kerplunk keeps its version in its code too (`src/js/app/version.js`, `src/sw.js`), and it matches `package.json`. For the other games, nothing shows that `package.json` is kept up to date.

### Tags and other facts

- The `pwa` tag is kept by hand. Nothing checks it against the build. Today it matches.
- `mobile` in `platforms` does not tell the installable games apart: 14 of 15 games have it.
- The tags mix genre (`puzzle`, `idle`), form (`3d`, `first-person`), mode (`daily`, `two-player`) and tech (`pwa`). `puzzle` has 5 games; most other tags have 1 or 2.
- The intro on the home page says "Most games work offline too" and "If you like one, add it to your home screen". No page says which games or how.
- The [front door](../../../architecture/front-door.md) rule: the site does not look inside the build folder of a game.

## Decisions

### Marks

1. **Two separate marks: installable and mobile ready.** A game can be one, both or neither. The reason: the owner expects the two sets to split as new ideas come in. A game can play well on a phone without being installable, like Crash Report today, and a later game could install but play better with a keyboard. Options that were rejected: only an installable mark, because it hides a game that plays well on a phone but does not install; only a mobile ready mark, because it hides the offline and home screen promise.
   - a. Installable is not a phone mark. A PWA installs on a desktop too.
   - b. **The game project says it is installable, with `arcade.installable: true` in its `package.json`.** The site reads it with `arcade.engine` and `version`. The 10 games with the `pwa` tag today get the flag. The reason: the game ships the manifest and the service worker, so the game says so. Options that were rejected: a field `installable` in the game entry, because the entry does not know what the build ships; the site looks in the build for `manifest.webmanifest`, because the [front door](../../../architecture/front-door.md) rule is that the site does not look inside a build. This changes the [build link](../../../architecture/build-link.md) and [game project](../../../architecture/game-project.md) pages: the `arcade` block gets `installable`.
2. **A game is mobile ready when its `platforms` field includes `mobile`.** The owner checks the 14 entries that have `mobile` today, and removes it where the game does not play well on a phone. The reason: one source for the fact, and the game page already shows it. Options that were rejected: a new field next to `platforms`, because two fields can disagree; a level in `platforms` (desktop only, works on phone, made for phone), because it is more detail than the mark needs.

### Readiness

3. **The version decides if a game is ready.** The site reads `version` from the `package.json` of the game project. Below 1.0.0 is a prototype. 1.0.0 and up is ready. The card and the game page show the version. The reason: one source of the fact. The hand-set `status` already drifted in 3 games. Options that were rejected: keep `status` by hand and show the version next to it, because the two disagree; show the version with no label, because a visitor does not know what 0.1.0 means.
   - a. A pre-release, such as `0.9.0-beta`, is below 1.0.0, so it is a prototype.
   - b. An entry with no build has no version. It is an idea. `status` stays only for this case.
   - c. With today's versions, Wordkin becomes ready, and Idle Orbit and Crash Report become prototypes.
   - d. The owner bumps `version` in `package.json` with each release of a game.
   - e. This changes the [game entry](../../../architecture/game-entry.md) page: the `status` field, and where readiness comes from.

### Categories

4. **Categories come from a fixed list in code.** Each entry gives one or more in a new field `categories`. The schema rejects a name that is not on the list. The field `tags` is removed. The reason: a filter needs a small, clean list, and most games fit more than one category. Options that were rejected: rename `tags` and keep free text, because near-duplicates (`card`, `cards`) become two filters; keep `tags` as hidden notes next to the list, because nothing reads them.
   - a. The `pwa` tag goes away. The installable mark comes from the game project (decision 1b).
   - b. This changes the [game entry](../../../architecture/game-entry.md) page: `tags` becomes `categories`.
5. **The starter list has 15 categories, and each game has the categories below.** The list: Puzzle, Cozy, Classic, Strategy, Idle, Incremental, Resource Management, Action, Driving, Adventure, Creepy, Cards, Daily, TTRPG, GM-less. The reason: the owner's own words for the games. "Cozy" marks the games that use the cozy kit. A category with one game is fine, because more games will join it. An option that was rejected: a list of 9 with at least 2 games in each, because it left out words the owner wants (Driving, Creepy, TTRPG).

   | Game | Categories |
   | --- | --- |
   | Bobble | Cozy, Classic, Strategy |
   | Crash Report | Action, Driving |
   | Crystal Siege | Strategy, Action |
   | Exit 0 | Adventure, Creepy |
   | Flippity | Cozy, Classic, Strategy |
   | Hueway | Cozy, Puzzle, Daily |
   | Idle Orbit | Idle, Incremental, Resource Management |
   | Kerplunk | Cozy, Puzzle |
   | Merge Conflict | Idle, Incremental |
   | Mozzi | Cozy, Puzzle, Daily |
   | Nulldrift | Strategy, Cards |
   | Planet Hop | Action, Adventure |
   | Solitary | Classic, Cards |
   | Today's Specials | Cozy, TTRPG, GM-less |
   | Wordkin | Cozy, Puzzle, Daily |

   - a. TTRPG is not the same as the kind `tabletop`. A later tabletop board game has the kind `tabletop` and no TTRPG category.
   - b. **"GM-less" is spelled with a hyphen.** It reads as one word in a chip.

### Filters

6. **The list of games at `/games/` has three toggles (Ready, Mobile ready, Installable) and a row of category chips. One category at a time. All filters combine with AND.** Example: Installable and Puzzle show Hueway, Kerplunk, Mozzi and Wordkin. The reason: one category at a time keeps the row simple on a 375px screen, and the result is easy to predict. The owner revisits this if visitors ask for more. Options that were rejected: several categories with OR, and several categories with AND, because both are harder to read on a phone, and AND soon gives an empty list.
   - a. **The filters live in the URL query**, such as `/games/?category=puzzle&installable`. A link to a filtered list can be shared, and the back button keeps it. With no script, the page shows the whole list.
   - b. **An empty result shows one line and a button that clears the filters.** Example: Ready and Creepy (Exit 0 is 0.1.0).
   - c. **Each category chip shows its count of games, for the other filters that are on.** A visitor sees before a tap that a chip gives few games.

### Sort

7. **The list has three sorts: A to Z, Newest and Most ready. A to Z is the default.** Newest sorts by the `date` field, newest first. Most ready sorts by version, highest first, then A to Z. The reason: the owner lets the visitor choose the order, and revisits the default after feedback. Options that were rejected: Most ready as the default, and Newest as the default.
   - a. A tie in Newest (several games share 2026-11-27) sorts A to Z.
8. **Each game has a fixed cabinet number: its place in the order the games were added.** The order is by `date`, oldest first, so the oldest game is 1. A tie sorts A to Z. The card and the game page show it. The site computes it; the entry has no field for it. The reason: the number keeps its meaning through each sort and filter, a new game takes the next number, and it fits the feel of an arcade. Options that were rejected: remove the number, because the owner likes it; keep the place in A to Z, because each sort, filter and new game changes it.
   - a. A new entry with a date older than the newest game moves the numbers after it. The owner gives a new game today's date to prevent this.
   - b. With today's dates, Idle Orbit (2026-11-09) is cabinet 1.
   - c. This changes the `number` in `src/games/catalog.ts`, and the meta line of the card and the game page.

### Where the marks show

9. **The version, the marks and the categories show in three places: the card at `/games/`, the game page, and the strips on the home page.** The reason: a visitor meets a game in each of them, and the owner wants the readiness and the platform stated everywhere. Options that were rejected: the card and the game page only; the game page only, with the filters to find the rest.
   - a. The card: the version, or "Prototype" below 1.0.0; a Mobile ready badge; an Installable badge; the categories.
   - b. The game page: the facts panel gets Version, Categories and Installable. An installable game also gets a short note next to Play that it can go on the home screen.
   - c. The home strip: the version and the two badges. No categories, because the strip has no room.
   - d. The persona test: on a 375px screen, the badges wrap under the meta line, and the game page still states platforms and inputs.

### Extras

10. **A help page "Install a game" gives the steps for iPhone, Android and desktop.** The installable note on each game page and the intro on the home page link to it. The reason: the home page already says "add it to your home screen", and on an iPhone that step is hidden in the Share menu.
    - a. **The help page lives at `/install/`.**
11. **A "New" badge and an "Updated" badge.** A game gets "New" for 21 days after its `date`. A game gets "Updated" for 21 days after its last update. "New" wins when both are true, because a new game is often still in active work. The reason: a visitor who comes back sees what changed without a sort. The owner revisits games over the year and wants that to show. An option that was rejected: "New" only, because it hides the work on older games.
    - a. **The update date is `arcade.updated` in the `package.json` of the game project, next to `version`.** The owner sets it when a release is worth calling out. With no `arcade.updated`, the game gets no "Updated" badge. The reason: the owner already bumps `version` in that file, and a small fix need not show the badge. Options that were rejected: a field `updated` in the game entry, because it lives apart from the version it describes; the date of the last git commit to the folder, because each small commit counts, and a CI build often has a shallow history.
    - b. **The badges are set in the browser with a small script.** The site is static, so a build date would freeze the 21 days at the last deploy. With no script, no badge shows.
    - c. **"New" and "Updated" show in the same three places as the other badges: the card at `/games/`, the head of the game page, and the home strip.** The reason: a visitor who comes back sees the home page first. Options that were rejected: the card and the game page only; the card only.
12. **A "Surprise me" button opens the page of a random game.**
    - a. **It sits next to the sort on `/games/`, and next to "All games" on the home page.** On `/games/` it picks from the games that the filters show. On the home page it picks from all games. It never picks the page the visitor is on.
    - b. **It works in the browser with a small script.** With no script, it is hidden.

## Choices that are not confirmed

The owner confirmed the first seven choices on 2026-12-14. Each one is now a detail of a decision above.

1. **In the sort Most ready, an idea (no build, so no version) goes to the end.** It has less than any version.
