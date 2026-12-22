const STORAGE_KEY = "cosmic-arcade-theme";

export type ThemeChoice = "light" | "dark";

const systemLight = () => matchMedia("(prefers-color-scheme: light)");

/** The theme on screen: the saved choice, or else the system's. */
function currentTheme(): ThemeChoice {
	const chosen = document.documentElement.dataset.theme as
		ThemeChoice | undefined;
	return chosen ?? (systemLight().matches ? "light" : "dark");
}

function applyTheme(choice: ThemeChoice) {
	document.documentElement.dataset.theme = choice;
}

/** Storage can be blocked. The switch still works then, for this page only. */
function saveTheme(choice: ThemeChoice) {
	try {
		localStorage.setItem(STORAGE_KEY, choice);
	} catch {
		/* blocked */
	}
}

/* ---------- Reveal: the new theme grows as a circle from the click ---------- */

/**
 * Grows the new theme from (x, y) until it covers the screen. The icon's eclipse runs in
 * CSS (ThemeToggle.astro), keyed off data-theme.
 */
function reveal(choice: ThemeChoice, x: number, y: number): Promise<void> {
	if (!("startViewTransition" in document)) {
		applyTheme(choice);
		return Promise.resolve();
	}
	const root = document.documentElement;
	// The distance to the farthest corner, so the circle always covers the screen.
	const radius = Math.hypot(
		Math.max(x, innerWidth - x),
		Math.max(y, innerHeight - y),
	);
	root.style.setProperty("--reveal-x", `${x}px`);
	root.style.setProperty("--reveal-y", `${y}px`);
	root.style.setProperty("--reveal-r", `${radius}px`);
	root.classList.add("is-revealing");
	return document
		.startViewTransition(() => applyTheme(choice))
		.finished.finally(() => root.classList.remove("is-revealing"));
}

export function initThemeToggle(button: HTMLButtonElement) {
	// The button keeps its fixed label; aria-pressed tells the state.
	const syncState = () =>
		button.setAttribute("aria-pressed", String(currentTheme() === "dark"));

	syncState();
	systemLight().addEventListener("change", syncState);
	// Back can restore this page from memory, after the theme changed on another page.
	addEventListener("pageshow", syncState);

	let busy = false;
	button.addEventListener("click", async (event) => {
		if (busy) return;
		const next: ThemeChoice = currentTheme() === "dark" ? "light" : "dark";
		saveTheme(next);

		// Only one view transition may run at a time. While Gus is on screen, end his and
		// switch at once.
		const gus = window.__gus;
		if (gus || matchMedia("(prefers-reduced-motion: reduce)").matches) {
			if (gus?.stop) gus.stop();
			else gus?.transition.skipTransition();
			applyTheme(next);
			syncState();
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
			syncState();
			busy = false;
		}
	});
}

/**
 * Inline boot script for <head>: applies the saved theme before paint, and again when Back
 * restores the page from memory.
 */
export const themeBootScript = `(function(){function a(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}}a();addEventListener('pagereveal',a);addEventListener('pageshow',a);})();`;
