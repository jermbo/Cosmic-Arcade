import assert from "node:assert/strict";
import { test } from "node:test";
import { compareVersions, readinessLabel, readinessOf } from "./readiness.ts";

test("versions sort the semver way, and no version comes first", () => {
	const inOrder = [undefined, "0.9.0-beta", "0.9.0", "1.0.0", "2.0.0", "2.1.1", "2.10.0"];
	for (let i = 1; i < inOrder.length; i++) {
		assert.ok(compareVersions(inOrder[i - 1], inOrder[i]) < 0, `${inOrder[i - 1]} is before ${inOrder[i]}`);
		assert.ok(compareVersions(inOrder[i], inOrder[i - 1]) > 0, `${inOrder[i]} is after ${inOrder[i - 1]}`);
	}
	assert.equal(compareVersions("1.2.3", "1.2.3"), 0);
	assert.equal(compareVersions(undefined, undefined), 0);
});

test("1.0.0 is the first ready version", () => {
	assert.equal(readinessOf(undefined), "idea");
	assert.equal(readinessOf("0.9.9"), "prototype");
	assert.equal(readinessOf("1.0.0-beta"), "prototype");
	assert.equal(readinessOf("1.0.0"), "ready");
});

test("only a ready game shows its version", () => {
	assert.equal(readinessLabel(undefined), "Idea");
	assert.equal(readinessLabel("0.4.0"), "Prototype");
	assert.equal(readinessLabel("2.1.1"), "v2.1.1");
});
