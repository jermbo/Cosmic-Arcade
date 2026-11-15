// The kinds of ground on a planet map.

export const TILE_GROUND = 0;
/** The planet's own ore. */
export const TILE_ORE = 1;
export const TILE_ROCK = 2;
/** A vein of a second ore: the ore that the planet's `vein` names. */
export const TILE_VEIN = 3;

/** Ore of either kind: a drill can dig it. */
export const isOreTile = (t: number) => t === TILE_ORE || t === TILE_VEIN;
