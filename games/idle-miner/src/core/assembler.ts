// The assembler: which items it takes for its recipe, when a job can start, and how a recipe is picked.

import { PARTS, PART_IDS } from '../content/parts.ts';
import type { PartId } from '../content/parts.ts';
import { PLANETS } from '../content/planets.ts';
import { formOfKind } from './items.ts';
import type { Game, Machine } from './game.ts';
import { planetIndex } from './planet-id.ts';

/** How many items of this form one part takes. 0 when the recipe does not use the form. */
export function takesOf(recipe: PartId | undefined, form: number): number {
	if (!recipe) return 0;
	return PARTS[recipe].takes.find((t) => t.form === form)?.count ?? 0;
}

/** Does the assembler want this item now? It holds up to two parts' worth of each input, so one input cannot crowd out another. */
export function wants(m: Machine, k: number): boolean {
	const form = formOfKind(k);
	const need = takesOf(m.recipe, form);
	if (need === 0) return false;
	let have = 0;
	for (const v of m.inb) if (formOfKind(v) === form) have++;
	return have < need * 2;
}

/** Takes the inputs of one part from the buffer. False when they are not all there. */
export function takeInputs(m: Machine): boolean {
	if (!m.recipe) return false;
	const takes = PARTS[m.recipe].takes;
	for (const t of takes) {
		let have = 0;
		for (const v of m.inb) if (formOfKind(v) === t.form) have++;
		if (have < t.count) return false;
	}
	for (const t of takes) {
		let left = t.count;
		m.inb = m.inb.filter((v) => !(formOfKind(v) === t.form && left-- > 0));
	}
	return true;
}

/** Seconds per part at level 1. */
export function recipeTime(m: Machine): number {
	return m.recipe ? PARTS[m.recipe].time : 1;
}

/** A recipe is open when the planet that brings it is open. */
export function recipeOpen(g: Game, id: PartId): boolean {
	return g.planets[planetIndex(PARTS[id].planet)].unlocked;
}

export function openRecipes(g: Game): PartId[] {
	return PART_IDS.filter((id) => recipeOpen(g, id));
}

/** The recipe that a new assembler starts with. */
export function firstRecipe(g: Game): PartId {
	return openRecipes(g)[0] ?? PART_IDS[0];
}

/** Changes the recipe of the assembler at cell c. What it was making is lost, and the items it held go back out. */
export function setRecipe(g: Game, pi: number, c: number, id: PartId): boolean {
	const p = g.planets[pi];
	const m = p.cells[c];
	if (!m || m.t !== 'assembler' || m.recipe === id || !recipeOpen(g, id)) return false;
	m.recipe = id;
	m.out.push(...m.inb);
	m.inb = [];
	m.job = false;
	m.prog = 0;
	m.kind = undefined;
	return true;
}

/** The planet that brings a recipe, by name. */
export const recipePlanet = (id: PartId) => PLANETS[planetIndex(PARTS[id].planet)].name;
