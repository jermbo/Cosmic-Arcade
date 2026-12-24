/** The four ways a player can face. A turn to the left adds one. */
export type Heading = 0 | 1 | 2 | 3;

export const HEADINGS: readonly Heading[] = [0, 1, 2, 3];
export const HEADING_NAMES = ['north', 'west', 'south', 'east'] as const;
/** The step on the map for each heading: [x, y]. North is up, so y goes down. */
export const STEPS: readonly (readonly [number, number])[] = [[0, -1], [-1, 0], [0, 1], [1, 0]];

export const turned = (heading: Heading, quarters: number) => ((((heading + quarters) % 4) + 4) % 4) as Heading;
export const opposite = (heading: Heading) => turned(heading, 2);
