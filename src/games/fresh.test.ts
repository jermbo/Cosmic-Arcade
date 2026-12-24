import assert from "node:assert/strict";
import { test } from "node:test";
import { freshBadge, localDay } from "./fresh.ts";

test("a game is new for 21 days, from the day it is added", () => {
	assert.equal(freshBadge("2026-12-01", undefined, "2026-12-01"), "new");
	assert.equal(freshBadge("2026-12-01", undefined, "2026-12-21"), "new");
	assert.equal(freshBadge("2026-12-01", undefined, "2026-12-22"), undefined);
});

test("a date in the future shows no badge", () => {
	assert.equal(freshBadge("2026-12-02", undefined, "2026-12-01"), undefined);
});

test("an old game with a new release is updated, and new wins over updated", () => {
	assert.equal(freshBadge("2026-01-01", "2026-12-10", "2026-12-15"), "updated");
	assert.equal(freshBadge("2026-12-05", "2026-12-10", "2026-12-15"), "new");
});

test("the day is the visitor's own, with two digits for month and day", () => {
	assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});
