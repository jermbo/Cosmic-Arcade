const STORAGE_KEY = 'cosmic-arcade-theme';

export type ThemeChoice = 'light' | 'dark';

function resolveToggleTarget(current: ThemeChoice | null): ThemeChoice {
	if (current === 'dark') return 'light';
	if (current === 'light') return 'dark';
	return matchMedia('(prefers-color-scheme: light)').matches ? 'dark' : 'light';
}

function applyTheme(choice: ThemeChoice | null) {
	if (choice) {
		document.documentElement.dataset.theme = choice;
	} else {
		delete document.documentElement.dataset.theme;
	}
}

/* ---------- Reveal: the new theme grows as a circle from the click ---------- */

/**
 * Grows the new theme from (x, y) until it covers the screen. The icon's eclipse runs in
 * CSS (ThemeToggle.astro), keyed off data-theme.
 */
function reveal(choice: ThemeChoice, x: number, y: number): Promise<void> {
	if (!('startViewTransition' in document)) {
		applyTheme(choice);
		return Promise.resolve();
	}
	const root = document.documentElement;
	// The distance to the farthest corner, so the circle always covers the screen.
	const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
	root.style.setProperty('--reveal-x', `${x}px`);
	root.style.setProperty('--reveal-y', `${y}px`);
	root.style.setProperty('--reveal-r', `${radius}px`);
	root.classList.add('is-revealing');
	return document
		.startViewTransition(() => applyTheme(choice))
		.finished.finally(() => root.classList.remove('is-revealing'));
}

export function initThemeToggle(button: HTMLButtonElement) {
	const stored = localStorage.getItem(STORAGE_KEY) as ThemeChoice | null;
	if (stored === 'light' || stored === 'dark') {
		applyTheme(stored);
	}

	const syncLabel = () => {
		const theme =
			(document.documentElement.dataset.theme as ThemeChoice | undefined) ??
			(matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
		button.setAttribute('aria-pressed', String(theme === 'dark'));
		// An icon button keeps its icons and its fixed label; aria-pressed tells the state.
		if (!button.hasAttribute('data-icon')) {
			button.textContent = theme === 'dark' ? 'Light theme' : 'Dark theme';
		}
	};

	syncLabel();

	let busy = false;
	button.addEventListener('click', async (event) => {
		if (busy) return;
		const current = (document.documentElement.dataset.theme as ThemeChoice | undefined) ?? null;
		const next = resolveToggleTarget(current);
		localStorage.setItem(STORAGE_KEY, next);

		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			applyTheme(next);
			syncLabel();
			return;
		}

		busy = true;
		try {
			// A keyboard press has no pointer position, so it grows from the button's center.
			const rect = button.getBoundingClientRect();
			const fromPointer = event.detail > 0;
			const x = fromPointer ? event.clientX : rect.left + rect.width / 2;
			const y = fromPointer ? event.clientY : rect.top + rect.height / 2;
			await reveal(next, x, y);
		} finally {
			syncLabel();
			busy = false;
		}
	});
}

/** Inline boot script: apply saved theme before paint. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();`;
