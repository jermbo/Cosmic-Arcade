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
import { SEASON_NOTES } from '../src/core/season-notes.ts';
import { fishIn, giftsIn, isRodFish, leavingAfter, plantsIn, skyFor, specialIn, wantedIn, wildIn, yearOf } from '../src/core/seasons.ts';
import { link, readAddress } from '../src/state/address.ts';
import { SEASONS } from '../src/core/types.ts';
import type { Item } from '../src/core/types.ts';
import { cropNotes, readGrowth, readHarvest, readSeedPrice, seedOf } from './wiki/crops.ts';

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

test('only the items that a remixed farm shows count', () => {
	const bundle = remixed('remix-dye-bundle');
	const swap = (farm: Farm, key: string) => toggleRemixItem(farm, bundle, key);
	let farm = toggleTask(newFarm('Test', 'community', 'remixed'), bundle.id, 'red-mushroom');
	assert.equal(bundleProgress(farm, bundle).done, 1);
	farm = ['beet', 'amaranth', 'starfruit', 'cactus-fruit', 'blueberry', 'iridium-bar'].reduce(swap, farm);
	assert.equal(bundleProgress(farm, bundle).done, 0, 'Beet took the place of Red Mushroom');
	assert.equal(bundleProgress(swap(farm, 'red-mushroom'), bundle).done, 1, 'the check is there again after a swap back');
});

test('a farm that changes gets new needs, and the old farm keeps its own', () => {
	const before = newFarm('Test', 'community', 'standard');
	const yamOf = (farm: Farm) => needsFor(farm, 'yam').find((need) => need.bundle.id === 'fall-crops-bundle')!;
	assert.equal(yamOf(before).isDone, false);
	assert.equal(yamOf(toggleTask(before, 'fall-crops-bundle', 'yam')).isDone, true);
	assert.equal(yamOf(before).isDone, false);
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

const idsOf = (list: Item[]) => list.map((item) => item.id);
const item = (id: string) => itemById.get(id)!;
const plant = (id: string, season: (typeof SEASONS)[number]) => plantsIn(season).crops.find((entry) => entry.item.id === id)!;

test('every season note of the wiki has a meaning, and none is left over', () => {
	const notes = new Set(items.flatMap((entry) => entry.seasonNote ?? []));
	assert.deepEqual([...notes].filter((note) => !SEASON_NOTES[note]), [], 'add these to season-notes.ts');
	assert.deepEqual(Object.keys(SEASON_NOTES).filter((note) => !notes.has(note)), [], 'the wiki does not say this anymore');
});

test('every fish for a rod is in one of the two lists of each of its seasons', () => {
	for (const season of SEASONS) {
		const { now, always } = fishIn(season);
		assert.deepEqual(idsOf([...now, ...always]).sort(), idsOf(items.filter((entry) => isRodFish(entry) && entry.seasons?.includes(season))).sort());
	}
	assert.ok(idsOf(fishIn('fall').now).includes('walleye'));
	assert.ok(!idsOf(fishIn('spring').now).includes('walleye'));
	assert.ok(idsOf(fishIn('fall').always).includes('bream'));
});

test('a fish says which weather it needs', () => {
	assert.equal(skyFor(item('walleye')), 'rain');
	assert.equal(skyFor(item('pufferfish')), 'sun');
	assert.equal(skyFor(item('salmon')), null);
	assert.equal(skyFor(item('sunfish')), 'unknown', 'the wiki page gives no weather');
});

test('Catfish has two normal seasons and two special ones', () => {
	assert.deepEqual(yearOf(item('catfish')).map(({ isIn, special }) => [isIn, Boolean(special)]), [[true, false], [true, true], [true, false], [true, true]]);
	assert.equal(specialIn(item('catfish'), 'winter'), 'Only with a Rain Totem');
	assert.deepEqual(yearOf(item('salmon')).map(({ isIn }) => isIn), [false, false, true, false]);
});

test('the last day to plant leaves time for one harvest', () => {
	assert.equal(plant('pumpkin-seeds', 'fall').lastDay, 15);
	assert.equal(plant('parsnip-seeds', 'spring').lastDay, 24);
	assert.equal(plant('corn-seeds', 'summer').lastDay, 'any', 'corn grows on into fall');
	assert.equal(plant('corn-seeds', 'fall').lastDay, 14);
	assert.equal(plant('ancient-seeds', 'fall').lastDay, null, 'it needs the whole season');
	assert.equal(plant('ancient-seeds', 'summer').lastDay, 'any');
	assert.ok(plantsIn('fall').trees.some((tree) => tree.id === 'apple-sapling'));
	assert.ok(!plantsIn('fall').crops.some((crop) => crop.item.id === 'apple-sapling'));
});

test('wild food follows the season, and a farm crop is not wild', () => {
	assert.deepEqual(['daffodil', 'leek', 'salmonberry'].filter((id) => !idsOf(wildIn('spring').now).includes(id)), []);
	assert.ok(idsOf(wildIn('summer').now).includes('grape'));
	assert.ok(!idsOf(wildIn('fall').now).includes('grape'), 'in fall it only grows from a starter');
	assert.ok(!idsOf(wildIn('fall').now).includes('pumpkin'));
});

test('the bundle list has only what is open and in season', () => {
	const bundle = standard('fall-crops-bundle');
	const farm = newFarm('Test', 'community', 'standard');
	const wanted = (current: Farm) => idsOf(wantedIn(current, 'fall').map((entry) => entry.item));
	assert.ok(wanted(farm).includes('yam') && wanted(farm).includes('walleye'));
	assert.ok(!wanted(farm).includes('parsnip') && !wanted(farm).includes('wood'));
	assert.ok(!wanted(toggleTask(farm, bundle.id, 'yam')).includes('yam'));
	assert.deepEqual(wantedIn(newFarm('Test', 'joja', 'standard'), 'fall'), []);
	assert.deepEqual(wantedIn(null, 'fall'), []);
});

test('last chance knows what is gone, and what only gets harder', () => {
	const leaving = leavingAfter(newFarm('Test', 'community', 'standard'), 'fall');
	const of = (id: string) => leaving.find((entry) => entry.item.id === id);
	assert.deepEqual([of('eel')?.then, of('eel')?.back], [undefined, 'spring']);
	assert.deepEqual([of('walleye')?.then, of('walleye')?.back], ['Only with a Rain Totem', 'fall']);
	assert.equal(of('salmon')?.back, 'fall');
	assert.equal(of('tiger-trout'), undefined, 'it stays in winter');
	const firstFree = leaving.findIndex((entry) => entry.needs.length === 0);
	assert.ok(leaving.slice(firstFree).every((entry) => entry.needs.length === 0), 'what you need comes first');
});

test('a birthday shows the loved gifts that you can get now', () => {
	const abigail = giftsIn('fall').find(({ villager }) => villager.id === 'abigail')!;
	assert.ok(idsOf(abigail.now).includes('pumpkin') && !idsOf(abigail.now).includes('pufferfish'));
	assert.ok(idsOf(abigail.anytime).includes('amethyst'));
});

test('an address survives the way there and back, and a broken one does not stop the app', () => {
	assert.deepEqual(readAddress(link('item', 'parsnip')), { screen: 'item', id: 'parsnip' });
	assert.deepEqual(readAddress(link('farm-edit', 'a/b %')), { screen: 'farm-edit', id: 'a/b %' });
	assert.deepEqual(readAddress(''), { screen: 'search', id: null });
	assert.deepEqual(readAddress('#/item/%'), { screen: 'item', id: null });
});

test('the growing time of a crop is read as numbers', () => {
	assert.deepEqual(readGrowth('10 Days', undefined), { days: 10 });
	assert.deepEqual(readGrowth('8 days (6 when irrigated)', 'rice-shoot'), { days: 8, irrigatedDays: 6 });
	assert.deepEqual(readGrowth('7 days (Summer Seeds), 10 days (Grape Starter)', 'grape-starter'), { days: 10 });
	assert.deepEqual(readGrowth('Variable', undefined), { days: null });
	assert.equal(readGrowth(null, undefined), undefined);
	assert.equal(seedOf('grape', 'summer-seeds'), 'grape-starter');
});

test('the price of a seed is what a shop asks in gold', () => {
	assert.equal(readSeedPrice("Pierre's General Store (20g) • JojaMart (25g)"), 20);
	assert.equal(readSeedPrice("Pierre's General Store: 100g (Year 2+) • Traveling Cart"), 100);
	assert.equal(readSeedPrice("Pierre's General Store (4,000g)"), 4000);
	assert.equal(readSeedPrice('Island Trader (Magma Cap ×1)'), undefined);
	assert.equal(item('strawberry-seeds').seedPrice, 100);
});

test('the harvest of a crop is read from the words of the wiki', () => {
	assert.deepEqual(readHarvest('', ''), { min: 1 });
	assert.deepEqual(readHarvest('|Regrowth: 4 Days', 'Each plant produces 3 blueberries at harvest, with a 2% chance for more blueberries.'), { min: 3, extraChance: 0.02, regrowDays: 4 });
	assert.deepEqual(readHarvest('', 'Produces 4-7 [[Fiber]] when harvested, with a 1% chance for even more Fiber.'), { min: 4, max: 7, extraChance: 0.01 });
	assert.deepEqual(readHarvest('', 'Yields at least 1 Potato at harvest, with a chance to produce, on average, 0.25 extra potatoes.'), { min: 1, extraChance: 0.2 });
	assert.deepEqual(readHarvest('When harvested, each has a 50/50 chance of giving either one or two Unmilled Rice, plus an additional 10% chance of one or more extra rice.', ''), { min: 1, max: 2, extraChance: 0.1 });
	assert.deepEqual(readHarvest('', 'Harvesting a sunflower will also produce 0-2 Sunflower Seeds.'), { min: 1 }, 'the seeds are not the crop');
	assert.equal(cropNotes('===[[File:Corn.png]] [[Corn]]===\nTall.\n{|table|}\n===[[File:Hops.png]] [[Hops]]===\nClimbs.\n{|', 'Hops').trim(), 'Climbs.');
});

test('the crops in the data have their harvest', () => {
	assert.deepEqual(item('coffee-bean').harvest, { min: 4, extraChance: 0.02, regrowDays: 2 });
	assert.deepEqual(item('parsnip').harvest, { min: 1 });
	assert.equal(items.filter((one) => one.harvest?.regrowDays).length, 17);
});

test('a thing that you make by hand has no season', () => {
	assert.equal(item('scarecrow').seasons, null);
	assert.ok(isInSeason(item('lightning-rod'), 'winter'));
});
