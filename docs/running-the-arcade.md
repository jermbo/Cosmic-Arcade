---
name: Running the arcade
description: "How to run the site and the games on your computer or in Docker, and how to add a game."
altitude: overview
tags:
  - arcade
  - setup
---

[Wiki](README.md) / Running the arcade

# Running the arcade

Run the arcade in Docker. The npm packages then stay in the container, away from the files and keys on your computer. You can also run it with Node, but then the packages run on your computer.

## With Docker

```bash
docker compose up --build -d
```

The site is then at `http://localhost:4000`. Save a file, and the page reloads. The games build behind the site, so a Play link works after about a minute.

To work on one game, run it alone, by its package name:

```bash
GAME=kerplunk docker compose up --build -d
```

The game takes the place of the site at `http://localhost:4000`, and it reloads when you save. To go back to the site, run the first command again.

To have the site and a game open at the same time, give the game its own port and name. Stop it with `docker compose -p kerplunk down`.

```bash
ARCADE_PORT=4001 GAME=kerplunk docker compose -p kerplunk up --build -d
```

The package name is the `name` in the `package.json` of the game. It is not always the folder: Crystal Siege is `tower-defense`.

| Command | What it does |
| ------- | ------------ |
| `docker compose logs -f` | Shows the log. `Ctrl+C` closes the log, not the site. |
| `docker compose down` | Stops the container. |
| `docker compose exec arcade npm test` | Tests the rules of the site: readiness, badges and filters. |
| `docker compose exec arcade npm run check` | Checks the types of the site. |
| `docker compose exec arcade npm run build -w <package name>` | Tests and builds one game. |
| `docker compose exec arcade npm run publish-games` | Builds the games again for the Play links. |

### How live reload works

The container can read `src/`, `games/`, `public/` and `scripts/`, but it cannot change them. [docker/sync.js](../docker/sync.js) copies each save from there into the container, and the dev server reloads the page. The container has its own `node_modules`, so the ones on your computer are not used.

- After a change to any other file, such as `astro.config.mjs` or `package-lock.json`, run `docker compose up --build -d` again.
- A script that makes files, such as `npm run icons`, makes them in the container. Copy them out: `docker compose cp arcade:/arcade/games/hueway/public/. games/hueway/public/`.

The rest of the setup is in the [Dockerfile](../Dockerfile), [compose.yaml](../compose.yaml) and [docker/dev.sh](../docker/dev.sh).

## With Node

You need Node 22.23.4 or higher. Install once with `npm ci`, from the root. Docker uses the same port, so stop it first with `docker compose down`.

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Builds the games, then starts the site at `http://localhost:4000`. |
| `npm run dev:site` | Starts the site at once, with the last published games. |
| `npm run dev -w <package name>` | Starts one game alone, on its own port. |
| `npm run build` | Builds the games and the site into `dist/`. |
| `npm run preview` | Shows the site in `dist/`. |

## Add a game

1. Make the game in `games/<folder>/`. Its `package.json` needs a `name`, a `version`, a `build` script and an `arcade` block. See [game project](architecture/game-project.md).
2. Run `docker compose run --rm add`, so the lockfile knows the new game.
3. Make `src/content/games/<slug>/index.md`. Set `build` to the `name` from step 1. See [game entry](architecture/game-entry.md).
4. Run `docker compose up --build -d`, and open `/games/<slug>/`.

The slug is in the URL of the game, so choose it with care. It must not change after it is published.

## Add a package

Each package is code from a stranger, and it can end up in the game of a player. So first ask whether a few lines of your own can do the job. Then add it to one game, by its package name:

```bash
docker compose run --rm add <package> -w kerplunk
```

This changes `package.json` and `package-lock.json` only. It does not put the package on your computer. Then run `docker compose up --build -d`, which installs it in the container. For a tool that is not part of the game, add `-D`.

The [.npmrc](../.npmrc) at the root sets three rules for the whole repo:

| Rule | Why |
| ---- | --- |
| `ignore-scripts` | A package cannot run code while it installs. Many attacks start there. |
| `min-release-age` | npm waits 7 days before it picks a new release. Most bad releases are found and removed sooner. |
| `save-exact` | A version changes only when you change it. |

- Commit `package-lock.json` with the change. It has a checksum for each package.
- Without Docker, install with `npm ci`, not `npm install`. It installs exactly what the lockfile says.
- When a security fix is less than 7 days old and you need it now, read its release notes, then add `--min-release-age=0` to that one command.

A bad package in the container can read the code of the arcade, but not the other files or the keys on your computer, and it cannot change your files. Docker does not protect the player, because the package can still get into the build of a game.

## When something fails

| What you see | What to do |
| ------------ | ---------- |
| A Play link gives "not found" | The game has no published build. In Docker, wait for "Published" in the log. With Node, run `npm run publish-games`. |
| A saved file does not show in Docker | Look for `[sync]` in the log. If the file is not in `src/`, `games/`, `public/` or `scripts/`, run `docker compose up --build -d` again. |
| "port is already allocated" or "address already in use" | Something else uses port 4000, such as `npm run dev`. Stop it first, or put `ARCADE_PORT=4001` before the command. |
| "These games did not build" | The log of each broken game is above that line. The last published games stay in place. |
| "no game project has that name" | The `build` of the entry does not match a `name` in `games/*/package.json`. |

## Further reading

- [Repo layout](architecture/repo-layout.md): where each part lives.
- [Publishing builds](architecture/publishing-builds.md): how a game gets to its play URL.
