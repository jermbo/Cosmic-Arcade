---
name: Write code, launch, earn and hire
description: "The first loop: taps write code, code builds products, products earn money and money hires people."
tags:
  - merge-conflict
persona: the player
depends-on: []
status: ready
---

[Wiki](../../../README.md) / [Merge Conflict 1.0.0 stories](merge-conflict-stories.md) / Write code, launch, earn and hire

# Write code, launch, earn and hire

As the player, I want to turn taps into a working company, so that I see it grow in the first minute.

## Requirements

1. A tap on the key writes code
   - a. Fast taps build a flow bonus up to 2 times
2. Code launches a product and ships its features
3. A launched product earns money each second
4. Money hires workers and buys upgrades
5. Six workers and six products, each with its own text and art
6. Four managers automate shipping, hiring, bug squashing and typing

## Acceptance criteria

1. GIVEN a new company WHEN the player writes enough code THEN Snoozely can launch
2. GIVEN Snoozely is live WHEN one second passes THEN the money goes up
3. GIVEN enough money WHEN the player hires an intern THEN the intern shows in the office
   - a. AND the code goes up with no tap
4. GIVEN the shipping manager is on WHEN there is spare code THEN a feature ships by itself

## Depends on

None.

## Architecture

- [Spec, scope 1 to 3](../../../initiatives/merge-conflict/v1/spec.md)
- [Game README](../../../../games/merge-conflict/README.md)
