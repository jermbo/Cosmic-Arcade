// The versions of a base: the first one, its forks, and the forks of those.
import type { Growth } from './growth.ts';
import { MAX_NAME } from './save.ts';
import type { Design } from './save.ts';

/** A base with all its horde days, the first one first. */
export interface Line {
	id: string;
	name: string;
	days: Design[];
}

/** The base that this one was copied from. Null for a first base, and when the first one is deleted. */
export function parentOf(lines: Line[], line: Line): Line | null {
	const origins = new Set(line.days.map((day) => day.forkOf));
	return lines.find((other) => other.id !== line.id && other.days.some((day) => origins.has(day.id))) ?? null;
}

function rootOf(lines: Line[], line: Line): Line {
	let root = line;
	// A list from another browser could go in a circle, so it never takes more steps than there are bases.
	for (let step = 0; step < lines.length; step++) {
		const parent = parentOf(lines, root);
		if (!parent) break;
		root = parent;
	}
	return root;
}

/** All bases with the same first one. The first one is on top, then the others by age. */
export function familyOf(lines: Line[], line: Line): Line[] {
	const root = rootOf(lines, line);
	const others = lines.filter((other) => other.id !== root.id && rootOf(lines, other).id === root.id);
	return [root, ...others.reverse()];
}

const LETTERS = 'BCDEFGHIJKLMNOPQRSTUVWXYZ';

/** "Tower" gives "Tower B", and then "Tower C". A fork of "Tower B" is "Tower C" too. */
export function forkName(lines: Line[], line: Line): string {
	const isLettered = / [B-Z]$/.test(line.name) && parentOf(lines, line) !== null;
	const plain = (isLettered ? line.name.slice(0, -2) : line.name).slice(0, MAX_NAME - 5);
	const taken = new Set(lines.map((other) => other.name));
	const letter = [...LETTERS].find((next) => !taken.has(`${plain} ${next}`));
	return `${plain} ${letter ?? 'copy'}`;
}

/** The day of another version that fits best: the same day, or else the last one. */
export const sameDayOf = (line: Line, day: number): Design => line.days.find((design) => design.day === day) ?? line.days.at(-1)!;

export const countChanges = (growth: Growth): number => growth.added.length + growth.upgraded.length + growth.removed.length + growth.dug.length;
