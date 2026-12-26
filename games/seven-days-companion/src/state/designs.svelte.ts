// The saved designs, and the one that is open. Every change to a base goes through here.
import type { Grid } from '../engine/grid.ts';
import { newGrid } from '../engine/grid.ts';
import { keepMarks } from '../engine/guide.ts';
import { makeIdea } from '../engine/ideas.ts';
import type { Idea } from '../engine/ideas.ts';
import { MAX_NAME, newDesign } from '../engine/save.ts';
import type { Design } from '../engine/save.ts';
import { changeSettings, settings } from './settings.svelte.ts';
import { keepStorage, loadDesign, removeDesign, saveDesign } from './storage.ts';

const MAX_UNDO = 50;
const SAVE_AFTER_MS = 300;

let designs = $state.raw<Design[]>(settings.all.designIds.map(loadDesign).filter((design) => design !== null));
let openId = $state<string>('');
let past = $state.raw<Grid[]>([]);
let future = $state.raw<Grid[]>([]);

const open = $derived(designs.find((design) => design.id === openId)!);
const openGrid = $derived(open.grid);

function saveList() {
	changeSettings({ designIds: designs.map((design) => design.id), openId });
}

// A drag can change the base many times a second. One write after it is enough.
let waiting: { design: Design; timer: number } | null = null;

function saveSoon(design: Design) {
	if (waiting) {
		clearTimeout(waiting.timer);
		if (waiting.design.id !== design.id) settings.reportFull(!saveDesign(waiting.design));
	}
	waiting = { design, timer: window.setTimeout(saveNow, SAVE_AFTER_MS) };
}

function saveNow() {
	if (!waiting) return;
	clearTimeout(waiting.timer);
	settings.reportFull(!saveDesign(waiting.design));
	waiting = null;
}

window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => document.hidden && saveNow());

function change(next: Partial<Design>) {
	const changed = { ...open, ...next, changedAt: Date.now() };
	designs = designs.map((design) => (design.id === openId ? changed : design));
	saveSoon(changed);
}

function show(id: string) {
	saveNow();
	openId = id;
	past = [];
	future = [];
}

function add(design: Design) {
	designs = [{ ...design, changedAt: Date.now() }, ...designs];
	settings.reportFull(!saveDesign(designs[0]));
	show(design.id);
	saveList();
}

const newId = (): string => `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

function addIdea(idea: Idea) {
	add({ ...newDesign(newId(), idea.name, idea.grid), spot: idea.spot });
}

openFirst();

function openFirst() {
	if (designs.length) openId = designs.find((design) => design.id === settings.all.openId)?.id ?? designs[0].id;
	else addIdea(makeIdea({ type: 'horde', plan: 'square', storeys: 2, roof: 'flat', way: 'ramp', fall: 14, material: 2 }, settings.data));
}

function putGrid(grid: Grid) {
	const moved = grid.size !== open.grid.size;
	change({ grid, marks: keepMarks(open.marks, open.grid, grid), spot: moved ? null : open.spot });
}

export const store = {
	get designs(): Design[] {
		return designs;
	},
	/** The blocks of the open base. It stays the same when only the name, the marks or the place of the player change. */
	get grid(): Grid {
		return openGrid;
	},
	get open(): Design {
		return open;
	},
	get canUndo(): boolean {
		return past.length > 0;
	},
	get canRedo(): boolean {
		return future.length > 0;
	},

	/** Changes the base. The old one goes on the undo list. */
	edit(grid: Grid) {
		if (grid === open.grid) return;
		past = [...past, open.grid].slice(-MAX_UNDO);
		future = [];
		putGrid(grid);
	},
	undo() {
		const grid = past.at(-1);
		if (!grid) return;
		future = [...future, open.grid];
		past = past.slice(0, -1);
		putGrid(grid);
	},
	redo() {
		const grid = future.at(-1);
		if (!grid) return;
		past = [...past, open.grid];
		future = future.slice(0, -1);
		putGrid(grid);
	},
	/** Everything about a design that is not a block: its name, the player's place, the check marks. */
	change,

	show(id: string) {
		show(id);
		saveList();
	},
	addEmpty(size: number) {
		add(newDesign(newId(), 'New base', newGrid(size)));
		void keepStorage();
	},
	addIdea(idea: Idea) {
		addIdea(idea);
		void keepStorage();
	},
	duplicate(design: Design) {
		add({ ...design, id: newId(), name: `${design.name} copy`.slice(0, MAX_NAME), marks: new Set(design.marks) });
	},
	remove(design: Design) {
		saveNow();
		removeDesign(design.id);
		designs = designs.filter((other) => other !== design && other.id !== design.id);
		if (!designs.length) this.addEmpty(31);
		else if (design.id === openId) show(designs[0].id);
		saveList();
	},
};
