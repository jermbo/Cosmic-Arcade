// What the open base is compared with: the last horde, the base that it was forked from, or another version.
import { finished, growthOf } from '../engine/growth.ts';
import type { Growth } from '../engine/growth.ts';
import { resizeGrid } from '../engine/grid.ts';
import type { Design } from '../engine/save.ts';
import { parentOf, sameDayOf } from '../engine/versions.ts';
import type { Line } from '../engine/versions.ts';
import { store } from './designs.svelte.ts';

/** The base that the player chose to compare with. Null leaves the choice to the app. */
let chosenId = $state<string | null>(null);

const openLine = $derived(store.family.find((line) => line.id === store.open.line)!);
const others = $derived(store.family.filter((line) => line.id !== store.open.line));
const parent = $derived(parentOf(store.family, openLine));

/** A chosen version, or the last horde, or the base that this one comes from. */
const other = $derived.by((): Design | null => {
	const chosen = others.find((line) => line.id === chosenId);
	if (chosen) return sameDayOf(chosen, store.open.day);
	return store.dayBefore ?? (parent && sameDayOf(parent, store.open.day));
});
const isLastHorde = $derived(other !== null && other === store.dayBefore);

const difference = $derived.by((): Growth | null => {
	if (!other) return null;
	// The next horde starts from the base with its upgrades done. Two versions compare as they are.
	const grid = isLastHorde ? finished(other.grid) : other.grid;
	return growthOf(resizeGrid(grid, store.grid.size).grid, store.grid);
});

export const versions = {
	/** All versions but the open one. */
	get others(): Line[] {
		return others;
	},
	get openLine(): Line {
		return openLine;
	},
	/** The base that the open one is a fork of. */
	get parent(): Line | null {
		return parent;
	},
	/** The version for the table side by side: the chosen one, or the first base, or any other one. */
	get compared(): Line | null {
		return others.find((line) => line.id === chosenId) ?? parent ?? others[0] ?? null;
	},
	/** The design to compare with. Null for a base with one day and no forks. */
	get other(): Design | null {
		return other;
	},
	get otherName(): string {
		if (!other) return '';
		return isLastHorde ? `day ${other.day}` : other.name;
	},
	get difference(): Growth | null {
		return difference;
	},
	/** Null goes back to what the app would choose. */
	compareWith: (line: Line | null) => (chosenId = line?.id ?? null),
};
