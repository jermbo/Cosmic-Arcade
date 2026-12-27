import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA as data } from '../src/config/blocks.ts';
import { finished } from '../src/engine/growth.ts';
import { planGuide } from '../src/engine/guide.ts';
import { findRoutes } from '../src/engine/routes.ts';
import { buildSample, SAMPLES } from '../src/engine/samples.ts';
import { reportSpot } from '../src/engine/spots.ts';
import { findFalling } from '../src/engine/stability.ts';
import { WalkMap } from '../src/engine/walk.ts';

test('there are eight samples for one stage of the game, and five that grow over five hordes', () => {
	const journeys = SAMPLES.filter((sample) => sample.group === 'Journey');
	assert.equal(SAMPLES.length - journeys.length, 8);
	assert.equal(journeys.length, 5);
	for (const { name, days } of journeys) assert.deepEqual(days.map(({ day }) => day), [7, 14, 21, 28, 35], name);
	assert.equal(new Set(SAMPLES.map((sample) => sample.id)).size, SAMPLES.length);
});

for (const sample of SAMPLES) {
	test(`${sample.name}: stands, can be built from the day before, and works on horde night`, () => {
		let before = null;
		for (const { day, grid, spots, sides } of buildSample(sample.id, data)) {
			const name = `${sample.name}, day ${day}`;
			assert.deepEqual(findFalling(grid, 'first', data), [], `${name} stands`);
			const { steps, floating } = planGuide(grid, data, 40, before);
			assert.deepEqual(floating, [], `${name}: nothing floats`);
			assert.deepEqual(steps.filter((step) => step.falls).map((step) => [step.kind, step.z, step.falls]), [], `${name}: each step stands`);
			const map = new WalkMap(grid, 'first', data);
			for (const spot of spots) {
				assert.ok(map.canStand(spot.index), `${name}: the player can stand at ${spot.name}`);
				const report = reportSpot(grid, 'first', data, spot.index, sides, [])!;
				if (process.env.SHOW) console.log(name, '|', spot.name, `| arrives ${report.arrives}, breaks ${report.breaks}, sees ${report.seen.length} of ${report.route.length}, reach ${report.inReach.length}, ${report.nearest.toFixed(1)}-${report.furthest.toFixed(1)} away`);
				assert.ok(report.seen.length > 3, `${name}: ${spot.name} sees ${report.seen.length} steps`);
			}
			const report = findRoutes(grid, 'first', data, spots[0].index, sides)!;
			if (process.env.SHOW) console.log(name, `| route ${report.routes[0].cells.length - 1} steps, shortcut spare ${report.shortcut?.spare.toFixed(1)}, falls ${report.falls[0]?.drop}`);
			// Only the first wood box has a closed door in front of the player.
			if (!(sample.id === 'box' && day === 7)) {
				assert.ok(report.routes[0].arrives, `${name}: zombies get to the player`);
				assert.deepEqual(report.routes[0].breaks, [], `${name}: the way is open`);
			}
			before = finished(grid);
		}
	});
}
