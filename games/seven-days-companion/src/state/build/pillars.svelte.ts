// Pillars that come by themselves, under the live part and under the part that the player draws.
import { materialOfPart } from '../../engine/build/change.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import { walkwayOf } from '../../engine/build/walkway.ts';
import { NO_CELLS, overlayOf, withCells, withSupports } from '../../engine/build/world.ts';
import type { Live, World } from '../../engine/build/world.ts';
import type { Grid } from '../../engine/grid.ts';
import { ask } from '../../worker/client.ts';
import { settings } from '../settings.svelte.ts';
import { workspace } from '../workspace.svelte.ts';
import { aiming } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { hands } from './live.svelte.ts';

type Supports = ReadonlyMap<number, number>;
type Wanted = Pick<Live, 'id' | 'recipe' | 'riders'>;

/** The last part that got its answer, so the answer does not ask the question again. */
let done: { recipe: Recipe; grid: Grid } | null = null;

const isSame = (a: Supports, b: Supports) => a.size === b.size && [...a].every(([key, value]) => b.get(key) === value);

/** The cells that must be filled under a part. The way over every ramp stays free. */
async function findSupports(base: World, wanted: Wanted): Promise<Supports | null> {
	const grid = withCells(base.grid, overlayOf(base, { ...wanted, supports: NO_CELLS }).cells);
	const all = [wanted.recipe, ...wanted.riders.map((rider) => rider.recipe), ...[...base.built.values()].map((part) => part.recipe)];
	const free = all.flatMap((recipe) => walkwayOf(grid.size, recipe));
	const material = materialOfPart(wanted.recipe) ?? workspace.material;
	const answer = await ask('pillars', grid, material, 'last', settings.data, free);
	if (!answer) return null;
	const supports = new Map<number, number>();
	answer.grid.cells.forEach((cell, index) => cell !== grid.cells[index] && supports.set(index, cell));
	return supports;
}

async function holdDraft(recipe: Recipe) {
	const supports = await findSupports(hands.world, { id: 0, recipe, riders: [] });
	if (supports && aiming.draft?.recipe === recipe && !isSame(aiming.draft.supports, supports)) aiming.holdDraft(supports);
}

async function holdLive(live: Live, world: World) {
	const supports = await findSupports(world, live);
	if (!supports) return;
	const { now } = hands;
	done = { recipe: live.recipe, grid: world.grid };
	if (now.live?.recipe === live.recipe && now.world.grid === world.grid) putUnder(now.live, now.world, supports);
	// The player went on before the answer came.
	else if (!now.live && supports.size && now.world.built.get(live.id)?.recipe === live.recipe) hands.complete({ world: withSupports(now.world, supports, live.id), live: null });
}

function putUnder(live: Live, world: World, supports: Supports) {
	if (isSame(live.supports, supports)) return;
	const next = { world, live: { ...live, supports } };
	if (hands.isDrawing) hands.show(next);
	else hands.complete(next);
}

/** Call in an effect of the Build screen. */
export function watchPillars() {
	const { world, live } = hands.now;
	const { draft } = aiming;
	if (!hand.hasAutoPillars) {
		if (live?.supports.size && !live.source && !hands.isDrawing) putUnder(live, world, NO_CELLS);
		return;
	}
	if (draft && hands.isDrawing) void holdDraft(draft.recipe);
	else if (live && !live.source && !(done?.recipe === live.recipe && done.grid === world.grid)) void holdLive(live, world);
}
