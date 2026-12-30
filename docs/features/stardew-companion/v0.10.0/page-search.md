---
name: Search on every page
description: "The player types a few letters, and the open page shows only what fits."
tags:
  - stardew-companion
persona: the player
status: built
---

[Wiki](../../../README.md) / [Stardew Companion](../README.md) / Search on every page

# Search on every page

As the player, I want to search on the page that I am on, so that I do not have to scroll or go to another tab.

## Requirements

1. Each list page has a search field that says what it finds
2. The words fit at the start of any word of a name
3. Sections that are closed open while they have a result
4. A button at the end looks the same words up in the whole app
5. The field is empty when a page opens again. "Back" keeps the words
6. Look up stays the search for everything

## Acceptance criteria

1. GIVEN Gifts in spring WHEN the player types "pizza" THEN Shane is there with Pizza
2. GIVEN Fish in the morning WHEN the player types a fish that bites at night THEN it is there with its hours
3. GIVEN any list page WHEN nothing fits THEN the page says so and offers to look everywhere

## Architecture

- [The search on each page, on the feature page](../README.md#the-search-on-each-page)
