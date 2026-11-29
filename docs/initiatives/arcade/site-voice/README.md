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
- Gus, the night janitor: the page transition. `src/components/Gus.astro` and `src/scripts/gus.ts`.
- Voice: `docs/standards/voice.md` describes how the site sounds. Every page and game entry was swept against it.
- How I use AI: rewritten in the owner's voice, with real examples from building the site.

## Still to do

- The owner reads the swept pages and comments. Tweaks go back into the voice doc.
- An About page with the longer story.
- "How it was built" notes for each game, in the owner's words.
