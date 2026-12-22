---
name: Game project
description: "What a game project must give the arcade, whatever its engine, and what it owns by itself."
altitude: part
tags:
  - games
  - build
parent: ../README.md
---

[Wiki](../README.md) / Game project

# Game project

A game project is the code of one game. It can use any engine. The arcade asks it for only one thing: a folder of static files that runs in a browser.

## Why the contract is so small

You want to try many engines: Phaser, Excalibur, Three.js, plain web pages, and Godot. Godot is not an npm package at all. If the arcade asked for more than a folder of files, some engines could not join. A small contract lets each engine in.

## What a project owns

Each project is an npm workspace in `games/<folder>/`. It owns its engine, its dependencies, its tests and its build. It does not import code from the site or from a different game. When a project needs a helper, it keeps its own copy. The only exception is a shared package in `games/`, such as `games/cozy-kit` and `games/app-life` (see the [repo layout](repo-layout.md)).

## What a project must give

```json
{
  "name": "@arcade/td-phaser",
  "version": "1.2.0",
  "scripts": {
    "build": "vite build"
  },
  "arcade": {
    "engine": "phaser",
    "outDir": "dist",
    "installable": true,
    "updated": "2026-12-10"
  }
}
```

- `name` is unique. A [game entry](game-entry.md) uses it in its [build link](build-link.md) to the project.
- `scripts.build` makes the build. For Godot, this script calls the Godot export.
- `version` tells how ready the game is. Below 1.0.0 is a prototype; 1.0.0 and up is ready (see [game entry](game-entry.md)). Bump it with each release.
- `arcade.engine` names the engine, for the list of games.
- `arcade.outDir` is the folder that the build makes. The site [publishes](publishing-builds.md) this folder.
- `arcade.installable` is `true` when the build ships a web app manifest and a service worker, so the game installs to a home screen and works offline. Leave it out otherwise. The site does not look in the build to check it.
- `arcade.updated` is an ISO date. Set it when a release is worth calling out. The game shows "Updated" for 21 days after it. Leave it out for a small fix.

The build in `outDir` must follow three rules:

1. It has an `index.html` at its top.
2. It uses relative paths for its files. The site serves it from `/games/<slug>/play/`, and the project does not know the slug.
3. It has a link to `../`, which opens the landing page of the game. The player gets back to the arcade without the back button of the browser.

A game with sound or timers also stops them when it goes to the background. It uses `games/app-life`, as the [code rules](../standards/code-rules.md) tell.

## An example

"Ember Keep" lives in `games/td-phaser/`. It is a Phaser game with Vite. Its Vite config sets `base: "./"`, so that all paths are relative. Its pause menu has a link "Back to Ember Keep" to `../`.

## Further reading

- [Front door](front-door.md): what the site does with the build.
- [Repo layout](repo-layout.md): where the projects live next to the site.
