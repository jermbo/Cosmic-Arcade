---
name: Moonstone v1 decisions
description: "The decision log of Moonstone v1: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - moonstone
parent: README.md
---

[Wiki](../../../README.md) / [Moonstone v1](README.md) / Decisions

# Moonstone v1 decisions

## D1. The pieces are carved stones

**Date:** 2026-12-21

**Question:** Which look makes Moonstone cozy but not childish?

**Options:** The first draft had round clay charms with faces, a rocket and a UFO, and a sleepy moon. A prototype on the real board showed three other looks, each on a dark and a light theme:

- A, carved stones: seven polished stones, each with its own cut, color and gold sign.
- B, glass planets: seven small planets under glass.
- C, star map: signs drawn in ink and gold, like an old map of the sky.

**Choice:** A, the carved stones.

**Reason:** The stones have the clearest shapes, which helps players who do not see color well. The owner found the glass planets nice to look at, but their patterns and colors were too hard to tell apart.

## D2. The game is a place: the Moon temple

**Date:** 2026-12-21

**Question:** The sound sets and motion sets were good one by one, but none felt like stones. What is wrong, and what fits?

**Options:** The sets played every match as a tune on an instrument, so the stones looked heavy but sounded like a piano. Three places were offered, each with its own sound, background, motion and look: a Moon temple, a jeweler's bench, and a crystal cave.

**Choice:** Try the Moon temple first. Everything the player touches sounds and moves like stone. Only the moon and the moonstone play notes. A hum and wind take the place of music.

**Reason:** The owner found it the most promising. It fits the gold signs and the moon in its stone ring. The place is not locked yet: the owner tries it in the lab first.

## D3. The Moon temple is locked, and it has rooms

**Date:** 2026-12-21

**Question:** What happens when the moon is full, and what do the phases of the moon mean?

**Choice:** The Moon temple is the look and sound of the game. A level has five rooms: the Gate, the Moon Well, the Night Garden, the Star Hall and the Moon Shrine. A full moon opens a door, and the player flies to the next room with the same stones. The row of moon phases shows which room of the level the player is in. After the last room, the next level starts.

**Reason:** The owner asked for about five rooms to portal through, with the phases as the count of rooms. The rooms give a full moon a reward that the player can see and hear.

**Numbers to tune after the play test:** the first moon needs 60 stones, and each next one 20 more (`src/core/tuning.ts`). A flight takes 3.4 seconds (`src/fx/flight.ts`).

## D4. A floor is one room, and the phases are the steps through it

**Date:** 2026-12-21

**Question:** D3 used the moon phases to count rooms, and all rooms were the same temple in other colors. How must the player go through the temple?

**Choice:** One floor is one room with one moon. The moon goes through five phases. Each phase is a small step: a ring of light, a bell, one more lamp in the room, a new layer in the music, and the room comes a bit nearer. The full moon is the big step: the flight to the next floor. Each room has its own scene, colors, slab shape and music. This replaces the room count of D3.

**Reason:** The owner wants small transitions on one floor, and a big one to a room with a totally different look and feel.

**Music:** The wind is gone. The owner heard a beach in it: noise that swells sounds like waves. Each room now has a written score (`src/feel/scores.ts`) with no noise in it. The room picks the music. A sound set changes only the effects.

**Numbers to tune after the play test:** the first moon needs 75 stones, and each next one 10 more. A test bot gets a new phase about every 5 moves.
