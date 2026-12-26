import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative paths, because the arcade serves the build from /games/<slug>/play/.
export default defineConfig({
	base: './',
	// Three.js is large, and one download is enough.
	build: { chunkSizeWarningLimit: 900 },
	worker: { format: 'es' },
	plugins: [
		svelte(),
		VitePWA({
			// The player decides when to update. See src/state/update.svelte.ts.
			registerType: 'prompt',
			manifest: {
				name: 'Seven Days Companion',
				short_name: 'Seven Days',
				description: 'A base planner for 7 Days to Die. A fan-made helper.',
				start_url: './',
				scope: './',
				display: 'standalone',
				background_color: '#dce1d3',
				theme_color: '#f6f7f1',
				icons: [
					{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
					{ src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' },
					{ src: './icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
				],
			},
			workbox: {
				// Everything the app needs, so it works with no network after the first visit.
				globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
			},
		}),
	],
});
