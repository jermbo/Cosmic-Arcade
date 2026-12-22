// The offline cache: its list must match the files on disk. One missing file breaks the game offline,
// and one wrong name stops the whole cache.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { VERSION } from '../src/js/app/version.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const serviceWorker = read('src/sw.js');
const listed = [...serviceWorker.match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(([, file]) => file);

/** The files in a folder of src/ and in the folders under it. */
const filesIn = (folder) => readdirSync(new URL(`src/${folder}`, root), { recursive: true }).map((file) => `${folder}/${file}`);

test('every file in the offline list exists, and is listed once', () => {
	assert.deepEqual(listed.filter((file) => !existsSync(new URL(`src/${file}`, root))), []);
	assert.equal(new Set(listed).size, listed.length);
});

test('every script and style of the game is in the offline list (the labs are not)', () => {
	const needed = ['js', 'css', 'kit'].flatMap(filesIn).filter((file) => /\.(js|css)$/.test(file) && !file.includes('/labs/'));
	assert.deepEqual(needed.filter((file) => !listed.includes(file)), []);
});

test('the version is the same in all three places', () => {
	assert.equal(serviceWorker.match(/const VERSION = '([^']+)'/)[1], VERSION);
	assert.equal(JSON.parse(read('package.json')).version, VERSION);
});
