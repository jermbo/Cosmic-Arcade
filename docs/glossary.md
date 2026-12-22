---
name: Glossary
description: "The words of the arcade, and what each one means here."
altitude: overview
tags:
  - arcade
---

[Wiki](README.md) / Glossary

# Glossary

**Cabinet number**: the fixed number of a game, its place in the order the games were added (by `date`, oldest is 1, a tie sorts A to Z). See [game entry](architecture/game-entry.md).

**Category**: a word from the fixed list in code that tells what kind of play a game gives, such as Puzzle or Cozy. A game has one or more.

**Idea**: an entry with no build yet, so it has no version.

**Installable**: the game can be added to the home screen of a phone or the app list of a desktop, and works offline (a PWA). Its game project says so with `arcade.installable: true`.

**Mobile ready**: the game plays well on a phone: its `platforms` field includes `mobile`.

**New**: the badge of a game for 21 days after the `date` of its entry.

**Prototype**: a game whose build has a version below 1.0.0, pre-releases included.

**Ready**: a game whose version is 1.0.0 or higher.

**Updated**: the badge of a game for 21 days after the `arcade.updated` date of its game project. "New" wins when both are true.
