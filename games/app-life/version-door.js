// Version line on the title screen: shows vX.Y.Z and toggles the perf overlay.

import { secretKnock } from './doors.js';
import { perfOverlay, setPerfOverlay, onPerfOverlay } from './perf.js';

let stylesReady = false;

function ensureVersionStyles() {
	if (stylesReady || typeof document === 'undefined') return;
	stylesReady = true;
	if (document.querySelector('style[data-app-life="version"]')) return;
	const link = document.createElement('link');
	link.rel = 'stylesheet';
	link.setAttribute('data-app-life', 'version');
	try {
		link.href = new URL('./version.css', import.meta.url).href;
		document.head.append(link);
	} catch {
		const style = document.createElement('style');
		style.setAttribute('data-app-life', 'version');
		style.textContent =
			'.arcade-version{display:block;width:100%;margin:0;padding:.35rem 1rem;text-align:center;font-size:.6875rem;opacity:.5;cursor:pointer;border:0;background:none}';
		document.head.append(style);
	}
}

/** Label for the version line. Shows "· perf" while the overlay is on. */
export function versionLabel(version) {
	const core = version.startsWith('v') ? version : `v${version}`;
	return perfOverlay() ? `${core} · perf` : core;
}

/**
 * Wires a version element: text, seven-tap toggle for the perf overlay, and live label updates.
 * Returns a cleanup function.
 */
export function bindVersionDoor(el, version) {
	ensureVersionStyles();
	el.classList.add('arcade-version');
	const paint = () => {
		el.textContent = versionLabel(version);
	};
	paint();
	const knock = secretKnock(() => setPerfOverlay(!perfOverlay()));
	el.addEventListener('click', knock);
	const stop = onPerfOverlay(paint);
	return () => {
		el.removeEventListener('click', knock);
		stop();
	};
}

/** Svelte (or other) `use:` action: `use:versionDoorAction={APP_VERSION}`. */
export function versionDoorAction(version) {
	return (node) => {
		const stop = bindVersionDoor(node, version);
		return { destroy: stop };
	};
}