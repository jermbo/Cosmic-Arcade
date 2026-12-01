import { newCompany, SAVE_VERSION } from './company.ts';
import type { GameState } from './types.ts';

export interface SaveFile {
	game: GameState;
	/** The clock time of the save, in milliseconds. */
	savedAt: number;
}

export type ReadSave = { ok: true; save: SaveFile } | { ok: false; reason: string };

export function writeSave(game: GameState, savedAt: number): string {
	return JSON.stringify({ game, savedAt } satisfies SaveFile);
}

/** Checks a stored text. A save of a different version is not read: that company starts fresh. */
export function readSave(text: string): ReadSave {
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return { ok: false, reason: 'The save is not readable text.' };
	}
	const save = value as Partial<SaveFile> | null;
	if (save?.game?.version !== SAVE_VERSION) {
		return { ok: false, reason: `The save has version "${save?.game?.version}", and the game reads version ${SAVE_VERSION}.` };
	}
	if (typeof save.savedAt !== 'number' || !hasShape(save.game, newCompany('', 0))) {
		return { ok: false, reason: 'The save is missing parts of a company.' };
	}
	return { ok: true, save: { game: save.game, savedAt: save.savedAt } };
}

/** True when each field of the model is in the value, with the same kind of content. */
function hasShape(value: unknown, model: object): boolean {
	if (typeof value !== 'object' || value === null) return false;
	return Object.entries(model).every(([key, expected]) => {
		const found = (value as Record<string, unknown>)[key];
		if (expected === null) return found !== undefined;
		if (Array.isArray(expected)) return Array.isArray(found);
		if (typeof expected === 'object') return hasShape(found, expected);
		if (typeof expected === 'number') return Number.isFinite(found);
		return typeof found === typeof expected;
	});
}
