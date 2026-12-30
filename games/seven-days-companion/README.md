# Seven Days Companion

A base planner to use next to 7 Days to Die: build a base in 3D from parts, see if it stands, see where zombies walk, then build it step by step. For a phone and a computer. Svelte 5, TypeScript, Three.js, plain CSS. No backend. It works offline after the first visit.

The plan, the controls, the open questions and the decisions are in `docs/initiatives/seven-days-companion/v1/`.

## Run it

Everything runs in Docker, from the root of the repo.

| To do this | Run |
| ---------- | --- |
| Start it at `http://localhost:4000` | `GAME=seven-days-companion docker compose up --build -d` |
| Test the engine | `docker compose exec -T arcade npm test -w seven-days-companion` |
| Check the types | `docker compose exec -T arcade npm run check -w seven-days-companion` |

`npm run build` runs both checks first. The tests try a part of the possible ideas. `EVERY=1` in front of the test command tries all of them, which takes more than a minute.

## Where things are

| Folder | What is in it |
| ------ | ------------- |
| `src/config/blocks.ts` | All game numbers: materials, shapes, fittings, and what is not confirmed. Change them here. |
| `src/engine/` | The rules: stability, supports, plates, cost, build guide, routes, paths, spots, horde, growth, samples, ideas and the save. No screen code. |
| `src/engine/build/` | How a part makes its blocks: boxes, painted lines, roofs, legs, hallways, fighting spots, connections, pillars, and the change to the base. |
| `src/worker/` | Runs the heavy parts of the engine, so the screen never freezes. |
| `src/state/` | The saved bases, and the answers of the engine. |
| `src/state/build/` | What the player builds now: the hand, the live part, its handles, the selection and the suggestions. |
| `src/map/` | The 2D plan: colors, symbols, drawing, fingers and mouse. |
| `src/scene/` | The 3D view: block shapes, ground, routes and the small pictures. `camera-rig.ts` moves the camera, and `camera-input.ts` listens to the mouse and the fingers. `walker.ts` is the player on foot, with the rules of `src/engine/body.ts` and the numbers of `src/config/body.ts`. |
| `src/ui/` | The screens (`screens`), the bars (`shell`), the panels (`panels`), shared parts (`parts`), and all of Build (`build`). |
| `references/` | The first prototype. |

## The grid

A plot is 27, 41, 53 or 67 blocks wide and 40 layers high. The lowest 8 layers are under the ground. `y = 0` is the back and `z` goes up. Each cell is one 32-bit number, described in `src/engine/cell.ts`.

The samples and the ideas are made on the smaller plots of before version 0.4.0, and get their extra room at the end. A saved base of before grows in the same way.

## The save

localStorage has one key for the settings, `seven-days-companion`, and one for each horde day of each base. The days of one base share a `line` id. Next to its blocks, a base keeps its parts, so a room or a ramp can still change after a reload. What does not fit the current shape is dropped, not changed.

## The samples

The sample bases are code. Eight show one stage of the game, in `src/engine/samples.ts`. Five grow over five hordes, with one file each in `src/engine/journeys/`. `tests/samples.test.ts` checks that each day stands and that zombies can get to you. `SHOW=1` in front of the test command prints the route and what each spot sees.

## Icons

Change the picture in `scripts/make-icons.ts`, then run the script and copy the files out:

1. `docker compose exec -T arcade npm run icons -w seven-days-companion`
2. `docker compose cp arcade:/arcade/games/seven-days-companion/public/. games/seven-days-companion/public/`

## Credit

A fan-made helper. 7 Days to Die is made by The Fun Pimps, who have nothing to do with this app. There is no art from the game in it.
