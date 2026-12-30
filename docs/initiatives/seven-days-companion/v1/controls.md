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

This is how Build works since version 0.4.0 ([D24](decision-log.md#d24-build-with-parts-and-painted-lines)). It comes from three prototypes that the owner tried. Version 0.5.0 adds the parts for the jobs of a base ([D27](decision-log.md#d27-build-knows-the-jobs-of-a-base)). The owner still has to play with those.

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
2. **The left button works, the right button looks.** A drag does the job of the tool. The right button turns the view, and Space with a drag moves it. See "The camera".
3. **A finger never builds by accident.** On a phone, one finger turns the view and a tap builds. To make a piece bigger, the player pulls an arrow that is in sight.
4. **Place it, then change it.** The last piece keeps its arrows until the player goes on.
5. **The panel follows the tool.** It shows parts and blocks for Build, and actions for a selection.
6. **One line says what happens next.** It is always in the same place.

## The camera

The camera has no fixed middle ([D29](decision-log.md#d29-the-camera-has-no-fixed-middle)). It works the same in Build, Test and Construction.

| To do this | Computer | Phone |
| ---------- | -------- | ----- |
| Move | Drag in **Free move** (H). With any tool: Space and drag, or the middle button | Two fingers. Or turn on **Free move**, and use one |
| Turn | Drag with the right button | One finger, or twist two fingers |
| Zoom | The wheel | Two fingers |
| Fly | W A S D. E goes up, Q goes down, and Shift is faster | |
| Go to the selected part, or the whole base | Z | The button with the four corners shows the whole base |
| Go around in steps, or look from above | The buttons at the bottom left | "From above" |

- **It turns around what the player points at.** A white dot shows the place. In the sky, it is the place next to the base.
- **What the player holds stays under the pointer.** The ground slides at the same height. A wall also goes up and down, for a tall base.
- **The wheel goes on through a wall**, so the player can look inside a room.
- **It never goes under the ground**, but it can go down into a pit.
- **Shift turns the two around:** a right drag then moves, and a drag in Free move turns. This is for a trackpad.

In Test and Construction there is nothing to build, so the left button always moves the view.

## Walk mode

The player walks through the base in Build ([D30](decision-log.md#d30-the-player-can-walk-through-the-base), [D31](decision-log.md#d31-walk-mode-works-without-a-caught-mouse)).

**In:** press G, and the player stands where the mouse is. Or press **Walk** at the bottom left and click a place: a person shows where that is. To start inside a room, open a lower level first, or walk in through the door.

**Out:** press G again. The camera goes up and looks at the place where the player stood, so they can fix what they saw. "Same place" goes back to where the last walk ended.

| To do this | Computer | Phone |
| ---------- | -------- | ----- |
| Look | Move the mouse, with no button down | Drag |
| Walk | W A S D | The stick at the left. Or tap a place, and the player walks there |
| Run | Shift | Push the stick up to the word "Run" |
| Jump | Space | "Jump". One block up goes by itself |
| Duck, to fit through one block | Hold C | "Duck", on or off |
| Open or close a door or a hatch | E, or a click. A door also opens when the player walks into it | Tap it |
| Climb | Walk to a ladder. Forward goes up, back goes down | The same, with the stick |
| Turn without a mouse | The left and right arrows | |
| Pause | Esc, or "Controls" | "Controls" |
| Step out | G, or Esc two times | "Step out", or back |

- **The mouse.** A browser can give the mouse to the view, as in a game. When it does not, the view follows the mouse all the same, and goes on turning while the mouse is near the side.
- **The pause** has all controls and the speed of the look. The browser keeps that speed.
- **The walk gets the whole screen.** On a phone, the tabs would be right under the thumbs.
- **The body follows the exact form of each block.** Ramps, stairs, slabs and beds go without a jump. A full block needs a jump, and two blocks are too high.
- **It fits through two blocks, and through one when it ducks.** So a low ceiling and a stair without room for the head are easy to find.
- **Jumps forgive.** A jump that comes a moment too late at an edge, or too early before the landing, still works.
- **Nothing hurts.** After a fall of 3 blocks or more, a message says how far it was.
- **Nothing changes the base.** The tools are off.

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
| Ladder | Goes to the top of the wall. From a door in the air, it brings its own wall |
| Hallway | Goes from one room to another. See "Hallways" |
| Fighting spot | A floor behind bars, next to a ramp or on a building. See "Places to fight" |

- **Pillars come by themselves.** When a part would fall, the engine adds pillars. They go away again when the part does not need them. One switch turns this off.
- **Rooms join.** A room that is drawn over another room on the same level becomes one room with it. Floors do the same.
- **A part stays a part.** Select it later, and its arrows come back. A roof, a fence, a door and a ramp from the suggestions go along when the room gets another size.
- **Suggestions.** After a room: "On stilts", "Door", "Roof", "Fence on top", "Ramp to the top", "Fighting spot", "Hallway". One tap adds it in the right place.

## Paint a ramp

The owner tried the second prototype and brought a ramp to a door. "Those did not connect nicely." The wish: climb 5, go flat for a bit, climb again, turn back, rise, and connect to the building. "I am looking for a fun and flexible way to paint my vision." So the third prototype has ramps that are a line, not a box.

- **Paint.** A drag draws the way as if on the ground, and the ramp comes up behind it. A click for the start and a click for each next place does the same. This is also the way on a phone.
- **Climb, Flat or Down.** The choice is for the next piece. On a computer, F changes it, and Shift is flat for as long as it is down.
- **Bends are flat.** Each turn is a landing.
- **Change it later.** Each bend has a handle. See "Handles".
- **Connect.** End on a door, a wall or a roof, and the ramp finds the last piece by itself. What the player painted stays. In a room up in the air, it makes a door when there is none. With nothing painted, one click on a door makes the whole ramp.
- **It stays connected.** When the building moves, turns, rises or gets another size, the ramp finds its way again.
- **Platform at the end.** One tap adds a floor. When the floor goes up, the ramp goes along.

## Stilts, windows and torches

These are choices of a room, so they are in the panel when a room is selected.

- **Stands on.** The ground, or stilts of 3, 5 or 8 high. There is a leg under each corner, and more under a long wall. Up and Down make the legs one block longer or shorter. A floor can stand on stilts too.
- **Windows.** Windows, arrow slits or bars, at the same distance along each wall. A door takes the place of a window.
- **Torches.** On the outside of each wall.

Single things are in the list under Furnish: a torch, a light, a bed, storage, a workbench and more. A torch turns to the wall that the player clicks. Each thing stays with its room when the room moves or gets another size. To put something inside a room, go down a level first.

## Hallways

- **Two clicks.** The room where it starts, and the room where it ends. A room also has "Hallway" as a suggestion. The mouse shows the hallway before the second click.
- **It finds its own way.** It picks the walls, turns where it must, and has stairs when the rooms are not at the same height.
- **It has a floor, walls and a top.** Bars or open sides are a choice, and so is a width of 1 to 3.
- **It follows both rooms** when one of them moves, turns or goes up. When the hallway goes away, the walls close again.

## Places to fight

- **Next to a ramp.** The floor is as high as the ramp. Bars are between the player and the zombies, and a club goes through. At the upper end is an opening, so the zombies have an open way in, past the bars ([D28](decision-log.md#d28-a-fighting-spot-next-to-a-ramp-has-an-opening)).
- **On a building.** The floor is on the outside of a room, with a door to the room and bars on the other sides.
- **Bars, poles or a low wall.** The arrows make the floor larger.
- **The first one is where the player stands on horde night.** For another one, "I fight here on horde night" does the same.

## The checklist

It says what the base still needs, and each line has a button for the next step. It is behind "Checklist" on the view. On a computer it is also in the panel when nothing is selected.

| Line | Done when |
| ---- | --------- |
| It stands | No block falls |
| You have a place to fight | The player can stand on the chosen spot |
| They have one open way to you | The zombies get there and break nothing |
| You can hit them on the way | A club reaches at least one step of their way |
| You can see at night | There is a torch or a light |
| You can live and work in it | Good to know: land claim, bed, storage, workbench, forge, campfire |
| What to gather | Good to know: the materials, and the way to Construction |

## The list of parts

Four tabs, by what the player wants to do: **Build**, **Fight**, **Furnish** and **Blocks**. Single blocks are under Blocks.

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

A computer also has **Free move**, where the left button moves the view. A right click still takes out one block.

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
