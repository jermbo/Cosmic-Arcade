/** The cut of each stone: its outline, its flat top and the facets around it, lit from the top left. */
import type { Stone } from '../core/types.ts';
import type { Point } from './shapes.ts';
import { closedPath, pointsAround, softPath } from './shapes.ts';

export interface Facet {
	path: string;
	/** Two on the outside and two on the flat top: start, end, end, start. */
	corners: [Point, Point, Point, Point];
	/** From -1 (full shade) to 1 (full light). */
	light: number;
}

export interface Cut {
	outline: string;
	/** The flat top, where the sign is carved. */
	table: string;
	facets: Facet[];
	/** The middle of the flat top. */
	middle: Point;
}

const CENTER: Point = [50, 50];
/** Where the light comes from: up, and a bit to the left. */
const LIGHT_FROM: Point = [-0.55, -0.84];
/** Every other facet is a bit brighter, so the stone looks polished. */
const SPARKLE = [-0.05, 0.07];

/** Light on a facet is white and shade is near black, over the color of the stone. */
export const facetPaint = ({ light }: Facet) => ({ fill: light > 0 ? '#fff' : '#0b0414', opacity: Math.abs(light) * (light > 0 ? 0.42 : 0.46) });

function makeCut(corners: Point[], middle: Point, tableSize: number, roundness: number): Cut {
	const table = corners.map(([x, y]): Point => [middle[0] + (x - middle[0]) * tableSize, middle[1] + (y - middle[1]) * tableSize]);
	const facets = corners.map((corner, index): Facet => {
		const next = (index + 1) % corners.length;
		const across = corners[next][0] - corner[0];
		const down = corners[next][1] - corner[1];
		// The corners run clockwise, so (down, -across) points straight out of the edge.
		const facing = (down * LIGHT_FROM[0] - across * LIGHT_FROM[1]) / Math.hypot(across, down);
		const light = Math.max(-1, Math.min(1, facing + SPARKLE[index % 2]));
		const edges: Facet['corners'] = [corner, corners[next], table[next], table[index]];
		return { path: closedPath(edges), corners: edges, light };
	});
	return { outline: softPath(corners, roundness), table: softPath(table, roundness), facets, middle };
}

/** A box with its corners cut off. */
function cutBox(halfWidth: number, halfHeight: number, corner: number): Point[] {
	const [left, right, top, bottom] = [50 - halfWidth, 50 + halfWidth, 50 - halfHeight, 50 + halfHeight];
	return [
		[left + corner, top],
		[right - corner, top],
		[right, top + corner],
		[right, bottom - corner],
		[right - corner, bottom],
		[left + corner, bottom],
		[left, bottom - corner],
		[left, top + corner],
	];
}

const PEAR_MIDDLE: Point = [50, 59];
const PEAR: Point[] = [[50, 3], ...pointsAround(9, 36, PEAR_MIDDLE, -28, 236)];

export const CUTS: Record<Stone, Cut> = {
	garnet: makeCut(pointsAround(12, 44, CENTER, -75), CENTER, 0.66, 0.26),
	sapphire: makeCut(cutBox(41, 41, 13), CENTER, 0.66, 0.2),
	amber: makeCut(pointsAround(5, 49, [50, 54]), [50, 54], 0.64, 0.14),
	jade: makeCut(pointsAround(6, 47, CENTER, 0), CENTER, 0.66, 0.15),
	amethyst: makeCut(cutBox(33, 45, 13), CENTER, 0.66, 0.2),
	copper: makeCut([[50, 2], [97, 50], [50, 98], [3, 50]], CENTER, 0.62, 0.13),
	rose: makeCut(PEAR, [50, 57], 0.64, 0.3),
};

/** The ring the moon is set in, around 0 0. Its flat top is where the moon goes. */
export const MOON_SETTING = makeCut(pointsAround(16, 55, [0, 0], -101.25), [0, 0], 0.8, 0.12);
