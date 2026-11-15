---
name: Idle Orbit crafting
description: "A first design for crafting in Idle Orbit: parts made from bars, gems and stone, that you sell or spend on a skill tree."
altitude: initiative
tags:
  - idle-orbit
  - design
status: draft
---

[Wiki](../../README.md) / Idle Orbit crafting

# Idle Orbit crafting

> Draft. This page is for thinking. Nothing here is built yet.

## The problem

Today each item has one job: you sell it. A smelter makes a bar, and the bar sells for more. That is all. You never need to *make* a thing, so the factory has no goal past "more money".

## The idea

1. Machines craft **parts** from the items you have now (ore, dust, bars, gems) and from a new item, **stone**.
2. Ships fly the parts home, like all cargo.
3. At home, each part can be **sold** for credits or **kept** in the hold.
4. Kept parts unlock nodes on a **skill tree**. Money does not unlock the tree. Only parts do.

This gives each part a choice: money now, or a lasting upgrade.

```mermaid
flowchart LR
  R[Rock] -->|Grinder| S[Stone]
  O[Ore] -->|Smelter| B[Bar]
  B -->|Polisher| G[Gem]
  S & B & G -->|Assembler| P[Part]
  P -->|Ship| H[Home]
  H -->|Sell| C[Credits]
  H -->|Keep| T[Skill tree]
```

## Stone: a use for rocks

Rocks give stone. This makes rocks a thing you want, not only a thing in your way.

- **Grinder bot.** Build it next to a rock. It grinds the rock down over time and puts out stone on a belt. When the rock is used up, the tile is clear ground.
- **Blast** (the research you have now) still clears a rock at once, for credits. It gives no stone.
- Maybe: a few rocks are **geodes**. A geode gives a gem or a lot of stone when ground.

So there are fewer rocks, but each one is a choice: grind it for stone, blast it for space, or build around it.

## The Assembler

A new machine. You pick one recipe for each assembler. It takes two or more kinds of items in, so belts from two lines must meet at it. That is the new puzzle.

First recipes (numbers are guesses):

| Part    | Takes in             | Planet it comes with |
| ------- | -------------------- | -------------------- |
| Brick   | 3 stone              | Cinder               |
| Plate   | 2 bars               | Cinder               |
| Gear    | 1 plate + 1 stone    | Glacia               |
| Circuit | 1 bar + 1 gem        | Verdance             |
| Engine  | 2 gears + 1 circuit  | Solara               |

Each planet adds one or two recipes. A later part needs parts from earlier recipes, so the chain grows.

## The skill tree

The tree holds the big unlocks. Each node costs parts. Some sample nodes:

| Node            | Costs                  | Gives                                   |
| --------------- | ---------------------- | --------------------------------------- |
| Grinder bot     | 10 bars                | Build grinder bots                      |
| Big Pad         | 20 bricks              | The pad grows to 2×2                    |
| Second Pad      | 30 bricks + 10 plates  | One more pad, for one more route        |
| Belt Bridges    | 20 plates              | Crossings and bridges                   |
| Fast Grinders   | 15 gears               | Grinder bots work 2x faster             |
| Jump Gate       | 5 engines              | A faster way to a new planet            |

The research you have now stays. It costs credits and gives number boosts (faster belts, better prices). The tree costs parts and gives new things to do.

## Open questions

1. **Per planet or shared?** Is a plate from Cinder the same as a plate from Glacia? If parts are shared, the tree is simple. If each planet's parts are different, you must trade between planets, which is deeper but harder.
2. **Where does a craft happen?** On a planet (the assembler, with belts), or at home (a menu)? This page picks the planet, so crafting is part of the factory puzzle.
3. **What part of the tree resets in a nova?** Maybe the tree stays, and only kept parts reset.
4. **Do planets need parts to unlock?** For example, Glacia needs 10 plates and 3000 credits.
5. **Sell or keep:** a switch per part at home, or keep until the tree node is full and sell the rest?
6. **Does the Assembler hold one recipe forever**, or can you change it?
