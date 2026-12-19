<!--
  Draft for the Kerplunk game page. Not wired into the site yet.
  Moved from the repo README; tighten and publish when ready.
-->

# How Kerplunk got made

I give AI some direction, it builds something for me to react to, I give it feedback, rinse and repeat. Kerplunk is a puzzle where you push pieces up into a well and chain colors to clear them. It's been through that loop a lot.

## The plan

The first version was called Glintwell. It worked, but it was too easy, the look didn't fit and there was no reason to come back after a week. So version 2 started with [a plan](../../../../docs/initiatives/kerplunk/v2/README.md). That turned into a [spec](../../../../docs/initiatives/kerplunk/v2/spec.md) and then a list of [small stories](../../../../docs/features/kerplunk/v2.0.0/kerplunk-stories.md) to build.

## Making it harder

There were 28 shapes, and a new piece showed up as soon as you used one. You could sit and wait for the one you wanted. I [cut the list to 14](../../../../docs/initiatives/kerplunk/v2/decision-log.md#d1-fewer-shapes-and-refill-only-after-both-pieces-are-used), and now you have to use both pieces before you get more.

To check a change like that, bots play a pile of games and report how long they lasted and what they scored. There's also a hidden shape lab for editing the pieces. Tap the version number on the title screen 7 times.

## Finding the look

AI put three rounds of styles on the real game screen. The loud ones felt forced, and the quiet ones had no character. I [went neo-brutalist](../../../../docs/initiatives/kerplunk/v2/decision-log.md#d3-the-visual-direction-is-neo-brutalist), with thick outlines and hard shadows.

Glintwell didn't suit that look, so after many rounds of names it [became Kerplunk](../../../../docs/initiatives/kerplunk/v2/decision-log.md#d10-the-game-is-called-kerplunk). The logo took [three more rounds](../../../../docs/initiatives/kerplunk/v2/decision-log.md#d12-the-logo-is-one-long-piece-of-game-blocks). Some of the pixel letters had more character, but they were too hard to read.

## Changing my mind

Later I wanted my cozy puzzle games to share one look. I usually like neo-brutalist, but soft clay looked best for these. Soft is now the default, and [the old look is still there](../../../../docs/initiatives/arcade/cozy-kit/decision-log.md#d2-both-looks-as-a-free-setting) as a setting called Bold.

## The code

It all lives in [`games/kerplunk`](../../../../games/kerplunk/), and its [own README](../../../../games/kerplunk/README.md) goes deep. If you only read one file, make it [`game.js`](../../../../games/kerplunk/src/js/rules/game.js), which handles the board and each turn.

Choices like the ones above are in a [decision log](../../../../docs/initiatives/kerplunk/v2/decision-log.md), with the reason for each. Not every game has this much written down. The ones with plans are in [`docs/initiatives`](../../../../docs/initiatives/).