// Tests the save store: what stays on the phone after a change, an import and a damaged save. Run: npm test -w stardew-companion
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { newFarm, toggleTask } from '../src/core/farm.ts';
import { newSave, readSave, SAVE_KEY } from '../src/core/save.ts';
import type { Save } from '../src/core/save.ts';

const DAMAGED = '{ "farms": [';

/** The parts of a browser that the store uses. */
const disk = new Map<string, string>();
let isDiskFull = false;
Object.assign(globalThis, {
	window: globalThis,
	addEventListener() {},
	localStorage: {
		getItem: (key: string) => disk.get(key) ?? null,
		setItem(key: string, value: string) {
			if (isDiskFull) throw new Error('QuotaExceededError');
			disk.set(key, value);
		},
	},
});

// It reads the save when it loads, so the damaged one has to be there first.
disk.set(SAVE_KEY, DAMAGED);
const { store } = await import('../src/state/save.svelte.ts');

const saveWith = (name: string): Save => {
	const farm = newFarm(name, 'community', 'standard');
	return { ...newSave(), farms: [farm], activeFarm: farm.id };
};
const namesOnDisk = () => {
	const read = readSave(disk.get(SAVE_KEY)!);
	return read.ok ? read.save.farms.map((farm) => farm.name) : 'damaged';
};

test('a damaged save stays as it is until the player decides', () => {
	assert.equal(store.damaged, DAMAGED);
	store.setTheme('dark');
	assert.equal(disk.get(SAVE_KEY), DAMAGED);
});

test('adding a backup to a damaged save keeps the farms', () => {
	store.addFrom(saveWith('From the backup'));
	assert.equal(store.damaged, null);
	assert.deepEqual(namesOnDisk(), ['From the backup']);
});

test.describe('with a good save', () => {
	beforeEach(() => {
		isDiskFull = false;
		store.replaceWith(saveWith('Home'));
	});

	test('adding a backup keeps the farms that are here', () => {
		store.addFrom(saveWith('Second'));
		assert.deepEqual(namesOnDisk(), ['Home', 'Second']);
		assert.equal(store.farm?.name, 'Home');
	});

	test('replacing takes only the farms of the backup', () => {
		store.replaceWith(saveWith('New'));
		assert.deepEqual(namesOnDisk(), ['New']);
	});

	test('deleting the open farm opens another one', () => {
		store.addFarm(newFarm('Second', 'joja', 'standard'));
		assert.equal(store.farm?.name, 'Second');
		store.deleteFarm(store.farm!.id);
		assert.equal(store.farm?.name, 'Home');
	});

	test('each farm keeps its own plan, and a deleted farm takes its plan along', () => {
		store.setPlan({ ...store.plan, gold: 700 });
		const home = store.farm!.id;
		store.addFarm(newFarm('Second', 'community', 'standard'));
		assert.equal(store.plan.gold, 500);
		store.setPlan({ ...store.plan, gold: 90 });
		store.deleteFarm(store.farm!.id);
		assert.equal(store.plan.gold, 700);
		const read = readSave(disk.get(SAVE_KEY)!);
		assert.deepEqual(read.ok && Object.keys(read.save.plans), [home]);
	});

	test('the first farm takes over the plan that was made without one', () => {
		store.startAgain();
		store.setPlan({ ...store.plan, gold: 250 });
		store.addFarm(newFarm('First', 'community', 'standard'));
		assert.equal(store.plan.gold, 250);
		store.addFarm(newFarm('Second', 'community', 'standard'));
		assert.equal(store.plan.gold, 500);
	});

	test('the first check makes the example farm yours, and the next one adds no second farm', () => {
		store.startAgain();
		const example = newFarm('My farm', 'community', 'standard');
		const one = toggleTask(example, 'spring-foraging', 'leek');
		store.keepFarm(one);
		store.keepFarm(toggleTask(one, 'spring-foraging', 'daffodil'));
		assert.deepEqual(namesOnDisk(), ['My farm']);
		assert.deepEqual(store.farm?.done, { 'spring-foraging': ['leek', 'daffodil'] });
	});

	test('a full phone is told, and the next save that fits clears it', () => {
		isDiskFull = true;
		store.setSeason('fall');
		assert.equal(store.isFull, true);
		isDiskFull = false;
		store.setSeason('winter');
		assert.equal(store.isFull, false);
	});
});
