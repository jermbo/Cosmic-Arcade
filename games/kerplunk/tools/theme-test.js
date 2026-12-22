// The colors of the themes, and the Random theme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIGHT, DARK, kitTheme, themeFor, rollTheme, textOn, isTheme, INK } from '../src/js/looks/themes.js';
import { THEMES } from '../src/kit/themes.js';
import { makeRng } from '../src/js/rules/random.js';

for (const kit of THEMES) {
	test(`${kit.id} is a full theme in Soft and in Bold, with 5 block colors`, () => {
		for (const style of ['soft', 'bold']) {
			const theme = kitTheme(kit.id, style);
			assert.ok(isTheme(theme));
			assert.equal(new Set(theme.blocks).size, 5);
			assert.equal(theme.onAccent, textOn(theme.accent));
			assert.equal(theme.dark, kit.tone === 'dark');
			assert.equal(theme.outlineWidth > 0, style === 'bold', 'only Bold has outlines');
		}
	});
}

test('Light and Dark are Oat and Plum', () => {
	assert.equal(LIGHT.bg, kitTheme('oat').bg);
	assert.equal(DARK.bg, kitTheme('plum').bg);
});

test('text on a card is black or white, whichever reads better', () => {
	assert.equal(textOn('#111111'), '#FFFFFF');
	assert.equal(textOn('#FFD93D'), '#111111');
});

test('a Random theme takes the outlines of the style in use', () => {
	const saved = { theme: 'random', roll: rollTheme(makeRng(3)) };
	assert.equal(themeFor(saved, 'soft').outlineWidth, 0);
	assert.equal(themeFor(saved, 'bold').outlineWidth, 3);
});

test('in 1,000 Random themes the cards stand out and the text can be read', () => {
	const random = makeRng(7);
	for (let i = 0; i < 1000; i++) {
		const theme = rollTheme(random);
		assert.ok(isTheme(theme));
		assert.equal(new Set([theme.bg, theme.accent, theme.accent2]).size, 3, 'the background and the two cards differ');
		assert.equal(theme.ink, INK);
		assert.equal(theme.onAccent, textOn(theme.accent));
	}
});

test('a new roll never has the background of the last one', () => {
	const random = makeRng(7);
	let last = rollTheme(random);
	for (let i = 0; i < 200; i++) {
		const next = rollTheme(random, last);
		assert.notEqual(next.bg, last.bg);
		last = next;
	}
});
