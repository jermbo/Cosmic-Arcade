// Draws every screen as HTML, with no browser. It finds a screen that breaks and an address that opens the wrong one. Run: npm test -w stardew-companion
// The script uses --test-force-exit, because app-life waits 12 seconds to see if the player is idle.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { newFarm } from '../src/core/farm.ts';
import { newSave, SAVE_KEY } from '../src/core/save.ts';

const community = { ...newFarm('Moss Farm', 'community', 'standard'), id: 'moss' };
const remixed = { ...newFarm('Mixed Farm', 'community', 'remixed'), id: 'mixed' };
const save = { ...newSave(), farms: [community, remixed], activeFarm: community.id };

/** The parts of a browser that the app touches while it loads. */
const element = () => ({ style: {}, dataset: {}, setAttribute() {}, toggleAttribute() {}, append() {} });
const define = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
define('window', globalThis);
define('addEventListener', () => {});
define('matchMedia', () => ({ matches: false, addEventListener() {} }));
define('location', { hash: '', search: '', href: 'http://localhost/', pathname: '/' });
define('history', { state: null, replaceState() {} });
define('document', { hidden: false, head: element(), body: element(), documentElement: element(), createElement: element, addEventListener() {}, querySelector: () => null });
define('localStorage', { getItem: (key: string) => (key === SAVE_KEY ? JSON.stringify(save) : null), setItem() {} });

const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, ssr: { noExternal: true } });
after(() => vite.close());
// From Vite too, so that the screens and this test share one copy of Svelte.
const { render } = await vite.ssrLoadModule('svelte/server');
const { screenFor } = await vite.ssrLoadModule('/src/ui/screens.ts');
const { readAddress } = await vite.ssrLoadModule('/src/state/address.ts');
const { TABS } = await vite.ssrLoadModule('/src/state/route.svelte.ts');

function draw(hash: string): string {
	const { Part, props } = screenFor(readAddress(hash));
	return render(Part, { props }).body.replace(/<!--.*?-->/g, '');
}

const SCREENS: Record<string, string> = {
	'#/buy': 'Buy <span data-part="name">8 Green Bean</span>',
	'#/fish': 'What can I catch?',
	'#/gifts': 'Buy it at the Saloon',
	'#/animals': 'What do animals give?',
	'#/craft': 'Homes for animals',
	'#/building/coop': '300 needed',
	'#/search': 'Look up anything',
	'#/plan': 'Add seeds to see what you earn',
	'#/calendar': 'Egg Festival',
	'#/wild': 'Wild Horseradish',
	'#/villagers': 'Abigail',
	'#/bundles': 'Crafts Room',
	'#/item/parsnip': '4 days',
	'#/item/scarecrow': 'Scarecrow',
	'#/animal/cow': 'What it gives',
	'#/villager/haley': 'Birthday',
	'#/farms': 'Moss Farm',
	'#/farm-new': 'Add a farm',
	'#/farm-edit/moss': 'Change Moss Farm',
	'#/farm-setup/mixed': 'Pick your bundles',
	'#/settings': 'Battery saver',
};
for (const [hash, words] of Object.entries(SCREENS)) {
	test(`${hash} draws its own screen`, () => assert.ok(draw(hash).includes(words), `"${words}" is not on the screen`));
}

test('the whole app draws its bars around the screen', async () => {
	const { default: App } = await vite.ssrLoadModule('/src/ui/App.svelte');
	const { body } = render(App);
	for (const words of ['Moss Farm', 'Fish', 'Look up', 'Season</legend>', 'Find a seed', 'Animals', 'Craft', 'aria-label="Stardew Companion, first page"', 'style="--count: 6; --place: 0;"']) assert.ok(body.includes(words), words);
});

test('an address that leads nowhere opens the first tab', () => {
	for (const hash of ['', '#/nothing', '#/item', '#/item/%', '#/farm-edit/gone', '#/constructor']) assert.ok(draw(hash).includes('What should I buy?'), hash);
});

test('an item that does not exist says so', () => assert.ok(draw('#/item/moon-cheese').includes('This item is not here')));

test('every tab of the tab bar has a screen of its own', () => {
	const drawn = TABS.map((tab: string) => draw(`#/${tab}`));
	assert.equal(new Set(drawn).size, TABS.length);
});

test('the planting plan shows the seeds, the gold and the harvest days', async () => {
	const { default: PlanSection } = await vite.ssrLoadModule('/src/ui/season/PlanSection.svelte');
	const { store } = await vite.ssrLoadModule('/src/state/save.svelte.ts');
	const { newPlan, withSeeds, withSpeedGro } = await vite.ssrLoadModule('/src/core/plan.ts');
	const drawWith = (season: string, plan: object): string => {
		store.setSeason(season);
		store.setPlan({ ...newPlan(), ...plan });
		return render(PlanSection).body.replace(/<!--.*?-->/g, '');
	};
	const has = (html: string, ...words: string[]) => words.forEach((word) => assert.ok(html.includes(word), word));

	has(drawWith('spring', {}), 'Add seeds to see what you earn', '20g each, ready spring 5', '60g each, ready spring 11, then every 3 days', 'Sold on spring 13');
	const picked = withSeeds(withSeeds(newPlan(), 'spring', 'parsnip-seeds', 10), 'spring', 'potato-seeds', 6);
	has(drawWith('spring', picked), 'You end spring with about 950g', '0g left to spend', '10 Parsnip, 350g', 'Seeds cost 500g');
	has(drawWith('spring', { ...picked, gold: 400 }), 'You need 100g more');
	has(drawWith('summer', withSeeds(newPlan(), 'summer', 'corn-seeds', 1)), 'After summer, they earn about 350g more');
	const fast = withSpeedGro(withSeeds({ ...newPlan(), gold: 5000 }, 'summer', 'blueberry-seeds', 10), 'summer', 'blueberry-seeds', 'speed-gro');
	has(drawWith('summer', fast), '80g each, ready summer 12', 'Ready 2 days sooner, 1 harvest more. 100g at Pierre', '+51g', 'You need 10 Speed-Gro (100g each)', 'It brings in 510g more than it costs', '30 Blueberry with Speed-Gro', 'Seeds and Speed-Gro cost 1,800g');
	has(drawWith('summer', withSpeedGro(fast, 'summer', 'blueberry-seeds', 'hyper-speed-gro')), 'Not sold', 'No shop has it on this day. One plant earns 151g more with it, before its cost', 'No shop has Hyper Speed-Gro on this day');
	has(drawWith('summer', { day: 17 }), 'Only in time with Speed-Gro');
	has(drawWith('winter', {}), 'No seed that you can buy on winter 1 has time to grow');
	for (const season of ['spring', 'summer', 'fall', 'winter']) for (let day = 1; day <= 28; day++) assert.ok(!/NaN|undefined|Infinity/.test(drawWith(season, { day, isLaterYear: true, hasDesert: true })), `${season} ${day}`);
	drawWith('spring', {});
});

test('Buy says why there is nothing to buy', async () => {
	const { store } = await vite.ssrLoadModule('/src/state/save.svelte.ts');
	const { newPlan } = await vite.ssrLoadModule('/src/core/plan.ts');
	const drawWith = (season: string, plan: object): string => {
		store.setSeason(season);
		store.setPlan({ ...newPlan(), ...plan });
		return draw('#/buy');
	};
	assert.ok(drawWith('spring', { gold: 10 }).includes('You need at least 20g'));
	assert.ok(drawWith('spring', { day: 28 }).includes('It is too late to plant on spring 28'));
	assert.ok(drawWith('winter', {}).includes('No seed from a shop grows outside in winter'));
	assert.ok(drawWith('summer', { gold: 20000 }).includes('50 Blueberry with Speed-Gro'));
	drawWith('spring', {});
});

test('no answer has a hole in it, in any season', async () => {
	const { store } = await vite.ssrLoadModule('/src/state/save.svelte.ts');
	for (const season of ['summer', 'fall', 'winter', 'spring']) {
		store.setSeason(season);
		for (const hash of ['#/buy', '#/fish', '#/gifts', '#/wild', '#/calendar']) assert.ok(!/NaN|undefined|Infinity|null/.test(draw(hash)), `${hash} in ${season}`);
	}
});

test('a seed and its crop are the same page, from the seed to the gift', () => {
	const potato = draw('#/item/potato');
	assert.equal(draw('#/item/potato-seeds'), potato);
	for (const words of ['Potato Seeds', '50g at Pierre', '6 days', 'Plant by day 22', 'Gives 1', '20% chance of more', 'Add to my plan', '210g', 'Preserves Jar, 2 to 3 days', '180g', 'Most gold', 'Harvey', 'Spring Crops', 'Hashbrowns', 'Dish, sells for 120g']) assert.ok(potato.includes(words), words);
});

test('the page of a crop shows what is special about it', () => {
	const has = (hash: string, ...words: string[]) => words.forEach((word) => assert.ok(draw(hash).includes(word), `${hash}: ${word}`));
	has('#/item/blueberry', 'Every 4 days', 'Gives 3', '2% chance of more', '5 make one for 400g');
	has('#/item/tea-leaves', 'last week of the season');
	has('#/item/poppy', 'Next to a Bee House', '380g');
	has('#/item/garlic', '40g at Pierre', 'from year 2', 'Open my plan');
	has('#/item/grape', 'Get the crop:', 'Foraging, Farming');
	has('#/item/pickles', 'Make it from', 'Sells for 690g');
	has('#/item/cheese', 'Make it from', 'Large Milk', 'one of gold quality for 345g');
	assert.ok(!draw('#/item/parsnip').includes('Every'), 'a parsnip gives one harvest');
	assert.ok(!draw('#/item/sweet-gem-berry').includes('Most gold'), 'there is nothing to compare');
});

test('the prices of a page use the skills of the farm', async () => {
	const { store } = await vite.ssrLoadModule('/src/state/save.svelte.ts');
	const { newPlan } = await vite.ssrLoadModule('/src/core/plan.ts');
	store.setPlan({ ...newPlan(), day: 25, skills: ['tiller', 'artisan'] });
	for (const words of ['294g', '252g', '88g', 'Too late to plant on spring 25']) assert.ok(draw('#/item/potato').includes(words), words);
	assert.ok(draw('#/item/cheese').includes('322g'));
	store.setPlan(newPlan());
});

test('a crop page compares each Speed-Gro', () => {
	const has = (hash: string, ...words: string[]) => words.forEach((word) => assert.ok(draw(hash).includes(word), `${hash}: ${word}`));
	has('#/item/potato', 'With Speed-Gro', '5 days to grow', '100g at Pierre', 'Only from crafting', 'Agriculturist', '#/item/hyper-speed-gro');
	has('#/item/cactus-fruit', 'With Speed-Gro', '10 days to grow');
	assert.ok(!draw('#/item/tea-leaves').includes('With Speed-Gro'));
	assert.ok(!draw('#/item/milk').includes('With Speed-Gro'));
});

test('the other goods are connected like a crop', () => {
	const has = (hash: string, ...words: string[]) => words.forEach((word) => assert.ok(draw(hash).includes(word), `${hash}: ${word}`));
	has('#/animal/cow', '1,500g at Marnie', 'or better', 'Grown up after 5 days', 'Cheese from it: 345g', 'When it likes you');
	has('#/animal/void-chicken', 'Void Egg', 'Hatch it');
	has('#/animal/unicorn', 'This animal is not here');
	has('#/item/milk', 'From a Cow', 'Lives in a Barn or better', '#/animal/cow', '230g', 'Rancher');
	has('#/item/wool', 'From a Rabbit', 'From a Sheep');
	has('#/item/golden-egg', 'Gives 3 of gold quality', '855g');
	has('#/item/copper-ore', '5 and 1 Coal make one for 60g', 'Blacksmith');
	has('#/item/copper-bar', 'How to make it', '5 Copper Ore', 'and 1 Coal', '30 minutes');
	has('#/item/salmon', 'In a Fish Pond', '134g', 'Angler', 'Needs 1 Coal');
	has('#/item/geode', 'Can be inside', 'Alamite', 'Gemologist');
	has('#/item/alamite', 'href="#/item/omni-geode"');
	assert.ok(!draw('#/item/copper-ore').includes('Tiller'), 'only the skills that matter');
	assert.ok(!draw('#/item/scarecrow').includes('My skills'));
});

test('every item, animal and building has a page with no broken words', async () => {
	const { animals } = await vite.ssrLoadModule('/src/core/animals.ts');
	for (const { id } of animals) assert.ok(!/undefined|NaN|\[object/.test(draw(`#/animal/${id}`)), id);
	const { items } = await vite.ssrLoadModule('/src/core/data.ts');
	const { buildings } = await vite.ssrLoadModule('/src/core/buildings.ts');
	for (const { id } of buildings) assert.ok(!/undefined|NaN|\[object/.test(draw(`#/building/${id}`)), id);
	for (const { id } of items) assert.ok(!/undefined|NaN|\[object/.test(draw(`#/item/${id}`)), id);
});

test('a scarecrow is not out of season, and a parsnip shows its year', () => {
	assert.ok(!draw('#/item/scarecrow').includes('out of season'));
	assert.ok(draw('#/item/parsnip').includes('in season'));
});

test('the search of a page keeps what fits, and offers the whole app', async () => {
	const { typeWords, view } = await vite.ssrLoadModule('/src/state/view.svelte.ts');
	const drawWith = (screen: string, words: string): string => {
		typeWords(screen, words);
		const html = draw(`#/${screen}`);
		typeWords(screen, '');
		return html;
	};
	const cases: [screen: string, words: string, has: string, hasNot: string][] = [
		['buy', 'potato', '#/item/potato-seeds', '#/item/kale-seeds'],
		['fish', 'catfish', '#/item/catfish', '#/item/sunfish'],
		['gifts', 'haley', '#/villager/haley', '#/villager/lewis'],
		['gifts', 'pizza', '#/villager/shane', '#/villager/haley'],
		['animals', 'cheese', '#/animal/cow', '#/animal/pig'],
		['craft', 'hardwood', '#/building/stable', '#/building/silo'],
		['craft', 'keg', '#/item/keg', '#/building/barn'],
		['plan', 'kale', '#/item/kale-seeds', '#/item/potato-seeds'],
		['wild', 'leek', '#/item/leek', '#/item/daffodil'],
		['calendar', 'egg', 'Egg Festival', 'Flower Dance'],
		['villagers', 'amethyst', '#/villager/abigail', '#/villager/alex'],
		// The rows of a bundle are made when it opens in a browser, so this looks for the cards.
		['bundles', 'parsnip', 'bundle-spring-crops-bundle', 'bundle-chefs-bundle'],
	];
	for (const [screen, words, has, hasNot] of cases) {
		const html = drawWith(screen, words);
		assert.ok(html.includes(has), `${screen}, ${words}: ${has} is missing`);
		assert.ok(!html.includes(hasNot), `${screen}, ${words}: ${hasNot} is still there`);
		assert.ok(html.includes('everywhere'), screen);
		assert.ok(drawWith(screen, 'zzz').includes('Nothing on this page has'), screen);
	}
	assert.ok(Object.values(view.shown).every((words) => words === ''));
});
