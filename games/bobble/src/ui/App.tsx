/** Screens, saving, settings, and the back button. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { applyLooks } from '@arcade/cozy-kit/themes.js';
import { audio } from '../app/audio.ts';
import { moveFocus, useKeys } from '../app/input.ts';
import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
import type { SaveData, Settings } from '../app/save.ts';
import { buy, finishGame, freshSave, load, store } from '../app/save.ts';
import type { Item } from '../app/shop.ts';
import { LOOK_KEY, paintOf } from '../app/shop.ts';
import type { GameState } from '../core/game.ts';
import { newGame } from '../core/game.ts';
import { randomFleet } from '../core/rules.ts';
import { NewGame, Rules, SettingsModal, Title } from './Menus.tsx';
import { Place } from './Place.tsx';
import { Play } from './Play.tsx';
import { Shop } from './Shop.tsx';

type Screen = { name: 'title' } | { name: 'new' } | { name: 'place' } | { name: 'play' } | { name: 'shop'; from: Screen } | { name: 'rules'; from: Screen };

export function App() {
	const [data, setData] = useState<SaveData>(load);
	const [screen, setScreen] = useState<Screen>({ name: 'title' });
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [playKey, setPlayKey] = useState(0);
	/** The game Play started from. Play keeps its own copy, so its end sheet stays after the save clears. */
	const [playing, setPlaying] = useState<GameState | null>(null);
	const dataRef = useRef(data);
	dataRef.current = data;

	// Offline play and the Install button (shown only when the browser offers it).
	const [installable, setInstallable] = useState(false);
	useEffect(() => setupPwa(() => setInstallable(canInstall() && !isStandalone())), []);

	const reduceOS = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), []);
	const [osCalm, setOsCalm] = useState(reduceOS.matches);
	useEffect(() => {
		const fn = () => setOsCalm(reduceOS.matches);
		reduceOS.addEventListener('change', fn);
		return () => reduceOS.removeEventListener('change', fn);
	}, [reduceOS]);
	const calm = data.settings.motion === 'reduced' || (data.settings.motion === 'auto' && osCalm);

	// Looks live on <html>, so every screen and dialog follows them.
	useEffect(() => {
		applyLooks(data.looks.theme, data.settings.style);
		document.documentElement.classList.toggle('calm', calm);
	}, [data.looks.theme, data.settings.style, calm]);
	useEffect(() => {
		audio.haptics = data.settings.haptics;
	}, [data.settings.haptics]);

	const update = (fn: (d: SaveData) => SaveData) => {
		const next = fn(dataRef.current);
		dataRef.current = next;
		store(next);
		setData(next);
	};

	// Sound needs one tap or key first. Then music follows the setting.
	useEffect(() => {
		const unlock = () => {
			audio.unlock();
			audio.setMusic(dataRef.current.settings.music > 0);
		};
		window.addEventListener('pointerdown', unlock);
		window.addEventListener('keydown', unlock);
		return () => {
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
		};
	}, []);
	useEffect(() => {
		audio.setLevels(data.settings.sound, data.settings.music);
		audio.setMusic(data.settings.music > 0);
	}, [data.settings.sound, data.settings.music]);

	// The back button steps back inside the game, never out of it.
	const screenRef = useRef(screen);
	screenRef.current = screen;
	const settingsRef = useRef(settingsOpen);
	settingsRef.current = settingsOpen;
	useEffect(() => {
		history.pushState({ bobble: true }, '');
		const onPop = () => {
			history.pushState({ bobble: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	function goBack() {
		const s = screenRef.current;
		if (settingsRef.current) return setSettingsOpen(false);
		if (s.name === 'rules' || s.name === 'shop') return setScreen(s.from);
		if (s.name === 'place') return setScreen({ name: 'new' });
		// A game is saved after every shot, so leaving it is safe.
		if (s.name !== 'title') return setScreen({ name: 'title' });
	}

	const toPlace = () => {
		audio.play('page');
		setScreen({ name: 'place' });
	};

	const setSail = (fleet: GameState['seas']['you']['fleet']) => {
		const g = newGame(dataRef.current.setup.level, fleet, randomFleet());
		update((d) => ({ ...d, game: g, setup: { ...d.setup, fleet } }));
		setPlaying(g);
		audio.play('splash');
		setPlayKey((k) => k + 1);
		setScreen({ name: 'play' });
	};

	useKeys((e) => {
		const name = screenRef.current.name;
		if ((name === 'play' || name === 'place') && !settingsRef.current) {
			if (e.key === 'Escape') goBack();
			return;
		}
		if (e.target instanceof HTMLInputElement && e.target.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
		if (e.target instanceof HTMLSelectElement) return;
		if (e.key.startsWith('Arrow')) {
			e.preventDefault();
			moveFocus(e.key.slice(5).toLowerCase() as 'up');
		} else if (e.key === 'Escape') {
			e.preventDefault();
			goBack();
		}
	});

	const setSettings = (s: Settings) => update((d) => ({ ...d, settings: s }));

	const buyItem = (item: Item) => {
		const next = buy(dataRef.current, item.id, item.price);
		if (!next) {
			audio.play('blocked');
			return false;
		}
		audio.play('buy');
		update(() => ({ ...next, looks: { ...next.looks, [LOOK_KEY[item.kind]]: item.id } }));
		return true;
	};
	const useItem = (item: Item) => {
		audio.play('ui');
		update((d) => ({ ...d, looks: { ...d.looks, [LOOK_KEY[item.kind]]: item.id } }));
	};

	const paint = paintOf(data.looks.paint);

	let body;
	switch (screen.name) {
		case 'title':
			body = (
				<Title
					data={data}
					paint={paint}
					calm={calm}
					onContinue={() => {
						audio.play('page');
						setPlaying(dataRef.current.game);
						setPlayKey((k) => k + 1);
						setScreen({ name: 'play' });
					}}
					onNew={() => setScreen({ name: 'new' })}
					onRules={() => setScreen({ name: 'rules', from: screen })}
					onShop={() => setScreen({ name: 'shop', from: screen })}
					onSettings={() => setSettingsOpen(true)}
					onInstall={installable ? () => void promptInstall().then(() => setInstallable(canInstall() && !isStandalone())) : undefined}
				/>
			);
			break;
		case 'new':
			body = <NewGame data={data} onPick={(level) => update((d) => ({ ...d, setup: { ...d.setup, level } }))} onNext={toPlace} onBack={() => setScreen({ name: 'title' })} />;
			break;
		case 'place':
			body = (
				<Place
					level={data.setup.level}
					start={data.setup.fleet}
					paint={paint}
					coins={data.coins}
					calm={calm}
					onChange={(fleet) => update((d) => ({ ...d, setup: { ...d.setup, fleet: fleet.length === 5 ? fleet : d.setup.fleet } }))}
					onReady={setSail}
					onBack={() => setScreen({ name: 'new' })}
				/>
			);
			break;
		case 'shop':
			body = <Shop coins={data.coins} owned={data.owned} looks={data.looks} onBuy={buyItem} onUse={useItem} onBack={() => setScreen(screen.from)} />;
			break;
		case 'rules':
			body = <Rules onBack={() => setScreen(screen.from)} />;
			break;
		case 'play': {
			if (!playing) {
				body = null;
				break;
			}
			body = (
				<Play
					key={playKey}
					initial={playing}
					settings={data.settings}
					paint={paint}
					calm={calm}
					coins={data.coins}
					covered={settingsOpen}
					onSave={(g: GameState) => update((d) => ({ ...d, game: g }))}
					onFinish={(g) => {
						const r = finishGame(dataRef.current, g);
						update(() => r.data);
						return { won: g.winner === 'you', earned: r.earned, total: r.total, coins: r.data.coins, newBest: r.newBest };
					}}
					onQuit={() => setScreen({ name: 'title' })}
					onAgain={toPlace}
					onNewGame={() => setScreen({ name: 'new' })}
					onSettings={() => setSettingsOpen(true)}
				/>
			);
			break;
		}
	}

	return (
		<div className={`app${calm ? ' calm' : ''}`}>
			<div className="screen-fade" key={screen.name === 'play' ? `play-${playKey}` : screen.name}>
				{body}
			</div>
			{settingsOpen && (
				<SettingsModal
					settings={data.settings}
					onChange={setSettings}
					onClose={() => setSettingsOpen(false)}
					onShop={() => {
						setSettingsOpen(false);
						const cur = screenRef.current.name;
						setScreen({ name: 'shop', from: cur === 'play' || cur === 'place' ? { name: 'title' } : screenRef.current });
					}}
					onWipe={() => {
						const fresh = freshSave();
						dataRef.current = fresh;
						store(fresh);
						setData(fresh);
						setSettingsOpen(false);
						setScreen({ name: 'title' });
					}}
				/>
			)}
		</div>
	);
}
