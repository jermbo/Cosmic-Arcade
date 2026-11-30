/** Screens, saving and the back button. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteDrawing } from '../app/drawings.ts';
import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
import { load, store } from '../app/save.ts';
import type { SaveData, Store } from '../core/book.ts';
import { activePlace, isBlankPlace, tidyPlaces, viewOf, withView } from '../core/book.ts';
import type { Session as SessionData } from '../core/session.ts';
import type { AppValue, Screen } from './app-context.ts';
import { AppContext } from './app-context.ts';
import { Chalkboard } from './Chalkboard.tsx';
import { Settings } from './Extras.tsx';
import { DishPage, Menu } from './Menu.tsx';
import { Done } from './Present.tsx';
import { ChapterPage, Rules } from './Rulebook.tsx';
import { Session } from './Session.tsx';
import { Crew, Restaurant, Start } from './Setup.tsx';
import { Home, Lobby } from './Title.tsx';

export function App() {
	const [saved, setSaved] = useState<Store>(load);
	const [screen, setScreen] = useState<Screen>({ name: 'title' });
	const savedRef = useRef(saved);
	const screenRef = useRef(screen);
	screenRef.current = screen;
	/** Where Back leads from the rules and the settings: the front door or the restaurant. */
	const base = useRef<'title' | 'home'>('title');
	const sheets = useRef<(() => void)[]>([]);
	const data = viewOf(saved);

	// Offline use and the Install button (shown only when the browser offers it).
	const [installable, setInstallable] = useState(false);
	useEffect(() => setupPwa(() => setInstallable(canInstall() && !isStandalone())), []);

	useEffect(() => {
		document.documentElement.classList.toggle('calm', saved.settings.calm);
	}, [saved.settings.calm]);

	// Several changes can follow each other in one tap, so each works on the newest data.
	const setStore = useCallback((fn: (s: Store) => Store) => {
		const next = fn(savedRef.current);
		savedRef.current = next;
		store(next);
		setSaved(next);
	}, []);
	const update = useCallback((fn: (d: SaveData) => SaveData) => setStore((s) => withView(s, fn(viewOf(s)))), [setStore]);
	const updateSession = useCallback((fn: (s: SessionData) => SessionData) => update((d) => (d.session ? { ...d, session: fn(d.session) } : d)), [update]);

	const go = useCallback(
		(next: Screen) => {
			if (next.name === 'title' || next.name === 'home') base.current = next.name;
			// A restaurant that was opened and left empty goes away at the front door.
			if (next.name === 'title') setStore(tidyPlaces);
			screenRef.current = next;
			setScreen(next);
			window.scrollTo(0, 0);
		},
		[setStore],
	);

	const back = useCallback(() => {
		const sheet = sheets.current.at(-1);
		if (sheet) return sheet();
		const s = screenRef.current;
		if (s.name === 'title') return;
		if (s.name === 'done' && !s.kept) void deleteDrawing(s.dish.id);
		if (s.name === 'dish') return go({ name: 'menu' });
		if (s.name === 'chapter') return go({ name: 'rules' });
		if (s.name === 'home') return go({ name: 'title' });
		// Rules and settings open from the front door or a restaurant, and go back there.
		if (s.name === 'rules' || s.name === 'settings') return go({ name: base.current });
		// A restaurant's rooms lead to its home. One that is still empty leads to the front door.
		go({ name: isBlankPlace(activePlace(savedRef.current)) ? 'title' : 'home' });
	}, [go]);

	const addSheet = useCallback((close: () => void) => {
		sheets.current.push(close);
		return () => {
			sheets.current = sheets.current.filter((c) => c !== close);
		};
	}, []);

	// The back button steps back inside the game, never out of it.
	useEffect(() => {
		history.pushState({ specials: true }, '');
		const onPop = () => {
			history.pushState({ specials: true }, '');
			back();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	}, [back]);

	// Escape works like Back. An open sheet handles its own Escape.
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && !e.defaultPrevented && !sheets.current.length) back();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [back]);

	const value: AppValue = { data, saved, setStore, update, updateSession, go, back, addSheet };
	const install = { installable, onInstall: () => void promptInstall().then(() => setInstallable(canInstall() && !isStandalone())) };

	let body;
	switch (screen.name) {
		case 'title':
			body = saved.places.length > 1 ? <Lobby {...install} /> : <Home {...install} />;
			break;
		case 'home':
			body = <Home {...install} />;
			break;
		case 'restaurant':
			body = <Restaurant />;
			break;
		case 'crew':
			body = <Crew />;
			break;
		case 'start':
			body = <Start />;
			break;
		case 'session':
			body = <Session />;
			break;
		case 'done':
			body = <Done dish={screen.dish} entry={screen.entry} kept={screen.kept} />;
			break;
		case 'menu':
			body = <Menu />;
			break;
		case 'dish':
			body = <DishPage id={screen.id} />;
			break;
		case 'chalk':
			body = <Chalkboard />;
			break;
		case 'rules':
			body = <Rules />;
			break;
		case 'chapter':
			body = <ChapterPage id={screen.id} />;
			break;
		case 'settings':
			body = <Settings />;
			break;
	}

	return (
		<AppContext.Provider value={value}>
			<div className="app" key={screen.name === 'chapter' ? screen.id : screen.name}>
				{body}
			</div>
		</AppContext.Provider>
	);
}
