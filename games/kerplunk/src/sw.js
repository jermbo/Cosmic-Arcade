// Offline cache for Kerplunk. Bump VERSION, js/app/version.js, and package.json "version" together each release.
// A new VERSION makes a new cache; the page then shows "Update ready, tap to reload".
// FILES lists every file the game needs offline. The labs (labs/) are not cached.

const VERSION = '3.3.0';
const CACHE = `kerplunk-${VERSION}`;
const FILES = [
	'./',
	'index.html',
	'manifest.webmanifest',
	'css/base.css',
	'css/hud.css',
	'css/button.css',
	'css/screen.css',
	'css/title.css',
	'css/panel.css',
	'css/settings.css',
	'css/tutorial.css',
	'css/shop.css',
	'css/menu.css',
	'css/notice.css',
	'css/puzzle.css',
	'css/rise-controls.css',
	'js/app/dom.js',
	'js/app/install.js',
	'js/app/storage.js',
	'js/app/updates.js',
	'js/app/version.js',
	'js/audio/built-in-sounds.js',
	'js/audio/clear-chime.js',
	'js/audio/instrument-bodies.js',
	'js/audio/instrument-parts.js',
	'js/audio/music.js',
	'js/audio/notes.js',
	'js/audio/power-sound-sets.js',
	'js/audio/small-sound-sets.js',
	'js/audio/sound-engine.js',
	'js/audio/sound-player.js',
	'js/audio/sound-scope.js',
	'js/feel/default-tuning.js',
	'js/feel/motion-styles.js',
	'js/feel/player-feel.js',
	'js/feel/sound-profiles.js',
	'js/feel/sound-styles.js',
	'js/feel/tuning.js',
	'js/input/buttons.js',
	'js/input/cheats.js',
	'js/input/keyboard.js',
	'js/input/pointer.js',
	'js/input/power-bar-touch.js',
	'js/input/power-touch.js',
	'js/input/rise-controls.js',
	'js/input/rise-keys.js',
	'js/input/rise-touch.js',
	'js/input/tray-keys.js',
	'js/input/tray-touch.js',
	'js/looks/looks.js',
	'js/looks/theme-variables.js',
	'js/looks/themes.js',
	'js/main.js',
	'js/play/colors-play.js',
	'js/play/game-end.js',
	'js/play/game-flow.js',
	'js/play/game-plays.js',
	'js/play/juice.js',
	'js/play/lines-play.js',
	'js/play/power-moves.js',
	'js/play/puzzle-end.js',
	'js/play/rise-play.js',
	'js/play/second-chances.js',
	'js/play/session.js',
	'js/play/turn.js',
	'js/rules/blast.js',
	'js/rules/colors/bot.js',
	'js/rules/colors/color-powers.js',
	'js/rules/colors/colors-game.js',
	'js/rules/colors/matches.js',
	'js/rules/game-settings.js',
	'js/rules/game.js',
	'js/rules/line-scoring.js',
	'js/rules/lines/lines-board.js',
	'js/rules/lines/lines-game.js',
	'js/rules/lines/lines-shapes.js',
	'js/rules/lines/puzzle-game.js',
	'js/rules/lines/puzzle-list.js',
	'js/rules/modes.js',
	'js/rules/pieces.js',
	'js/rules/random.js',
	'js/rules/rise/find-room.js',
	'js/rules/rise/power-meter.js',
	'js/rules/rise/rise-game.js',
	'js/rules/rise/rise-levels.js',
	'js/rules/rise/rise-shapes.js',
	'js/rules/rise/well-rows.js',
	'js/rules/scoring.js',
	'js/rules/second-wind.js',
	'js/rules/shapes/shape-art.js',
	'js/rules/shapes/shape-list.js',
	'js/rules/shapes/shape-set.js',
	'js/rules/timed-mode.js',
	'js/rules/weighted-powers.js',
	'js/screens/boosts-screen.js',
	'js/screens/game-over-screen.js',
	'js/screens/hud.js',
	'js/screens/mode-menu.js',
	'js/screens/puzzle-screens.js',
	'js/screens/settings-screen.js',
	'js/screens/shop/motion-preview.js',
	'js/screens/shop/shop-screen.js',
	'js/screens/shop/theme-preview.js',
	'js/screens/title.js',
	'js/screens/tutorial/mode-pictures.js',
	'js/screens/tutorial/tutorial-pages.js',
	'js/screens/tutorial/tutorial-pictures.js',
	'js/screens/tutorial/tutorial.js',
	'js/shop/prices.js',
	'js/shop/puzzle-stars.js',
	'js/shop/shop-items.js',
	'js/shop/wallet.js',
	'js/view/basic-view.js',
	'js/view/block-motion.js',
	'js/view/canvas-shapes.js',
	'js/view/colors-view.js',
	'js/view/draw-blocks.js',
	'js/view/draw-gem.js',
	'js/view/draw-tray.js',
	'js/view/draw-well.js',
	'js/view/easing.js',
	'js/view/effects.js',
	'js/view/game-views.js',
	'js/view/ghost.js',
	'js/view/layout.js',
	'js/view/lines-view.js',
	'js/view/power-bar.js',
	'js/view/power-icons.js',
	'js/view/remix-show.js',
	'js/view/remix-styles.js',
	'js/view/rise-layout.js',
	'js/view/rise-view.js',
	'js/view/sprites/block-marks.js',
	'js/view/sprites/block-sprites.js',
	'js/view/stickers.js',
	'js/view/under-finger.js',
	'js/view/view.js',
	'fonts/dm-mono-latin-500-normal.woff2',
	'kit/themes.js',
	'kit/app-life/index.js',
	'kit/app-life/life.js',
	'kit/app-life/idle.js',
	'kit/app-life/frame-loop.js',
	'kit/app-life/quiet-audio.js',
	'kit/app-life/perf.js',
	'kit/app-life/doors.js',
	'kit/app-life/version-door.js',
	'kit/app-life/version.css',
	'kit/app-life/meter.js',
	'kit/fonts.css',
	'kit/fonts/archivo-black-latin-400-normal.woff2',
	'kit/fonts/bricolage-grotesque-latin-500-normal.woff2',
	'kit/fonts/bricolage-grotesque-latin-700-normal.woff2',
	'kit/fonts/bricolage-grotesque-latin-800-normal.woff2',
	'kit/fonts/space-grotesk-latin-500-normal.woff2',
	'kit/fonts/space-grotesk-latin-700-normal.woff2',
	'icons/favicon.svg',
	'icons/icon-32.png',
	'icons/icon-192.png',
	'icons/icon-512.png',
	'icons/maskable-192.png',
	'icons/maskable-512.png',
	'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
	// cache: 'reload' skips the HTTP cache, so a new version never stores old files.
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => (k.startsWith('kerplunk-') || k.startsWith('glintwell-')) && k !== CACHE).map((k) => caches.delete(k))))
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
			// ignoreVary: some hosts send "Vary: Origin", and module scripts would then miss the cache.
			const hit = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
			if (hit) return hit;
			try {
				return await fetch(request);
			} catch (err) {
				if (request.mode === 'navigate') {
					const page = await cache.match('index.html');
					if (page) return page;
				}
				throw err;
			}
		}),
	);
});
