# Stardew Companion

A phone app to use next to Stardew Valley 1.6: what to buy, which fish bite, who gets which gift, what animals give, what a building takes, and where to get every item. Svelte 5, TypeScript, plain CSS. No backend. It works offline after the first visit.

## Run it

Everything runs in Docker, from the root of the repo.

| To do this | Run |
| ---------- | --- |
| Start it at `http://localhost:4000` | `GAME=stardew-companion docker compose up --build -d` |
| Check the game data | `docker compose exec -T arcade npm run validate -w stardew-companion` |
| Test the rules, the save and the screens | `docker compose exec -T arcade npm test -w stardew-companion` |
| Check the types | `docker compose exec -T arcade npm run check -w stardew-companion` |

`npm run build` runs all of these checks first, so bad data stops the build.

## Where things are

| Folder | What is in it |
| ------ | ------------- |
| `src/data/` | The game data as JSON. A script writes it, so do not change it by hand. |
| `src/core/` | The rules: farms, bundles, search and the save. No screen code. |
| `src/state/` | The open farm, the theme, the address and app updates. |
| `src/ui/` | The screens (`screens`), the bars (`shell`) and shared parts (`parts`). |
| `src/art/` | The pixel art: icons, item pictures and villager faces. All of it is drawn in code. |
| `src/art/own/` | Your own image files. See below. |
| `src/sound/` | Materials, instruments, songs and the cues that use them. No sound files. |
| `src/motion/` | The moves between screens (View Transitions API), the check-offs and the weather. |
| `scripts/` | The data scripts, the checks and the icon maker. |

## Add a screen

Add one line to `src/ui/screens.ts`: the name in the address, the screen, what it needs (nothing, an ID or a farm), and the words in its search field when it has one. Then add it to the list in `scripts/test-screens.ts`, which draws every screen with no browser. A tab goes in `TABS` in `src/state/route.svelte.ts` and gets its icon in `src/ui/shell/TabBar.svelte`.

## Update the game data

The data comes from the [Stardew Valley Wiki](https://stardewvalleywiki.com). The script reads all the pages it needs through the wiki's API, slowly, and takes about two minutes.

1. `docker compose exec -T arcade npm run data -w stardew-companion`
2. `docker compose cp arcade:/arcade/games/stardew-companion/src/data/. games/stardew-companion/src/data/`
3. `docker compose cp arcade:/arcade/games/stardew-companion/DATA_GAPS.md games/stardew-companion/DATA_GAPS.md`
4. Read `DATA_GAPS.md`. It lists what the wiki does not say. Those values are `null`; nothing is guessed.
5. Look at the changes with `git diff` before you commit.

The numbers of a crop (growing time, harvest, seed price) are read in `scripts/wiki/crops.ts`. What a machine makes from an item, and at what price, is read in `scripts/wiki/goods.ts`. The farm animals are in `scripts/wiki/animals.ts`, the buildings and the groups of the recipes in `scripts/wiki/buildings.ts`, the skills that raise a price in `scripts/wiki/bonuses.ts`, and the growth stages and Speed-Gro in `scripts/wiki/speed-gro.ts`.

## The save

One key in localStorage, `stardew-companion`, with a `schemaVersion`. It holds farms, their planting plans (with the skills of the player) and settings, and only the IDs of items. When the shape changes, raise `SCHEMA_VERSION` in `src/core/save.ts` and add a step to `migrate`.

## Pictures

Each item has a line in `src/art/item-looks.ts`, such as `Pumpkin = pumpkin orange leaf`: a drawing from `src/art/shapes/` and its colors. Items without a line follow the rules in `src/art/item-rules.ts`. The faces are in `src/art/faces.ts`. A test checks that every item has a picture.

To use an image file in place of a drawing, put it in `src/art/own/items/` or `src/art/own/villagers/`, named after the ID, such as `pumpkin.png`. Use only pictures you made or may share: the arcade is public.

## Sounds

Everything is a real thing, and you hear what you see.

| File | What to change there |
| ---- | -------------------- |
| `cues.ts` | What plays for each action, how loud and when |
| `materials.ts` | How wood, paper, water, stone and the rest are made |
| `item-materials.ts` | Which item is made of what |
| `songs.ts` | The scale of each season, the song of each room and the hello of each villager |
| `instruments.ts` | The three instruments |

Every link and button gets a tap sound by itself. Put `data-sound="none"` on a part that plays its own cue.

## The page of an item

`src/ui/screens/ItemScreen.svelte` puts the page of an item together from the sections in `src/ui/item/`. A seed opens the page of its crop: `pageItemOf` in `src/core/crops.ts` decides that, and the search uses it too.

A page starts with three steps when it knows them: `CropPath` (seed to harvest), `AnimalPath` (animal to product) or `MadePath` (ore to bar). All three use `PathPanel`. An animal has a page of its own, `AnimalScreen.svelte`, with its rules in `src/core/animals.ts` and its pictures in `src/art/animals.ts`.

`src/core/goods.ts` lists each way to sell a thing. A good is linked in the data and never by hand: `madeFromAny` takes anything of a group, such as Pickles from any vegetable, and `ingredients` or `oneOf` names the items. `src/core/skills.ts` has the nine skills, what each one raises and which ones do not go together. `src/core/speed-gro.ts` compares each Speed-Gro for a crop, and `src/core/growth-stages.ts` has the rule of the game for the days. `src/core/sources.ts` finds the names in "Where to get it" that have a page. Show a price through `priceWith`, so that the skills count everywhere.

## The questions

Each question has its rules, one screen and a place for its rows and words.

| Question | Rules | Screen | Rows and words |
| -------- | ----- | ------ | -------------- |
| What should I buy? | `src/core/buy.ts` | `BuyScreen.svelte` | `src/ui/buy/` |
| What can I catch? | `src/core/fish.ts` | `FishScreen.svelte` | `src/ui/fish/` |
| Who gets which gift? | `src/core/gifts.ts` | `GiftsScreen.svelte` | `src/ui/gifts/` |
| What do animals give? | `src/core/animals.ts` | `AnimalsScreen.svelte` | `src/ui/animal-text.ts` |
| What does it take? | `src/core/buildings.ts`, `src/core/crafting.ts` | `CraftScreen.svelte` | `src/ui/craft/` |

`GIFT_WAYS` in `gifts.ts` is the order of the work, from the least to the most. Move a word in that list to change which gift comes first.

A building needs two things that are not on the wiki in a form we can read: a drawing in `src/art/buildings.ts`, and a few words in `NOTES` in `src/ui/craft/recipe-text.ts`. A test fails when one is missing.

The app is a helper, not a copy of the game. Do not add a thing that the player has to keep up to date.

## The search of a page

A screen with a search label in `src/ui/screens.ts` gets the field. In the screen, `wordsOn('fish')` gives the words, and `hasWords(words, name)` in `src/core/words.ts` says if a name fits. Then:

1. Hide the question at the top while there are words, so the answer is in sight above the keyboard.
2. Give each `Fold` `isFound`, so a closed section opens.
3. End the page with `LookEverywhere`.

A new screen with a field also gets a line in the search test in `scripts/test-screens.ts`.

## Lists with no holes

Cards next to each other go in `grid cards`, and each row of cards is as high as its highest card. Rows in a panel use `RowList` with `isWide`: one column on a phone, two in a wide window.

## The season

A screen with `withSeason` in `src/ui/screens.ts` gets the season buttons above it (`SeasonBar.svelte`). The rules of the seasons are in `src/core/seasons.ts`. For the planting plan, `src/core/crops.ts` knows how a crop grows, and `src/core/plan.ts` adds up the gold.

Some things are only partly in season, such as "Fall, Winter with Rain Totem". `src/core/season-notes.ts` says what each of those texts means. After new wiki data, a test fails when a text is new or changed: read it and add its meaning.

## Sections that open and close

`src/ui/parts/Fold.svelte` is a `<details>`, and its look is `.fold` in `src/app.css`. The browser does the keys, the screen reader words and the move. A section stays the way you left it until the app closes.

## Moves

`src/motion/transitions.ts` makes the moves between pages and `moves.css` says how they look. Four rules:

1. The thing you tap becomes the thing you get. A row grows into its page, and "Back" turns the page into that row again. Mark the picture and the name with `data-part` on both sides, and they travel by themselves.
2. The page is full from the first frame. Nothing arrives empty.
3. Old and new words are never on top of each other.
4. Nothing slow runs during a move. Other work waits for `whenStill()`.

A new season moves only the page below the season buttons. That page is `.app__sheet`, and it scrolls by itself.

`particles.ts` gives each petal, leaf, flake and piece of paper its own numbers, and `particles.css` moves them. A check-off is in `check-moves.ts`. With "reduce motion" on, everything changes at once.

Sound and picture share two times: an item is in the air for 420 ms (`FLIGHT`, `--lands` and `ITEM_LANDS`), and a page lands after 250 ms (`PAGE_LANDS`).

## HTML and CSS before JavaScript

Use what the browser has: `<details>`, `popover`, `<progress>`, radio buttons, `light-dark()`, `:has()`, scroll snap. Something very new is fine when an older phone only misses the move, not the function.

## Icons

Change the pixels in `src/art/icons.ts`. For the app icons, run the script and copy the files out:

1. `docker compose exec -T arcade npm run icons -w stardew-companion`
2. `docker compose cp arcade:/arcade/games/stardew-companion/public/. games/stardew-companion/public/`

## Credit

A fan-made helper. Stardew Valley is made by ConcernedApe, who has nothing to do with this app. The wiki's text is shared under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/), and so is the data in `src/data/`.
