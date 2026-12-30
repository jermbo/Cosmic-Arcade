// What each block and fitting looks like, in a cell of 1 × 1 × 1. Every other part of the app reads its form from here.
// Points are [x, y, z] as on the plan: x to the right, y to the front, z up. Each shape faces the back.
// A form is a list of solids, and each solid is convex. A form with a dent has more than one.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { fittingOf, isBlock, shapeOf } from './cell.ts';

export type Point = readonly [number, number, number];

export interface Face {
	points: Point[];
	/** Only a cut between two solids of one form: it gets no ink line. */
	isPlain?: boolean;
}

export interface Solid {
	faces: Face[];
	/** Makes the color of this piece darker or lighter. */
	shade: number;
}

const solid = (faces: Point[][], shade = 1): Solid => ({ shade, faces: faces.map((points) => ({ points })) });

export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, shade = 1): Solid {
	return solid(
		[
			[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
			[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]],
			[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
			[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
			[[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]],
			[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
		],
		shade,
	);
}

/** A profile seen from the side, as [y, z] points in a circle, pulled from left to right. */
function pulled(profile: [number, number][], isPiece = false): Solid {
	const end = (x: number): Face => ({ points: profile.map(([y, z]): Point => [x, y, z]), isPlain: isPiece });
	const sides = profile.map(([y, z], at): Face => {
		const [nextY, nextZ] = profile[(at + 1) % profile.length];
		return { points: [[0, y, z], [1, y, z], [1, nextY, nextZ], [0, nextY, nextZ]] };
	});
	return { shade: 1, faces: [end(0), end(1), ...sides] };
}

/** A flat bottom and one point above it. */
function peak(base: Point[], top: Point): Solid {
	return solid([base, ...base.map((point, at) => [point, base[(at + 1) % base.length], top])]);
}

function pillar(sides: number, radius: number): Solid {
	const around = Array.from({ length: sides }, (_, at) => {
		const angle = ((at + 0.5) / sides) * Math.PI * 2;
		return [0.5 + Math.cos(angle) * radius, 0.5 + Math.sin(angle) * radius] as const;
	});
	const end = (z: number): Face => ({ points: around.map(([x, y]): Point => [x, y, z]), isPlain: true });
	const walls = around.map(([x, y], at): Face => {
		const [nextX, nextY] = around[(at + 1) % sides];
		return { points: [[x, y, 0], [nextX, nextY, 0], [nextX, nextY, 1], [x, y, 1]] };
	});
	return { shade: 1, faces: [end(0), end(1), ...walls] };
}

/** Fills the corner between a wall and what is above it, along a quarter of a circle. */
function arch(pieces: number): Solid[] {
	const onCircle = (at: number): [number, number] => {
		const angle = (at / pieces) * (Math.PI / 2);
		return [1 - Math.cos(angle), Math.sin(angle)];
	};
	return Array.from({ length: pieces }, (_, at) => pulled([[0, 1], onCircle(at), onCircle(at + 1)], true));
}

const FLOOR: Point[] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]];
const LOW_HALF = box(0, 0, 0, 1, 1, 0.5);
const THIN = 0.14;
const POLE_WIDTH = 0.36;

/** By the id of the shape. A shape with two equal sides is cut in equal pieces, so its mirror image has the same pieces. */
const SHAPE_SOLIDS: Record<string, Solid[]> = {
	block: [box(0, 0, 0, 1, 1, 1)],
	ramp: [pulled([[0, 0], [1, 0], [0, 1]])],
	stairs: [LOW_HALF, box(0, 0, 0.5, 1, 0.5, 1)],
	pole: [box(0.32, 0.32, 0, 0.68, 0.68, 1)],
	half: [LOW_HALF],
	plate: [box(0, 0, 0, 1, THIN, 1)],
	'ramp-corner': [peak(FLOOR, [0, 0, 1])],
	// Two halves with the cut from corner to corner, because the whole has a dent.
	'ramp-inner': [
		solid([
			[[0, 0, 0], [0, 1, 0], [1, 1, 0]],
			[[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]],
			[[0, 1, 0], [1, 1, 0], [0, 1, 1]],
			[[0, 0, 1], [0, 1, 1], [1, 1, 0]],
			[[0, 0, 0], [1, 1, 0], [0, 0, 1]],
		]),
		solid([
			[[0, 0, 0], [1, 0, 0], [1, 1, 0]],
			[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
			[[1, 0, 0], [1, 1, 0], [1, 0, 1]],
			[[0, 0, 1], [1, 0, 1], [1, 1, 0]],
			[[0, 0, 0], [1, 1, 0], [0, 0, 1]],
		]),
	],
	'ramp-tip': [peak([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [0, 0, 1])],
	'gentle-low': [pulled([[0, 0], [1, 0], [0, 0.5]])],
	'gentle-high': [pulled([[0, 0], [1, 0], [1, 0.5], [0, 1]])],
	pyramid: [peak(FLOOR, [0.5, 0.5, 1])],
	slab: [box(0, 0, 0, 1, 1, 0.25)],
	beam: [box(0, 0, 0, 1, 0.5, 0.5)],
	cube: [box(0, 0, 0, 0.5, 0.5, 0.5)],
	'side-pole': [box(0.32, 0, 0, 0.68, POLE_WIDTH, 1)],
	'corner-pole': [box(0, 0, 0, POLE_WIDTH, POLE_WIDTH, 1)],
	round: [pillar(8, 0.5)],
	'stairs-corner': [LOW_HALF, box(0, 0, 0.5, 0.5, 0.5, 1)],
	'stairs-inner': [LOW_HALF, box(0, 0, 0.5, 0.5, 0.5, 1), box(0.5, 0, 0.5, 1, 0.5, 1), box(0, 0.5, 0.5, 0.5, 1, 1)],
	'corner-plate': [box(0, 0, 0, THIN, THIN, 1), box(THIN, 0, 0, 1, THIN, 1), box(0, THIN, 0, THIN, 1, 1)],
	bars: [0.125, 0.375, 0.625, 0.875].map((x) => box(x - 0.055, 0.015, 0, x + 0.055, 0.125, 1)),
	railing: [box(0, 0, 0, 0.12, 0.12, 1), box(0.88, 0, 0, 1, 0.12, 1), box(0.12, 0.02, 0.42, 0.88, 0.1, 0.54), box(0.12, 0, 0.86, 0.88, 0.12, 1)],
	slit: [box(0, 0, 0, 0.4, 1, 1), box(0.6, 0, 0, 1, 1, 1), box(0.4, 0, 0, 0.6, 1, 0.15), box(0.4, 0, 0.85, 0.6, 1, 1)],
	window: [box(0, 0, 0, 0.18, 0.3, 1), box(0.82, 0, 0, 1, 0.3, 1), box(0.18, 0, 0, 0.82, 0.3, 0.18), box(0.18, 0, 0.82, 0.82, 0.3, 1)],
	arch: arch(4),
};

const SPIKE_REACH = 0.2;
const spike = (x: number, y: number): Solid => peak([[x - SPIKE_REACH, y - SPIKE_REACH, 0], [x + SPIKE_REACH, y - SPIKE_REACH, 0], [x + SPIKE_REACH, y + SPIKE_REACH, 0], [x - SPIKE_REACH, y + SPIKE_REACH, 0]], [x, y, 0.85]);

/** By the id of the fitting. */
const FITTING_SOLIDS: Record<string, Solid[]> = {
	door: [box(0, 0.38, 0, 1, 0.62, 1), box(0.12, 0.34, 0.1, 0.88, 0.66, 0.9, 1.25)],
	hatch: [box(0, 0, 0.8, 1, 1, 1), box(0.35, 0.8, 1, 0.65, 0.9, 1.06, 0.6)],
	ladder: [...[0.05, 0.3, 0.55, 0.8].map((z) => box(0.15, 0.02, z, 0.85, 0.14, z + 0.12)), box(0.1, 0, 0, 0.2, 0.12, 1, 0.8), box(0.8, 0, 0, 0.9, 0.12, 1, 0.8)],
	storage: [box(0.1, 0.18, 0, 0.9, 0.82, 0.55), box(0.06, 0.14, 0.55, 0.94, 0.86, 0.72, 1.2)],
	workstation: [box(0.03, 0.12, 0, 0.97, 0.88, 0.55), box(0.12, 0.2, 0.55, 0.5, 0.6, 0.95, 1.4)],
	bed: [box(0.1, 0.02, 0, 0.9, 0.98, 0.3), box(0.18, 0.06, 0.3, 0.82, 0.3, 0.42, 1.7)],
	spikes: [spike(0.27, 0.27), spike(0.73, 0.27), spike(0.27, 0.73), spike(0.73, 0.73)],
	turret: [box(0.3, 0.3, 0, 0.7, 0.7, 0.45, 0.8), box(0.22, 0.25, 0.45, 0.78, 0.8, 0.85), box(0.43, -0.12, 0.58, 0.57, 0.25, 0.72, 0.5)],
	'dart-trap': [box(0.05, 0.1, 0, 0.95, 0.9, 0.9), ...[0.25, 0.5, 0.75].map((x) => box(x - 0.06, 0, 0.5, x + 0.06, 0.1, 0.62, 0.4))],
	'blade-trap': [box(0.4, 0.4, 0, 0.6, 0.6, 0.6, 0.7), box(0, 0.42, 0.45, 1, 0.58, 0.53, 1.3), box(0.42, 0, 0.45, 0.58, 1, 0.53, 1.3)],
	'electric-fence': [box(0.42, 0.42, 0, 0.58, 0.58, 1, 0.7), box(0.34, 0.34, 0.3, 0.66, 0.66, 0.42, 1.4), box(0.34, 0.34, 0.7, 0.66, 0.66, 0.82, 1.4)],
	generator: [box(0.06, 0.15, 0.08, 0.94, 0.85, 0.7), box(0.15, 0.25, 0.7, 0.4, 0.5, 0.95, 0.6)],
	battery: [box(0.08, 0.2, 0, 0.92, 0.8, 0.6), box(0.2, 0.4, 0.6, 0.32, 0.6, 0.72, 1.6), box(0.68, 0.4, 0.6, 0.8, 0.6, 0.72, 1.6)],
	relay: [box(0.42, 0.42, 0, 0.58, 0.58, 0.5, 0.7), box(0.34, 0.34, 0.5, 0.66, 0.66, 0.66, 1.2)],
	light: [box(0.44, 0.44, 0, 0.56, 0.56, 0.6, 0.5), box(0.3, 0.3, 0.6, 0.7, 0.7, 0.92, 1.3)],
	torch: [box(0.42, 0, 0.3, 0.58, 0.12, 0.42, 0.45), box(0.44, 0.1, 0.16, 0.56, 0.22, 0.62, 0.55), { ...peak([[0.34, 0.02, 0.6], [0.66, 0.02, 0.6], [0.66, 0.34, 0.6], [0.34, 0.34, 0.6]], [0.5, 0.18, 1]), shade: 1.35 }],
	campfire: [box(0.1, 0.4, 0, 0.9, 0.6, 0.18, 0.5), box(0.4, 0.1, 0, 0.6, 0.9, 0.18, 0.5), peak([[0.28, 0.28, 0.18], [0.72, 0.28, 0.18], [0.72, 0.72, 0.18], [0.28, 0.72, 0.18]], [0.5, 0.5, 0.75])],
	forge: [box(0.05, 0.1, 0, 0.95, 0.9, 0.6), box(0.2, 0.2, 0.6, 0.6, 0.7, 1, 0.8), box(0.3, 0.88, 0.12, 0.7, 0.94, 0.42, 1.9)],
	workbench: [box(0.02, 0.15, 0.5, 0.98, 0.85, 0.62, 1.15), box(0.08, 0.2, 0, 0.2, 0.8, 0.5, 0.8), box(0.8, 0.2, 0, 0.92, 0.8, 0.5, 0.8), box(0.1, 0.18, 0.62, 0.9, 0.26, 0.95, 0.9)],
	chemistry: [box(0.04, 0.15, 0, 0.96, 0.85, 0.55), box(0.18, 0.3, 0.55, 0.34, 0.46, 0.85, 1.5), box(0.5, 0.35, 0.55, 0.8, 0.6, 0.72, 0.7)],
	mixer: [box(0.2, 0.2, 0, 0.8, 0.8, 0.25, 0.6), box(0.18, 0.25, 0.25, 0.82, 0.85, 0.85), box(0.3, 0.85, 0.4, 0.7, 0.95, 0.75, 0.5)],
	'land-claim': [box(0.1, 0.1, 0, 0.9, 0.9, 0.5), box(0.25, 0.25, 0.5, 0.75, 0.75, 0.62, 1.3), box(0.46, 0.46, 0.62, 0.54, 0.54, 1, 0.6)],
	table: [box(0.04, 0.1, 0.48, 0.96, 0.9, 0.6), box(0.1, 0.16, 0, 0.2, 0.26, 0.48, 0.8), box(0.8, 0.16, 0, 0.9, 0.26, 0.48, 0.8), box(0.1, 0.74, 0, 0.2, 0.84, 0.48, 0.8), box(0.8, 0.74, 0, 0.9, 0.84, 0.48, 0.8)],
	chair: [box(0.25, 0.25, 0, 0.75, 0.75, 0.4), box(0.25, 0.25, 0.4, 0.75, 0.35, 0.95, 1.1)],
	picture: [box(0.12, 0, 0.2, 0.88, 0.07, 0.85, 0.6), box(0.2, 0.07, 0.28, 0.8, 0.1, 0.77, 1.3)],
	flag: [box(0.05, 0, 0.9, 0.95, 0.1, 0.98, 0.5), box(0.15, 0.02, 0.1, 0.85, 0.06, 0.9)],
	planter: [box(0.05, 0.2, 0, 0.95, 0.8, 0.35, 0.7), box(0.12, 0.27, 0.35, 0.88, 0.73, 0.65, 1.25)],
};

/** The form of a block or fitting as it was drawn: it faces the back and stands upright. */
export const solidsOf = (cell: number): Solid[] => (isBlock(cell) ? SHAPE_SOLIDS[SHAPES[shapeOf(cell)].id] : FITTING_SOLIDS[FITTINGS[fittingOf(cell)].id]);
