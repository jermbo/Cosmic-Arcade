// The path that the player draws for the zombies, point by point. It is only a plan until "Build it".
import type { Grid, Spot } from '../engine/grid.ts';
import { isProblem, planPath, putPath } from '../engine/path.ts';
import type { PathEdge, PathPlan, PathProblem, PathStyle } from '../engine/path.ts';
import type { Place } from '../map/map-camera.ts';
import { ask } from '../worker/client.ts';
import { store } from './designs.svelte.ts';
import { settings } from './settings.svelte.ts';
import { workspace } from './workspace.svelte.ts';

let points = $state.raw<Spot[]>([]);
let width = $state(1);
let edge = $state<PathEdge>('open');
let message = $state('');
let isBuilding = $state(false);

const style = $derived<PathStyle>({ material: workspace.material, later: workspace.upgradeTo ?? workspace.material, width, edge });
const plan = $derived(points.length > 1 ? planPath(store.grid, points, style) : null);
const goodPlan = $derived<PathPlan | null>(plan && !isProblem(plan) ? plan : null);
const preview = $derived(goodPlan && putPath(store.grid, goodPlan));

function problemText(problem: PathProblem): string {
	if (problem.kind === 'too-steep') return `Too steep: a ramp goes up 1 block for each step. Tap ${problem.missing} further away, or use a level that is closer.`;
	if (problem.kind === 'crosses') return 'The path crosses itself too close. Leave 3 levels between the two parts.';
	return 'The path leaves the plot at the top or at the bottom.';
}

/** Call when the base changes in another way. */
function clear() {
	points = [];
	message = '';
}

export const pathing = {
	get points(): Spot[] {
		return points;
	},
	get plan(): PathPlan | null {
		return goodPlan;
	},
	/** The base with the path in it. Null when there is no path yet. */
	get preview(): Grid | null {
		return preview;
	},
	/** What is wrong with the last tap, or with the path at this width. */
	get message(): string {
		return message || (plan && isProblem(plan) ? problemText(plan) : '');
	},
	get width(): number {
		return width;
	},
	set width(next: number) {
		width = next;
	},
	get edge(): PathEdge {
		return edge;
	},
	set edge(next: PathEdge) {
		edge = next;
	},
	get isBuilding(): boolean {
		return isBuilding;
	},

	/** Adds a point on the open layer. */
	tap({ x, y }: Place) {
		const point = { x, y, z: workspace.layer };
		const next = [...points, point];
		const problem = next.length > 1 ? planPath(store.grid, next, style) : null;
		message = problem && isProblem(problem) ? problemText(problem) : '';
		if (!message) points = next;
	},
	takeBack() {
		points = points.slice(0, -1);
		message = '';
	},
	clear,
	/** `way` is where zombies walk now, so no new pillar closes it. */
	async build(way: number[]) {
		if (!goodPlan) return;
		const { grid } = store;
		isBuilding = true;
		const result = await ask('path', grid, points, style, workspace.stage, settings.data, way);
		isBuilding = false;
		if (!result || grid !== store.grid) return;
		store.edit(result.grid);
		points = [];
		const pillars = result.pillars ? ` with ${result.pillars} ${result.pillars === 1 ? 'pillar' : 'pillars'}` : '';
		message = result.left ? `Built${pillars}, but ${result.left} blocks still need support.` : `Built${pillars}.`;
	},
};
