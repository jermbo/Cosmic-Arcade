# Stardew Companion

A phone app to use next to Stardew Valley 1.6: who loves which gift, birthdays, bundles and where to get every item. Svelte 5, TypeScript, plain CSS. No backend. It works offline after the first visit.

## Run it

Everything runs in Docker, from the root of the repo.

| To do this | Run |
| ---------- | --- |
| Start it at `http://localhost:4000` | `GAME=stardew-companion docker compose up --build -d` |
| Check the game data | `docker compose exec -T arcade npm run validate -w stardew-companion` |
| Test the rules | `docker compose exec -T arcade npm test -w stardew-companion` |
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
| `src/sound/` | The instruments, the notes of each sound and the player. No sound files. |
| `src/motion/` | The moves between screens (View Transitions API) and the check-off party. |
| `scripts/` | The data scripts, the checks and the icon maker. |

## Update the game data

The data comes from the [Stardew Valley Wiki](https://stardewvalleywiki.com). The script reads all the pages it needs through the wiki's API, slowly, and takes about two minutes.

1. `docker compose exec -T arcade npm run data -w stardew-companion`
2. `docker compose cp arcade:/arcade/games/stardew-companion/src/data/. games/stardew-companion/src/data/`
3. `docker compose cp arcade:/arcade/games/stardew-companion/DATA_GAPS.md games/stardew-companion/DATA_GAPS.md`
4. Read `DATA_GAPS.md`. It lists what the wiki does not say. Those values are `null`; nothing is guessed.
5. Look at the changes with `git diff` before you commit.

## The save

One key in localStorage, `stardew-companion`, with a `schemaVersion`. It holds farms and settings, and only the IDs of items. When the shape changes, raise `SCHEMA_VERSION` in `src/core/save.ts` and add a step to `migrate`.

## Pictures

Each item has a line in `src/art/item-looks.ts`, such as `Pumpkin = pumpkin orange leaf`: a drawing from `src/art/shapes/` and its colors. Items without a line follow the rules in `src/art/item-rules.ts`. The faces are in `src/art/faces.ts`. A test checks that every item has a picture.

To use an image file in place of a drawing, put it in `src/art/own/items/` or `src/art/own/villagers/`, named after the ID, such as `pumpkin.png`. Use only pictures you made or may share: the arcade is public.

## Sounds

`src/sound/score.ts` has the notes of each sound, and `src/sound/instruments.ts` has the instruments. Every link and button gets a tap sound by itself. Put `data-sound="back"` on an element for another sound, or `data-sound="none"` for silence.

## Icons

Change the pixels in `src/art/icons.ts`. For the app icons, run the script and copy the files out:

1. `docker compose exec -T arcade npm run icons -w stardew-companion`
2. `docker compose cp arcade:/arcade/games/stardew-companion/public/. games/stardew-companion/public/`

## Credit

A fan-made helper. Stardew Valley is made by ConcernedApe, who has nothing to do with this app. The wiki's text is shared under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/), and so is the data in `src/data/`.
