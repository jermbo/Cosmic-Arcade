// The saved designs, and the one that is open. Every change to a base goes through here.
// A design is one horde day. The days of one base have the same `line`.
import { finishedWorld, resizedWorld, withGrid } from '../engine/build/world.ts';
import type { World } from '../engine/build/world.ts';
import type { Grid } from '../engine/grid.ts';
import { newGrid, resizeGrid } from '../engine/grid.ts';
import { finished } from '../engine/growth.ts';
import { keepMarks } from '../engine/guide.ts';
import type { Idea } from '../engine/ideas.ts';
import { buildSample, SAMPLES } from '../engine/samples.ts';
import type { SampleDay } from '../engine/samples.ts';
import { MAX_NAME, newDesign, standOf } from '../engine/save.ts';
import type { Design } from '../engine/save.ts';
import { familyOf, forkName } from '../engine/versions.ts';
import type { Line } from '../engine/versions.ts';
import { changeSettings, settings } from './settings.svelte.ts';
import { keepStorage, loadDesign, removeDesign, saveDesign } from './storage.ts';

const MAX_UNDO = 50;
const SAVE_AFTER_MS = 300;

let designs = $state.raw<Design[]>(settings.all.designIds.map(loadDesign).filter((design) => design !== null));
let openId = $state<string>('');
let past = $state.raw<World[]>([]);
let future = $state.raw<World[]>([]);

const open = $derived(designs.find((design) => design.id === openId)!);
const openGrid = $derived(open.grid);
const openParts = $derived(open.parts);
const openWorld = $derived<World>({ grid: openGrid, ...openParts });

const lines = $derived.by((): Line[] => {
	const byId = new Map<string, Design[]>();
	for (const design of designs) byId.set(design.line, [...(byId.get(design.line) ?? []), design]);
	return [...byId].map(([id, days]) => ({ id, name: days[0].name, days: days.toSorted((a, b) => a.day - b.day) }));
});
const openLine = $derived(lines.find((line) => line.id === open.line)!);
const days = $derived(openLine.days);
/** The first base and all its forks, with the open one in it. */
const family = $derived(familyOf(lines, openLine));
const dayBefore = $derived(days[days.indexOf(open) - 1] ?? null);
const gridBefore = $derived(dayBefore?.grid ?? null);
/** The finished base of the day before, on a plot of the size of the open one. */
const before = $derived(gridBefore && resizeGrid(finished(gridBefore), openGrid.size).grid);
const stand = $derived(standOf(open));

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

let idCount = 0;
const newId = (): string => `${Date.now().toString(36)}${(++idCount).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

function addIdea(idea: Idea) {
	add({ ...newDesign(newId(), idea.name, idea.grid), spots: [{ name: 'Spot 1', index: idea.spot }] });
}

/** Adds all days of a base, and opens one of them. */
function addLine(added: Omit<Design, 'id' | 'line'>[], openAt = 0) {
	const line = newId();
	const made = added.map((design) => ({ ...design, id: newId(), line, changedAt: Date.now() }));
	designs = [...made, ...designs];
	// A full browser shows its message for the whole line, not only for the last day.
	settings.reportFull(!made.map(saveDesign).every(Boolean));
	show(made[openAt].id);
	saveList();
}

function addSample(name: string, sampleDays: SampleDay[]) {
	addLine(sampleDays.map(({ grid, ...day }) => ({ ...newDesign('', name, grid), ...day })));
}

function removeAll(gone: Design[]) {
	saveNow();
	for (const design of gone) removeDesign(design.id);
	const next = days.findLast((day) => !gone.includes(day)) ?? null;
	designs = designs.filter((design) => !gone.some((other) => other.id === design.id));
	if (!designs.length) add(newDesign(newId(), 'New base'));
	else if (!designs.some((design) => design.id === openId)) show((next ?? designs[0]).id);
	saveList();
}

openFirst();

function openFirst() {
	if (designs.length) openId = designs.find((design) => design.id === settings.all.openId)?.id ?? designs[0].id;
	else addSample(SAMPLES[0].name, buildSample(SAMPLES[0].id, settings.data));
}

function putWorld({ grid, owner, built }: World) {
	const isMoved = grid.size !== open.grid.size;
	change({ grid, parts: { owner, built }, marks: keepMarks(open.marks, open.grid, grid), ...(isMoved && { spots: [], spotAt: 0 }) });
}

/** Changes the base. The old one goes on the undo list. */
function build(world: World) {
	if (world.grid === open.grid) return;
	past = [...past, openWorld].slice(-MAX_UNDO);
	future = [];
	putWorld(world);
}

export const store = {
	get designs(): Design[] {
		return designs;
	},
	/** The blocks of the open base. It stays the same when only the name, the marks or the place of the player change. */
	get grid(): Grid {
		return openGrid;
	},
	/** The blocks of the open base, and the parts that made them. */
	get world(): World {
		return openWorld;
	},
	get open(): Design {
		return open;
	},
	/** The bases, each with its horde days. */
	get lines(): Line[] {
		return lines;
	},
	/** The horde days of the open base, the first one first. */
	get days(): Design[] {
		return days;
	},
	/** The versions of the open base, the first one first. It has only the open one when there is no fork. */
	get family(): Line[] {
		return family;
	},
	get dayBefore(): Design | null {
		return dayBefore;
	},
	/** What stands from the last horde, with its upgrades done. Null on the first day. */
	get before(): Grid | null {
		return before;
	},
	/** The cell where the player stands. */
	get stand(): number | null {
		return stand;
	},
	get canUndo(): boolean {
		return past.length > 0;
	},
	get canRedo(): boolean {
		return future.length > 0;
	},

	build,
	/** For tools that only know blocks. A part that they change falls apart into its blocks. */
	edit(grid: Grid) {
		if (grid !== open.grid) build(withGrid(openWorld, grid));
	},
	/** Adds what belongs to the last change, such as its pillars. It is not a step of its own for undo. */
	complete: putWorld,
	resize(size: number) {
		if (size !== open.grid.size) build(resizedWorld(openWorld, size));
	},
	undo() {
		const world = past.at(-1);
		if (!world) return;
		future = [...future, openWorld];
		past = past.slice(0, -1);
		putWorld(world);
	},
	redo() {
		const world = future.at(-1);
		if (!world) return;
		past = [...past, openWorld];
		future = future.slice(0, -1);
		putWorld(world);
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
	addSample(name: string, sampleDays: SampleDay[]) {
		addSample(name, sampleDays);
		void keepStorage();
	},
	/** The next horde starts with a copy of the last day, with its upgrades done. */
	addDay() {
		const last = days.at(-1)!;
		const { grid, ...parts } = finishedWorld({ grid: last.grid, ...last.parts });
		add({ ...last, id: newId(), forkOf: null, day: last.day + settings.data.hordeEvery, grid, parts, note: '', startsEmpty: false, marks: new Set(), gathered: last.gathered.map(() => 0) });
	},
	/** All days have the same name. */
	rename(name: string) {
		const { line } = open;
		saveNow();
		designs = designs.map((design) => (design.line === line ? { ...design, name } : design));
		settings.reportFull(!designs.filter((design) => design.line === line).map(saveDesign).every(Boolean));
	},
	/** False when the base has that day already. */
	setDay(day: number): boolean {
		if (days.some((other) => other !== open && other.day === day)) return false;
		change({ day });
		return true;
	},
	/** Copies a base with all its days, and opens the same day in the copy. The copy knows where it comes from. */
	fork(line: Line, name = forkName(lines, line)) {
		const openAt = Math.max(0, line.days.findIndex((design) => design.id === openId));
		saveNow();
		addLine(line.days.map((design) => ({ ...design, name: name.slice(0, MAX_NAME), forkOf: design.id, marks: new Set(design.marks) })), openAt);
		void keepStorage();
	},
	/** The name that a fork gets when the player gives none. */
	forkNameOf: (line: Line): string => forkName(lines, line),
	removeLine: (line: Line) => removeAll(line.days),
	removeDay: (design: Design) => removeAll([design]),
};
