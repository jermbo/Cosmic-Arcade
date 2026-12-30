// How the player looks at a base: the view, the level, the material, and what they turned on to see. None of it is saved.
import { MapCamera } from '../map/map-camera.ts';
import type { Stage } from '../engine/cell.ts';
import { GROUND, LAYERS } from '../engine/grid.ts';
import { look } from './look.svelte.ts';
import { router } from './router.svelte.ts';
import type { Screen } from './router.svelte.ts';

/** `both` needs a wide screen, and `sides` is only in Construction. */
export type View = 'map' | 'model' | 'both' | 'sides';

let material = $state(0);
/** The material for later. Null when no upgrade is planned. */
let upgradeTo = $state<number | null>(null);
let layer = $state(GROUND);
/** Each screen keeps the view that the player chose. */
let views = $state.raw<Partial<Record<Screen, View>>>({});
let stage = $state<Stage>('last');
let showsStability = $state(false);
/** Hides the levels above the open one. In Build, the hand then works on that level. */
let isCut = $state(false);
/** Shows the route of the zombies while the player designs. */
let showsRoute = $state(false);
/** Marks what is new since the last horde. */
let showsGrowth = $state(false);
/** Shows the reach of the traps. */
let showsRanges = $state(false);

/** Build opens in 3D and the guide on the plan. On a wide screen, both fit, except in Build: there the 3D view gets all the room. */
const viewNow = $derived.by((): View => {
	const chosen = views[router.screen];
	if (chosen && (chosen !== 'both' || look.isWide)) return chosen;
	if (router.screen !== 'build' && look.isWide) return 'both';
	return router.screen === 'construction' ? 'map' : 'model';
});

/** Build and Test look at the same place of the plan. */
export const planCamera = new MapCamera();

export const workspace = {
	get material(): number {
		return material;
	},
	set material(next: number) {
		material = next;
		if (upgradeTo !== null && upgradeTo <= next) upgradeTo = null;
	},
	get upgradeTo(): number | null {
		return upgradeTo;
	},
	set upgradeTo(next: number | null) {
		upgradeTo = next;
	},
	get layer(): number {
		return layer;
	},
	set layer(next: number) {
		layer = Math.max(0, Math.min(LAYERS - 1, next));
	},
	get view(): View {
		return viewNow;
	},
	set view(next: View) {
		views = { ...views, [router.screen]: next };
	},
	/** For what makes sense only in 3D. */
	showModel() {
		if (viewNow !== 'both') this.view = 'model';
	},
	get stage(): Stage {
		return stage;
	},
	set stage(next: Stage) {
		stage = next;
	},
	get showsStability(): boolean {
		return showsStability;
	},
	set showsStability(next: boolean) {
		showsStability = next;
	},
	/** True when the 3D view hides the layers above the open one. */
	get isCut(): boolean {
		return isCut;
	},
	set isCut(next: boolean) {
		isCut = next;
	},
	get showsRoute(): boolean {
		return showsRoute;
	},
	set showsRoute(next: boolean) {
		showsRoute = next;
	},
	get showsRanges(): boolean {
		return showsRanges;
	},
	set showsRanges(next: boolean) {
		showsRanges = next;
	},
	get showsGrowth(): boolean {
		return showsGrowth;
	},
	set showsGrowth(next: boolean) {
		showsGrowth = next;
	},
	/** For a new design: the old layer means nothing there. */
	reset() {
		layer = GROUND;
		isCut = false;
	},
};
