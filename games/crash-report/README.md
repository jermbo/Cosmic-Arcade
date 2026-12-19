# Crash Report

A 3D chain-reaction game. Launch one car into a busy junction, push your wreck in slow motion, blow it up again and again, and cause the biggest pile-up you can.

Built with Vite, TypeScript (strict), three.js and Rapier.

## Commands

Run each command in this folder.

| Command           | What it does                                                        |
| ----------------- | ------------------------------------------------------------------- |
| `npm run dev`     | Starts the game on port 4005.                                       |
| `npm run build`   | Checks the types and builds the game into `dist/`.                  |
| `npm run bot`     | Plays each junction with simple bots, with no browser. See below. |

## Where things are

| Part              | Files                                                          |
| ----------------- | -------------------------------------------------------------- |
| Tuning values     | `src/config.ts`. Every force, limit and time of the game.      |
| Tuning guide      | `TUNING.md`. What to change after a play test.                 |
| Junctions         | `src/levels/`. One data file for each junction.                |
| Rules of a run    | `src/sim/`. Physics, traffic, scoring. No drawing, no sound.   |
| Picture           | `src/render/`. Scene, models, particles, camera.               |
| Sound             | `src/audio.ts`. All sound is made in code.                     |
| Menus and HUD     | `index.html`, `src/style.css`, `src/ui.ts`.                    |
| Input             | `src/input.ts`. Keyboard, mouse, touch, gamepad.               |
| The loop          | `src/game.ts`.                                                 |

## Add a junction

1. Copy a file in `src/levels/` and change the data. `types.ts` tells what each field means.
2. Add it to the list in `src/levels/index.ts`.
3. Run `npm run bot` to see what scores are possible, then set the goals.

## Cars

`cars` in `src/config.ts` holds the cars, and `powers` holds what their powers do. The rules are in `src/sim/sim.ts`, and the models are in `src/render/models.ts`. To add a car, add it to `CarId` and `cars`, and give it a model. After a hop, `sim.player` is another vehicle, so never keep it in a variable between steps.

## Traffic

`src/sim/traffic.ts` rolls the vehicles, gaps and drivers of a junction from a seed. The junction file sets the style: the length of the `vehicles` list sets how busy a lane is, and its buses and tankers are the least that each roll has. **Retry** keeps the seed. **New traffic** picks another one.

After the first wreck, more vehicles drive in. Most drivers stop behind a wreck and make a queue. Some do not brake (`reckless` in `config.ts`). When that share is high, the junction wrecks itself and the player does not matter. Check the `idle` player of the bot after a change.

## Replays

The sim uses a fixed time step and gives the same run for the same traffic seed and the same inputs. So a replay is only the seed, the car and the list of inputs. A change to `config.ts` or to a junction makes its old replays invalid, and the game drops them.

## The bot

`npm run bot 60` plays each junction 60 times, each time with other traffic. Add a junction id to play only that one: `npm run bot 60 sleepy-tee`. Three players take turns: `idle` does nothing after the launch, `random` pushes one way, and `keen` goes for the nearest vehicle. The scores must go up in that order. Then `keen` plays the other cars. Their scores must stay close, so no car is the only good one. The bot warns when the same inputs give two different runs.
