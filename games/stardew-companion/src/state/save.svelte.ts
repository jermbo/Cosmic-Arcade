// The one save of the app. Every change goes through here and into localStorage.
import type { Farm } from '../core/farm.ts';
import { newPlan } from '../core/plan.ts';
import type { Plan } from '../core/plan.ts';
import { mergeFarms, newSave, NO_FARM, readSave, SAVE_KEY } from '../core/save.ts';
import type { Save, Sound, Theme } from '../core/save.ts';
import type { Season } from '../core/types.ts';

/** `damaged` holds the text of a save that the app could not read, so the player can keep a copy. */
const loaded = load();
let save = $state.raw<Save>(loaded.save);
let damaged = $state<string | null>(loaded.damaged);
let isFull = $state(false);

function load(): { save: Save; damaged: string | null } {
	const text = localStorage.getItem(SAVE_KEY);
	if (text === null) return { save: newSave(), damaged: null };
	const read = readSave(text);
	return read.ok ? { save: read.save, damaged: null } : { save: newSave(), damaged: text };
}

function change(next: Partial<Save>) {
	save = { ...save, ...next };
	// A save that cannot be read stays as it is, until the player says to start again.
	if (damaged !== null) return;
	try {
		localStorage.setItem(SAVE_KEY, JSON.stringify(save));
		isFull = false;
	} catch {
		isFull = true;
	}
}

// Another tab changed the save.
window.addEventListener('storage', (event) => {
	if (event.key !== SAVE_KEY) return;
	const fresh = load();
	save = fresh.save;
	damaged = fresh.damaged;
});

export const store = {
	get farms(): Farm[] {
		return save.farms;
	},
	/** The open farm. */
	get farm(): Farm | null {
		return save.farms.find((farm) => farm.id === save.activeFarm) ?? null;
	},
	/** The planting plan of the open farm. */
	get plan(): Plan {
		return save.plans[save.activeFarm ?? NO_FARM] ?? newPlan();
	},
	get season(): Season {
		return save.settings.season;
	},
	get theme(): Theme {
		return save.settings.theme;
	},
	get sound(): Sound {
		return save.settings.sound;
	},
	get damaged(): string | null {
		return damaged;
	},
	/** The phone has no room left, so the last change is not saved. */
	get isFull(): boolean {
		return isFull;
	},

	getFarm: (id: string): Farm | null => save.farms.find((farm) => farm.id === id) ?? null,
	openFarm: (id: string) => change({ activeFarm: id }),
	addFarm(farm: Farm) {
		// The first farm takes over the plan that you made without one.
		const { [NO_FARM]: early, ...plans } = save.plans;
		change({ farms: [...save.farms, farm], activeFarm: farm.id, plans: early ? { ...plans, [farm.id]: early } : plans });
		keepStorage();
	},
	/** For the example farm: it becomes yours when you check something off. */
	keepFarm(farm: Farm) {
		if (store.getFarm(farm.id)) store.updateFarm(farm);
		else store.addFarm(farm);
	},
	updateFarm: (farm: Farm) => change({ farms: save.farms.map((other) => (other.id === farm.id ? farm : other)) }),
	deleteFarm(id: string) {
		const farms = save.farms.filter((farm) => farm.id !== id);
		const { [id]: _, ...plans } = save.plans;
		change({ farms, plans, activeFarm: save.activeFarm === id ? (farms[0]?.id ?? null) : save.activeFarm });
	},
	setPlan: (plan: Plan) => change({ plans: { ...save.plans, [save.activeFarm ?? NO_FARM]: plan } }),
	setSeason: (season: Season) => change({ settings: { ...save.settings, season } }),
	setSound: (sound: Sound) => change({ settings: { ...save.settings, sound } }),
	setTheme: (theme: Theme) => change({ settings: { ...save.settings, theme } }),

	exportText: (): string => JSON.stringify(save, null, '\t'),
	/** A backup also ends a damaged save, or the added farms would never be kept. */
	addFrom(added: Save) {
		damaged = null;
		change(mergeFarms(save, added));
		keepStorage();
	},
	replaceWith(other: Save) {
		damaged = null;
		change(other);
		keepStorage();
	},
	startAgain() {
		damaged = null;
		change(newSave());
	},
};

/** Asks the browser not to clear the save when the phone runs low on space. */
export async function keepStorage(): Promise<boolean> {
	if (!navigator.storage?.persist) return false;
	return (await navigator.storage.persisted()) || navigator.storage.persist();
}
