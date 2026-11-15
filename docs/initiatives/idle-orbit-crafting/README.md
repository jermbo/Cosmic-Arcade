---
name: Idle Orbit crafting
description: "A first design for crafting in Idle Orbit: parts made from bars, gems and stone, that you sell or spend on a skill tree."
altitude: initiative
tags:
  - idle-orbit
  - design
status: decided
---

[Wiki](../../README.md) / Idle Orbit crafting

# Idle Orbit crafting

> The open questions are answered (see Decisions). Building starts with Brick and Plate.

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

## Built so far

The first slice is in `games/idle-miner`:

- **Assembler** with the Brick and Plate recipes. Unlocks at 1,500 credits earned, or 20 flights.
- **Parts** are shared across planets, with their own item numbers (`PART_KIND_BASE`).
- **Sell or keep** per part, with three modes: keep for the tree (the default), keep all, sell.
- **Skill tree** with 3 nodes: Quick Belts, Bridge Works, Trade Pact. The data is in `content/tree.ts`.
- **Parts panel** in the HUD. A nova keeps the tree and resets the kept parts.
- Test: `npm run test:parts`.
- **Example game:** add `?debug` to the game address. It opens Cinder with a money line, a brick line and a plate line, and Glacia with a crusher line. Nothing is saved, so your own save is safe. The code is `core/example.ts`.

Not built yet: Gear, Circuit and Engine, per-planet recipes, planets that need parts to unlock, and the Grinder, Pad and Jump Gate nodes. Prices and costs are first guesses and need play-testing.

## Decisions

These were open questions. Each one is answered now.

1. **Per planet or shared?** Shared. A plate is a plate on every planet. Per-planet parts may come later as a twist.
2. **Where does a craft happen?** On the planet, at the Assembler, with belts. Crafting is part of the factory puzzle.
3. **What resets in a nova?** The tree stays. Kept parts reset.
4. **Do planets need parts to unlock?** Yes, but with few parts and little money. A planet asks you to make something, not only to wait.
5. **Sell or keep?** A switch per part at home, plus a "keep until the node is full" option.
6. **Does the Assembler hold one recipe forever?** No. You can change the recipe, and it is cheap.
