// Runs in the container. Copies the code from the read-only shared folders to /arcade, so the
// dev server sees each save. It copies one way only: nothing in the container can change the
// files on your computer, and the container keeps its own node_modules.
//
// `node docker/sync.js` copies once. With --watch, it goes on and copies each change.
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, utimesSync, watch } from 'node:fs';
import { join, sep } from 'node:path';

const SHARED = '/shared';
const ARCADE = '/arcade';
/** Made by an install or a build. The container has its own. */
const IGNORED_NAMES = new Set(['node_modules', 'dist', '.astro', '.DS_Store']);
const IGNORED_PATHS = new Set([join('public', 'games')]);
/** An editor can save one file in a few steps. This groups them into one copy. */
const SETTLE_MS = 50;

const keepWatching = process.argv.includes('--watch');
/** One watcher for each folder, by its path. */
const watchers = new Map();
const changed = new Set();
let timer;

const folders = existsSync(SHARED) ? readdirSync(SHARED) : [];
for (const folder of folders) sync(folder);
if (keepWatching) console.log(`[sync] Live reload is on for: ${folders.join(', ')}`);

/**
 * Makes one file or folder in the container the same as the shared one.
 * @param {string} path Relative to the root of the repo.
 */
function sync(path) {
	if (isIgnored(path)) return;
	const from = join(SHARED, path);
	const to = join(ARCADE, path);
	const source = lstatSync(from, { throwIfNoEntry: false });
	const copy = lstatSync(to, { throwIfNoEntry: false });

	if (!source || (copy && source.isDirectory() !== copy.isDirectory())) rmSync(to, { recursive: true, force: true });
	if (source?.isDirectory()) syncFolder(path);
	else unwatch(path);
	if (source?.isFile() && !isSameFile(source, copy)) {
		copyFileSync(from, to);
		utimesSync(to, source.atime, source.mtime);
	}
}

/** @param {string} path */
function syncFolder(path) {
	mkdirSync(join(ARCADE, path), { recursive: true });
	// Watch first, then read, so a file saved between the two is not missed.
	if (keepWatching) watchFolder(path);
	const names = new Set([...readdirSync(join(SHARED, path)), ...readdirSync(join(ARCADE, path))]);
	for (const name of names) sync(join(path, name));
}

/** @param {string} path */
function watchFolder(path) {
	unwatch(path);
	const watcher = watch(join(SHARED, path), (_event, name) => {
		changed.add(name ? join(path, name) : path);
		clearTimeout(timer);
		timer = setTimeout(syncChanged, SETTLE_MS);
	});
	watcher.on('error', () => unwatch(path));
	watchers.set(path, watcher);
}

/** Stops the watchers of a folder and of all the folders in it. */
function unwatch(path) {
	for (const [folder, watcher] of watchers) {
		if (folder !== path && !folder.startsWith(path + sep)) continue;
		watcher.close();
		watchers.delete(folder);
	}
}

function syncChanged() {
	const paths = [...changed];
	changed.clear();
	for (const path of paths) {
		try {
			sync(path);
		} catch (error) {
			// A file can go away while it is copied. Its next change brings it back here.
			if (error.code !== 'ENOENT') console.error(`[sync] ${path} was not copied: ${error.message}`);
		}
	}
}

/** @param {string} path */
function isIgnored(path) {
	return IGNORED_PATHS.has(path) || IGNORED_NAMES.has(path.split(sep).at(-1));
}

/** Same size and same time, with room for how each disk rounds the time. */
function isSameFile(source, copy) {
	return copy?.isFile() && copy.size === source.size && Math.abs(copy.mtimeMs - source.mtimeMs) < 2;
}
