// Tests the rules of the app: lookups, bundles, search and the save. Run: npm test -w stardew-companion
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasLook } from '../src/art/animals.ts';
import { hasDrawing } from '../src/art/buildings.ts';
import { PAINT } from '../src/art/colors.ts';
import { paintFace } from '../src/art/faces.ts';
import { lookOf, NAMES_WITH_A_LOOK, paintItem } from '../src/art/item-art.ts';
import { SHAPES } from '../src/art/shapes/index.ts';
import { bundleData, fansOf, itemById, items, isInSeason, universalGiftsFor, villagerById, villagers } from '../src/core/data.ts';
import { allTasks, bundleProgress, farmBundles, farmProgress, farmTasks, filterTasks, isOpen, jojaProgress, needsFor, newFarm, PAID, toggleJoja, toggleRemixBundle, toggleRemixItem, toggleTask, unpickedCount } from '../src/core/farm.ts';
import type { Farm } from '../src/core/farm.ts';
import { mergeFarms, newSave, readSave, SCHEMA_VERSION } from '../src/core/save.ts';
import { search } from '../src/core/search.ts';
import { bestBuy, compareSpeeds, saleToday, speedGros } from '../src/core/speed-gro.ts';
import { daysToGrow } from '../src/core/growth-stages.ts';
import { SEASON_NOTES } from '../src/core/season-notes.ts';
import { whatToBuy } from '../src/core/buy.ts';
import type { Answer, Goal } from '../src/core/buy.ts';
import { hoursOf, whatBites } from '../src/core/fish.ts';
import type { DayPart } from '../src/core/fish.ts';
import { birthdayGifts } from '../src/core/gifts.ts';
import { fishIn, isRodFish, leavingAfter, plantsIn, skyFor, specialIn, wantedIn, wildIn, yearOf } from '../src/core/seasons.ts';
import { averageHarvest, growingOf, pageItemOf } from '../src/core/crops.ts';
import { animalById, animals, animalsGiving, eggOf, goldPerDay, produceOf } from '../src/core/animals.ts';
import { animalsIn, buildingById, buildingGroups, buildings, buildingsUsing, chainOf, homeOf, totalOf } from '../src/core/buildings.ts';
import { craftGroups } from '../src/core/crafting.ts';
import { hasWords } from '../src/core/words.ts';
import { honeyFrom, onlySourceOf, roeFrom, sourcesOf, waysToSell } from '../src/core/goods.ts';
import { skillsFor, switchSkill } from '../src/core/skills.ts';
import type { Skills } from '../src/core/skills.ts';
import { readSourceParts } from '../src/core/sources.ts';
import { mostOf, newPlan, outcomeOf, shopFor, withoutSeeds, withSeeds, withSpeedGro } from '../src/core/plan.ts';
import type { Plan } from '../src/core/plan.ts';
import { link, readAddress } from '../src/state/address.ts';
import { buildingNote, recipeText } from '../src/ui/craft/recipe-text.ts';
import { skillNote } from '../src/ui/item/worth-text.ts';
import { SEASONS } from '../src/core/types.ts';
import type { Item, Season } from '../src/core/types.ts';
import { cropNotes, readGrowth, readHarvest, readSale, seedOf } from './wiki/crops.ts';
import { readCalendar, readStages } from './wiki/speed-gro.ts';
import { readAnyOf, readGoodPrice, readOneOf, readTime, readYield, withoutFuel } from './wiki/goods.ts';

const standard = (id: string) => bundleData.standard.find((bundle) => bundle.id === id)!;
const remixed = (id: string) => bundleData.remixed.bundles.find((bundle) => bundle.id === id)!;
const slotOf = (id: string) => bundleData.remixed.slots.find((slot) => slot.bundles.includes(id))!;
const names = (query: string, farm: Farm | null = null) =>
	search(query, farm).map((result) => (result.type === 'item' ? result.item : result.type === 'animal' ? result.animal : result.type === 'building' ? result.building : result.type === 'villager' ? result.villager : result.bundle).name);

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

test('a birthday starts with the loved gift that is the least work', () => {
	const of = (season: Season, id: string) => birthdayGifts(season, newPlan()).find(({ villager }) => villager.id === id)!;
	const ways = (season: Season, id: string) => of(season, id).loved.map(({ item: { id: gift }, way }) => [gift, way]);
	assert.deepEqual(ways('spring', 'shane')[0], ['beer', 'buy']);
	assert.deepEqual(ways('fall', 'abigail')[0], ['amethyst', 'mine']);
	assert.ok(ways('fall', 'abigail').some(([gift, way]) => gift === 'pumpkin' && way === 'too-slow'), 'a pumpkin of fall 1 is ready on fall 14');
	const parsnip = of('spring', 'pam').loved.find((gift) => gift.item.id === 'parsnip')!;
	assert.deepEqual([parsnip.way, parsnip.plantBy], ['grow', 14]);
	assert.equal(of('spring', 'shane').liked, undefined, 'an easy loved gift needs no second choice');
	assert.equal(of('spring', 'lewis').liked?.item.id, 'salad', 'every gift that Lewis loves is a lot of work');
	assert.equal(of('summer', 'leo').liked?.way, 'pick-up', 'what costs nothing goes before what you buy');
});

test('what to buy depends on the gold, the room, the day and what you want', () => {
	const ask = (change: Partial<Plan>, season: Season = 'spring', goal: Goal = 'most') => whatToBuy({ ...newPlan(), ...change }, season, goal);
	const first = (answer: Answer) => {
		const { offer, count, cost, earns, speed } = answer.advice[0];
		return [offer.crop.id, count, cost, earns, speed.speedGro?.id ?? null];
	};
	assert.deepEqual(first(ask({})), ['green-bean', 8, 480, 1440, null]);
	assert.deepEqual(first(ask({}, 'spring', 'fast')), ['parsnip', 25, 500, 375, null]);
	assert.deepEqual(first(ask({ gold: 20000 }, 'summer')).slice(0, 2), ['blueberry', 50], 'never more than you have room for');
	assert.equal(first(ask({ gold: 20000 }, 'summer'))[4], 'speed-gro', 'with a lot of gold, a Speed-Gro pays');
	assert.equal(ask({ room: 3 }).advice[0].count, 3);
	assert.deepEqual(ask({ gold: 10 }), { advice: [], cheapest: 20 });
	assert.deepEqual(ask({ day: 28 }), { advice: [], cheapest: null });
	assert.deepEqual(ask({}, 'winter'), { advice: [], cheapest: null });
	for (const season of SEASONS) for (const gold of [0, 77, 5000]) for (const { cost, count, earns } of ask({ gold }, season).advice) assert.ok(cost <= gold && count > 0 && earns > 0);
});

test('the hours of a fish are read from the words of the wiki', () => {
	assert.deepEqual(hoursOf(item('halibut')), [{ from: 6, to: 11 }, { from: 19, to: 26 }]);
	assert.deepEqual(hoursOf(item('midnight-carp')), [{ from: 22, to: 26 }]);
	assert.deepEqual(hoursOf(item('blobfish')), [{ from: 17, to: 26 }]);
	assert.deepEqual(hoursOf(item('chub')), [{ from: 6, to: 26 }]);
	for (const fish of items.filter(isRodFish)) for (const { from, to } of hoursOf(fish)) assert.ok(from >= 6 && to <= 26 && from < to, fish.name);
});

test('a fish bites at its own time, in its own weather', () => {
	const bites = (season: Season, part: DayPart, isRaining: boolean) => whatBites(season, { part, isRaining });
	const at = (answer: ReturnType<typeof whatBites>, water: string) => idsOf(answer.now.find((entry) => entry.water === water)?.fish ?? []);
	assert.ok(at(bites('spring', 'morning', true), 'river').includes('catfish'));
	assert.ok(!at(bites('spring', 'morning', false), 'river').includes('catfish'), 'only in the rain');
	assert.ok(idsOf(bites('spring', 'morning', false).later).includes('catfish'));
	assert.ok(at(bites('summer', 'afternoon', false), 'ocean').includes('pufferfish'));
	assert.ok(!at(bites('summer', 'night', false), 'ocean').includes('tuna'), 'one hour of the evening is not worth it');
	assert.ok(at(bites('spring', 'night', true), 'legend').includes('legend'));
	const ocean = bites('winter', 'night', false).now.find(({ water }) => water === 'ocean')!.fish.map((fish) => fish.sellPrice ?? 0);
	assert.deepEqual(ocean, [...ocean].sort((a, b) => b - a), 'the best price comes first');
});

test('an address survives the way there and back, and a broken one does not stop the app', () => {
	assert.deepEqual(readAddress(link('item', 'parsnip')), { screen: 'item', id: 'parsnip' });
	assert.deepEqual(readAddress(link('farm-edit', 'a/b %')), { screen: 'farm-edit', id: 'a/b %' });
	assert.deepEqual(readAddress(''), { screen: 'buy', id: null });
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
	assert.deepEqual(readSale("Pierre's General Store (20g) • JojaMart (25g)"), { shop: 'pierre', price: 20 });
	assert.deepEqual(readSale("Pierre's General Store: 100g (Year 2+) • Traveling Cart"), { shop: 'pierre', price: 100, fromYear: 2 });
	assert.deepEqual(readSale('Oasis (4,000g)'), { shop: 'oasis', price: 4000 });
	assert.equal(readSale('Island Trader (Magma Cap ×1)'), undefined);
	assert.deepEqual(item('strawberry-seeds').sale, { shop: 'egg-festival', price: 100 });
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

test('a crop brings in the same gold a day as on the wiki', () => {
	// From the page "Crops", for a seed that is planted on day 1. The wiki leaves out small chances of more.
	const WIKI = { 'blueberry-seeds': ['summer', 20.8], 'potato-seeds': ['spring', 8.33], 'cauliflower-seeds': ['spring', 7.92], 'parsnip-seeds': ['spring', 3.75], 'pumpkin-seeds': ['fall', 16.92], 'corn-seeds': ['summer', 7.41] } as const;
	for (const [id, [season, perDay]] of Object.entries(WIKI)) {
		const { days, gold } = growingOf(item(id), season, 1, [])!;
		const mine = (days.length * gold - item(id).sale!.price) / (days.at(-1)! - 1);
		assert.ok(Math.abs(mine - perDay) < 0.2, `${id}: ${mine} and not ${perDay}`);
	}
});

test('a crop is harvested up to day 28, and on into the next season when it can', () => {
	const daysOf = (id: string, season: Season, day: number) => growingOf(item(id), season, day, [])?.days;
	assert.deepEqual(daysOf('blueberry-seeds', 'summer', 1), [14, 18, 22, 26]);
	assert.deepEqual(daysOf('parsnip-seeds', 'spring', 24), [28]);
	assert.deepEqual(daysOf('parsnip-seeds', 'spring', 25), []);
	assert.equal(daysOf('corn-seeds', 'summer', 20)?.[0], 34);
	assert.equal(growingOf(item('mixed-seeds'), 'spring', 1, []), null);
});

test('the average harvest counts the chance of more', () => {
	assert.equal(averageHarvest({ min: 1 }), 1);
	assert.equal(averageHarvest({ min: 1, extraChance: 0.2 }), 1.25);
	assert.equal(averageHarvest({ min: 1, max: 2, extraChance: 0.1 }).toFixed(2), '1.61');
});

const planOf = (change: Partial<Plan>): Plan => ({ ...newPlan(), ...change });
const onSale = (plan: Plan, season: Season) => shopFor(plan, season).offers.map((offer) => offer.item.id);
const whyNot = (plan: Plan, season: Season, id: string) => shopFor(plan, season).notToday.find(({ plant }) => plant.item.id === id)?.why;

test('each seed of a season is on sale, or it says why not', () => {
	for (const season of SEASONS) {
		const all = plantsIn(season).crops.map((plant) => plant.item.id).sort();
		for (const day of [1, 13, 28]) {
			const { offers, notToday } = shopFor(planOf({ day }), season);
			assert.deepEqual([...offers.map((offer) => offer.item.id), ...notToday.map(({ plant }) => plant.item.id)].sort(), all, `${season} ${day}`);
		}
	}
});

test('the shop only offers what you can buy that day', () => {
	assert.ok(!onSale(planOf({ day: 12 }), 'spring').includes('strawberry-seeds'));
	assert.ok(onSale(planOf({ day: 13 }), 'spring').includes('strawberry-seeds'));
	assert.equal(whyNot(planOf({ day: 14 }), 'spring', 'strawberry-seeds'), 'festival');
	assert.equal(whyNot(planOf({}), 'spring', 'garlic-seeds'), 'later-year');
	assert.ok(onSale(planOf({ isLaterYear: true }), 'spring').includes('garlic-seeds'));
	assert.equal(whyNot(planOf({}), 'spring', 'rhubarb-seeds'), 'desert');
	assert.ok(onSale(planOf({ hasDesert: true }), 'spring').includes('rhubarb-seeds'));
	assert.equal(whyNot(planOf({ day: 25 }), 'spring', 'parsnip-seeds'), 'too-late');
	assert.equal(whyNot(planOf({}), 'spring', 'carrot-seeds'), 'no-shop');
	assert.equal(whyNot(planOf({}), 'spring', 'grass-starter'), 'no-crop');
	assert.deepEqual(onSale(newPlan(), 'winter'), []);
	assert.equal(onSale(newPlan(), 'summer')[0], 'blueberry-seeds', 'the best earner per day comes first');
});

const outcome = (plan: Plan, season: Season) => outcomeOf(shopFor(plan, season).offers, plan);

test('a plan adds up what you pay and what you get', () => {
	let plan = withSeeds(newPlan(), 'spring', 'parsnip-seeds', 10);
	plan = withSeeds(plan, 'spring', 'potato-seeds', 6);
	const { cost, left, sales, end, later, harvests } = outcome(plan, 'spring');
	assert.deepEqual({ cost, left, sales, end, later }, { cost: 500, left: 0, sales: 950, end: 950, later: 0 });
	assert.deepEqual(harvests.map(({ day, gold }) => [day, gold]), [[5, 350], [7, 600]]);
	assert.equal(outcome(withoutSeeds(plan, 'spring'), 'spring').end, 500);
	assert.equal(outcome({ ...plan, gold: 450 }, 'spring').left, -50);
});

test('the example of 20 Blueberry seeds', () => {
	const plan = withSeeds(planOf({ gold: 1600 }), 'summer', 'blueberry-seeds', 20);
	const { harvests, sales } = outcome(plan, 'summer');
	assert.deepEqual(harvests.map(({ day }) => day), [14, 18, 22, 26]);
	assert.equal(sales, 12082);
	assert.equal(harvests[0].picked[0].pieces, 60);
});

test('what comes in after the season is counted apart', () => {
	const plan = withSeeds(planOf({ gold: 150 }), 'summer', 'corn-seeds', 1);
	const { sales, later } = outcome(plan, 'summer');
	assert.deepEqual([sales, later], [200, 350]);
});

test('a day too late hides a seed from the plan, and going back brings it back', () => {
	const plan = withSeeds(newPlan(), 'spring', 'parsnip-seeds', 5);
	assert.equal(outcome({ ...plan, day: 26 }, 'spring').cost, 0);
	assert.equal(outcome({ ...plan, day: 3 }, 'spring').cost, 100);
	assert.equal(outcome(plan, 'summer').cost, 0, 'each season has its own seeds');
});

test('Max buys what the gold allows, and never takes seeds away', () => {
	const mostParsnip = (plan: Plan) => mostOf(shopFor(plan, 'spring').offers.find((offer) => offer.item.id === 'parsnip-seeds')!, outcome(plan, 'spring').left);
	assert.equal(mostParsnip(newPlan()), 25);
	assert.equal(mostParsnip(withSeeds(newPlan(), 'spring', 'potato-seeds', 9)), 2);
	assert.equal(mostParsnip(withSeeds(planOf({ gold: 40 }), 'spring', 'parsnip-seeds', 5)), 5);
});

const offerOf = (plan: Plan, season: Season, id: string) => shopFor(plan, season).offers.find((offer) => offer.item.id === id);

test('the plan counts the Speed-Gro of a seed: its price, its days and what it brings in', () => {
	const plain = withSeeds(planOf({ gold: 5000 }), 'summer', 'blueberry-seeds', 10);
	const fast = withSpeedGro(plain, 'summer', 'blueberry-seeds', 'speed-gro');
	const { cost, harvests, speedNeeds, moreWithSpeed, end } = outcome(fast, 'summer');
	assert.deepEqual(harvests.map(({ day }) => day), [12, 16, 20, 24, 28]);
	assert.deepEqual([cost, moreWithSpeed, end - outcome(plain, 'summer').end], [1800, 510, 510]);
	assert.deepEqual(speedNeeds.map(({ speedGro, count, price }) => [speedGro.id, count, price]), [['speed-gro', 10, 100]]);
	assert.equal(harvests[0].picked[0].speedGro?.id, 'speed-gro');
	assert.equal(mostOf(offerOf(planOf({ gold: 500, speedGros: fast.speedGros }), 'summer', 'blueberry-seeds')!, 500), 2, 'a seed and its Speed-Gro cost 180g');
	assert.deepEqual(withSeeds(fast, 'summer', 'blueberry-seeds', 0).speedGros.summer, {});
	assert.deepEqual(withoutSeeds(fast, 'summer').speedGros.summer, {});
	const order = (plan: Plan) => onSale(plan, 'summer');
	assert.deepEqual(order(fast), order(plain), 'a seed keeps its place in the list');
	assert.deepEqual(outcome({ ...plain, skills: ['tiller', 'agriculturist'] }, 'summer').harvests.map(({ day }) => day), [12, 16, 20, 24, 28], 'Agriculturist counts too');
	assert.equal(offerOf(withSpeedGro(plain, 'summer', 'blueberry-seeds', 'gone'), 'summer', 'blueberry-seeds')!.speed.speedGro, undefined, 'the app does not know it');
});

test('a Speed-Gro only costs gold when a shop has it that day', () => {
	const shops = (season: Season, change: Partial<Plan>) => speedGros.map((speedGro) => saleToday(speedGro, season, planOf(change))?.price);
	assert.deepEqual(shops('spring', { day: 14 }), [undefined, undefined, undefined], "Pierre's starts on spring 15");
	assert.deepEqual(shops('spring', { day: 15 }), [100, undefined, undefined]);
	assert.deepEqual(shops('spring', { day: 1, isLaterYear: true }), [100, 150, undefined]);
	assert.deepEqual(shops('summer', { day: 4, isLaterYear: true, hasDesert: true }), [100, 80, undefined], 'the Oasis on a Thursday');
	assert.deepEqual(shops('summer', { day: 5, isLaterYear: true, hasDesert: true }), [100, 150, undefined]);
	const hyper = withSpeedGro(withSeeds(newPlan(), 'summer', 'blueberry-seeds', 2), 'summer', 'blueberry-seeds', 'hyper-speed-gro');
	const { cost, speedNeeds } = outcome(hyper, 'summer');
	assert.deepEqual([cost, speedNeeds[0].price], [160, undefined]);
});

test('Speed-Gro saves a seed that is too late without it', () => {
	const late = planOf({ day: 17, gold: 1000 });
	const offer = offerOf(late, 'summer', 'melon-seeds')!;
	assert.deepEqual([offer.speed.speedGro?.id, offer.days, offer.choices[0].days], ['speed-gro', [27], []]);
	assert.equal(outcome(withSeeds(late, 'summer', 'melon-seeds', 1), 'summer').moreWithSpeed, 70);
	assert.equal(whyNot(planOf({ day: 25 }), 'spring', 'parsnip-seeds'), 'too-late', 'it would cost more than it earns');
});

test('a plan is saved, and a damaged part of it starts fresh', () => {
	const plansOf = (plans: unknown) => {
		const read = readSave(JSON.stringify({ ...newSave(), plans }));
		return read.ok ? read.save.plans : read.problem;
	};
	const plan = withSpeedGro(withSeeds(planOf({ day: 9, gold: 1234, hasDesert: true }), 'fall', 'yam-seeds', 3), 'fall', 'yam-seeds', 'speed-gro');
	assert.deepEqual(plansOf({ moss: plan }), { moss: { ...plan, seeds: { spring: {}, summer: {}, fall: { 'yam-seeds': 3 }, winter: {} }, speedGros: { spring: {}, summer: {}, fall: { 'yam-seeds': 'speed-gro' }, winter: {} } } });
	assert.deepEqual(plansOf(undefined), {}, 'a save from before the plan');
	const damaged = plansOf({ moss: { day: 40, gold: -1, seeds: { fall: { 'yam-seeds': 'many', 'beet-seeds': 0 } }, speedGros: { fall: { 'yam-seeds': 7 } } }, other: 3 });
	assert.deepEqual(damaged, { moss: { ...newPlan(), seeds: { spring: {}, summer: {}, fall: {}, winter: {} }, speedGros: { spring: {}, summer: {}, fall: {}, winter: {} } } });
});

const ARTISAN: Skills = ['tiller', 'artisan'];
const ways = (id: string, skills: Skills = []) => Object.fromEntries(waysToSell(item(id), skills).map((way) => [way.item.id, way.each]));

test('a crop is worth more when you make something from it', () => {
	assert.deepEqual(Object.entries(ways('potato')), [['pickles', 210], ['juice', 180], ['potato', 80]], 'the most gold first');
	assert.deepEqual(ways('potato', ARTISAN), { pickles: 294, juice: 252, potato: 88 });
	assert.deepEqual(ways('blueberry'), { jelly: 150, wine: 150, 'dried-fruit': 80, blueberry: 50 });
	assert.equal(ways('blueberry', ARTISAN)['dried-fruit'], 112, 'five make one, so this is a fifth of it');
	assert.deepEqual(ways('beet'), { pickles: 250, juice: 225, sugar: 150, beet: 100 }, 'one beet makes 3 sugar');
	assert.deepEqual(ways('apple'), { wine: 300, jelly: 250, 'dried-fruit': 155, apple: 100 }, 'the fruit of a tree too');
});

test('the wiki names the plants that a machine does not take', () => {
	assert.deepEqual(ways('hops'), { 'pale-ale': 300, pickles: 100, hops: 25 });
	assert.deepEqual(ways('grape'), { wine: 240, jelly: 210, raisins: 120, grape: 80 });
	assert.deepEqual(ways('sweet-gem-berry', ARTISAN), { 'sweet-gem-berry': 3000 });
	assert.deepEqual(ways('coffee-bean', ARTISAN), { coffee: 30, 'coffee-bean': 15 }, 'no skill raises Coffee or its bean');
	assert.deepEqual(ways('sunflower', ARTISAN), { oil: 100, sunflower: 88 }, 'no skill raises Oil');
	assert.deepEqual(ways('red-mushroom'), {}, 'no machine takes it');
});

test('a flower changes the honey, as in the table of the wiki', () => {
	const WIKI = { tulip: [160, 224], 'blue-jazz': [200, 280], 'summer-spangle': [280, 392], poppy: [380, 532], sunflower: [260, 364] };
	for (const [id, [plain, artisan]] of Object.entries(WIKI)) {
		assert.equal(honeyFrom(item(id), [])?.gold, plain, id);
		assert.equal(honeyFrom(item(id), ARTISAN)?.gold, artisan, id);
	}
	assert.equal(honeyFrom(item('crocus'), []), null);
	assert.equal(honeyFrom(item('potato'), []), null);
});

test('a good knows what it is made from', () => {
	const from = (id: string) => sourcesOf(item(id), []).map(({ from: source, way }) => [source.id, way.gold]);
	assert.deepEqual(from('pickles').slice(0, 2), [['magma-cap', 850], ['pumpkin', 690]]);
	assert.ok(!from('juice').some(([id]) => id === 'hops'));
	assert.deepEqual(from('cheese'), [['large-milk', 345], ['milk', 230]]);
	assert.deepEqual(from('refined-quartz'), [['fire-quartz', 150], ['quartz', 50]]);
	assert.deepEqual(from('caviar'), [['sturgeon', 500]]);
	assert.deepEqual(from('beer'), [], 'it is always made from wheat');
	assert.deepEqual([onlySourceOf(item('beer'))?.from.id, onlySourceOf(item('cheese')), onlySourceOf(item('hashbrowns'))], ['wheat', null, null]);
	const bar = onlySourceOf(item('copper-bar'));
	assert.deepEqual([bar?.from.id, bar?.count, bar?.fuel?.id], ['copper-ore', 5, 'coal']);
});

test('the quality and the number of a good count', () => {
	const RANCHER: Skills = ['rancher'];
	assert.deepEqual(ways('large-milk'), { cheese: 345, 'large-milk': 190 }, 'gold quality');
	assert.deepEqual(ways('large-brown-egg'), { mayonnaise: 285, 'large-brown-egg': 95 }, 'it shares the page of the Large Egg');
	assert.deepEqual([ways('golden-egg').mayonnaise, ways('golden-egg', RANCHER).mayonnaise], [855, 1026]);
	assert.equal(ways('ostrich-egg', RANCHER).mayonnaise, 2280);
	assert.deepEqual(ways('milk', RANCHER), { cheese: 276, milk: 150 });
	assert.deepEqual(ways('truffle', RANCHER), { 'truffle-oil': 1065, truffle: 625 }, 'a truffle is not an animal product');
	assert.deepEqual(ways('dinosaur-egg', RANCHER), { 'dinosaur-mayonnaise': 960, 'dinosaur-egg': 350 });
});

test('ore, gems, fish and wild food have ways to sell too', () => {
	assert.deepEqual(ways('copper-ore'), { 'copper-bar': 12, 'copper-ore': 5 });
	assert.deepEqual(ways('copper-bar', ['blacksmith']), { 'copper-bar': 90 });
	assert.deepEqual(ways('coal'), {}, 'coal is only the fuel');
	assert.deepEqual(ways('fire-opal', ['gemologist']), { 'fire-opal': 455 });
	assert.deepEqual(ways('salmon', ['fisher', 'angler']), { 'smoked-fish': 225, salmon: 112 }, 'Angler counts in place of Fisher');
	assert.deepEqual(ways('salmon', ['fisher', ...ARTISAN]), { 'smoked-fish': 262, salmon: 93 });
	assert.deepEqual(ways('morel'), { pickles: 350, 'dried-mushrooms': 230, morel: 150 });
	assert.deepEqual(ways('leek'), { pickles: 170, juice: 135, leek: 60 });
	assert.deepEqual(ways('maple-syrup', ['tapper']), { 'maple-syrup': 250 });
	assert.deepEqual(ways('green-algae'), {}, 'algae are not fish');
});

test('a fish in a pond gives roe', () => {
	const pond = (id: string) => {
		const way = roeFrom(item(id), []);
		return way && [way.roe.gold, way.aged.item.id, way.aged.gold];
	};
	assert.deepEqual(pond('salmon'), [67, 'aged-roe', 134]);
	assert.deepEqual(pond('sturgeon'), [130, 'caviar', 500]);
	assert.equal(pond('squid'), null);
	assert.equal(pond('potato'), null);
});

test('Speed-Gro takes off the same days as the game', () => {
	const daysOf = (id: string) => [10, 20, 25, 33, 35, 43].map((percent) => daysToGrow(item(id).growth!.stages!, percent));
	// From the growth calendars of the wiki.
	assert.deepEqual(daysOf('potato'), [5, 4, 4, 4, 3, 3]);
	assert.deepEqual(daysOf('blueberry'), [11, 10, 9, 8, 8, 7]);
	assert.deepEqual(daysOf('hot-pepper'), [4, 3, 3, 3, 3, 2], '20% of 5 days counts as a little more than one');
	assert.deepEqual(daysOf('hops'), [9, 8, 8, 7, 7, 7], 'a day is lost on a stage with none left');
	assert.deepEqual(daysOf('ancient-fruit'), [25, 22, 21, 18, 18, 15]);
	assert.equal(daysToGrow(item('yam').growth!.stages!, 10), 8, 'as players see in the game');
});

test('each Speed-Gro shows its harvests and what it brings in', () => {
	const compare = (id: string, change: Partial<Plan> = {}, season: Season = 'spring') => compareSpeeds(item(id), item(item(id).seed!), { ...newPlan(), ...change }, season)!;
	const rows = (id: string, change: Partial<Plan> = {}, season?: Season) => compare(id, change, season).speeds.map(({ growsFor, harvests, more }) => [growsFor, harvests.length, more]);
	assert.deepEqual(rows('potato'), [[6, 4, 0], [5, 5, -50], [4, 6, -50], [4, 6, 100]]);
	assert.deepEqual(rows('blueberry'), [[13, 4, 0], [11, 5, 51], [9, 5, 1], [8, 5, 151]], 'the days between two harvests stay the same');
	assert.deepEqual(compare('blueberry').speeds[1].harvests, [12, 16, 20, 24, 28]);
	assert.deepEqual(rows('starfruit'), [[13, 2, 0], [11, 2, -100], [9, 3, 270], [8, 3, 350]], 'its seeds are from the Oasis, so the Speed-Gro can be too');
	assert.equal(rows('blueberry', { hasDesert: true })[2][2], 71, 'the Oasis is cheaper');
	assert.deepEqual(rows('starfruit', { skills: ['tiller', 'agriculturist'] }).map(([days]) => days), [11, 10, 8, 7]);
	assert.deepEqual(rows('cauliflower', { day: 18 }), [[12, 0, 0], [10, 1, -5], [9, 1, -55], [8, 1, 95]], 'only Speed-Gro is in time');
	assert.deepEqual(rows('potato', { day: 28 }).map(([, harvests, more]) => [harvests, more]), [[0, 0], [0, 0], [0, 0], [0, 0]]);
	assert.equal(bestBuy(compare('starfruit'))?.speedGro?.id, 'deluxe-speed-gro');
	assert.equal(bestBuy(compare('potato')), null, 'Hyper Speed-Gro is not in a shop');
	assert.equal(compare('cactus-fruit').season, null, 'it grows all year');
	assert.equal(compare('corn', {}, 'fall').season, 'fall');
	assert.equal(compareSpeeds(item('tea-leaves'), item('tea-sapling'), newPlan(), 'spring'), null, 'a bush is not a crop');
});

test('the growth stages and the calendars come from the wiki', () => {
	const table = '===[[File:Rice.png]] [[Rice]]===\n{|\n!Seeds\n|-\n|[[File:Rice Stage 1.png]]\n|-\n| 1 day\n| 2 days <sup>1</sup><br /> 1 day <sup>2</sup>\n|3 days\n|Total: 6 days\n|}\n===[[Next]]===';
	assert.deepEqual(readStages(table, 'Rice'), [1, 2, 3]);
	assert.equal(readStages(table, 'Next'), undefined);
	const calendar = (title: string, ...pictures: string[]) => `!colspan="7"|${title}\n${pictures.map((picture) => `|[[File:${picture}.png|center]]`).join('\n')}\n`;
	assert.deepEqual(readCalendar(calendar('Base', 'Kale Stage 1') + calendar('10%*', 'Kale Stage 1', 'Kale Stage 2', 'Kale') + calendar('25% Irrigated', 'Kale Stage 1', 'Kale') + calendar('10%*', 'Kale', 'Kale')), [
		{ percent: 10, days: 2, isIrrigated: false },
		{ percent: 25, days: 1, isIrrigated: true },
	]);
});

test('the skills follow the rules of the game', () => {
	assert.deepEqual(switchSkill(ARTISAN, 'agriculturist'), ['tiller', 'agriculturist'], 'Artisan or Agriculturist');
	assert.deepEqual(switchSkill(['tiller', 'agriculturist'], 'rancher'), ['rancher']);
	assert.deepEqual(switchSkill([], 'artisan'), ARTISAN, 'Artisan needs Tiller');
	assert.deepEqual(switchSkill(ARTISAN, 'tiller'), []);
	assert.deepEqual(switchSkill(ARTISAN, 'artisan'), ['tiller']);
	assert.deepEqual(switchSkill([...ARTISAN, 'fisher'], 'rancher'), ['rancher', 'fisher'], 'Rancher or Tiller');
	assert.deepEqual(switchSkill(['rancher'], 'artisan'), ARTISAN);
	assert.deepEqual(switchSkill(['blacksmith'], 'gemologist'), ['gemologist']);
	assert.deepEqual(switchSkill([], 'angler'), ['fisher', 'angler']);
});

test('a page explains only its own skills', () => {
	const note = (id: string) => skillNote(skillsFor(waysToSell(item(id), []).map((way) => way.item)));
	assert.equal(note('copper-ore'), 'Blacksmith: 50% more for metal bars.');
	assert.equal(note('milk'), 'Rancher: 20% more for animal products. Artisan: 40% more for artisan goods. In the game you have Rancher or Artisan, not both.');
	assert.equal(note('potato'), 'Tiller: 10% more for crops. Artisan: 40% more for artisan goods.');
});

test('an animal leads to what it gives, and back', () => {
	assert.equal(animals.length, 11);
	assert.deepEqual(animalsGiving(item('wool')).map((animal) => animal.id), ['rabbit', 'sheep']);
	assert.equal(eggOf(animalById.get('void-chicken')!)?.id, 'void-egg');
	for (const animal of animals) assert.ok(hasLook(animal.id), `${animal.name} has no picture`);
	const [first] = search('cow', null);
	assert.ok(first.type === 'animal' && first.animal.id === 'cow');
});

test('the names in a source are links when they have a page', () => {
	const linked = (source: string) => readSourceParts(source).flatMap((part) => part.item?.id ?? part.animal?.id ?? []);
	assert.deepEqual(linked('Geode, Omni Geode'), ['geode', 'omni-geode']);
	assert.deepEqual(linked('Pigs, Truffle Crabs'), ['pig']);
	assert.deepEqual(linked('Frozen Geode (5%), The Mines'), ['frozen-geode']);
	for (const { source } of items) if (source) assert.equal(readSourceParts(source).map((part) => part.text).join(''), source);
	assert.ok(item('geode').contains?.includes('alamite'));
});

test('the plan counts Tiller', () => {
	const plan = withSeeds(withSeeds(newPlan(), 'spring', 'parsnip-seeds', 10), 'spring', 'potato-seeds', 6);
	assert.equal(outcome({ ...plan, skills: ['tiller'] }, 'spring').end, 1040);
});

test('a seed and its crop are one page and one search result', () => {
	assert.equal(pageItemOf(item('potato-seeds')).id, 'potato');
	assert.equal(pageItemOf(item('coffee-bean')).id, 'coffee-bean');
	assert.equal(pageItemOf(item('spring-seeds')).id, 'spring-seeds');
	assert.equal(names('potato').filter((name) => name.startsWith('Potato')).length, 1);
	assert.equal(names('potato seeds')[0], 'Potato');
	assert.equal(names('rare seed')[0], 'Sweet Gem Berry');
	assert.equal(new Set(names('seeds')).size, names('seeds').length);
});

test('the goods are read from the words of the wiki', () => {
	const find = (name: string) => ['grape', 'wheat', 'hops', 'tea-leaves', 'corn', 'sunflower', 'crocus'].find((id) => id === name.toLowerCase().replace(' ', '-') || `${id}s` === name.toLowerCase());
	assert.deepEqual(readAnyOf('Any Fruit except Grapes (5)', '', find), { groups: ['fruit'], count: 5, except: ['grape'] });
	assert.deepEqual(readAnyOf('Any vegetable (1) (other than Wheat, Hops, & Tea Leaves) or Any positive energy foraged item (1) (other than Mushrooms)', '', find), { groups: ['vegetable', 'forage'], count: 1, except: ['wheat', 'hops', 'tea-leaves'] });
	assert.deepEqual(readAnyOf('Various flowers', '[[Flowers]] not listed below (i.e., [[Crocus]]) do not influence the price', find), { groups: ['flower'], count: 1, except: ['crocus'] });
	assert.deepEqual(readAnyOf('Any vegetable or foraged item', '', find), { groups: ['vegetable', 'forage', 'mushroom'], count: 1 });
	assert.deepEqual(readAnyOf('Any positive energy mushrooms (5)', '', find), { groups: ['mushroom'], count: 5 });
	assert.deepEqual(withoutFuel('Any Fish (1), Coal ×1'), { note: 'Any Fish (1)', fuel: { fuel: 'coal' } });
	assert.deepEqual(readGoodPrice('(7.5 × mushroom Base Price) + 25'), { times: 7.5, plus: 25 });
	assert.deepEqual(readGoodPrice('7.5 × Fruit Base Price + 25'), { times: 7.5, plus: 25 });
	assert.deepEqual(readGoodPrice('2.25 × Base Vegetable / Forage Price'), { times: 2.25, plus: 0 });
	assert.deepEqual(readOneOf('Corn ×1 or Sunflower ×1', find), [{ item: 'corn', count: 1 }, { item: 'sunflower', count: 1 }]);
	assert.equal(readOneOf('Quartz ×1, Coal ×1 or Fire Quartz ×1, Coal ×1', find), undefined);
	assert.equal(readYield('3 Sugar per Beet'), 3);
	assert.deepEqual(['6000m (≈4d)', '4000 minutes or 2-3 days,', '120m (2h)', '9h 20m', '≤10m', '1750m (≈1d)', '9 or 4 days'].map(readTime), ['about 4 days', '2 to 3 days', '2 hours', '9 hours 20 minutes', '10 minutes or less', 'about 1 day', '9 or 4 days']);
});

test('a saved plan keeps the skills that the app knows', () => {
	const skillsFrom = (skills: unknown) => {
		const read = readSave(JSON.stringify({ ...newSave(), plans: { moss: { ...newPlan(), skills } } }));
		return read.ok && read.save.plans.moss.skills;
	};
	assert.deepEqual(skillsFrom(['artisan', 'tiller', 'wizard', 3]), ['tiller', 'artisan']);
	assert.deepEqual(skillsFrom(undefined), []);
});

test('a thing that you make by hand has no season', () => {
	assert.equal(item('scarecrow').seasons, null);
	assert.ok(isInSeason(item('lightning-rod'), 'winter'));
});

test('a building has its price, its materials and the buildings before it', () => {
	const deluxe = buildingById.get('deluxe-coop')!;
	assert.deepEqual([deluxe.price, deluxe.days, deluxe.materials], [20000, 2, [{ item: 'wood', count: 500 }, { item: 'stone', count: 200 }]]);
	assert.deepEqual(chainOf(deluxe).map(({ name }) => name), ['Coop', 'Big Coop', 'Deluxe Coop']);
	assert.deepEqual(totalOf(chainOf(deluxe)), { price: 34000, materials: [{ item: 'wood', count: 1200 }, { item: 'stone', count: 450 }] });
	assert.equal(buildingById.get('gold-clock')!.price, 10_000_000);
	assert.ok(buildingsUsing('hardwood').some(({ id }) => id === 'stable'));
});

test('an animal knows its building, and the building its animals', () => {
	for (const animal of animals) assert.ok(animalsIn(homeOf(animal)).includes(animal), animal.name);
	assert.deepEqual(animalsIn(buildingById.get('coop')!).map(({ id }) => id), ['chicken']);
	assert.ok(animalsIn(buildingById.get('deluxe-barn')!).some(({ id }) => id === 'cow'), 'a Cow can live in a better Barn');
});

test('every building has a picture, a few words and a place in one group', () => {
	for (const building of buildings) assert.ok(hasDrawing(building.id) && buildingNote(building), building.name);
	const grouped = buildingGroups.flatMap((group) => group.buildings);
	assert.equal(new Set(grouped).size, buildings.length);
	assert.equal(grouped.length, buildings.length);
});

test('every recipe is in one group, and says how you learn it', () => {
	const grouped = craftGroups.flatMap((group) => group.recipes);
	assert.deepEqual(items.filter((item) => item.craft && !grouped.includes(item)), []);
	assert.equal(new Set(grouped).size, grouped.length);
	for (const { name, recipe } of grouped) assert.ok(recipe && !/Skill Icon|Mail -|\bgem\b|for,/.test(recipeText(recipe)), `${name}: ${recipe}`);
	assert.equal(recipeText('Farming Skill Icon (Level 8)'), 'Farming level 8');
	assert.equal(recipeText('Krobus (Mail - 3+)'), 'A letter from Krobus at 3 hearts');
	assert.equal(recipeText('Desert Trader for, Iridium Bar ×10'), 'Buy the recipe: Desert Trader, Iridium Bar ×10');
});

test('an animal shows what its goods are worth', () => {
	const cow = produceOf(animalById.get('cow')!, []);
	assert.deepEqual(cow.map(({ item, gold, best, isForFriends }) => [item.name, gold, best?.item.name, best?.gold, isForFriends]), [['Milk', 125, 'Cheese', 230, false], ['Large Milk', 190, 'Cheese', 345, true]]);
	assert.equal(goldPerDay(animalById.get('cow')!, []), 230);
	assert.equal(goldPerDay(animalById.get('goat')!, []), 200, 'a Goat gives milk every second day');
});

test('the search of a page looks at the start of each word', () => {
	assert.ok(hasWords('', 'Anything'));
	assert.ok(hasWords('blu jazz', 'Blue Jazz'));
	assert.ok(hasWords('coop', 'Chicken', 'Big Coop'));
	assert.ok(!hasWords('oop', 'Big Coop'));
	assert.ok(names('big coop').includes('Big Coop'), 'Look up finds a building too');
	const farm = newFarm('Test', 'community', 'standard');
	const crops = standard('spring-crops-bundle');
	assert.deepEqual(filterTasks(farm, crops, { stillNeeded: false, season: null, words: 'pota' }).map(({ item }) => item), ['potato']);
	assert.equal(filterTasks(farm, crops, { stillNeeded: false, season: null, words: 'spring' }).length, crops.rows.length);
});
