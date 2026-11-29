---
title: Design rules
summary: "The token scales and tokenized categories of this project. The code-standards skill reads this page for audits of `tokens`."
updated: 2026-11-05
---

# Design rules

These rules belong to the arcade site only. A game project draws its own look and does not use these tokens. The cozy puzzle games (Mozzi, Hueway, Wordkin, Kerplunk, and new ones like them) share the cozy kit: `games/cozy-kit/README.md`. Change them when the owner agrees a new scale or category.

## Files of the variables

| Layer     | Path or note                                      |
| --------- | ------------------------------------------------- |
| Primitive | `src/styles/tokens.css`, the block "Primitive".   |
| Semantic  | `src/styles/tokens.css`, the block "Semantic".    |

## Tokenized categories

| Category    | Tokenized | Notes                                   |
| ----------- | --------- | --------------------------------------- |
| Colour      | Yes       | Light and dark with `light-dark()`.     |
| Type size   | Yes       |                                         |
| Line height | No        | Raw values are permitted.               |
| Space       | Yes       |                                         |
| Corner      | Yes       |                                         |
| Motion      | Yes       | No step yet. Added with the first use.  |

## Scales

Each scale has only the steps that the site uses now. A step comes with its first real use.

### Type size

| Step name         | Maps to      |
| ----------------- | ------------ |
| `--text-label`    | `0.75rem`    |
| `--text-body`     | `1.0625rem`  |
| `--text-heading`  | `2rem`       |
| `--text-display`  | `3.5rem`     |

Legacy aliases `--text-small` and `--text-title` still map to label and heading.

No two steps less than `0.125rem` apart.

### Space

| Step name       | Maps to   |
| --------------- | --------- |
| `--space-1`     | `0.5rem`  |
| `--space-2`     | `1rem`    |
| `--space-3`     | `1.5rem`  |
| `--space-4`     | `2.5rem`  |

### Corner

| Step name       | Maps to   |
| --------------- | --------- |
| `--radius`      | `14px`    |

### Colour (semantic)

| Semantic name          | Role in the UI                           |
| ---------------------- | ---------------------------------------- |
| `--page` / `--color-page`     | Page background (Strips tokens).  |
| `--surface` / `--color-surface` | Cards and panels.              |
| `--text` / `--color-text`     | Body text.                        |
| `--muted` / `--color-text-muted` | Secondary text.              |
| `--border` / `--color-border` | Dividers and outlines.          |
| `--accent` / `--color-accent` | Links and primary actions.      |
| `--on-accent` / `--color-on-accent` | Text on accent.           |

Dark is the default. Light follows `prefers-color-scheme` unless `data-theme` on `<html>` overrides it (toggle in `localStorage` key `cosmic-arcade-theme`).

## Adding a variable

1. **Now**: the value is in a merged or in-review change, or you add it in the same step as its first use.
2. **Known intent**: a story or spec that is in work names the variable or the role it must play. Write the story or spec id on this page or in the commit message.
3. **Not yet**: do not add the variable. Use the nearest step, or a one-off raw value in that component.

## One-offs

A raw value in one component rule is permitted when no other block should share that value and the category is not meant to stay in sync.
