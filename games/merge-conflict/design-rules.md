---
title: Design rules
summary: "The look of Merge Conflict: its invented computer, the variables that change with each round, and the parts that never change."
updated: 2026-11-30
---

# Design rules

Merge Conflict draws an invented operating system, KettleOS. It copies no real system.

## What makes KettleOS

- A window has a folder tab on top, a dotted rule and a thick lower edge.
- Each person and object has a flat fill and an ink outline.
- The case of the computer is on the screen, with its model name.
- The logo has its own square letters. The pixel font reads a "C" as an "O" at heavy weight.

## Files of the variables

| File | Holds |
| ---- | ----- |
| `src/styles/tokens.css` | Space, type size, motion and the colours that never change |
| `config/look/computers.css` | One block for each computer: colours, corners, lines, shadows, fonts, case and art |

A component uses these names. It does not name a colour of one computer.

## Colours that never change

| Variable | Why |
| -------- | --- |
| `--bug-*` | A bug is hot pink, red or gold with a white rim on each computer, so you always see it |
| `--mine`, `--theirs` | The two sides of a conflict, also in the logo |

## Fonts

| Computer | Headings | Text and numbers |
| -------- | -------- | ---------------- |
| 1 | Pixelify Sans | DM Mono |
| 2 | Pixelify Sans | Space Grotesk |
| 3 to 5 | Space Grotesk | Space Grotesk |
| Gold | Pixelify Sans | Space Grotesk |

Numbers never use the pixel font: its digits are easy to mix up.

## Layout

The size of the screen of the game picks one of four layouts.

| Layout | When | Shows |
| ------ | ---- | ----- |
| Phone | Narrow | Office above one app window |
| Short | Wide and low | Office beside one app window |
| Split | 700 wide and 540 high | Office, code window and one app window |
| Wide | 1060 wide | Code, office and one app window side by side |

The office stays on the screen in each layout. Cards and pop-ups wait over the app window, not over the office.

## Motion

Calm motion in Settings stops the effects. Bugs still walk, slowly.
