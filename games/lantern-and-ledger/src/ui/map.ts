/** Draws the map in ink: the rooms you have seen, and dashed lines where a way goes on. */
import { HEADINGS, STEPS } from '../core/compass.ts';
import { neighbour, type Room } from '../core/dungeon.ts';
import type { Run } from '../core/run.ts';

const CELL = 60;
const HALF_ROOM = 20;
const GAP = CELL / 2 - HALF_ROOM;

export function drawMap(run: Run): string {
	const { dungeon, room: here } = run;
	const seen = dungeon.rooms.filter((room) => room.isSeen);
	const isInSight = (room: Room) => HEADINGS.some((heading) => here.walls[heading] === 'arch' && neighbour(dungeon, here, heading) === room);
	const rooms = seen.map((room) => drawRoom(run, room)).join('');
	const foes = dungeon.rooms.filter((room) => room.foe && (room.isSeen || isInSight(room)));
	const { left, top, width, height } = frame([...seen, ...foes]);
	return `<svg class="map__drawing" viewBox="${left} ${top} ${width} ${height}" role="img" aria-label="Map of the rooms you have seen">
		<g class="map__ink">${rooms}${foes.map(drawFoe).join('')}</g>
		<path class="map__marker" d="M0 -10 L6.5 8 L0 4 L-6.5 8 z" transform="translate(${here.x * CELL} ${here.y * CELL}) rotate(${-run.heading * 90})" />
	</svg>`;
}

/** Shows at least three rooms by three, so the drawing does not jump in size at the start. */
function frame(rooms: Room[]) {
	const range = (values: number[]) => {
		const [low, high] = [Math.min(...values), Math.max(...values)];
		const spare = Math.max(0, 2 - (high - low)) / 2;
		return { from: low - spare, to: high + spare };
	};
	const [x, y] = [range(rooms.map((room) => room.x)), range(rooms.map((room) => room.y))];
	const margin = 0.62;
	return {
		left: (x.from - margin) * CELL, top: (y.from - margin) * CELL,
		width: (x.to - x.from + margin * 2) * CELL, height: (y.to - y.from + margin * 2) * CELL,
	};
}

function drawRoom({ dungeon }: Run, room: Room): string {
	const [x, y] = [room.x * CELL, room.y * CELL];
	const ways = HEADINGS.filter((heading) => room.walls[heading] === 'arch').map((heading) => {
		const [stepX, stepY] = STEPS[heading];
		const isKnown = neighbour(dungeon, room, heading)?.isSeen;
		const [startX, startY] = [x + stepX * HALF_ROOM, y + stepY * HALF_ROOM];
		const lines = [-5, 5].map((side) => `M${startX + stepY * side} ${startY + stepX * side} l${stepX * GAP} ${stepY * GAP}`).join(' ');
		return `<path ${isKnown ? '' : 'class="map__guess"'} d="${lines}" />`;
	});
	const signs = [
		room.chest && !room.chest.isOpen ? `<path d="M${x - 15} ${y + 15} v-7 q5 -5 10 0 v7 z M${x - 15} ${y + 9} h10" />` : '',
		room.walls.includes('shrine') && !room.isShrineUsed ? `<path d="M${x + 10} ${y + 15} v-6 M${x + 10} ${y + 6} q-3 -3 0 -7 q3 4 0 7" />` : '',
		room.walls.includes('home') ? `<path d="M${x - 5} ${y + HALF_ROOM} v8 h10 v-8 M${x - 5} ${y + HALF_ROOM + 4} h10" />` : '',
	];
	return `<rect x="${x - HALF_ROOM}" y="${y - HALF_ROOM}" width="${HALF_ROOM * 2}" height="${HALF_ROOM * 2}" />${ways.join('')}${signs.join('')}`;
}

const drawFoe = ({ x, y }: Room) => `<path class="map__foe" d="M${x * CELL - 5} ${y * CELL - 15} l10 10 M${x * CELL + 5} ${y * CELL - 15} l-10 10" />`;
