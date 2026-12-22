import { CAST, MANAGER_LIST, WORKERS, type CastMember, type WorkerId } from '#catalog';
import type { GameState } from '../../game/types.ts';

// Who sits where in the office. The scene is 400 units wide, and its height follows the room.

export const SCENE_WIDTH = 400;

export interface Seat {
	x: number;
	y: number;
	scale: number;
}

export interface Figure extends Seat {
	key: string;
	person: CastMember;
	standing: boolean;
	delay: number;
	/** The first figure of a kind carries the count and the name for effects. */
	worker?: WorkerId;
	count?: number;
}

export interface Floor {
	height: number;
	/** Where the floor starts. */
	top: number;
	boss: Seat;
	seats: Seat[];
}

const COLUMNS = [43, 106, 169, 232, 295, 358];

export function floorFor(width: number, height: number): Floor {
	const viewHeight = Math.min(540, Math.max(176, (SCENE_WIDTH * height) / Math.max(1, width)));
	const top = Math.round(Math.max(74, viewHeight * 0.4));
	const room = viewHeight - top;
	const rows = room >= 245 ? 4 : room >= 170 ? 3 : 2;
	const first = top + (rows === 2 ? 36 : 40);
	const last = viewHeight - 8;
	const boss = { x: 200, y: last, scale: rows === 2 ? 1.12 : 1.24 };

	const seats: Seat[] = [];
	// Front rows come first, and each row fills from the middle out.
	for (let row = rows - 1; row >= 0; row--) {
		const depth = row / (rows - 1);
		const y = first + (last - first) * depth;
		const scale = 0.76 + depth * 0.22;
		const shift = row % 2 === rows % 2 ? 0 : 12;
		const columns = row === rows - 1 ? [0, 1, 4, 5] : [2, 3, 1, 4, 0, 5];
		for (const column of columns) {
			// Seats close to the founder stay free in the front row.
			const x = row === rows - 1 ? [40, 112, 0, 0, 288, 360][column] : COLUMNS[column] + (column < 3 ? shift : -shift);
			seats.push({ x, y, scale });
		}
	}
	return { height: viewHeight, top, boss, seats };
}

/** The figures in the office. Each kind of worker has at least one, and crowds share the rest. */
export function figures(game: GameState, floor: Floor): Figure[] {
	const managers = MANAGER_LIST.filter((manager) => manager.id in game.managers);
	const kinds = WORKERS.filter((worker) => game.workers[worker.id] > 0);
	const free = floor.seats.length - managers.length;
	const shares = new Map<WorkerId, number>(kinds.map((worker) => [worker.id, 1]));
	let left = free - kinds.length;
	while (left > 0) {
		// The kind with the most people for each figure gets the next seat.
		const next = kinds
			.filter((worker) => shares.get(worker.id)! < game.workers[worker.id])
			.sort((a, b) => game.workers[b.id] / shares.get(b.id)! - game.workers[a.id] / shares.get(a.id)!)[0];
		if (!next) break;
		shares.set(next.id, shares.get(next.id)! + 1);
		left -= 1;
	}

	// One of each kind sits near the front, and the rest fill in behind them.
	const queue: Omit<Figure, keyof Seat | 'delay'>[] = [];
	for (const worker of kinds) {
		queue.push({ key: `${worker.id}-0`, person: CAST[worker.cast], standing: false, worker: worker.id, count: game.workers[worker.id] });
	}
	for (const manager of managers) queue.push({ key: manager.id, person: CAST[manager.cast], standing: true });
	for (let copy = 1; queue.length < floor.seats.length; copy++) {
		const more = kinds.filter((worker) => shares.get(worker.id)! > copy);
		if (more.length === 0) break;
		for (const worker of more) queue.push({ key: `${worker.id}-${copy}`, person: vary(CAST[worker.cast], copy), standing: false });
	}

	return queue.slice(0, floor.seats.length).map((figure, index) => ({ ...figure, ...floor.seats[index], delay: (index * 0.37) % 1.1 }));
}

/** More people of one kind look a little different from the first one. */
function vary(person: CastMember, copy: number): CastMember {
	const hairs = ['tuft', 'curls', 'bob', 'flat', 'bun', 'long', 'spikes'] as const;
	return {
		...person,
		skin: (((person.skin + copy - 1) % 3) + 1) as 1 | 2 | 3,
		hairTone: (((person.hairTone + Math.floor(copy / 2)) % 3) + 1) as 1 | 2 | 3,
		hair: person.shirt === 'bot' ? person.hair : hairs[(hairs.indexOf('tuft') + copy * 3) % hairs.length],
	};
}
