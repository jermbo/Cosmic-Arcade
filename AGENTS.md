## Development

npm packages run in Docker only, never on the owner's computer. This protects it from bad packages.

- Do not run `npm install`, `npm ci`, `npm run`, `npx`, `astro` or `vite` outside the container. This holds for the site and for every game, also when a README shows the command with no prefix.
- If Docker is not running, ask the owner to start it. Do not use Node on the computer instead.

| To do this | Run |
| ---------- | --- |
| Start the site at `http://localhost:4000` | `docker compose up --build -d` |
| Start one game alone, at the same address | `GAME=<package name> docker compose up --build -d` |
| Read the log | `docker compose logs --tail 50` |
| Check the types of the site | `docker compose exec -T arcade npm run check` |
| Test the site | `docker compose exec -T arcade npm test` |
| Run a script of a game | `docker compose exec -T arcade npm run <script> -w <package name>` |
| Add a package (ask the owner first) | `docker compose run --rm add <package> -w <package name>` |

- A save in `src/`, `games/`, `public/` or `scripts/` goes into the container by itself, and the page reloads. After a change to any other file, run `docker compose up --build -d` again.
- The container cannot change files in the repo. When a script makes files, copy them out: `docker compose cp arcade:/arcade/<path> <path>`.
- The owner may be using port 4000. Look first with `docker compose ps`. To run your own next to it, use a different port and name, and stop it when you are done:

```bash
ARCADE_PORT=4001 GAME=kerplunk docker compose -p agent up --build -d
docker compose -p agent down
```

More is in `docs/running-the-arcade.md`.

## Project docs

The wiki is in `docs/`. Read `docs/standards/project.md` (the project facts) before you write a page. Initiatives, specs and stories are grouped by project: `docs/initiatives/<project>/<slug>/` and `docs/features/<project>/v<version>/`. `<project>` is the slug of the game entry in `src/content/games/` (for example `kerplunk`), or `arcade` for the site.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
