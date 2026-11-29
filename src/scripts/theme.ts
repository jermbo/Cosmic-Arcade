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

	button.addEventListener('click', () => {
		const current = (document.documentElement.dataset.theme as ThemeChoice | undefined) ?? null;
		const next = resolveToggleTarget(current);
		localStorage.setItem(STORAGE_KEY, next);
		applyTheme(next);
		syncLabel();
	});
}

/** Inline boot script: apply saved theme before paint. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();`;