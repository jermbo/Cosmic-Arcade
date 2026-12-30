// How the app looks now: wide or narrow, and the mood. A test is always horde night, and construction is a blueprint.
import type { Mood, Palette } from '../map/palette.ts';
import { PALETTES } from '../map/palette.ts';
import { router } from './router.svelte.ts';
import { settings } from './settings.svelte.ts';

/** From this width on, the plan, the 3D view and the panels fit next to each other. */
const WIDE = 960;

const prefersDark = matchMedia('(prefers-color-scheme: dark)');
let isSystemDark = $state(prefersDark.matches);
prefersDark.addEventListener('change', () => (isSystemDark = prefersDark.matches));

let width = $state(0);

const isDark = $derived(settings.theme === 'dark' || (settings.theme === 'system' && isSystemDark));
const mood = $derived<Mood>(router.screen === 'test' ? 'horde' : router.screen === 'construction' ? 'blueprint' : isDark ? 'dark' : 'day');

export const look = {
	get isWide(): boolean {
		return width >= WIDE;
	},
	set width(next: number) {
		width = next;
	},
	get mood(): Mood {
		return mood;
	},
	get palette(): Palette {
		return PALETTES[mood];
	},
};

const BAR_COLORS: Record<Mood, string> = { day: '#f6f7f1', dark: '#232a24', horde: '#421a20', blueprint: '#1b4569' };

export function applyMood() {
	document.documentElement.dataset.mood = mood;
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[mood]);
}
