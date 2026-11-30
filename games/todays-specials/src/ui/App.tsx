/** Screens, saving and the back button. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteDrawing } from '../app/drawings.ts';
import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
import { load, store } from '../app/save.ts';
import type { SaveData } from '../core/book.ts';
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
import { Title } from './Title.tsx';

export function App() {
	const [data, setData] = useState<SaveData>(load);
	const [screen, setScreen] = useState<Screen>({ name: 'title' });
	const dataRef = useRef(data);
	const screenRef = useRef(screen);
	screenRef.current = screen;
	const sheets = useRef<(() => void)[]>([]);

	// Offline use and the Install button (shown only when the browser offers it).
	const [installable, setInstallable] = useState(false);
	useEffect(() => setupPwa(() => setInstallable(canInstall() && !isStandalone())), []);

	useEffect(() => {
		document.documentElement.classList.toggle('calm', data.settings.calm);
	}, [data.settings.calm]);

	// Several changes can follow each other in one tap, so each works on the newest data.
	const update = useCallback((fn: (d: SaveData) => SaveData) => {
		const next = fn(dataRef.current);
		dataRef.current = next;
		store(next);
		setData(next);
	}, []);
	const updateSession = useCallback((fn: (s: SessionData) => SessionData) => update((d) => (d.session ? { ...d, session: fn(d.session) } : d)), [update]);

	const go = useCallback((next: Screen) => {
		screenRef.current = next;
		setScreen(next);
		window.scrollTo(0, 0);
	}, []);

	const back = useCallback(() => {
		const sheet = sheets.current.at(-1);
		if (sheet) return sheet();
		const s = screenRef.current;
		if (s.name === 'title') return;
		if (s.name === 'done' && !s.kept) void deleteDrawing(s.dish.id);
		go({ name: s.name === 'dish' ? 'menu' : s.name === 'chapter' ? 'rules' : 'title' });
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

	const value: AppValue = { data, update, updateSession, go, back, addSheet };

	let body;
	switch (screen.name) {
		case 'title':
			body = <Title installable={installable} onInstall={() => void promptInstall().then(() => setInstallable(canInstall() && !isStandalone()))} />;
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
