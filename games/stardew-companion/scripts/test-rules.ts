// Tests the rules of the app: lookups, bundles, search and the save. Run: npm test -w stardew-companion
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAINT } from '../src/art/colors.ts';
import { paintFace } from '../src/art/faces.ts';
import { lookOf, NAMES_WITH_A_LOOK, paintItem } from '../src/art/item-art.ts';
import { SHAPES } from '../src/art/shapes/index.ts';
import { bundleData, fansOf, itemById, items, isInSeason, universalGiftsFor, villagerById, villagers } from '../src/core/data.ts';
import { allTasks, bundleProgress, farmBundles, farmProgress, farmTasks, filterTasks, isOpen, jojaProgress, needsFor, newFarm, PAID, toggleJoja, toggleRemixBundle, toggleRemixItem, toggleTask, unpickedCount } from '../src/core/farm.ts';
import type { Farm } from '../src/core/farm.ts';
import { mergeFarms, newSave, readSave, SCHEMA_VERSION } from '../src/core/save.ts';
import { search } from '../src/core/search.ts';

const standard = (id: string) => bundleData.standard.find((bundle) => bundle.id === id)!;
const remixed = (id: string) => bundleData.remixed.bundles.find((bundle) => bundle.id === id)!;
const slotOf = (id: string) => bundleData.remixed.slots.find((slot) => slot.bundles.includes(id))!;
const names = (query: string, farm: Farm | null = null) =>
	search(query, farm).map((result) => (result.type === 'item' ? result.item.name : result.type === 'villager' ? result.villager.name : result.bundle.name));

test('a villager has own favorites, and universal gifts without the exceptions', () => {
	const haley = villagerById.get('haley')!;
	const universal = universalGiftsFor(haley);
	assert.ok(haley.loves.includes('sunflower'));
	assert.ok(!universal.loves.some((item) => item.id === 'prismatic-shard'));
	assert.ok(universal.loves.some((item) => item.id === 'pearl'));
	assert.ok(!universal.likes.some((item) => item.id === 'sunflower'), 'a loved gift is not also in the liked list');
});

test('a universal gift knows who does not want it', () => {
	const fans = fansOf('rabbits-foot');
	assert.equal(fans.universal, 'loves');
	assert.deepEqual(fans.not.map((villager) => villager.name), ['Penny']);
});

test('no gift is in two lists of one villager', () => {
	for (const villager of villagers) {
		const own = [...villager.loves, ...villager.likes];
		assert.equal(new Set(own).size, own.length, villager.name);
		assert.ok(!own.some((id) => villager.exceptions.includes(id)), villager.name);
	}
});

test('a bundle that needs only some items is done early', () => {
	const bundle = standard('exotic-foraging-bundle');
	let farm = newFarm('Test', 'community', 'standard');
	assert.ok(bundle.rows.length > bundle.pick);
	for (const task of allTasks(bundle).slice(0, bundle.pick)) farm = toggleTask(farm, bundle.id, task.key);
	assert.deepEqual(bundleProgress(farm, bundle), { done: bundle.pick, needed: bundle.pick, isComplete: true });
	assert.deepEqual(filterTasks(farm, bundle, { stillNeeded: true, season: null }), []);
	assert.ok(needsFor(farm, 'morel').filter((need) => need.bundle.id === bundle.id).every((need) => !isOpen(need)));
});

test('Construction needs Wood twice, and each one has its own check', () => {
	const bundle = standard('construction-bundle');
	const farm = toggleTask(newFarm('Test', 'community', 'standard'), bundle.id, 'wood');
	assert.equal(bundleProgress(farm, bundle).done, 1);
	assert.deepEqual(needsFor(farm, 'wood').map((need) => need.isDone), [true, false]);
});

test('the season filter keeps items with no season limit', () => {
	const farm = newFarm('Test', 'community', 'standard');
	const inWinter = (id: string) => filterTasks(farm, standard(id), { stillNeeded: false, season: 'winter' }).map((task) => task.item);
	assert.deepEqual(inWinter('spring-crops-bundle'), []);
	assert.deepEqual(inWinter('blacksmiths-bundle'), ['copper-bar', 'iron-bar', 'gold-bar']);
	assert.ok(!isInSeason(itemById.get('spice-berry')!, 'winter'), 'the Farm Cave does not count');
});

test('a whole standard farm can be finished', () => {
	let farm = newFarm('Test', 'community', 'standard');
	for (const bundle of farmBundles(farm)) {
		const keys = bundle.gold ? [PAID] : allTasks(bundle).slice(0, bundle.pick).map((task) => task.key);
		for (const key of keys) farm = toggleTask(farm, bundle.id, key);
	}
	assert.deepEqual(farmProgress(farm), { done: 30, needed: 30, isComplete: true });
});

test('a remixed farm counts 30 bundles before and after the picks', () => {
	let farm = newFarm('Test', 'community', 'remixed');
	assert.equal(farmProgress(farm).needed, 30);
	const open = unpickedCount(farm);
	farm = toggleRemixBundle(farm, slotOf('remix-sticky-bundle'), 'remix-sticky-bundle');
	assert.equal(unpickedCount(farm), open - 1);
	farm = toggleRemixBundle(farm, slotOf('remix-forest-bundle'), 'remix-forest-bundle');
	assert.equal(unpickedCount(farm), open - 1, 'a new pick takes the place of the old one');
	assert.ok(!farmBundles(farm).some((bundle) => bundle.id === 'remix-sticky-bundle'));
	assert.equal(farmProgress(farm).needed, 30);
});

test('a room with a list takes only as many bundles as it has places', () => {
	let farm = newFarm('Test', 'community', 'remixed');
	const slot = bundleData.remixed.slots.find((entry) => entry.room === 'boiler-room')!;
	for (const id of slot.bundles) farm = toggleRemixBundle(farm, slot, id);
	assert.equal(farm.remix.bundles.length, slot.count);
	assert.equal(unpickedCount(farm, 'boiler-room'), 0);
});

test('picked items hide the others, and a choice keeps one item', () => {
	const bundle = remixed('remix-dye-bundle');
	let farm = newFarm('Test', 'community', 'remixed');
	assert.equal(farmTasks(farm, bundle).length, 12, 'every item shows until all are picked');
	farm = toggleRemixItem(farm, bundle, 'red-mushroom');
	farm = toggleRemixItem(farm, bundle, 'beet');
	assert.deepEqual(farm.remix.items[bundle.id], ['beet']);
	for (const key of ['amaranth', 'starfruit', 'cactus-fruit', 'blueberry', 'iridium-bar']) farm = toggleRemixItem(farm, bundle, key);
	assert.equal(farmTasks(farm, bundle).length, 6);
});

test('a Joja farm needs no bundles and counts the gold that is left', () => {
	const farm = newFarm('Test', 'joja', 'standard');
	assert.deepEqual(needsFor(farm, 'parsnip'), []);
	assert.equal(jojaProgress(farm).goldLeft - jojaProgress(toggleJoja(farm, 'bus')).goldLeft, 40000);
});

test('search finds names, parts of names and small mistakes', () => {
	assert.equal(names('parsnip')[0], 'Parsnip');
	assert.equal(names('PINA')[0], 'Piña Colada');
	assert.equal(names('rabbits foot')[0], "Rabbit's Foot");
	assert.equal(names('abi')[0], 'Abigail');
	assert.ok(names('horserad').includes('Wild Horseradish'));
	assert.equal(names('pufferfsh')[0], 'Pufferfish');
	assert.ok(names('spring crops').includes('Spring Crops'));
	assert.deepEqual(names('  '), []);
});

test('a save survives an export and an import', () => {
	const farm = toggleTask(newFarm('Moss Farm', 'community', 'remixed'), 'remix-artisan-bundle', 'honey');
	const save = { ...newSave(), farms: [farm], activeFarm: farm.id };
	const read = readSave(JSON.stringify(save));
	assert.ok(read.ok);
	assert.deepEqual(read.save, save);
	assert.ok(!JSON.stringify(save).includes('sellPrice'), 'no game data in the save');
});

test('a bad file is refused, and the message says why', () => {
	const problem = (text: string) => {
		const read = readSave(text);
		return read.ok ? null : read.problem;
	};
	assert.match(problem('hello')!, /not a JSON/);
	assert.match(problem('{"cats": 3}')!, /not from Stardew/);
	assert.match(problem(JSON.stringify({ ...newSave(), schemaVersion: SCHEMA_VERSION + 1 }))!, /newer version/);
	assert.match(problem(JSON.stringify({ ...newSave(), farms: [{ id: 'x' }] }))!, /Farm 1/);
	const farm = newFarm('Twin', 'community', 'standard');
	assert.match(problem(JSON.stringify({ ...newSave(), farms: [farm, farm] }))!, /same ID/);
});

test('added farms join the farms that are here', () => {
	const [first, second] = [newFarm('First', 'community', 'standard'), newFarm('Second', 'joja', 'standard')];
	const current = { ...newSave(), farms: [first], activeFarm: first.id };
	const added = { ...newSave(), farms: [{ ...first, name: 'First again' }, second], activeFarm: second.id };
	const merged = mergeFarms(current, added);
	assert.deepEqual(merged.farms.map((farm) => farm.name), ['First again', 'Second']);
	assert.equal(merged.activeFarm, first.id);
});

test('every item has a picture, and every name in the picture list is a real item', () => {
	const names = new Set(items.map((item) => item.name));
	assert.deepEqual(NAMES_WITH_A_LOOK.filter((name) => !names.has(name)), []);
	for (const item of items) {
		const look = lookOf(item);
		assert.ok(look, `${item.name} has no picture`);
		const [shape, ...colors] = look;
		assert.ok(shape in SHAPES, `${item.name} has an unknown drawing: ${shape}`);
		for (const color of colors) assert.ok(color in PAINT, `${item.name} has an unknown color: ${color}`);
		assert.ok(paintItem(item).length > 1, `${item.name} is empty`);
	}
});

test('every villager has a face of their own', () => {
	const faces = villagers.map((villager) => JSON.stringify(paintFace(villager.id)));
	assert.equal(new Set(faces).size, villagers.length);
});

test('a save from before the sounds gets the default sound', () => {
	const old = JSON.parse(JSON.stringify(newSave()));
	delete old.settings.sound;
	const read = readSave(JSON.stringify(old));
	assert.ok(read.ok);
	assert.equal(read.save.settings.sound, 'keys');
});
