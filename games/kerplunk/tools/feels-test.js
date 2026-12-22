// The sound profiles and animation styles of the shop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_PROFILES, PROFILE_KEYS } from '../src/js/feel/sound-profiles.js';
import { MOTION_STYLES } from '../src/js/feel/motion-styles.js';
import { applyFeel, withSound } from '../src/js/feel/player-feel.js';
import { tuning } from '../src/js/feel/tuning.js';
import { DEFAULT_TUNING } from '../src/js/feel/default-tuning.js';
import { SCALES, CLEAR_STYLES, CHAIN_STYLES, POWER_STYLES, SMALL_STYLES } from '../src/js/feel/sound-styles.js';
import { BODIES } from '../src/js/audio/instrument-bodies.js';

for (const [name, list] of [['sound profile', SOUND_PROFILES], ['animation style', MOTION_STYLES]]) {
	test(`each ${name} has an id of its own, a price, a name and a text, and the first is free`, () => {
		assert.equal(new Set(list.map((item) => item.id)).size, list.length);
		assert.equal(list[0].price, 0);
		for (const { id, price, name: title, text } of list) assert.ok(typeof price === 'number' && title && text, id);
	});
}

test('a sound profile only names sounds that exist', () => {
	const known = { body: BODIES, clearStyle: CLEAR_STYLES, scale: SCALES, chainStyle: CHAIN_STYLES, powerStyle: POWER_STYLES, smallStyle: SMALL_STYLES };
	for (const { id, values } of SOUND_PROFILES) {
		for (const [key, value] of Object.entries(values)) {
			assert.ok(PROFILE_KEYS.includes(key), `${id}: ${key}`);
			assert.ok(known[key][value], `${id}: ${key} "${value}"`);
		}
	}
});

test('an animation style only sets numbers that exist', () => {
	for (const { id, values } of MOTION_STYLES) {
		for (const [key, value] of Object.entries(values)) assert.equal(typeof DEFAULT_TUNING.motion[key], typeof value, `${id}: ${key}`);
	}
});

test('a pick sets its values, and the free pick puts the first ones back', () => {
	applyFeel('cartoon', 'floaty');
	assert.deepEqual([tuning.sound.body, tuning.motion.gravity], ['boing', 28]);
	applyFeel('wooden', 'classic');
	assert.deepEqual([tuning.sound.body, tuning.motion.gravity], [DEFAULT_TUNING.sound.body, DEFAULT_TUNING.motion.gravity]);
});

test('two picks do not add up', () => {
	applyFeel('wooden', 'heavy');
	applyFeel('wooden', 'bouncy');
	assert.equal(tuning.motion.landShake, DEFAULT_TUNING.motion.landShake);
});

test('the shop can play a profile without changing the one in use', () => {
	applyFeel('glass', 'classic');
	assert.equal(withSound('space', () => tuning.sound.body), 'laser');
	assert.equal(tuning.sound.body, 'glassBell');
});
