// Parts that go well with the live one. One tap puts them in place, and they stay with it.
import { Plan } from '../../engine/build/area.ts';
import { boxOf } from '../../engine/build/box.ts';
import { connected } from '../../engine/build/connect.ts';
import type { Goal } from '../../engine/build/connect.ts';
import { isPlace } from '../../engine/build/hall.ts';
import { lineRecipe, recipeOf } from '../../engine/build/hand.ts';
import { opposite, turnsOf, WAYS } from '../../engine/build/lane.ts';
import { gridWith, onStilts } from '../../engine/build/live.ts';
import { areasOf, fitBox, laneOf } from '../../engine/build/recipe.ts';
import type { Fit, Kind, Recipe } from '../../engine/build/recipe.ts';
import { standBeside, standBy } from '../../engine/build/stand.ts';
import type { Live, Rider } from '../../engine/build/world.ts';
import { GROUND } from '../../engine/grid.ts';
import { hand } from './hand.svelte.ts';
import { halls } from './halls.svelte.ts';
import { lines, NO_WAY } from './lines.svelte.ts';
import { hands } from './live.svelte.ts';
import { stands } from './stands.svelte.ts';

export interface Suggestion {
	name: string;
	/** False for the one that takes something away. */
	isAdding: boolean;
	act: () => void;
}

/** How wide the platform at the end of a ramp is. */
const PLATFORM = 5;
const FRONT = 2;
/** How high the button puts a part. The player can change it. */
const STILTS = 5;

const suggestions = $derived.by((): Suggestion[] => {
	const { live, isDrawing } = hands;
	if (!live || isDrawing || lines.isAdding) return [];
	const { kind } = live.recipe;
	if (kind === 'ramp') return forRamp(live);
	if (kind === 'stand') return forStand(live);
	return kind === 'wall' || kind === 'hall' ? [] : forBuilding(live);
});

function forRamp({ recipe, riders }: Live): Suggestion[] {
	const isLong = recipe.points!.length > 1;
	const beside = isLong && !riders.some((rider) => rider.recipe.kind === 'stand') ? [{ name: 'Fighting spot next to it', isAdding: true, act: addStand(() => standBy(hands.grid.size, hand.now, recipe)) }] : [];
	if (recipe.link) return [...beside, { name: 'Let go of the building', isAdding: false, act: () => hands.change((live) => ({ ...live, host: null, recipe: fitBox({ ...live.recipe, link: undefined, sketch: undefined }) })) }];
	return recipe.points!.at(-1)!.z > GROUND ? [...beside, { name: 'Platform at the end', isAdding: true, act: addPlatform }] : beside;
}

function forStand({ recipe }: Live): Suggestion[] {
	return [...(stands.isUsed(recipe) ? [] : [{ name: 'I fight here on horde night', isAdding: true, act: () => stands.use(recipe) }]), ...toAnotherRoom()];
}

const toAnotherRoom = (): Suggestion[] => ([...hands.now.world.built.values()].some(({ recipe }) => isPlace(recipe.kind)) ? [{ name: 'Hallway', isAdding: true, act: startHall }] : []);

/** The hallway starts at the live part. The next click says where it ends. */
function startHall() {
	const id = hands.live?.id;
	if (id === undefined) return;
	hands.letGo();
	hand.take({ kind: 'hall' });
	halls.startFrom(id);
}

function forBuilding(live: Live): Suggestion[] {
	const { recipe, riders } = live;
	const { box, kind, areas } = recipe;
	const has = (...kinds: Kind[]) => riders.some((rider) => kinds.includes(rider.recipe.kind));
	const isRoom = kind === 'room';
	const hasDeck = isRoom || (kind === 'floor' && box.z0 > GROUND);
	// The front wall. A plan with a bend has its front at the lowest row.
	const front = Plan.of(areasOf(recipe)).cells.filter(({ y }) => y === box.y1).sort((a, b) => a.x - b.x);
	const middle = front[front.length >> 1] ?? { x: box.x0, y: box.y1 };
	const onTop = { ...box, z0: box.z1 + 1, z1: box.z1 + 1 };
	const found: Suggestion[] = [];
	if ((isRoom || kind === 'floor') && box.z0 === GROUND) found.push({ name: 'On stilts', isAdding: true, act: () => hands.change((now) => onStilts(hands.now.world.grid, now, STILTS)) });
	if (isRoom && !has('door')) found.push({ name: 'Door', isAdding: true, act: addRider(recipeOf(hand.now, 'door', boxOf({ ...middle, z: box.z0 }), { turn: FRONT }), 'side') });
	if (isRoom && !has('roof', 'fence')) found.push({ name: 'Roof', isAdding: true, act: addRider(recipeOf(hand.now, 'roof', onTop, { turn: 0, areas }), 'top') });
	if (hasDeck && !has('roof', 'fence')) found.push({ name: 'Fence on top', isAdding: true, act: addRider(recipeOf(hand.now, 'fence', onTop, { turn: 0, areas }), 'top') });
	const door = kind === 'door' ? recipe : riders.find((rider) => rider.recipe.kind === 'door')?.recipe;
	const hasWay = (isDoor: boolean) => riders.some(({ recipe: { kind, link } }) => (kind === 'ramp' || kind === 'ladder') && link?.isDoor === isDoor);
	if (door && door.box.z0 > GROUND && !hasWay(true)) {
		const goal = goalBeside({ x: door.box.x0, y: door.box.y0 }, door.turn, door.box.z0, true);
		found.push({ name: 'Ramp to the door', isAdding: true, act: addRamp(goal) }, { name: 'Ladder to the door', isAdding: true, act: addRider(ladderTo(goal), 'way') });
	}
	if (hasDeck && !has('roof') && !hasWay(false)) {
		const beside = front.length > 3 ? front[front.length - 2] : middle;
		found.push({ name: 'Ramp to the top', isAdding: true, act: addRamp(goalBeside(beside, FRONT, box.z1 + 1, false)) });
	}
	if (isRoom && !has('stand')) found.push({ name: 'Fighting spot', isAdding: true, act: addStand(() => standBeside(hands.grid, hand.now, recipe)) });
	if (hasDeck) found.push(...toAnotherRoom());
	return found;
}

const addRider = (recipe: Recipe, fit: Fit) => () => hands.change((live) => ({ ...live, riders: [...live.riders, { id: hands.freshId(), recipe, fit }] }));

const goalBeside = (at: { x: number; y: number }, out: number, z: number, isDoor: boolean): Goal => ({ x: at.x + WAYS[out][0], y: at.y + WAYS[out][1], z, turn: opposite(out), isDoor });

const ladderTo = (goal: Goal): Recipe => recipeOf(hand.now, 'ladder', { ...boxOf(goal), z0: GROUND }, { turn: goal.turn, link: goal, hasLegs: true });

const addStand = (make: () => Recipe | null) => () => {
	const recipe = make();
	if (!recipe) return void (hands.note = 'There is no room for a fighting spot here.');
	addRider(recipe, 'way')();
	stands.useFirst(recipe);
};

const addRamp = (goal: Goal) => () => {
	const { live, now } = hands;
	if (!live) return;
	const ramp = lineRecipe(hand.now, 'ramp', hand.now.styleOf('ramp'), [{ x: 0, y: 0, z: GROUND }]);
	const made = connected(gridWith(now.world.grid, live.recipe), ramp, [goal]);
	if (made) addRider(fitBox(made), 'way')();
	else hands.note = NO_WAY;
};

/** A floor right behind the end of the ramp. When the player lifts it, the ramp goes along. */
function addPlatform() {
	const { live, now } = hands;
	if (!live) return;
	const { size } = now.world.grid;
	const { recipe } = live;
	const end = recipe.points!.at(-1)!;
	const way = turnsOf(laneOf(recipe)).at(-1) ?? recipe.turn;
	const [dx, dy] = WAYS[way];
	const half = PLATFORM >> 1;
	const middle = { x: end.x + dx * (half + 1), y: end.y + dy * (half + 1) };
	if (middle.x < half || middle.y < half || middle.x + half >= size || middle.y + half >= size) {
		hands.note = 'The plot ends here. There is no room for a platform.';
		return;
	}
	const link = { x: end.x, y: end.y, z: end.z, turn: way, isDoor: false };
	const floor = recipeOf(hand.now, 'floor', { x0: middle.x - half, y0: middle.y - half, z0: end.z - 1, x1: middle.x + half, y1: middle.y + half, z1: end.z - 1 });
	const ramp: Rider = { id: live.id, fit: 'way', recipe: { ...recipe, link, sketch: recipe.points } };
	hands.act({ world: now.world, live: hands.newLive(floor, { riders: [ramp] }) });
}

export const suggesting = {
	get all(): Suggestion[] {
		return suggestions;
	},
};
