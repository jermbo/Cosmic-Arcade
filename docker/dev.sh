#!/bin/sh
# Runs in the container. With GAME set, it starts the dev server of that game alone.
# With no GAME, it starts the site, and publishes the games next to it for the Play links.

# First bring the code up to date, then copy each save for as long as the container runs.
node docker/sync.js
node docker/sync.js --watch &

if [ -n "$GAME" ]; then
	exec npm run dev -w "$GAME" -- --host 0.0.0.0 --port 4000 --strictPort
fi

npm run publish-games &
exec npx astro dev --host 0.0.0.0 --port 4000
