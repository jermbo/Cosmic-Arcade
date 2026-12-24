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

You can run the arcade with Node, or with Docker and no Node on your computer. Both use port 4000 and reload the page when you save a file.

## With Node

You need Node 22.23.4 or higher. Install once, from the root:

```bash
npm ci
```

Then start the site at `http://localhost:4000`:

```bash
npm run dev
```

This builds all the games first, so the Play links work.

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Builds the games, then starts the site. |
| `npm run dev:site` | Starts the site at once, with the last published games. Use it for work on the site. |
| `npm run dev -w <package name>` | Starts one game alone, such as `npm run dev -w kerplunk`. |
| `npm run build` | Builds the games and the site into `dist/`. |
| `npm run preview` | Shows the site in `dist/`. |
| `npm run check` | Checks the types of the site. |
| `npm test` | Tests the rules of the site: readiness, badges and filters. |

The package name is the `name` in the `package.json` of the game. It is not always the folder: Crystal Siege is `tower-defense`.

## With Docker

```bash
docker compose up --build --watch
```

The site is then at `http://localhost:4000`. Save a file on your computer, and the page reloads. Stop it with `Ctrl+C`.

The site opens first, and the games build behind it. A Play link works when the log says "Published". To see a change in a game, run that game alone, by its package name:

```bash
GAME=kerplunk docker compose up --build --watch
```

The game is then at `http://localhost:4000`, and it reloads when you save.

- `--watch` does the live reload: Docker copies each saved file into the container. Without it, the container keeps the old files.
- When `package-lock.json` changes, Docker installs the packages again and restarts.
- Docker and `npm run dev` use the same port, so run one at a time.

The setup is in the [Dockerfile](../Dockerfile), [compose.yaml](../compose.yaml) and [docker/dev.sh](../docker/dev.sh).

## Add a game

1. Make the game in `games/<folder>/`. Its `package.json` needs a `name`, a `version`, a `build` script and an `arcade` block. See [game project](architecture/game-project.md).
2. Run `npm install` at the root, so npm finds the new game.
3. Make `src/content/games/<slug>/index.md`. Set `build` to the `name` from step 1. See [game entry](architecture/game-entry.md).
4. Run `npm run dev`, and open `/games/<slug>/`.

The slug is in the URL of the game, so choose it with care. It must not change after it is published.

## Add a package

Each package is code from a stranger that runs on your computer, and in the game of a player. So first ask whether a few lines of your own can do the job. Then add it to one game, by its package name:

```bash
npm install <package> -w kerplunk
```

The [.npmrc](../.npmrc) at the root sets three rules for the whole repo:

| Rule | Why |
| ---- | --- |
| `ignore-scripts` | A package cannot run code while it installs. Many attacks start there. |
| `min-release-age` | npm waits 7 days before it picks a new release. Most bad releases are found and removed sooner. |
| `save-exact` | A version changes only when you change it. |

- Commit `package-lock.json` with the change. It has a checksum for each package.
- On a new computer, use `npm ci`, not `npm install`. It installs exactly what the lockfile says.
- When a security fix is less than 7 days old and you need it now, read its release notes, then add `--min-release-age=0` to that one command.

Docker adds one more wall: a bad package in the container cannot read the files or the keys on your computer. It does not protect the player, because the package can still get into the build of a game.

## When something fails

| What you see | What to do |
| ------------ | ---------- |
| A Play link gives "not found" | The game has no published build. Run `npm run publish-games`. In Docker, wait for "Published" in the log. |
| A saved file does not show in Docker | Start it with `--watch`. |
| "port is already allocated" or "address already in use" | Something else uses port 4000, such as `npm run dev`. Stop it first. |
| "These games did not build" | The log of each broken game is above that line. The last published games stay in place. |
| "no game project has that name" | The `build` of the entry does not match a `name` in `games/*/package.json`. |

## Further reading

- [Repo layout](architecture/repo-layout.md): where each part lives.
- [Publishing builds](architecture/publishing-builds.md): how a game gets to its play URL.
