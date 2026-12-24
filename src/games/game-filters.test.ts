import assert from "node:assert/strict";
import { test } from "node:test";
import {
	NO_FILTERS,
	categoryCounts,
	hasFilters,
	matches,
	readFilters,
	writeFilters,
	type FilterableGame,
	type Filters,
} from "./game-filters.ts";

const CATEGORIES = ["puzzle", "cozy", "gm-less"];

const game = (facts: Partial<FilterableGame>): FilterableGame => ({
	ready: false,
	mobile: false,
	installable: false,
	categories: [],
	...facts,
});

const read = (query: string) => readFilters(new URLSearchParams(query), CATEGORIES);

test("the query of a shared link gives the same filters back", () => {
	const filters: Filters = { ready: true, mobile: false, installable: true, category: "gm-less", sort: "newest" };
	assert.equal(writeFilters(filters), "?category=gm-less&ready&installable&sort=newest");
	assert.deepEqual(read(writeFilters(filters)), filters);
});

test("no filters give no query", () => {
	assert.equal(writeFilters(NO_FILTERS), "");
	assert.equal(hasFilters(NO_FILTERS), false);
	assert.equal(hasFilters({ ...NO_FILTERS, sort: "newest" }), false);
});

test("a name that the page does not know is ignored", () => {
	const filters = read("?category=nope&sort=nope&nope");
	assert.equal(filters.category, undefined);
	assert.equal(filters.sort, "az");
	assert.equal(hasFilters(filters), false);
});

test("a game must pass every filter that is on", () => {
	const filters: Filters = { ...NO_FILTERS, ready: true, category: "puzzle" };
	assert.equal(matches(game({ ready: true, categories: ["puzzle", "cozy"] }), filters), true);
	assert.equal(matches(game({ ready: true, categories: ["cozy"] }), filters), false);
	assert.equal(matches(game({ categories: ["puzzle"] }), filters), false);
});

test("the count of a category follows the toggles, not the category that is on", () => {
	const games = [
		game({ ready: true, categories: ["puzzle"] }),
		game({ ready: true, categories: ["cozy"] }),
		game({ categories: ["puzzle"] }),
	];
	const counts = categoryCounts(games, { ...NO_FILTERS, ready: true, category: "cozy" }, CATEGORIES);
	assert.deepEqual(Object.fromEntries(counts), { puzzle: 1, cozy: 1, "gm-less": 0 });
});
