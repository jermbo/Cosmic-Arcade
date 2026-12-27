// A new version of the app. It waits until the player says yes, so the page never reloads in the middle of a build.
import { every } from '@arcade/app-life';
import { registerSW } from 'virtual:pwa-register';

const CHECK_EVERY_MS = 60 * 60 * 1000;

let isReady = $state(false);
const install = registerSW({
	onNeedRefresh: () => (isReady = true),
	onRegisteredSW: (_url, registration) => {
		if (registration) every(CHECK_EVERY_MS, () => void registration.update().catch(() => {}), { catchUp: true });
	},
});

export const update = {
	get isReady(): boolean {
		return isReady;
	},
	install: () => install(true),
	later: () => (isReady = false),
};
