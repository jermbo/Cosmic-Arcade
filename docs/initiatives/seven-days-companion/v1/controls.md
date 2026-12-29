---
name: Controls and layout
description: "How the player builds since version 0.4.0, on a computer and on a phone, and what was wrong before."
altitude: initiative
tags:
  - seven-days-companion
parent: README.md
status: draft
---

[Wiki](../../../README.md) / [Seven Days Companion v1](README.md) / Controls and layout

# Controls and layout

This is how Build works since version 0.4.0 ([D24](decision-log.md#d24-build-with-parts-and-painted-lines)). It comes from three prototypes that the owner tried. The owner still has to play with the real one.

## What is wrong in 0.3.0

| The owner said | The cause |
| -------------- | --------- |
| "Did I select the right thing?" | Six things are bright at the same time: the screen, the tool, the view, the material, the tab and the shape. None of them stands out |
| "What does this section do?" | Eight tools with the same weight. Fill, Walls, Pick and Plates are not tools but ways to use one. "Hold level", "Fittings", "Parts" and "Spots" are our words, not the words of a player |
| "I expected click and drag" | A drag with the mouse builds on the plan, but turns the camera in 3D. With Select, a drag in 3D selects nothing |

Also:

- Level, "Hold level" and "Hide what is above" are three controls for one idea: work on this level.
- The block panel stays open with Select and Erase, where it does nothing.
- Test is a small button on the view, but it is one of the three main steps.
- Bases looks like a step, but it is the list of files.

## The rules

1. **One bright thing.** Only what is in the hand is bright: the tool and the block.
2. **The left button works, the right button looks.** A drag does the job of the tool. The view turns with the right button, with Space, with Look, or with a drag on the sky.
3. **A finger never builds by accident.** On a phone, one finger turns the view and a tap builds. To make a piece bigger, the player pulls an arrow that is in sight.
4. **Place it, then change it.** The last piece keeps its arrows until the player goes on.
5. **The panel follows the tool.** It shows parts and blocks for Build, and actions for a selection.
6. **One line says what happens next.** It is always in the same place.

## Build with parts, not with blocks

The owner tried the first prototype. A drag with a ramp put flat rows of ramps on the ground, and it was not clear how to move, copy or turn a group. So the second prototype thinks in parts.

| Part | What it does by itself |
| ---- | ---------------------- |
| Room | Walls and a top, from one drag. Up in the air, it gets a floor |
| Floor | A drag draws it |
| Wall | Follows a drawn line, with corners |
| Ramp | Follows a painted line. See "Paint a ramp". Steep, gentle or stairs, and 1 to 3 blocks wide |
| Roof | A click on a room covers all of it, also when the room has a bend. Four slopes, or two on a plan without a bend |
| Pillar | Goes up to the floor above it |
| Fence | Goes around a flat roof, with posts on the corners. It opens where a ramp arrives |
| Door, Window | Make their own hole in a wall. A door stands on the floor of its room |
| Ladder | Goes to the top of the wall |

- **Pillars come by themselves.** When a part would fall, the engine adds pillars. They go away again when the part does not need them. One switch turns this off.
- **Rooms join.** A room that is drawn over another room on the same level becomes one room with it. Floors do the same.
- **A part stays a part.** Select it later, and its arrows come back. A roof, a fence, a door and a ramp from the suggestions go along when the room gets another size.
- **Suggestions.** After a room: "Door", "Roof", "Fence on top", "Ramp to the top". One tap adds it in the right place.

## Paint a ramp

The owner tried the second prototype and brought a ramp to a door. "Those did not connect nicely." The wish: climb 5, go flat for a bit, climb again, turn back, rise, and connect to the building. "I am looking for a fun and flexible way to paint my vision." So the third prototype has ramps that are a line, not a box.

- **Paint.** A drag draws the way as if on the ground, and the ramp comes up behind it. A click for the start and a click for each next place does the same. This is also the way on a phone.
- **Climb, Flat or Down.** The choice is for the next piece. On a computer, F changes it, and Shift is flat for as long as it is down.
- **Bends are flat.** Each turn is a landing.
- **Change it later.** Each bend has a handle. See "Handles".
- **Connect.** End on a door, a wall or a roof, and the ramp finds the last piece by itself. What the player painted stays. In a room up in the air, it makes a door when there is none. With nothing painted, one click on a door makes the whole ramp.
- **It stays connected.** When the building moves, turns, rises or gets another size, the ramp finds its way again.
- **Platform at the end.** One tap adds a floor. When the floor goes up, the ramp goes along.

## Handles

In the prototype, all handles were white balls, and the owner kept building the ramp by accident. Now there are two kinds ([D26](decision-log.md#d26-white-changes-green-adds)).

| Handle | What it does |
| ------ | ------------ |
| White and round, on a bend | A drag moves the bend. A click on it gives an arrow for the height, and all that comes after goes along |
| White arrow, on a room or another box | A drag changes the size |
| Green and square with a plus, in front of the end | Adds the next piece |

- **Adding is a state that shows.** It starts with the first click of a new line, or with the green plus. The bar then says "You are adding to the ramp", with a green "Done". The bends are small dots that nobody can grab by accident.
- **It stops** with Done, Enter, Escape, a right click, a click on the end, or a connection to a building.
- **After that, a click on the ground only lets go.** It never adds a piece.

## Groups

A click takes a whole part or a whole building. The next click takes only blocks of one kind, and the next one a single block. A drag on the ground takes a group, and Shift adds more. Traps are not a part of a building.

The bar at the bottom of the view has Copy, Turn, Up, Down, Delete and "Save as part". A drag moves the group, and it lands on what is below it. Alt with a drag makes a copy. The green plus at a side repeats the group.

Blocks of the base stay when a part comes on top of them. Three things take the place of what is there: a door, a window and a moved group. Traps make room for all parts.

## Level by level

Construction did not change. The [modes page](modes.md#construction) tells how it works.

## From eight tools to three

| Version 0.3.0 | Now |
| ----- | --- |
| Draw, Fill, Walls | **Build.** A click or a drag makes a part. Single blocks are below the parts |
| Select | **Select.** See "Groups" |
| Pick | Gone. Select a part to see and change its material |
| Plates | A part in the list |
| Erase | **Erase.** Click or drag. Red shows what goes away |
| Path | Gone. A painted ramp does the same |

A computer also has **Look**, for a trackpad. A right click still takes out one block.

## Where things live

| Part | Computer | Phone |
| ---- | -------- | ----- |
| Bases, name, day, forks | Top | Top |
| Build, Test, Construction | Top left | Bottom |
| Tools | Left | Above the steps |
| Part or selection | Right | Above the tools. All parts and blocks open in a sheet |
| Copy, Turn, suggestions | On the view, at the bottom | Above the tools |
| Enemy path, Load bearing | On the view | On the view |
| Level | On the view: all levels, or one level and what is below it | The same |
| "It stands" | Always on the view | Always on the view |
