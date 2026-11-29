---
name: Site voice and logo
description: "The arcade site speaks in the owner's voice, and has a logo made of the home page strips."
altitude: initiative
tags:
  - arcade
---

[Wiki](../../../README.md) / Site voice and logo

# Site voice and logo

The words on the site sounded generic, like text that an AI wrote. This initiative puts the text in the voice of the owner, one page at a time, and gives the arcade a logo. The [decision log](decision-log.md) records each choice and the reason for it.

## Goals

1. **The owner's voice.** Casual and a little dry. First person. No groups of three, no filler.
2. **A logo, not a slogan.** The home headline is the name, "Cosmic Arcade", shown as a logo.
3. **One mark at every size.** The same mark works as the home headline, the header wordmark and the favicon.

## What changed

- Home: the owner's text, and the name as the headline.
- All games, game pages, How I use AI: plainer text. The "How it was built" box shows only when a game has its own `built` notes.
- Fonts come from `@fontsource`, with a fallback sized to Sora, so the text does not jump on load.
- Logo: `src/components/Logo.astro`, the header mark, and `public/favicon.svg`.

## Still to do

- How I use AI: real examples from the games, in the owner's voice.
- All games and game pages: a pass in the owner's voice.
- An About page with the longer story.
