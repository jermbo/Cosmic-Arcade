import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

/** Lists each file in a folder, with paths relative to it. */
function listFiles(dir: string, root = dir): string[] {
	return readdirSync(dir).flatMap((name) => {
		const full = join(dir, name);
		return statSync(full).isDirectory() ? listFiles(full, root) : [relative(root, full).split('\\').join('/')];
	});
}

/** Writes sw.js at build time, with the exact list of files to keep offline. */
function serviceWorker(): Plugin {
	return {
		name: 'merge-conflict-service-worker',
		apply: 'build',
		generateBundle(_options, bundle) {
			// Only the woff2 files: each browser that runs the game reads them.
			const keep = (file: string) => !file.endsWith('.map') && file !== 'sw.js' && !file.endsWith('.woff');
			const files = ['./', 'index.html', ...Object.keys(bundle), ...listFiles('public')].filter(
				(file, i, all) => keep(file) && all.indexOf(file) === i,
			);
			// The names of built files change with their content. The public files do not, so their content counts too.
			const hash = createHash('sha1').update([...files].sort().join('|'));
			for (const file of listFiles('public')) hash.update(readFileSync(join('public', file)));
			hash.update(readFileSync('index.html'));
			const version = hash.digest('hex').slice(0, 10);
			const source = `// Made by vite.config.ts at build time. Keeps the game working offline.
const CACHE = 'merge-conflict-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys()
			.then((keys) => Promise.all(keys.filter((k) => k.startsWith('merge-conflict-') && k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('message', (event) => {
	if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
	event.respondWith(
		caches.open(CACHE).then(async (cache) => {
			const hit = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
			if (hit) return hit;
			try {
				return await fetch(request);
			} catch (error) {
				if (request.mode === 'navigate') {
					const page = await cache.match('index.html');
					if (page) return page;
				}
				throw error;
			}
		}),
	);
});
`;
			this.emitFile({ type: 'asset', fileName: 'sw.js', source });
		},
	};
}

// Relative paths, because the arcade serves the build from /games/<slug>/play/.
export default defineConfig({
	base: './',
	plugins: [svelte(), serviceWorker()],
});
