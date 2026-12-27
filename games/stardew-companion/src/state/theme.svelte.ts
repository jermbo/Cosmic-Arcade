// Light or dark. It follows the phone until the player uses the switch. The colors themselves are light-dark() pairs in app.css.
import { MediaQuery } from 'svelte/reactivity';
import { store } from './save.svelte.ts';

const phone = new MediaQuery('prefers-color-scheme: dark');

export const theme = {
	get isDark(): boolean {
		return store.theme === 'system' ? phone.current : store.theme === 'dark';
	},
	/** When the new look is the same as the phone's, the app follows the phone again. */
	flip() {
		const wantsDark = !theme.isDark;
		store.setTheme(wantsDark === phone.current ? 'system' : wantsDark ? 'dark' : 'light');
	},
};

/** Puts the look and the season on the page. index.html does the same before the first paint. */
export function applyTheme() {
	const { dataset } = document.documentElement;
	dataset.theme = store.theme;
	dataset.season = store.season;
	const bar = getComputedStyle(document.documentElement).getPropertyValue(theme.isDark ? '--bar-dark' : '--bar-light').trim();
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
}
