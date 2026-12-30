// The theme, the block numbers, the size of a step and the saved parts.
import { DEFAULT_DATA } from '../config/blocks.ts';
import type { GameData, NumberKey } from '../config/blocks.ts';
import type { Part } from '../engine/edit.ts';
import type { Settings, Theme } from '../engine/save.ts';
import { loadSettings, saveSettings } from './storage.ts';

let current = $state.raw<Settings>(loadSettings());
let isFull = $state(false);

export function changeSettings(next: Partial<Settings>) {
	current = { ...current, ...next };
	isFull = !saveSettings(current);
}

function changeData(change: (data: GameData) => void) {
	const data = structuredClone(current.data);
	change(data);
	changeSettings({ data });
}

export const settings = {
	get all(): Settings {
		return current;
	},
	get theme(): Theme {
		return current.theme;
	},
	get data(): GameData {
		return current.data;
	},
	get tripSize(): number {
		return current.tripSize;
	},
	get lookSpeed(): number {
		return current.lookSpeed;
	},
	get parts(): Part[] {
		return current.parts;
	},
	/** The browser has no room left, so the last change is not saved. */
	get isFull(): boolean {
		return isFull;
	},
	reportFull: (full: boolean) => (isFull = full),
	setTheme: (theme: Theme) => changeSettings({ theme }),
	setTripSize: (tripSize: number) => changeSettings({ tripSize }),
	setLookSpeed: (lookSpeed: number) => changeSettings({ lookSpeed }),
	setNumber: (material: number, key: NumberKey, value: number) => changeData((data) => (data.materials[material][key] = value)),
	setRule: (key: 'fittingBreakCost' | 'jumpGap' | 'rageFall' | 'meleeReach' | 'hordeEvery', value: number) => changeData((data) => (data[key] = value)),
	setRange: (id: string, value: number) => changeData((data) => (data.ranges[id] = value)),
	resetData: () => changeSettings({ data: structuredClone(DEFAULT_DATA) }),
	addPart: (part: Part) => changeSettings({ parts: [...current.parts, part] }),
	removePart: (part: Part) => changeSettings({ parts: current.parts.filter((other) => other !== part) }),
};
