import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative paths, because the arcade serves the build from /games/<slug>/play/.
export default defineConfig({
	base: './',
	// The game data is in the code on purpose, so one download is enough.
	// These browsers know light-dark(), so the build leaves it as it is.
	build: { chunkSizeWarningLimit: 700, cssTarget: ['chrome123', 'safari17.5', 'firefox121'] },
	plugins: [
		svelte(),
		VitePWA({
			// The player decides when to update. See src/state/update.svelte.ts.
			registerType: 'prompt',
			manifest: {
				name: 'Stardew Companion',
				short_name: 'Stardew',
				description: 'Gifts, birthdays, bundles and where to get every item. A fan-made helper.',
				start_url: './',
				scope: './',
				display: 'standalone',
				background_color: '#2b1c18',
				theme_color: '#2b1c18',
				icons: [
					{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
					{ src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' },
					{ src: './icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
				],
			},
			workbox: {
				// Room for your own pictures in src/art/own.
				maximumFileSizeToCacheInBytes: 8_000_000,
				// Everything the app needs, game data included, so it works with no network after the first visit.
				globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
			},
		}),
	],
});
