// Light or dark. It follows the phone until the player uses the switch.
import { store } from './save.svelte.ts';

const phone = window.matchMedia('(prefers-color-scheme: dark)');
let isPhoneDark = $state(phone.matches);
phone.addEventListener('change', (event) => (isPhoneDark = event.matches));

export const theme = {
	get isDark(): boolean {
		return store.theme === 'system' ? isPhoneDark : store.theme === 'dark';
	},
	/** When the new look is the same as the phone's, the app follows the phone again. */
	flip() {
		const wantsDark = !theme.isDark;
		store.setTheme(wantsDark === isPhoneDark ? 'system' : wantsDark ? 'dark' : 'light');
	},
};

/** Puts the look of the day and the season on the page. index.html does the same before the first paint. */
export function applyTheme() {
	const look = theme.isDark ? 'dark' : 'light';
	document.documentElement.dataset.theme = look;
	document.documentElement.dataset.season = store.season;
	const bar = getComputedStyle(document.documentElement).getPropertyValue(`--bar-${look}`).trim();
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
}
