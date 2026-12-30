---
name: See what is in a geode
description: "A geode lists what can be inside, and a mineral leads to its geode."
tags:
  - stardew-companion
persona: the player
depends-on: [goods-worth]
status: built
---

[Wiki](../../../README.md) / [Connected goods 0.6.0 stories](goods-stories.md) / See what is in a geode

# See what is in a geode

As the player, I want to see what can be in a geode and where a mineral comes from, so that I know which geodes to open.

## Requirements

1. The page of a geode lists what can be inside, the most gold first
2. A name in "Where to get it" is a link when the app has a page for it

## Acceptance criteria

1. GIVEN the page of Geode THEN it lists Alamite and Earth Crystal
2. GIVEN the page of Alamite WHEN the player taps Geode THEN the page of Geode opens

## Depends on

- [See what any good is worth](goods-worth.md)

## Architecture

- [Spec](../../../initiatives/stardew-companion/connected-goods/spec.md)
