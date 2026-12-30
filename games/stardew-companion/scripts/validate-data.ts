// Checks the game data in src/data. Run: npm run validate -w stardew-companion
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Animal, Building, Bundle, BundleData, Festival, Harvest, Item, ItemId, JojaData, UniversalGifts, Villager } from '../src/core/types.ts';
import { SEASONS } from '../src/core/types.ts';

const GIFTABLE_VILLAGERS = 34;
const BUNDLES = 30;
const ROOMS = 6;
const DAYS = 28;
const ANIMALS = 11;
const BUILDINGS = 26;

const items = read<Item[]>('items');
const animals = read<Animal[]>('animals');
const buildings = read<Building[]>('buildings');
const villagers = read<Villager[]>('villagers');
const universal = read<UniversalGifts>('universal-gifts');
const bundles = read<BundleData>('bundles');
const festivals = read<Festival[]>('festivals');
const joja = read<JojaData>('joja');

const itemIds = new Set(items.map((item) => item.id));
const allBundles = [...bundles.standard, ...bundles.remixed.bundles, bundles.missing];
const problems: string[] = [];

check(villagers.length === GIFTABLE_VILLAGERS, `${GIFTABLE_VILLAGERS} villagers can receive gifts, but the data has ${villagers.length}.`);
check(bundles.standard.length === BUNDLES, `The Community Center has ${BUNDLES} bundles, but the data has ${bundles.standard.length}.`);
check(new Set(bundles.standard.map((bundle) => bundle.room)).size === ROOMS, `The standard bundles are not in ${ROOMS} rooms.`);
check(bundles.rooms.length === ROOMS, `The Community Center has ${ROOMS} rooms, but the data has ${bundles.rooms.length}.`);

checkUnique('item', items.map((item) => item.id));
checkUnique('animal', animals.map((animal) => animal.id));
checkUnique('villager', villagers.map((villager) => villager.id));
checkUnique('bundle', allBundles.map((bundle) => bundle.id));

for (const villager of villagers) {
	const { birthday, name } = villager;
	check(birthday !== null && isDate(birthday.season, birthday.day), `${name} has no valid birthday.`);
	checkItems(`the gifts of ${name}`, [...villager.loves, ...villager.likes, ...villager.exceptions]);
}
checkItems('the universal gifts', [...universal.loves, ...universal.likes]);

allBundles.forEach(checkBundle);
checkRemixedSlots();

for (const item of items) {
	checkItems(`the recipe of ${item.name}`, (item.ingredients ?? []).map((ingredient) => ingredient.item));
	checkItems(`the choices for ${item.name}`, [...(item.oneOf ?? []).map((choice) => choice.item), ...(item.contains ?? []), ...(item.fuel ? [item.fuel] : [])]);
	if (item.seed) checkItems(`the seed of ${item.name}`, [item.seed]);
	check(!item.growth?.stages || item.growth.stages.reduce((sum, days) => sum + days, 0) === item.growth.days, `The stages of ${item.name} do not add up to its growing time.`);
	check(!item.speedGro || (item.speedGro.percent > 0 && item.speedGro.sales.every(({ price }) => price > 0)), `${item.name} has a speed or a price that cannot be right.`);
	check(!item.growth || item.growth.days === null || item.growth.days > 0, `${item.name} has a growing time that is not a number of days.`);
	check(!item.seed === !item.harvest, `${item.name} needs both a seed and a harvest, or neither.`);
	if (item.harvest) checkHarvest(item.name, item.harvest);
	check(item.kind !== 'Crafted' || !item.seasons, `${item.name} is made by hand, so it has no season.`);
	check(!item.seasons || item.seasons.every((season) => SEASONS.includes(season)), `${item.name} has a season that does not exist.`);
}
check(animals.length === ANIMALS, `The game has ${ANIMALS} farm animals, but the data has ${animals.length}.`);
for (const { name, price, hatchesFrom, building, grownAfter, givesEvery, gives, needsFriendship } of animals) {
	checkItems(`the things from the ${name}`, [...gives, ...(hatchesFrom ? [hatchesFrom] : [])]);
	check(price !== null || hatchesFrom !== undefined, `Nobody can get a ${name}: it has no price and no egg.`);
	check(Boolean(building) && grownAfter >= 0 && givesEvery >= 1, `${name} has no building, or days that cannot be right.`);
	check(gives.some((id) => !needsFriendship.includes(id)) && needsFriendship.every((id) => gives.includes(id)), `${name} gives nothing to a new farmer, or its better things are not in its list.`);
}
check(buildings.length === BUILDINGS, `Robin and the Wizard build ${BUILDINGS} things, but the data has ${buildings.length}.`);
checkUnique('building', buildings.map((building) => building.id));
for (const { name, price, materials, days, upgradeOf } of buildings) {
	checkItems(`the materials of the ${name}`, materials.map((material) => material.item));
	check(price > 0 && days >= 0 && materials.every(({ count }) => count > 0), `${name} has a price, a time or a material that cannot be right.`);
	check(!upgradeOf || buildings.some((building) => building.id === upgradeOf), `${name} is made from a building that does not exist.`);
}
for (const { name, building } of animals) check(buildings.some((home) => home.name === building), `${name} lives in a ${building}, and that building is not in the data.`);
for (const { name, kind, craft, recipe } of items) {
	check(kind !== 'Crafted' || craft !== undefined, `${name} has no group on the crafting page.`);
	check(!craft || Boolean(recipe), `Nobody can learn to craft ${name}.`);
}
for (const festival of festivals) {
	check(isDate(festival.season, festival.from) && isDate(festival.season, festival.to) && festival.from <= festival.to, `${festival.name} has no valid date.`);
}
check(joja.membership > 0, 'The Joja membership has no price.');
for (const project of joja.projects) check(project.price > 0, `The Joja project ${project.name} has no price.`);

if (problems.length > 0) {
	console.error(`The game data has ${problems.length} problems:\n${problems.map((problem) => `  ✗ ${problem}`).join('\n')}`);
	process.exit(1);
}
console.log(`✓ Game data: ${items.length} items, ${animals.length} animals, ${buildings.length} buildings, ${villagers.length} villagers, ${bundles.standard.length} bundles in ${bundles.rooms.length} rooms.`);

function read<T>(name: string): T {
	return JSON.parse(readFileSync(join(import.meta.dirname, '../src/data', `${name}.json`), 'utf8')) as T;
}

function check(isRight: boolean, problem: string) {
	if (!isRight) problems.push(problem);
}

function isDate(season: string, day: number): boolean {
	return (SEASONS as readonly string[]).includes(season) && Number.isInteger(day) && day >= 1 && day <= DAYS;
}

function checkUnique(kind: string, ids: string[]) {
	for (const id of new Set(ids.filter((id, at) => ids.indexOf(id) !== at))) problems.push(`Two ${kind}s have the ID "${id}".`);
}

function checkItems(where: string, ids: ItemId[]) {
	for (const id of ids) check(itemIds.has(id), `"${id}" in ${where} is not in items.`);
}

function checkBundle(bundle: Bundle) {
	const isVault = bundle.room === 'vault';
	checkItems(`the ${bundle.name} bundle`, bundle.rows.flat().map((item) => item.item));
	if (bundle.reward) checkItems(`the reward of the ${bundle.name} bundle`, [bundle.reward.item]);
	check(isVault ? (bundle.gold ?? 0) > 0 : bundle.pick > 0, `The ${bundle.name} bundle needs nothing.`);
	check(bundle.pick <= (bundle.shown ?? bundle.rows.length), `The ${bundle.name} bundle needs more items than it lists.`);
	check(bundle.rows.flat().every((item) => item.count > 0), `The ${bundle.name} bundle has an item with no count.`);
}

function checkRemixedSlots() {
	const inSlots = bundles.remixed.slots.flatMap((slot) => slot.bundles);
	checkUnique('remixed place', inSlots);
	const total = bundles.remixed.slots.reduce((sum, slot) => sum + slot.count, 0);
	check(total === BUNDLES, `A remixed farm gets ${BUNDLES} bundles, but the places give ${total}.`);
	for (const bundle of bundles.remixed.bundles) check(inSlots.includes(bundle.id), `The remixed ${bundle.name} bundle has no place in a room.`);
}

function checkHarvest(name: string, { min, max = min, extraChance = 0, regrowDays = 1 }: Harvest) {
	const isPlausible = min >= 1 && max >= min && extraChance >= 0 && extraChance < 1 && regrowDays >= 1;
	check(isPlausible, `${name} has a harvest that cannot be right.`);
}
