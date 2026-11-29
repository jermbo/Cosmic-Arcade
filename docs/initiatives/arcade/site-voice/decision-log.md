---
name: Site voice and logo decisions
description: "The decision log of the site voice and logo: each question, the options, the choice and the reason."
altitude: initiative
tags:
  - arcade
parent: README.md
---

[Wiki](../../../README.md) / [Site voice and logo](README.md) / Decisions

# Site voice and logo decisions

## D1. Casual and dry

**Date:** 2026-11-29

**Question:** How does the site sound?

**Options:** Casual and loose; warm and nerdy; dry and a little funny; plain with no voice.

**Choice:** Casual and dry. The home text is the owner's own draft, with only typos and two unclear phrases fixed.

**Reason:** The first rewrite was better, but did not sound like the owner. Text in the owner's own words did.

## D2. The headline is the name

**Date:** 2026-11-29

**Question:** What is the home headline?

**Options:** "Games I always wanted to make"; a line from the owner's text; the name.

**Choice:** "Cosmic Arcade", as a logo.

**Reason:** The slogan sounded cheesy and AI written. The name with a logo gives the site an identity.

## D3. The logo is made of the home page strips

**Date:** 2026-11-29

**Question:** What is the logo?

**Options:** An arcade token; a cabinet marquee; a ringed planet in the "o"; the home page strips. Then, for the strips: strips over the name; strips beside the name; the name in the open strip; the name up the strips; a skyline of strips on the name.

**Choice:** The name in the open strip: four narrow strips around one wide purple strip that holds the name. "COSMIC" is small caps in the gap above "rca", between the A and the d of "Arcade". Its cap tops align with the A.

**Reason:** The strips are the arcade's own design, so the logo belongs to this site and no other. The open strip with the name looks like the home page when a game is open.

## D4. Flat colors

**Date:** 2026-11-29

**Question:** How is the logo finished?

**Options:** Refined (gradients, glow, highlight); bold (ink outlines, hard shadows); cabinet depth (strips step down, a glass frame).

**Choice:** The refined layout, with flat colors: no gradients, no glow. A four-point sparkle on the open strip, and a small dot at the foot of each narrow strip.

**Reason:** The owner liked the refined take best, but without the gradient.

## D5. One mark at small sizes

**Date:** 2026-11-29

**Question:** What do the header and the favicon show?

**Options:** The full logo at small size; a small mark.

**Choice:** A small mark: the purple strip with an "A" and one narrow strip on each side. The header shows the mark beside "Cosmic Arcade" as text.

**Reason:** At header size, the tucked "COSMIC" is too small to read.

The prototype that compared these options was removed after this decision.

## D6. Theme switch: the growing circle

**Date:** 2026-11-29

**Question:** How does the light and dark switch change the page?

**Options:** A coin dropped into the logo's slot; marquee lights around the screen edge; an eclipse sweep; the circle that grows from the click.

**Choice:** The circle from the click. The icon keeps a small eclipse: a shadow slides over the sun to make the moon.

**Reason:** The owner tried the first three and none felt right. The circle is familiar, and it works.

## D7. Page transitions: not the strips

**Date:** 2026-11-29

**Question:** How does the site move from one page to the next?

**Options:** The game art grows from its strip into the page; a shutter of the five logo strips; the header stays while the page sinks and rises; the new page drops in like a cartridge.

**Choice:** None of these. Next: a mascot, Gus, the night janitor, who sweeps the old page away.

**Reason:** The strips are the site's signature, and using them everywhere makes them ordinary. The cartridge sounded good but did not translate. The other two were plain. The owner wants something no other site has: a character, in the spirit of a deadpan janitor who does the bare minimum.

## D8. Gus, the night janitor, is the page transition

**Date:** 2026-11-29

**Question:** What does Gus do on a page change?

**Options:** A quick sweep every time with a rare gag; one of his bits on every page change.

**Choice:** A bit on every page change, never the same one twice in a row: leans first, yawns, finds a coin, wet floor sign, grumbles, looks at you. Each is about 2 seconds. Any click or key skips to the new page. Reduced motion turns him off.

**Reason:** The quick sweep went by too fast to read. The part-way bits are where his character shows, and they are the fun part. He is an original character, a deadpan robot janitor in the spirit of a tired cartoon custodian: one half-shut eye, a dented body, a push broom, and a coin slot in his belly like the logo's.

**How:** The browser's page transition between pages keeps the old page as a snapshot. Gus is drawn on the new page above it, and the snapshot is clipped at his broom. The bits are data in `src/scripts/gus.ts`. Browsers without page transitions (Firefox for now) change pages without him.
