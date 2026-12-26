// Builds many ideas and lists each one that breaks a promise. The idea tests run this in parts, at the same time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA as data } from '../src/config/blocks.ts';
import { isBlock } from '../src/engine/cell.ts';
import { countThings, planGuide } from '../src/engine/guide.ts';
import { FALLS, IDEA_CHOICES, makeIdea } from '../src/engine/ideas.ts';
import type { IdeaOptions } from '../src/engine/ideas.ts';
import { findFalling } from '../src/engine/stability.ts';

/** Checks one idea out of this many. `EVERY=1 npm test` checks all of them, and takes some minutes. */
const EVERY = Number(process.env.EVERY ?? 11);

const keys = <Choices extends object>(choices: Choices) => Object.keys(choices) as (keyof Choices)[];

function* ideasOf(type: IdeaOptions['type'], plans: IdeaOptions['plan'][]): Generator<IdeaOptions> {
	const ways = type === 'home' ? (['ramp'] as const) : keys(IDEA_CHOICES.way);
	for (const plan of plans) for (const storeys of [1, 2, 3] as const) for (const roof of keys(IDEA_CHOICES.roof)) for (const way of ways) for (const fall of FALLS) for (const material of [0, 1, 2, 3]) yield { type, plan, storeys, roof, way, fall, material };
}

function problemsOf(options: IdeaOptions): string[] {
	const { grid, spot } = makeIdea(options, data);
	const { steps, floating } = planGuide(grid, data, 40);
	const bad = steps.find((step) => step.falls);
	const found: string[] = [];
	if (findFalling(grid, 'first', data).length) found.push('falls');
	if (floating.length) found.push(`${floating.length} blocks float`);
	if (bad) found.push(`step ${bad.kind} at layer ${bad.z} drops ${bad.falls}`);
	if (steps.flatMap((step) => step.cells).length !== countThings(grid)) found.push('the guide has the wrong number of blocks');
	if (isBlock(grid.cells[spot])) found.push('the player stands in a block');
	return found.map((problem) => `${Object.values(options).join(' ')}: ${problem}`);
}

export function testIdeas(type: IdeaOptions['type'], plans: IdeaOptions['plan'][] = keys(IDEA_CHOICES.plan)) {
	test(`each ${type} idea stands, and so does each step of its guide (${plans.join(', ')})`, () => {
		const problems = [...ideasOf(type, plans)].filter((_, position) => position % EVERY === 0).flatMap(problemsOf);
		assert.deepEqual(problems.slice(0, 12), [], `${problems.length} problems`);
	});
}
