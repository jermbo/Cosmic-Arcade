// One line that always says what the next click or tap does.
import { FITTINGS } from '../../config/blocks.ts';
import type { Held } from '../../engine/build/hand.ts';
import { hand } from '../../state/build/hand.svelte.ts';
import { lines } from '../../state/build/lines.svelte.ts';
import { hands } from '../../state/build/live.svelte.ts';
import { walking } from '../../state/build/walk.svelte.ts';

/** For a mouse, and for a finger. */
type Pair = [string, string];

const HOW: Record<Held['kind'], Pair> = {
	room: ['Drag on the ground for the size.', 'Tap for a room. Pull the arrows for the size.'],
	wall: ['Drag to draw the wall, corners too. Or click where it starts.', 'Tap where the wall starts.'],
	floor: ['Drag to draw a floor.', 'Tap for a floor. Pull the arrows for the size.'],
	ramp: ['Drag to draw the way. Hold Shift where it must be flat. Or click a door or a roof.', 'Tap where it starts. Or tap a door or a roof.'],
	roof: ['Click on top of a room to cover it all. Or drag.', 'Tap on top of a room to cover it all.'],
	pillar: ['Click under a floor to hold it up. Drag for a group.', 'Tap under a floor to hold it up.'],
	fence: ['Click a flat roof to go all around it. Or drag.', 'Tap a flat roof to go all around it.'],
	door: ['Click a wall. The door makes its own hole.', 'Tap a wall. The door makes its own hole.'],
	window: ['Click a wall, or drag along it.', 'Tap a wall. Pull the arrows to make it wider.'],
	ladder: ['Click a wall. The ladder goes to the top.', 'Tap a wall. The ladder goes to the top.'],
	pit: ['Drag on the ground to dig a pit.', 'Tap the ground to dig a pit.'],
	block: ['Click to place one. Drag for more.', 'Tap to place one.'],
	earth: ['Click in a pit to put earth back.', 'Tap in a pit to put earth back.'],
	plates: ['Click a pillar. The plates go around it.', 'Tap a pillar. The plates go around it.'],
	saved: ['Click where it goes.', 'Tap where it goes.'],
	hall: ['Click the room where it starts, then the room where it ends.', 'Tap the room where it starts, then the room where it ends.'],
	stand: ['Click a ramp to fight next to it, or the side of a building.', 'Tap a ramp to fight next to it, or the side of a building.'],
};

const ADD_RAMP: Pair = ['Click where the next piece ends, or a door or a roof. Press Enter when it is done.', 'Tap the next place, a door or a roof.'];
const ADD_WALL: Pair = ['Click the next corner. Press Enter when it is done.', 'Tap the next corner.'];
const LINE: Pair = ['Click a bend, then pull its arrow for the height.', 'Tap a bend, then pull its arrow for the height.'];
const HALL: Pair = ['It follows both rooms when you move them.', 'It follows both rooms when you move them.'];
const ON_WALL: Pair = ['Click a wall to hang it there. It stays with the room.', 'Tap a wall to hang it there. It stays with the room.'];
const IN_ROOM: Pair = ['Click where it goes. To see inside a room, go down a level at the right.', 'Tap where it goes. To see inside a room, go down a level at the right.'];
const LINKED: Pair = ['It is connected. Drag a white knob to change the way.', 'It is connected. Drag a white knob to change the way.'];
const GROUP: Pair = ['Drag it to move it. Hold Alt for a copy.', 'Drag it to move it.'];
const PART: Pair = ['Drag it to move it. Hold Alt for a copy. Pull a white arrow for the size.', 'Drag it to move it. Pull a white arrow for the size.'];
const NEW_PART: Pair = ['Pull a white arrow for the size. Or build the next one.', 'Pull a white arrow for the size.'];
const NOTHING: Pair = ['Click a part or a building. Click it again for less. Drag on the ground to take a group.', 'Tap a part or a building. Tap it again for less.'];
const ERASE: Pair = ['Click a block to remove it. Drag to remove many.', 'Tap a block to remove it.'];
const WALK: Pair = ['Click the floor where you want to stand. To start inside, go down a level at the right.', 'Tap the floor where you want to stand.'];
const LOOK: Pair = ['Drag to move. Drag with the right button to turn. The wheel zooms.', 'Drag to move the view.'];

function find(): Pair {
	const { live } = hands;
	const { tool, held } = hand;
	if (walking.isPlacing) return WALK;
	if (lines.isAdding) return live?.recipe.kind === 'wall' ? ADD_WALL : ADD_RAMP;
	if (tool === 'look') return LOOK;
	if (tool === 'erase') return ERASE;
	if (live?.recipe.kind === 'hall') return HALL;
	if (live?.recipe.kind === 'ramp') return live.recipe.link ? LINKED : LINE;
	if (live && tool === 'select') return live.recipe.kind === 'group' ? GROUP : PART;
	if (tool === 'select') return NOTHING;
	if (tool === 'build' && 'fitting' in held && FITTINGS[held.fitting].group !== 'trap') return FITTINGS[held.fitting].sticks ? ON_WALL : IN_ROOM;
	return live ? NEW_PART : HOW[held.kind];
}

export const hintFor = (isWide: boolean): string => hands.note || find()[isWide ? 0 : 1];
