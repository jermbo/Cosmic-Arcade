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
	'#/search': 'Stardew Companion',
	'#/calendar': 'Calendar: spring',
	'#/villagers': 'Abigail',
	'#/bundles': 'Crafts Room',
	'#/item/parsnip': '4 days',
	'#/item/scarecrow': 'Scarecrow',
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
	for (const words of ['Moss Farm', 'Villagers', 'Bundles', 'style="--count: 4; --place: 0;"']) assert.ok(body.includes(words), words);
});

test('an address that leads nowhere opens the search', () => {
	for (const hash of ['', '#/nothing', '#/item', '#/item/%', '#/farm-edit/gone', '#/constructor']) assert.ok(draw(hash).includes('Stardew Companion'), hash);
});

test('an item that does not exist says so', () => assert.ok(draw('#/item/moon-cheese').includes('This item is not here')));

test('every tab of the tab bar has a screen of its own', () => {
	const drawn = TABS.map((tab: string) => draw(`#/${tab}`));
	assert.equal(new Set(drawn).size, TABS.length);
});

test('a scarecrow is not out of season, and a parsnip shows its year', () => {
	assert.ok(!draw('#/item/scarecrow').includes('out of season'));
	assert.ok(draw('#/item/parsnip').includes('in season'));
});
