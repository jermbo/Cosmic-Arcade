// The arcade performance overlay (?perf). One flag for every game in localStorage.

const PERF_KEY = 'arcade:perf';

/** @type {Set<(on: boolean) => void>} */
const listeners = new Set();

let overlayOn = readOverlay();

function readOverlay() {
	if (typeof window === 'undefined') return false;
	try {
		return localStorage.getItem(PERF_KEY) === '1';
	} catch {
		return false;
	}
}

/** Applies ?perf and ?perf=0 in the address bar to localStorage, once per load. */
function syncFromUrl() {
	if (typeof window === 'undefined') return;
	const params = new URLSearchParams(location.search);
	if (!params.has('perf')) return;
	const on = params.get('perf') !== '0' && params.get('perf') !== 'false';
	try {
		if (on) localStorage.setItem(PERF_KEY, '1');
		else localStorage.removeItem(PERF_KEY);
	} catch {
		// Private mode: flag lasts this visit only.
	}
	overlayOn = on;
}

syncFromUrl();

function tell(on) {
	for (const fn of listeners) fn(on);
}

/** True when the fps / timers / loops meter should run. */
export function perfOverlay() {
	return overlayOn;
}

/**
 * Turns the performance overlay on or off for every game. Reloads the page by default so
 * the meter can start or stop cleanly.
 */
export function setPerfOverlay(on, { reload = true } = {}) {
	const next = Boolean(on);
	if (next === overlayOn) return;
	try {
		if (next) localStorage.setItem(PERF_KEY, '1');
		else localStorage.removeItem(PERF_KEY);
	} catch {
		// Not saved: still flip for this visit.
	}
	overlayOn = next;
	tell(next);
	if (reload && typeof location !== 'undefined') location.reload();
}

/** Runs `fn` when the overlay changes (another tab can flip the same flag). Returns stop. */
export function onPerfOverlay(fn) {
	if (typeof window !== 'undefined') {
		window.addEventListener('storage', (event) => {
			if (event.key !== PERF_KEY) return;
			overlayOn = readOverlay();
			fn(overlayOn);
		});
	}
	listeners.add(fn);
	return () => listeners.delete(fn);
}