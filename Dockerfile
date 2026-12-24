# The arcade for development: the dev server on port 4000, with live reload.
# Start it with `docker compose up --build --watch`. See docs/running-the-arcade.md.

# Only the package files, so a change in the code does not install the packages again.
FROM node:26-slim AS manifests
WORKDIR /all
COPY . .
RUN mkdir /manifests && cp --parents .npmrc package.json package-lock.json games/*/package.json /manifests

FROM node:26-slim
# The packages and the games run as a normal user, not as root.
RUN mkdir /arcade && chown node:node /arcade
USER node
WORKDIR /arcade
COPY --from=manifests --chown=node:node /manifests ./
RUN --mount=type=cache,target=/tmp/npm-cache,uid=1000,gid=1000 npm ci --cache /tmp/npm-cache
COPY --chown=node:node . .
# There is no browser in the container to open.
ENV BROWSER=none
EXPOSE 4000
CMD ["sh", "docker/dev.sh"]
