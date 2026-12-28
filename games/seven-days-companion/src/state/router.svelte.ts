// Which screen and which sheet is open. Both are in the browser history, so the back button of a phone
// closes a sheet or goes to the last screen, and does not leave the app.
/** Test is a part of Build, so it has no tab. */
export type Screen = 'build' | 'test' | 'construction' | 'bases';
export type Sheet = 'brush' | 'check' | 'cost' | 'parts' | 'routes' | 'damage' | 'carry' | 'settings' | 'name' | 'idea' | 'days' | 'spots' | 'versions';

const SCREENS: Screen[] = ['build', 'test', 'construction', 'bases'];

interface Place {
	screen: Screen;
	sheet: Sheet | null;
}

function placeNow(): Place {
	const [screen] = location.hash.replace(/^#\/?/, '').split('/');
	const sheet = (history.state as { sheet?: Sheet } | null)?.sheet ?? null;
	return { screen: SCREENS.find((known) => known === screen) ?? 'build', sheet };
}

// A reload keeps the screen but closes the sheet.
history.replaceState(null, '', location.hash || '#/build');
let place = $state.raw<Place>(placeNow());
window.addEventListener('popstate', () => (place = placeNow()));

export const router = {
	get screen(): Screen {
		return place.screen;
	},
	get sheet(): Sheet | null {
		return place.sheet;
	},
	go(screen: Screen) {
		if (screen === place.screen && !place.sheet) return;
		// The entry of an open sheet becomes the new screen, so back does not open the sheet again.
		if (place.sheet) history.replaceState(null, '', `#/${screen}`);
		else history.pushState(null, '', `#/${screen}`);
		place = placeNow();
	},
	openSheet(sheet: Sheet) {
		if (place.sheet) history.replaceState({ sheet }, '');
		else history.pushState({ sheet }, '');
		place = placeNow();
	},
	closeSheet() {
		if (place.sheet) history.back();
	},
};
